import { createHash } from 'node:crypto';

export class PilotError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const fail = (code, message) => { throw new PilotError(code, message); };
const requireThat = (condition, code, message) => { if (!condition) fail(code, message); };
const hash = value => createHash('sha256').update(value).digest('hex').slice(0, 40);
const MINUTE = 60000;
const DAY = 86400000;
const ACTIVE = ['requested', 'confirmed'];
const collections = { bookings: 'pilotMentoringBookings', slots: 'pilotMentoringSlots', feedback: 'pilotMentoringFeedback', preparations: 'pilotMentoringPreparations' };
const cleanId = value => {
  requireThat(typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value), 'invalid-argument', 'Identitas pilihan tidak valid.');
  return value;
};
const text = (value, max, required = true) => {
  requireThat(typeof value === 'string' && value.trim().length <= max && (!required || value.trim().length > 0), 'invalid-argument', 'Lengkapi isian dan periksa batas panjangnya.');
  return value.trim();
};
const time = value => {
  requireThat(Number.isSafeInteger(value) && value > 0 && value < 253402300800000, 'invalid-argument', 'Tanggal atau waktu tidak valid.');
  return value;
};
export function validateMeet(value) {
  let url;
  try { url = new URL(value); } catch { fail('invalid-argument', 'Gunakan tautan https://meet.google.com/xxx-xxxx-xxx.'); }
  requireThat(url.protocol === 'https:' && url.hostname === 'meet.google.com' && !url.username && !url.password && !url.port && /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(url.pathname) && !url.search && !url.hash,
    'invalid-argument', 'Gunakan tautan https://meet.google.com/xxx-xxxx-xxx.');
  return url.href;
}
function accountReady(user) {
  return user?.status === 'active' && user.accountStatus !== 'disabled' && user.adultConfirmed === true && user.termsVersion === '2026-11-01' && !!user.termsAcceptedAt;
}
function verifiedMentor(user) { return accountReady(user) && user.role === 'mentor' && user.verificationStatus === 'verified'; }
function participant(actor, booking) {
  requireThat(actor.role === 'admin' || actor.uid === booking.studentId || actor.uid === booking.mentorId, 'permission-denied', 'Sesi ini hanya dapat diakses peserta, mentor terkait dan admin.');
}
const session = doc => ({ id: doc.id, ...doc.data() });

