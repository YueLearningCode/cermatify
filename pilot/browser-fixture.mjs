import {createRequire} from 'node:module';
const require=createRequire(process.cwd()+'/functions/package.json');
const {initializeApp,deleteApp}=require('firebase-admin/app'),{getFirestore}=require('firebase-admin/firestore');
if(process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw new Error('Local demo only.');
const app=initializeApp({projectId:'demo-cermatify-pilot'}),db=getFirestore(app);
try{
 const end=Math.floor((Date.now()-3600000)/1800000)*1800000,id='local-browser-session';
 await db.doc(`pilotMentoringSlots/${id}`).set({mentorId:'pilot-mentor-1',startAtMs:end-1800000,endAtMs:end,active:true,bookingId:id,pendingCount:0});
 await db.doc(`pilotMentoringBookings/${id}`).set({studentId:'pilot-student-2',studentName:'Mahasiswa student2 (uji lokal)',mentorId:'pilot-mentor-1',mentorName:'Mentor mentor1 (uji lokal)',serviceId:'lkti',serviceName:'LKTI Competition (contoh sesi lampau lokal)',categoryId:'writing',slotId:id,startAtMs:end-1800000,endAtMs:end,durationMinutes:30,target:'Tentukan satu indikator tujuan',obstacle:'Hasil belum terukur',deadlineMs:Date.now()+7*86400000,bringsDraft:true,status:'confirmed',meetingUrl:'https://meet.google.com/abc-defg-hij',mentorReadAtMs:end-3600000,summary:'',steps:[],createdAtMs:end-86400000,updatedAtMs:end,history:[],isLocalExample:true});
 console.log('Prepared a past local browser fixture; no production data.');
}finally{await db.terminate();await deleteApp(app);}
