import {readFileSync} from 'node:fs';
import {before,after,test} from 'node:test';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,writeBatch,serverTimestamp,Bytes} from 'firebase/firestore';

let env;
const room='chatRooms/student_mentor_order';
before(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-cermatify-drive-rules',firestore:{host:'127.0.0.1',port:8080,
    rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    for(const [id,role] of [['student','customer'],['mentor','mentor'],['other','customer'],['admin','admin']]) {
      await setDoc(doc(db,`users/${id}`),{role,status:'active',adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date()});
    }
    await setDoc(doc(db,'orders/order'),{userId:'student',mentorId:'mentor',layananId:'essay',status:'progress'});
    await setDoc(doc(db,room),{roomId:'student_mentor_order',users:['student','mentor'],orderId:'order'});
    const attachment={id:'file',name:'draft.pdf',mimeType:'application/pdf',sizeBytes:100,storage:'drive',state:'available',expiresAt:new Date()};
    await setDoc(doc(db,`${room}/messages/file`),{senderId:'student',receiverId:'mentor',message:'',timestamp:new Date(),attachment});
    await setDoc(doc(db,`${room}/attachments/file`),{metadata:attachment,senderId:'student',receiverId:'mentor',createdAt:new Date()});
    await setDoc(doc(db,'driveAttachments/file'),{driveId:'private-provider-id',state:'available'});
  });
});
after(async()=>{await env?.cleanup();});
const client=uid=>env.authenticatedContext(uid).firestore();
test('Drive locator, usage, worker and renewal records are server-only including direct admin clients',async()=>{
  for(const uid of ['student','mentor','other','admin']) for(const path of ['driveAttachments/file','driveAttachmentUsage/student',
    'driveAttachmentWorker/approvals','driveAttachmentExtensions/fake','driveAttachmentGroups/fake']) {
    await assertFails(getDoc(doc(client(uid),path)));
    await assertFails(setDoc(doc(client(uid),path),{state:'available'}));
  }
});
test('safe metadata and messages are visible only to the two parties or moderation admin',async()=>{
  for(const uid of ['student','mentor','admin']) await assertSucceeds(getDoc(doc(client(uid),`${room}/messages/file`)));
  await assertFails(getDoc(doc(client('other'),`${room}/messages/file`)));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),`${room}/messages/file`)));
});
test('a browser cannot forge Drive messages, change expiry or renew its own order',async()=>{
  const db=client('student');
  await assertFails(updateDoc(doc(db,`${room}/messages/file`),{'attachment.expiresAt':new Date(2099,1,1)}));
  await assertFails(updateDoc(doc(db,'orders/order'),{approvedAt:serverTimestamp()}));
  const batch=writeBatch(db),metadata={id:'fake',name:'draft.pdf',mimeType:'application/pdf',sizeBytes:3,storage:'drive',expiresAt:new Date(2099,1,1),state:'available'};
  batch.set(doc(db,`${room}/messages/fake`),{senderId:'student',receiverId:'mentor',message:'',timestamp:serverTimestamp(),attachment:metadata});
  batch.set(doc(db,`${room}/attachments/fake`),{metadata,senderId:'student',receiverId:'mentor',createdAt:serverTimestamp(),bytes:Bytes.fromUint8Array(new Uint8Array(3))});
  await assertFails(batch.commit());
});
