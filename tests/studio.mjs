import readFrontendSource from '../backend/frontend-sources.cjs';
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import './following.mjs'
import {DatabaseSync} from 'node:sqlite'
import {PNG} from 'pngjs'
import {createStudio} from '../backend/studio.mjs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,verified INTEGER,paused INTEGER); INSERT INTO students VALUES(1,\'Sample Author\',1,0),(2,\'Another Writer\',1,0)')
let now=10
const studio=createStudio(db,{clock:()=>++now}),a={id:1},b={id:2}
const user=(u,action,params={})=>studio.studentAction({action,...(['save','chapter-save','cover'].includes(action)?{acknowledged:true}:{}),...params},u)
const teacher=(action,params={})=>studio.adminAction({action,...params})
const fails=(fn,status)=>assert.throws(fn,e=>e.status===status)
let work=user(a,'new').work
const id=work.id,original=user(a,'list').alias
assert.match(original,/^[A-Za-z]+ [A-Za-z]+(?: [0-9]+)?$/)
assert.notEqual(user(b,'list').alias,original)
assert.equal(user(b,'library').works.length,0)
assert.equal(user(b,'latest').works.length,0)
fails(()=>user(b,'get',{id}),404)
fails(()=>user(b,'save',{id,revision:0}),404)
fails(()=>user(a,'approve',{id}),400)
const data={id,revision:work.revision,title:'The Lantern',body:'A little light drifted across the water as the wind whispered through the trees and a brave traveller followed it home.',genre:'Adventure',theme:'forest'}
fails(()=>studio.studentAction({action:'save',...data},a),400)
work=user(a,'save',data).work;assert.equal(work.status,'draft')
assert.equal(work.hasCover,false)
const image=PNG.sync.write({width:2,height:2,data:Buffer.alloc(16,220)})
fails(()=>studio.studentAction({action:'cover',id,revision:work.revision,image:image.toString('base64')},a),400)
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
fails(()=>teacher('feature',{id,enabled:true}),409)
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
assert.deepEqual(Object.keys(pub).sort(),['author','avatar','body','chapterCount','genre','hasCover','id','publishedAt','theme','title'])
const beforeFeature=user(a,'get',{id}).work.revision
fails(()=>user(a,'feature',{id,enabled:true}),400)
fails(()=>teacher('feature',{id,enabled:'yes'}),400)
assert.equal(teacher('feature',{id,enabled:true}).featured,true)
assert.equal(teacher('queue').works.find(w=>w.id===id).featured,true)
assert.equal(user(b,'library').works.find(w=>w.id===id).featured,true)
assert.equal(user(a,'get',{id}).work.revision,beforeFeature)
assert.equal(teacher('feature',{id,enabled:false}).featured,false)
assert.equal(user(b,'library').works.find(w=>w.id===id).featured,undefined)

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
// Chapter 1 is the existing story; only approved titles and chapters are public.
let book=user(a,'new').work
const bookId=book.id,body=data.body
const rootData={id:bookId,title:'The Series',body,genre:'Adventure',theme:'forest'}
book=user(a,'submit',{...rootData,revision:book.revision,acknowledged:true}).work
teacher('approve',{id:bookId,revision:book.revision,reviewed:true,reviewedCover:true})
book=user(a,'get',{id:bookId}).work
assert.equal(user(b,'read-chapters',{id:bookId}).chapters.length,1)
const first=user(a,'chapter-add',{id:bookId,revision:book.revision,firstTitle:'Private beginning',chapterTitle:'A second chapter'})
book=first.work;const second=first.chapterId
assert.equal(book.body,body)
assert.equal(book.chapterTitle,'Private beginning')
assert.equal(user(b,'read-chapters',{id:bookId}).chapters[0].title,'')
assert.equal(user(b,'library').works.find(w=>w.id===bookId).chapterCount,1)
fails(()=>user(b,'chapter-save',{id:bookId,chapterId:second,revision:book.revision,chapterTitle:'Bad',body}),404)
fails(()=>user(a,'chapter-save',{id:bookId,chapterId:second,revision:book.revision-1,chapterTitle:'Bad',body}),409)
fails(()=>studio.studentAction({action:'chapter-save',id:bookId,chapterId:second,revision:book.revision,chapterTitle:'The discovery',body},a),400)
book=user(a,'chapter-save',{id:bookId,chapterId:second,revision:book.revision,chapterTitle:'The discovery',body}).work
const thirdResult=user(a,'chapter-add',{id:bookId,revision:book.revision});book=thirdResult.work;const third=thirdResult.chapterId
fails(()=>user(a,'chapter-submit',{id:bookId,chapterId:third,revision:book.revision,chapterTitle:'Too soon',body,acknowledged:true}),409)
book=user(a,'chapter-reorder',{id:bookId,revision:book.revision,order:[third,second]}).work
assert.deepEqual(book.chapters.map(c=>c.id),[third,second])
book=user(a,'chapter-reorder',{id:bookId,revision:book.revision,order:[second,third]}).work
book=user(a,'chapter-submit',{id:bookId,chapterId:second,revision:book.revision,chapterTitle:'The discovery',body,acknowledged:true}).work
assert.equal(user(b,'read-chapters',{id:bookId}).chapters.length,1)
const review=teacher('queue').works.find(w=>w.chapterId===second)
assert.equal(review.firstTitle,'Private beginning')
assert.equal(review.chapterTitle,'The discovery')
fails(()=>teacher('approve',{id:bookId,chapterId:second,revision:review.revision,reviewed:false}),400)
teacher('approve',{id:bookId,chapterId:second,revision:review.revision,reviewed:true})
let reader=user(b,'read-chapters',{id:bookId})
assert.deepEqual(reader.chapters.map(c=>c.title),['Private beginning','The discovery'])
assert.deepEqual(Object.keys(reader.chapters[1]).sort(),['body','position','title'])
assert.equal(user(b,'library').works.find(w=>w.id===bookId).chapterCount,2)
book=user(a,'get',{id:bookId}).work
book=user(a,'chapter-submit',{id:bookId,chapterId:third,revision:book.revision,chapterTitle:'Third',body,acknowledged:true}).work
const review3=teacher('queue').works.find(w=>w.chapterId===third)
teacher('approve',{id:bookId,chapterId:third,revision:review3.revision,reviewed:true})
assert.equal(user(b,'read-chapters',{id:bookId}).chapters.length,3)
book=user(a,'get',{id:bookId}).work
book=user(a,'chapter-withdraw',{id:bookId,chapterId:second,revision:book.revision}).work
assert.equal(user(b,'read-chapters',{id:bookId}).chapters.length,1)
assert(book.chapters.every(c=>c.status==='draft'))
book=user(a,'chapter-delete',{id:bookId,chapterId:second,revision:book.revision}).work
assert.equal(book.chapters[0].position,2)
book=user(a,'withdraw',{id:bookId,revision:book.revision}).work
fails(()=>user(b,'read-chapters',{id:bookId}),404)
user(a,'delete',{id:bookId,revision:book.revision})
assert.equal(db.prepare('SELECT count(*) n FROM studio_chapters WHERE work=?').get(bookId).n,0)

