import {createRequire} from 'node:module';
import {publicProfileData} from '../../functions/public-profile.js';
const require=createRequire(new URL('../../functions/package.json',import.meta.url));
const {initializeApp,deleteApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
if(process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot' || process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080' ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw new Error('Seed only the local demo emulator.');
const app=initializeApp({projectId:'demo-cermatify-pilot'}),db=getFirestore(app),auth=getAuth(app);
const deadline=setTimeout(()=>{console.error('Local seed timed out.');process.exit(1);},45000);deadline.unref();
try {
  const existing=await db.collection('driveAttachments').where('studentId','==','temp-student').get();
  if(existing.docs.some(doc=>doc.data().state!=='deleted'))throw new Error('Active synthetic attachments exist; finish/delete them with the worker before reseeding.');
  for(const [uid,email,nama,role] of [
    ['temp-student','tempstudent@pilot.test','Mahasiswa Lampiran Lokal','customer'],
    ['temp-mentor','tempmentor@pilot.test','Mentor Lampiran Lokal','mentor'],
    ['temp-admin','tempadmin@pilot.test','Admin Lampiran Lokal','admin'],
    ['temp-outsider','tempother@pilot.test','Nonpeserta Lampiran Lokal','customer'],
  ]) {
    const account={email,password:'PilotLocal123!',emailVerified:true};
    try{await auth.createUser({uid,...account});}catch(error){if(error.code!=='auth/uid-already-exists')throw error;await auth.updateUser(uid,account);}
    const user={id:uid,nama,email,role,status:'active',accountStatus:'active',verificationStatus:'verified',
      adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date(),createdAt:new Date(),
      image:'',noTelp:'',kampus:'Kampus Lokal',jurusan:'Akademik',semester:'7',saldo:0,
      layananIds:['temp-essay'],layanan:['Essai Competition'],bio:'Mentor uji lokal'};
    await db.doc(`users/${uid}`).set(user);await db.doc(`publicProfiles/${uid}`).set(publicProfileData(uid,user));
  }
  await db.doc('layanan/temp-essay').set({name:'Essai Competition',type:'complink',harga:20000});
  const order={userId:'temp-student',mentorId:'temp-mentor',layananId:'temp-essay',layananType:'complink',price:20000,
    createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()};
  await db.doc('orders/temp-order').set({...order,status:'progress',approvedAt:FieldValue.serverTimestamp()});
  await db.doc('orders/temp-reorder').set({...order,status:'waiting verification'});
  const roomId='temp-mentor_temp-student_temp-order';
  await db.recursiveDelete(db.doc(`chatRooms/${roomId}`));
  await db.doc(`chatRooms/${roomId}`).set({roomId,users:['temp-mentor','temp-student'],orderId:'temp-order',updatedAt:FieldValue.serverTimestamp()});
  console.log('Seed demo only: tempstudent/tempmentor/tempadmin/tempother@pilot.test; password PilotLocal123!');
} finally{clearTimeout(deadline);await db.terminate();await deleteApp(app);}
