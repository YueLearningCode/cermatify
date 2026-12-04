import {readFileSync} from 'node:fs';
import {before,beforeEach,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,collection,getDoc,getDocs,query,where,writeBatch,setDoc,updateDoc,deleteDoc,serverTimestamp} from 'firebase/firestore';

let env;
const client=uid=>env.authenticatedContext(uid).firestore();
const anonymous=()=>env.unauthenticatedContext().firestore();
const reviewData=(changes={})=>({orderId:'completed',authorId:'student',rating:4,
  comment:'Pendampingan membantu saya memahami langkah revisi proposal.',publicName:'Alya P.',
  publicConsent:true,publicConsentAt:serverTimestamp(),moderationStatus:'pending',revision:1,
  createdAt:serverTimestamp(),updatedAt:serverTimestamp(),moderatedAt:null,moderatedBy:'',moderationNote:'',...changes});
function submit(db,id='review-one',changes={}) {
  const data=reviewData(changes),batch=writeBatch(db);
  batch.set(doc(db,`serviceReviews/${id}`),data);
  batch.set(doc(db,`orderReviewLocks/${data.orderId}`),{reviewId:id,authorId:data.authorId,createdAt:serverTimestamp()});
  return batch.commit();
}
async function moderate(db,id='review-one',publish=true,publicChanges={}) {
  const data=(await getDoc(doc(db,`serviceReviews/${id}`))).data(),batch=writeBatch(db);
  batch.update(doc(db,`serviceReviews/${id}`),{moderationStatus:publish?'approved':'rejected',moderatedAt:serverTimestamp(),
    moderatedBy:'admin',moderationNote:'',updatedAt:serverTimestamp()});
  if(publish)batch.set(doc(db,`publicTestimonials/${id}`),{rating:data.rating,quote:data.comment,displayName:data.publicName,
    revision:data.revision,publishedAt:serverTimestamp(),...publicChanges});
  else batch.delete(doc(db,`publicTestimonials/${id}`));
  return batch.commit();
}
async function edit(db,id='review-one',{consent=true,removePublic=true,...changes}={}) {
  const data=(await getDoc(doc(db,`serviceReviews/${id}`))).data(),batch=writeBatch(db);
  batch.update(doc(db,`serviceReviews/${id}`),{publicConsent:consent,publicConsentAt:consent?serverTimestamp():null,
    moderationStatus:consent?'pending':'private',revision:data.revision+1,updatedAt:serverTimestamp(),
    moderatedAt:null,moderatedBy:'',moderationNote:'',...changes});
  if(removePublic)batch.delete(doc(db,`publicTestimonials/${id}`));
  return batch.commit();
}
before(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-cermatify-service-reviews',firestore:{host:'127.0.0.1',port:8080,
    rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
});
beforeEach(async()=>{
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    for(const [uid,role] of [['student','customer'],['other','customer'],['mentor','mentor'],['admin','admin'],['disabled','customer']]) {
      await setDoc(doc(db,`users/${uid}`),{role,status:uid==='disabled'?'inactive':'active',adultConfirmed:true,
        accountStatus:'active',termsVersion:'2026-11-01',termsAcceptedAt:new Date()});
    }
    for(const [id,status,userId] of [['completed','completed','student'],['completed-two','completed','student'],
      ['pending','progress','student'],['foreign','completed','other'],['disabled-order','completed','disabled'],['mentor-order','completed','mentor']]) {
      await setDoc(doc(db,`orders/${id}`),{status,userId,mentorId:'mentor',layananId:'essay',price:20000});
    }
  });
});
after(async()=>{await env?.cleanup();});