// Recovery: retry identical save without overwriting a newer revision; private version history and trash.
let recovery=user(a,'new').work;
const recoveryId=recovery.id,save={id:recoveryId,revision:recovery.revision,title:'Recovery novel',body:'First version',genre:'Fantasy',theme:'forest',chapterTitle:'Opening',saveId:'recovery-test-1'};
recovery=user(a,'save',save).work;
assert.equal(user(a,'save',save).work.revision,recovery.revision);
fails(()=>user(a,'save',{...save,body:'Different text'}),409);
recovery=user(a,'save',{...save,revision:recovery.revision,body:'Second version',saveId:'recovery-test-2'}).work;
fails(()=>user(a,'save',save),409);
let versions=user(a,'history',{id:recoveryId}).versions;
assert.equal(versions.length,3);
assert.equal(user(a,'version-preview',{id:recoveryId,versionId:versions[1].id}).content.body,'First version');
fails(()=>user(b,'history',{id:recoveryId}),404);
fails(()=>user(b,'version-preview',{id:recoveryId,versionId:versions[1].id}),404);
fails(()=>user(a,'version-restore',{id:recoveryId,revision:recovery.revision-1,versionId:versions[1].id}),409);
recovery=user(a,'version-restore',{id:recoveryId,revision:recovery.revision,versionId:versions[1].id}).work;
assert.equal(recovery.body,'First version');
assert.equal(user(a,'version-preview',{id:recoveryId,versionId:versions[0].id}).content.body,'Second version');
recovery=user(a,'cover',{id:recoveryId,revision:recovery.revision,image:image.toString('base64')}).work;
let created=user(a,'chapter-add',{id:recoveryId,revision:recovery.revision,chapterTitle:'Second'});
let chapterId=created.chapterId;
const chapterSave={id:recoveryId,chapterId,revision:created.work.revision,chapterTitle:'Second',body:'Important words',saveId:'chapter-save-1'};
recovery=user(a,'chapter-save',chapterSave).work;
assert.equal(user(a,'chapter-save',chapterSave).work.revision,recovery.revision);
assert.equal(user(a,'history',{id:recoveryId,chapterId}).versions.length,2);
recovery=user(a,'chapter-delete',{id:recoveryId,chapterId,revision:recovery.revision}).work;
let deleted=user(a,'trash-list').items.find(x=>x.chapter===chapterId);
assert(deleted);
fails(()=>user(b,'trash-restore',{trashId:deleted.id}),404);
recovery=user(a,'trash-restore',{trashId:deleted.id}).work;
assert.equal(recovery.chapters[0].body,'Important words');
assert.equal(recovery.chapters[0].id,chapterId);
user(a,'delete',{id:recoveryId,revision:recovery.revision});
fails(()=>user(a,'get',{id:recoveryId}),404);
assert.equal(user(b,'trash-list').items.length,0);
deleted=user(a,'trash-list').items.find(x=>x.work===recoveryId&&!x.chapter);
recovery=user(a,'trash-restore',{trashId:deleted.id}).work;
assert.equal(recovery.id,recoveryId);assert.equal(recovery.body,'First version');assert.equal(recovery.chapters[0].body,'Important words');assert(recovery.hasCover);
assert.equal(PNG.sync.read(studio.coverImage(recoveryId,a,false)).width,2);
assert.equal(recovery.status,'draft');
assert(user(a,'history',{id:recoveryId}).versions.length>=3);
user(a,'delete',{id:recoveryId,revision:recovery.revision});deleted=user(a,'trash-list').items.find(x=>x.work===recoveryId);
now+=31*86400000;
studio.purgeTrash(); // scheduled cleanup works without an author visiting the recycle bin
assert.equal(db.prepare('SELECT count(*) n FROM studio_save_receipts WHERE work=?').get(recoveryId).n,0);
assert.equal(user(a,'trash-list').items.length,0);
fails(()=>user(a,'trash-restore',{trashId:deleted.id}),404);
assert.equal(db.prepare('SELECT count(*) n FROM studio_versions WHERE work=?').get(recoveryId).n,0);
console.log('Studio recovery passed: idempotent retry, private history, restore, chapter and complete book recycle, cover retention and expiry.');

// Use the real browser editor state machine with a simulated network and device storage.
const source=readFrontendSource(new URL('../backend/community.js',import.meta.url),'utf8')
const client=source.slice(source.indexOf('const studioState='),source.indexOf('const authorQuestions='))
const storage=new Map();let online=true,lostResponse=false,denyStorage=false
const localStorage={get length(){return storage.size},key:i=>[...storage.keys()][i],getItem:k=>storage.get(k)??null,setItem(k,v){if(denyStorage)throw Error('Quota exceeded');storage.set(k,v)},removeItem:k=>storage.delete(k)}
let simulated=user(a,'new').work
function makeClient(uid=1){
 const ctx=vm.createContext({live:{uid},localStorage,document:{getElementById:()=>null,querySelectorAll:()=>[]},mode:'home',confirm:()=>true,setTimeout:()=>1,clearTimeout:()=>{},studioGenres:['Adventure','Fantasy'],studioThemes:[['midnight'],['forest']],cwE:String,request:async(_,data)=>{if(!online)throw Error('Offline');const result=user({id:uid},data.action,data);if(lostResponse){lostResponse=false;throw Error('Lost response')}return result}})
 vm.runInContext(client,ctx);return ctx
}
const ctx=makeClient();ctx.initial=simulated
const run=code=>vm.runInContext(code,ctx)
// The Studio reference pulls the actual master skill names and all seven
// Author Sentence functions without changing the draft or its revision.
const masterHtml=readFrontendSource(new URL('../index.html',import.meta.url),'utf8')
const masterNames=masterHtml.match(/const bank=`([\s\S]*?)`\.split/)[1].split('\n').map(line=>line.split('|')[0])
ctx.authorDefinitions=JSON.parse(masterHtml.match(/const authorDefinitions=(\{[^\n]+\})/)[1])
ctx.cwSkill=id=>masterNames[id]
ctx.discoverCover=()=>'<div class=dc-cover>Cover</div>'
const guide=run('studioAuthorReference()')
assert.match(guide,/Author skills/);assert.match(guide,/Author Sentences/)
for(const label of ['Action','Thinking','Feeling','Description','Atmosphere','Story','Dialogue'])assert.ok(guide.includes('<dt>'+label+'</dt>'),label)
const guideIds=Array.from(run('studioAuthorGroups.flatMap(g=>g[2].map(x=>x[0]))'))
assert.deepEqual(guideIds,[...Array.from({length:25},(_,i)=>i),26,27,29,33,34])
for(const id of guideIds)assert.ok(guide.includes(masterNames[id]),masterNames[id])
assert.ok(!guide.includes('Persuasive Hooks'))
const closed=run('studioSidebar(initial,true)')
assert.match(closed,/id=st-book-cover class="st-fold st-cover-panel" ontoggle/)
assert.match(closed,/id=st-author-skills class="st-fold st-skills-panel" ontoggle/)
assert.match(closed,/id=st-cover-file/)
run('studioTogglePanel("cover",{isConnected:true,open:true});studioTogglePanel("skills",{isConnected:true,open:true});studioToggleGuideGroup("words",{isConnected:true,open:true})')
const expanded=run('studioSidebar(initial,true)')
assert.match(expanded,/id=st-book-cover class="st-fold st-cover-panel" open/)
assert.match(expanded,/id=st-author-skills class="st-fold st-skills-panel" open/)
assert.doesNotMatch(run('studioSidebar(initial,false)'),/id=st-cover-file/)
run('studioResetPanels()')
assert.match(run('studioSidebar(initial,true)'),/id=st-book-cover class="st-fold st-cover-panel" ontoggle/)
assert.equal(storage.size,0,'Opening writing references must not create a save journal')

