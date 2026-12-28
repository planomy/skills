import readFrontendSource from '../backend/frontend-sources.cjs';
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createGradingBank} from '../backend/grading.mjs'
const gradingBank=createGradingBank(readFrontendSource('index.html','utf8'),readFileSync('backend/sets.js','utf8'),readFileSync('backend/set2.js','utf8'))
import {isolatedServer} from './isolated-server.mjs'
const app=await isolatedServer('accounts')
const {post,origin,dbPath}=app
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.data));return r}
const join={first:'Sample',last:'Student',year:5,email:'sample@example.invalid',password:'Test-password-123',code:app.joinCode}
try{
 const publicPage=await fetch(origin)
 assert.equal(publicPage.status,200);assert.match(publicPage.headers.get('cache-control'),/no-store/)
 const publicMarkup=await publicPage.text()
 assert.match(publicMarkup,/class="lab-animation"/);assert.match(publicMarkup,/SIGN UP/);assert.match(publicMarkup,/LOG IN/);assert.doesNotMatch(publicMarkup,/window.LAB=/)
 const publicAsset=await fetch(origin+'/assets/landing-lab-v1.webp');assert.equal(publicAsset.status,200);assert.equal(publicAsset.headers.get('content-type'),'image/webp')
 assert.equal((await fetch(origin+'/backend/landing.js')).status,200)
 const signUp=await (await fetch(origin+'/?account=1&mode=join')).text();assert.match(signUp,/const pages=\{login:/)
 ok(await post('/api/join',{...join,code:'invalid'}),400)
 ok(await post('/api/join',{...join,code:'local-test-join'}),400)
 const legacyDb=new DatabaseSync(dbPath);legacyDb.prepare("INSERT OR REPLACE INTO settings VALUES('code','old-global-code')").run();legacyDb.close()
 ok(await post('/api/join',{...join,code:'old-global-code'}),400)
 assert.equal(app.mail(),null)
 ok(await post('/api/join',join))
 const activation=app.mail();assert.deepEqual(activation.to,[join.email]);assert.equal(activation.from,'bobblab <test@example.invalid>');assert.match(activation.subject,/^bobblab — /);assert.ok(activation.text.includes(origin+'/?account=1#activate='))
 const token=activation.text.match(/#activate=([a-f0-9]{64})/)[1]
 const username=activation.text.match(/username is ([^.]+)\./)[1]
 assert.match(activation.text,/\?account=1#activate=/)
 ok(await post('/api/login',{username,password:join.password}),403)
 const admin=ok(await post('/api/login',{username:'admin',password:'local-test-admin'})).cookie
 ok(await post('/api/manage',{code:'new-global-code'},admin),410)
 const signedInPage=await (await fetch(origin,{headers:{Cookie:admin}})).text();assert.match(signedInPage,/window.LAB=/);assert.doesNotMatch(signedInPage,/class="lab-animation"/)
 const previewPage=await (await fetch(origin+'/welcome',{headers:{Cookie:admin}})).text();assert.match(previewPage,/class="lab-animation"/);assert.doesNotMatch(previewPage,/window.LAB=/)
 const accountPage=await fetch(origin+'/?account=1',{headers:{Cookie:admin}})
 assert.match(await accountPage.text(),/const pages=\{login:/)
 let db=new DatabaseSync(dbPath),u=db.prepare('SELECT id FROM students WHERE username=?').get(username);assert.equal(db.prepare('SELECT g.name FROM student_classes c JOIN class_groups g ON g.id=c.class_id WHERE c.student=?').get(u.id).name,'TV1');db.close()
 ok(await post('/api/manage',{uid:u.id,approve:true},admin),409)
 assert.equal(ok(await post('/api/admin-waiting',{},admin)).data.waiting.newAccounts,0)
 const activated=ok(await post('/api/activate',{token}));assert.match(activated.data.message,/Your account is active/)
 ok(await post('/api/activate',{token}),400)
 // New students can sign in before an owner has opened the new-account alert.
 let student=ok(await post('/api/login',{username,password:join.password})).cookie
 // Academy and Plus are independent. Only the owner grants them; neither
 // permits a student to grant themselves privileges or save an invalid theme.
 const membership=()=>post('/api/studio',{action:'bookshelf'},student)
 let plan=ok(await membership()).data
 assert.equal(plan.academy,false);assert.equal(plan.plus,false)
 ok(await post('/api/plus-shelf',{theme:'midnight'},student),403)
 ok(await post('/api/manage',{uid:u.id,plus:true},student),403)
 ok(await post('/api/manage',{uid:u.id,academy:true},admin))
 plan=ok(await membership()).data;assert.equal(plan.academy,true);assert.equal(plan.plus,false)
 ok(await post('/api/plus-shelf',{theme:'midnight'},student),403)
 ok(await post('/api/manage',{uid:u.id,plus:true},admin))
 for(const theme of ['midnight','treehouse','alchemist','celestial']){
  const artwork=await fetch(origin+'/assets/bookshelf-'+theme+'-v2.webp')
  assert.equal(artwork.status,200);assert.equal(artwork.headers.get('content-type'),'image/webp')
  assert((await artwork.arrayBuffer()).byteLength<350000)
  assert.equal(ok(await post('/api/plus-shelf',{theme},student)).data.plusShelf,theme)
 }
 ok(await post('/api/plus-shelf',{theme:'../bad'},student),400)
 ok(await post('/api/manage',{uid:u.id,academy:false},admin))
 plan=ok(await membership()).data;assert.equal(plan.academy,false);assert.equal(plan.plus,true);assert.equal(plan.plusShelf,'celestial')
 ok(await post('/api/manage',{uid:u.id,plus:false},admin))
 plan=ok(await membership()).data;assert.equal(plan.plus,false);assert.equal(plan.plusShelf,'celestial')
 ok(await post('/api/plus-shelf',{theme:'midnight'},student),403)
 
 ok(await post('/api/manage',{uid:u.id,approve:true}),403)
 ok(await post('/api/manage',{uid:u.id,approve:true},admin),409)
 ok(await post('/api/manage',{uid:u.id,activationSeen:true},student),403)
 const newWaiting=ok(await post('/api/admin-waiting',{},admin)).data.waiting
 assert.equal(newWaiting.admissions,0);assert.equal(newWaiting.newAccounts,1);assert.equal(newWaiting.menu[4],1)
 assert.equal(ok(await post('/api/roster',{summary:true},admin)).data.roster.find(p=>p.uid===u.id).newlyActivated,true)
 // Non-owner teacher accounts cannot dismiss or receive owner-specific alerts.
 db=new DatabaseSync(dbPath)
 const teacherId=Number(db.prepare('INSERT INTO teacher_accounts(username,name,email,password,created) VALUES(?,?,?,?,?)').run('notice-test','Notice Test','notice-test@example.invalid','unused',Date.now()).lastInsertRowid)
 const teacherToken=randomBytes(32).toString('hex')
 db.prepare('INSERT INTO tokens VALUES(?,?,?,?)').run(createHash('sha256').update(teacherToken).digest('hex'),-teacherId,'session',Date.now()+3600000)
 const teacherCookie='lab='+teacherToken;db.close()
 ok(await post('/api/manage',{uid:u.id,activationSeen:true},teacherCookie),403)
 assert.equal(ok(await post('/api/admin-waiting',{},teacherCookie)).data.waiting.newAccounts,0)
 // The notification survives a process restart until the owner dismisses it.
 await app.stop();await app.start()
 assert.equal(ok(await post('/api/admin-waiting',{},admin)).data.waiting.newAccounts,1)
 ok(await post('/api/manage',{uid:u.id,activationSeen:true},admin));ok(await post('/api/manage',{uid:u.id,activationSeen:true},admin))
 const seenWaiting=ok(await post('/api/admin-waiting',{},admin)).data.waiting
 assert.equal(seenWaiting.newAccounts,0);assert.equal(seenWaiting.menu[4],0)
 assert.equal(ok(await post('/api/roster',{summary:true},admin)).data.roster.find(p=>p.uid===u.id).newlyActivated,false)
 // Dismissing a notification is not an account-access change.
 assert.equal((await fetch(origin,{headers:{Cookie:student}})).status,200)
 db=new DatabaseSync(dbPath);const active=db.prepare('SELECT verified,email_confirmed,activation_notice FROM students WHERE id=?').get(u.id);assert.equal(active.verified,1);assert.equal(active.email_confirmed,1);assert.equal(active.activation_notice,0);db.close()
 assert.equal(ok(await post('/api/following',{action:'view'},student),409).data.code,'notifications_updated')
 ok(await post('/api/following',{action:'view',schema:2},student))
 const currentPage=await (await fetch(origin,{headers:{Cookie:student}})).text()
 assert.match(currentPage,/community\.js\?v=[0-9a-f]{12}/)

 const id=1000350,time=Date.now(),q=gradingBank.question(1,id),opts=[q.answer,...q.wrong]
 const startRun={i:-1,rows:[{id,opts}]}
 const run={i:-1,rows:[{id,opts:Object.keys(q.feedback),tried:[],selected:q.answer,done:true}]}
 const state={practiceBand:1,levels:{1:{log:[{id,time,ok:true,p:10}],rounds:{},miss:[],run}}}
 const grade=[{kind:'start',band:1,run:startRun},{kind:'typed',band:1,j:0,text:q.answer,time}]
 const scored={uid:u.id,rev:0,saveId:'12345678-1234-1234-1234-123456789abc',state,grade}
 assert.equal(ok(await post('/api/save',{uid:u.id,rev:0,state},student),409).data.code,'grading_updated')
 assert.equal(ok(await post('/api/save',{...scored,grade:[]},student),400).data.code,'score_integrity')
 assert.equal(ok(await post('/api/save',{...scored,grade:[grade[0],{...grade[1],text:'Not an accepted answer'}]},student),400).data.code,'score_integrity')
 ok(await post('/api/save',scored,student));ok(await post('/api/save',scored,student))
 ok(await post('/api/save',{uid:u.id+1,rev:1,state},student),401)
 ok(await post('/api/save',{uid:u.id,rev:1,state},student,'https://foreign.example.invalid'),403)
 ok(await post('/api/roster',{summary:true},student),403)
 ok(await post('/api/manage',{uid:u.id,paused:false},student),403)
 ok(await post('/api/weekly-automation',{enabled:true,confirmed:true},student),403)
 ok(await post('/api/weekly-history',{},student),403)
 ok(await post('/api/backup-status',{},student),403)
 assert.equal((await fetch(origin+'/api/admin/backup.sqlite',{headers:{Cookie:student}})).status,403)
 ok(await post('/api/manage',{uid:u.id,paused:true},admin))
 ok(await post('/api/save',{uid:u.id,rev:1,state},student),401)
 ok(await post('/api/login',{username,password:'Wrong-password-1'}),401)
 const paused=ok(await post('/api/login',{username,password:join.password}),403);assert.equal(paused.data.code,'account_paused')
 ok(await post('/api/manage',{uid:u.id,paused:false},admin))
 student=ok(await post('/api/login',{username,password:join.password})).cookie
 ok(await post('/api/forgot',{username,email:join.email}))
 const reset=app.mail().text.match(/#reset=([a-f0-9]{64})/)[1]
 const replacement='Replacement-password-456'
 ok(await post('/api/reset',{token:reset,password:replacement}))
 ok(await post('/api/reset',{token:reset,password:replacement}),400)
 ok(await post('/api/save',{uid:u.id,rev:1,state},student),401)
 ok(await post('/api/login',{username,password:join.password}),401)
 student=ok(await post('/api/login',{username,password:replacement})).cookie
 ok(await post('/api/logout',{},student))
 ok(await post('/api/save',{uid:u.id,rev:1,state},student),401)
 db=new DatabaseSync(dbPath);assert.equal(db.prepare('SELECT revision FROM students WHERE id=?').get(u.id).revision,1);db.close()
 // A paused, not-yet-confirmed student cannot use their activation link.
 db=new DatabaseSync(dbPath)
 const pausedId=Number(db.prepare('INSERT INTO students(username,name,email,year,password,created,paused) VALUES(?,?,?,?,?,?,1)').run('pausedjoin','Paused Join','paused-join@example.invalid',5,'unused',Date.now()).lastInsertRowid)
 const pausedToken=randomBytes(32).toString('hex')
 db.prepare('INSERT INTO tokens VALUES(?,?,?,?)').run(createHash('sha256').update(pausedToken).digest('hex'),pausedId,'activate',Date.now()+3600000);db.close()
 ok(await post('/api/activate',{token:pausedToken}),400)
 db=new DatabaseSync(dbPath);assert.equal(db.prepare('SELECT verified FROM students WHERE id=?').get(pausedId).verified,0);db.close()
 // Do not silently grant access to a previously held, email-confirmed student.
 db=new DatabaseSync(dbPath)
 const legacyId=Number(db.prepare('INSERT INTO students(username,name,email,year,password,created,email_confirmed,verified) VALUES(?,?,?,?,?,?,1,0)').run('heldstudent','Held Student','held@example.invalid',5,'unused',Date.now()).lastInsertRowid)
 db.close();await app.stop();await app.start()
 assert.equal(ok(await post('/api/admin-waiting',{},admin)).data.waiting.admissions,1)
 ok(await post('/api/manage',{uid:legacyId,approve:true},admin));assert.equal(ok(await post('/api/admin-waiting',{},admin)).data.waiting.admissions,0)
 const backup=ok(await post('/api/backup-status',{},admin))
 assert.equal(typeof backup.data.count,'number')
 console.log('Accounts/security: registration, activation, replay rejection, role separation, cross-account saves, origin checks, pause/restore, password reset and logout passed')
}finally{await app.close()}
