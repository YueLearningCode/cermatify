import {readFileSync} from 'node:fs';
import {after, before, beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {Bytes, doc, collection, getDoc, getDocs, query, where, documentId,
  setDoc, updateDoc, deleteDoc, serverTimestamp, writeBatch} from 'firebase/firestore';
import {publicProfileData} from '../functions/public-profile.js';

let env;
const roomId = 'customer_mentor_order1';
const roomPath = `chatRooms/${roomId}`;
const dbFor = uid => env.authenticatedContext(uid).firestore();
const metadata = (id, sizeBytes=9) => ({id, name:'draft.pdf', mimeType:'application/pdf', sizeBytes});
const message = (id, size=9) => ({senderId:'customer', receiverId:'mentor', message:'',
  timestamp:serverTimestamp(), readAt:null, attachment:metadata(id,size)});

function attachmentBatch(db, id, {size=9, actualSize=size, meta={}, fileChanges={}, messageChanges={}}={}) {
  const batch=writeBatch(db), info={...metadata(id,size),...meta};
  batch.update(doc(db,roomPath),{lastMessage:'Lampiran: draft.pdf',lastSenderId:'customer',updatedAt:serverTimestamp()});
  batch.set(doc(db,`${roomPath}/messages/${id}`),{...message(id,size),attachment:info,...messageChanges});
  batch.set(doc(db,`${roomPath}/attachments/${id}`),{
    metadata:info,senderId:'customer',receiverId:'mentor',createdAt:serverTimestamp(),
    bytes:Bytes.fromUint8Array(new Uint8Array(actualSize).fill(65)),...fileChanges,
  });
  return batch;
}

before(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-cermatify-chat',firestore:{
    host:'127.0.0.1',port:8080,rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8'),
  }});
});
beforeEach(async()=>{
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c=>{
    const db=c.firestore();
    for(const [id,role,nama] of [['customer','customer','Mahasiswa Satu'],['mentor','mentor','Mentor Pilihan'],['other','mentor','Mentor Lain'],['admin','admin','Admin']]) {
      const user={id,role,nama,status:'active',accountStatus:'active',verificationStatus:'verified',
        adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date(),email:`${id}@example.test`};
      await setDoc(doc(db,`users/${id}`),user);
      await setDoc(doc(db,`publicProfiles/${id}`),publicProfileData(id,user));
    }
    await setDoc(doc(db,'orders/order1'),{userId:'customer',mentorId:'mentor',status:'progress',layananId:'service'});
    await setDoc(doc(db,roomPath),{roomId,users:['customer','mentor'],orderId:'order1',updatedAt:new Date()});
  });
});
after(async()=>{await env?.cleanup();});

