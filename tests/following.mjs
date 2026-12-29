import readFrontendSource from '../backend/frontend-sources.cjs';
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {DatabaseSync} from 'node:sqlite'
import {createStudio} from '../backend/studio.mjs'
import {createFollowing} from '../backend/following.mjs'
import {nextSundayCutoff} from '../backend/weekly.mjs'
const db=new DatabaseSync(':memory:')
db.exec("CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,email TEXT,verified INTEGER,paused INTEGER); INSERT INTO students VALUES(1,'Private Author','author@example.invalid',1,0),(2,'Private Reader','reader@example.invalid',1,0),(3,'Other Reader','other@example.invalid',1,0)")
let now=Date.UTC(2026,11,26),sent=[],failOnce=true
const studio=createStudio(db,{clock:()=>++now})
const follows=createFollowing(db,{clock:()=>now,ready:()=>true,from:'test@example.invalid',appUrl:'https://scribblab.example',send:async(payload,key)=>{sent.push({payload,key});if(failOnce){failOnce=false;return {ok:false,status:503}}return {ok:true,status:200}}})
const u=(uid,action,params={})=>studio.studentAction({action,...params},{id:uid})
const admin=(action,params={})=>studio.adminAction({action,...params})
const f=(uid,action,params={})=>{const result=follows.action(uid,{action,...params});if(Array.isArray(result.items)){const expected=result.items.filter(n=>!n.read&&['follower','feedback','bookshelf'].includes(n.kind)).length;assert.equal(result.authorActivityUnread,expected);assert.deepEqual(follows.unreadCounts(uid),{publicationUnread:result.unread,authorActivityUnread:expected})}return result}
const body='The adventurous writer walked through a mysterious forest, heard birds singing overhead, and found a small house beside a rushing river.'
function pending(title){const w=u(1,'new').work;return u(1,'submit',{id:w.id,revision:w.revision,title,body,genre:'Adventure',theme:'forest',acknowledged:true}).work}
function publish(w){admin('approve',{id:w.id,revision:w.revision,reviewed:true});return u(1,'get',{id:w.id}).work}
const root=publish(pending('First story'))
const firstApproval=f(1,'view').items[0]
assert.deepEqual([firstApproval.kind,firstApproval.topic,firstApproval.outcome,firstApproval.workId,firstApproval.title],['review','work','approved',root.id,'First story'])
assert.equal(f(1,'view').unread,1)
assert.throws(()=>f(2,'read',{kind:'review',id:firstApproval.id}),e=>e.status===404)
assert.equal(f(1,'read',{kind:'review',id:firstApproval.id}).unread,0)

