// Private follows, anonymous follower alerts, and moderated publication notifications.
import {nextSundayCutoff} from './weekly.mjs'
import {ensureWriterNotices} from './writer-notices.mjs'
const WEEK=7*86400000
const validId=x=>Number.isSafeInteger(x)&&x>0
const check=(ok,message,status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
const modes=['none','instant','digest']
export function createFollowing(db,{clock=Date.now,ready=()=>false,send=async()=>{},from='',appUrl=''}={}){
 ensureWriterNotices(db)
 db.exec(`
 CREATE TABLE IF NOT EXISTS studio_follows(follower INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,author INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,created INTEGER NOT NULL,PRIMARY KEY(follower,author),CHECK(follower!=author));
 CREATE INDEX IF NOT EXISTS studio_follows_author ON studio_follows(author);
 -- Keep one private alert per reader/author pair, even after unfollowing and re-following.
 CREATE TABLE IF NOT EXISTS studio_follower_notices(id INTEGER PRIMARY KEY AUTOINCREMENT,author INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,follower INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,created INTEGER NOT NULL,read_at INTEGER,UNIQUE(author,follower));
 CREATE INDEX IF NOT EXISTS studio_follower_notices_author ON studio_follower_notices(author,created DESC);
 INSERT OR IGNORE INTO studio_follower_notices(author,follower,created) SELECT author,follower,created FROM studio_follows;
 CREATE TRIGGER IF NOT EXISTS studio_notify_new_follower AFTER INSERT ON studio_follows
 BEGIN INSERT OR IGNORE INTO studio_follower_notices(author,follower,created) VALUES(NEW.author,NEW.follower,NEW.created); END;
 -- One anonymous feedback card per reader and book. Remember previous selections
 -- so removing/re-adding a reaction or retrying a request cannot spam its author.
 CREATE TABLE IF NOT EXISTS studio_feedback_notices(
  id INTEGER PRIMARY KEY AUTOINCREMENT, author INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  reader INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, work INTEGER NOT NULL,
  seen_reactions INTEGER NOT NULL DEFAULT 0, seen_messages INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL, read_at INTEGER, UNIQUE(reader,work), CHECK(author!=reader),
  FOREIGN KEY(reader,work) REFERENCES studio_reader_activity(reader,work) ON DELETE CASCADE
 );
 CREATE INDEX IF NOT EXISTS studio_feedback_notices_inbox ON studio_feedback_notices(author,created DESC);
 -- Existing feedback remains visible in author activity but is not a flood of new alerts.
 INSERT OR IGNORE INTO studio_feedback_notices(author,reader,work,seen_reactions,seen_messages,created,read_at)
 SELECT w.student,a.reader,a.work,a.reactions,CASE WHEN a.message IS NULL THEN 0 ELSE 1<<a.message END,a.updated_at,a.updated_at
 FROM studio_reader_activity a JOIN studio_works w ON w.id=a.work
 WHERE a.reader!=w.student AND (a.reactions!=0 OR a.message IS NOT NULL);
 CREATE TRIGGER IF NOT EXISTS studio_notify_feedback AFTER UPDATE OF reactions,message ON studio_reader_activity
 WHEN (NEW.reactions!=0 OR NEW.message IS NOT NULL) AND (NEW.reactions IS NOT OLD.reactions OR NEW.message IS NOT OLD.message)
 BEGIN
 INSERT INTO studio_feedback_notices(author,reader,work,seen_reactions,seen_messages,created)
 SELECT w.student,NEW.reader,NEW.work,NEW.reactions,CASE WHEN NEW.message IS NULL THEN 0 ELSE 1<<NEW.message END,NEW.updated_at
 FROM studio_works w JOIN students s ON s.id=NEW.reader
 WHERE w.id=NEW.work AND w.status='published' AND w.student!=NEW.reader AND s.verified=1 AND s.paused=0
 ON CONFLICT(reader,work) DO UPDATE SET
  read_at=CASE WHEN (excluded.seen_reactions & ~seen_reactions)!=0 OR (excluded.seen_messages & ~seen_messages)!=0 THEN NULL ELSE read_at END,
  created=CASE WHEN (excluded.seen_reactions & ~seen_reactions)!=0 OR (excluded.seen_messages & ~seen_messages)!=0 THEN excluded.created ELSE created END,
  seen_reactions=seen_reactions|excluded.seen_reactions,seen_messages=seen_messages|excluded.seen_messages;
 END;
 -- Explicit bookmarks only, not the automatic reading list. Keep one
 -- anonymous notice per reader/book even when a bookmark is removed and re-added.
 CREATE TABLE IF NOT EXISTS studio_bookshelf_notices(
  id INTEGER PRIMARY KEY AUTOINCREMENT, author INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  reader INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, work INTEGER NOT NULL,
  created INTEGER NOT NULL, read_at INTEGER, UNIQUE(reader,work), CHECK(author!=reader),
  FOREIGN KEY(reader,work) REFERENCES studio_reader_activity(reader,work) ON DELETE CASCADE
 );
 CREATE INDEX IF NOT EXISTS studio_bookshelf_notices_inbox ON studio_bookshelf_notices(author,created DESC);
 INSERT OR IGNORE INTO studio_bookshelf_notices(author,reader,work,created,read_at)
 SELECT w.student,a.reader,a.work,a.updated_at,a.updated_at
 FROM studio_reader_activity a JOIN studio_works w ON w.id=a.work
 WHERE a.saved=1 AND a.reader!=w.student;
 CREATE TRIGGER IF NOT EXISTS studio_notify_bookshelf_insert AFTER INSERT ON studio_reader_activity WHEN NEW.saved=1
 BEGIN
 INSERT INTO studio_bookshelf_notices(author,reader,work,created)
 SELECT w.student,NEW.reader,NEW.work,NEW.updated_at
 FROM studio_works w JOIN students s ON s.id=NEW.reader
 WHERE w.id=NEW.work AND w.status='published' AND w.student!=NEW.reader AND s.verified=1 AND s.paused=0
 ON CONFLICT(reader,work) DO NOTHING;
 END;
 CREATE TRIGGER IF NOT EXISTS studio_notify_bookshelf_update AFTER UPDATE OF saved ON studio_reader_activity WHEN NEW.saved=1 AND OLD.saved!=1
 BEGIN
 INSERT INTO studio_bookshelf_notices(author,reader,work,created)
 SELECT w.student,NEW.reader,NEW.work,NEW.updated_at
 FROM studio_works w JOIN students s ON s.id=NEW.reader
 WHERE w.id=NEW.work AND w.status='published' AND w.student!=NEW.reader AND s.verified=1 AND s.paused=0
 ON CONFLICT(reader,work) DO NOTHING;
 END;
 CREATE TABLE IF NOT EXISTS studio_notice_preferences(student INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,mode TEXT NOT NULL CHECK(mode IN ('none','instant','digest')));
 CREATE TABLE IF NOT EXISTS studio_notices(id INTEGER PRIMARY KEY AUTOINCREMENT,follower INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,author INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,work INTEGER NOT NULL,chapter INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL,read_at INTEGER,mail_mode TEXT NOT NULL DEFAULT 'none',mail_batch INTEGER,UNIQUE(follower,work,chapter));
 CREATE INDEX IF NOT EXISTS studio_notices_inbox ON studio_notices(follower,created DESC);
 CREATE TABLE IF NOT EXISTS studio_notice_batches(id INTEGER PRIMARY KEY AUTOINCREMENT,follower INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,mode TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,next_try INTEGER NOT NULL,created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS studio_notice_batches_pending ON studio_notice_batches(status,next_try);
 CREATE TRIGGER IF NOT EXISTS studio_notify_work AFTER UPDATE OF status ON studio_works WHEN OLD.status!='published' AND NEW.status='published' AND NEW.published_at IS NOT NULL
 BEGIN
 INSERT OR IGNORE INTO studio_notices(follower,author,work,chapter,created,mail_mode)
 SELECT f.follower,NEW.student,NEW.id,0,NEW.published_at,COALESCE(p.mode,'none') FROM studio_follows f JOIN students s ON s.id=f.follower LEFT JOIN studio_notice_preferences p ON p.student=f.follower
 WHERE f.author=NEW.student AND s.verified=1 AND s.paused=0;
 END;
 CREATE TRIGGER IF NOT EXISTS studio_notify_chapter AFTER UPDATE OF status ON studio_chapters WHEN OLD.status!='published' AND NEW.status='published' AND NEW.published_at IS NOT NULL
 BEGIN
 INSERT OR IGNORE INTO studio_notices(follower,author,work,chapter,created,mail_mode)
 SELECT f.follower,w.student,w.id,NEW.id,NEW.published_at,COALESCE(p.mode,'none') FROM studio_works w JOIN studio_follows f ON f.author=w.student JOIN students s ON s.id=f.follower LEFT JOIN studio_notice_preferences p ON p.student=f.follower
 WHERE w.id=NEW.work AND w.status='published' AND s.verified=1 AND s.paused=0;
 END;
 `)
 const sql=q=>db.prepare(q)
 // The same current-publication check is used for inbox counts, details and email delivery.
 const visible=`FROM studio_notices n JOIN studio_follows f ON f.follower=n.follower AND f.author=n.author
 JOIN students author ON author.id=n.author AND author.verified=1 AND author.paused=0
 JOIN studio_works w ON w.id=n.work AND w.student=n.author AND w.status='published'
 JOIN studio_aliases a ON a.student=n.author
 LEFT JOIN studio_chapters c ON c.id=n.chapter AND c.work=w.id
 WHERE (n.chapter=0 OR c.status='published')`
 const modeFor=uid=>sql('SELECT mode FROM studio_notice_preferences WHERE student=?').get(uid)?.mode||'none'
 // The reader's identity is used only to suppress duplicate alerts, never returned to the author.
 const visibleFollowers='FROM studio_follower_notices n JOIN studio_follows f ON f.author=n.author AND f.follower=n.follower JOIN students reader ON reader.id=n.follower AND reader.verified=1 AND reader.paused=0'
 const visibleFeedback=`FROM studio_feedback_notices n
 JOIN studio_reader_activity a ON a.reader=n.reader AND a.work=n.work
 JOIN studio_works w ON w.id=n.work AND w.student=n.author AND w.status='published'
 JOIN students reader ON reader.id=n.reader AND reader.verified=1 AND reader.paused=0
 WHERE (a.reactions!=0 OR a.message IS NOT NULL)`
 const visibleBookshelf=`FROM studio_bookshelf_notices n
 JOIN studio_reader_activity a ON a.reader=n.reader AND a.work=n.work AND a.saved=1
 JOIN studio_works w ON w.id=n.work AND w.student=n.author AND w.status='published'
 JOIN students reader ON reader.id=n.reader AND reader.verified=1 AND reader.paused=0
 WHERE 1=1`
 function authorUnread(uid){return sql('SELECT count(*) n '+visibleFollowers+' WHERE n.author=? AND n.read_at IS NULL').get(uid).n+sql('SELECT count(*) n '+visibleFeedback+' AND n.author=? AND n.read_at IS NULL').get(uid).n+sql('SELECT count(*) n '+visibleBookshelf+' AND n.author=? AND n.read_at IS NULL').get(uid).n}
 function unread(uid,activity=authorUnread(uid)){return activity+sql('SELECT count(*) n '+visible+' AND n.follower=? AND n.read_at IS NULL').get(uid).n+sql('SELECT count(*) n FROM studio_review_notices WHERE student=? AND read_at IS NULL').get(uid).n+sql('SELECT count(*) n FROM challenge_writer_notices WHERE student=? AND active=1 AND read_at IS NULL').get(uid).n}
 function unreadCounts(uid){const authorActivityUnread=authorUnread(uid);return {publicationUnread:unread(uid,authorActivityUnread),authorActivityUnread}}
 function following(uid){return sql('SELECT a.alias FROM studio_follows f JOIN studio_aliases a ON a.student=f.author JOIN students author ON author.id=f.author AND author.verified=1 AND author.paused=0 WHERE f.follower=? ORDER BY a.alias').all(uid).map(r=>r.alias)}
 function profile(uid,id){
  const w=sql("SELECT w.student,a.alias FROM studio_works w JOIN students s ON s.id=w.student JOIN studio_aliases a ON a.student=w.student WHERE w.id=? AND w.status='published' AND s.verified=1 AND s.paused=0").get(id)
  check(w,'Author not found.',404)
  return {canFollow:w.student!==uid,following:!!sql('SELECT 1 FROM studio_follows WHERE follower=? AND author=?').get(uid,w.student)}
 }
 function list(uid){
  const items=sql('SELECT n.id,n.work,n.created,n.read_at,a.alias,w.title,CASE WHEN n.chapter=0 THEN NULL ELSE c.position END chapter,CASE WHEN n.chapter=0 THEN NULL ELSE c.title END chapter_title '+visible+' AND n.follower=? ORDER BY n.created DESC,n.id DESC LIMIT 100').all(uid)
  const readerNotices=sql('SELECT n.id,n.created,n.read_at '+visibleFollowers+' WHERE n.author=? ORDER BY n.created DESC,n.id DESC LIMIT 100').all(uid)
  const decisions=sql('SELECT id,topic,outcome,work,chapter,title,created,read_at FROM studio_review_notices WHERE student=? ORDER BY created DESC,id DESC LIMIT 100').all(uid)
  const feedback=sql('SELECT n.id,n.work,n.created,n.read_at,w.title,a.reactions,a.message '+visibleFeedback+' AND n.author=? ORDER BY n.created DESC,n.id DESC LIMIT 100').all(uid)
  const bookshelf=sql('SELECT n.id,n.work,n.created,n.read_at,w.title '+visibleBookshelf+' AND n.author=? ORDER BY n.created DESC,n.id DESC LIMIT 100').all(uid)
  const all=items.map(r=>({kind:'publication',id:r.id,workId:r.work,created:r.created,read:r.read_at!==null,author:r.alias,title:r.title,chapter:r.chapter,chapterTitle:r.chapter_title})).concat(readerNotices.map(r=>({kind:'follower',id:r.id,created:r.created,read:r.read_at!==null}))).concat(decisions.map(r=>({kind:'review',id:r.id,topic:r.topic,outcome:r.outcome,workId:r.work,chapterId:r.chapter,title:r.title,created:r.created,read:r.read_at!==null})))
  all.push(...feedback.map(r=>({kind:'feedback',id:r.id,workId:r.work,title:r.title,created:r.created,read:r.read_at!==null,reactions:Array.from({length:6},(_,i)=>i).filter(i=>(r.reactions&(1<<i))!==0),message:r.message})))
  all.push(...bookshelf.map(r=>({kind:'bookshelf',id:r.id,workId:r.work,title:r.title,created:r.created,read:r.read_at!==null})))
  const awards=sql('SELECT id,challenge,title,created,read_at FROM challenge_writer_notices WHERE student=? AND active=1 ORDER BY created DESC,id DESC LIMIT 100').all(uid)
  all.push(...awards.map(r=>({kind:'writer-award',id:r.id,challengeId:r.challenge,title:r.title,created:r.created,read:r.read_at!==null})))
  const counts=unreadCounts(uid);
  return {items:all.sort((a,b)=>b.created-a.created||b.id-a.id).slice(0,100),unread:counts.publicationUnread,authorActivityUnread:counts.authorActivityUnread,following:following(uid),emailMode:modeFor(uid),emailAvailable:!!ready()}
 }
 function remove(uid,author){
  db.exec('BEGIN')
  try{sql('DELETE FROM studio_notices WHERE follower=? AND author=?').run(uid,author);sql('DELETE FROM studio_follows WHERE follower=? AND author=?').run(uid,author);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
 function action(uid,b){
  switch(b.action){
   case 'view':return list(uid)
   case 'set':{
    check(validId(b.id)&&typeof b.enabled==='boolean','Invalid follow request.')
    const state=profile(uid,b.id);check(state.canFollow,'You cannot follow yourself.')
    const author=sql('SELECT student FROM studio_works WHERE id=?').get(b.id).student
    if(b.enabled)sql('INSERT OR IGNORE INTO studio_follows VALUES(?,?,?)').run(uid,author,clock())
    else remove(uid,author)
    return {...list(uid),isFollowing:b.enabled}
   }
   case 'unfollow':{
    check(typeof b.alias==='string'&&b.alias.length<=100,'Author not found.',404)
    const a=sql('SELECT student FROM studio_aliases WHERE alias=?').get(b.alias);check(a,'Author not found.',404)
    remove(uid,a.student);return list(uid)
   }
   case 'read':{
    check(validId(b.id),'Notification not found.',404)
    if(b.kind==='follower'){
     const n=sql('SELECT n.id '+visibleFollowers+' WHERE n.author=? AND n.id=?').get(uid,b.id);check(n,'Notification not found.',404)
     sql('UPDATE studio_follower_notices SET read_at=COALESCE(read_at,?) WHERE author=? AND id=?').run(clock(),uid,b.id);return list(uid)
    }
    if(b.kind==='bookshelf'){
     const n=sql('SELECT n.id '+visibleBookshelf+' AND n.author=? AND n.id=?').get(uid,b.id);check(n,'Notification not found.',404)
     sql('UPDATE studio_bookshelf_notices SET read_at=COALESCE(read_at,?) WHERE author=? AND id=?').run(clock(),uid,b.id);return list(uid)
    }
    if(b.kind==='feedback'){
     const n=sql('SELECT n.id '+visibleFeedback+' AND n.author=? AND n.id=?').get(uid,b.id);check(n,'Notification not found.',404)
     sql('UPDATE studio_feedback_notices SET read_at=COALESCE(read_at,?) WHERE author=? AND id=?').run(clock(),uid,b.id);return list(uid)
    }
    if(b.kind==='writer-award'){
     const n=sql('SELECT id FROM challenge_writer_notices WHERE student=? AND id=? AND active=1').get(uid,b.id);check(n,'Notification not found.',404)
     sql('UPDATE challenge_writer_notices SET read_at=COALESCE(read_at,?) WHERE student=? AND id=?').run(clock(),uid,b.id);return list(uid)
    }
    if(b.kind==='review'){
     const n=sql('SELECT id FROM studio_review_notices WHERE student=? AND id=?').get(uid,b.id);check(n,'Notification not found.',404)
     sql('UPDATE studio_review_notices SET read_at=COALESCE(read_at,?) WHERE student=? AND id=?').run(clock(),uid,b.id);return list(uid)
    }
    check(b.kind===undefined||b.kind==='publication','Notification not found.',404)
    const n=sql('SELECT n.id '+visible+' AND n.follower=? AND n.id=?').get(uid,b.id);check(n,'Notification not found.',404)
    sql('UPDATE studio_notices SET read_at=COALESCE(read_at,?) WHERE follower=? AND id=?').run(clock(),uid,b.id);return list(uid)
   }
   case 'read-all':sql('UPDATE studio_bookshelf_notices SET read_at=COALESCE(read_at,?) WHERE author=?').run(clock(),uid);sql('UPDATE studio_feedback_notices SET read_at=COALESCE(read_at,?) WHERE author=?').run(clock(),uid);sql('UPDATE studio_notices SET read_at=COALESCE(read_at,?) WHERE follower=?').run(clock(),uid);sql('UPDATE studio_follower_notices SET read_at=COALESCE(read_at,?) WHERE author=?').run(clock(),uid);sql('UPDATE studio_review_notices SET read_at=COALESCE(read_at,?) WHERE student=?').run(clock(),uid);sql('UPDATE challenge_writer_notices SET read_at=COALESCE(read_at,?) WHERE student=? AND active=1').run(clock(),uid);return list(uid)
   case 'email':{
    check(modes.includes(b.mode),'Invalid alert preference.')
    check(b.mode==='none'||ready(),'Email alerts are currently unavailable.',503)
    if(modeFor(uid)!==b.mode){
     db.exec('BEGIN');try{sql("UPDATE studio_notices SET mail_mode='none' WHERE follower=?").run(uid);sql('INSERT INTO studio_notice_preferences VALUES(?,?) ON CONFLICT(student) DO UPDATE SET mode=excluded.mode').run(uid,b.mode);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
    }
    return list(uid)
   }
   default:check(false,'Unknown notification action.')
  }
 }
 let busy=false
 const eligible=` AND n.mail_mode IN ('instant','digest') AND EXISTS(SELECT 1 FROM studio_notice_preferences p WHERE p.student=n.follower AND p.mode=n.mail_mode) AND EXISTS(SELECT 1 FROM students recipient WHERE recipient.id=n.follower AND recipient.verified=1 AND recipient.paused=0 AND recipient.email IS NOT NULL AND recipient.email!='')`
 async function tick(){
  if(busy||!ready())return
  busy=true
  try{
   const now=clock(),cutoff=nextSundayCutoff(now)-WEEK
   // Persist batches BEFORE network I/O; retries reuse the same provider idempotency key.
   const instant=sql('SELECT n.id,n.follower,n.mail_mode '+visible+eligible+" AND n.mail_batch IS NULL AND n.mail_mode='instant' ORDER BY n.id LIMIT 120").all()
   const digestReaders=sql('SELECT DISTINCT n.follower '+visible+eligible+" AND n.mail_batch IS NULL AND n.mail_mode='digest' AND n.created<? ORDER BY n.follower LIMIT 30").all(cutoff)
   const grouped=instant.map(n=>[n])
   // Queue all eligible publications for each reader in one weekly digest, even during a busy publishing week.
   for(const r of digestReaders){const rows=sql('SELECT n.id,n.follower,n.mail_mode '+visible+eligible+" AND n.follower=? AND n.mail_batch IS NULL AND n.mail_mode='digest' AND n.created<? ORDER BY n.id").all(r.follower,cutoff);if(rows.length)grouped.push(rows)}
   for(const rows of grouped){
    db.exec('BEGIN')
    try{const id=Number(sql('INSERT INTO studio_notice_batches(follower,mode,next_try,created) VALUES(?,?,?,?)').run(rows[0].follower,rows[0].mail_mode,now,now).lastInsertRowid)
     for(const n of rows)sql('UPDATE studio_notices SET mail_batch=? WHERE id=? AND mail_batch IS NULL').run(id,n.id)
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
   }
   const batches=sql("SELECT * FROM studio_notice_batches WHERE status='pending' AND next_try<=? ORDER BY id LIMIT 30").all(now)
   for(const batch of batches){
    const valid=sql('SELECT n.id '+visible+eligible+' AND n.mail_batch=? LIMIT 1').get(batch.id)
    const recipient=sql('SELECT email FROM students WHERE id=? AND verified=1 AND paused=0').get(batch.follower)?.email
    if(!valid||!recipient||modeFor(batch.follower)!==batch.mode){sql("UPDATE studio_notice_batches SET status='cancelled' WHERE id=?").run(batch.id);continue}
    if(batch.attempts>=4||now-batch.created>24*3600000){sql("UPDATE studio_notice_batches SET status='failed' WHERE id=?").run(batch.id);continue}
    sql('UPDATE studio_notice_batches SET attempts=attempts+1,next_try=? WHERE id=?').run(now+Math.min(3600000,60000*2**batch.attempts),batch.id)
    const subject=batch.mode==='digest'?'bobblab — New writing this week':'bobblab — New writing from an author you follow'
    // Keep private activity, student information and titles out of email; details are behind login.
    const body='There is new teacher-approved writing from authors you follow on bobblab.\n\nSign in to read it: '+appUrl+'\n\nYou can change or turn off email alerts in Notifications.'
    try{const result=await send({from,to:[recipient],subject,text:body},'scribblab-follow-'+batch.id)
     if(result?.ok)sql("UPDATE studio_notice_batches SET status='sent' WHERE id=?").run(batch.id)
     else if(result&&result.status>=400&&result.status<500&&![408,409,429].includes(result.status))sql("UPDATE studio_notice_batches SET status='failed' WHERE id=?").run(batch.id)
    }catch{} // retry with the persisted key and backoff
   }
  }finally{busy=false}
 }
 return {action,list,following,profile,unread,unreadCounts,tick}
}
