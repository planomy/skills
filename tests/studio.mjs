import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {PNG} from 'pngjs'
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
assert.equal(user(b,'latest').works.length,0)
fails(()=>user(b,'get',{id}),404)
fails(()=>user(b,'save',{id,revision:0}),404)
fails(()=>user(a,'approve',{id}),400)
const data={id,revision:work.revision,title:'The Lantern',body:'A little light drifted across the water as the wind whispered through the trees and a brave traveller followed it home.',genre:'Adventure',theme:'forest'}
work=user(a,'save',data).work;assert.equal(work.status,'draft')
assert.equal(work.hasCover,false)
const image=PNG.sync.write({width:2,height:2,data:Buffer.alloc(16,220)})
fails(()=>user(b,'cover',{id,revision:work.revision,image:image.toString('base64')}),404)
fails(()=>user(a,'cover',{id,revision:work.revision,image:'not-an-image'}),400)
work=user(a,'cover',{id,revision:work.revision,image:image.toString('base64')}).work
assert.equal(work.hasCover,true)
assert.equal(user(a,'list').works[0].hasCover,true)
assert.equal(PNG.sync.read(studio.coverImage(id,a,false)).width,2)
fails(()=>studio.coverImage(id,b,false),404)
fails(()=>studio.coverImage(id,null,true),404)
fails(()=>user(a,'cover',{id,revision:work.revision-1,image:null}),409)
assert.equal(user(a,'get',{id}).work.body,data.body)
assert.equal(teacher('queue').works.length,0)
fails(()=>user(a,'save',data),409)
fails(()=>user(a,'submit',{...data,revision:work.revision}),400)
work=user(a,'submit',{...data,revision:work.revision,acknowledged:true}).work;assert.equal(work.status,'pending')
assert.equal(user(b,'library').works.length,0)
assert.equal(user(b,'latest').works.length,0)
assert.equal(teacher('queue').works[0].studentName,'Sample Author')
assert.equal(teacher('queue').works[0].hasCover,true)
assert.equal(PNG.sync.read(studio.coverImage(id,null,true)).height,2)
fails(()=>studio.coverImage(id,b,false),404)
fails(()=>user(a,'cover',{id,revision:work.revision,image:null}),409)
fails(()=>teacher('approve',{id,revision:work.revision,reviewed:true}),400)
fails(()=>teacher('approve',{id,revision:work.revision}),400)
fails(()=>user(a,'save',{...data,revision:work.revision}),409)
teacher('approve',{id,revision:work.revision,reviewed:true,reviewedCover:true})
const pub=user(b,'library').works[0];assert.equal(pub.author,original)
assert.equal(pub.title,data.title)
assert.equal(pub.body,data.body)
assert.equal(pub.hasCover,true)
const latest=user(b,'latest').works[0];assert.equal(latest.title,pub.title);assert.equal(latest.hasCover,true);assert.equal(latest.author,original);assert(!Object.hasOwn(latest,'body'))
assert.equal(PNG.sync.read(studio.coverImage(id,b,false)).width,2)
assert.deepEqual(Object.keys(pub).sort(),['author','avatar','body','genre','hasCover','id','publishedAt','theme','title'])
// Author profiles: drafts and unapproved edits never reach readers.
const profileAnswers={genre:'Fantasy',favourite:'A favourite book',bio:'I enjoy writing about dragons.'}
assert.equal(user(b,'author-profile',{id}).answers,null)
const initial=user(a,'profile-get').profile
assert.equal(initial.status,'draft')
fails(()=>user(a,'profile-submit',{revision:0,answers:{bio:'word '.repeat(101)},acknowledged:true}),400)
fails(()=>user(a,'profile-submit',{revision:0,answers:profileAnswers}),400)
let profile=user(a,'profile-save',{revision:0,answers:profileAnswers}).profile
assert.equal(user(b,'author-profile',{id}).answers,null)
assert.equal(teacher('profile-queue').profiles.length,0)
profile=user(a,'profile-submit',{revision:profile.revision,answers:profileAnswers,acknowledged:true}).profile
assert.equal(teacher('profile-queue').profiles[0].studentName,'Sample Author')
assert.equal(user(b,'author-profile',{id}).answers,null)
fails(()=>teacher('profile-approve',{id:1,revision:profile.revision}),400)
fails(()=>user(b,'profile-approve',{id:1,revision:profile.revision,reviewed:true}),400)
teacher('profile-approve',{id:1,revision:profile.revision,reviewed:true})
const author=user(b,'author-profile',{id})
assert.deepEqual(Object.keys(author).sort(),['answers','author','avatar','works'])
assert.equal(author.author,original);assert.equal(author.answers.bio,profileAnswers.bio)
assert.equal(author.works[0].title,'The Lantern');assert(!Object.hasOwn(author.works[0],'body'))
assert(!JSON.stringify(author).includes('Sample Author'))
profile=user(a,'profile-get').profile
profile=user(a,'profile-submit',{revision:profile.revision,answers:{bio:'New private draft.'},acknowledged:true}).profile
assert.equal(user(b,'author-profile',{id}).answers.bio,profileAnswers.bio)
fails(()=>teacher('profile-approve',{id:1,revision:profile.revision-1,reviewed:true}),409)
teacher('profile-return',{id:1,revision:profile.revision,note:'Please revise.'})
profile=user(a,'profile-get').profile
assert.equal(profile.note,'Please revise.')
profile=user(a,'profile-submit',{revision:profile.revision,answers:{bio:'A new approved bio.'},acknowledged:true}).profile
teacher('profile-approve',{id:1,revision:profile.revision,reviewed:true})
assert.equal(user(b,'author-profile',{id}).answers.bio,'A new approved bio.')
profile=user(a,'profile-get').profile
teacher('profile-remove',{id:1,revision:profile.revision})
assert.equal(user(b,'author-profile',{id}).answers,null)
work=user(a,'get',{id}).work
assert.equal(work.status,'published')
db.exec('UPDATE students SET paused=1 WHERE id=1')
assert.equal(user(b,'library').works.length,0)
assert.equal(user(b,'latest').works.length,0)
fails(()=>user(b,'author-profile',{id}),404)
fails(()=>studio.coverImage(id,b,false),404)
db.exec('UPDATE students SET paused=0 WHERE id=1')
teacher('return',{id,revision:work.revision,note:'Revise your ending.'})
work=user(a,'get',{id}).work
assert.equal(work.status,'draft');assert.equal(work.note,'Revise your ending.')
fails(()=>studio.coverImage(id,b,false),404)
work=user(a,'cover',{id,revision:work.revision,image:null}).work
assert.equal(work.hasCover,false)
fails(()=>studio.coverImage(id,a,false),404)
assert.equal(user(b,'library').works.length,0)
assert.equal(user(b,'latest').works.length,0)
work=user(a,'submit',{...data,revision:work.revision,acknowledged:true}).work
work=user(a,'withdraw',{id,revision:work.revision}).work
assert.equal(work.status,'draft')
fails(()=>teacher('approve',{id,revision:work.revision-1,reviewed:true}),409)
user(a,'delete',{id,revision:work.revision})
assert.equal(user(a,'list').works.length,0)
assert.equal(user(a,'list').alias,original)
db.close()
console.log('Studio tests passed: private ownership, revision conflicts, moderation, publishing, withdrawal, alias privacy and paused students.')