run('studioState.work=initial;studioEdit("body","Offline words")')
assert.equal(storage.size,0,'Typing must not persist anything before Save draft')
online=false;assert.equal(await run('studioSave()'),false);assert.match(run('studioState.status'),/Device copy saved/)
assert.equal(vm.runInContext('studioRecoveryItems().length',makeClient(2)),0)
online=true;lostResponse=true;assert.equal(await run('studioSave()'),false)
run('studioEdit("body","More words after lost response")')
assert.equal(await run('studioSave()'),false) // acknowledges first write, newer local text remains
assert.equal(await run('studioSave()'),true)
assert.equal(storage.size,0);assert.equal(user(a,'get',{id:simulated.id}).work.body,'More words after lost response')
assert.match(run('studioState.status'),/Saved privately/)
run('studioEdit("body","Local conflicting text")')
let remote=user(a,'get',{id:simulated.id}).work
user(a,'save',{...remote,body:'Other tab saved text'})
assert.equal(await run('studioSave()'),false);assert.equal(run('studioState.conflict'),true)
assert.equal(JSON.parse([...storage.values()][0]).payload.body,'Local conflicting text')
assert.equal(user(a,'get',{id:simulated.id}).work.body,'Other tab saved text')
const quotaClient=makeClient();quotaClient.initial=user(a,'new').work
denyStorage=true;vm.runInContext('studioState.work=initial;studioEdit("body","Quota test")',quotaClient)
assert.equal(vm.runInContext('studioState.local',quotaClient),false);assert.match(vm.runInContext('studioState.status',quotaClient),/Unsaved changes/)
online=false;assert.equal(await vm.runInContext('studioSave()',quotaClient),false);assert.match(vm.runInContext('studioState.status',quotaClient),/backup unavailable/);online=true
denyStorage=false;assert.equal(await vm.runInContext('studioSave()',quotaClient),true)
// Opening, editing and leaving a new manuscript never creates a record.
const explicit=makeClient(2),manualBefore=user(b,'list').works.length
const ex=code=>vm.runInContext(code,explicit)
await ex('studioNew("Fantasy")')
assert.equal(ex('studioState.work.id'),0)
ex('studioEdit("title","Transient");studioEdit("body","Unsaved writing")')
assert.equal(user(b,'list').works.length,manualBefore)
assert.equal(ex('studioRecoveryItems().length'),0)
explicit.confirm=()=>false
await ex('studioSaveManual()');assert.equal(user(b,'list').works.length,manualBefore)
assert.equal(await ex('studioCanLeave()'),false)
explicit.confirm=()=>true
assert.equal(await ex('studioCanLeave()'),true)
assert.equal(user(b,'list').works.length,manualBefore)
await ex('studioNew("Fantasy")')
ex('studioEdit("title","Confirmed only");studioEdit("body","A new private draft")')
lostResponse=true;await ex('studioSaveManual()')
assert.equal(user(b,'list').works.length,manualBefore+1)
assert.equal(ex('studioState.work.id'),0)
await ex('studioSaveManual()')
assert.equal(user(b,'list').works.length,manualBefore+1)
assert.ok(ex('studioState.work.id')>0)
const manualId=ex('studioState.work.id'),manual=user(b,'get',{id:manualId}).work
ex('studioEdit("body","Unconfirmed changes")')
await ex('studioCanLeave()')
assert.equal(user(b,'get',{id:manualId}).work.body,manual.body)
const newData={id:0,revision:0,title:'Atomic cover draft',body:'A draft with a cover',genre:'Fantasy',theme:'midnight',chapterTitle:'',saveId:'create-cover-test',image:image.toString('base64')}
fails(()=>user(b,'create',newData),400)
fails(()=>user(b,'create',{...newData,acknowledged:true,image:'invalid'}),400)
assert.equal(user(b,'list').works.length,manualBefore+1)
const withCover=user(b,'create',{...newData,acknowledged:true}).work
assert.ok(withCover.hasCover)
assert.equal(user(b,'create',{...newData,acknowledged:true}).work.id,withCover.id)
const withoutCover=user(b,'save',{...withCover,image:null,acknowledged:true,saveId:'remove-cover-test'}).work
assert.equal(withoutCover.hasCover,false)
user(b,'delete',{id:withCover.id,revision:withoutCover.revision})
const chapterData={id:manualId,revision:manual.revision,chapterId:-1,chapterTitle:'Next',body:'Chapter content',firstTitle:'Beginning',saveId:'explicit-chapter-test'}
fails(()=>user(b,'chapter-create',chapterData),400)
assert.equal(user(b,'get',{id:manualId}).work.chapters.length,0)
const savedChapter=user(b,'chapter-create',{...chapterData,acknowledged:true})
assert.equal(savedChapter.work.chapters[0].body,'Chapter content')
assert.equal(user(b,'chapter-create',{...chapterData,acknowledged:true}).chapterId,savedChapter.chapterId)
fails(()=>user(a,'get',{id:manualId}),404)
user(b,'delete',{id:manualId,revision:savedChapter.work.revision})
console.log('Explicit saves passed: no empty drafts, confirmation, discarded edits, idempotent creation and staged chapters.')
// Curated covers store a validated shared asset ID, never a public draft or a name baked into a bitmap.
const gallery=makeClient(2),gx=code=>vm.runInContext(code,gallery)
gallery.window={scrollTo(){}}
assert.equal(gx('studioCoverTemplates.length'),100)
for(const sheet of ['mystery','fantasy','adventure','science','mixed']){
 const asset=readFileSync(new URL('../backend/writing-covers-'+sheet+'-v1.webp',import.meta.url))
 assert.equal(asset.toString('ascii',0,4),'RIFF');assert.equal(asset.toString('ascii',8,12),'WEBP')
 assert.ok(asset.length<350*1024)
}
assert.equal(gx('new Set(studioCoverTemplates.map(t=>t.title)).size'),100)
assert.deepEqual(Array.from(gx("['Mystery','Fantasy','Adventure','Science fiction','Humour','Spooky'].map(g=>studioCoverTemplates.filter(t=>t.genre===g).length)")),[20,20,20,15,15,10])
const galleryBefore=user(b,'list').works.length
await gx('studioChooseCover(21)')
assert.equal(gx('studioState.work.id'),0)
assert.equal(gx('studioState.work.coverTemplate'),21)
assert.equal(gx('studioState.work.title'),'The Dragon in My Pocket')
assert.equal(gx('studioState.work.genre'),'Fantasy')
assert.equal(user(b,'list').works.length,galleryBefore)
assert.match(gx('studioTemplateCover(21,"The Dragon in My Pocket","Silver Fox")'),/Silver Fox/)
gx('studioEdit("title","A Dragon for Tomorrow");studioEdit("body","A young traveller found a sleepy little dragon in their pocket and wondered whether it could breathe fire or fly away.")')
await gx('studioSaveManual()')
let chosen=user(b,'get',{id:gx('studioState.work.id')}).work
assert.equal(chosen.coverTemplate,21);assert.equal(chosen.title,'A Dragon for Tomorrow');assert.equal(chosen.hasCover,true)
assert.equal(user(b,'list').works.find(w=>w.id===chosen.id).coverTemplate,21)
assert.equal(db.prepare('SELECT cover FROM studio_works WHERE id=?').get(chosen.id).cover,null)
fails(()=>user(a,'get',{id:chosen.id}),404)
fails(()=>user(b,'save',{...chosen,coverTemplate:101,acknowledged:true}),400)
fails(()=>studio.studentAction({action:'save',...chosen,coverTemplate:3},b),400)
chosen=user(b,'submit',{...chosen,acknowledged:true}).work
assert.equal(teacher('queue').works.find(w=>w.id===chosen.id).coverTemplate,21)
fails(()=>teacher('approve',{id:chosen.id,revision:chosen.revision,reviewed:true}),400)
teacher('approve',{id:chosen.id,revision:chosen.revision,reviewed:true,reviewedCover:true})
const shown=user(a,'library').works.find(w=>w.id===chosen.id)
assert.equal(shown.coverTemplate,21);assert.equal(shown.author,user(b,'list').alias)
chosen=user(b,'get',{id:chosen.id}).work
chosen=user(b,'withdraw',{id:chosen.id,revision:chosen.revision}).work
user(b,'delete',{id:chosen.id,revision:chosen.revision})
const chosenTrash=user(b,'trash-list').items.find(t=>t.work===chosen.id)
chosen=user(b,'trash-restore',{trashId:chosenTrash.id}).work
assert.equal(chosen.coverTemplate,21)
chosen=user(b,'save',{...chosen,coverTemplate:null,image:null,acknowledged:true}).work
assert.equal(chosen.coverTemplate,undefined);assert.equal(chosen.hasCover,false)
user(b,'delete',{id:chosen.id,revision:chosen.revision})
console.log('Cover gallery passed: 100 unique prompts, explicit saving, shared art, private moderation, publication and recycle retention.')

