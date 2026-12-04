import {createRequire} from 'node:module';
import {publicProfileData} from '../functions/public-profile.js';
const require=createRequire(new URL('../functions/package.json',import.meta.url));
const {initializeApp,deleteApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
if(process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot' || process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080' || process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099') throw new Error('Seed only local demo emulators; no production fallback.');
const app=initializeApp({projectId:'demo-cermatify-pilot'}),db=getFirestore(app),auth=getAuth(app);
try {
  const services=[['lkti','LKTI Competition','writing'],['esai','Essai Competition','writing'],['poster','Poster Competition','creative']];
  for(const [id,name,category] of services) await db.doc(`layanan/${id}`).set({name,type:'complink',harga:20000,competitionCategoryId:category});
  await db.doc('competitionCategories/writing').set({name:'Karya Tulis & Penelitian',active:true});
  await db.doc('competitionCategories/creative').set({name:'Desain & Media Kreatif',active:true});
  await db.doc('kampus/pilot-campus').set({nama:'Kampus Pilot Lokal'});
  await db.doc('jurusan/pilot-major').set({nama:'Bidang Akademik Pilot',kampusId:'pilot-campus'});
  const accounts=[...Array.from({length:5},(_,i)=>[`pilot-student-${i+1}`,`student${i+1}`,'customer']),...Array.from({length:3},(_,i)=>[`pilot-mentor-${i+1}`,`mentor${i+1}`,'mentor']),['pilot-admin','admin','admin'],['pilot-outsider','outsider','customer']];
  for(const [uid,label,role] of accounts) {
    const user={uid,email:`${label}@pilot.test`,password:'PilotLocal123!',emailVerified:true};
    try {await auth.createUser(user);} catch(error){if(error.code!=='auth/uid-already-exists'&&error.code!=='auth/email-already-exists')throw error;await auth.updateUser(uid,{email:user.email,password:user.password,emailVerified:true});}
    const ids=label==='mentor3'?['poster']:['lkti','esai'];
    const profile={id:uid,nama:`${role==='mentor'?'Mentor':role==='admin'?'Admin':'Mahasiswa'} ${label} (uji lokal)`,email:user.email,noTelp:'',role,status:'active',accountStatus:'active',verificationStatus:'verified',adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date(),createdAt:new Date(),kampus:'Kampus Pilot Lokal',kampusId:'pilot-campus',jurusan:'Bidang Akademik Pilot',jurusanId:'pilot-major',semester:'7',image:'',saldo:0,layananIds:role==='mentor'?ids:[],layanan:role==='mentor'?services.filter(s=>ids.includes(s[0])).map(s=>s[1]):[],bio:role==='mentor'?'Review struktur, tujuan dan metode proposal; mahasiswa tetap menulis revisinya sendiri.':''};
    await db.doc(`users/${uid}`).set(profile);await db.doc(`publicProfiles/${uid}`).set(publicProfileData(uid,profile));
  }
  const {createPilotService}=await import('../functions/pilot/service.js');
  const pilot=createPilotService(db);
  const start=Math.ceil((Date.now()+86400000)/1800000)*1800000;
  for(let m=1;m<=3;m++)for(let i=0;i<4;i++){
    try{await pilot.execute(`pilot-mentor-${m}`,{action:'availability',startAtMs:start+i*1800000});}
    catch(error){if(error.code!=='failed-precondition')throw error;}
  }
  if(process.argv.includes('--past-session')) {
    const id='local-past-confirmed-example',end=Math.floor((Date.now()-3600000)/1800000)*1800000;
    await db.doc(`pilotMentoringSlots/${id}`).set({mentorId:'pilot-mentor-1',startAtMs:end-1800000,endAtMs:end,active:true,bookingId:id,pendingCount:0});
    await db.doc(`pilotMentoringBookings/${id}`).set({studentId:'pilot-student-1',studentName:'Mahasiswa student1 (uji lokal)',mentorId:'pilot-mentor-1',mentorName:'Mentor mentor1 (uji lokal)',serviceId:'lkti',serviceName:'LKTI Competition (contoh sesi lampau lokal)',categoryId:'writing',slotId:id,startAtMs:end-1800000,endAtMs:end,durationMinutes:30,target:'Tentukan satu indikator tujuan proposal',obstacle:'Hasil belum terukur',deadlineMs:Date.now()+7*86400000,bringsDraft:true,status:'confirmed',meetingUrl:'https://meet.google.com/abc-defg-hij',mentorReadAtMs:end-3600000,summary:'',steps:[],createdAtMs:end-86400000,updatedAtMs:end,history:[],isLocalExample:true});
  }
  console.log('Seeded local demo: 5 students, 3 verified mentors, admin, outsider and future slots. Password: PilotLocal123! (emulator only).');
  if(process.argv.includes('--past-session'))console.log('Added an explicitly local past-session fixture for outcome/progress UI checks.');
} finally {await db.terminate();await deleteApp(app);}
