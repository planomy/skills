import assert from 'node:assert/strict'
import './badges.mjs'
import {spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {weeklyWindow,nextSundayCutoff} from '../backend/weekly.mjs'
const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));const port=listener.address().port;await new Promise(resolve=>listener.close(resolve))
const dir=mkdtempSync(join(tmpdir(),'skills-awards-test-')),dbPath=join(dir,'test.sqlite'),capture=join(dir,'mail.json'),mock=join(dir,'mail-mock.mjs'),origin='http://127.0.0.1:'+port
writeFileSync(mock,"const native=globalThis.fetch;globalThis.fetch=async(url,opts)=>{if(String(url)==='https://api.resend.com/emails'){const {writeFileSync}=await import('node:fs');writeFileSync(process.env.TEST_CAPTURE,opts.body);return new Response(JSON.stringify({id:'mock-mail'}),{status:200,headers:{'Content-Type':'application/json'}})}return native(url,opts)}")
let child
async function start(){
 child=spawn(process.execPath,['--import',mock,'backend/server.mjs'],{env:{...process.env,APP_URL:origin,PORT:String(port),DB_PATH:dbPath,ADMIN_PASSWORD:'local-test',JOIN_CODE:'local-test',MAIL_FROM:'test@example.invalid',RESEND_API_KEY:'local-test',TEST_CAPTURE:capture},stdio:['ignore','pipe','inherit']})
 await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',code=>reject(Error('Server exited: '+code)))})
}
async function stop(){if(!child||child.exitCode!==null||child.signalCode!==null)return;const done=new Promise(resolve=>child.once('exit',resolve));child.kill();await done}
const tokens=Array.from({length:5},()=>randomBytes(32).toString('hex'))
const cookie=n=>'lab='+tokens[n]
async function post(path,body,n){
 const res=await fetch(origin+path,{method:'POST',headers:{Cookie:cookie(n),Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)})
 return {status:res.status,data:await res.json()}
}
const window=weeklyWindow(),current=weeklyWindow(Date.now(),-1),time=(window.start+1)*86400000-36000000+3600000
const state=(n)=>JSON.stringify({levels:{0:{log:Array.from({length:n},(_,i)=>({id:1000000+i%10,time:time+i*1000,ok:true,p:10})).concat(n===50?Array.from({length:50},(_,i)=>({id:1000000+i%10,time:Date.now()-1000-i,ok:true,p:10})):[]),rounds:{},miss:[],run:null}},practiceBand:0})
try{
 await start()
 const db=new DatabaseSync(dbPath)
 for(const [id,name,n,paused] of [[1,'Sample One',50,0],[2,'Sample Two',20,0],[3,'Sample Three',0,0],[4,'Sample Paused',50,1]]){
  db.prepare('INSERT INTO students(id,username,name,email,year,password,verified,paused,created,state) VALUES(?,?,?,?,?,?,1,?,?,?)').run(id,'sample'+id,name,'sample'+id+'@example.invalid',3,'unused',paused,time-86400000,state(n))
 }
 for(let id=0;id<tokens.length;id++)db.prepare("INSERT INTO tokens VALUES(?,?,'session',?)").run(createHash('sha256').update(tokens[id]).digest('hex'),id,Date.now()+3600000)
 db.close()
 const a=await post('/api/achievements',{},1)
 assert.equal(a.status,200);assert.equal(a.data.awards.length,2)
 assert.equal(a.data.badgeTracks.find(t=>t.key==='practice').progress,100)
 assert.deepEqual(a.data.badgeTracks.find(t=>t.key==='practice').milestones.map(m=>m.earned),[true,false,false])
 const second=await post('/api/achievements',{},2)
 assert.equal(second.data.awards.length,1)
 assert.equal((await post('/api/achievements',{},3)).data.awards.length,0)
 assert.equal((await post('/api/achievements',{},4)).status,403)
 const pdfPath='/api/certificate/'+a.data.awards[0].id+'.pdf'
 const pdf=await fetch(origin+pdfPath,{headers:{Cookie:cookie(1)}})
 assert.equal(pdf.status,200);assert.equal(pdf.headers.get('content-type'),'application/pdf')
 assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-')
 assert.equal((await fetch(origin+pdfPath,{headers:{Cookie:cookie(2)}})).status,404)
 assert.equal((await fetch(origin+pdfPath)).status,403)
 const adminPdf=await fetch(origin+pdfPath+'?download=1',{headers:{Cookie:cookie(0)}})
 assert.equal(adminPdf.status,200);assert.match(adminPdf.headers.get('content-disposition'),/^attachment/);await adminPdf.arrayBuffer()
 const preview=await post('/api/weekly-preview',{uid:1},0)
 assert.equal(preview.status,200);assert.equal(preview.data.report.preview,true);assert.equal(preview.data.report.start,current.start);assert.equal(preview.data.report.awards.length,2);assert(preview.data.report.awards.every(x=>x.id===undefined));assert.equal(preview.data.automation.enabled,false)
 assert(preview.data.previewHtml.includes('ADMIN TEST ONLY'))
 assert.equal(preview.data.summary.recipients,3)
 assert.equal(preview.data.eligible.find(x=>x.uid===1).awards,2)
 assert.equal((await post('/api/weekly-history',{},1)).status,403)
 const emptyHistory=await post('/api/weekly-history',{},0)
 assert.equal(emptyHistory.status,200);assert.equal(emptyHistory.data.history,null)

 assert.equal((await fetch(origin+'/api/weekly-certificate/1/0.pdf',{headers:{Cookie:cookie(2)}})).status,403)
 const provisional=await fetch(origin+'/api/weekly-certificate/1/0.pdf',{headers:{Cookie:cookie(0)}});assert.equal(provisional.status,200);assert.match(provisional.headers.get('content-disposition'),/PREVIEW-/);await provisional.arrayBuffer()
 assert(!preview.data.eligible.some(x=>x.uid===4))
 assert.equal((await post('/api/weekly-test',{uid:1,recipient:'admin@example.invalid',confirmed:true,week:current.start},2)).status,403)
 assert.equal((await post('/api/weekly-test',{uid:1,recipient:'sample2@example.invalid',confirmed:true,week:current.start},0)).status,400)
 assert(!existsSync(capture))
 const test=await post('/api/weekly-test',{uid:1,recipient:'admin@example.invalid',confirmed:true,week:current.start},0)
 assert.equal(test.status,200,JSON.stringify(test.data));assert.equal(test.data.attachments,2)
 const mail=JSON.parse(readFileSync(capture,'utf8'))
 assert.deepEqual(mail.to,['admin@example.invalid']);assert.equal(mail.attachments.length,2)
 assert.equal(mail.from,'bobblab <test@example.invalid>');assert.match(mail.subject,/^\[ADMIN TEST\] bobblab – /);assert.ok(mail.text.includes(origin))
 for(const attachment of mail.attachments)assert.equal(Buffer.from(attachment.content,'base64').subarray(0,5).toString(),'%PDF-')
 assert(mail.html.includes('PDF certificates are attached'));assert(mail.html.includes('provisional, not issued awards'));assert(mail.attachments.every(x=>x.filename.startsWith('PREVIEW-')))
 assert.equal((await post('/api/achievements',{},1)).data.awards.length,2)
 assert.equal((await post('/api/weekly-preference',{enabled:false},1)).status,200)
 assert.equal((await post('/api/achievements',{},1)).data.weeklyEmails,false)
 assert.equal((await post('/api/weekly-automation',{enabled:true,confirmed:true},1)).status,403)
 assert.equal((await post('/api/weekly-automation',{enabled:true,confirmed:false},0)).status,400)
 const enabled=await post('/api/weekly-automation',{enabled:true,confirmed:true},0);assert.equal(enabled.status,200);assert.equal(enabled.data.enabled,true);assert(enabled.data.enabledFrom>Date.now())
 assert.equal((await post('/api/weekly-automation',{enabled:false,confirmed:true},0)).data.enabled,false)
 const empty=await post('/api/weekly-test',{uid:3,recipient:'admin@example.invalid',confirmed:true,week:current.start},0)
 assert.equal(empty.status,200);assert.equal(empty.data.attachments,0)
 assert(!JSON.parse(readFileSync(capture,'utf8')).attachments)
 await stop();await start()
 const restarted=(await post('/api/achievements',{},1)).data
 assert.deepEqual(restarted.awards.map(x=>x.id),a.data.awards.map(x=>x.id))
 assert.deepEqual(restarted.badgeTracks,a.data.badgeTracks)
 console.log('Achievement integration: owner/admin access, paused-account exclusion, restart persistence, duplicate prevention, mock email attachments and zero-award email passed')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