console.log('Studio client recovery passed: offline persistence, account isolation, lost response retry, continued typing, conflict and unavailable storage.')
const reminder=makeClient(1)
assert.equal(vm.runInContext('studioReminderDue({body:"short draft",chapters:[]})',reminder),false)
const reminderWork={body:'word '.repeat(200),chapters:[{position:2,title:'Next',body:'more '.repeat(50)}]}
reminder.reminderWork=reminderWork
assert.equal(vm.runInContext('studioReminderDue(reminderWork)',reminder),true)
vm.runInContext('studioDismissDownloadReminder()',reminder)
assert.equal(vm.runInContext('studioReminderDue(reminderWork)',reminder),false)
assert.equal(vm.runInContext('studioReminderDue(reminderWork,Date.now()+7*86400000+1000)',reminder),true)
const otherReminder=makeClient(2);otherReminder.reminderWork=reminderWork
assert.equal(vm.runInContext('studioReminderDue(reminderWork)',otherReminder),true)
console.log('Manuscript reminder passed: substantial writing, weekly cooldown, device/account separation.')


// Real publications: private shelves, fixed reactions and meaningful aggregate author stats.
let readerBook=user(a,'new').work
const readerId=readerBook.id,readerBody='A brave writer followed a mysterious path through an ancient garden and discovered a secret world where every wild dream came true.'
fails(()=>user(b,'reader-bookmark',{id:readerId,enabled:true}),404)
readerBook=user(a,'submit',{id:readerId,revision:readerBook.revision,title:'The Secret Garden Path',body:readerBody,genre:'Fantasy',theme:'forest',acknowledged:true}).work
teacher('approve',{id:readerId,revision:readerBook.revision,reviewed:true})
readerBook=user(a,'get',{id:readerId}).work
assert.equal(user(b,'library').reading[readerId].canInteract,true)
assert.equal(user(a,'library').reading[readerId].canInteract,false)
// Authors can bookmark their own publication without recording readership.
const selfSave=user(a,'reader-bookmark',{id:readerId,enabled:true}).reading
assert.equal(selfSave.saved,true)
assert.equal(selfSave.started,false)
assert.equal(selfSave.canInteract,false)
assert.equal(user(a,'bookshelf').works[0].id,readerId)
user(a,'reader-bookmark',{id:readerId,enabled:false})
assert.equal(user(a,'bookshelf').works.length,0)

fails(()=>user(a,'reader-open',{id:readerId}),403)
fails(()=>user(a,'reader-feedback',{id:readerId,reactions:[0],message:0}),403)
let reading=user(b,'reader-bookmark',{id:readerId,enabled:true}).reading
assert.equal(reading.saved,true);assert.equal(reading.started,false)
assert.equal(user(b,'bookshelf').works[0].id,readerId)
assert.equal(user(a,'bookshelf').works.length,0)
assert.equal(user(a,'author-activity').activity.readers,0)
fails(()=>user(b,'reader-feedback',{id:readerId,reactions:[0],message:0}),400)
reading=user(b,'reader-open',{id:readerId,position:1}).reading
assert.equal(reading.started,true);assert.equal(reading.position,1)
user(b,'reader-open',{id:readerId,position:1})
assert.equal(user(a,'author-activity').activity.readers,1)
fails(()=>user(b,'reader-feedback',{id:readerId,reactions:[6],message:null}),400)
fails(()=>user(b,'reader-feedback',{id:readerId,reactions:[0,0],message:0}),400)
fails(()=>user(b,'reader-feedback',{id:readerId,reactions:[0],message:'Send your number'}),400)
reading=user(b,'reader-feedback',{id:readerId,reactions:[0,5],message:7}).reading
assert.deepEqual(reading.reactions,[0,5]);assert.equal(reading.message,7)
user(b,'reader-feedback',{id:readerId,reactions:[0,5],message:7})
let authorStats=user(a,'author-activity').activity
assert.equal(authorStats.readers,1);assert.equal(authorStats.reactions,2);assert.equal(authorStats.messageCounts[7],1)
assert.deepEqual(Object.keys(authorStats).sort(),['followers','messageCounts','reactionCounts','reactions','readers'])
assert.equal(user(b,'author-activity',{id:readerId}).activity.readers,0)
const weeklyBefore=user(b,'library').weeklyReadingCount
const weeklyFinish=user(b,'reader-finish',{id:readerId,position:1,enabled:true});reading=weeklyFinish.reading;assert(reading.finished)
assert.equal(weeklyFinish.weeklyReadingCount,weeklyBefore+1)
assert.equal(user(b,'reader-finish',{id:readerId,position:1,enabled:true}).weeklyReadingCount,weeklyBefore+1)
assert.equal(user(b,'bookshelf').weeklyReadingCount,weeklyBefore+1)
assert.equal(user(a,'library').weeklyReadingCount,0)
const gaugeNow=now;now+=7*86400000;assert.equal(user(b,'library').weeklyReadingCount,0);now=gaugeNow
const nextReader=user(a,'chapter-add',{id:readerId,revision:readerBook.revision,chapterTitle:'A New World'})
readerBook=nextReader.work
readerBook=user(a,'chapter-submit',{id:readerId,revision:readerBook.revision,chapterId:nextReader.chapterId,chapterTitle:'A New World',body:readerBody,acknowledged:true}).work
fails(()=>user(b,'reader-open',{id:readerId,position:2}),404)
const reviewReader=teacher('queue').works.find(w=>w.chapterId===nextReader.chapterId)
teacher('approve',{id:readerId,chapterId:nextReader.chapterId,revision:reviewReader.revision,reviewed:true})
reading=user(b,'bookshelf').reading[readerId];assert.equal(reading.finished,false);assert.equal(reading.newChapter,true)
fails(()=>user(b,'reader-finish',{id:readerId,position:1,enabled:true}),400)
reading=user(b,'reader-open',{id:readerId,position:2}).reading;assert.equal(reading.position,2)
assert.equal(user(b,'bookshelf').reading[readerId].position,2)
assert.equal(user(b,'reader-finish',{id:readerId,position:2,enabled:true}).reading.finished,true)
user(b,'reader-remove',{id:readerId});assert.equal(user(b,'bookshelf').works.length,0)
assert.equal(user(a,'author-activity').activity.readers,1);assert.equal(user(a,'author-activity').activity.reactions,2)
user(b,'reader-open',{id:readerId,position:2})
readerBook=user(a,'get',{id:readerId}).work
readerBook=user(a,'chapter-withdraw',{id:readerId,revision:readerBook.revision,chapterId:nextReader.chapterId}).work
fails(()=>user(b,'reader-open',{id:readerId,position:2}),404)
assert.equal(user(b,'bookshelf').reading[readerId].position,1)
readerBook=user(a,'withdraw',{id:readerId,revision:readerBook.revision}).work
assert.equal(user(b,'bookshelf').works.length,0)
fails(()=>user(b,'reader-feedback',{id:readerId,reactions:[0],message:0}),404)
assert.equal(user(a,'author-activity').activity.readers,0)
console.log('Reader community passed: account isolation, bookmarks, chapter resume, finish/new chapter, fixed feedback, no self-reactions, deduplicated private stats, withdrawal privacy.')


