import {createRequire} from 'node:module';
import {publicProfileData} from '../../functions/public-profile.js';
const require=createRequire(new URL('../../functions/package.json',import.meta.url));
const {initializeApp,deleteApp}=require('firebase-admin/app');
const {getFirestore}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
if(process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot' ||
   process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080' ||
   process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099') {
  throw new Error('Chat fixtures require the local demo emulators.');
}
const app=initializeApp({projectId:'demo-cermatify-pilot'}),db=getFirestore(app),auth=getAuth(app);
const deadline=setTimeout(()=>{console.error('Local emulator seed timed out; check/restart the demo emulators.');process.exit(1);},45000);
deadline.unref();
try {
  for(const [uid,email,nama,role] of [
    ['chat-student','chatstudent@pilot.test','Mahasiswa Chat Lokal','customer'],
    ['chat-mentor-one','chatmentor1@pilot.test','Mentor Desain Pilihan','mentor'],
    ['chat-mentor-two','chatmentor2@pilot.test','Mentor Esai Pilihan','mentor'],
  ]) {
    const account={email,password:'PilotLocal123!',emailVerified:true};
    try {await auth.createUser({uid,...account});}
    catch(error){if(error.code!=='auth/uid-already-exists')throw error;await auth.updateUser(uid,account);}
    const user={id:uid,nama,email,role,status:'active',accountStatus:'active',verificationStatus:'verified',
      adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date(),createdAt:new Date(),
      image:'',noTelp:'',kampus:'Kampus Pilot Lokal',jurusan:'Akademik',semester:'7',saldo:0,
      layananIds:['chat-design','chat-essay'],layanan:['UI/UX Design Competition','Essai Competition']};
    await db.doc(`users/${uid}`).set(user);
    await db.doc(`publicProfiles/${uid}`).set(publicProfileData(uid,user));
  }
  for(const [id,name,mentorId] of [
    ['design','UI/UX Design Competition','chat-mentor-one'],
    ['essay','Essai Competition','chat-mentor-two'],
  ]) {
    await db.doc(`layanan/chat-${id}`).set({name,type:'complink',harga:20000});
    await db.doc(`orders/chat-${id}-order`).set({userId:'chat-student',mentorId,layananId:`chat-${id}`,
      layananType:'complink',price:20000,status:'progress',createdAt:new Date(),updatedAt:new Date()});
    const pair=['chat-student',mentorId].sort();
    await db.recursiveDelete(db.doc(`chatRooms/${pair[0]}_${pair[1]}_chat-${id}-order`));
  }
  console.log('Seeded only local chat fixtures: two orders and two distinct mentors. Password PilotLocal123!');
}finally{clearTimeout(deadline);await db.terminate();await deleteApp(app);}
