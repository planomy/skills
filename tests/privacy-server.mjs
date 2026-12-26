import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {request} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {PNG} from 'pngjs'
import {isolatedServer} from './isolated-server.mjs'
const app=await isolatedServer('privacy')
const {post,origin,dbPath}=app
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.data));return r.data}
const get=(path,cookie)=>fetch(origin+path,{headers:cookie?{Cookie:cookie}:{}})
const story={title:'Private manuscript',body:'The adventurous writer wandered through a mysterious forest, heard birds singing overhead, and found a little house beside a rushing river.',genre:'Adventure',theme:'forest',acknowledged:true}
try{
 const owner=(await post('/api/login',{username:'admin',password:'local-test-admin'})).cookie
 assert(owner)
 const db=new DatabaseSync(dbPath)
 const seed=(user,kind='session',raw=randomBytes(32).toString('hex'))=>{db.prepare('INSERT INTO tokens VALUES(?,?,?,?)').run(createHash('sha256').update(raw).digest('hex'),user,kind,Date.now()+3600000);return kind==='session'?'lab='+raw:raw}
 for(const [id,name] of [[101,'Private Realname'],[102,'Other Realname']])db.prepare('INSERT INTO students(id,username,name,email,year,password,verified,paused,created,state,email_confirmed) VALUES(?,?,?,?,5,?,1,0,?,?,1)').run(id,'private'+id,name,'private'+id+'@example.invalid','unused',Date.now(),'{}')
 db.prepare('INSERT INTO teacher_accounts(id,username,name,email,password,created) VALUES(1,?,?,?,?,?)').run('test-teacher','Test Teacher','teacher@example.invalid','unused',Date.now())
 const a=seed(101),b=seed(102),teacher=seed(-1),reset=seed(101,'reset')
 db.prepare('INSERT INTO achievements(student,week_start,week_end,name,detail,student_name,dates,symbol,color,issued) VALUES(?,?,?,?,?,?,?,?,?,?)').run(101,0,604800000,'Test Award','Test','Private Realname','Test','★','#123456',Date.now())
 db.close()
 const studio=(cookie,action,params={},status=200)=>post('/api/studio',{action,...params},cookie).then(r=>ok(r,status))
 const follows=(cookie,action,params={},status=200)=>post('/api/following',{schema:2,action,...params},cookie).then(r=>ok(r,status))
 const community=(cookie,action,params={},status=200)=>post('/api/community',{action,...params},cookie).then(r=>ok(r,status))
 for(const path of ['/api/studio','/api/following','/api/community','/api/backup-status'])ok(await post(path,{action:'list'}),403)
 for(const path of ['/api/studio-cover/1.png','/api/certificate/1.pdf','/api/admin/backup.sqlite'])assert.equal((await get(path)).status,403)
 for(const cookie of [a,b,teacher]){
  ok(await post('/api/backup-status',{},cookie),403)
  assert.equal((await get('/api/admin/backup.sqlite',cookie)).status,403)
 }
 assert.equal((await get('/api/certificate/1.pdf',b)).status,404)
 assert.equal((await get('/api/certificate/1.pdf',a)).status,200)
 ok(await post('/api/manage',{uid:102,paused:true},a),403)
 const cover=PNG.sync.write({width:2,height:2,data:Buffer.alloc(16,220)}).toString('base64')
 let w=(await studio(a,'create',{...story,image:cover,saveId:'privacy-creation-1'})).work
 const id=w.id,coverPath='/api/studio-cover/'+id+'.png'
 const versions=(await studio(a,'history',{id})).versions
 assert(versions.length)
 for(const action of ['get','history','version-preview','version-restore','save','cover','delete','read-chapters','author-profile','reader-open','reader-bookmark','reader-feedback'])await studio(b,action,{...story,id,revision:w.revision,versionId:versions[0].id,image:cover,enabled:true},404)
 assert.equal((await get(coverPath,b)).status,404)
 assert.equal((await get(coverPath,teacher)).status,404) // even teachers cannot browse private drafts
 assert.equal((await get(coverPath,a)).status,200)
 await studio(a,'save',{...story,id,revision:w.revision,acknowledged:false},400)
 await studio(a,'approve',{id,revision:w.revision,reviewed:true,reviewedCover:true},400)
 await studio(a,'profile-submit',{revision:0,answers:{bio:'Private draft bio'},acknowledged:true})
 await studio(a,'pen-name-submit',{revision:0,name:'Moonlit Fox',acknowledged:true})
 w=(await studio(a,'submit',{...story,id,revision:w.revision})).work
 assert.equal((await studio(b,'library')).works.length,0)
 assert.equal((await get(coverPath,b)).status,404)
 await studio(owner,'approve',{id,revision:w.revision,reviewed:true},400)
 await studio(owner,'approve',{id,revision:w.revision,reviewed:true,reviewedCover:true})
 const publicWork=(await studio(b,'library')).works[0]
 assert.equal(publicWork.id,id);assert(!JSON.stringify(publicWork).includes('Private Realname'));assert(!JSON.stringify(publicWork).includes('example.invalid'));assert.notEqual(publicWork.author,'Moonlit Fox')
 assert.equal((await studio(b,'author-profile',{id})).answers,null)
 assert.equal((await get(coverPath,b)).status,200)
 await studio(b,'reader-bookmark',{id,enabled:true})
 assert.equal((await studio(b,'bookshelf')).works[0].id,id)
 assert(!(await studio(a,'bookshelf')).works.some(w=>w.id===id))
 assert((await follows(a,'view')).items.some(n=>n.kind==='bookshelf'))
 assert(!(await follows(b,'view')).items.some(n=>n.kind==='bookshelf'))
 w=(await studio(a,'get',{id})).work
 w=(await studio(a,'withdraw',{id,revision:w.revision})).work
 assert.equal((await studio(b,'library')).works.length,0)
 assert.equal((await get(coverPath,b)).status,404)
 await studio(a,'delete',{id,revision:w.revision})
 const trashed=(await studio(a,'trash-list')).items[0]
 assert.equal((await studio(b,'trash-list')).items.length,0)
 await studio(b,'trash-restore',{trashId:trashed.id},404)
 await studio(a,'trash-restore',{trashId:trashed.id})
 // A connection sends a partial request while logged in. Pause and restore
 // revoke its token before the operation's remaining body arrives.
 let delayed
 const body=JSON.stringify({action:'create',...story,title:'Revoked session attempt',saveId:'privacy-delayed-1'})
 const result=new Promise((resolve,reject)=>{
  delayed=request(origin+'/api/studio',{method:'POST',headers:{Cookie:a,Origin:origin,'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}},res=>{let out='';res.on('data',c=>out+=c);res.on('end',()=>resolve({status:res.statusCode,data:JSON.parse(out)}))})
  delayed.on('error',reject);delayed.setTimeout(10000,()=>delayed.destroy(Error('Delayed request timed out')))
  delayed.write(body.slice(0,20))
 })
 await new Promise(r=>setTimeout(r,150))
 ok(await post('/api/manage',{uid:101,paused:true},owner))
 ok(await post('/api/manage',{uid:101,paused:false},owner))
 delayed.end(body.slice(20))
 ok(await result,403)
 ok(await post('/api/reset',{token:reset,password:'Replacement-test-456'}),400)
 await studio(a,'list',{},403)
 const after=new DatabaseSync(dbPath)
 assert.equal(after.prepare("SELECT count(*) AS n FROM studio_works WHERE title='Revoked session attempt'").get().n,0)
 after.close()
 console.log('Privacy HTTP audit passed: role boundaries, guessed private IDs, private covers, certificates, moderation, aliases, profiles, bookshelf/notification isolation, trash, revoked delayed requests and invalidated reset links.')
}finally{await app.close()}