// Render the actual Discover browser functions with the real API and no browser dependency.
let clientBook=user(a,'new').work
clientBook=user(a,'submit',{id:clientBook.id,revision:clientBook.revision,title:'Discover Fixture',body:readerBody,genre:'Fantasy',theme:'forest',acknowledged:true}).work
teacher('approve',{id:clientBook.id,revision:clientBook.revision,reviewed:true})
const discoverSource=source.slice(source.indexOf('const discoverBooks='),source.indexOf('const DISCOVER_CSS='))
const readerCtx=vm.createContext({live:{uid:2},mode:'discover',document:{getElementById:()=>null,querySelectorAll:()=>[],querySelector:()=>null},window:{scrollTo:()=>{}},draw:()=>{},cwE:String,chapterLabel:(n,t)=>'Chapter '+n+(t?' — '+t:''),authorPortrait:()=>'',studioGenres:['Adventure','Fantasy','Mystery','Humour','Poetry','Persuasive','Science fiction','Other'],studioThemes:[['forest','Forest','✦']],studioApi:async(action,data={})=>user(b,action,data),fixtureId:clientBook.id})
vm.runInContext(discoverSource,readerCtx)
const readRun=code=>vm.runInContext(code,readerCtx)
await readRun('openDiscover()')
assert.match(readRun('renderDiscover()'),/<h2>Hidden Gems<\/h2>/)
assert.match(readRun('renderDiscover()'),/<h2>Featured stories<\/h2>/)
assert.doesNotMatch(readRun('renderDiscover()'),/Recently published or updated|Fresh off the press/)
readRun('discoverBooks.find(b=>b.id===fixtureId).featured=true')
const curated=readRun('renderDiscover()')
assert.match(curated,/<h2>Featured stories<\/h2>/)
assert.ok(curated.indexOf('Featured stories')<curated.indexOf('Browse books'))
assert.doesNotMatch(curated,/<h2>Hidden Gems<\/h2>/)
assert.equal((curated.match(/class=dc-card-title>Discover Fixture<\/span>/g)||[]).length,1)
readRun('delete discoverBooks.find(b=>b.id===fixtureId).featured')

assert.equal((readRun('renderDiscover()').match(/class=dc-card-title>Discover Fixture<\/span>/g)||[]).length,1)
assert.match(readRun('renderDiscover()'),/<h2>Browse stories<\/h2>/)
assert.match(readRun('renderDiscover()'),/<h2>Browse books<\/h2>/)
assert.equal(readRun("discoverIsBook({body:'word '.repeat(999),chapterCount:1})"),false)
assert.equal(readRun("discoverIsBook({body:'word '.repeat(1000),chapterCount:1})"),true)
assert.equal(readRun("discoverIsBook({body:'short',chapterCount:2})"),true)
const priorGems=readRun('discoverState.gems.slice()');readerCtx.priorGems=priorGems
readRun('discoverState.gems=[];discoverBooks.find(b=>b.id===fixtureId).chapterCount=2')
assert.match(readRun('renderDiscover()'),/Browse books<\/h2>.*Discover Fixture.*2 chapters/)
readRun('discoverState.gems=priorGems;discoverBooks.find(b=>b.id===fixtureId).chapterCount=1')

assert.match(readRun('renderDiscover()'),/Surprise me/)
assert.match(readRun('renderDiscover()'),/data-dc-genre="Mystery"[^>]+onclick="discoverFilter\(this.dataset.dcGenre\)"/)
readRun("discoverSearch('robot');discoverSearch('');discoverFilter('Mystery')")
assert.equal(readRun("discoverMatches().length"),2)
readRun("discoverFilter('All')")

await readRun('discoverChangeReading(discoverBooks.findIndex(b=>b.id===fixtureId),"reader-bookmark",{enabled:true})')
await readRun('openBookshelf()')
assert.match(readRun('renderDiscover()'),/Want to read/)
await readRun('discoverRead(discoverBooks.findIndex(b=>b.id===fixtureId))')
assert.match(readRun('renderDiscover()'),/Your encouragement|The author can see your encouragement/)
assert.match(readRun('renderDiscover()'),/class=dc-reader-side>.*Meet the author.*class="dc-save-book dc-reader-bookmark" aria-pressed="true"/)
await readRun('discoverChangeReading(discoverState.book,"reader-bookmark",{enabled:false})')
assert.match(readRun('renderDiscover()'),/class="dc-save-book dc-reader-bookmark" aria-pressed="false"/)
await readRun('discoverChangeReading(discoverState.book,"reader-bookmark",{enabled:true})')
assert.match(readRun('renderDiscover()'),/class="dc-save-book dc-reader-bookmark" aria-pressed="true"/)
assert.match(readRun('renderDiscover()'),/Loved it/)
await readRun('discoverReact(discoverState.book,0)')
await readRun('discoverEncourage(discoverState.book,7)')
assert.match(readRun('renderDiscover()'),/data-dc-reaction="0" aria-pressed="true"/)
assert.match(readRun('renderDiscover()'),/data-dc-message="7" aria-pressed="true"/)
await readRun('discoverChangeReading(discoverState.book,"reader-finish",{enabled:true,position:1})')
await readRun('openBookshelf()')
assert.match(readRun('renderDiscover()'),/Finished reading/)
assert.equal(user(a,'author-activity').activity.reactions,1)
console.log('Discover client passed: real bookshelf, approved feedback, finish state and author activity.')

