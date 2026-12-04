import {test, before, beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore,Timestamp} from 'firebase-admin/firestore';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
import {Readable} from 'node:stream';
import {AttachmentService} from '../service.js';
import {AttachmentWorker} from '../worker.js';
import {createAttachmentServer} from '../http.js';
import {localAttachmentOrigins} from '../local-origins.js';
import {MAX_BYTES,RETENTION_MS,UPLOAD_LEASE_MS,validateFile,uploadMetadata} from '../policy.js';

if (process.env.GCLOUD_PROJECT !== 'demo-cermatify-drive-tests' || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080') {
  throw new Error('Tests require the isolated demo-cermatify-drive-tests Firestore emulator.');
}
const app = initializeApp({projectId:'demo-cermatify-drive-tests'},'drive-tests'),db = getFirestore(app);
const deadline = setTimeout(()=>{console.error('Local Drive tests timed out; check the demo emulator.');process.exit(1);},120000);
deadline.unref();
let now,service,drive,directory,sequence = 0;
const T0 = Date.UTC(2026,11,4,0,0), hour = 3600000;
const pdf = Buffer.from('%PDF-1.7\nSynthetic private attachment\n%%EOF');
const stamp = time=>Timestamp.fromMillis(time);
class FakeDrive {
  files = new Map(); removed = []; failDelete = false; failPut = false;
  async generateId() { return `synthetic-${++sequence}`; }
  async put(record) { this.files.set(record.driveId,{id:record.id,bytes:pdf}); if(this.failPut)throw new Error('synthetic provider failure'); }
  async download(record) { return Readable.from(this.files.get(record.driveId).bytes); }
  async remove(record) { if(this.failDelete)throw new Error('synthetic offline'); this.files.delete(record.driveId);this.removed.push(record.id); }
}
const ref = path=>db.doc(path);
const roomId = 'student_mentor_order-one';
const order = {userId:'student',mentorId:'mentor',layananId:'essay',status:'progress',createdAt:stamp(T0-hour),approvedAt:stamp(T0-hour)};
async function current(id) { return (await ref(`driveAttachments/${id}`).get()).data(); }
async function upload(requestId = `request-${++sequence}`) {
  const result = await service.begin('student',roomId,{requestId,name:'draft.pdf',mimeType:'application/pdf',sizeBytes:pdf.length,message:'Tolong review argumen.'});
  const path = join(directory,'test.pdf'); await writeFile(path,pdf);
  const {md5} = await validateFile(path,{name:'draft.pdf',mimeType:'application/pdf',sizeBytes:pdf.length});
  await service.upload('student',roomId,result.id,path,md5);
  return result.id;
}
async function rejectCode(promise,code) { await assert.rejects(promise,error=>error.code === code); }
async function bytes(stream) { const chunks=[];for await(const chunk of stream)chunks.push(chunk);return Buffer.concat(chunks); }
before(async()=>{directory = await mkdtemp(join(tmpdir(),'cermatify-drive-tests-'));});
beforeEach(async()=>{
  for(const collection of ['driveAttachments','driveAttachmentUsage','driveAttachmentGroups','driveAttachmentExtensions','driveAttachmentWorker',
    'chatRooms','orders','users','userBlocks','publicProfiles','layanan']) await db.recursiveDelete(db.collection(collection));
  now=T0;drive=new FakeDrive();service=new AttachmentService({db,drive,clock:()=>now});
  const profile={status:'active',accountStatus:'active',adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:stamp(T0),verificationStatus:'verified'};
  await Promise.all(['student','mentor','outsider','admin'].map(uid=>ref(`users/${uid}`).set({...profile,role:uid==='admin'?'admin':uid==='mentor'?'mentor':'customer'})));
  await ref('orders/order-one').set(order);
  await ref(`chatRooms/${roomId}`).set({roomId,users:['student','mentor'],orderId:'order-one'});
});
after(async()=>{clearTimeout(deadline);await db.terminate();await deleteApp(app);
  assert.equal(dirname(resolve(directory)).toLowerCase(),resolve(tmpdir()).toLowerCase());
  assert.match(basename(directory),/^cermatify-drive-tests-/);
  await rm(directory,{recursive:true,force:true});});

