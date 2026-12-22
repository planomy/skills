import {nextSundayCutoff} from './weekly.mjs'
const HOUR=3600000, WEEK=7*24*HOUR
// Store a small report snapshot per recipient. Persist the exact wire payload only
// while an attempt is unresolved, so a retry uses the same Resend idempotency key
// AND payload. Never retry a potentially accepted send outside the provider's 24h window.
export function createMailoutEngine(db,{clock=Date.now,ready,makeReports,makePayload,eligible,send,pause=ms=>new Promise(r=>setTimeout(r,ms))}){
 const q=s=>db.prepare(s)
 db.exec(String.raw`
 CREATE TABLE IF NOT EXISTS weekly_mail_settings(id INTEGER PRIMARY KEY CHECK(id=1),enabled_from INTEGER);
 INSERT OR IGNORE INTO weekly_mail_settings VALUES(1,NULL);
 CREATE TABLE IF NOT EXISTS weekly_mail_runs(cutoff INTEGER PRIMARY KEY,dates TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS weekly_mail_queue(
  cutoff INTEGER NOT NULL,student INTEGER NOT NULL,recipient TEXT NOT NULL,name TEXT NOT NULL,
  report TEXT,payload TEXT,status TEXT NOT NULL DEFAULT 'queued',attempts INTEGER NOT NULL DEFAULT 0,
  first_attempt INTEGER,next_attempt INTEGER NOT NULL DEFAULT 0,lease INTEGER,provider_id TEXT,error TEXT,
  updated INTEGER NOT NULL,PRIMARY KEY(cutoff,student));
 CREATE INDEX IF NOT EXISTS weekly_mail_queue_status ON weekly_mail_queue(status,next_attempt);
 CREATE TABLE IF NOT EXISTS weekly_mail_archive(
  cutoff INTEGER NOT NULL,student INTEGER NOT NULL,subject TEXT,html TEXT,body_text TEXT,
  attachments TEXT NOT NULL,PRIMARY KEY(cutoff,student)
 );
 `)
 const enabled=()=>q('SELECT enabled_from FROM weekly_mail_settings WHERE id=1').get().enabled_from
 const cutoffFor=at=>nextSundayCutoff(at)-WEEK
 function setEnabled(value){
  const at=clock(),existing=enabled()
  if(value){
   if(!ready())throw Error('Email delivery is not configured.')
   if(existing===null)q('UPDATE weekly_mail_settings SET enabled_from=? WHERE id=1').run(nextSundayCutoff(at))
  }else{
   q('UPDATE weekly_mail_settings SET enabled_from=NULL WHERE id=1').run()
   q("UPDATE weekly_mail_queue SET status=CASE WHEN first_attempt IS NULL THEN 'skipped' ELSE 'review' END,report=NULL,payload=NULL,error='Mailouts disabled',updated=? WHERE status IN ('queued','retry')").run(at)
  }
  return status()
 }
 function status(){
  const at=clock(),from=enabled()
  const runs=q('SELECT * FROM weekly_mail_runs ORDER BY cutoff DESC LIMIT 8').all().map(r=>{
   const counts={queued:0,sending:0,retry:0,accepted:0,failed:0,review:0,skipped:0}
   for(const c of q('SELECT status,COUNT(*) AS n FROM weekly_mail_queue WHERE cutoff=? GROUP BY status').all(r.cutoff))counts[c.status]=c.n
   return {...r,counts,total:Object.values(counts).reduce((a,b)=>a+b,0)}
  })
  const last=runs[0]
  const issues=last?q("SELECT name,status,error FROM weekly_mail_queue WHERE cutoff=? AND status IN ('failed','review','skipped') ORDER BY name LIMIT 50").all(last.cutoff):[]
  return {enabled:from!==null,enabledFrom:from,nextCutoff:nextSundayCutoff(at),runs,issues}
 }
 function queueDue(at,from){
  const cutoff=cutoffFor(at)
  if(cutoff<from||q('SELECT 1 FROM weekly_mail_runs WHERE cutoff=?').get(cutoff))return
  // Only the latest due week is queued after prolonged downtime; do not flood
  // students with multiple old reports. Snapshot the period at its exact cutoff.
  db.exec('BEGIN IMMEDIATE')
  try{
   if(!q('SELECT 1 FROM weekly_mail_runs WHERE cutoff=?').get(cutoff)){
    const batch=makeReports(cutoff)
    q('INSERT INTO weekly_mail_runs VALUES(?,?,?)').run(cutoff,batch.dates,at)
    const insert=q('INSERT INTO weekly_mail_queue(cutoff,student,recipient,name,report,updated) VALUES(?,?,?,?,?,?)')
    for(const item of batch.items)insert.run(cutoff,item.student,item.recipient,item.report.student,JSON.stringify(item.report),at)
   }
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 function claim(at,from){
  db.exec('BEGIN IMMEDIATE')
  try{
   // An unresolved old attempt is never retried beyond the idempotency window.
   q("UPDATE weekly_mail_queue SET status='review',report=NULL,payload=NULL,error='Retry window expired; acceptance unknown',updated=? WHERE status IN ('retry','sending') AND first_attempt IS NOT NULL AND first_attempt<=? AND (status!='sending' OR lease<=?)").run(at,at-20*HOUR,at)
   q("UPDATE weekly_mail_queue SET status=CASE WHEN first_attempt IS NULL THEN 'skipped' ELSE 'review' END,report=NULL,payload=NULL,error='Previous mailout no longer active',updated=? WHERE cutoff<? AND (status IN ('queued','retry') OR (status='sending' AND lease<=?))").run(at,from,at)
   const row=q("SELECT * FROM weekly_mail_queue WHERE cutoff>=? AND ((status IN ('queued','retry') AND next_attempt<=?) OR (status='sending' AND lease<=?)) ORDER BY cutoff,student LIMIT 1").get(from,at,at)
   if(row){
    const lease=at+5*60000
    q("UPDATE weekly_mail_queue SET status='sending',lease=?,updated=? WHERE cutoff=? AND student=?").run(lease,at,row.cutoff,row.student)
    row.lease=lease
   }
   db.exec('COMMIT');return row
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 function finish(row,status,error=null,provider=null){
  q("UPDATE weekly_mail_queue SET status=?,error=?,provider_id=?,report=NULL,payload=NULL,lease=NULL,updated=? WHERE cutoff=? AND student=? AND lease=?").run(status,error,provider,clock(),row.cutoff,row.student,row.lease)
 }
 function retry(row,error){
  const at=clock(),attempts=row.attempts||0,delay=Math.min(60*60000,60000*2**Math.min(attempts,6))
  if(row.first_attempt!==null&&at+delay>=row.first_attempt+20*HOUR)return finish(row,'review','Retry window expired; acceptance unknown')
  q("UPDATE weekly_mail_queue SET status='retry',error=?,next_attempt=?,lease=NULL,updated=? WHERE cutoff=? AND student=? AND lease=?").run(error,at+delay,at,row.cutoff,row.student,row.lease)
 }
 let busy=false
 async function tick(){
  const from=enabled()
  if(busy||from===null||!ready())return
  busy=true
  try{
   queueDue(clock(),from)
   // Work in small batches, with a rate-limit gap. A durable queue handles the rest.
   for(let count=0;count<40;count++){
    if(enabled()!==from||!ready())break
    const row=claim(clock(),from);if(!row)break
    if(!eligible(row.student,row.recipient)){finish(row,row.first_attempt===null?'skipped':'review','Account, email address or report preference changed');continue}
    let payload=row.payload
    try{
     if(!payload)payload=JSON.stringify(await makePayload(JSON.parse(row.report),row.recipient))
    }catch(e){finish(row,'failed','Could not prepare report or certificates');continue}
    if(enabled()!==from||!eligible(row.student,row.recipient)){finish(row,row.first_attempt===null?'skipped':'review','Mailout or account preference changed');continue}
    const at=clock()
    if(row.first_attempt!==null&&at>=row.first_attempt+20*HOUR){finish(row,'review','Retry window expired; acceptance unknown');continue}
    row.first_attempt=row.first_attempt??at;row.attempts++
    const saved=q("UPDATE weekly_mail_queue SET payload=?,first_attempt=?,attempts=?,updated=? WHERE cutoff=? AND student=? AND lease=?").run(payload,row.first_attempt,row.attempts,at,row.cutoff,row.student,row.lease)
    if(!saved.changes)continue
    // Archive the exact submitted HTML/text and attachment manifest, not a recalculated report.
    const wire=JSON.parse(payload),snapshot=JSON.parse(row.report||'{}');
    const manifest=(wire.attachments||[]).map((a,i)=>({filename:a.filename,awardId:snapshot.awards?.[i]?.id??null}));
    q('INSERT OR IGNORE INTO weekly_mail_archive(cutoff,student,subject,html,body_text,attachments) VALUES(?,?,?,?,?,?)').run(row.cutoff,row.student,wire.subject??null,wire.html??null,wire.text??null,JSON.stringify(manifest));
    let response
    try{response=await send(payload,'skills-weekly/'+row.cutoff+'/'+row.student)}
    catch(e){retry(row,'Network error; will retry safely');await pause(650);continue}
    if(response.ok){
     const receipt=await response.json().catch(()=>null)
     if(receipt?.id)finish(row,'accepted',null,receipt.id)
     else retry(row,'Provider acceptance could not be confirmed')
    }else if(response.status===429||response.status===408||response.status>=500){
     retry(row,'Provider temporarily unavailable (HTTP '+response.status+')')
    }else if(response.status===409){
     // A provider-side idempotency conflict may indicate an earlier accepted send.
     finish(row,'review','Provider idempotency conflict; check the provider log')
    }else finish(row,'failed','Provider rejected email (HTTP '+response.status+')')
    await pause(650)
   }
  }finally{busy=false}
 }
 function history(cutoff,student){
  const run=q('SELECT * FROM weekly_mail_runs WHERE cutoff=?').get(cutoff);
  if(!run)return null;
  const recipients=q('SELECT student AS uid,name,status FROM weekly_mail_queue WHERE cutoff=? ORDER BY name COLLATE NOCASE,student').all(cutoff);
  const uid=student??recipients[0]?.uid;
  const row=uid===undefined?null:q('SELECT q.student AS uid,q.name,q.recipient,q.status,q.error,q.provider_id,q.updated,a.subject,a.html,a.attachments FROM weekly_mail_queue q LEFT JOIN weekly_mail_archive a ON a.cutoff=q.cutoff AND a.student=q.student WHERE q.cutoff=? AND q.student=?').get(cutoff,uid);
  return {cutoff,dates:run.dates,recipients,selectedUid:row?.uid??null,message:row?{...row,attachments:row.attachments?JSON.parse(row.attachments):[]}:null};
 }
 return {tick,status,setEnabled,history}
}