export function createPilotService(db, { now = () => Date.now() } = {}) {
  const ref = (kind, id) => db.collection(collections[kind]).doc(cleanId(id));
  const guard = () => requireThat(db.projectId === 'demo-cermatify-pilot' && /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? ''),
    'failed-precondition', 'Pilot hanya tersedia pada emulator proyek demo.');
  async function actorFor(uid) {
    cleanId(uid);
    const user = (await db.doc(`users/${uid}`).get()).data();
    requireThat(accountReady(user) && ['customer', 'mentor', 'admin'].includes(user.role), 'permission-denied', 'Periksa akun aktif dan persetujuan layanan.');
    if (user.role === 'mentor') requireThat(verifiedMentor(user), 'permission-denied', 'Akun mentor perlu terverifikasi.');
    return { uid, role: user.role, name: user.nama ?? user.namaLengkap ?? 'Pengguna' };
  }
  const role = (actor, expected) => requireThat(actor.role === expected, 'permission-denied', 'Tindakan tidak tersedia untuk peran akun ini.');
  async function bootstrap(actor) {
    const query = actor.role === 'admin' ? db.collection(collections.bookings) : db.collection(collections.bookings).where(actor.role === 'mentor' ? 'mentorId' : 'studentId', '==', actor.uid);
    const [bookingDocs, slotDocs, services, mentors, categories] = await Promise.all([
      query.limit(100).get(), db.collection(collections.slots).limit(200).get(),
      db.collection('layanan').where('type', '==', 'complink').get(),
      db.collection('users').where('role', '==', 'mentor').get(), db.collection('competitionCategories').get(),
    ]);
    const availableServices = services.docs.filter(d => d.data().active !== false).map(d => ({ id: d.id, name: d.data().name ?? 'Cermat Competition', categoryId: d.data().competitionCategoryId ?? '', categoryName: categories.docs.find(c => c.id === d.data().competitionCategoryId)?.data().name ?? 'Belum dikategorikan' }));
    const mentorData = mentors.docs.filter(d => verifiedMentor(d.data())).map(d => ({ id: d.id, name: d.data().nama ?? d.data().namaLengkap ?? 'Mentor', bio: d.data().bio ?? '', expertise: d.data().layanan ?? [], serviceIds: d.data().layananIds ?? [], campus: d.data().kampus ?? '', major: d.data().jurusan ?? '' }));
    const bookings = bookingDocs.docs.map(session).sort((a,b) => b.createdAtMs - a.createdAtMs);
    const myFeedback = await db.collection(collections.feedback).where('authorId', '==', actor.uid).limit(100).get();
    const preparations = actor.role === 'mentor' ? await db.collection(collections.preparations).where('mentorId', '==', actor.uid).limit(100).get() : null;
    const result = { uid: actor.uid, role: actor.role, name: actor.name, services: availableServices, mentors: mentorData,
      slots: slotDocs.docs.map(d => ({ id: d.id, mentorId: d.data().mentorId, startAtMs: d.data().startAtMs, endAtMs: d.data().endAtMs, active: d.data().active, reserved: !!d.data().bookingId, pendingCount: actor.role === 'mentor' && d.data().mentorId === actor.uid ? d.data().pendingCount ?? 0 : 0 })),
      bookings, ownFeedback: myFeedback.docs.map(session), preparations: preparations?.docs.map(session) ?? [] };
    if (actor.role === 'admin') {
      const feedback = await db.collection(collections.feedback).limit(200).get();
      result.adminFeedback = feedback.docs.map(session);
      const completed = bookings.filter(b => b.status === 'completed');
      const progressed = completed.filter(b => b.steps?.some(s => s.firstDoneAtMs != null && s.firstDoneAtMs >= b.completedAtMs && s.firstDoneAtMs <= b.completedAtMs + 7 * DAY));
      result.metrics = { totalSessions: bookings.length, completedSessions: completed.length, participantsWithOneStepIn7Days: new Set(progressed.map(b => b.studentId)).size, completedParticipants: new Set(completed.map(b => b.studentId)).size, pending7DayObservation: completed.filter(b => now() < b.completedAtMs + 7 * DAY).length, feedbackCount: feedback.size, noShows: bookings.filter(b => b.status === 'no_show').length, cancelled: bookings.filter(b => b.status === 'cancelled').length };
    }
    return result;
  }
  async function availability(actor, data) {
    role(actor, 'mentor');
    const startAtMs = time(data.startAtMs);
    requireThat(startAtMs > now() && startAtMs < now() + 90 * DAY && startAtMs % (30 * MINUTE) === 0, 'invalid-argument', 'Pilih slot 30 menit pada menit 00/30 dalam 90 hari ke depan.');
    const id = hash(`${actor.uid}:${startAtMs}`);
    await db.runTransaction(async tx => {
      const target = ref('slots', id);
      const old = (await tx.get(target)).data();
      requireThat(!old?.bookingId, 'failed-precondition', 'Slot sudah dikonfirmasi.');
      tx.set(target, { mentorId: actor.uid, startAtMs, endAtMs: startAtMs + 30 * MINUTE, active: true, pendingCount: old?.pendingCount ?? 0, bookingId: null, updatedAtMs: now() });
    });
    return { slotId: id };
  }
  async function closeSlot(actor, data) {
    role(actor, 'mentor');
    await db.runTransaction(async tx => {
      const target = ref('slots', data.slotId), slot = (await tx.get(target)).data();
      requireThat(slot?.mentorId === actor.uid, 'permission-denied', 'Slot bukan milik Anda.');
      requireThat(!slot.bookingId && !slot.pendingCount, 'failed-precondition', 'Selesaikan permintaan atau pembatalan sebelum menutup slot.');
      tx.update(target, { active: false, updatedAtMs: now() });
    });
    return {};
  }
  async function requestBooking(actor, data) {
    role(actor, 'customer');
    const target = text(data.target, 500), obstacle = text(data.obstacle, 1000), deadlineMs = time(data.deadlineMs);
    requireThat(deadlineMs > now(), 'invalid-argument', 'Tenggat perlu berada di masa mendatang.');
    const serviceId = cleanId(data.serviceId), slotRef = ref('slots', data.slotId);
    const id = hash(`${data.slotId}:${actor.uid}`), bookingRef = ref('bookings', id);
    await db.runTransaction(async tx => {
      const [slotDoc, previous, serviceDoc] = await Promise.all([tx.get(slotRef), tx.get(bookingRef), tx.get(db.doc(`layanan/${serviceId}`))]);
      const slot = slotDoc.data(), service = serviceDoc.data();
      requireThat(slot?.active && !slot.bookingId && slot.startAtMs > now(), 'failed-precondition', 'Slot tidak lagi tersedia.');
      requireThat(deadlineMs >= slot.endAtMs, 'invalid-argument', 'Pilih sesi yang berakhir sebelum tenggat proposal.');
      requireThat(!previous.exists, 'already-exists', 'Anda sudah pernah mengajukan permintaan pada slot ini. Pilih slot lain.');
      requireThat((slot.pendingCount ?? 0) < 20, 'resource-exhausted', 'Permintaan pada slot ini sudah penuh.');
      requireThat(service?.type === 'complink' && service.active !== false, 'invalid-argument', 'Pilih layanan Cermat Competition.');
      const mentor = (await tx.get(db.doc(`users/${slot.mentorId}`))).data();
      requireThat(verifiedMentor(mentor) && Array.isArray(mentor.layananIds) && mentor.layananIds.includes(serviceId) && actor.uid !== slot.mentorId, 'failed-precondition', 'Mentor tidak menyediakan layanan tersebut.');
      tx.create(bookingRef, { studentId: actor.uid, studentName: actor.name, mentorId: slot.mentorId, mentorName: mentor.nama ?? mentor.namaLengkap ?? 'Mentor', serviceId, serviceName: service.name ?? 'Cermat Competition', categoryId: service.competitionCategoryId ?? '', slotId: slotDoc.id, startAtMs: slot.startAtMs, endAtMs: slot.endAtMs, durationMinutes: 30, target, obstacle, deadlineMs, bringsDraft: data.bringsDraft === true, status: 'requested', meetingUrl: '', mentorReadAtMs: null, summary: '', steps: [], createdAtMs: now(), updatedAtMs: now(), history: [] });
      tx.update(slotRef, { pendingCount: (slot.pendingCount ?? 0) + 1, updatedAtMs: now() });
    });
    return { bookingId: id };
  }
  async function updateBooking(actor, data, action) {
    const bookingRef = ref('bookings', data.bookingId);
    return db.runTransaction(async tx => {
      const booking = (await tx.get(bookingRef)).data();
      requireThat(booking, 'not-found', 'Sesi tidak ditemukan.');
      participant(actor, booking);
      const stamp = now();
      const patch = { updatedAtMs: stamp };
      const mentorOnly = () => requireThat(actor.uid === booking.mentorId && actor.role === 'mentor', 'permission-denied', 'Tindakan khusus mentor sesi ini.');
      const open = () => requireThat(ACTIVE.includes(booking.status), 'failed-precondition', 'Status sesi tidak mendukung tindakan ini.');
      if (action === 'readBrief') { mentorOnly(); patch.mentorReadAtMs = booking.mentorReadAtMs ?? stamp; }
      else if (action === 'respond') {
        mentorOnly();
        requireThat(['confirmed','declined'].includes(data.decision), 'invalid-argument', 'Keputusan tidak valid.');
        if (booking.status === data.decision) return { bookingId: bookingRef.id };
        requireThat(booking.status === 'requested' && booking.mentorReadAtMs != null && booking.startAtMs > stamp, 'failed-precondition', 'Baca brief terlebih dahulu dan pilih permintaan yang belum berlalu.');
        const slotRef = ref('slots', booking.slotId), slot = (await tx.get(slotRef)).data();
        requireThat(slot?.active && !slot.bookingId, 'already-exists', 'Slot sudah tidak tersedia untuk konfirmasi.');
        patch.status = data.decision;
        if (data.decision === 'confirmed') {
          patch.meetingUrl = validateMeet(data.meetingUrl || booking.meetingUrl);
          const others = await tx.get(db.collection(collections.bookings).where('slotId','==',booking.slotId));
          for (const other of others.docs.filter(d => d.id !== bookingRef.id && d.data().status === 'requested')) {
            tx.update(other.ref, { status:'declined', decisionReason:'Slot telah dikonfirmasi untuk permintaan lain.', updatedAtMs:stamp });
          }
          tx.update(slotRef, { bookingId: bookingRef.id, pendingCount: 0, updatedAtMs: stamp });
        } else {
          patch.decisionReason = text(data.reason, 500);
          tx.update(slotRef, { pendingCount: Math.max(0, (slot.pendingCount ?? 0)-1), updatedAtMs:stamp });
        }
      } else if (action === 'setMeeting') {
        role(actor, 'admin'); open(); patch.meetingUrl = validateMeet(data.meetingUrl);
      } else if (action === 'reminder') {
        role(actor, 'admin'); requireThat(booking.status === 'confirmed', 'failed-precondition', 'Reminder hanya untuk sesi terkonfirmasi.');
        patch.reminderAtMs = stamp; patch.reminderNote = text(data.reason,500);
      } else if (action === 'cancel' || action === 'noShow') {
        open();
        patch.status = action === 'cancel' ? 'cancelled' : 'no_show';
        patch.decisionReason = text(data.reason, 500);
        if (action === 'noShow') {
          role(actor,'admin');
          requireThat(booking.status === 'confirmed' && stamp >= booking.endAtMs && ['student','mentor','both','unknown'].includes(data.party), 'failed-precondition', 'No-show dicatat admin setelah jadwal sesi berakhir.');
          patch.noShowParty = data.party;
        }
        const slotRef = ref('slots', booking.slotId), slot = (await tx.get(slotRef)).data();
        requireThat(slot, 'not-found', 'Slot tidak ditemukan.');
        tx.update(slotRef, { ...(slot.bookingId === bookingRef.id ? { bookingId:null } : {}), pendingCount: booking.status === 'requested' ? Math.max(0,(slot.pendingCount ?? 0)-1) : slot.pendingCount ?? 0, updatedAtMs:stamp });
      } else if (action === 'reschedule') {
        role(actor,'admin'); open();
        requireThat(data.slotId !== booking.slotId, 'invalid-argument', 'Pilih slot pengganti yang berbeda.');
        const oldRef = ref('slots',booking.slotId), newRef = ref('slots',data.slotId);
        const [oldDoc,newDoc] = await Promise.all([tx.get(oldRef),tx.get(newRef)]);
        const old = oldDoc.data(), replacement = newDoc.data();
        requireThat(old && replacement?.mentorId === booking.mentorId && replacement.active && !replacement.bookingId && replacement.startAtMs > stamp, 'failed-precondition', 'Slot pengganti mentor tidak tersedia.');
        // A pending request cannot silently compete with an admin-confirmed move.
        requireThat(!replacement.pendingCount, 'failed-precondition', 'Selesaikan permintaan lain pada slot pengganti terlebih dahulu.');
        const reason = text(data.reason,500);
        tx.update(oldRef, { ...(old.bookingId === bookingRef.id ? {bookingId:null} : {}), pendingCount: booking.status === 'requested' ? Math.max(0,(old.pendingCount ?? 0)-1) : old.pendingCount ?? 0, updatedAtMs:stamp });
        tx.update(newRef, { ...(booking.status === 'confirmed' ? {bookingId:bookingRef.id} : {pendingCount:1}), updatedAtMs:stamp });
        Object.assign(patch,{slotId:newDoc.id,startAtMs:replacement.startAtMs,endAtMs:replacement.endAtMs,decisionReason:reason,mentorReadAtMs:booking.status === 'requested' ? null : booking.mentorReadAtMs});
      } else if (action === 'complete') {
        mentorOnly();
        requireThat(booking.status === 'confirmed' && stamp >= booking.endAtMs, 'failed-precondition', 'Ringkasan akhir disimpan setelah sesi terkonfirmasi berakhir.');
        requireThat(Array.isArray(data.steps) && data.steps.length >= 1 && data.steps.length <= 3, 'invalid-argument', 'Isi 1–3 langkah revisi.');
        Object.assign(patch, {status:'completed', completedAtMs:stamp, summary:text(data.summary,2000), steps:data.steps.map((step,index) => {
          const dueAtMs = time(step.dueAtMs);
          requireThat(dueAtMs >= stamp, 'invalid-argument', 'Tenggat revisi tidak boleh berada di masa lalu.');
          return {id:`step-${index+1}`,instruction:text(step.instruction,700),dueAtMs,done:false,doneAtMs:null,firstDoneAtMs:null};
        })});
      } else if (action === 'progress') {
        requireThat(actor.role === 'customer' && actor.uid === booking.studentId, 'permission-denied', 'Progres ditandai oleh mahasiswa peserta.');
        requireThat(booking.status === 'completed' && typeof data.done === 'boolean' && booking.steps.some(s => s.id === data.stepId), 'invalid-argument', 'Langkah revisi tidak valid.');
        patch.steps = booking.steps.map(step => step.id === data.stepId ? {...step,done:data.done,doneAtMs:data.done ? stamp:null,firstDoneAtMs:step.firstDoneAtMs ?? (data.done ? stamp:null)} : step);
      } else fail('invalid-argument','Tindakan tidak dikenal.');
      if (patch.status || action === 'reschedule') patch.history = [...(booking.history ?? []).slice(-29),{action,actorId:actor.uid,atMs:stamp,from:booking.status,to:patch.status ?? booking.status}];
      tx.update(bookingRef,patch);
      return {bookingId:bookingRef.id};
    });
  }
  async function privateRecord(actor, data, action) {
    const bookingRef = ref('bookings',data.bookingId);
    return db.runTransaction(async tx => {
    const booking = (await tx.get(bookingRef)).data();
    requireThat(booking, 'not-found','Sesi tidak ditemukan.'); participant(actor,booking);
    if (action === 'savePreparation') {
      requireThat(actor.role === 'mentor' && actor.uid === booking.mentorId && ACTIVE.includes(booking.status), 'permission-denied','Persiapan hanya untuk mentor sesi aktif ini.');
      tx.set(ref('preparations',bookingRef.id),{bookingId:bookingRef.id,mentorId:actor.uid,note:text(data.note,2000,false),updatedAtMs:now()});
    } else if (action === 'feedback') {
      requireThat(actor.uid === booking.studentId || actor.uid === booking.mentorId,'permission-denied','Feedback diisi peserta sesi.');
      requireThat(booking.status === 'completed' && Number.isInteger(data.score) && data.score >= 1 && data.score <= 5,'invalid-argument','Feedback tersedia setelah sesi selesai; pilih skor 1–5.');
      tx.set(ref('feedback',hash(`${bookingRef.id}:${actor.uid}`)),{bookingId:bookingRef.id,authorId:actor.uid,authorRole:actor.role,score:data.score,comment:text(data.comment,1000,false),updatedAtMs:now()});
    } else if (action === 'report') {
      requireThat(actor.role !== 'admin','permission-denied','Gunakan ruang moderasi admin untuk penanganan laporan.');
      const details = text(data.details,1500);
      // Reuse the existing admin moderation inbox; no chat room or new reporting system.
      const report = db.collection('moderationReports').doc(`pilot_${hash(`${bookingRef.id}:${actor.uid}`)}`);
      const existing = await tx.get(report);
      if (!existing.exists) tx.create(report,{reporterId:actor.uid,targetId:actor.uid === booking.studentId ? booking.mentorId : booking.studentId,roomId:'',messageId:'',reason:'Lainnya',details:`Pilot Review Proposal Lomba ${bookingRef.id}: ${details}`,status:'open',createdAt:new Date(now())});
    }
    return {bookingId:bookingRef.id};
    });
  }
  return { async execute(uid, data) {
    guard();
    requireThat(data && typeof data === 'object' && typeof data.action === 'string','invalid-argument','Permintaan pilot tidak valid.');
    const actor = await actorFor(uid);
    if (data.action === 'bootstrap') return bootstrap(actor);
    if (data.action === 'availability') return availability(actor,data);
    if (data.action === 'closeSlot') return closeSlot(actor,data);
    if (data.action === 'request') return requestBooking(actor,data);
    if (['savePreparation','feedback','report'].includes(data.action)) return privateRecord(actor,data,data.action);
    return updateBooking(actor,data,data.action);
  }};
}