test('private upload/download, exact 48-hour cutoff, permanent deletion and history tombstone',async()=>{
  const id=await upload();
  assert.equal((await current(id)).expiresAt.toMillis(),T0+RETENTION_MS);
  assert.deepEqual(await bytes((await service.download('mentor',roomId,id)).stream),pdf);
  await rejectCode(service.download('outsider',roomId,id),'access-denied');
  const metadata=await service.metadata('student',roomId);
  assert.equal(JSON.stringify(metadata).includes('driveId'),false);
  now=T0+RETENTION_MS-1;
  await service.download('student',roomId,id);
  now++;
  await rejectCode(service.download('student',roomId,id),'expired');
  assert.deepEqual(await service.cleanup(),{deleted:1,failed:0});
  assert.equal(drive.files.size,0);
  const stored=await current(id);assert.equal(stored.state,'deleted');assert.equal(stored.driveId,undefined);
  assert.equal((await ref(`chatRooms/${roomId}/messages/${id}`).get()).data().attachment.state,'expired');
  assert.equal((await ref('driveAttachmentUsage/student').get()).data().bytes,0);
});
test('only approved same student/mentor/service orders reset; pending, unrelated, late and duplicate events do not',async()=>{
  const id=await upload();now+=hour;
  await ref('orders/reorder').set({...order,status:'waiting verification',approvedAt:null});
  await ref('orders/different-mentor').set({...order,mentorId:'other-mentor',approvedAt:stamp(now)});
  await ref('orders/different-service').set({...order,layananId:'design',approvedAt:stamp(now)});
  await ref('orders/different-student').set({...order,userId:'other-student',approvedAt:stamp(now)});
  await service.reconcile(id);assert.equal((await current(id)).expiresAt.toMillis(),T0+RETENTION_MS);
  await ref('orders/reorder').update({status:'progress',approvedAt:stamp(now)});
  await service.reconcile(id);const expiry=now+RETENTION_MS;
  assert.equal((await current(id)).expiresAt.toMillis(),expiry);
  now+=hour;await service.reconcile(id);assert.equal((await current(id)).expiresAt.toMillis(),expiry);
  now=expiry+1;await ref('orders/late-reorder').set({...order,approvedAt:stamp(now)});
  await service.reconcile(id);await rejectCode(service.download('student',roomId,id),'expired');
});
test('extension requests are idempotent, private/admin-only and reset only on approval',async()=>{
  const id=await upload();now+=hour;
  const request=await service.requestExtension('student',roomId);
  assert.equal((await service.requestExtension('student',roomId)).id,request.id);
  await rejectCode(service.requestExtension('mentor',roomId),'access-denied');
  await rejectCode(service.listExtensions('student'),'access-denied');
  await rejectCode(service.decideExtension('student',request.id,true),'access-denied');
  assert.equal((await current(id)).expiresAt.toMillis(),T0+RETENTION_MS);
  now+=hour;await service.decideExtension('admin',request.id,true);
  const expiry=now+RETENTION_MS;assert.equal((await current(id)).expiresAt.toMillis(),expiry);
  now+=hour;await service.decideExtension('admin',request.id,true);
  assert.equal((await current(id)).expiresAt.toMillis(),expiry);
  const rejected=await service.requestExtension('student',roomId);
  await service.decideExtension('admin',rejected.id,false);
  assert.equal((await current(id)).expiresAt.toMillis(),expiry);
});
test('restarts apply an unbroken approval chain at original times, never at restart time',async()=>{
  const id=await upload();
  await ref('orders/reorder-one').set({...order,approvedAt:stamp(T0+hour)});
  await ref('orders/reorder-two').set({...order,approvedAt:stamp(T0+48*hour)});
  now=T0+90*hour;
  service=new AttachmentService({db,drive,clock:()=>now});
  assert.deepEqual(await service.cleanup(),{deleted:0,failed:0});
  assert.equal((await current(id)).expiresAt.toMillis(),T0+96*hour);
  const worker=new AttachmentWorker(service);await worker.tick();
  now+=hour;await new AttachmentWorker(service).tick();
  assert.equal((await current(id)).expiresAt.toMillis(),T0+96*hour);
});
test('approval after the file deadline closes the pending request as expired without revival',async()=>{
  const id=await upload();
  const request=await service.requestExtension('student',roomId);
  now+=RETENTION_MS;
  await rejectCode(service.decideExtension('admin',request.id,true),'expired');
  assert.equal((await ref(`driveAttachmentExtensions/${request.id}`).get()).data().status,'expired');
  assert.equal((await current(id)).expiresAt.toMillis(),T0+RETENTION_MS);
  await rejectCode(service.download('student',roomId,id),'expired');
});
test('deletion failures retry after restart; expiry and a late approval cannot restore access',async()=>{
  const id=await upload();now+=RETENTION_MS;drive.failDelete=true;
  assert.deepEqual(await service.cleanup(),{deleted:0,failed:1});
  assert.equal((await current(id)).state,'deleting');
  await ref('orders/late').set({...order,approvedAt:stamp(now+1)});
  await rejectCode(service.download('student',roomId,id),'expired');
  drive.failDelete=false;now+=60000;
  service=new AttachmentService({db,drive,clock:()=>now});
  assert.deepEqual(await service.cleanup(),{deleted:1,failed:0});
  assert.equal(drive.files.size,0);
});
test('two workers cannot delete twice and on-time approval wins a concurrent expiry check',async()=>{
  const id=await upload();
  await ref('orders/approved-before-expiry').set({...order,approvedAt:stamp(T0+47*hour)});
  now=T0+48*hour;
  await Promise.all([service.cleanup(),service.reconcile(id)]);
  assert.equal((await current(id)).state,'available');assert.equal(drive.removed.length,0);
  now=T0+95*hour;
  const second=new AttachmentService({db,drive,clock:()=>now});
  await Promise.all([service.cleanup(),second.cleanup()]);
  assert.equal(drive.removed.length,1);
});
test('blocked, inactive, unverified and unpaid orders fail closed without exposing other rooms',async()=>{
  await ref('userBlocks/mentor/blocked/student').set({createdAt:stamp(now)});
  await rejectCode(upload(),'contact-blocked');
  await ref('userBlocks/mentor/blocked/student').delete();
  await ref('users/mentor').update({verificationStatus:'pending'});
  await rejectCode(upload(),'mentor-not-verified');
  await ref('users/mentor').update({verificationStatus:'verified'});
  await ref('orders/order-one').update({status:'waiting verification'});
  await rejectCode(upload(),'order-not-approved');
  await ref('orders/order-one').update({status:'progress',billingProvider:'google_play',paymentStatus:'pending'});
  await rejectCode(upload(),'order-not-approved');
});
test('upload retries create one message; orphan bytes are tracked if Drive succeeds but completion fails',async()=>{
  const id=await upload('stable-request');
  const retried=await service.begin('student',roomId,{requestId:'stable-request',name:'draft.pdf',mimeType:'application/pdf',sizeBytes:pdf.length,message:'Tolong review argumen.'});
  assert.equal(retried.id,id);assert.equal(retried.state,'available');
  assert.equal((await ref(`chatRooms/${roomId}`).collection('messages').get()).size,1);
  drive.failPut=true;await assert.rejects(upload());drive.failPut=false;
  assert.equal(drive.files.size,2);
  assert.deepEqual(await service.cleanup(),{deleted:0,failed:0});
  now+=UPLOAD_LEASE_MS;
  await service.cleanup();assert.equal(drive.files.size,1);
});
test('50 MB boundary and streamed content validation reject oversized or mislabeled data',async()=>{
  const path=join(directory,'maximum.pdf'),large=Buffer.alloc(MAX_BYTES,32);pdf.copy(large);
  await writeFile(path,large);
  const meta={requestId:'max-size',name:'maximum.pdf',mimeType:'application/pdf',sizeBytes:MAX_BYTES,message:''};
  uploadMetadata(meta);assert.equal((await validateFile(path,meta)).size,MAX_BYTES);
  assert.throws(()=>uploadMetadata({...meta,sizeBytes:MAX_BYTES+1}),error=>error.code==='file-too-large');
  await writeFile(path,'not a PDF');
  await rejectCode(validateFile(path,{...meta,sizeBytes:9}),'invalid-content');
});
test('HTTP enforces auth, origin/host, size, private download and deletes temporary staging files',async()=>{
  const server=createAttachmentServer({service,tempDirectory:join(directory,'http'),allowedOrigins:localAttachmentOrigins,
    allowedHosts:new Set(['127.0.0.1:51839']),verifyToken:async token=>{
      if(!['student','mentor','outsider'].includes(token))throw new Error('invalid');return {uid:token};
    }});
  await new Promise(resolve=>server.listen(51839,'127.0.0.1',resolve));
  const base='http://127.0.0.1:51839';
  const headers={Authorization:'Bearer student','Content-Type':'application/json'};
  try {
    for(const origin of ['http://localhost:51834','http://localhost:51835']) {
      const preflight=await fetch(`${base}/v1/rooms/${roomId}/uploads`,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST'}});
      assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
    }
    assert.equal((await fetch(`${base}/v1/rooms/${roomId}/uploads`,{method:'OPTIONS',headers:{Origin:'http://localhost:63951'}})).status,403);
    assert.equal((await fetch(`${base}/v1/rooms/${roomId}/files`)).status,401);
    assert.equal((await fetch(`${base}/v1/rooms/${roomId}/files`,{headers:{...headers,Origin:'https://evil.test'}})).status,403);
    const begun=await fetch(`${base}/v1/rooms/${roomId}/uploads`,{method:'POST',headers,body:JSON.stringify({requestId:'http-request',
      name:'draft.pdf',mimeType:'application/pdf',sizeBytes:pdf.length,message:'Review'})});
    assert.equal(begun.status,201);const {id}=await begun.json();
    const wrong=await fetch(`${base}/v1/rooms/${roomId}/uploads/${id}`,{method:'PUT',headers:{Authorization:'Bearer student','Content-Type':'application/pdf'},body:Buffer.alloc(pdf.length+1)});
    assert.equal(wrong.status,413);
    const uploaded=await fetch(`${base}/v1/rooms/${roomId}/uploads/${id}`,{method:'PUT',headers:{Authorization:'Bearer student','Content-Type':'application/pdf'},body:pdf});
    assert.equal(uploaded.status,200);
    const download=await fetch(`${base}/v1/rooms/${roomId}/files/${id}`,{headers:{Authorization:'Bearer mentor'}});
    assert.equal(download.headers.get('cache-control'),'no-store');
    assert.match(download.headers.get('content-disposition'),/^attachment/);
    assert.deepEqual(Buffer.from(await download.arrayBuffer()),pdf);
    assert.equal((await fetch(`${base}/v1/rooms/${roomId}/files/${id}`,{headers:{Authorization:'Bearer outsider'}})).status,403);
    assert.deepEqual(await readdir(join(directory,'http')),[]);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
