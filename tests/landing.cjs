const readFrontendSource=require('../backend/frontend-sources.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {createSimulation,paint,W,H}=require('../backend/landing.js')
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const clean=createSimulation(rng(19)),disturbed=createSimulation(rng(19))
assert.equal(clean.pages.length,17)
const start=clean.pages.map(p=>[p.x,p.y])
for(let i=0;i<120;i++){clean.step(1/60);disturbed.step(1/60,{active:true,x:disturbed.pages[0].x-22,y:disturbed.pages[0].y-20})}
assert.ok(clean.pages.some((p,i)=>Math.hypot(p.x-start[i][0],p.y-start[i][1])>25),'Paper orbits should move')
assert.ok(Math.hypot(disturbed.pages[0].ox,disturbed.pages[0].oy)>10,'A pointer must repel paper')
for(let i=0;i<720;i++){clean.step(1/60);disturbed.step(1/60)}
assert.ok(disturbed.pages.every(p=>Math.hypot(p.ox,p.oy)<1),'The papers return to their independent orbits')
assert.ok(disturbed.pages.every(p=>[p.x,p.y,p.z,p.roll].every(Number.isFinite)))
assert.equal(W,1672);assert.equal(H,941)
// Check the individual effects through a deterministic minute of animation.
const weather=createSimulation(rng(31)),e=weather.effects
let moved=false,paused=false,popped=false,reborn=false,rained=false
let lastX=e.roach.x,lastAge=e.bubbles[0].age,lastDrop=e.rain[0].y
for(let i=0;i<3600;i++){
 weather.step(1/60)
 assert.ok(e.roach.x>=345&&e.roach.x<=1340&&e.roach.y>=609&&e.roach.y<=615,'Roach stays on the desktop')
 moved||=Math.abs(e.roach.x-lastX)>1;paused||=e.roach.x===lastX
 for(const b of e.bubbles)if(b.age>(556-b.popY)/b.rise)popped=true
 reborn||=lastAge>0&&e.bubbles[0].age<0
 rained||=e.rain[0].y>lastDrop
 lastX=e.roach.x;lastAge=e.bubbles[0].age;lastDrop=e.rain[0].y
}
assert.ok(moved&&paused&&popped&&reborn&&rained)
assert.ok(!Object.hasOwn(e,"lamp"),"No changing lamp state")
assert.equal(e.sparks.length,17);assert.equal(e.smoke.length,32)
// Confirm the canvas renderer draws every effect and the reduced-motion fallback.
const gradients=()=>({addColorStop(){}}),calls={clear:0,fill:0,radial:0}
let lampStops=[]
const ctx=new Proxy({clearRect(){calls.clear++},fill(){calls.fill++},createRadialGradient(){calls.radial++;return calls.radial===1?{addColorStop(offset,color){lampStops.push([offset,color])}}:gradients()},createLinearGradient:gradients},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true}})
paint(ctx,clean);assert.ok(calls.fill>17);assert.equal(calls.radial,1+32+17);assert.equal(calls.clear,1)
const steadyLamp=lampStops.slice()
assert.deepEqual(steadyLamp,[[0,'rgba(255,221,157,.78)'],[.24,'rgba(255,193,104,.35)'],[1,'rgba(255,170,75,0)']],'Double-strength local lamp glow')
for(let i=0;i<300;i++)clean.step(1/60)
calls.radial=0;calls.fill=0;lampStops=[];paint(ctx,clean,true);assert.equal(calls.radial,1);assert.equal(calls.fill,17)
assert.deepEqual(lampStops,steadyLamp,'Lamp intensity is constant, even with reduced motion')
const root=path.join(__dirname,'..'),landing=fs.readFileSync(path.join(root,'backend/landing.html'),'utf8')
assert.match(landing,/href="\/\?account=1&amp;mode=join"/)
assert.match(landing,/href="\/\?account=1&amp;mode=forgot"/)
assert.match(landing,/<form class="landing-login" method="post" action="\/api\/login">/)
assert.match(landing,/name="username"[^>]*autocomplete="username"/)
assert.match(landing,/name="password"[^>]*autocomplete="current-password"/)
assert.match(landing,/type="button" aria-label="Show password"/)
assert.match(landing,/role="status" aria-live="polite"/)
assert.match(landing,/prefers-reduced-motion/)
assert.match(landing,/<aside class="landing-lore" aria-label="The lore of the Bobblewicks" tabindex="0">/)
assert.match(landing,/High on a mountain, in a valley of even taller mountains, live the Bobblewicks/)
assert.match(landing,/Deep within the mountain lies a rather extraordinary place known as the bobblab/)
assert.match(landing,/\.landing-lore\{[^}]*overflow-y:auto[^}]*scrollbar-width:none/)
assert.match(landing,/\.landing-lore::-webkit-scrollbar\{[^}]*display:none[^}]*width:0[^}]*height:0/)
assert.doesNotMatch(landing,/\.landing-lore:hover[^}]*scrollbar-color/)
assert.match(landing,/\.landing-lore\{[^}]*background:transparent;[^}]*border:0/)
assert.match(landing,/touch-action:none/)
assert.match(landing,/\.lab-scene\{[^}]*filter:brightness\(\.77\)/)
assert.doesNotMatch(landing,/\.landing-(?:brand|actions)\{[^}]*filter:brightness/)
const legacy=landing.match(/<script>(.*?)<\/script>/s)[1]
for(const kind of ['activate','reset']){
 const hash='#'+kind+'='+'a'.repeat(64);let target=''
 vm.runInNewContext(legacy,{location:{hash,replace:u=>{target=u}}})
 assert.equal(target,'/?account=1'+hash)
}
// Exercise the inline form handler without a browser, including real endpoint wiring,
// duplicate submit protection, password visibility, and safe plain-text status output.
async function checkLogin(){
 const scripts=[...landing.matchAll(/<script>(.*?)<\/script>/gs)],script=scripts[1][1]
 const handlers={},attrs={},pw={value:'Test-password-123',type:'password'},name={value:'Sample Writer'}
 const toggle={addEventListener:(event,fn)=>handlers.toggle=fn,setAttribute:(k,v)=>attrs[k]=v},submit={},status={dataset:{}},resend={hidden:true}
 const form={elements:{username:name,password:pw},querySelector:s=>s==='.password-toggle'?toggle:submit,addEventListener:(event,fn)=>handlers.submit=fn}
 let response={ok:false,json:async()=>({error:'Check your username and password.',code:'invalid'})},calls=[],redirect=''
 const context={document:{querySelector:s=>s==='.landing-login'?form:s==='.resend-activation'?resend:status},location:{replace:u=>{redirect=u}},fetch:async(url,options)=>{calls.push({url,options});return response}}
 vm.runInNewContext(script,context)
 handlers.toggle();assert.equal(pw.type,'text');assert.equal(attrs['aria-pressed'],'true')
 const event={preventDefault(){}}
 const pending=handlers.submit(event);assert.equal(submit.disabled,true);await handlers.submit(event);await pending
 assert.equal(calls.length,1);assert.equal(calls[0].url,'/api/login');assert.equal(calls[0].options.method,'POST')
 assert.deepEqual(JSON.parse(calls[0].options.body),{username:name.value,password:pw.value})
 assert.equal(pw.type,'password');assert.equal(attrs['aria-pressed'],'false');assert.equal(status.textContent,'Check your username and password.');assert.equal(submit.disabled,false);assert.equal(redirect,'')
 response={ok:false,json:async()=>({error:'Your account has been paused. Please contact Admin.',code:'account_paused'})}
 await handlers.submit(event);assert.equal(status.dataset.kind,'account_paused');assert.equal(redirect,'')
 response={ok:false,json:async()=>({error:'Please wait for Admin to approve your account.',code:'account_pending'})}
 await handlers.submit(event);assert.equal(status.dataset.kind,'account_pending');assert.equal(resend.hidden,false)
 context.fetch=async()=>{throw Error('offline')};await handlers.submit(event);assert.equal(status.textContent,'Connection failed. Please try again.');assert.equal(submit.disabled,false);assert.equal(resend.hidden,true)
 context.fetch=async()=>({ok:true,json:async()=>({})});await handlers.submit(event);assert.equal(redirect,'/')
 console.log('Front-page login: existing JSON endpoint, duplicate submission, password masking, paused/pending/invalid errors, connection failure and successful redirect passed.')
}
checkLogin().catch(error=>{console.error(error);process.exitCode=1})
// All public/account/dashboard brand surfaces share the same transparent logo.
for(const name of ['backend/landing.html','backend/login.html','backend/community.js','backend/desk.js','index.html']){
 const source=readFrontendSource(path.join(root,name),'utf8')
 assert.ok(source.includes('/assets/bobblab-brand-v1.png'),name)
 assert.ok(source.includes('alt="bobblab — Imaginations running wild."'),name)
 assert.ok(!source.includes('/assets/scribblab-brand-v1.png'),name)
 assert.ok(!source.includes('ss-brand-tagline'),name)
}
assert.doesNotMatch(landing,/<span>Imaginations running wild\.<\/span>/)
for(const [name,w,h] of [['brand',768,256],['icon',64,64]]){
 const png=fs.readFileSync(path.join(root,'backend/'+(name==='brand'?'bobblab-brand-v1':'scribblab-icon-v2')+'.png'))
 assert.equal(png.toString('ascii',1,4),'PNG')
 assert.equal(png.readUInt32BE(16),w);assert.equal(png.readUInt32BE(20),h)
 assert.ok(png.length<350000)
 assert.equal(png[25],6,'Transparent PNG must have an alpha channel')
}
const favicon=fs.readFileSync(path.join(root,'backend/scribblab-favicon-v2.ico'))
assert.equal(favicon.readUInt16LE(2),1)
assert.equal(favicon.readUInt16LE(4),4)
const asset=fs.readFileSync(path.join(root,'backend/landing-lab-v1.webp'))
assert.ok(asset.length<350000);assert.equal(asset.toString('ascii',8,12),'WEBP')
console.log('Landing: independent animation, pointer disruption and recovery, steady 70%-of-peak scene lighting, scurrying roach, rising bubbles, swirling lights, thicker smoke and moving rain, static reduced-motion fallback, legacy account links and image size passed.')
