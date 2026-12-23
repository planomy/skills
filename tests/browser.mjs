import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import {isolatedServer} from './isolated-server.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.SKILLS_PLAYWRIGHT||'playwright-core')
const app=await isolatedServer('browser')
let browser
const errors=[]
const password='Browser-test-password-123'
// DevTools can evaluate test assertions without relaxing the page's actual CSP.
// Playwright's waitForFunction uses in-page eval, which the production CSP rejects.
const sessions=new WeakMap()
async function evalPage(page,fn,arg){
 if(!sessions.has(page))sessions.set(page,await page.context().newCDPSession(page))
 const out=await sessions.get(page).send('Runtime.evaluate',{expression:'('+fn.toString()+')('+JSON.stringify(arg)+')',returnByValue:true,allowUnsafeEvalBlockedByCSP:true})
 if(out.exceptionDetails)throw Error(out.exceptionDetails.exception?.description||out.exceptionDetails.text)
 return out.result.value
}
async function poll(page,fn,arg,timeout=20000){
 const end=Date.now()+timeout;let last
 do{try{if(await evalPage(page,fn,arg))return}catch(e){last=e.message}await new Promise(resolve=>setTimeout(resolve,50))}while(Date.now()<end)
 throw Error('Browser assertion timed out: '+fn.toString()+(last?' ('+last+')':''))
}
const delaySaved=page=>poll(page,()=>document.getElementById('save-status')?.dataset.kind==='saved')
function monitor(page,label){page.on('pageerror',e=>errors.push(label+': '+e.message));page.on('dialog',d=>d.accept().catch(()=>{}))}
async function login(page,username,pass){
 await page.goto(app.origin)
 await page.locator('input[name=username]').fill(username)
 await page.locator('input[name=password]').fill(pass)
 await page.locator('form button').click()
 await poll(page,()=>window.LAB!==undefined)
}
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
 const student=await browser.newPage({viewport:{width:1366,height:850}})
 monitor(student,'student')
 await student.goto(app.origin)
 const loginLogo=student.locator('header .brand-wordmark')
 await loginLogo.waitFor()
 await poll(student,()=>document.querySelector('header .brand-wordmark')?.naturalWidth===768)
 assert.equal(await student.locator('link[rel="icon"][type="image/png"]').getAttribute('href'),'/assets/scribblab-icon-v1.png')
 const iconResponse=await student.request.get(app.origin+'/favicon.ico');assert.equal(iconResponse.status(),200);assert.equal(iconResponse.headers()['content-type'],'image/x-icon')
 await student.getByRole('button',{name:'Create account',exact:true}).click()
 for(const [field,value] of Object.entries({code:'local-test-join',first:'Sample',last:'Browser',email:'browser@example.invalid',password,confirm:password}))await student.locator('input[name='+field+']').fill(value)
 await student.locator('select[name=year]').selectOption('3')
 await student.locator('form button').click()
 await poll(student,()=>document.getElementById('status')?.textContent.includes('Check your email'))
 const activation=app.mail(),token=activation.text.match(/#activate=([a-f0-9]{64})/)[1],username=activation.text.match(/username is ([^.]+)\./)[1]
 await student.goto(app.origin+'/?account=1#activate='+token)
 await student.getByRole('heading',{name:'Activate account',exact:true}).waitFor()
 await student.locator('form button').click()
 await poll(student,()=>document.getElementById('status')?.textContent.includes('Account activated'))
 await login(student,username,password)
 await student.getByRole('button',{name:'Skills',exact:true}).click()
 await student.locator('.skill-tile').first().click()
 await student.locator('#skill-new-panel button').first().click()
 await poll(student,()=>d.run?.rows.length===10&&mode==='play')
 for(let j=0;j<10;j++){
  const choice=await evalPage(student,j=>{const r=d.run.rows[j],q=itemFor(r.id);return {answer:q.answer,index:r.opts.indexOf(q.answer)}},j)
  const input=student.locator('#answer'+j)
  if(await input.count()){
   await input.fill(choice.answer);await input.locator('xpath=..').locator('button').click()
  }else{
   assert(choice.index>=0)
   await student.locator('button[onclick="answer('+j+','+choice.index+')"]').click()
  }
  await poll(student,j=>d.run.rows[j].done,j)
 }
 await student.getByText('Set complete',{exact:true}).waitFor()
 await delaySaved(student)
 await student.getByRole('button',{name:'Home',exact:true}).click()
 await student.reload()
 await student.getByRole('button',{name:'Skills',exact:true}).click()
 await poll(student,()=>d.log.length===10)
 assert.equal(await evalPage(student,()=>d.log.every(x=>x.ok&&x.p===10)),true)
 assert.equal(await student.locator('.genre-tile').count(),0)
 await student.getByRole('button',{name:'The Hub',exact:true}).click()
 await student.getByRole('button',{name:/Go to Skills/}).click()
 await poll(student,()=>mode==='home')
 await student.getByRole('button',{name:'The Hub',exact:true}).click()
 await student.getByRole('button',{name:/Go to Weekly Challenge/}).click()
 await poll(student,()=>mode==='challenge')
 await student.getByRole('button',{name:'The Hub',exact:true}).click()
 await student.getByRole('button',{name:/Go to Paragraphs/}).click()
 await poll(student,()=>mode==='paragraphs')
 assert.equal(await student.locator('.genre-tile').count(),4)
 assert.equal(await student.locator('nav[aria-label="Student menu"] button[aria-current=page]').innerText(),'Paragraphs')
 // Fill three paragraphs through their controls, with a deliberately incorrect
 // first check on one paragraph, then correct the unlocked gaps.
 for(let set=0;set<3;set++){
  await student.locator('.genre-tile').first().click()
  await student.locator('dialog .round-picker button').nth(set).click()
  const count=await student.locator('.paragraph-gap').count();assert.equal(count,6)
  assert.equal(await student.locator('nav[aria-label="Student menu"] button[aria-current=page]').innerText(),'Paragraphs')
  for(let j=0;j<count;j++){
   await student.locator('#paragraph-gap-'+j).click()
   const k=set===0&&j<2?1-j:j
   await student.locator('button[onclick="placeParagraphPhrase('+k+')"]').click()
  }
  await student.locator('#paragraph-check').click()
  if(set===0){
   await poll(student,()=>paragraphRecord().locked.filter(Boolean).length===4)
   await student.locator('#paragraph-gap-0').click()
   await student.locator('button[onclick="placeParagraphPhrase(0)"]').click()
   await student.locator('#paragraph-check').click()
  }
  await student.getByRole('button',{name:'Back to paragraphs',exact:true}).waitFor()
  await delaySaved(student)
  await student.getByRole('button',{name:'Back to paragraphs',exact:true}).click()
 }
 await student.reload()
 await student.getByRole('button',{name:'Skills',exact:true}).click()
 await poll(student,()=>Object.values(d.paragraphs||{}).filter(r=>r.locked.every(Boolean)).length===3)
 assert.equal(await evalPage(student,()=>lifetimeParagraphPoints()),340)
 await poll(student,()=>document.querySelector('.ss-brand .brand-wordmark')?.naturalWidth===768)
 await student.locator('.ss-brand .brand-wordmark').waitFor()
 await student.setViewportSize({width:390,height:844})
 await student.locator('.ss-mobile-brand .brand-wordmark').waitFor()
 await poll(student,()=>document.querySelector('.ss-mobile-brand .brand-wordmark')?.naturalWidth===768)
 await student.getByRole('button',{name:'Paragraphs',exact:true}).click()
 await student.locator('#practice-level').selectOption('4')
 await delaySaved(student)
 await poll(student,()=>bandNumber===4&&mode==='paragraphs')
 await student.locator('#practice-level').selectOption('0')
 await delaySaved(student)
 assert.equal(await evalPage(student,()=>d.log.length),10)
 assert.equal(await evalPage(student,()=>Object.keys(d.paragraphs).length),3)
 assert.equal(await student.locator('.genre-tile').count(),4)
 assert.equal(await student.locator('nav[aria-label="Student menu"] button').count(),5)
 await student.getByRole('button',{name:/My Achievements/}).click()
 await student.getByLabel('Receive weekly writing reports').waitFor()
 const preference=student.getByLabel('Receive weekly writing reports')
 await preference.uncheck()
 await poll(student,()=>!myWeeklyPreferenceBusy&&!myWeeklyEmails)
 await preference.check()
 await poll(student,()=>!myWeeklyPreferenceBusy&&myWeeklyEmails)
 const admin=await browser.newPage({viewport:{width:1440,height:900}})
 monitor(admin,'admin')
 await login(admin,'admin','local-test-admin')
 await admin.locator('header .app-brand .brand-wordmark').waitFor()
 await poll(admin,()=>document.querySelector('header .app-brand .brand-wordmark')?.naturalWidth===768)
 assert.equal(await evalPage(admin,()=>getComputedStyle(document.querySelector('header')).backgroundColor),'rgb(8, 43, 100)')

 // Marking layout fixture: short/long names, selected row and internal scrollbar.
 const teacherMenu=admin.locator('nav[aria-label="Teacher menu"]')
 assert.deepEqual(await teacherMenu.locator('button').allTextContents(),['Overview','Students','Results','Activities','Hub Setup','Submissions','Mailouts','Accounts'])
 await teacherMenu.getByRole('button',{name:'Activities',exact:true}).click()
 await admin.getByRole('button',{name:'Paragraph activities',exact:true}).click()
 await admin.getByText(/Paragraph bank ·/).waitFor()
 assert.equal(await teacherMenu.locator('button.selected').innerText(),'Activities')
 await admin.getByRole('button',{name:'Skill activities',exact:true}).click()
 await admin.getByLabel('Preview set').waitFor()
 await teacherMenu.getByRole('button',{name:'Hub Setup',exact:true}).click()
 await poll(admin,()=>!!cw.admin&&!cw.adminBusy)
 assert.equal(await admin.getByRole('button',{name:/Review submissions|^Submissions \(/}).count(),0)
 await teacherMenu.getByRole('button',{name:'Submissions',exact:true}).click()
 await poll(admin,()=>page===8&&!cw.submissionLoading)
 await admin.getByRole('heading',{name:'Submissions',exact:true}).waitFor()
 assert.equal(await admin.getByRole('button',{name:'Add announcement',exact:true}).count(),0)
 await evalPage(admin,()=>{page=8;cwPrepareReview({challenge:{id:999,data:{title:'Layout fixture'}},rows:Array.from({length:26},(_,i)=>({student:i+1,name:i===0?'A':i===1?'A very long student name':'Student '+i,year:7,body:'Original student writing.',marks:[],submitted:Date.now(),returned_at:i===0?Date.now():null,review_revision:0}))});teacherView()})
 for(const width of [1440,1024,390]){
  await admin.setViewportSize({width,height:850})
  const layout=await evalPage(admin,()=>{const head=[...document.querySelectorAll('.cw-mark-head span:not(:first-child)')],center=e=>{const r=e.getBoundingClientRect();return r.x+r.width/2};return {head:head.map(center),rows:[...document.querySelectorAll('.cw-mark-row')].map(row=>[...row.querySelectorAll('input')].map(center)),listWidth:document.querySelector('.cw-mark-list').clientWidth,rowWidths:[...document.querySelectorAll('.cw-mark-row')].map(row=>row.getBoundingClientRect().width)}})
  assert.equal(layout.head.length,3);assert.equal(layout.rows.length,26)
  for(const row of layout.rows)row.forEach((x,i)=>assert(Math.abs(x-layout.head[i])<1.5,'Checkbox alignment at '+width+': '+x+' vs '+layout.head[i]))
  for(const w of layout.rowWidths)assert(Math.abs(w-layout.listWidth)<1.5,'Row should fill list at '+width)
 }
 await admin.setViewportSize({width:1440,height:900})
 await evalPage(admin,()=>{page=7;cw.review=null;cw.admin={at:Date.now(),terms:[{id:999,label:'Test term',start:Date.now(),weeks:1}],tasks:[{id:999,term:999,slot:0,revision:0,data:{title:'Matrix fixture',genre:'Narrative',instructions:'Write a paragraph.',min:80,max:120,skills:[0,1],bands:{1:{min:60,max:90,skills:[1,2],enabled:true},3:{enabled:false}}}}],posts:[]};cw.term=999;cwTaskEdit(0)})
 const pasteZone=admin.getByRole('group',{name:'Paste challenge image'})
 await pasteZone.focus()
 // Clipboard data is dispatched as a real paste event; text is not intercepted.
 assert.equal(await evalPage(admin,()=>{const dt=new DataTransfer();dt.setData('text/plain','ordinary text');return document.activeElement.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))}),true)
 const pasteImage=(large)=>{
  const canvas=document.createElement('canvas');canvas.width=large?1600:40;canvas.height=large?480:20
  const c=canvas.getContext('2d'),pixels=c.createImageData(canvas.width,canvas.height);let v=123456789
  for(let i=0;i<pixels.data.length;i+=4){v^=v<<13;v^=v>>>17;v^=v<<5;pixels.data[i]=v&255;pixels.data[i+1]=(v>>>8)&255;pixels.data[i+2]=(v>>>16)&255;pixels.data[i+3]=255}
  c.putImageData(pixels,0,0)
  const data=atob(canvas.toDataURL('image/png').split(',')[1]),file=new File([Uint8Array.from(data,ch=>ch.charCodeAt(0))],'clipboard.png',{type:'image/png'}),dt=new DataTransfer();dt.items.add(file)
  document.querySelector('.cw-image-paste').dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))
  return file.size
 }
 const smallSize=await evalPage(admin,pasteImage,false);assert(smallSize<350000)
 await poll(admin,()=>!document.querySelector('#cw-task-form')._cwImageBusy&&document.querySelector('#cw-task-form').dataset.image.startsWith('data:image/png;'))
 await admin.getByAltText('Challenge image preview').waitFor()
 await admin.getByRole('button',{name:'Remove image',exact:true}).click()
 assert.equal(await evalPage(admin,()=>document.querySelector('#cw-task-form').dataset.image),'')
 assert(await evalPage(admin,pasteImage,true)>350000)
 await poll(admin,()=>!document.querySelector('#cw-task-form')._cwImageBusy&&document.querySelector('.cw-image-status').textContent.startsWith('Compressed to'),undefined,30000)
 const compressed=await evalPage(admin,()=>{const data=document.querySelector('#cw-task-form').dataset.image;return {bytes:atob(data.split(',')[1]).length,valid:/^data:image\/(webp|jpeg);base64,/.test(data)}})
 assert(compressed.valid&&compressed.bytes<=350000)
 // File selection still works and replaces the pasted image.
 await evalPage(admin,()=>{const canvas=document.createElement('canvas');canvas.width=30;canvas.height=10;const b=atob(canvas.toDataURL().split(',')[1]),file=new File([Uint8Array.from(b,ch=>ch.charCodeAt(0))],'upload.png',{type:'image/png'}),dt=new DataTransfer();dt.items.add(file);const input=document.querySelector('#cw-image-file');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))})
 await poll(admin,()=>!document.querySelector('#cw-task-form')._cwImageBusy&&document.querySelector('#cw-task-form').dataset.image.startsWith('data:image/png;'))
 await admin.getByRole('button',{name:'Remove image',exact:true}).click()
 const matrix=admin.locator('.cw-matrix')
 assert.equal(await matrix.locator('tbody tr').count(),35)
 assert.equal(await matrix.locator('[data-skill]').count(),175)
 assert.equal(await matrix.locator('[data-all-skill="0"]').evaluate(e=>e.indeterminate),true)
 assert.equal(await matrix.locator('[data-include="3"]').isChecked(),false)
 assert.equal(await matrix.locator('[data-skill="0"][data-band="3"]').isDisabled(),true)
 const initialMatrix=await evalPage(admin,()=>cwMatrixPayload(cwMatrixRows(document.querySelector('#cw-task-form'))))
 assert.deepEqual(initialMatrix,{min:80,max:120,skills:[0,1],bands:{1:{min:60,max:90,skills:[1,2],enabled:true},3:{enabled:false}}})
 await matrix.locator('[data-all-skill="0"]').check()
 assert.equal(await matrix.locator('[data-skill="0"]:checked').count(),5)
 await matrix.locator('[data-skill="0"][data-band="2"]').uncheck()
 assert.equal(await matrix.locator('[data-all-skill="0"]').evaluate(e=>e.indeterminate),true)
 await matrix.locator('[data-all-word="min"]').fill('70')
 await matrix.locator('[data-all-word="min"]').blur()
 assert.deepEqual(await evalPage(admin,()=>cwMatrixRows(document.querySelector('#cw-task-form')).map(r=>r.min)),[70,70,70,70,70])
 await matrix.locator('[data-include="3"]').check()
 assert.equal(await matrix.locator('[data-skill="0"][data-band="3"]').isDisabled(),false)
 assert.equal(await matrix.locator('[data-skill="0"][data-band="3"]').isChecked(),true)
 await admin.getByRole('button',{name:'Close',exact:true}).click()
 await evalPage(admin,()=>{cw.admin=null;cw.term=null;page=0;teacherView()})
 await admin.getByRole('button',{name:'Students',exact:true}).click()
 await admin.getByText('Sample Browser',{exact:true}).waitFor()
 const sort=admin.locator('button.sort-header').filter({hasText:'Skill questions'})
 await sort.click()
 const direction=await sort.locator('xpath=..').getAttribute('aria-sort')
 assert(['ascending','descending'].includes(direction))
 await sort.click()
 assert.notEqual(await sort.locator('xpath=..').getAttribute('aria-sort'),direction)
 for(const name of ['Results','Activities','Hub Setup','Submissions','Accounts','Overview']){
  await admin.getByRole('button',{name,exact:true}).click()
  await admin.locator('.teacher-content').waitFor()
  assert((await admin.locator('.teacher-content').innerText()).length>0,name+' rendered empty')
 }
 await admin.getByRole('button',{name:'Mailouts',exact:true}).click()
 await admin.locator('.mail-person').filter({hasText:'Sample Browser'}).waitFor()
 await admin.locator('.mail-frame').waitFor()
 await admin.frameLocator('.mail-frame').getByText('Well done, Sample!',{exact:true}).waitFor()
 const preview=await evalPage(admin,()=>weeklyLive.data.report)
 assert.equal(preview.questions,10);assert.equal(preview.paragraphs,3);assert.equal(preview.points,440)
 assert.equal(preview.accuracy,93);assert(preview.awards.some(a=>a.name==='Paragraph Master'));assert(preview.awards.some(a=>a.name==='Precision Writer'))
 for(const width of [1440,1024,390]){
  await admin.setViewportSize({width,height:850})
  const left=await admin.locator('.mail-sidebar').boundingBox(),right=await admin.locator('.mail-message').boundingBox()
  assert(left&&right)
  if(width>620){assert(right.x>=left.x+left.width-1,'Mailouts columns overlap at '+width);assert(right.width>left.width,'Preview is not wider at '+width)}
  else assert(right.y>=left.y+left.height-1,'Mobile mailouts should stack')
 }
 await admin.setViewportSize({width:1440,height:900})
 await admin.locator('#weekly-test-address').fill('admin@example.invalid')
 await admin.getByRole('button',{name:'Send test email',exact:true}).click()
 await admin.locator('.mail-test').getByText(/2 PDF certificates attached/).waitFor({timeout:25000})
 const mail=app.mail();assert.deepEqual(mail.to,['admin@example.invalid']);assert.equal(mail.attachments.length,2)
 assert(mail.attachments.every(x=>Buffer.from(x.content,'base64').subarray(0,5).toString()==='%PDF-'))
 await admin.getByRole('button',{name:'Previous mailouts',exact:true}).click()
 await admin.getByText('No previous mailouts yet',{exact:true}).waitFor()
 assert.equal(await evalPage(admin,()=>weeklyLive.data.automation.enabled),false)
 const db=new DatabaseSync(app.dbPath)
 try{
  const u=db.prepare('SELECT state,revision FROM students WHERE username=?').get(username),state=JSON.parse(u.state);
  assert(u.revision>0);assert.equal(state.levels[0].log.length,10);assert.equal(Object.values(state.levels[0].paragraphs).filter(r=>r.locked.every(Boolean)).length,3)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM achievements').get().n,0)
 }finally{db.close()}
 // Test Set 2 after the pre-existing reporting assertions, preserving their baselines.
 await student.reload()
 await student.getByRole('button',{name:'Skills',exact:true}).click()
 await poll(student,()=>mode==='home'&&d.log.length===10)
 await student.locator('.skill-tile').first().click()
 await student.locator('#skill-new-panel button').nth(1).click()
 await poll(student,()=>mode==='play'&&practiceSet(d.run)===2&&d.run.rows.length===10)
 assert.equal(await evalPage(student,()=>d.run.rows.every(r=>r.opts.length===2&&isSet2Id(r.id))),true)
 await student.locator('.set-instruction').waitFor()
 for(let j=0;j<10;j++){
  const choice=await evalPage(student,j=>{const r=d.run.rows[j],q=itemFor(r.id);return {correct:r.opts.indexOf(q.answer),wrong:r.opts.indexOf(q.wrong[0])}},j)
  if(j===0){await student.locator('button[onclick="answer('+j+','+choice.wrong+')"]').click();await student.locator('.set2-feedback').first().waitFor();assert.equal(await evalPage(student,()=>!!d.run.rows[0].done),false)}
  await student.locator('button[onclick="answer('+j+','+choice.correct+')"]').click()
  await poll(student,j=>d.run.rows[j].done,j)
 }
 await student.getByText('Set complete',{exact:true}).waitFor()
 await delaySaved(student)
 await student.getByRole('button',{name:'Home',exact:true}).click()
 await student.reload()
 await student.getByRole('button',{name:'Skills',exact:true}).click()
 await poll(student,()=>d.log.length===20)
 assert.equal(await evalPage(student,()=>d.log.filter(x=>isSet2Id(x.id)).reduce((n,x)=>n+x.p,0)),95)
 assert.equal(await evalPage(student,()=>roundHistory(d.rounds[0]).map(roundSet).join(',')),'1,2')
 await admin.getByRole('button',{name:'Students',exact:true}).click()
 await poll(admin,()=>roster.find(p=>p.name==='Sample Browser')?.rounds.some(r=>r.set===2&&r.n===10))
 const report=await evalPage(admin,()=>roster.find(p=>p.name==='Sample Browser').rounds.filter(r=>r.skill===0).map(r=>[r.set,r.n,r.correct]))
 assert.deepEqual(report.sort((a,b)=>a[0]-b[0]),[[1,10,10],[2,10,9]])
 await admin.getByRole('button',{name:'Activities',exact:true}).click()
 await admin.getByLabel('Preview set').selectOption('Set 2')
 await admin.getByText('Set 2 · 350 questions',{exact:true}).waitFor()
 assert.equal(await admin.locator('.teacher-content details').count(),35)
 await admin.getByLabel('Preview set').selectOption('Set 1')
 await admin.locator('#imports input[type=file]').waitFor()
 await admin.getByLabel('Preview set').selectOption('Set 2')
 await admin.getByText('Set 2 · 350 questions',{exact:true}).waitFor()
 console.log('Chromium Set 2: separate selection, two clickable choices, wrong feedback, correction, persistence, separate teacher results and activity preview passed')
 assert.deepEqual(errors,[])
 console.log('Chromium: registration/activation/login, 10 skill answers, three paragraphs including retry, reload persistence, level switching, preference controls, all admin tabs, sorting, desktop/tablet/mobile Mailouts, two test PDF attachments passed')
}finally{await browser?.close();await app.close()}
