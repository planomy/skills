import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createBadges} from '../backend/badges.mjs'
const db=new DatabaseSync(':memory:')
db.exec(`CREATE TABLE students(id INTEGER PRIMARY KEY AUTOINCREMENT);
 INSERT INTO students VALUES(1),(2);
 CREATE TABLE studio_works(id INTEGER PRIMARY KEY AUTOINCREMENT,student INTEGER NOT NULL,status TEXT NOT NULL,published_at INTEGER);
 CREATE TABLE challenge_rewards(student INTEGER,kind TEXT,earned INTEGER);
 INSERT INTO studio_works(student,status,published_at) VALUES(1,'published',100),(1,'pending',NULL),(2,'published',100);
 INSERT INTO challenge_rewards VALUES(1,'streak-4',100);
`)
const badges=createBadges(db), at=1000;
const p={uid:1,rounds:[{n:99},{n:1}],paragraphs:Array.from({length:10},()=>({total:6,done:6})).concat({total:6,done:5})}
const get=tracks=>Object.fromEntries(tracks.map(t=>[t.key,t]))
let tracks=get(badges.collect(p,{best:0},at))
assert.equal(tracks.flame.progress,4)
assert.deepEqual(tracks.flame.milestones.map(m=>m.earned),[true,true,false,false])
assert.equal(tracks.practice.progress,100)
assert.deepEqual(tracks.practice.milestones.map(m=>m.earned),[true,false,false])
assert.equal(tracks.paragraph.progress,10)
assert.deepEqual(tracks.paragraph.milestones.map(m=>m.earned),[true,false,false])
assert.equal(tracks.book.progress,1)
assert.deepEqual(tracks.book.milestones.map(m=>m.earned),[true,false,false])
// Republishing a work never earns additional publication credit.
db.exec("UPDATE studio_works SET status='draft',published_at=NULL WHERE id=1; UPDATE studio_works SET status='published',published_at=200 WHERE id=1; UPDATE studio_works SET status='published',published_at=300 WHERE id=2; INSERT INTO studio_works(student,status,published_at) VALUES(1,'published',400)")
tracks=get(badges.collect(p,{best:8},at))
assert.equal(tracks.book.progress,3);assert.equal(tracks.book.milestones[1].earned,true)
assert.equal(tracks.flame.milestones[2].earned,true)
db.exec("DELETE FROM studio_works WHERE id=1; UPDATE studio_works SET status='draft',published_at=NULL WHERE id=2; DELETE FROM challenge_rewards")
const again=createBadges(db)
tracks=get(again.collect({uid:1,rounds:[],paragraphs:[]},{best:0},at))
assert.equal(tracks.practice.milestones[0].earned,true)
assert.equal(tracks.paragraph.milestones[0].earned,true)
assert.equal(tracks.flame.milestones[2].earned,true)
assert.equal(tracks.book.progress,3)
assert.equal(tracks.book.milestones[1].earned,true)
// No duplicate milestone rows, no leaking one student's badges to another.
assert.equal(db.prepare('SELECT count(*) n FROM badge_milestones WHERE student=1').get().n,7)
const other=get(again.collect({uid:2,rounds:[],paragraphs:[]},{best:0},at))
assert.equal(other.book.progress,1);assert.equal(other.practice.progress,0)
assert.equal(other.flame.progress,0);assert.equal(other.paragraph.progress,0)
tracks=get(again.collect({uid:1,rounds:[{n:1000}],paragraphs:Array.from({length:50},()=>({done:4,total:4}))},{best:10},at))
assert.equal(tracks.practice.milestones.every(m=>m.earned),true)
assert.equal(tracks.paragraph.milestones.every(m=>m.earned),true)
assert.equal(tracks.flame.milestones.every(m=>m.earned),true)
db.close()
console.log('Permanent milestones: tier thresholds, backfill, private accounts, repeat publication deduplication and durable earned status passed')
