const fail=(ok,message,status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
const validId=id=>Number.isSafeInteger(id)&&id>0
const emailOk=e=>typeof e==='string'&&e.length<255&&/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(e)
const minute=60000, hour=60*minute
export function createCustomMailouts(db,{clock=Date.now,ready,eligible,send,from,pause=()=>new Promise(r=>setTimeout(r,600))}){
 const q=s=>db.prepare(s)
 db.exec(`
 CREATE TABLE IF NOT EXISTS custom_mailouts(id TEXT PRIMARY KEY,subject TEXT NOT NULL,message TEXT NOT NULL,scheduled INTEGER NOT NULL,created INTEGER NOT NULL,creator TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS custom_mail_recipients(id INTEGER PRIMARY KEY AUTOINCREMENT,mailout TEXT NOT NULL REFERENCES custom_mailouts(id),students TEXT NOT NULL,names TEXT NOT NULL,recipient TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'queued',attempts INTEGER NOT NULL DEFAULT 0,first_attempt INTEGER,next_attempt INTEGER NOT NULL,lease INTEGER,updated INTEGER NOT NULL,error TEXT,UNIQUE(mailout,recipient));
 CREATE INDEX IF NOT EXISTS custom_mail_due ON custom_mail_recipients(status,next_attempt);
 `)
 const students=()=>q('SELECT s.id AS uid,s.name,s.email,s.verified,s.paused,COALESCE(sc.class_id,0) AS classId FROM students s LEFT JOIN student_classes sc ON s.id=sc.student WHERE s.verified=1 AND s.paused=0 ORDER BY s.name COLLATE NOCASE').all().filter(s=>emailOk(s.email)&&eligible(s.uid,s.email))
 function view(){
  const campaigns=q('SELECT * FROM custom_mailouts ORDER BY created DESC LIMIT 100').all().map(m=>{
   const counts={queued:0,sending:0,accepted:0,failed:0,skipped:0,cancelled:0,review:0}
   for(const r of q('SELECT status,COUNT(*) AS n FROM custom_mail_recipients WHERE mailout=? GROUP BY status').all(m.id))counts[r.status]=r.n
   return {id:m.id,subject:m.subject,scheduled:m.scheduled,created:m.created,creator:m.creator,counts,total:Object.values(counts).reduce((a,b)=>a+b,0)}
  })
  return {students:students().map(s=>({uid:s.uid,name:s.name,classId:s.classId})),campaigns,ready:ready(),at:clock()}
 }
 function create(b,creator){
  fail(ready(),'Email delivery is not configured.',503)
  fail(b.confirmed===true,'Confirm the recipients before sending.')
  fail(typeof b.id==='string'&&/^[a-f0-9-]{36}$/.test(b.id),'Invalid mailout identifier.')
  const existing=q('SELECT id FROM custom_mailouts WHERE id=?').get(b.id)
  if(existing)return {id:existing.id,...view()}
  const subject=typeof b.subject==='string'?b.subject.trim():'',message=typeof b.message==='string'?b.message.trim():''
  fail(subject.length>0&&subject.length<=200&&!/[\r\n]/.test(subject),'Enter a subject (1–200 characters).')
  fail(message.length>0&&message.length<=20000,'Enter a message (1–20,000 characters).')
  const at=clock(),scheduled=b.scheduled===null?at:b.scheduled
  fail(Number.isSafeInteger(scheduled)&&scheduled>=at&&scheduled<=at+366*24*hour,'Choose a future time within the next year.')
  fail(Array.isArray(b.students)&&b.students.length>0&&b.students.length<=5000&&b.students.every(validId),'Choose recipients (up to 5,000 students).')
  const selected=new Set(b.students),available=students().filter(s=>selected.has(s.uid))
  fail(available.length===selected.size,'Some students can no longer receive emails. Refresh the list and try again.',409)
  const byAddress=new Map()
  for(const s of available){const address=s.email.toLowerCase();if(!byAddress.has(address))byAddress.set(address,{address:s.email,ids:[],names:[]});const a=byAddress.get(address);a.ids.push(s.uid);a.names.push(s.name)}
  db.exec('BEGIN IMMEDIATE')
  try{
   q('INSERT INTO custom_mailouts VALUES(?,?,?,?,?,?)').run(b.id,subject,message,scheduled,at,creator)
   const insert=q('INSERT INTO custom_mail_recipients(mailout,students,names,recipient,next_attempt,updated) VALUES(?,?,?,?,?,?)')
   for(const a of byAddress.values())insert.run(b.id,JSON.stringify(a.ids),JSON.stringify(a.names),a.address,scheduled,at)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  return {id:b.id,...view()}
 }
 function detail(id){
  const campaign=q('SELECT * FROM custom_mailouts WHERE id=?').get(id)
  fail(campaign,'Mailout not found.',404)
  return {campaign,recipients:q('SELECT names,status,attempts,updated,error FROM custom_mail_recipients WHERE mailout=? ORDER BY id').all(id).map(r=>({...r,names:JSON.parse(r.names)}))}
 }
 function cancel(id){
  fail(q('SELECT 1 FROM custom_mailouts WHERE id=?').get(id),'Mailout not found.',404)
  q("UPDATE custom_mail_recipients SET status='cancelled',updated=? WHERE mailout=? AND status='queued'").run(clock(),id)
  return view()
 }
 let busy=false
 async function tick(){
  if(busy||!ready())return
  busy=true
  try{
   // Recover interrupted claims only while the provider idempotency key is still valid.
   const at=clock()
   q("UPDATE custom_mail_recipients SET status='review',error='Delivery uncertain; check provider before resending.',updated=? WHERE status IN ('queued','sending') AND first_attempt IS NOT NULL AND first_attempt<=?").run(at,at-20*hour)
   q("UPDATE custom_mail_recipients SET status='queued',next_attempt=?,updated=? WHERE status='sending' AND lease<=?").run(at,at,at)
   for(let i=0;i<20;i++){
    const t=clock(),row=q("SELECT r.*,m.subject,m.message FROM custom_mail_recipients r JOIN custom_mailouts m ON m.id=r.mailout WHERE r.status='queued' AND r.next_attempt<=? ORDER BY r.next_attempt,r.id LIMIT 1").get(t)
    if(!row)break
    if(!JSON.parse(row.students).some(uid=>eligible(uid,row.recipient))){
     q("UPDATE custom_mail_recipients SET status='skipped',error='No selected student remains eligible at this address.',updated=? WHERE id=? AND status='queued'").run(t,row.id);continue
    }
    const claim=q("UPDATE custom_mail_recipients SET status='sending',attempts=attempts+1,first_attempt=COALESCE(first_attempt,?),lease=?,updated=? WHERE id=? AND status='queued'").run(t,t+2*minute,t,row.id)
    if(!claim.changes)continue
    let status='accepted',error=null,next=t
    try{
     const r=await send({from,to:[row.recipient],subject:row.subject,text:row.message},'scribblab-custom-'+row.mailout+'-'+row.id)
     if(!r.ok){
      const retryable=r.status===429||r.status>=500
      status=retryable?'queued':'failed';error='Email provider returned '+r.status+'.'
     }
    }catch{status='queued';error='Email provider did not confirm receipt.'}
    if(status==='queued'){
     if(row.attempts>=3){status='review';error='Delivery uncertain after retries. Check provider before resending.'}
     else next=clock()+Math.min(30,2**row.attempts)*minute
    }
    q("UPDATE custom_mail_recipients SET status=?,error=?,next_attempt=?,lease=NULL,updated=? WHERE id=? AND status='sending'").run(status,error,next,clock(),row.id)
    await pause()
   }
  }finally{busy=false}
 }
 return {view,create,detail,cancel,tick}
}