const alias=u(1,'list').alias
assert.deepEqual(f(2,'view').items,[])
assert.equal(f(2,'view').emailMode,'none')
f(1,'email',{mode:'instant'})
assert.throws(()=>f(1,'set',{id:root.id,enabled:true}),e=>e.status===400)
assert.throws(()=>f(2,'set',{id:999,enabled:true}),e=>e.status===404)
assert.equal(f(2,'set',{id:root.id,enabled:true}).isFollowing,true)
assert.deepEqual(f(2,'set',{id:root.id,enabled:true}).following,[alias])
assert.deepEqual(f(2,'view').items,[]) // no retroactive alert
let authorInbox=f(1,'view');assert.equal(authorInbox.unread,1);assert.equal(authorInbox.items.length,2)
const anon=authorInbox.items.find(n=>n.kind==='follower');assert.deepEqual(Object.keys(anon).sort(),['created','id','kind','read']);assert.equal(anon.kind,'follower')
assert.throws(()=>f(3,'read',{kind:'follower',id:anon.id}),e=>e.status===404)
db.prepare('UPDATE students SET paused=1 WHERE id=2').run()
assert(!f(1,'view').items.some(n=>n.kind==='follower'))
assert.throws(()=>f(1,'read',{kind:'follower',id:anon.id}),e=>e.status===404)
db.prepare('UPDATE students SET paused=0 WHERE id=2').run()
assert.equal(f(1,'read',{kind:'follower',id:anon.id}).unread,0)
await follows.tick();assert.equal(sent.length,0) // even the author's instant email preference cannot email follower alerts
assert.equal(follows.profile(2,root.id).following,true)
assert.equal(follows.profile(1,root.id).canFollow,false)
assert.equal(u(2,'following').works[0].id,root.id)
assert.deepEqual(u(3,'following').works,[])
let novel=pending('Second story')
assert.equal(f(2,'view').unread,0)
assert.throws(()=>f(2,'set',{id:novel.id,enabled:true}),e=>e.status===404)
novel=publish(novel)
let view=f(2,'view')
assert.equal(view.unread,1);assert.equal(view.items[0].title,'Second story');assert.equal(view.items[0].author,alias)
assert(!JSON.stringify(view).includes('Private Author'));assert(!JSON.stringify(view).includes('@example.invalid'))
assert.equal(f(3,'view').unread,0)
assert.throws(()=>f(3,'read',{id:view.items[0].id}),e=>e.status===404)
assert.equal(f(2,'read',{id:view.items[0].id}).unread,0)
await follows.tick();assert.equal(sent.length,0)
f(2,'email',{mode:'instant'})
let chapter=u(1,'chapter-add',{id:root.id,revision:u(1,'get',{id:root.id}).work.revision,chapterTitle:'The discovery'})
u(1,'chapter-submit',{id:root.id,revision:chapter.work.revision,chapterId:chapter.chapterId,chapterTitle:'The discovery',body,acknowledged:true})
assert.equal(f(2,'view').unread,0)
const review=admin('queue').works.find(w=>w.chapterId===chapter.chapterId)
admin('approve',{id:root.id,chapterId:chapter.chapterId,revision:review.revision,reviewed:true})
view=f(2,'view');assert.equal(view.unread,1);assert.equal(view.items[0].chapter,2);assert.equal(view.items[0].workId,root.id)
assert.equal(u(2,'following').works[0].id,root.id) // latest published chapter sorts to top
await follows.tick();assert.equal(sent.length,1)
await follows.tick();assert.equal(sent.length,1)
now+=61000;await follows.tick();assert.equal(sent.length,2);assert.equal(sent[0].key,sent[1].key)
assert.deepEqual(sent[1].payload.to,['reader@example.invalid'])
assert(!sent[1].payload.text.includes('The discovery'));assert(!sent[1].payload.text.includes('Private Author'))
await follows.tick();assert.equal(sent.length,2)
f(2,'email',{mode:'digest'})
const third=publish(pending('Third story')),fourth=publish(pending('Fourth story'))
await follows.tick();assert.equal(sent.length,2)
now=nextSundayCutoff(now)+1000;await follows.tick();assert.equal(sent.length,3);assert.match(sent[2].payload.subject,/this week/)
await follows.tick();assert.equal(sent.length,3)
assert.equal(f(2,'read-all').unread,0)
// Unpublishing hides the notice immediately, including any queued email.
f(2,'email',{mode:'instant'})
const withdrawn=publish(pending('Withdrawn story'))
assert.equal(f(2,'view').unread,1)
u(1,'withdraw',{id:withdrawn.id,revision:withdrawn.revision})
assert.equal(f(2,'view').unread,0)
await follows.tick();assert.equal(sent.length,3)
assert.equal(f(2,'unfollow',{alias}).following.length,0)
assert.deepEqual(f(2,'view').items,[])
publish(pending('After unfollow'))
assert.equal(f(2,'view').unread,0);assert.deepEqual(u(2,'following').works,[])
assert.equal(f(2,'set',{id:root.id,enabled:true}).unread,0)
authorInbox=f(1,'view');assert.equal(authorInbox.items.filter(n=>n.kind==='follower').length,1)
assert(authorInbox.items.some(n=>n.kind==='review'&&n.topic==='chapter'&&n.outcome==='approved'&&n.chapterId===chapter.chapterId))
assert.equal(authorInbox.unread,authorInbox.items.filter(n=>n.kind==='review'&&!n.read).length)
assert.equal(f(1,'read-all').unread,0)
// Backfill existing follows during startup without duplicating read notices.
const restarted=createFollowing(db,{clock:()=>now});assert.equal(restarted.list(1).items.filter(n=>n.kind==='follower').length,1);assert.equal(restarted.unread(1),0)
f(3,'set',{id:root.id,enabled:true});assert.equal(f(1,'view').unread,1);assert.equal(f(1,'read-all').unread,0);f(3,'unfollow',{alias})
// An approved pen name changes presentation, not the author's stable following relationship.
const request=u(1,'pen-name-submit',{name:'Story Weaver',revision:0,acknowledged:true}).penName
assert.deepEqual(f(2,'view').following,[alias])
admin('pen-name-approve',{id:1,revision:request.revision,reviewed:true})
assert.deepEqual(f(2,'view').following,['Story Weaver'])
assert.equal(follows.profile(2,root.id).following,true)
assert.equal(u(2,'following').works[0].author,'Story Weaver')
let reviewInbox=f(1,'view')
assert(reviewInbox.items.some(n=>n.kind==='review'&&n.topic==='pen-name'&&n.outcome==='approved'&&n.title==='Story Weaver'))
assert(!f(2,'view').items.some(n=>n.kind==='review'))
// Returning a manuscript or chapter generates a private verdict, but a student's own withdrawal does not.
const returned=pending('Needs a revision')
admin('return',{id:returned.id,revision:returned.revision,note:'Please expand the ending.'})
assert.throws(()=>admin('return',{id:returned.id,revision:returned.revision,note:'Duplicate'}),e=>e.status===409)
assert.equal(f(1,'view').items.filter(n=>n.kind==='review'&&n.workId===returned.id&&n.outcome==='returned').length,1)
assert.equal(u(1,'get',{id:returned.id}).work.note,'Please expand the ending.')
const ownWithdraw=pending('Withdrawn by student')
u(1,'withdraw',{id:ownWithdraw.id,revision:ownWithdraw.revision})
assert(!f(1,'view').items.some(n=>n.kind==='review'&&n.workId===ownWithdraw.id))
const c=u(1,'get',{id:root.id}).work.chapters[0]
admin('return',{id:root.id,chapterId:c.id,revision:c.revision,note:'Please check the chapter.'})
assert(f(1,'view').items.some(n=>n.kind==='review'&&n.topic==='chapter'&&n.outcome==='returned'&&n.chapterId===c.id))
let nameRequest=u(1,'pen-name-submit',{name:'Another Name',revision:u(1,'pen-name-get').penName.revision,acknowledged:true}).penName
admin('pen-name-return',{id:1,revision:nameRequest.revision,note:'Try a different pen name.'})
assert(f(1,'view').items.some(n=>n.kind==='review'&&n.topic==='pen-name'&&n.outcome==='returned'))
let profileRequest=u(1,'profile-submit',{revision:0,answers:{bio:'I like mysteries.'},acknowledged:true}).profile
admin('profile-return',{id:1,revision:profileRequest.revision,note:'Make a change.'})
profileRequest=u(1,'profile-submit',{revision:u(1,'profile-get').profile.revision,answers:{bio:'I love stories.'},acknowledged:true}).profile
admin('profile-approve',{id:1,revision:profileRequest.revision,reviewed:true})
admin('profile-remove',{id:1,revision:u(1,'profile-get').profile.revision})
reviewInbox=f(1,'view')
for(const outcome of ['approved','returned','removed'])assert(reviewInbox.items.some(n=>n.kind==='review'&&n.topic==='profile'&&n.outcome===outcome))
assert(!JSON.stringify(f(2,'view')).includes('Needs a revision'))
assert(!JSON.stringify(f(2,'view')).includes('Another Name'))
assert.equal(f(1,'read-all').unread,0)
assert.equal(createFollowing(db,{clock:()=>now}).unread(1),0)
await follows.tick();assert.equal(sent.length,3) // no moderation email, even when the author opted into publication email

