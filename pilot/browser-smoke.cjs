const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.CERMATIFY_PLAYWRIGHT_MODULE || 'playwright');
const origin='http://127.0.0.1:51830',dir='build/pilot-mentoring';
const results=[];let lastPage;
async function fill(page,name,value){const field=page.getByRole('textbox',{name,exact:true});await field.click();await page.waitForTimeout(100);await page.keyboard.press('Control+A');await page.keyboard.type(value,{delay:8});await page.waitForTimeout(150);}
const record=(scenario)=>{results.push({scenario,passed:true});console.log('PASS '+scenario);fs.writeFileSync(dir+'/browser-checks.json',JSON.stringify({scenarios:results,environment:'local demo emulators',note:'Past-session fixture simulates elapsed meeting time. No real participants, Meet attendance or 7-day business outcomes.'},null,2));};
async function action(page,name,click){
 const response=page.waitForResponse(r=>r.url().includes('/mentoringPilot')&&r.request().method()==='POST'&&r.request().postDataJSON()?.data?.action===name,{timeout:60000});
 const refreshed=page.waitForResponse(r=>r.url().includes('/mentoringPilot')&&r.request().method()==='POST'&&r.request().postDataJSON()?.data?.action==='bootstrap',{timeout:60000});
 await click();const body=await(await response).json();assert(!body.error,`Callable ${name} returned ${body.error?.status}`);await(await refreshed).json();await page.waitForTimeout(250);return body.result;
}
async function login(browser,email,role){
 const ctx=await browser.newContext({viewport:{width:1440,height:1100}}),page=await ctx.newPage();lastPage=page;
 await page.addInitScript(()=>{window.__pilotFrame=false;window.addEventListener('flutter-first-frame',()=>window.__pilotFrame=true,{once:true});});
 await page.goto(origin+'/#/login',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__pilotFrame,null,{timeout:150000});
 await page.locator('flt-semantics-placeholder').evaluateAll(nodes=>nodes.forEach(n=>n.click()));
 await fill(page,'Email',email);
 await fill(page,'Kata Sandi','PilotLocal123!');
 await page.getByRole('button',{name:'Masuk',exact:true}).click();
 await page.waitForURL(url=>url.hash.startsWith(role==='admin'?'#/admin-dashboard':'#/dashboard'),{timeout:45000});
 await page.goto(origin+'/#/mentoring-pilot',{waitUntil:'domcontentloaded'});
 const label={customer:'Mahasiswa',mentor:'Mentor',admin:'Admin'}[role];
 await page.getByText(`Pilot lokal · 30 menit · ${label}`,{exact:false}).waitFor({timeout:30000});
 return {ctx,page};
}
async function expand(page,label){const text=page.getByRole('button',{name:new RegExp('^'+label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))});await text.scrollIntoViewIfNeeded();await text.click();}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CERMATIFY_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const student=await login(browser,'student2@pilot.test','customer');const s=student.page;lastPage=s;
  await s.getByRole('button',{name:/^Cabang \/ layanan yang dipilih/}).click();
  await s.getByRole('menuitem',{name:'LKTI Competition — Karya Tulis & Penelitian',exact:true}).click();
  await s.screenshot({path:dir+'/browser-student.png'});record('student authenticates and sees live catalog/verified mentors');
  await s.getByRole('button',{name:'Pilih slot dan isi brief',exact:true,disabled:false}).first().click();
  fs.writeFileSync(dir+'/brief-aria.txt',await s.locator('body').ariaSnapshot());
  await s.getByRole('button',{name:'Slot mentor (WIB)',exact:true}).click();
  await s.getByRole('menuitem').first().click();
  await fill(s,'Target sesi','Tentukan indikator tujuan — uji browser lokal');
  await fill(s,'Kendala / bagian yang ingin direview','Hasil proposal belum terukur');
  await fill(s,'Tenggat proposal (YYYY-MM-DD, WIB)',new Date(Date.now()+10*86400000).toISOString().slice(0,10));
  const created=await action(s,'request',()=>s.getByRole('button',{name:'Kirim permintaan booking',exact:true}).click());
  assert(created.bookingId);record('student submits a brief and receives a requested booking');
  const mentor=await login(browser,'mentor1@pilot.test','mentor');const m=mentor.page;lastPage=m;
  await expand(m,'LKTI Competition · Mahasiswa student2 (uji lokal)');
  await m.getByRole('button',{name:'Saya sudah membaca brief',exact:true}).waitFor();
  assert((await m.locator('body').ariaSnapshot()).includes('Tentukan indikator tujuan — uji browser lokal'));
  await action(m,'readBrief',()=>m.getByRole('button',{name:'Saya sudah membaca brief',exact:true}).click());
  await m.getByRole('button',{name:'Terima permintaan',exact:true}).click();
  await fill(m,'Tautan Google Meet (dapat disiapkan admin)','https://meet.google.com/abc-defg-hij');
  await action(m,'respond',()=>m.getByRole('button',{name:'Simpan',exact:true}).click());
  await m.getByRole('button',{name:'Buka Google Meet',exact:true}).waitFor();record('mentor reads brief and confirms live slot with a private Meet link');
  await expand(m,'LKTI Competition (contoh sesi lampau lokal) · Mahasiswa student2 (uji lokal)');
  await m.getByRole('button',{name:'Simpan ringkasan dan revisi',exact:true}).click();
  await fill(m,'Ringkasan hasil sesi','Sepakati satu hasil yang dapat diukur — uji browser lokal.');
  await fill(m,'Langkah revisi 1 (bagian → masalah → tindakan)','Tambahkan satu indikator dan cara mengukurnya — uji browser');
  await fill(m,'Tenggat langkah 1 (YYYY-MM-DD, WIB)',new Date(Date.now()+7*86400000).toISOString().slice(0,10));
  await action(m,'complete',()=>m.getByRole('button',{name:'Simpan hasil sesi',exact:true}).click());
  await m.screenshot({path:dir+'/browser-mentor-outcome.png'});record('mentor saves summary and a revision deadline after a past-session fixture');
  lastPage=s;await s.getByRole('button',{name:'Muat ulang pilot',exact:true}).click();
  await expand(s,'LKTI Competition (contoh sesi lampau lokal) · Mentor mentor1 (uji lokal)');
  const checkbox=s.getByRole('checkbox',{name:/Tambahkan satu indikator dan cara mengukurnya — uji browser/});
  await action(s,'progress',()=>checkbox.click());await checkbox.waitFor();assert(await checkbox.isChecked());
  await s.getByRole('button',{name:'Isi feedback privat',exact:true}).click();
  await fill(s,'Apa yang membantu / perlu diperbaiki? (opsional)','Feedback privat dari browser lokal.');
  await action(s,'feedback',()=>s.getByRole('button',{name:'Simpan feedback privat',exact:true}).click());
  await s.screenshot({path:dir+'/browser-student-progress.png'});record('student checks a revision and submits private feedback through the real callable');
  await s.getByRole('button',{name:'Booking ulang mentor yang sama',exact:true}).click();
  await s.getByText('Brief Review Proposal Lomba',{exact:false}).waitFor();
  await s.keyboard.press('Escape');record('repeat booking opens the same mentor and service');
  const outsider=await login(browser,'outsider@pilot.test','customer');lastPage=outsider.page;
  assert((await outsider.page.locator('body').ariaSnapshot()).includes('Belum ada permintaan sesi.'));
  assert.equal(await outsider.page.getByText('Tentukan indikator tujuan — uji browser lokal',{exact:false}).count(),0);record('non-participant sees no other session brief, meeting or outcome');
  const admin=await login(browser,'admin@pilot.test','admin');lastPage=admin.page;
  const adminSnapshot=await admin.page.locator('body').ariaSnapshot();
  assert(adminSnapshot.includes('Pemantauan pilot 5 sesi'));
  assert(adminSnapshot.includes('Feedback privat dari browser lokal.'));
  await admin.page.screenshot({path:dir+'/browser-admin.png'});record('admin sees aggregate follow-up and private feedback');
  console.log(`All ${results.length} local browser checks passed.`);
 }catch(error){
  if(lastPage){await lastPage.screenshot({path:dir+'/browser-failure.png'}).catch(()=>{});fs.writeFileSync(dir+'/browser-failure-aria.txt',await lastPage.locator('body').ariaSnapshot().catch(()=>''));}
  throw error;
 }finally{await browser.close();}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
