import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
if(process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw new Error('Local emulator only.');
const endpoint='http://127.0.0.1:5001/demo-cermatify-pilot/asia-southeast2/mentoringPilot';
async function login(email){
  const response=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-cermatify-pilot-local-api-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'PilotLocal123!',returnSecureToken:true})});
  assert(response.ok,'Local login failed');const data=await response.json();return data.idToken;
}
async function call(token,action,data={},status='OK'){
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify({data:{...data,action}}),signal:AbortSignal.timeout(60000)});
  const body=await response.json();
  if(status!=='OK'){assert.equal(body.error?.status,status);return;}
  assert(response.ok && !body.error,`Callable ${action} failed: ${body.error?.status ?? response.status}`);
  return body.result;
}
const student=await login('student1@pilot.test'),mentor=await login('mentor1@pilot.test'),admin=await login('admin@pilot.test'),outsider=await login('outsider@pilot.test');
await call(null,'bootstrap',{},'UNAUTHENTICATED');
const initial=await call(student,'bootstrap');assert.equal(initial.role,'customer');
const slot=initial.slots.find(s=>s.mentorId==='pilot-mentor-1'&&s.active&&!s.reserved&&s.startAtMs>Date.now());assert(slot);
const {bookingId}=await call(student,'request',{slotId:slot.id,serviceId:'lkti',target:'Perjelas indikator proposal (uji lokal)',obstacle:'Hasil belum terukur',deadlineMs:Date.now()+10*86400000,studentId:'pilot-outsider'});
await call(outsider,'cancel',{bookingId,reason:'Coba akses sesi lain'},'PERMISSION_DENIED');
await call(mentor,'readBrief',{bookingId});
await call(mentor,'respond',{bookingId,decision:'confirmed',meetingUrl:'https://meet.google.com/abc-defg-hij'});
const confirmed=(await call(student,'bootstrap')).bookings.find(b=>b.id===bookingId);assert.equal(confirmed.status,'confirmed');assert.equal(confirmed.studentId,'pilot-student-1');
const past='local-past-confirmed-example';
await call(mentor,'complete',{bookingId:past,summary:'Sepakati satu hasil terukur (uji lokal).',steps:[{instruction:'Tambahkan satu indikator dan cara mengukurnya',dueAtMs:Date.now()+7*86400000}]});
await call(student,'progress',{bookingId:past,stepId:'step-1',done:true});
assert.equal((await call(student,'bootstrap')).bookings.find(b=>b.id===past).steps[0].done,true);
await call(student,'feedback',{bookingId:past,score:4,comment:'Feedback mahasiswa privat (uji lokal).'});
await call(mentor,'feedback',{bookingId:past,score:5,comment:'Feedback mentor privat (uji lokal).'});
const own=await call(student,'bootstrap'),other=await call(mentor,'bootstrap'),overview=await call(admin,'bootstrap');
assert.equal(own.adminFeedback,undefined);assert(!own.ownFeedback.some(f=>f.authorId==='pilot-mentor-1'));
assert(!other.ownFeedback.some(f=>f.authorId==='pilot-student-1'));assert.equal(overview.metrics.participantsWithOneStepIn7Days,1);
assert.equal((await call(outsider,'bootstrap')).bookings.length,0);
await call(student,'report',{bookingId:past,details:'Permintaan tinjauan pilot lokal.'});
// Leave the local example unchecked so the UI can demonstrate progress itself.
await call(student,'progress',{bookingId:past,stepId:'step-1',done:false});
writeFileSync('build/pilot-mentoring/callable-smoke.json',JSON.stringify({passed:true,authenticatedRoles:['customer','mentor','admin'],unauthenticatedDenied:true,nonParticipantDenied:true,forgedStudentIdIgnored:true,bookingConfirmed:true,summaryAndProgressSaved:true,feedbackPrivate:true,existingModerationUsed:true,project:'demo-cermatify-pilot',note:'Local fixtures only; no live participant outcomes.'},null,2)+'\n');
console.log('Local callable smoke passed: Auth roles, booking, summary, revision progress, feedback privacy and reporting.');
