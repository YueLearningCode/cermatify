import {createHash, randomUUID} from 'node:crypto';
import {FieldValue, Timestamp} from 'firebase-admin/firestore';
import {RETENTION_MS, UPLOAD_LEASE_MS, acceptedPolicy, activeProfile, eligibleOrder,
  fail, groupId, identifier, milliseconds, uploadMetadata} from './policy.js';

const stamp = value => Timestamp.fromMillis(value);
const safeFile = value => ({id: value.id, name: value.name, mimeType: value.mimeType,
  sizeBytes: value.sizeBytes, storage: 'drive', expiresAt: value.expiresAt,
  state: value.state === 'available' ? 'available' : 'expired'});
const fingerprint = meta => createHash('sha256').update(JSON.stringify(meta)).digest('hex');
const sameUpload = (a,b) => a.uploadFingerprint === fingerprint(b);

export class AttachmentService {
  constructor({db, drive, clock = Date.now}) { this.db = db; this.drive = drive; this.clock = clock; }
  fileRef(id) { return this.db.doc(`driveAttachments/${identifier(id)}`); }
  async profile(tx, uid, admin = false) {
    const profile = (await tx.get(this.db.doc(`users/${identifier(uid)}`))).data();
    if (!acceptedPolicy(profile) || (admin && profile.role !== 'admin')) fail(403, 'access-denied', 'Akses tidak diizinkan.');
    return profile;
  }
  async context(tx, uid, roomId, sending = false) {
    const profile = await this.profile(tx, uid);
    const room = (await tx.get(this.db.doc(`chatRooms/${identifier(roomId)}`))).data();
    if (!room || !Array.isArray(room.users) || room.users.length !== 2 || !room.orderId ||
        (!room.users.includes(uid) && profile.role !== 'admin')) fail(403, 'access-denied', 'Akses tidak diizinkan.');
    const order = (await tx.get(this.db.doc(`orders/${identifier(room.orderId)}`))).data();
    if (!order || order.userId === order.mentorId || order.mentorId === 'system' ||
        !room.users.includes(order.userId) || !room.users.includes(order.mentorId)) fail(403, 'access-denied', 'Akses tidak diizinkan.');
    if (sending) {
      if (!room.users.includes(uid) || !eligibleOrder(order)) fail(403, 'order-not-approved', 'Lampiran tersedia setelah order disetujui.');
      const receiverId = room.users.find(id => id !== uid);
      const [receiver, firstBlock, secondBlock] = await Promise.all([
        tx.get(this.db.doc(`users/${receiverId}`)),
        tx.get(this.db.doc(`userBlocks/${uid}/blocked/${receiverId}`)),
        tx.get(this.db.doc(`userBlocks/${receiverId}/blocked/${uid}`)),
      ]);
      if (!activeProfile(receiver.data()) || firstBlock.exists || secondBlock.exists) fail(403, 'contact-blocked', 'Lampiran tidak dapat dikirim ke pengguna ini.');
      const mentor = uid === order.mentorId ? profile : receiver.data();
      if (mentor.role !== 'mentor' || mentor.verificationStatus !== 'verified') fail(403, 'mentor-not-verified', 'Mentor belum terverifikasi.');
    }
    return {room, order, groupId: groupId(order), profile};
  }
  async authorize(uid, roomId, sending = false) {
    return this.db.runTransaction(tx => this.context(tx, uid, roomId, sending));
  }
  async begin(uid, roomId, input) {
    const meta = uploadMetadata(input);
    const id = createHash('sha256').update(`${uid}\0${roomId}\0${input.requestId}`).digest('hex');
    const ref = this.fileRef(id), now = this.clock();
    return this.db.runTransaction(async tx => {
      const context = await this.context(tx, uid, roomId, true);
      const [existing, usage] = await Promise.all([tx.get(ref), tx.get(this.db.doc(`driveAttachmentUsage/${context.order.userId}`))]);
      if (existing.exists) {
        const value = existing.data();
        if (!sameUpload(value, meta) || value.senderId !== uid) fail(409, 'request-reused', 'Ulangi unggah dengan permintaan baru.');
        if (['deleting','deleted'].includes(value.state)) fail(410, 'expired', 'Lampiran sudah kedaluwarsa. Pilih ulang file.');
        return {id, state: value.state};
      }
      // Reserve capacity atomically, including unfinished uploads. One student
      // cannot fill the owner's Drive by sending concurrent upload requests.
      const bytes = usage.data()?.bytes ?? 0, count = usage.data()?.count ?? 0;
      if (bytes + meta.sizeBytes > 500 * 1024 * 1024 || count >= 100) fail(409, 'quota-full', 'Batas lampiran aktif akun tercapai. Tunggu penghapusan file lama.');
      const record = {...meta, uploadFingerprint: fingerprint(meta), id, roomId, orderId: context.room.orderId,
        studentId: context.order.userId, mentorId: context.order.mentorId, serviceId: context.order.layananId,
        groupId: context.groupId, senderId: uid, receiverId: context.room.users.find(id => id !== uid),
        state: 'reserved', createdAt: stamp(now), expiresAt: stamp(now + UPLOAD_LEASE_MS),
        cleanupAt: stamp(now + UPLOAD_LEASE_MS), capacityReserved: true};
      tx.create(ref, record);
      tx.set(this.db.doc(`driveAttachmentUsage/${record.studentId}`), {bytes: bytes + meta.sizeBytes, count: count + 1});
      return {id, state: 'reserved'};
    });
  }
  async uploadRecord(uid, roomId, id) {
    await this.authorize(uid, roomId, true);
    const record = (await this.fileRef(id).get()).data();
    if (!record || record.roomId !== roomId || record.senderId !== uid) fail(403, 'access-denied', 'Akses tidak diizinkan.');
    if (record.state !== 'available' && (record.state !== 'reserved' || milliseconds(record.expiresAt) <= this.clock())) {
      fail(record.state === 'uploading' ? 409 : 410, 'upload-unavailable', 'Unggahan tidak tersedia. Pilih ulang file.');
    }
    return record;
  }
  async upload(uid, roomId, id, path, md5) {
    const ref = this.fileRef(id), now = this.clock(), lease = randomUUID();
    const driveId = await this.drive.generateId();
    const record = await this.db.runTransaction(async tx => {
      await this.context(tx, uid, roomId, true);
      const file = (await tx.get(ref)).data();
      if (!file || file.roomId !== roomId || file.senderId !== uid) fail(403, 'access-denied', 'Akses tidak diizinkan.');
      if (file.state === 'available') return null;
      if (file.state !== 'reserved' || milliseconds(file.expiresAt) <= now) fail(409, 'upload-unavailable', 'Unggahan tidak tersedia.');
      tx.update(ref, {state: 'uploading', lease, driveId, md5,
        expiresAt: stamp(now + UPLOAD_LEASE_MS), cleanupAt: stamp(now + UPLOAD_LEASE_MS)});
      return {...file, driveId, md5};
    });
    if (!record) return {id};
    try {
      await this.drive.put({...record, path});
      await this.db.runTransaction(async tx => {
        await this.context(tx, uid, roomId, true);
        const stored = (await tx.get(ref)).data();
        if (stored?.state !== 'uploading' || stored.lease !== lease || milliseconds(stored.expiresAt) <= this.clock()) fail(409, 'upload-unavailable', 'Waktu unggahan berakhir.');
        const uploadedAt = this.clock(), expiresAt = stamp(uploadedAt + RETENTION_MS);
        const metadata = safeFile({...record, state: 'available', expiresAt});
        tx.update(ref, {state: 'available', uploadedAt: stamp(uploadedAt), expiresAt, cleanupAt: expiresAt,
          lastRetentionAt: stamp(uploadedAt), lease: FieldValue.delete(), message: FieldValue.delete()});
        const roomRef = this.db.doc(`chatRooms/${roomId}`);
        tx.create(roomRef.collection('messages').doc(id), {senderId: uid, receiverId: record.receiverId,
          message: record.message, timestamp: stamp(uploadedAt), readAt: null, attachment: metadata});
        tx.create(roomRef.collection('attachments').doc(id), {metadata, senderId: uid,
          receiverId: record.receiverId, createdAt: stamp(uploadedAt)});
        tx.update(roomRef, {updatedAt: stamp(uploadedAt), lastMessage: `Lampiran: ${record.name}`, lastSenderId: uid});
      });
      return {id};
    } catch (error) {
      // The allocated ID is durable before contacting Drive. Even if a process
      // dies after Drive accepts bytes, the worker can delete this orphan.
      await this.db.runTransaction(async tx => {
        const value = (await tx.get(ref)).data();
        if (value?.state === 'uploading' && value.lease === lease) tx.update(ref,
          // A provider timeout may precede a late commit. Preserve the allocated
          // ID and original grace period instead of treating an immediate 404
          // as proof that the resumable upload can never finish.
          {state: 'deleting', cleanupAt: value.expiresAt, lease: FieldValue.delete()});
      });
      throw error;
    }
  }
  async events(tx, file) {
    // Single-field indexes only. The pending order is read as well, so an
    // approval concurrent with deletion conflicts and retries the transaction.
    const [orders, extensions] = await Promise.all([
      tx.get(this.db.collection('orders').where('userId','==',file.studentId)),
      tx.get(this.db.collection('driveAttachmentExtensions').where('groupId','==',file.groupId)),
    ]);
    return [...orders.docs.map(doc => doc.data()).filter(order => eligibleOrder(order) && groupId(order) === file.groupId)
      .map(order => milliseconds(order.approvedAt)),
    ...extensions.docs.map(doc => doc.data()).filter(item => item.status === 'approved').map(item => milliseconds(item.decidedAt))]
      .filter(Number.isFinite).sort((a,b) => a-b);
  }
  writeMetadata(tx, file, patch) {
    const room = this.db.doc(`chatRooms/${file.roomId}`);
    tx.update(room.collection('messages').doc(file.id), Object.fromEntries(Object.entries(patch).map(([k,v]) => [`attachment.${k}`,v])));
    tx.update(room.collection('attachments').doc(file.id), Object.fromEntries(Object.entries(patch).map(([k,v]) => [`metadata.${k}`,v])));
  }
  async reconcile(id, claim = false) {
    return this.db.runTransaction(async tx => {
      const ref = this.fileRef(id), snapshot = await tx.get(ref);
      if (!snapshot.exists) return null;
      let file = snapshot.data();
      const now = this.clock();
      if (file.state === 'available') {
        const events = await this.events(tx, file);
        let expiry = milliseconds(file.expiresAt), last = milliseconds(file.lastRetentionAt);
        for (const event of events) {
          // A chain of approvals while offline is applied chronologically.
          // A gap past an expiry can never be bridged by a later order.
          if (event > last && event < expiry) { expiry = event + RETENTION_MS; last = event; }
        }
        if (expiry !== milliseconds(file.expiresAt)) {
          const expiresAt = stamp(expiry);
          tx.update(ref, {expiresAt, cleanupAt: expiresAt, lastRetentionAt: stamp(last)});
          this.writeMetadata(tx, file, {expiresAt});
          file = {...file, expiresAt, cleanupAt: expiresAt, lastRetentionAt: stamp(last)};
        }
      }
      if (!claim || file.state === 'deleted' || milliseconds(file.cleanupAt) > now ||
          (file.deleteLeaseUntil && milliseconds(file.deleteLeaseUntil) > now)) return file;
      const lease = randomUUID();
      tx.update(ref, {state: 'deleting', deleteLease: lease, deleteLeaseUntil: stamp(now + 5 * 60 * 1000)});
      return {...file, state: 'deleting', deleteLease: lease, claimed: true};
    });
  }
  async reconcileGroup(group) {
    const files = await this.db.collection('driveAttachments').where('groupId','==',group).get();
    for (const file of files.docs) if (file.data().state === 'available') await this.reconcile(file.id);
  }
  async metadata(uid, roomId) {
    const context = await this.authorize(uid, roomId);
    await this.reconcileGroup(context.groupId);
    const files = await this.db.collection('driveAttachments').where('roomId','==',roomId).get();
    return {files: files.docs.map(doc => doc.data()).filter(file => file.uploadedAt).map(file => ({...safeFile(file),
      expiresAt: milliseconds(file.expiresAt), state: file.state === 'available' && milliseconds(file.expiresAt) > this.clock() ? 'available' : 'expired'})),
    canRequestExtension: uid === context.order.userId && eligibleOrder(context.order)};
  }
  async download(uid, roomId, id) {
    await this.authorize(uid, roomId);
    const candidate = (await this.fileRef(id).get()).data();
    if (!candidate || candidate.roomId !== roomId) fail(403, 'access-denied', 'Akses tidak diizinkan.');
    const file = await this.reconcile(id);
    if (!file || file.roomId !== roomId) fail(403, 'access-denied', 'Akses tidak diizinkan.');
    if (file.state !== 'available' || milliseconds(file.expiresAt) <= this.clock()) fail(410, 'expired', 'Lampiran telah kedaluwarsa dan tidak dapat diunduh.');
    const stream = await this.drive.download(file);
    // Repeat access/time checks after slow Drive authorization/network calls.
    try {
      await this.authorize(uid, roomId);
      if (milliseconds(file.expiresAt) <= this.clock()) fail(410, 'expired', 'Lampiran telah kedaluwarsa.');
    } catch (error) { stream.destroy(); throw error; }
    return {file: safeFile(file), stream};
  }
  async requestExtension(uid, roomId) {
    const context = await this.authorize(uid, roomId, true);
    if (uid !== context.order.userId) fail(403, 'access-denied', 'Hanya mahasiswa pemilik order yang dapat meminta perpanjangan.');
    await this.reconcileGroup(context.groupId);
    const ref = this.db.collection('driveAttachmentExtensions').doc();
    return this.db.runTransaction(async tx => {
      const current = await this.context(tx, uid, roomId, true);
      const groupRef = this.db.doc(`driveAttachmentGroups/${current.groupId}`);
      const group = (await tx.get(groupRef)).data();
      const pending = group?.pendingId ? (await tx.get(this.db.doc(`driveAttachmentExtensions/${group.pendingId}`))).data() : null;
      if (pending?.status === 'pending') return {id: group.pendingId, status: 'pending'};
      const files = await tx.get(this.db.collection('driveAttachments').where('groupId','==',current.groupId));
      if (!files.docs.some(doc => doc.data().state === 'available' && milliseconds(doc.data().expiresAt) > this.clock())) {
        fail(410, 'expired', 'Tidak ada lampiran aktif yang dapat diperpanjang.');
      }
      tx.create(ref, {id: ref.id, groupId: current.groupId, orderId: current.room.orderId,
        studentId: uid, mentorId: current.order.mentorId, serviceId: current.order.layananId,
        status: 'pending', requestedAt: stamp(this.clock())});
      tx.set(groupRef, {pendingId: ref.id});
      return {id: ref.id, status: 'pending'};
    });
  }
  async listExtensions(uid) {
    await this.db.runTransaction(tx => this.profile(tx, uid, true));
    const items = await this.db.collection('driveAttachmentExtensions').where('status','==','pending').limit(100).get();
    if (items.empty) return [];
    const documents = items.docs.map(doc=>doc.data());
    const paths = [...new Set(documents.flatMap(item=>[
      `publicProfiles/${item.studentId}`, `publicProfiles/${item.mentorId}`, `layanan/${item.serviceId}`]))];
    const profiles = new Map((await this.db.getAll(...paths.map(path=>this.db.doc(path)))).map(doc=>[doc.ref.path,doc.data()]));
    const name = (uid) => profiles.get(`publicProfiles/${uid}`)?.nama ?? 'Nama belum tersedia';
    return documents.map(data => ({id:data.id,orderId:data.orderId,status:data.status,
      studentName:name(data.studentId),mentorName:name(data.mentorId),
      serviceName:profiles.get(`layanan/${data.serviceId}`)?.name ?? 'Layanan pendampingan',
      requestedAt:milliseconds(data.requestedAt)}));
  }
  async decideExtension(uid, id, approve) {
    if (typeof approve !== 'boolean') fail(400, 'invalid-decision', 'Keputusan tidak valid.');
    await this.db.runTransaction(tx=>this.profile(tx,uid,true));
    const initial = (await this.db.doc(`driveAttachmentExtensions/${identifier(id)}`).get()).data();
    if (initial) await this.reconcileGroup(initial.groupId);
    const outcome = await this.db.runTransaction(async tx => {
      await this.profile(tx, uid, true);
      const ref = this.db.doc(`driveAttachmentExtensions/${identifier(id)}`), data = (await tx.get(ref)).data();
      if (!data) fail(404, 'not-found', 'Permintaan tidak ditemukan.');
      if (data.status !== 'pending') return {group:data.groupId,status:data.status};
      const order = (await tx.get(this.db.doc(`orders/${data.orderId}`))).data();
      if (approve && (!eligibleOrder(order) || groupId(order) !== data.groupId)) fail(409, 'order-not-approved', 'Order tidak dapat diperpanjang.');
      const files = await tx.get(this.db.collection('driveAttachments').where('groupId','==',data.groupId));
      const active = files.docs.some(doc=>doc.data().state === 'available' && milliseconds(doc.data().expiresAt) > this.clock());
      const status = approve ? (active ? 'approved' : 'expired') : 'rejected';
      tx.update(ref, {status, decidedAt: stamp(this.clock()), adminId: uid});
      tx.set(this.db.doc(`driveAttachmentGroups/${data.groupId}`), {pendingId: null});
      return {group:data.groupId,status};
    });
    if (outcome.status === 'expired') fail(410,'expired','File sudah kedaluwarsa; permintaan ditutup tanpa memulihkan file.');
    await this.reconcileGroup(outcome.group);
    return {ok: true};
  }
  async cleanup(limit = 50, onlyIds = null) {
    // onlyIds is used by the guarded local synthetic-fixture cleanup script,
    // never accepted from an HTTP request or a client-side timer.
    const due = onlyIds ? {docs:onlyIds.length ? await this.db.getAll(...onlyIds.map(id=>this.fileRef(id))) : []}
      : await this.db.collection('driveAttachments').where('cleanupAt','<=',stamp(this.clock())).limit(limit).get();
    const result = {deleted: 0, failed: 0};
    for (const snapshot of due.docs) {
      const file = await this.reconcile(snapshot.id, true);
      if (!file?.claimed) continue;
      try {
        await this.drive.remove(file);
        await this.db.runTransaction(async tx => {
          const ref = this.fileRef(file.id), current = (await tx.get(ref)).data();
          if (current?.state !== 'deleting' || current.deleteLease !== file.deleteLease) return;
          const usageRef = this.db.doc(`driveAttachmentUsage/${current.studentId}`), usage = (await tx.get(usageRef)).data();
          tx.update(ref, {state: 'deleted', deletedAt: stamp(this.clock()), capacityReserved: false,
            driveId: FieldValue.delete(), md5: FieldValue.delete(), message: FieldValue.delete(),
            cleanupAt: FieldValue.delete(), deleteLease: FieldValue.delete(), deleteLeaseUntil: FieldValue.delete(), lease: FieldValue.delete()});
          if (current.capacityReserved) tx.set(usageRef, {bytes: Math.max(0,(usage?.bytes ?? 0)-current.sizeBytes), count: Math.max(0,(usage?.count ?? 0)-1)});
          if (current.uploadedAt) this.writeMetadata(tx, current, {state: 'expired'});
        });
        result.deleted++;
      } catch {
        // Keep the durable Drive ID until actual permanent deletion succeeds.
        // Do not log provider errors (they may contain OAuth headers/URLs).
        await this.db.runTransaction(async tx => {
          const ref = this.fileRef(file.id), current = (await tx.get(ref)).data();
          if (current?.deleteLease === file.deleteLease) tx.update(ref, {cleanupAt: stamp(this.clock() + 60000),
            deleteLease: FieldValue.delete(), deleteLeaseUntil: FieldValue.delete(), deleteFailures: (current.deleteFailures ?? 0)+1});
        });
        result.failed++;
      }
    }
    return result;
  }
}
