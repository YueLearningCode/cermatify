// Real Drive + isolated demo Auth/Firestore. Only a generated test DOCX is used.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {publicProfileData} from '../../functions/public-profile.js';
import {AttachmentService} from '../../functions/drive/service.js';
import {DriveStore} from '../../functions/drive/drive-store.js';
import {loadVault} from '../drive-owner/vault.mjs';
import {oauthClient,OWNER_EMAIL,DRIVE_SCOPE} from '../drive-owner/oauth.mjs';
const require=createRequire(new URL('../../functions/package.json',import.meta.url));
const {initializeApp,deleteApp}=require('firebase-admin/app');
const {getFirestore,Timestamp}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
const {chromium}=require(process.env.CERMATIFY_PLAYWRIGHT_MODULE||'playwright');
if(!process.argv.includes('--real-drive')||process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot'||
  process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw new Error('Local demo test only.');
const app=initializeApp({projectId:'demo-cermatify-pilot'},'docx-smoke'),db=getFirestore(app),auth=getAuth(app);
const directory='build/drive-attachments/docx-failure',origin='http://localhost:51834';
const roomId='docx-smoke-mentor_docx-smoke-student_docx-smoke-order';
let browser,id,stage='setup';const report={ok:false,syntheticOnly:true,sizeBytes:32768,checks:[]};
const check=value=>{report.checks.push(value);console.log('PASS '+value);};
try {
  const generated=spawnSync('python',[resolve('scripts/drive-attachments/create-docx-fixture.py')],{encoding:'utf8',windowsHide:true,timeout:15000});
  assert.equal(generated.status,0,'Synthetic DOCX generator requires Python 3');
  for(const [uid,email,nama,role] of [
    ['docx-smoke-student','docxstudent@pilot.test','Mahasiswa Uji DOCX','customer'],
    ['docx-smoke-mentor','docxmentor@pilot.test','Mentor Uji DOCX','mentor'],
  ]) {
    try {const found=await auth.getUser(uid);assert.equal(found.email,email);}
    catch(error){if(error.code!=='auth/user-not-found')throw error;await auth.createUser({uid,email,password:'PilotLocal123!',emailVerified:true});}
    const profile={id:uid,email,nama,role,status:'active',accountStatus:'active',verificationStatus:'verified',
      adultConfirmed:true,termsVersion:'2026-11-01',termsAcceptedAt:new Date(),createdAt:new Date(),
      image:'',noTelp:'',kampus:'Kampus Uji',jurusan:'Akademik',semester:'7',saldo:0,
      layananIds:['docx-smoke-service'],layanan:['Essai Competition']};
    await db.doc(`users/${uid}`).set(profile);await db.doc(`publicProfiles/${uid}`).set(publicProfileData(uid,profile));
  }
  await db.doc('layanan/docx-smoke-service').set({name:'Essai Competition',type:'complink',harga:20000});
  await db.doc('orders/docx-smoke-order').set({userId:'docx-smoke-student',mentorId:'docx-smoke-mentor',layananId:'docx-smoke-service',
    layananType:'complink',status:'progress',price:20000,createdAt:new Date(),approvedAt:new Date()});
  await db.doc(`chatRooms/${roomId}`).set({roomId,users:['docx-smoke-student','docx-smoke-mentor'],orderId:'docx-smoke-order',updatedAt:new Date()},{merge:true});
  const fixture=await readFile(`${directory}/synthetic-uji.docx`);assert.equal(fixture.length,32768);
  browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:1000},acceptDownloads:true}),page=await context.newPage();
  await page.addInitScript(()=>{window.__docxFrame=false;window.addEventListener('flutter-first-frame',()=>window.__docxFrame=true,{once:true});});
  async function ready(){await page.waitForFunction(()=>window.__docxFrame,null,{timeout:120000});await page.locator('flt-semantics-placeholder').evaluateAll(nodes=>nodes.forEach(node=>node.click()));}
  async function fill(name,value){await page.getByRole('textbox',{name,exact:true}).click();await page.keyboard.press('Control+A');await page.keyboard.type(value);}
  stage='login';await page.goto(origin+'/#/login',{waitUntil:'domcontentloaded'});await ready();
  await fill('Email','docxstudent@pilot.test');await fill('Kata Sandi','PilotLocal123!');await page.getByRole('button',{name:'Masuk',exact:true}).click();
  await page.waitForURL(url=>url.hash.startsWith('#/dashboard'),{timeout:30000});
  await page.goto(origin+'/#/chat/docx-smoke-mentor?orderId=docx-smoke-order',{waitUntil:'domcontentloaded'});await ready();
  stage='pick';await page.getByRole('textbox',{name:'Tulis pesan...'}).waitFor();
  const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Lampiran privat · maksimal 50 MB · terhapus setelah 48 jam',exact:true}).click();
  await(await chooser).setFiles({name:'synthetic-uji.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:fixture});
  await page.getByRole('button',{name:'Hapus lampiran',exact:true}).waitFor();check('DOCX 32 KiB selected in Flutter web');
  stage='upload';const begun=page.waitForResponse(response=>response.url().endsWith('/uploads')&&response.request().method()==='POST');
  const completed=page.waitForResponse(response=>response.url().startsWith('http://localhost:51833/v1/')&&response.request().method()==='PUT');
  await page.getByRole('button',{name:'Kirim pesan',exact:true}).click();
  const begin=await begun;assert.equal(begin.status(),201);id=(await begin.json()).id;
  assert.equal((await completed).status(),200);check('DOCX uploaded to authenticated private Drive endpoint');
  stage='download';await page.getByRole('button',{name:'Unduh',exact:true}).last().waitFor();
  const download=page.waitForEvent('download');await page.getByRole('button',{name:'Unduh',exact:true}).last().click();
  const saved=await download;assert.deepEqual(await readFile(await saved.path()),fixture);check('student DOCX download matches every byte');
  await page.screenshot({path:`${directory}/docx-upload.png`});
  stage='mentor';const signed=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-cermatify-pilot-local-api-key',
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'docxmentor@pilot.test',password:'PilotLocal123!',returnSecureToken:true})});
  const token=(await signed.json()).idToken;assert(token);
  const peer=await fetch(`http://localhost:51833/v1/rooms/${roomId}/files/${id}`,{headers:{Authorization:`Bearer ${token}`,Origin:'http://localhost:51835'}});
  assert.equal(peer.status,200);assert.equal(peer.headers.get('access-control-allow-origin'),'http://localhost:51835');
  assert.deepEqual(Buffer.from(await peer.arrayBuffer()),fixture);check('mentor DOCX bytes match; VS Code localhost:51835 origin accepted');
  report.ok=true;
} catch {report.failureStage=stage;console.error(`DOCX test failed at ${stage}; private error payload suppressed.`);}
finally {
  if(browser)await browser.close();
  if(id) {
    try {
      const record=(await db.doc(`driveAttachments/${id}`).get()).data();
      assert.equal(record.studentId,'docx-smoke-student');assert.equal(record.roomId,roomId);assert.equal(record.name,'synthetic-uji.docx');
      const envelope=loadVault(resolve(process.env.LOCALAPPDATA,'Cermatify','Drive','owner.dpapi'));
      assert.equal(envelope.ownerEmail,OWNER_EMAIL);assert.equal(envelope.scope,DRIVE_SCOPE);
      const client=oauthClient(envelope);client.setCredentials({refresh_token:envelope.refreshToken});
      const service=new AttachmentService({db,drive:new DriveStore(client,'cermatify-local-demo')});
      await db.doc(`driveAttachments/${id}`).update({expiresAt:Timestamp.fromMillis(0),cleanupAt:Timestamp.fromMillis(0),lastRetentionAt:Timestamp.fromMillis(Date.now()+86400000)});
      const removed=await service.cleanup(1,[id]);assert.equal(removed.failed,0);
      assert.equal((await db.doc(`driveAttachments/${id}`).get()).data().state,'deleted');
      check('only this synthetic DOCX permanently deleted from Drive');
    } catch {report.ok=false;report.cleanupPending=true;console.error('Synthetic DOCX cleanup requires retry; private errors suppressed.');}
  }
  await writeFile(`${directory}/docx-verification.json`,JSON.stringify(report,null,2));
  await db.terminate();await deleteApp(app);if(!report.ok)process.exitCode=1;
}