// Real reader encouragements are private, consolidated into one card per book/reader.
u(2,'reader-open',{id:root.id,position:1})
assert.equal(follows.unread(1),0) // automatic listing is not an explicit save
u(2,'reader-feedback',{id:root.id,reactions:[0],message:null})
let feedback=f(1,'view').items.find(n=>n.kind==='feedback')
assert.deepEqual(feedback.reactions,[0]);assert.equal(feedback.title,'First story');assert.equal(follows.unread(1),1)
assert.deepEqual(Object.keys(feedback).sort(),['created','id','kind','message','reactions','read','title','workId'])
assert.throws(()=>f(3,'read',{kind:'feedback',id:feedback.id}),e=>e.status===404)
assert.equal(f(1,'read',{kind:'feedback',id:feedback.id}).unread,0)
u(2,'reader-feedback',{id:root.id,reactions:[0],message:3})
assert.equal(follows.unread(1),1)
assert.equal(f(1,'view').items.filter(n=>n.kind==='feedback').length,1)
assert.equal(f(1,'view').items.find(n=>n.kind==='feedback').message,3)
f(1,'read-all')
u(2,'reader-feedback',{id:root.id,reactions:[0],message:3})
assert.equal(follows.unread(1),0)
u(2,'reader-feedback',{id:root.id,reactions:[],message:null})
assert(!f(1,'view').items.some(n=>n.kind==='feedback'))
u(2,'reader-feedback',{id:root.id,reactions:[0],message:3})
assert.equal(follows.unread(1),0)
u(2,'reader-feedback',{id:root.id,reactions:[0,5],message:3})
assert.equal(follows.unread(1),1)
assert.equal(createFollowing(db,{clock:()=>now}).unread(1),1)
assert(!f(3,'view').items.some(n=>n.kind==='feedback'))
db.prepare('UPDATE students SET paused=1 WHERE id=2').run()
assert(!f(1,'view').items.some(n=>n.kind==='feedback'))
db.prepare('UPDATE students SET paused=0 WHERE id=2').run()
f(1,'read-all');await follows.tick();assert.equal(sent.length,3)
let feedbackStory=publish(pending('Feedback withdrawal'))
u(3,'reader-open',{id:feedbackStory.id,position:1})
u(3,'reader-feedback',{id:feedbackStory.id,reactions:[],message:0})
assert(f(1,'view').items.some(n=>n.kind==='feedback'&&n.workId===feedbackStory.id))
u(1,'withdraw',{id:feedbackStory.id,revision:feedbackStory.revision})
assert(!f(1,'view').items.some(n=>n.kind==='feedback'&&n.workId===feedbackStory.id))
f(1,'read-all')
console.log('Reader feedback alerts: emoji and phrase, recipient isolation, anonymous payload, read state, retry/toggle deduplication, pause/withdrawal and restart passed.')

