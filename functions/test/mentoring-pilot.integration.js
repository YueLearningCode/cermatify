import test, {before, beforeEach, after} from 'node:test';
import assert from 'node:assert/strict';
import {initializeApp, deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {createPilotService, validateMeet} from '../pilot/service.js';

if (!process.env.FIRESTORE_EMULATOR_HOST || process.env.GCLOUD_PROJECT !== 'demo-cermatify-pilot') throw new Error('Use only the local demo-cermatify-pilot emulators.');
const app = initializeApp({projectId:'demo-cermatify-pilot'}), db = getFirestore(app);
const BASE = Date.UTC(2030,0,1), DAY=86400000, HALF=1800000;
let clock, service;
const profile = role => ({role,status:'active',accountStatus:'active',adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date(),verificationStatus:'verified',nama:role,layananIds:['lkti'],layanan:['LKTI Competition']});
const execute = (uid,action,data={}) => service.execute(uid,{action,...data});
const rejected = async (promise,code) => assert.rejects(promise,error => error.code === code);
async function slot(offset=DAY) { return (await execute('mentor','availability',{startAtMs:BASE+offset})).slotId; }
async function request(slotId,uid='student') { return (await execute(uid,'request',{slotId,serviceId:'lkti',target:'Perjelas tujuan proposal',obstacle:'Indikator hasil belum terukur',deadlineMs:BASE+10*DAY,bringsDraft:true})).bookingId; }
async function confirm(id) { await execute('mentor','readBrief',{bookingId:id}); return execute('mentor','respond',{bookingId:id,decision:'confirmed',meetingUrl:'https://meet.google.com/abc-defg-hij'}); }
const booking = async id => (await db.doc(`pilotMentoringBookings/${id}`).get()).data();
before(async()=>{ await db.doc('test/connection').set({local:true}); });
beforeEach(async()=>{
  const response=await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-cermatify-pilot/databases/(default)/documents`,{method:'DELETE'}); assert(response.ok);
  clock=BASE; service=createPilotService(db,{now:()=>clock});
  await Promise.all(['student','other','outsider','mentor','mentor2','admin'].map(uid=>db.doc(`users/${uid}`).set(profile(uid.startsWith('mentor')?'mentor':uid==='admin'?'admin':'customer'))));
  await db.doc('layanan/lkti').set({name:'LKTI Competition',type:'complink',competitionCategoryId:'writing'});
  await db.doc('layanan/paper').set({name:'Cermat Paper',type:'paperlink'});
  await db.doc('competitionCategories/writing').set({name:'Karya Tulis & Penelitian',active:true});
});
after(async()=>{await db.terminate();await deleteApp(app);});

test('student → brief read → confirmation → summary → step completed → private feedback and repeat booking',async()=>{
  const slotId=await slot(),id=await request(slotId);
  await rejected(execute('mentor','respond',{bookingId:id,decision:'confirmed',meetingUrl:'https://meet.google.com/abc-defg-hij'}),'failed-precondition');
  await execute('mentor','savePreparation',{bookingId:id,note:'Persiapan pribadi'});
  assert.equal((await execute('student','bootstrap')).preparations.length,0);
  assert.equal((await execute('mentor','bootstrap')).preparations[0].note,'Persiapan pribadi');
  await confirm(id);
  assert.equal((await booking(id)).status,'confirmed');
  assert.equal((await booking(id)).endAtMs-(await booking(id)).startAtMs,HALF);
  await rejected(execute('mentor','complete',{bookingId:id,summary:'Terlalu awal',steps:[{instruction:'Revisi',dueAtMs:BASE+5*DAY}]}),'failed-precondition');
  clock=BASE+DAY+HALF;
  await execute('mentor','complete',{bookingId:id,summary:'Tujuan dipersempit menjadi satu hasil terukur.',steps:[{instruction:'Tuliskan indikator dan cara mengukurnya',dueAtMs:clock+3*DAY}]});
  await execute('student','progress',{bookingId:id,stepId:'step-1',done:true});
  assert.equal((await booking(id)).steps[0].done,true);
  await execute('student','feedback',{bookingId:id,score:4,comment:'Saya memahami revisinya.'});
  await execute('mentor','feedback',{bookingId:id,score:5,comment:'Konteks cukup.'});
  const student=await execute('student','bootstrap'),mentor=await execute('mentor','bootstrap'),admin=await execute('admin','bootstrap');
  assert.equal(student.ownFeedback.length,1); assert.equal(student.adminFeedback,undefined);
  assert.equal(mentor.ownFeedback.length,1); assert.equal(mentor.ownFeedback[0].comment,'Konteks cukup.');
  assert.equal(admin.adminFeedback.length,2); assert.equal(admin.metrics.participantsWithOneStepIn7Days,1);
  const nextSlot=await slot(3*DAY),next=await request(nextSlot);
  assert.notEqual(id,next); assert.equal((await execute('student','bootstrap')).bookings.length,2);
  await execute('student','report',{bookingId:id,details:'Meminta peninjauan hasil sesi.'});
  assert.equal((await db.collection('moderationReports').get()).docs[0].data().reason,'Lainnya');
});
test('concurrent mentor confirmations reserve a slot exactly once and resolve the other request',async()=>{
  const s=await slot(),a=await request(s),b=await request(s,'other');
  await Promise.all([a,b].map(bookingId=>execute('mentor','readBrief',{bookingId})));
  const outcomes=await Promise.allSettled([a,b].map(bookingId=>execute('mentor','respond',{bookingId,decision:'confirmed',meetingUrl:'https://meet.google.com/abc-defg-hij'})));
  assert.equal(outcomes.filter(r=>r.status==='fulfilled').length,1);
  const statuses=await Promise.all([a,b].map(async id=>(await booking(id)).status));
  assert.equal(statuses.filter(s=>s==='confirmed').length,1);assert.equal(statuses.filter(s=>s==='declined').length,1);
  assert((await db.doc(`pilotMentoringSlots/${s}`).get()).data().bookingId);
});
test('cancellation releases confirmed slot and admin can reschedule atomically',async()=>{
  const s=await slot(),next=await slot(2*DAY),id=await request(s); await confirm(id);
  await rejected(execute('student','reschedule',{bookingId:id,slotId:next,reason:'Ganti jadwal'}),'permission-denied');
  await execute('admin','reschedule',{bookingId:id,slotId:next,reason:'Disepakati kedua pihak'});
  assert.equal((await booking(id)).slotId,next);assert.equal((await db.doc(`pilotMentoringSlots/${s}`).get()).data().bookingId,null);
  assert.equal((await db.doc(`pilotMentoringSlots/${next}`).get()).data().bookingId,id);
  await execute('student','cancel',{bookingId:id,reason:'Ada perubahan agenda'});
  assert.equal((await booking(id)).status,'cancelled');assert.equal((await db.doc(`pilotMentoringSlots/${next}`).get()).data().bookingId,null);
  const other=await request(next,'other');await confirm(other);assert.equal((await booking(other)).status,'confirmed');
});
test('pending rejection, slot closing, no-show and manual reminder enforce role/time rules',async()=>{
  const s=await slot(),id=await request(s);
  await rejected(execute('mentor','closeSlot',{slotId:s}),'failed-precondition');
  await execute('mentor','readBrief',{bookingId:id});
  await execute('mentor','respond',{bookingId:id,decision:'declined',reason:'Kebutuhan di luar keahlian'});
  await execute('mentor','closeSlot',{slotId:s});
  await rejected(request(s,'other'),'failed-precondition');
  const s2=await slot(2*DAY),id2=await request(s2);await confirm(id2);
  await execute('admin','reminder',{bookingId:id2,reason:'Reminder sudah dikirim manual melalui kanal yang disepakati'});
  await rejected(execute('admin','noShow',{bookingId:id2,party:'student',reason:'Belum hadir'}),'failed-precondition');
  clock=BASE+2*DAY+HALF;
  await rejected(execute('mentor','noShow',{bookingId:id2,party:'student',reason:'Tidak hadir'}),'permission-denied');
  await execute('admin','noShow',{bookingId:id2,party:'student',reason:'Sudah dikonfirmasi admin'});
  assert.equal((await booking(id2)).status,'no_show');assert.equal((await db.doc(`pilotMentoringSlots/${s2}`).get()).data().bookingId,null);
});
test('outsiders cannot read or mutate session context, preparations, feedback or reports through API',async()=>{
  const id=await request(await slot());await confirm(id);
  assert.equal((await execute('outsider','bootstrap')).bookings.length,0);
  for(const [action,extra] of [['cancel',{reason:'Coba'}],['setMeeting',{meetingUrl:'https://meet.google.com/abc-defg-hij'}],['readBrief',{}],['savePreparation',{note:'Coba'}],['feedback',{score:5,comment:'Coba'}],['report',{details:'Coba'}]]) {
    await rejected(execute('outsider',action,{bookingId:id,...extra}),'permission-denied');
  }
  await rejected(execute('student','availability',{startAtMs:BASE+3*DAY}),'permission-denied');
  await rejected(execute('mentor2','closeSlot',{slotId:(await booking(id)).slotId}),'permission-denied');
  await db.doc('users/outsider').update({accountStatus:'disabled'});
  await rejected(execute('outsider','bootstrap'),'permission-denied');
});
test('invalid brief, non-competition service, duplicate request, overlapping granularity and unsafe URLs fail',async()=>{
  const s=await slot();
  await rejected(execute('student','request',{slotId:s,serviceId:'paper',target:'T',obstacle:'O',deadlineMs:BASE+DAY}),'invalid-argument');
  await rejected(execute('student','request',{slotId:s,serviceId:'lkti',target:'',obstacle:'O',deadlineMs:BASE+DAY}),'invalid-argument');
  await rejected(execute('student','request',{slotId:s,serviceId:'lkti',target:'T',obstacle:'O',deadlineMs:Number.MAX_SAFE_INTEGER}),'invalid-argument');
  await rejected(execute('mentor','availability',{startAtMs:BASE+DAY+60000}),'invalid-argument');
  const id=await request(s);await rejected(request(s),'already-exists');
  await execute('mentor','readBrief',{bookingId:id});
  for(const meetingUrl of ['https://evil.test/abc-defg-hij','https://meet.google.com.evil.test/abc-defg-hij','javascript:alert(1)','https://user:secret@meet.google.com/abc-defg-hij','https://meet.google.com/abc-defg-hij?x=private']) await rejected(execute('mentor','respond',{bookingId:id,decision:'confirmed',meetingUrl}),'invalid-argument');
  assert.equal(validateMeet('https://meet.google.com/abc-defg-hij'),'https://meet.google.com/abc-defg-hij');
});
test('steps are limited to 1–3 and only the participant can update progress; seven-day outcome is not reset by undo',async()=>{
  const id=await request(await slot());await confirm(id);clock=BASE+DAY+HALF;
  await rejected(execute('mentor','complete',{bookingId:id,summary:'S',steps:[]}),'invalid-argument');
  await execute('mentor','complete',{bookingId:id,summary:'S',steps:[{instruction:'Revisi tujuan',dueAtMs:clock+10*DAY}]});
  await rejected(execute('mentor','progress',{bookingId:id,stepId:'step-1',done:true}),'permission-denied');
  clock+=8*DAY;await execute('student','progress',{bookingId:id,stepId:'step-1',done:true});
  assert.equal((await execute('admin','bootstrap')).metrics.participantsWithOneStepIn7Days,0);
  await execute('student','progress',{bookingId:id,stepId:'step-1',done:false});
  assert((await booking(id)).steps[0].firstDoneAtMs);assert.equal((await booking(id)).steps[0].done,false);
});
test('guard refuses a non-demo Firestore project even when an emulator host exists',async()=>{
  const unsafe=createPilotService({projectId:'cermatify'});
  await rejected(unsafe.execute('student',{action:'bootstrap'}),'failed-precondition');
});
