import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {isolatedServer} from './isolated-server.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(process.env.SKILLS_PLAYWRIGHT||'playwright-core')
const app=await isolatedServer('desk')
const tokens=[randomBytes(32).toString('hex'),randomBytes(32).toString('hex')]
let browser
const errors=[],cookie=i=>'lab='+tokens[i]
async function post(path,body,i=1){
 const r=await app.post('/api/'+path,body,cookie(i))
 assert.equal(r.status,200,JSON.stringify(r.data));return r.data
}
try{
 const db=new DatabaseSync(app.dbPath)
 db.prepare('INSERT INTO students(id,username,name,email,year,password,verified,created,state) VALUES(1,?,?,?,?,?,1,?,?)')
 .run('desktest','Sample Writer','desk@example.invalid',7,'unused',Date.now()-86400000,JSON.stringify({levels:{2:{log:[],miss:[],run:null,rounds:{},paragraphs:{}}},practiceBand:2}))
 for(let i=0;i<2;i++)db.prepare("INSERT INTO tokens VALUES(?,?,'session',?)").run(createHash('sha256').update(tokens[i]).digest('hex'),i,Date.now()+3600000)
 db.close()
 const term=(await post('community',{action:'current-term'},0)).currentTerm
 const tasks=await post('community',{action:'task',term,slot:0,revision:null,data:{title:'Desk challenge',genre:'Narrative',instructions:'Write a short paragraph.',min:10,max:50,skills:[0],published:true}},0)
 const challenge=tasks.tasks.find(t=>t.term===term)
 assert(challenge)
 const draft=await post('studio',{action:'create',saveId:randomBytes(16).toString('hex'),id:0,revision:0,title:'The Secret Door',body:'A tiny blue door stood at the end of the garden. Someone knocked from the other side, so I stepped closer.',genre:'Adventure',theme:'midnight',acknowledged:true})
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']})
 const page=await browser.newPage({viewport:{width:1366,height:850}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('dialog',d=>d.accept())
 await page.context().addCookies([{name:'lab',value:tokens[1],url:app.origin}])
 await page.goto(app.origin+'/?desk=1')
 await page.locator('#st-body').waitFor()
 assert.equal(await page.locator('#st-title').inputValue(),'The Secret Door')
 assert.equal(await page.locator('#desk-rail').isVisible(),true)
 assert.equal(await page.locator('#desk-shelf').isVisible(),true)
 assert.equal(await page.locator('#desk-props').isVisible(),true)
 assert.equal(await page.locator('#desk-rail h2').first().textContent(),'Weekly Challenge')
 await page.locator('#desk-shelf .desk-book').nth(7).waitFor()
 assert.equal(await page.locator('#desk-shelf .desk-book').count(),8)
 await page.locator('.st-editor-bar [data-desk-projects]').click()
 await page.locator('#desk-shelf[data-shelf-mode=projects] .desk-book').first().waitFor()
 assert.equal(await page.locator('#st-title').inputValue(),'The Secret Door')
 await page.locator('.st-editor-bar [data-desk-projects]').click()
 await page.locator('#desk-shelf[data-shelf-mode=press]').waitFor()
 await page.locator('#desk-room-button').click()
 assert.equal(await page.locator('.desk-room-card').count(),3)
 assert.equal(await page.locator('.desk-room-card').nth(1).getByRole('button').isDisabled(),true)
 await page.getByRole('button',{name:'Close',exact:true}).click()
 const newBody='The door creaked in the gale. I twisted the cold brass knob and stepped into a glowing world of silver trees.'
 await page.locator('#st-body').fill(newBody)
 assert(await page.locator('body').evaluate(el=>el.classList.contains('desk-writing-active')))
 await page.locator('#st-body').hover()
 await page.mouse.move(10,10)
 await page.locator('body:not(.desk-writing-active)').waitFor()
 await page.getByRole('button',{name:'Focus',exact:true}).click()
 assert(await page.locator('body').evaluate(el=>el.classList.contains('desk-focus')))
 assert(await page.locator('#desk-rail').isHidden())
 await page.getByRole('button',{name:'Exit focus',exact:true}).click()
 await page.getByRole('button',{name:'Save draft',exact:true}).click()
 await page.locator('#studio-status').filter({hasText:'Saved privately.'}).waitFor()
 assert.equal((await post('studio',{action:'get',id:draft.work.id})).work.body,newBody)
 if(process.env.DESK_SCREENSHOT)await page.screenshot({path:process.env.DESK_SCREENSHOT})
 // Navigate through the actual Weekly Challenge renderer, fill, annotate, submit.
 await page.locator('#desk-rail .desk-rail-link').first().click()
 await page.locator('#cw-writing').waitFor()
 assert.equal(await page.locator('#desk-challenge-sheet h2').first().textContent(),'Desk challenge')
 const submission='The little boat rocked against the shore as the grey sky darkened above the trees.'
 await page.locator('#cw-writing').fill(submission)
 await page.locator('#cw-writing').press('Control+Home')
 await page.locator('#cw-writing').press('Control+Shift+ArrowRight')
 await page.locator('#cw-skill-list .cw-skill').first().click()
 await page.locator('#cw-submit').click()
 await page.locator('.cw-submitted').waitFor()
 const data=await post('community',{action:'view'})
 assert.equal(data.tasks.find(t=>t.id===challenge.id).work.body,submission)
 assert(data.tasks.find(t=>t.id===challenge.id).work.submitted)
 assert.match(await page.locator('#desk-rail h2').first().textContent(),/completed/i)
 await page.getByRole('button',{name:'← My writing',exact:true}).click()
 assert.equal(await page.locator('#st-body').inputValue(),newBody)
 // Both real practice destinations remain reachable via the same top menu.
 const menu=page.locator('#student-shell-nav .desk-menu').nth(2)
 await menu.locator('summary').click()
 await menu.getByRole('button',{name:'Skills',exact:true}).click()
 await page.locator('.skill-tile').first().waitFor()
 assert.equal(await page.locator('.skill-tile').count(),35)
 await page.locator('.skill-tile').first().click()
 await page.getByRole('button',{name:/^Set 1 · 10 questions/}).click()
 await page.locator('.line').first().waitFor()
 await menu.locator('summary').click()
 await menu.getByRole('button',{name:'Paragraphs',exact:true}).click()
 await page.locator('.paragraph-dashboard').waitFor()
 assert(await page.locator('.genre-tiles button').count()>0)
 // Back to the real latest draft, preserved across the activity change.
 await page.getByRole('button',{name:'Home',exact:true}).click()
 await page.locator('#st-body').waitFor()
 assert.equal(await page.locator('#st-body').inputValue(),newBody)
 for(const [width,height] of [[1024,768],[390,844]]){
  await page.setViewportSize({width,height})
  assert(await page.locator('#st-body').isVisible())
  assert(await page.locator('#desk-room-button').isVisible())
  const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}))
  assert(size.scroll<=size.width,'Desk should not overflow horizontally: '+JSON.stringify(size))
 }
 await page.goto(app.origin+'/?desk=0')
 await page.locator('.hub-layout').waitFor()
 assert.equal(await page.locator('body.desk-enabled').count(),0)
 // Desk flag never affects the teacher portal.
 await page.context().addCookies([{name:'lab',value:tokens[0],url:app.origin}])
 await page.goto(app.origin+'/?desk=1')
 await page.locator('body.desk-enabled').count().then(n=>assert.equal(n,0))
 await page.getByText('Students',{exact:true}).first().waitFor()
 assert.deepEqual(errors,[])
 console.log('Desk integration passed: real draft resume/save, focus, locked rooms, challenge annotation and submission, skills/paragraph menus, viewport widths, classic fallback, admin isolation.')
}finally{if(browser)await browser.close();await app.close()}