// Private self-bookmarks must never generate an author notification.
u(1,'reader-bookmark',{id:root.id,enabled:true})
assert(!f(1,'view').items.some(n=>n.kind==='bookshelf'))
assert.equal(follows.unread(1),0)
u(1,'reader-remove',{id:root.id})

// A deliberate save earns one private notice, both for an existing reading
// record and for a new bookmark made before opening the publication.
u(2,'reader-bookmark',{id:root.id,enabled:true})
let shelf=f(1,'view').items.find(n=>n.kind==='bookshelf')
assert.equal(shelf.title,'First story');assert.equal(f(1,'view').unread,1)
assert.deepEqual(Object.keys(shelf).sort(),['created','id','kind','read','title','workId'])
assert.throws(()=>f(3,'read',{kind:'bookshelf',id:shelf.id}),e=>e.status===404)
assert.equal(f(1,'read',{kind:'bookshelf',id:shelf.id}).unread,0)
u(2,'reader-bookmark',{id:root.id,enabled:true});assert.equal(follows.unread(1),0)
u(2,'reader-bookmark',{id:root.id,enabled:false});assert(!f(1,'view').items.some(n=>n.kind==='bookshelf'))
u(2,'reader-bookmark',{id:root.id,enabled:true});assert.equal(follows.unread(1),0)
u(3,'reader-bookmark',{id:root.id,enabled:true});assert.equal(follows.unread(1),1)
assert.equal(f(1,'view').items.filter(n=>n.kind==='bookshelf').length,2)
assert.equal(createFollowing(db,{clock:()=>now}).unread(1),1)
db.prepare('UPDATE students SET paused=1 WHERE id=3').run()
assert.equal(follows.unread(1),0)
db.prepare('UPDATE students SET paused=0 WHERE id=3').run()
assert.equal(f(1,'read-all').unread,0)
await follows.tick();assert.equal(sent.length,3)
let shelfStory=publish(pending('Bookshelf withdrawal'))
u(3,'reader-bookmark',{id:shelfStory.id,enabled:true})
assert(f(1,'view').items.some(n=>n.kind==='bookshelf'&&n.workId===shelfStory.id))
u(1,'withdraw',{id:shelfStory.id,revision:shelfStory.revision})
assert(!f(1,'view').items.some(n=>n.kind==='bookshelf'&&n.workId===shelfStory.id))
console.log('Bookshelf notices: explicit bookmarks only, insert/update, privacy, deduplication, withdrawal, pause and restart passed.')

