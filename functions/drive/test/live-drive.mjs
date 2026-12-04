// Explicit opt-in only. Uses real owner Drive, synthetic bytes and demo DB.
// It permanently removes only its own tagged test file, never an existing file.
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore,Timestamp} from 'firebase-admin/firestore';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {resolve,join,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {loadVault} from '../../../scripts/drive-owner/vault.mjs';
import {oauthClient,OWNER_EMAIL,DRIVE_SCOPE} from '../../../scripts/drive-owner/oauth.mjs';
import {DriveStore} from '../drive-store.js';
import {AttachmentService} from '../service.js';
import {MAX_BYTES,RETENTION_MS,validateFile} from '../policy.js';

if (!process.argv.includes('--real-drive') || process.env.GCLOUD_PROJECT !== 'demo-cermatify-drive-live' ||
  process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || !process.env.LOCALAPPDATA) {
  throw new Error('Requires --real-drive and isolated demo-cermatify-drive-live emulator.');
}
const app=initializeApp({projectId:'demo-cermatify-drive-live'},'drive-live-test'),db=getFirestore(app);
let service,id,directory,now=Date.now(),result={realDrive:true,sizeBytes:MAX_BYTES,simulatedClock:true,checks:[]};
const check=name=>{result.checks.push(name);console.log(`PASS: ${name}`);};
try {
  const config=loadVault(resolve(process.env.LOCALAPPDATA,'Cermatify','Drive','owner.dpapi'));
  assert.equal(config.ownerEmail,OWNER_EMAIL);assert.equal(config.scope,DRIVE_SCOPE);
  const client=oauthClient(config);client.setCredentials({refresh_token:config.refreshToken});
  const {data}=await client.request({url:'https://www.googleapis.com/drive/v3/about',params:{fields:'user(emailAddress)'},timeout:15000});
  assert.equal(data.user.emailAddress.toLowerCase(),OWNER_EMAIL);check('owner OAuth and Drive identity verified');
  const drive=new DriveStore(client,'cermatify-local-demo');
  service=new AttachmentService({db,drive,clock:()=>now});
  const profile={status:'active',adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:Timestamp.fromMillis(now),verificationStatus:'verified'};
  await db.doc('users/drive-live-student').set({...profile,role:'customer'});
  await db.doc('users/drive-live-mentor').set({...profile,role:'mentor'});
  const order={userId:'drive-live-student',mentorId:'drive-live-mentor',layananId:'drive-live-service',status:'progress'};
  await db.doc('orders/drive-live-order').set(order);
  const roomId='drive-live-student_drive-live-mentor_drive-live-order';
  await db.doc(`chatRooms/${roomId}`).set({roomId,users:[order.userId,order.mentorId],orderId:'drive-live-order'});
  directory=await mkdtemp(join(tmpdir(),'cermatify-drive-live-'));
  const path=join(directory,'synthetic-50mb.pdf'),content=Buffer.alloc(MAX_BYTES,32);
  Buffer.from('%PDF-1.4\n% Synthetic verification file; no user data\n').copy(content);
  const meta={requestId:`live-${now}`,name:'synthetic-50mb.pdf',mimeType:'application/pdf',sizeBytes:MAX_BYTES,message:'Synthetic local verification only.'};
  await writeFile(path,content);
  const {md5}=await validateFile(path,meta);
  id=(await service.begin(order.userId,roomId,meta)).id;
  await service.upload(order.userId,roomId,id,path,md5);check('50 MiB uploaded to private app-owned Drive folder');
  const {stream}=await service.download(order.mentorId,roomId,id);
  let received=0;const digest=createHash('md5');
  for await(const chunk of stream){received+=chunk.length;digest.update(chunk);}
  assert.equal(received,MAX_BYTES);assert.equal(digest.digest('hex'),md5);check('mentor download checksum and exact 50 MiB match');
  const {files}=await service.metadata(order.userId,roomId);
  assert.equal(JSON.stringify(files).includes('googleapis'),false);
  assert.equal(JSON.stringify(files).includes('driveId'),false);check('client metadata contains no Drive locator or URL');
  now+=3600000;
  await db.doc('orders/drive-live-reorder').set({...order,approvedAt:Timestamp.fromMillis(now)});
  await service.reconcile(id);
  const expiry=now+RETENTION_MS;
  assert.equal((await db.doc(`driveAttachments/${id}`).get()).data().expiresAt.toMillis(),expiry);check('same-service approved reorder resets to 48h at original approval time');
  now=expiry;
  await assert.rejects(service.download(order.userId,roomId,id),error=>error.code==='expired');check('download denied at exact expiry using simulated clock');
  const deleted=await service.cleanup();assert.equal(deleted.failed,0);assert.equal(deleted.deleted,1);
  assert.equal((await db.doc(`driveAttachments/${id}`).get()).data().driveId,undefined);check('real Drive permanent deletion succeeded; locator removed from demo DB');
  result.ok=true;
} catch {
  result.ok=false;console.error('Live Drive verification failed. Raw provider errors and credentials are suppressed.');
} finally {
  if(service && id) {
    const record=(await db.doc(`driveAttachments/${id}`).get()).data();
    if(record?.driveId) {
      try {await service.drive.remove(record);result.cleanupFallbackSucceeded=true;}
      catch {result.cleanupPending=true;console.error('Only the tagged synthetic test file may need a cleanup retry.');}
    }
  }
  if(directory) {
    const absolute=resolve(directory),root=resolve(tmpdir());
    assert.equal(dirname(absolute).toLowerCase(),root.toLowerCase());assert.match(basename(absolute),/^cermatify-drive-live-/);
    await rm(absolute,{recursive:true,force:true});
  }
  await writeFile(resolve('build/drive-attachments/live-drive-verification.json'),JSON.stringify(result,null,2));
  await db.terminate();await deleteApp(app);
  process.exitCode=result.ok && !result.cleanupPending ? 0 : 1;
}
