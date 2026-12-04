import {createRequire} from 'node:module';
import {publicProfileData} from '../../functions/public-profile.js';
const require=createRequire(new URL('../../functions/package.json',import.meta.url));
const {initializeApp,deleteApp}=require('firebase-admin/app'),{getFirestore,FieldValue}=require('firebase-admin/firestore'),{getAuth}=require('firebase-admin/auth');
if(process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||
  process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw new Error('Reviews seed requires the local demo emulators.');
const app=initializeApp({projectId:'demo-cermatify-pilot'},'review-fixtures'),db=getFirestore(app),auth=getAuth(app);
const timeout=setTimeout(()=>{console.error('Local review fixture seed timed out.');process.exit(1);},45000);timeout.unref();
try {
  for(const [uid,email,nama,role] of [
    ['review-student','reviewstudent@pilot.test','Mahasiswa Uji Ulasan','customer'],
    ['review-mentor','reviewmentor@pilot.test','Mentor Uji Ulasan','mentor'],
    ['review-admin','reviewadmin@pilot.test','Admin Uji Ulasan','admin'],
    ['review-outsider','reviewother@pilot.test','Nonpeserta Uji Ulasan','customer'],
  ]) {
    const account={email,password:'PilotLocal123!',emailVerified:true};
    try{await auth.createUser({uid,...account});}catch(error){if(error.code!=='auth/uid-already-exists')throw error;await auth.updateUser(uid,account);}
    const profile={id:uid,email,nama,role,status:'active',accountStatus:'active',verificationStatus:'verified',
      adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date(),createdAt:new Date(),
      image:'',noTelp:'',kampus:'Kampus Uji',jurusan:'Akademik',semester:'7',saldo:0,
      layananIds:['review-service'],layanan:['Essai Competition']};
    await db.doc(`users/${uid}`).set(profile);await db.doc(`publicProfiles/${uid}`).set(publicProfileData(uid,profile));
  }
  await db.doc('layanan/review-service').set({name:'Essai Competition',type:'complink',harga:20000});
  for(const [id,status] of [['review-completed','completed'],['review-progress','progress']]) {
    await db.doc(`orders/${id}`).set({userId:'review-student',mentorId:'review-mentor',layananId:'review-service',
      layananType:'complink',price:20000,status,createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()});
  }
  console.log('Seeded only review-student/mentor/admin/outsider demo accounts and two synthetic orders. Password PilotLocal123!');
}finally{clearTimeout(timeout);await db.terminate();await deleteApp(app);}
