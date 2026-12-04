import {createRequire} from 'node:module';
import {randomBytes} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../../functions/package.json',import.meta.url));
const {initializeApp,deleteApp}=require('firebase-admin/app'),{getFirestore,FieldValue}=require('firebase-admin/firestore');
const {chromium}=require(process.env.CERMATIFY_PLAYWRIGHT_MODULE||'playwright');
if(process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw new Error('Local demo reviews test only.');
const app=initializeApp({projectId:'demo-cermatify-pilot'},'review-browser'),db=getFirestore(app);
const tag=randomBytes(6).toString('hex'),orderId=`review-e2e-${tag}`,quote=`[UJI LOKAL ${tag}] Sesi membantu saya memahami revisi. Pilihan jadwal masih bisa ditambah.`,name='Pengguna Uji Lokal';
const origin='http://localhost:51834',directory='build/service-reviews',checks=[];
let browser,lastPage,reviewId;
async function record(scenario){checks.push({scenario,passed:true});console.log('PASS '+scenario);await writeFile(`${directory}/browser-checks.json`,JSON.stringify({environment:'local demo Auth/Firestore; synthetic reviews only',checks},null,2));}
async function ready(page){await page.waitForFunction(()=>window.__reviewFrame,null,{timeout:150000});
  await page.locator('flt-semantics-placeholder').evaluateAll(nodes=>nodes.forEach(node=>node.click()));}
async function open(page,hash){await page.goto(`${origin}/#/${hash}`,{waitUntil:'domcontentloaded'});await ready(page);}
async function fill(page,label,text){
  const field=page.getByRole('textbox',{name:label});await field.click();
  // Flutter installs its native text editor after the semantic field receives
  // focus. Do not send the first keystrokes to the previously focused field.
  await page.waitForFunction(()=>['INPUT','TEXTAREA'].includes(document.activeElement?.tagName));
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.keyboard.press('Control+A');await page.keyboard.type(text,{delay:10});
  await page.waitForFunction(expected=>document.activeElement?.value===expected,text,{timeout:5000});
}
async function reveal(page,locator){
  // Flutter only exposes semantics for content in the current scroll viewport.
  // Move the real viewport before asking a below-the-fold heading to appear.
  await page.bringToFront();
  const size=page.viewportSize();await page.mouse.move(size.width/2,size.height-180);
  for(let i=0;i<30;i++){
    const box=await locator.count()?await locator.first().boundingBox({timeout:500}).catch(()=>null):null;
    if(box&&box.y>=75&&box.y+Math.min(box.height,size.height-110)<=size.height-30)return;
    // Scroll Flutter's canvas with real wheel events; scrolling the semantics
    // DOM alone can make a locator visible without moving the painted card.
    const targetTop=box?Math.max(80,(size.height-box.height)/2):0;
    const delta=box?Math.max(-450,Math.min(450,box.y-targetTop)):450;
    await page.mouse.wheel(0,delta);await page.waitForTimeout(250);
  }
  throw new Error('Review content did not enter the painted viewport.');
}
async function pageFor(browser){const context=await browser.newContext({viewport:{width:1440,height:1100}}),page=await context.newPage();lastPage=page;
  page.on('pageerror',error=>console.error('BROWSER '+error.message));
  page.on('console',message=>{if(['error','warning'].includes(message.type())&&/firestore|permission.denied|requires an index/i.test(message.text()))console.error('FIRESTORE '+message.text());});
  await page.addInitScript(()=>{window.__reviewFrame=false;window.addEventListener('flutter-first-frame',()=>window.__reviewFrame=true,{once:true});});return page;}
async function login(browser,email,admin=false){const page=await pageFor(browser);await open(page,'login');
  await fill(page,'Email',email);await fill(page,'Kata Sandi','PilotLocal123!');await page.getByRole('button',{name:'Masuk',exact:true}).click();
  await page.waitForURL(url=>url.hash.startsWith(admin?'#/admin-dashboard':'#/dashboard'),{timeout:45000,waitUntil:'domcontentloaded'});return page;}
async function readReview(){const lock=await db.doc(`orderReviewLocks/${orderId}`).get();reviewId=lock.data()?.reviewId;
  assert(reviewId);return (await db.doc(`serviceReviews/${reviewId}`).get()).data();}
try {
  await db.doc(`orders/${orderId}`).create({userId:'review-student',mentorId:'review-mentor',layananId:'review-service',layananType:'complink',
    price:20000,status:'completed',createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp(),_reviewTestRun:tag});
  browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const student=await login(browser,'reviewstudent@pilot.test');await open(student,'order-history');
  await student.getByRole('button',{name:'Ulasan Cermatify',exact:true}).first().click();
  await student.getByRole('button',{name:'Beri 2 bintang',exact:true}).waitFor({timeout:30000});
  await student.getByRole('button',{name:'Beri 2 bintang',exact:true}).click();
  await fill(student,/Ceritakan pengalamanmu/,quote);
  await student.getByRole('button',{name:'Kirim ulasan',exact:true}).click();
  await student.getByRole('button',{name:'Perbarui ulasan',exact:true}).waitFor({timeout:30000});
  let data=await readReview();assert.equal(data.orderId,orderId);assert.equal(data.publicConsent,false);assert.equal(data.moderationStatus,'private');
  assert.equal((await db.doc(`publicTestimonials/${reviewId}`).get()).exists,false);
  await record('completed-order action saves one private review; no automatic public testimonial');
  const visitor=await pageFor(browser);await open(visitor,'');
  assert.equal(await visitor.getByText(quote,{exact:false}).count(),0);await record('anonymous landing cannot see a private review');
  lastPage=student;
  await student.getByRole('checkbox',{name:/Saya mengizinkan/}).click();await fill(student,/Nama publik/,name);
  await student.getByRole('button',{name:'Beri 1 bintang',exact:true}).click();
  await student.getByRole('button',{name:'Perbarui ulasan',exact:true}).click();
  await student.getByText('Menunggu tinjauan admin',{exact:true}).waitFor({timeout:30000});
  data=await readReview();assert.equal(data.moderationStatus,'pending');assert.equal(data.rating,1);
  assert.equal((await db.doc(`publicTestimonials/${reviewId}`).get()).exists,false);
  await student.screenshot({path:`${directory}/review-pending.png`});
  await record('explicit alias and consent create a pending low-rating review without self-publication');
  const admin=await login(browser,'reviewadmin@pilot.test',true);lastPage=admin;await open(admin,'admin/orders');
  await admin.getByRole('button',{name:'Ulasan Cermatify',exact:true}).click();
  const item=admin.getByRole('group',{name:`Ulasan order ${orderId}`,exact:true});
  await item.getByRole('button',{name:'Tinjau untuk publikasi',exact:true}).waitFor({timeout:30000});
  await admin.screenshot({path:`${directory}/admin-review.png`});
  await item.getByRole('button',{name:'Tinjau untuk publikasi',exact:true}).click();
  await admin.getByRole('button',{name:'Tampilkan',exact:true}).click();
  for(let i=0;i<60;i++){if((await db.doc(`publicTestimonials/${reviewId}`).get()).exists)break;await new Promise(resolve=>setTimeout(resolve,200));}
  const published=(await db.doc(`publicTestimonials/${reviewId}`).get()).data();assert(published);
  assert.deepEqual(Object.keys(published).sort(),['displayName','publishedAt','quote','rating','revision']);assert.equal(published.rating,1);
  await record('admin approves unchanged customer content; public document excludes account/order/private fields');
  lastPage=visitor;
  await visitor.getByRole('button',{name:'Cara Kerja',exact:true}).click();
  await reveal(visitor,visitor.getByRole('group',{name:/^Cerita pengguna Cermatify/}));
  await visitor.getByText(name,{exact:false}).first().waitFor();
  assert.equal(await visitor.getByText('Contoh fiktif',{exact:true}).count(),0);
  await visitor.screenshot({path:`${directory}/public-review.png`});
  const mobile=await pageFor(browser);await mobile.setViewportSize({width:390,height:844});await open(mobile,'');lastPage=mobile;
  await reveal(mobile,mobile.getByRole('group',{name:/^Cerita pengguna Cermatify/}));
  await reveal(mobile,mobile.getByText(name,{exact:false}));
  await mobile.screenshot({path:`${directory}/public-review-mobile.png`});
  await record('anonymous desktop/mobile landing streams the approved real record without fictional fallback');
  lastPage=student;
  // Reload the form, which may have been left open before the admin decision.
  await student.getByRole('button',{name:'Tutup',exact:true}).last().click();
  await student.getByRole('button',{name:'Ulasan Cermatify',exact:true}).first().click();
  await student.getByText('Disetujui untuk landing page',{exact:true}).waitFor({timeout:30000});
  await student.getByRole('button',{name:'Tarik izin publikasi',exact:true}).click();
  await student.getByText('Disimpan privat',{exact:true}).waitFor({timeout:30000});
  assert.equal((await db.doc(`publicTestimonials/${reviewId}`).get()).exists,false);
  assert.equal((await readReview()).publicConsent,false);
  await visitor.reload({waitUntil:'domcontentloaded'});await ready(visitor);
  assert.equal(await visitor.getByText(name,{exact:true}).count(),0);
  await record('owner withdrawal atomically removes the public copy and it disappears after landing reload');
  const response=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-cermatify-pilot-local-api-key',
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'reviewother@pilot.test',password:'PilotLocal123!',returnSecureToken:true})});
  const token=(await response.json()).idToken;assert(token);
  const denied=await fetch(`http://127.0.0.1:8080/v1/projects/demo-cermatify-pilot/databases/(default)/documents/serviceReviews/${reviewId}`,
    {headers:{Authorization:`Bearer ${token}`}});assert.equal(denied.status,403);
  await record('a different signed-in customer cannot read the private review through Firestore');
} catch(error) {
  if(lastPage){await lastPage.screenshot({path:`${directory}/browser-failure.png`}).catch(()=>{});
    await writeFile(`${directory}/browser-failure-aria.txt`,await lastPage.locator('body').ariaSnapshot().catch(()=>''));}
  console.error(error.stack);process.exitCode=1;
} finally {
  if(browser)await browser.close();
  const order=(await db.doc(`orders/${orderId}`).get()).data();
  assert.equal(order?._reviewTestRun,tag);
  const lock=(await db.doc(`orderReviewLocks/${orderId}`).get()).data();
  if(lock){const own=(await db.doc(`serviceReviews/${lock.reviewId}`).get()).data();assert.equal(own?.orderId,orderId);assert.equal(own?.authorId,'review-student');}
  const batch=db.batch();
  if(lock){batch.delete(db.doc(`serviceReviews/${lock.reviewId}`));batch.delete(db.doc(`publicTestimonials/${lock.reviewId}`));batch.delete(db.doc(`orderReviewLocks/${orderId}`));}
  batch.delete(db.doc(`orders/${orderId}`));await batch.commit();
  await db.terminate();await deleteApp(app);
}
