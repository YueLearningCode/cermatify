import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {loadVault} from '../drive-owner/vault.mjs';
import {oauthClient,OWNER_EMAIL,DRIVE_SCOPE} from '../drive-owner/oauth.mjs';
import {DriveStore} from '../../functions/drive/drive-store.js';
import {AttachmentService} from '../../functions/drive/service.js';
const require=createRequire(new URL('../../functions/package.json',import.meta.url));
const {initializeApp,deleteApp}=require('firebase-admin/app'),{getFirestore,Timestamp}=require('firebase-admin/firestore');
if(!process.argv.includes('--synthetic-only')||process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot'||
  process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||!process.env.LOCALAPPDATA)throw new Error('Synthetic local demo cleanup only.');
const app=initializeApp({projectId:'demo-cermatify-pilot'},'drive-fixture-cleanup'),db=getFirestore(app);
try {
  const envelope=loadVault(resolve(process.env.LOCALAPPDATA,'Cermatify','Drive','owner.dpapi'));
  if(envelope.ownerEmail!==OWNER_EMAIL||envelope.scope!==DRIVE_SCOPE)throw new Error('Drive owner mismatch');
  const client=oauthClient(envelope);client.setCredentials({refresh_token:envelope.refreshToken});
  const service=new AttachmentService({db,drive:new DriveStore(client,'cermatify-local-demo')});
  const files=await db.collection('driveAttachments').where('studentId','==','temp-student').get(),ids=[];
  for(const doc of files.docs) {
    const file=doc.data();
    if(file.state==='deleted')continue;
    if(file.name!=='pilot-draft.pdf'||file.mentorId!=='temp-mentor'||file.serviceId!=='temp-essay'||
      file.orderId!=='temp-order'||file.roomId!=='temp-mentor_temp-student_temp-order') {
      throw new Error('Unexpected non-fixture attachment; refusing cleanup');
    }
    ids.push(doc.id);
    await doc.ref.update({expiresAt:Timestamp.fromMillis(0),cleanupAt:Timestamp.fromMillis(0),
      lastRetentionAt:Timestamp.fromMillis(Date.now()+365*86400000)});
  }
  const result=await service.cleanup(100,ids);
  console.log(`Synthetic fixtures only: ${result.deleted} permanently removed; ${result.failed} awaiting retry.`);
  if(result.failed)process.exitCode=1;
} catch {
  console.error('Synthetic cleanup incomplete. Raw provider errors and credentials are suppressed.');process.exitCode=1;
} finally {await db.terminate();await deleteApp(app);}
