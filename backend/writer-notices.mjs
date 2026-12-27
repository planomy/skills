// Private, durable Writer of the Week alerts. One alert per student/challenge.
export function ensureWriterNotices(db){
 db.exec(`CREATE TABLE IF NOT EXISTS challenge_writer_notices(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  challenge INTEGER NOT NULL,
  title TEXT NOT NULL,
  created INTEGER NOT NULL,
  read_at INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  UNIQUE(student,challenge)
 );
 CREATE INDEX IF NOT EXISTS challenge_writer_notices_inbox ON challenge_writer_notices(student,active,created DESC);`)
}
// Called after public-copy approval in the same transaction, and once at startup
// to include already-published winners. Never expose private feedback or original writing.
export function syncWriterNotices(db,at,challenge=null){
 // Attachment-only tooling may initialise community before any roster exists.
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='students'").get())return
 const eligible=`SELECT w.student,w.challenge,COALESCE(json_extract(c.data,'$.title'),'') AS title
  FROM challenge_work w JOIN challenges c ON c.id=w.challenge JOIN students s ON s.id=w.student
  WHERE w.writer=1 AND w.submitted IS NOT NULL AND w.public_copy IS NOT NULL`
 const where=challenge===null?'':' AND w.challenge=?',args=challenge===null?[]:[challenge]
 db.prepare(`INSERT OR IGNORE INTO challenge_writer_notices(student,challenge,title,created)
  SELECT student,challenge,title,? FROM (${eligible}${where})`).run(at,...args)
 db.prepare(`UPDATE challenge_writer_notices AS n SET active=EXISTS(
  SELECT 1 FROM challenge_work w JOIN challenges c ON c.id=w.challenge
  WHERE w.student=n.student AND w.challenge=n.challenge AND w.writer=1 AND w.submitted IS NOT NULL AND w.public_copy IS NOT NULL)
  ${challenge===null?'':'WHERE n.challenge=?'}`).run(...args)
}
