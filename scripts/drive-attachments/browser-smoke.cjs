const fs=require('node:fs'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const {chromium}=require(process.env.CERMATIFY_PLAYWRIGHT_MODULE||'playwright');
const requireBackend=createRequire(require('node:path').resolve('functions/package.json'));
const {initializeApp,deleteApp}=requireBackend('firebase-admin/app');
const {getFirestore,Timestamp}=requireBackend('firebase-admin/firestore');
if(process.env.GCLOUD_PROJECT!=='demo-cermatify-pilot'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw new Error('Demo emulator only.');
const app=initializeApp({projectId:'demo-cermatify-pilot'},'drive-browser-smoke'),db=getFirestore(app);
const origin='http://localhost:51834',dir='build/drive-attachments',checks=[];
const roomId='temp-mentor_temp-student_temp-order',room=db.doc(`chatRooms/${roomId}`);
const pdf=Buffer.alloc(1024*1024,32);Buffer.from('%PDF-1.4\nSynthetic browser fixture\n').copy(pdf);
let lastPage;
function record(scenario){checks.push({scenario,passed:true});console.log('PASS '+scenario);
  fs.writeFileSync(`${dir}/browser-checks.json`,JSON.stringify({environment:'demo emulators + real owner Drive',checks},null,2));}
async function fill(page,name,value){await page.getByRole('textbox',{name,exact:true}).click();await page.keyboard.press('Control+A');await page.keyboard.type(value);}
async function ready(page){await page.waitForFunction(()=>window.__attachmentFrame,null,{timeout:150000});
  await page.locator('flt-semantics-placeholder').evaluateAll(nodes=>nodes.forEach(n=>n.click()));}
async function login(browser,email,admin=false){
  const context=await browser.newContext({viewport:{width:1280,height:1000},acceptDownloads:true}),page=await context.newPage();lastPage=page;
  page.on('response',async response=>{
    if(response.url().startsWith('http://localhost:51833/v1/')) {
      let code;try{if(response.headers()['content-type']?.includes('application/json'))code=(await response.json()).code;}catch{}
      fs.appendFileSync(`${dir}/http-events.jsonl`,JSON.stringify({status:response.status(),method:response.request().method(),...(code?{code}: {})})+'\n');
    }
  });
  await page.addInitScript(()=>{window.__attachmentFrame=false;window.addEventListener('flutter-first-frame',()=>window.__attachmentFrame=true,{once:true});});
  await page.goto(origin+'/#/login',{waitUntil:'domcontentloaded'});await ready(page);
  await fill(page,'Email',email);await fill(page,'Kata Sandi','PilotLocal123!');await page.getByRole('button',{name:'Masuk',exact:true}).click();
  await page.waitForURL(url=>url.hash.startsWith(admin?'#/admin-dashboard':'#/dashboard'),{timeout:45000});
  return page;
}
async function route(page,hash){await page.goto(origin+'/#/'+hash,{waitUntil:'domcontentloaded'});await ready(page);}
async function chosen(page){const chooser=page.waitForEvent('filechooser');
  await page.getByRole('button',{name:'Lampiran privat · maksimal 50 MB · terhapus setelah 48 jam',exact:true}).click();
  await(await chooser).setFiles({name:'pilot-draft.pdf',mimeType:'application/pdf',buffer:pdf});
  await page.getByRole('button',{name:'Hapus lampiran',exact:true}).waitFor();}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CERMATIFY_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const s=await login(browser,'tempstudent@pilot.test');await route(s,'chat/temp-mentor?orderId=temp-order');
    await s.getByRole('textbox',{name:'Tulis pesan...'}).waitFor({timeout:30000});
    await s.getByText(/Lampiran privat maksimal 50 MB/).waitFor();record('student order chat exposes 50 MB and explicit 48-hour retention');
    await chosen(s);await fill(s,'Tulis pesan...','Review target dan argumen');
    await s.route('http://localhost:51833/v1/**',route=>route.abort('failed'));
    const failedRequest=s.waitForEvent('requestfailed',request=>request.url().startsWith('http://localhost:51833/v1/'));
    await s.getByRole('button',{name:'Kirim pesan',exact:true}).click();
    await failedRequest;
    // Flutter semantics for a very fast failure can lag its visual frame.
    // Wait for the rendered composer to settle before the retry click.
    await s.waitForTimeout(800);
    await s.getByRole('button',{name:'Kirim pesan',exact:true}).waitFor({timeout:30000});
    await s.getByRole('button',{name:'Hapus lampiran',exact:true}).waitFor();
    assert.equal(await s.getByRole('textbox',{name:'Tulis pesan...'}).inputValue(),'Review target dan argumen');
    await s.unroute('http://localhost:51833/v1/**');record('failed storage preserves selected file and text for retry');
    const uploadResponse=s.waitForResponse(response=>response.url().startsWith('http://localhost:51833/v1/') && response.request().method()==='PUT',{timeout:30000});
    await s.getByRole('button',{name:'Kirim pesan',exact:true}).click();
    const response=await uploadResponse;
    assert.equal(response.status(),200,`upload HTTP ${response.status()}`);
    await s.getByRole('button',{name:'Unduh',exact:true}).last().waitFor({timeout:90000});
    const sent=await room.collection('messages').where('senderId','==','temp-student').get();
    const recordDoc=sent.docs.find(doc=>doc.data().attachment?.storage==='drive');assert(recordDoc);
    const id=recordDoc.id,initialExpiry=recordDoc.data().attachment.expiresAt.toMillis();
    const dl=s.waitForEvent('download');await s.getByRole('button',{name:'Unduh',exact:true}).last().click();
    assert.deepEqual(fs.readFileSync(await(await dl).path()),pdf);record('1 MiB PDF passes Flutter web upload and authenticated download with exact bytes');
    await s.screenshot({path:`${dir}/student-temporary-file.png`});
    const m=await login(browser,'tempmentor@pilot.test');lastPage=m;await route(m,'chat/temp-student?orderId=temp-order');
    await m.getByRole('button',{name:'Unduh',exact:true}).last().waitFor({timeout:30000});
    const mdl=m.waitForEvent('download');await m.getByRole('button',{name:'Unduh',exact:true}).last().click();
    assert.deepEqual(fs.readFileSync(await(await mdl).path()),pdf);record('chosen mentor downloads the same private file');
    lastPage=s;
    const extensionResponse=s.waitForResponse(response=>response.url().endsWith('/extensions')&&response.request().method()==='POST');
    await s.getByRole('button',{name:'Minta perpanjangan lampiran',exact:true}).click();
    assert.equal((await extensionResponse).status(),200);
    assert.equal((await db.doc(`driveAttachments/${id}`).get()).data().expiresAt.toMillis(),initialExpiry);
    record('extension request alone leaves expiry unchanged');
    const a=await login(browser,'tempadmin@pilot.test',true);lastPage=a;await route(a,'admin/orders');
    await a.getByRole('button',{name:'Perpanjangan lampiran',exact:true}).click();
    await a.getByRole('button',{name:'Setujui 48 jam',exact:true}).waitFor({timeout:30000});
    await a.screenshot({path:`${dir}/admin-extension.png`});
    await a.getByRole('button',{name:'Setujui 48 jam',exact:true}).click();
    await a.getByText('Belum ada permintaan menunggu.',{exact:true}).waitFor({timeout:30000});
    const extended=(await db.doc(`driveAttachments/${id}`).get()).data().expiresAt.toMillis();
    assert(extended>initialExpiry);record('admin UI approves storage extension and resets expiry');
    await a.getByRole('button',{name:'Tutup',exact:true}).last().click();
    await a.getByRole('checkbox',{name:'Menunggu verifikasi',exact:true}).click();
    await a.getByRole('button',{name:'Verifikasi',exact:true}).waitFor();
    await a.getByRole('button',{name:'Verifikasi',exact:true}).click();
    let renewed=false;
    for(let attempt=0;attempt<75;attempt++) {
      const approved=(await db.doc('orders/temp-reorder').get()).data();
      const stored=(await db.doc(`driveAttachments/${id}`).get()).data();
      if(approved.approvedAt && stored.expiresAt.toMillis()>extended) {
        assert.equal(stored.expiresAt.toMillis(),approved.approvedAt.toMillis()+48*3600000);renewed=true;break;
      }
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
    assert(renewed,'the background worker must observe the approved reorder');
    record('real admin order approval records server time and background worker resets same-service files');
    // Store-only fixture time manipulation: do not wait two real days or offer
    // a client endpoint which can change expiry in production.
    const past=Timestamp.fromMillis(Date.now()-1000),farFuture=Timestamp.fromMillis(Date.now()+86400000);
    await db.doc(`driveAttachments/${id}`).update({expiresAt:past,cleanupAt:past,lastRetentionAt:farFuture});
    const batch=db.batch();batch.update(room.collection('messages').doc(id),{'attachment.expiresAt':past});
    batch.update(room.collection('attachments').doc(id),{'metadata.expiresAt':past});await batch.commit();
    lastPage=s;await s.reload({waitUntil:'domcontentloaded'});await ready(s);
    await s.getByRole('button',{name:'Kedaluwarsa',exact:true}).waitFor({timeout:30000});
    assert.equal(await s.getByRole('button',{name:'Unduh',exact:true}).count(),0);record('expired attachment remains in history with download disabled after reload');
    await s.setViewportSize({width:390,height:844});await s.screenshot({path:`${dir}/expired-mobile.png`});
    const other=await login(browser,'tempother@pilot.test');lastPage=other;await route(other,'chat/temp-mentor?orderId=temp-order');
    await other.getByText('Percakapan belum dapat dibuka. Periksa koneksi dan status akun.',{exact:true}).waitFor({timeout:30000});
    assert.equal(await other.getByRole('button',{name:'Unduh',exact:true}).count(),0);record('nonparticipant cannot open or download the order attachments');
  }catch(error){if(lastPage){await lastPage.screenshot({path:`${dir}/browser-failure.png`}).catch(()=>{});
    fs.writeFileSync(`${dir}/browser-failure-aria.txt`,await lastPage.locator('body').ariaSnapshot().catch(()=>''));}throw error;
  }finally{await browser.close();await db.terminate();await deleteApp(app);}
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