// Pen names: no student-supplied alias escapes review, including existing publications.
const p0=user(a,'pen-name-get').penName
assert.equal(p0.alias,original)
assert.equal(user(a,'profile-get').penName.alias,original)
const submitName=(u,name,revision,acknowledged=true)=>user(u,'pen-name-submit',{name,revision,acknowledged}).penName
fails(()=>submitName(a,'<script>',p0.revision),400)
fails(()=>submitName(a,'name@example.com',p0.revision),400)
fails(()=>submitName(a,'Name 2015',p0.revision),400)
fails(()=>submitName(a,'Teacher',p0.revision),400)
fails(()=>submitName(a,'MoonQuill',p0.revision,false),400)
fails(()=>submitName(a,user(b,'list').alias.toLowerCase(),p0.revision),409)
let pn=submitName(a,'MoonQuill',p0.revision)
assert.equal(pn.status,'pending')
assert.equal(teacher('pen-name-queue').requests[0].requested,'MoonQuill')
assert.equal(teacher('pen-name-queue').requests[0].studentName,'Sample Author')
assert.equal(user(a,'list').alias,original)
assert.equal(user(b,'author-profile',{id:clientBook.id}).author,original)
assert(!JSON.stringify(user(b,'library')).includes('MoonQuill'))
assert(!JSON.stringify(user(b,'pen-name-get')).includes('MoonQuill'))
fails(()=>submitName(b,'moonquill',0),409)
fails(()=>submitName(a,'Other Name',pn.revision),409)
fails(()=>user(a,'pen-name-approve',{id:a.id,revision:pn.revision,reviewed:true}),400)
fails(()=>user(b,'pen-name-queue'),400)
fails(()=>teacher('pen-name-approve',{id:a.id,revision:pn.revision}),400)
fails(()=>teacher('pen-name-approve',{id:a.id,revision:pn.revision-1,reviewed:true}),409)
teacher('pen-name-return',{id:a.id,revision:pn.revision,note:'Try a different name.'})
pn=user(a,'pen-name-get').penName
assert.equal(pn.status,'returned')
assert.equal(pn.note,'Try a different name.')
assert.equal(pn.alias,original)
assert.equal(teacher('pen-name-queue').requests.length,0)
pn=submitName(a,'  Amber   Quill  ',pn.revision)
assert.equal(pn.requested,'Amber Quill')
pn=user(a,'pen-name-withdraw',{revision:pn.revision}).penName
assert.equal(pn.status,'draft')
assert.equal(teacher('pen-name-queue').requests.length,0)
pn=submitName(a,'MoonQuill',pn.revision)
db.prepare('UPDATE students SET paused=1 WHERE id=?').run(a.id)
fails(()=>teacher('pen-name-approve',{id:a.id,revision:pn.revision,reviewed:true}),409)
db.prepare('UPDATE students SET paused=0 WHERE id=?').run(a.id)
// Exercise the actual queue UI: approve directly with one explicit click, no detail or confirmation dialog.
{
 const penSource=source.slice(source.indexOf('let penNameReview='),source.indexOf('const studioReview='))
 const calls=[],buttons=[{disabled:false},{disabled:false}]
 let markup=''
 const dialog={open:true,querySelector:k=>k==='.pen-name-review'&&markup.includes('class=pen-name-review'),querySelectorAll:()=>buttons}
 const context=vm.createContext({live:{admin:true},document:{querySelector:()=>dialog,getElementById:()=>{throw Error('The direct action should not require a checkbox or note.')}},confirm:()=>{throw Error('No extra confirmation needed for direct approval.')},cwE:String,authorDialog:(_title,html)=>{markup=html;return dialog},studioApi:async(action,params={})=>{calls.push({action,...params});return teacher(action,params)}})
 vm.runInContext(penSource,context)
 const run=code=>vm.runInContext(code,context)
 await run('penNameReviewOpen()')
 assert.match(markup,/MoonQuill/)
 assert.match(markup,/penNameReviewDecision\(true,1\)/)
 assert.match(markup,/>Approve<\/button>/)
 // A stale snapshot must fail closed and refresh; only an approval of the current request succeeds.
 run('penNameReview.rows[0].revision--')
 await run('penNameReviewDecision(true,1)')
 assert.equal(user(a,'pen-name-get').penName.status,'pending')
 assert.match(markup,/changed elsewhere/)
 const first=run('penNameReviewDecision(true,1)')
 const repeated=run('penNameReviewDecision(true,1)')
 await Promise.all([first,repeated])
 assert.deepEqual(calls.filter(x=>x.action==='pen-name-approve').map(x=>[x.id,x.revision,x.reviewed]),[[a.id,pn.revision-1,true],[a.id,pn.revision,true]])
 assert.match(markup,/No pen names awaiting approval/)
 assert.equal(teacher('pen-name-queue').requests.length,0)
}
assert.equal(user(a,'pen-name-get').penName.status,'approved')
assert.equal(user(a,'list').alias,'MoonQuill')
assert.equal(user(b,'author-profile',{id:clientBook.id}).author,'MoonQuill')
assert.equal(user(b,'library').works.find(w=>w.id===clientBook.id).author,'MoonQuill')
fails(()=>submitName(b,'moonquill',0),409)
assert.equal(teacher('pen-name-queue').requests.length,0)
console.log('Pen name moderation passed: private requests, approval, rejection, withdrawal, duplicate prevention, stale revisions, paused accounts and public identity.')
// A separate library fixture covers rotation, moderation, older publications and private counts.
const gemsDb=new DatabaseSync(':memory:')
gemsDb.exec('CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,verified INTEGER,paused INTEGER)')
const insertGemStudent=gemsDb.prepare('INSERT INTO students VALUES(?,?,?,?)')
for(let id=1;id<=16;id++)insertGemStudent.run(id,'Private student '+id,id===11?0:1,id===10?1:0)
let gemClock=Date.UTC(2026,11,26,0,0)
const gemStudio=createStudio(gemsDb,{clock:()=>gemClock}),gemUser=(id,action,params={})=>gemStudio.studentAction({action,...params},{id}),gemAdmin=(action,params={})=>gemStudio.adminAction({action,...params})
function gemBook(owner,title,publish=true){
 let work=gemUser(owner,'new').work
 work=gemUser(owner,'submit',{id:work.id,revision:work.revision,title,body:readerBody,genre:'Fantasy',theme:'forest',acknowledged:true}).work
 if(publish)gemAdmin('approve',{id:work.id,revision:work.revision,reviewed:true})
 return work.id
}
// Oldest title must be reachable even when over 100 newer approved works exist.
const oldest=gemBook(2,'Old hidden treasure')
const initialGems=[oldest]
for(let owner=3;owner<=8;owner++)initialGems.push(gemBook(owner,'Gem '+owner))
const duplicate=gemBook(2,'Another book by the same author')
const pendingGem=gemBook(9,'Still awaiting review',false)
const ownGem=gemBook(1,'My own writing')
for(let n=0;n<101;n++)gemBook(12+n%5,'Popular book '+n)
const pausedGem=gemBook(10,'Formerly visible',false)
const unverifiedGem=gemBook(11,'Unverified author',false)
gemsDb.prepare("UPDATE studio_works SET status='published',published_at=? WHERE id IN (?,?)").run(gemClock,pausedGem,unverifiedGem)
const opened=gemsDb.prepare("INSERT INTO studio_reader_activity(reader,work,opened_at,updated_at) VALUES(?,?,?,?)")
for(const w of gemsDb.prepare('SELECT id FROM studio_works WHERE student>=12').all())opened.run(9,w.id,gemClock,gemClock)
const before=gemUser(1,'library')
assert.equal(before.hiddenGems.length,4)
assert(before.hiddenGems.every(id=>[...initialGems,duplicate].includes(id)))
assert.equal(new Set(before.hiddenGems.map(id=>gemsDb.prepare('SELECT student FROM studio_works WHERE id=?').get(id).student)).size,4)
assert(![pendingGem,ownGem,pausedGem,unverifiedGem].some(id=>before.hiddenGems.includes(id)))
assert.equal(before.works.length,100+before.hiddenGems.length)
assert(before.hiddenGems.every(id=>before.works.some(w=>w.id===id)&&before.reading[id]?.canInteract))
assert(!Object.hasOwn(before.works.find(w=>w.id===before.hiddenGems[0]),'readership'))
assert(!JSON.stringify(before).includes('Private student'))
assert.deepEqual(gemUser(1,'library').hiddenGems,before.hiddenGems)
const seenGems=new Set(before.hiddenGems)
for(let i=0;i<8;i++){gemClock+=86400000;const next=gemUser(1,'library');for(const id of next.hiddenGems)seenGems.add(id)}
assert(seenGems.has(oldest),'Older publications rotate in even outside the recent 100')
assert(seenGems.size>4,'Daily rotation must change selections')
const toRead=gemUser(1,'library').hiddenGems[0]
gemUser(1,'reader-open',{id:toRead,position:1})
assert(!gemUser(1,'library').hiddenGems.includes(toRead))
assert(!Object.hasOwn(gemUser(1,'bookshelf'),'hiddenGems'))
for(const id of initialGems.slice(0,4))assert.equal(gemStudio.adminAction({action:'feature',id,enabled:true}).featured,true)
fails(()=>gemStudio.adminAction({action:'feature',id:ownGem,enabled:true}),409)
fails(()=>gemStudio.adminAction({action:'feature',id:pausedGem,enabled:true}),409)
const featuredLibrary=gemUser(1,'library').works.filter(w=>w.featured)
assert.equal(featuredLibrary.length,4)
assert(featuredLibrary.some(w=>w.id===oldest),'Featured older books must appear in Discover')
assert(!gemUser(1,'latest').works.some(w=>w.id===oldest),'Latest remains publication-date ordered')
const withdrawing=gemUser(2,'get',{id:oldest}).work
gemUser(2,'withdraw',{id:oldest,revision:withdrawing.revision})
assert(!gemUser(1,'library').works.some(w=>w.id===oldest))
assert(!gemUser(1,'library').hiddenGems.includes(oldest))
assert.equal(gemsDb.prepare('SELECT featured_at FROM studio_works WHERE id=?').get(oldest).featured_at,null)
assert.equal(gemStudio.adminAction({action:'feature',id:ownGem,enabled:true}).featured,true)
// Long standalones and published chapter books have their own library allowance,
 // even when hundreds of newer short stories exist. Draft chapters do not qualify.