test('order mentor names resolve through scoped public profiles; private users stay denied',async()=>{
  const db=dbFor('customer');
  await assertFails(getDoc(doc(db,'users/mentor')));
  const result=await assertSucceeds(getDocs(query(collection(db,'publicProfiles'),
    where(documentId(),'in',['mentor']),where('role','==','mentor'))));
  assert.equal(result.docs[0].data().nama,'Mentor Pilihan');
});
test('order room creation binds both users to the persisted order',async()=>{
  const db=dbFor('customer');
  await assertSucceeds(setDoc(doc(db,'chatRooms/correct'),{
    roomId:'correct',users:['mentor','customer'],orderId:'order1',updatedAt:serverTimestamp()}));
  await assertFails(setDoc(doc(db,'chatRooms/wrong'),{
    roomId:'wrong',users:['customer','other'],orderId:'order1',updatedAt:serverTimestamp()}));
  await assertFails(setDoc(doc(db,'chatRooms/absent'),{
    roomId:'absent',users:['customer','mentor'],orderId:'missing',updatedAt:serverTimestamp()}));
});
test('text, member room queries and legacy support chats remain usable',async()=>{
  const db=dbFor('customer');
  await assertSucceeds(getDocs(query(collection(db,'chatRooms'),where('users','array-contains','customer'))));
  await assertSucceeds(setDoc(doc(db,`${roomPath}/messages/text`),{
    senderId:'customer',receiverId:'mentor',message:'Halo mentor',timestamp:serverTimestamp()}));
  await assertSucceeds(getDocs(collection(db,`${roomPath}/messages`)));
  await assertSucceeds(setDoc(doc(db,'chatRooms/support'),{
    roomId:'support',users:['customer','admin'],updatedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(doc(db,'chatRooms/support/messages/text'),{
    senderId:'customer',receiverId:'admin',message:'Bantuan',timestamp:serverTimestamp()}));
});
test('an atomic file and message are readable by both parties and moderation admin only',async()=>{
  await assertSucceeds(attachmentBatch(dbFor('customer'),'file').commit());
  for(const uid of ['customer','mentor','admin']) {
    const file=await assertSucceeds(getDoc(doc(dbFor(uid),`${roomPath}/attachments/file`)));
    assert.equal(file.data().bytes.toUint8Array().length,9);
  }
  await assertFails(getDoc(doc(dbFor('other'),`${roomPath}/attachments/file`)));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),`${roomPath}/attachments/file`)));
  for(const uid of ['customer','mentor','admin'])
    await assertFails(getDocs(collection(dbFor(uid),`${roomPath}/attachments`)));
});
test('a file or message cannot be published alone and failed batches leave no orphan',async()=>{
  const db=dbFor('customer');
  await assertFails(setDoc(doc(db,`${roomPath}/messages/orphan`),message('orphan')));
  await assertFails(setDoc(doc(db,`${roomPath}/attachments/orphan`),{
    metadata:metadata('orphan'),senderId:'customer',receiverId:'mentor',createdAt:serverTimestamp(),
    bytes:Bytes.fromUint8Array(new Uint8Array(9))}));
  await assertFails(attachmentBatch(db,'bad-size',{actualSize:8}).commit());
  await env.withSecurityRulesDisabled(async c=>{
    assert.equal((await getDoc(doc(c.firestore(),`${roomPath}/messages/bad-size`))).exists(),false);
    assert.equal((await getDoc(doc(c.firestore(),`${roomPath}/attachments/bad-size`))).exists(),false);
  });
});
test('700 KB is accepted and oversize, empty, byte-count mismatch or metadata extras are denied',async()=>{
  const db=dbFor('customer');
  await assertSucceeds(attachmentBatch(db,'limit',{size:716800}).commit());
  for(const [id,options] of [['large',{size:716801}],['empty',{size:0}],
    ['mismatch',{size:10,actualSize:9}],['extra',{meta:{url:'https://public.example/file'}}]])
    await assertFails(attachmentBatch(db,id,options).commit());
});
test('filename, extension, MIME and attachment ID must match the allowed metadata',async()=>{
  const db=dbFor('customer');
  for(const [id,meta] of [['path',{name:'../draft.pdf'}],['exe',{name:'draft.exe'}],
    ['html',{name:'draft.html',mimeType:'text/html'}],['mime',{mimeType:'image/png'}],
    ['id',{id:'another-message'}],['long',{name:`${'a'.repeat(121)}.pdf`}]] )
    await assertFails(attachmentBatch(db,id,{meta}).commit());
});
test('files cannot be overwritten, deleted, relinked or sent by an impersonated sender',async()=>{
  const db=dbFor('customer');
  await attachmentBatch(db,'immutable').commit();
  await assertFails(updateDoc(doc(db,`${roomPath}/attachments/immutable`),{bytes:Bytes.fromUint8Array(new Uint8Array(9))}));
  await assertFails(deleteDoc(doc(db,`${roomPath}/attachments/immutable`)));
  await assertFails(attachmentBatch(db,'forged',{messageChanges:{senderId:'mentor'},fileChanges:{senderId:'mentor'}}).commit());
  await assertFails(setDoc(doc(db,`${roomPath}/messages/reuse`),message('immutable')));
  await assertFails(updateDoc(doc(db,`${roomPath}/messages/immutable`),{attachment:metadata('other')}));
});
test('either direction of blocking prevents attachment writes while history remains readable',async()=>{
  const customer=dbFor('customer');
  await attachmentBatch(customer,'history').commit();
  for(const [first,second] of [['customer','mentor'],['mentor','customer']]) {
    await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),`userBlocks/${first}/blocked/${second}`),{createdAt:new Date()}));
    await assertFails(attachmentBatch(customer,`blocked-${first}`).commit());
    await assertSucceeds(getDoc(doc(customer,`${roomPath}/attachments/history`)));
    await env.withSecurityRulesDisabled(c=>deleteDoc(doc(c.firestore(),`userBlocks/${first}/blocked/${second}`)));
  }
});
test('disabled accounts cannot upload or fetch files; recipient receipts cannot mutate attachment data',async()=>{
  const customer=dbFor('customer'),mentor=dbFor('mentor');
  await attachmentBatch(customer,'receipt').commit();
  await assertSucceeds(updateDoc(doc(mentor,`${roomPath}/messages/receipt`),{readAt:serverTimestamp()}));
  await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'users/customer'),{accountStatus:'disabled'}));
  await assertFails(getDoc(doc(customer,`${roomPath}/attachments/receipt`)));
  await assertFails(attachmentBatch(customer,'inactive').commit());
});
test('a legacy room with wrong order participants cannot reveal messages or accept files',async()=>{
  await env.withSecurityRulesDisabled(async c=>{
    const db=c.firestore();
    await updateDoc(doc(db,roomPath),{users:['customer','other']});
    await setDoc(doc(db,`${roomPath}/messages/old`),{message:'Privat',senderId:'customer',receiverId:'other'});
  });
  await assertFails(getDoc(doc(dbFor('other'),`${roomPath}/messages/old`)));
  await assertFails(getDocs(collection(dbFor('customer'),`${roomPath}/messages`)));
  await assertFails(attachmentBatch(dbFor('customer'),'wrong-room').commit());
});
