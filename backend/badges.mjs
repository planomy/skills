// One-time permanent milestone badges, separate from weekly certificate and points accounting.
const tracks=[
 {key:'flame',title:'Writing streak',unit:'weeks',milestones:[
  ['streak-2','Getting Started',2,'bronze'],['streak-4','Steady Writer',4,'silver'],['streak-8','Dedicated Writer',8,'gold'],['streak-10','Ten-week Champion',10,'special']]},
 {key:'practice',title:'Lifetime skill practice',unit:'skill answers',milestones:[
  ['answers-100','Curious Writer',100,'bronze'],['answers-500','Seasoned Writer',500,'silver'],['answers-1000','Skill Master',1000,'gold']]},
 {key:'paragraph',title:'Lifetime paragraphs',unit:'completed paragraphs',milestones:[
  ['paragraphs-10','Paragraph Builder',10,'bronze'],['paragraphs-25','Paragraph Pro',25,'silver'],['paragraphs-50','Paragraph Expert',50,'gold']]},
 {key:'book',title:'My Studio publications',unit:'published works',milestones:[
  ['published-1','Published Author',1,'bronze'],['published-3','Storyteller',3,'silver'],['published-5','Prolific Author',5,'gold']]}
]
export function createBadges(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS badge_milestones(student INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,key TEXT NOT NULL,earned_at INTEGER NOT NULL,PRIMARY KEY(student,key));
 CREATE TABLE IF NOT EXISTS badge_publications(work INTEGER PRIMARY KEY,student INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,first_published INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS badge_publications_student ON badge_publications(student,first_published);
 -- Keep publication credit for distinct works even after they are unpublished or deleted.
 INSERT OR IGNORE INTO badge_publications(work,student,first_published)
 SELECT id,student,published_at FROM studio_works WHERE status='published' AND published_at IS NOT NULL;
 CREATE TRIGGER IF NOT EXISTS badge_publication_on_insert AFTER INSERT ON studio_works
 WHEN NEW.status='published' AND NEW.published_at IS NOT NULL
 BEGIN INSERT OR IGNORE INTO badge_publications VALUES(NEW.id,NEW.student,NEW.published_at); END;
 CREATE TRIGGER IF NOT EXISTS badge_publication_on_approve AFTER UPDATE OF status,published_at ON studio_works
 WHEN NEW.status='published' AND NEW.published_at IS NOT NULL
 BEGIN INSERT OR IGNORE INTO badge_publications VALUES(NEW.id,NEW.student,NEW.published_at); END;
 `)
 const add=db.prepare('INSERT OR IGNORE INTO badge_milestones(student,key,earned_at) VALUES(?,?,?)')
 const issued=db.prepare('SELECT key,earned_at FROM badge_milestones WHERE student=?')
 const publications=db.prepare('SELECT count(*) n FROM badge_publications WHERE student=? AND first_published<=?')
 const streakRewards=db.prepare("SELECT kind FROM challenge_rewards WHERE student=? AND earned<=? AND kind IN ('streak-2','streak-4','streak-8','streak-10')")
 function collect(p,progress,at=Date.now()){
  const uid=p.uid;
  const recordedStreak=Math.max(0,...streakRewards.all(uid,at).map(r=>Number(r.kind.slice(7))))
  const values={
   flame:Math.max(progress?.best||0,recordedStreak),
   practice:(p.rounds||[]).reduce((n,r)=>n+(r.n??1),0),
   paragraph:(p.paragraphs||[]).filter(r=>r.total>0&&r.done>=r.total).length,
   book:publications.get(uid,at).n
  }
  for(const t of tracks)for(const [key,,target] of t.milestones)if(values[t.key]>=target)add.run(uid,key,at)
  const earned=new Map(issued.all(uid).map(r=>[r.key,r.earned_at]))
  return tracks.map(t=>{
   const milestones=t.milestones.map(([key,name,target,tier])=>({key,name,target,tier,earned:earned.has(key)}))
   return {key:t.key,title:t.title,unit:t.unit,progress:Math.max(values[t.key],0,...milestones.filter(m=>m.earned).map(m=>m.target)),milestones}
  })
 }
 return {collect}
}