const longOld=gemBook(2,'Old substantial story'),chapterOld=gemBook(3,'Old chapter book')
const draftOld=gemBook(1,'Unpublished next chapter')
gemsDb.prepare('UPDATE studio_works SET body=?,published_at=? WHERE id=?').run('word '.repeat(1000),1,longOld)
gemsDb.prepare('UPDATE studio_works SET published_at=1 WHERE id IN (?,?)').run(chapterOld,draftOld)
const insertBookChapter=gemsDb.prepare("INSERT INTO studio_chapters(work,position,title,body,status,updated_at,published_at) VALUES(?,2,'Next chapter',?,?,1,?)")
insertBookChapter.run(chapterOld,readerBody,'published',1)
insertBookChapter.run(draftOld,readerBody,'draft',null)
const separateBooks=gemUser(1,'library')
assert(separateBooks.works.some(w=>w.id===longOld))
assert(separateBooks.works.some(w=>w.id===chapterOld&&w.chapterCount===2))
assert(!separateBooks.works.some(w=>w.id===draftOld))
gemsDb.close()
console.log('Hidden Gems passed: moderated visibility, less-read priority, no private reader counts, different authors, daily rotation, older works, read exclusion and withdrawal.')


// Continue writing is private, skips submitted/published work, and resumes the latest editable chapter.
{
const resumeDb=new DatabaseSync(':memory:')
resumeDb.exec("CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,verified INTEGER,paused INTEGER); INSERT INTO students VALUES(1,'First',1,0),(2,'Second',1,0)")
let resumeClock=1000
const resumeStudio=createStudio(resumeDb,{clock:()=>++resumeClock})
const resumeUser=(uid,action,params={})=>resumeStudio.studentAction({action,...(['save','chapter-save','cover'].includes(action)?{acknowledged:true}:{}),...params},{id:uid})
const latest=()=>resumeUser(1,'resume')
const saveResume=(w,title,action='save')=>resumeUser(1,action,{id:w.id,revision:w.revision,title,body:readerBody,genre:'Fantasy',theme:'forest',acknowledged:true}).work
assert.equal(latest().work,null)
let draft=saveResume(resumeUser(1,'new').work,'Earlier draft')
let newer=saveResume(resumeUser(1,'new').work,'Most recent draft')
const other=resumeUser(2,'new').work
assert.equal(latest().work.id,newer.id)
assert.equal(latest().chapterId,0)
assert.equal(resumeUser(2,'resume').work.id,other.id)
newer=saveResume(newer,'Most recent draft','submit')
assert.equal(latest().work.id,draft.id)
resumeStudio.adminAction({action:'approve',id:newer.id,revision:newer.revision,reviewed:true})
newer=resumeUser(1,'get',{id:newer.id}).work
assert.equal(latest().work.id,draft.id)
const added=resumeUser(1,'chapter-add',{id:newer.id,revision:newer.revision,chapterTitle:'Next chapter'})
newer=added.work
assert.equal(latest().work.id,newer.id)
assert.equal(latest().chapterId,added.chapterId)
newer=resumeUser(1,'chapter-submit',{id:newer.id,revision:newer.revision,chapterId:added.chapterId,chapterTitle:'Next chapter',body:readerBody,acknowledged:true}).work
assert.equal(latest().work.id,draft.id)
const later=resumeUser(1,'chapter-add',{id:draft.id,revision:draft.revision,chapterTitle:'Another chapter'})
draft=later.work
assert.equal(latest().chapterId,later.chapterId)
draft=saveResume(draft,'Edited Chapter 1')
assert.equal(latest().chapterId,0)
draft=resumeUser(1,'chapter-save',{id:draft.id,revision:draft.revision,chapterId:later.chapterId,chapterTitle:'Another chapter',body:readerBody}).work
assert.equal(latest().chapterId,later.chapterId)
// Drive the actual client entry point against the isolated Studio, without a browser.
function resumeClient(deviceCopy=false){
 const key='scribblab-studio-v1:1:recovery-test',data=JSON.stringify({payload:{id:draft.id,body:'Unsaved words'},title:draft.title,savedAt:123})
 const calls=[]
 const context=vm.createContext({live:{uid:1},mode:'hub',document:{getElementById:()=>({})},window:{scrollTo:()=>{}},draw:view=>{context.mode=view},clearTimeout:()=>{},localStorage:{length:deviceCopy?1:0,key:()=>key,getItem:()=>data},request:async(_,params)=>{calls.push(params.action);return resumeUser(1,params.action,params)}})
 vm.runInContext(client,context)
 return {run:code=>vm.runInContext(code,context),calls}
}
const direct=resumeClient()
await direct.run('openStudio(true)')
assert.equal(direct.run('studioState.work.id'),draft.id)
assert.equal(direct.run('studioState.chapter'),later.chapterId)
assert.deepEqual(direct.calls,['resume'])
direct.run('studioState.dirty=true;studioChapter().body="Unsaved in memory";mode="hub"')
await direct.run('openStudio(true)')
assert.equal(direct.run('studioChapter().body'),'Unsaved in memory')
assert.deepEqual(direct.calls,['resume'])
const device=resumeClient(true)
await device.run('openStudio(true)')
assert.equal(device.run('studioState.work'),null)
assert.equal(device.run('studioRecoveryItems().length'),1)
assert(!device.calls.includes('resume'))
resumeUser(1,'delete',{id:draft.id,revision:draft.revision})
assert.equal(latest().work,null)
assert.equal(resumeUser(2,'resume').work.id,other.id)
const empty=resumeClient()
await empty.run('openStudio(true)')
assert.equal(empty.run('studioState.work'),null)
assert.equal(empty.run('studioState.loading'),false)
assert.deepEqual(empty.calls,['resume','list','author-activity'])
// Genre prompt drafts are created atomically, under the requesting student only.
assert.equal(other.genre,'Adventure')
const genreDraft=resumeUser(2,'new',{genre:'Mystery'}).work
assert.equal(genreDraft.genre,'Mystery');assert.equal(genreDraft.status,'draft')
assert.equal(genreDraft.body,'');assert.equal(genreDraft.title,'')
assert.equal(resumeUser(2,'get',{id:genreDraft.id}).work.genre,'Mystery')
assert.equal(latest().work,null)
fails(()=>resumeUser(1,'new',{genre:'Invalid'}),400)
assert.equal(resumeUser(1,'list').works.filter(w=>w.status==='draft').length,0)
resumeDb.close()
console.log('Continue writing passed: draft ordering, student isolation, published books with draft chapters, pending exclusion, Chapter 1 edits and deletion.')
}