// Paused authors and readers cannot generate new visible alerts or email delivery.
db.prepare('UPDATE students SET paused=1 WHERE id=1').run()
assert.deepEqual(u(2,'following').works,[]);assert.equal(f(2,'view').unread,0);assert.deepEqual(f(2,'view').following,[])
db.close()
const legacy=new DatabaseSync(':memory:');legacy.exec("CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,email TEXT,verified INTEGER,paused INTEGER); INSERT INTO students VALUES(1,'Author','a@example.invalid',1,0),(2,'Reader','b@example.invalid',1,0)");createStudio(legacy);legacy.exec('CREATE TABLE studio_follows(follower INTEGER,author INTEGER,created INTEGER,PRIMARY KEY(follower,author)); INSERT INTO studio_follows VALUES(2,1,123)');const backfilled=createFollowing(legacy);assert.equal(backfilled.unread(1),1);assert.deepEqual(backfilled.list(1).items.map(n=>[n.kind,n.created]),[['follower',123]]);legacy.close();
console.log('Following: real Studio approval, chapter alerts, access isolation, read state, private feed, instant/digest email, retry deduplication and unfollow passed')

// Exercise the actual client inbox renderer and click-to-chapter workflow without a browser.
const client=readFrontendSource(new URL('../backend/community.js',import.meta.url),'utf8')
const inbox=client.slice(client.indexOf('let publicationUnread=0;'),client.indexOf('function studentShell(v){'))
const clickData={unread:2,authorActivityUnread:1,following:['Ink-F00BA1'],emailAvailable:true,emailMode:'none',items:[{kind:'follower',id:9,created:2,read:false},{kind:'publication',id:9,workId:70,created:1,read:false,author:'Ink-F00BA1',title:'Nightfall',chapter:2,chapterTitle:'The door'}]}
let opened=null,called=null
const ctx=vm.createContext({live:{uid:1},cwE:v=>String(v),cwDate:()=> 'Today',rewardIcon:()=>'',document:{querySelector:()=>null},mode:'notifications',draw:()=>{},request:async(action,extra)=>{called={action,extra};return {...clickData,unread:0,authorActivityUnread:0,items:clickData.items.map(n=>({...n,read:true}))}},openDiscover:(id,chapter)=>opened=[id,chapter]})
vm.runInContext(inbox,ctx);ctx.clickData=clickData
const rendered=vm.runInContext('followApply(clickData);renderNotifications()',ctx)
assert.equal(vm.runInContext('currentAuthorUnread()',ctx),1)
assert.match(rendered,/You’ve gained a new follower!/);assert.match(rendered,/Ink-F00BA1 published Chapter 2/);assert.match(rendered,/publication-notice-row unread/);assert.match(rendered,/In-app only/);assert.match(rendered,/Weekly email digest/)
await vm.runInContext('openPublicationNotice(9)',ctx)
assert.equal(called.action,'following');assert.equal(called.extra.action,'read');assert.equal(called.extra.id,9);assert.deepEqual(opened,[70,2])
assert.doesNotMatch(vm.runInContext('renderNotifications()',ctx),/publication-notice-row unread/)
assert.equal(vm.runInContext('currentAuthorUnread()',ctx),0)
opened=null;await vm.runInContext('openFollowerNotice(9)',ctx);assert.equal(called.extra.kind,'follower');assert.equal(called.extra.id,9);assert.equal(opened,null)
ctx.openStudio=async()=>{ctx.mode='studio';opened='studio'}
ctx.studioState={loading:false,work:null,error:'',works:[{id:70}]}
ctx.authorEditOpen=async()=>{opened='profile'}
ctx.studioOpen=async(id)=>{ctx.studioState.work={id};opened=id}
ctx.studioSelectChapter=async(id)=>{opened=[ctx.studioState.work.id,id]}
clickData.items.push({kind:'review',id:9,topic:'pen-name',outcome:'approved',workId:0,chapterId:0,title:'Story Weaver',created:5,read:false})
ctx.mode='notifications';vm.runInContext('followApply(clickData)',ctx)
assert.match(vm.runInContext('renderNotifications()',ctx),/Your pen name has been approved!/)
await vm.runInContext('openReviewNotice(9)',ctx)
assert.equal(called.extra.kind,'review');assert.equal(called.extra.id,9);assert.equal(opened,'profile')
clickData.items.push({kind:'review',id:10,topic:'chapter',outcome:'returned',workId:70,chapterId:4,title:'Nightfall · Chapter 2',created:6,read:false})
ctx.mode='notifications';vm.runInContext('followApply(clickData)',ctx)
assert.match(vm.runInContext('renderNotifications()',ctx),/Your chapter was returned for changes/)
await vm.runInContext('openReviewNotice(10)',ctx)
assert.deepEqual(opened,[70,4])
ctx.discoverReactions=[['❤️','Loved it']]
ctx.discoverMessages=['Your ending was brilliant!']
clickData.items.push({kind:'feedback',id:9,workId:70,created:7,read:false,title:'Nightfall',reactions:[0],message:0})
ctx.mode='notifications';vm.runInContext('followApply(clickData)',ctx)
const feedbackMarkup=vm.runInContext('renderNotifications()',ctx)
assert.match(feedbackMarkup,/Someone left feedback on your writing!/)
assert.match(feedbackMarkup,/❤️ Loved it/)
assert.match(feedbackMarkup,/Your ending was brilliant!/)
await vm.runInContext('openFeedbackNotice(9)',ctx)
assert.equal(called.extra.kind,'feedback');assert.deepEqual(opened,[70,undefined])
clickData.items.push({kind:'bookshelf',id:9,workId:70,created:8,read:false,title:'Nightfall'})
ctx.mode='notifications';vm.runInContext('followApply(clickData)',ctx)
assert.match(vm.runInContext('renderNotifications()',ctx),/Someone saved your writing to their bookshelf!/)
await vm.runInContext('openBookshelfNotice(9)',ctx)
assert.equal(called.extra.kind,'bookshelf');assert.equal(called.extra.schema,2);assert.deepEqual(opened,[70,undefined])
assert.match(vm.runInContext('renderNoticeRow({kind:"future",title:"Unknown"})',ctx),/Refresh bobblab/)
console.log('Client notification rendering, kind isolation, publication, feedback, bookshelf and review deep-links passed')

// Author icon shares the red counter styling, but only counts reader engagement notices.
const badgeSource=readFileSync(new URL('../backend/frontend/imaginarium/studio-projects.js',import.meta.url),'utf8');
vm.runInContext(badgeSource.slice(badgeSource.indexOf('function deskAuthorButton(){'),badgeSource.indexOf('async function deskLoadAuthorActivity')),ctx);
let authorBadge=null;const badgeButton={setAttribute(){},querySelector(){return authorBadge},append(node){authorBadge=node}};
ctx.document={querySelector:s=>s==='[data-author-activity-nav]'?badgeButton:null,createElement:()=>({setAttribute(){},remove(){authorBadge=null}})};
vm.runInContext('applyPublicationUnread(8,3)',ctx);
assert.equal(authorBadge.textContent,3);assert.equal(authorBadge.className,'ss-notice-count');
assert.match(vm.runInContext('deskAuthorButton()',ctx),/ss-notice-count aria-hidden=true>3</);
vm.runInContext('applyPublicationUnread(5,0)',ctx);assert.equal(authorBadge,null);
assert.doesNotMatch(vm.runInContext('deskAuthorButton()',ctx),/ss-notice-count/);
console.log('Author activity header badge updates, clears, and survives header redraws.');
