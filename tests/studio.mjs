import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createStudio} from '../backend/studio.mjs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,verified INTEGER,paused INTEGER); INSERT INTO students VALUES(1,\'Sample Author\',1,0),(2,\'Another Writer\',1,0)')
let now=10
const studio=createStudio(db,{clock:()=>++now}),a={id:1},b={id:2}
const user=(u,action,params={})=>studio.studentAction({action,...params},u)
const teacher=(action,params={})=>studio.adminAction({action,...params})
const fails=(fn,status)=>assert.throws(fn,e=>e.status===status)
let work=user(a,'new').work
const id=work.id,original=user(a,'list').alias
assert.match(original,/^[A-Za-z]+-[0-9A-F]{6}$/)
assert.notEqual(user(b,'list').alias,original)
assert.equal(user(b,'library').works.length,0)
fails(()=>user(b,'get',{id}),404)
fails(()=>user(b,'save',{id,revision:0}),404)
fails(()=>user(a,'approve',{id}),400)
const data={id,revision:work.revision,title:'The Lantern',body:'A little light drifted across the water as the wind whispered through the trees and a brave traveller followed it home.',genre:'Adventure',theme:'forest'}
work=user(a,'save',data).work;assert.equal(work.status,'draft')
assert.equal(user(a,'get',{id}).work.body,data.body)
assert.equal(teacher('queue').works.length,0)
fails(()=>user(a,'save',data),409)
fails(()=>user(a,'submit',{...data,revision:work.revision}),400)
work=user(a,'submit',{...data,revision:work.revision,acknowledged:true}).work;assert.equal(work.status,'pending')
assert.equal(user(b,'library').works.length,0)
assert.equal(teacher('queue').works[0].studentName,'Sample Author')
fails(()=>teacher('approve',{id,revision:work.revision}),400)
fails(()=>user(a,'save',{...data,revision:work.revision}),409)
teacher('approve',{id,revision:work.revision,reviewed:true})
const pub=user(b,'library').works[0];assert.equal(pub.author,original)
assert.equal(pub.title,data.title)
assert.equal(pub.body,data.body)
assert.deepEqual(Object.keys(pub).sort(),['author','body','genre','id','publishedAt','theme','title'])
work=user(a,'get',{id}).work
assert.equal(work.status,'published')
db.exec('UPDATE students SET paused=1 WHERE id=1')
assert.equal(user(b,'library').works.length,0)
db.exec('UPDATE students SET paused=0 WHERE id=1')
teacher('return',{id,revision:work.revision,note:'Revise your ending.'})
work=user(a,'get',{id}).work
assert.equal(work.status,'draft');assert.equal(work.note,'Revise your ending.')
assert.equal(user(b,'library').works.length,0)
work=user(a,'submit',{...data,revision:work.revision,acknowledged:true}).work
work=user(a,'withdraw',{id,revision:work.revision}).work
assert.equal(work.status,'draft')
fails(()=>teacher('approve',{id,revision:work.revision-1,reviewed:true}),409)
user(a,'delete',{id,revision:work.revision})
assert.equal(user(a,'list').works.length,0)
assert.equal(user(a,'list').alias,original)
db.close()
console.log('Studio tests passed: private ownership, revision conflicts, moderation, publishing, withdrawal, alias privacy and paused students.')