// Editorial content uses real publications, not student accounts or rewards.
{
 const students=db.prepare('SELECT count(*) n FROM students').get().n
 const before=db.prepare('SELECT count(*) n FROM studio_works').get().n
 const input={id:0,revision:0,title:'A Staff Tale',author:'Professor Hobbobbl',genre:'Fantasy',theme:'midnight',parts:[{title:'The beginning',body:'Once upon a time.'},{title:'The ending',body:'And so it ended.'}],image:image.toString('base64'),publish:false}
 fails(()=>user(a,'editor-save',input),400)
 let w=teacher('editor-save',input).work
 assert.equal(w.status,'draft');assert.equal(w.parts.length,2)
 assert.equal(teacher('editor-list').works[0].id,w.id)
 assert.equal(user(a,'publication',{id:w.id}).works.length,0)
 fails(()=>user(a,'read-chapters',{id:w.id}),404)
 fails(()=>studio.coverImage(w.id,a,false),404)
 assert.equal(PNG.sync.read(studio.coverImage(w.id,null,true)).width,2)
 fails(()=>teacher('feature',{id:w.id,enabled:true}),409)
 w=teacher('editor-save',{...input,id:w.id,revision:w.revision,publish:true}).work
 assert.equal(w.status,'published')
 const pub=user(b,'publication',{id:w.id}).works[0]
 assert.equal(pub.staff,true);assert.equal(pub.author,input.author);assert.equal(pub.chapterCount,2)
 assert.equal(user(b,'latest').works.some(x=>x.id===w.id),true)
 assert.equal(user(b,'library').works.some(x=>x.id===w.id),true)
 assert.deepEqual(user(b,'read-chapters',{id:w.id}).chapters.map(x=>x.title),['The beginning','The ending'])
 assert.equal(PNG.sync.read(studio.coverImage(w.id,b,false)).width,2)
 assert.equal(user(b,'reader-bookmark',{id:w.id,enabled:true}).reading.saved,true)
 assert.equal(user(b,'bookshelf').works.some(x=>x.id===w.id),true)
 assert.equal(user(b,'reader-open',{id:w.id,position:2}).reading.position,2)
 assert.equal(user(b,'reader-finish',{id:w.id,position:2,enabled:true}).reading.finished,true)
 fails(()=>user(b,'reader-feedback',{id:w.id,reactions:[0],message:null}),403)
 // The four feature slots are shared with student publications.
 db.prepare("UPDATE studio_works SET featured_at=NULL").run()
 assert.equal(teacher('feature',{id:w.id,enabled:true}).featured,true)
 assert.equal(user(b,'library').works.find(x=>x.id===w.id).featured,true)
 const three=db.prepare("SELECT id FROM studio_works WHERE status='published' LIMIT 3").all()
 for(const x of three)db.prepare('UPDATE studio_works SET featured_at=1 WHERE id=?').run(x.id)
 if(three.length===3){
  const another=teacher('editor-save',{...input,title:'Another story',publish:true}).work
  fails(()=>teacher('feature',{id:another.id,enabled:true}),409)
 }
 fails(()=>teacher('editor-save',{...input,id:w.id,revision:w.revision-1,publish:true}),409)
 w=teacher('editor-unpublish',{id:w.id,revision:w.revision}).work
 assert.equal(w.status,'draft');assert.equal(w.featured,false)
 assert.equal(user(b,'bookshelf').works.some(x=>x.id===w.id),false)
 fails(()=>user(b,'read-chapters',{id:w.id}),404)
 assert.equal(db.prepare('SELECT count(*) n FROM students').get().n,students)
 assert.equal(db.prepare('SELECT count(*) n FROM studio_works').get().n,before)
 console.log('Staff publications: private drafts, direct publication, chapter reading, covers, bookshelf, features and isolation from student records passed.')
}
db.close()
console.log('Studio tests passed: private ownership, revision conflicts, moderation, publishing, withdrawal, alias privacy and paused students.')