test('customer creates one pending review only for their completed order; private comments are not public',async()=>{
  const db=client('student');
  await assertSucceeds(getDoc(doc(db,'orderReviewLocks/completed')));
  await assertSucceeds(submit(db));
  const data=(await getDoc(doc(db,'serviceReviews/review-one'))).data();
  assert.equal(data.moderationStatus,'pending');
  assert.equal((await getDocs(collection(anonymous(),'publicTestimonials'))).size,0);
  await assertFails(submit(db,'duplicate'));
  await assertFails(submit(db,'pending-order',{orderId:'pending'}));
  await assertFails(submit(db,'another-customer',{orderId:'foreign'}));
});
test('private feedback accepts rating without a public quote and cannot be published without consent',async()=>{
  await assertSucceeds(submit(client('student'),'private',{publicConsent:false,publicConsentAt:null,publicName:'',comment:'',moderationStatus:'private'}));
  await assertFails(moderate(client('admin'),'private'));
  await assertFails(updateDoc(doc(client('admin'),'serviceReviews/private'),{publicConsent:true,moderationStatus:'approved'}));
  await assertSucceeds(edit(client('student'),'private',{publicName:'Pengguna A',comment:'Sekarang saya mengizinkan kutipan pengalaman ini ditampilkan.'}));
  await assertSucceeds(moderate(client('admin'),'private'));
});
test('rating boundaries, blank public identity/quote, extra fields and dishonest review state are rejected',async()=>{
  for(const change of [{rating:0},{rating:6},{rating:4.5},{comment:' ' .repeat(50)},{comment:'singkat'},
    {comment:'x'.repeat(601)},{publicName:' '},{publicName:'x'.repeat(61)},{email:'private@example.test'},
    {moderationStatus:'approved'},{revision:2},{moderatedBy:'admin'},{publicConsentAt:null}]) {
    await assertFails(submit(client('student'),'invalid',change));
  }
});
test('mentors, disabled accounts and anonymous callers cannot submit; private review lists stay scoped',async()=>{
  await assertFails(submit(client('mentor'),'mentor-review',{authorId:'mentor',orderId:'mentor-order'}));
  await assertFails(submit(client('disabled'),'disabled-review',{authorId:'disabled',orderId:'disabled-order'}));
  await assertFails(submit(anonymous()));
  await submit(client('student'));
  await assertSucceeds(getDocs(query(collection(client('student'),'serviceReviews'),where('authorId','==','student'))));
  await assertFails(getDoc(doc(client('mentor'),'serviceReviews/review-one')));
  await assertFails(getDoc(doc(client('other'),'serviceReviews/review-one')));
  await assertFails(getDocs(collection(anonymous(),'serviceReviews')));
  await assertFails(getDocs(collection(client('student'),'serviceReviews')));
  await assertSucceeds(getDocs(collection(client('admin'),'serviceReviews')));
});
test('admin approval atomically publishes only allowed fields, including a low rating',async()=>{
  await submit(client('student'),'review-one',{rating:1});
  await assertFails(updateDoc(doc(client('admin'),'serviceReviews/review-one'),{moderationStatus:'approved',moderatedAt:serverTimestamp(),
    moderatedBy:'admin',updatedAt:serverTimestamp()}));
  await assertSucceeds(moderate(client('admin')));
  const publicReview=(await getDoc(doc(anonymous(),'publicTestimonials/review-one'))).data();
  assert.equal(publicReview.rating,1);
  assert.deepEqual(Object.keys(publicReview).sort(),['displayName','publishedAt','quote','rating','revision']);
  await assertFails(moderate(client('admin'),'review-one',true,{authorId:'student'}));
  await assertFails(moderate(client('admin'),'review-one',true,{quote:'Admin changed the customer quote.'}));
  await assertFails(moderate(client('admin'),'review-one',true,{rating:5}));
});
test('customer cannot self-publish or impersonate another author; publication requires the locked review',async()=>{
  await submit(client('student'));
  await assertFails(moderate(client('student')));
  await assertFails(setDoc(doc(client('student'),'publicTestimonials/fake'),{rating:5,quote:'fake',displayName:'fake'}));
  await assertFails(updateDoc(doc(client('student'),'serviceReviews/review-one'),{authorId:'other'}));
  await assertFails(updateDoc(doc(client('student'),'orderReviewLocks/completed'),{reviewId:'another'}));
  await assertFails(setDoc(doc(client('student'),'serviceReviews/no-lock'),reviewData({orderId:'completed-two'})));
});
test('editing approved text requires deletion of the old public copy, then fresh moderation',async()=>{
  const db=client('student');await submit(db);await moderate(client('admin'));
  await assertFails(edit(db,'review-one',{comment:'Perubahan ini membutuhkan persetujuan publikasi yang baru.',removePublic:false}));
  await assertSucceeds(edit(db,'review-one',{comment:'Perubahan ini membutuhkan persetujuan publikasi yang baru.'}));
  assert.equal((await getDoc(doc(anonymous(),'publicTestimonials/review-one'))).exists(),false);
  const review=(await getDoc(doc(db,'serviceReviews/review-one'))).data();assert.equal(review.revision,2);assert.equal(review.moderationStatus,'pending');
  await assertSucceeds(moderate(client('admin')));
  assert.equal((await getDoc(doc(anonymous(),'publicTestimonials/review-one'))).data().revision,2);
});
test('withdrawal removes the public copy immediately and admin cannot republish the old consent',async()=>{
  const db=client('student');await submit(db);await moderate(client('admin'));
  await assertFails(edit(db,'review-one',{consent:false,removePublic:false}));
  await assertSucceeds(edit(db,'review-one',{consent:false}));
  assert.equal((await getDoc(doc(anonymous(),'publicTestimonials/review-one'))).exists(),false);
  await assertFails(moderate(client('admin')));
  await assertFails(deleteDoc(doc(client('other'),'publicTestimonials/review-one')));
});
test('pending approval and withdrawal cannot leave a stale public record under concurrent writes',async()=>{
  const db=client('student');await submit(db);
  await Promise.allSettled([moderate(client('admin')),edit(db,'review-one',{consent:false})]);
  const review=(await getDoc(doc(db,'serviceReviews/review-one'))).data();
  const published=await getDoc(doc(anonymous(),'publicTestimonials/review-one'));
  if(!review.publicConsent || review.moderationStatus!=='approved')assert.equal(published.exists(),false);
  else assert.equal(published.data().revision,review.revision);
});
test('two simultaneous submissions cannot create two reviews for one order',async()=>{
  const results=await Promise.allSettled([submit(client('student'),'first'),submit(client('student'),'second')]);
  assert.equal(results.filter(result=>result.status==='fulfilled').length,1);
  const reviews=await getDocs(collection(client('admin'),'serviceReviews'));
  assert.equal(reviews.size,1);
});
test('rejection and unpublication keep the original private review and lock immutable',async()=>{
  await submit(client('student'));await moderate(client('admin'));
  await assertSucceeds(moderate(client('admin'),'review-one',false));
  assert.equal((await getDoc(doc(anonymous(),'publicTestimonials/review-one'))).exists(),false);
  assert.equal((await getDoc(doc(client('student'),'serviceReviews/review-one'))).data().moderationStatus,'rejected');
  await assertFails(deleteDoc(doc(client('student'),'serviceReviews/review-one')));
  await assertFails(deleteDoc(doc(client('admin'),'orderReviewLocks/completed')));
});
test('public permission can be withdrawn after an old order has been archived',async()=>{
  await submit(client('student'));await moderate(client('admin'));
  await env.withSecurityRulesDisabled(context=>deleteDoc(doc(context.firestore(),'orders/completed')));
  await assertSucceeds(edit(client('student'),'review-one',{consent:false}));
  await assertSucceeds(getDoc(doc(client('student'),'orderReviewLocks/completed')));
});
