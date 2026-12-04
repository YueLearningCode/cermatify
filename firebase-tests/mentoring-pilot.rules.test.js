import {readFileSync} from 'node:fs';
import {before,after,test} from 'node:test';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,getDocs,collection,query,where} from 'firebase/firestore';
if(!process.env.FIRESTORE_EMULATOR_HOST || process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot')throw new Error('Local demo emulator only.');
let env;
before(async()=>{
  env=await initializeTestEnvironment({projectId:'demo-cermatify-pilot',firestore:{rules:readFileSync('../pilot/firestore.rules','utf8')}});
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore();
    for(const uid of ['student','mentor','outsider','admin']) await setDoc(doc(db,'users',uid),{role:uid==='admin'?'admin':uid==='mentor'?'mentor':'customer',status:'active',adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date()});
    await setDoc(doc(db,'pilotMentoringBookings','session1'),{studentId:'student',mentorId:'mentor',target:'Private brief',meetingUrl:'https://meet.google.com/abc-defg-hij',summary:'Private notes'});
    await setDoc(doc(db,'pilotMentoringFeedback','studentfeedback'),{authorId:'student',bookingId:'session1',comment:'Private student feedback'});
    await setDoc(doc(db,'pilotMentoringFeedback','mentorfeedback'),{authorId:'mentor',bookingId:'session1',comment:'Private mentor feedback'});
    await setDoc(doc(db,'pilotMentoringPreparations','session1'),{mentorId:'mentor',note:'Private preparation'});
  });
});
after(async()=>{await env?.cleanup();});
test('brief/Meet/summary are participants/admin only and cannot be publicly listed',async()=>{
  for(const uid of ['student','mentor','admin']) await assertSucceeds(getDoc(doc(env.authenticatedContext(uid).firestore(),'pilotMentoringBookings','session1')));
  for(const ctx of [env.unauthenticatedContext(),env.authenticatedContext('outsider')]) await assertFails(getDoc(doc(ctx.firestore(),'pilotMentoringBookings','session1')));
  await assertFails(getDocs(collection(env.authenticatedContext('outsider').firestore(),'pilotMentoringBookings')));
});
test('participant-filtered history queries are allowed; unrelated history is denied',async()=>{
  await assertSucceeds(getDocs(query(collection(env.authenticatedContext('student').firestore(),'pilotMentoringBookings'),where('studentId','==','student'))));
  await assertFails(getDocs(query(collection(env.authenticatedContext('outsider').firestore(),'pilotMentoringBookings'),where('studentId','==','student'))));
});
test('feedback is visible only to its author and admin, never automatically to counterpart',async()=>{
  await assertSucceeds(getDoc(doc(env.authenticatedContext('student').firestore(),'pilotMentoringFeedback','studentfeedback')));
  await assertSucceeds(getDoc(doc(env.authenticatedContext('admin').firestore(),'pilotMentoringFeedback','studentfeedback')));
  await assertFails(getDoc(doc(env.authenticatedContext('mentor').firestore(),'pilotMentoringFeedback','studentfeedback')));
  await assertFails(getDoc(doc(env.authenticatedContext('student').firestore(),'pilotMentoringFeedback','mentorfeedback')));
});
test('preparation is mentor/admin private and every direct pilot write is denied, including admin',async()=>{
  await assertSucceeds(getDoc(doc(env.authenticatedContext('mentor').firestore(),'pilotMentoringPreparations','session1')));
  await assertFails(getDoc(doc(env.authenticatedContext('student').firestore(),'pilotMentoringPreparations','session1')));
  for(const uid of ['student','mentor','admin']) for(const name of ['pilotMentoringBookings','pilotMentoringSlots','pilotMentoringFeedback','pilotMentoringPreparations']) await assertFails(setDoc(doc(env.authenticatedContext(uid).firestore(),name,'forged'),{authorId:uid,studentId:uid,mentorId:uid}));
});
