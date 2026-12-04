const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CERMATIFY_PLAYWRIGHT_MODULE || 'playwright');
const origin='http://localhost:51831',dir='build/chat-order-attachments';
const checks=[];let lastPage;
const pdf=Buffer.from('%PDF-1.4\nLocal private chat attachment test.\n%%EOF');
function record(scenario){checks.push({scenario,passed:true});console.log('PASS '+scenario);
  fs.writeFileSync(dir+'/browser-checks.json',JSON.stringify({environment:'local demo emulators',checks},null,2));}
async function fill(page,name,value){await page.getByRole('textbox',{name,exact:true}).click();
  await page.keyboard.press('Control+A');await page.keyboard.type(value,{delay:8});}
async function login(browser,email){
  const context=await browser.newContext({viewport:{width:1440,height:1100},acceptDownloads:true}),page=await context.newPage();
  lastPage=page;
  await page.addInitScript(()=>{window.__chatFrame=false;window.addEventListener('flutter-first-frame',()=>window.__chatFrame=true,{once:true});});
  await page.goto(origin+'/#/login',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__chatFrame,null,{timeout:150000});
  await page.locator('flt-semantics-placeholder').evaluateAll(nodes=>nodes.forEach(n=>n.click()));
  await fill(page,'Email',email);await fill(page,'Kata Sandi','PilotLocal123!');
  await page.getByRole('button',{name:'Masuk',exact:true}).click();
  await page.waitForURL(url=>url.hash.startsWith('#/dashboard'),{timeout:45000});
  return {context,page};
}
async function openRoute(page,hash){await page.goto(origin+'/#/'+hash,{waitUntil:'domcontentloaded'});}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CERMATIFY_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const student=await login(browser,'chatstudent@pilot.test'),s=student.page;
    await openRoute(s,'order-history');
    await s.getByText('Mentor Desain Pilihan',{exact:true}).waitFor({timeout:30000});
    await s.getByText('Mentor Esai Pilihan',{exact:true}).waitFor();
    assert.equal(await s.getByText('Mentor Cermatify',{exact:true}).count(),0);
    await s.screenshot({path:dir+'/order-mentors.png'});
    record('two orders resolve two actual selected mentor names through public profiles');
    // The fixture seeds design before essay, so descending order puts design
    // second. Flutter merges card text into one semantics node on this layout.
    await s.getByRole('button',{name:'Chat mentor',exact:true}).nth(1).click();
    await s.getByText('Mentor Desain Pilihan',{exact:true}).waitFor();
    await s.getByRole('textbox',{name:'Tulis pesan...'}).waitFor();
    assert(s.url().includes('chat-mentor-one'));
    record('order chat routes to the persisted mentor and resolves the same header identity');
    await fill(s,'Tulis pesan...','Halo mentor pilihan — uji lokal');
    await s.getByRole('button',{name:'Kirim pesan',exact:true}).click();
    await s.getByText('Halo mentor pilihan — uji lokal',{exact:false}).first().waitFor();
    record('text messages remain usable in the order room');
    const picker=s.waitForEvent('filechooser');
    await s.getByRole('button',{name:'Lampiran privat (maksimal 700 KB)',exact:true}).click();
    await(await picker).setFiles({name:'proposal.pdf',mimeType:'application/pdf',buffer:pdf});
    await s.getByRole('button',{name:'Hapus lampiran',exact:true}).waitFor();
    await s.getByRole('button',{name:'Kirim pesan',exact:true}).click();
    await s.getByRole('button',{name:'Unduh',exact:true}).last().waitFor({timeout:30000});
    const download=s.waitForEvent('download');
    await s.getByRole('button',{name:'Unduh',exact:true}).last().click();
    const saved=await download;
    assert.equal(saved.suggestedFilename(),'proposal.pdf');
    assert.deepEqual(fs.readFileSync(await saved.path()),pdf);
    record('file selection sends an atomic private PDF and explicit download preserves exact bytes');
    await s.screenshot({path:dir+'/student-attachment.png'});
    await s.reload({waitUntil:'domcontentloaded'});
    await s.waitForFunction(()=>window.__chatFrame,null,{timeout:150000});
    await s.locator('flt-semantics-placeholder').evaluateAll(nodes=>nodes.forEach(n=>n.click()));
    await s.getByRole('button',{name:'Unduh',exact:true}).last().waitFor({timeout:30000});
    assert(s.url().includes('orderId=chat-design-order'));
    record('a full reload keeps the order context and its attachment history');
    await openRoute(s,'chat/chat-mentor-two?orderId=chat-design-order');
    await s.getByText('Percakapan belum dapat dibuka. Periksa koneksi dan status akun.',{exact:true}).waitFor({timeout:30000});
    assert.equal(await s.getByRole('button',{name:'Unduh',exact:true}).count(),0);
    record('a mismatched mentor in the URL cannot open the order conversation');
    const mentor=await login(browser,'chatmentor1@pilot.test'),m=mentor.page;lastPage=m;
    await openRoute(m,'chat');
    const conversation=m.getByRole('button',{name:/Mahasiswa Chat Lokal/});
    await conversation.waitFor({timeout:30000});
    await conversation.click();
    await m.getByRole('button',{name:'Unduh',exact:true}).last().waitFor();
    const mentorDownload=m.waitForEvent('download');
    await m.getByRole('button',{name:'Unduh',exact:true}).last().click();
    assert.deepEqual(fs.readFileSync(await(await mentorDownload).path()),pdf);
    record('the selected mentor receives and downloads the same private attachment');
    await m.screenshot({path:dir+'/mentor-attachment.png'});
  }catch(error){if(lastPage){await lastPage.screenshot({path:dir+'/browser-failure.png'}).catch(()=>{});
    fs.writeFileSync(dir+'/browser-failure-aria.txt',await lastPage.locator('body').ariaSnapshot().catch(()=>''));}throw error;
  }finally{await browser.close();}
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
