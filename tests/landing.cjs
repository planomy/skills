const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {createSimulation,paint,sceneBrightness,W,H}=require('../backend/landing.js')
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
let lampMin=1,lampMax=0,moved=false,paused=false,popped=false,reborn=false,rained=false
let lastX=e.roach.x,lastAge=e.bubbles[0].age,lastDrop=e.rain[0].y
const before=e.lamp.level
let minBrightness=1,maxBrightness=0,lastBrightness=sceneBrightness(before)
let fastestChange=0,dimStart=0,wasDim=false,steadyFrames=0
const dipStarts=[],dipDurations=[]
for(let i=0;i<3600;i++){
 weather.step(1/60)
 lampMin=Math.min(lampMin,e.lamp.level);lampMax=Math.max(lampMax,e.lamp.level)
 const brightness=sceneBrightness(e.lamp.level)
 minBrightness=Math.min(minBrightness,brightness);maxBrightness=Math.max(maxBrightness,brightness)
 fastestChange=Math.max(fastestChange,Math.abs(brightness-lastBrightness))
 if(Math.abs(brightness-lastBrightness)<.001)steadyFrames++
 if(e.lamp.dim&&!wasDim){dimStart=weather.time;dipStarts.push(dimStart)}
 if(!e.lamp.dim&&wasDim)dipDurations.push(weather.time-dimStart)
 wasDim=e.lamp.dim
 lastBrightness=brightness
 assert.ok(e.roach.x>=345&&e.roach.x<=1340&&e.roach.y>=609&&e.roach.y<=615,'Roach stays on the desktop')
 moved||=Math.abs(e.roach.x-lastX)>1;paused||=e.roach.x===lastX
 for(const b of e.bubbles)if(b.age>(556-b.popY)/b.rise)popped=true
 reborn||=lastAge>0&&e.bubbles[0].age<0
 rained||=e.rain[0].y>lastDrop
 lastX=e.roach.x;lastAge=e.bubbles[0].age;lastDrop=e.rain[0].y
}
assert.ok(lampMin<.65&&lampMax>.85&&lampMin>=.34&&lampMax<=1&&e.lamp.level!==before)
assert.ok(moved&&paused&&popped&&reborn&&rained)
assert.ok(minBrightness<.53&&maxBrightness>.96&&maxBrightness/minBrightness>1.8,'The whole scene must visibly darken and recover')
// Unlike the previous pulse, the change occurs within a few frames, with a
// short unpredictable dip and long steady intervals. Limit rapid repetitions.
assert.ok(fastestChange>.20,'Electrical flicker must change exposure rapidly')
assert.ok(steadyFrames>1800,'Lamp should be steady for most of the minute')
assert.ok(dipDurations.length>8&&dipDurations.every(t=>t>=.099&&t<.23),'Dropouts must last roughly a tenth or two of a second')
assert.ok(new Set(dipDurations.map(t=>Math.round(t*60))).size>2,'Dropouts have random durations')
assert.ok(dipStarts.some((t,i)=>i>0&&t-dipStarts[i-1]<.8),'Occasional close double sputters')
assert.ok(dipStarts.some((t,i)=>i>0&&t-dipStarts[i-1]>2),'Long steady intervals')
for(let i=2;i<dipStarts.length;i++)assert.ok(dipStarts[i]-dipStarts[i-2]>1,'No more than two high-contrast dips in any second')
assert.equal(sceneBrightness(.34,true),.82)
assert.equal(sceneBrightness(1,true),.82)
assert.equal(e.sparks.length,17);assert.equal(e.smoke.length,32)
// Confirm the canvas renderer draws every effect and the reduced-motion fallback.
const gradients=()=>({addColorStop(){}}),calls={clear:0,fill:0,radial:0}
const ctx=new Proxy({clearRect(){calls.clear++},fill(){calls.fill++},createRadialGradient(){calls.radial++;return gradients()},createLinearGradient:gradients},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true}})
paint(ctx,clean);assert.ok(calls.fill>17);assert.equal(calls.radial,1+32+17);assert.equal(calls.clear,1)
calls.radial=0;calls.fill=0;paint(ctx,clean,true);assert.equal(calls.radial,1);assert.equal(calls.fill,17)
const root=path.join(__dirname,'..'),landing=fs.readFileSync(path.join(root,'backend/landing.html'),'utf8')
assert.match(landing,/href="\/\?account=1&amp;mode=join"/)
assert.match(landing,/href="\/\?account=1"/)
assert.match(landing,/prefers-reduced-motion/)
assert.match(landing,/touch-action:none/)
assert.match(landing,/\.lab-scene\{[^}]*filter:brightness\(var\(--lab-brightness,\.82\)\)/)
assert.doesNotMatch(landing,/\.landing-(?:brand|actions)\{[^}]*filter:brightness/)
const legacy=landing.match(/<script>(.*?)<\/script>/s)[1]
for(const kind of ['activate','reset']){
 const hash='#'+kind+'='+'a'.repeat(64);let target=''
 vm.runInNewContext(legacy,{location:{hash,replace:u=>{target=u}}})
 assert.equal(target,'/?account=1'+hash)
}
// All public/account/dashboard brand surfaces share the same transparent logo.
for(const name of ['backend/landing.html','backend/login.html','backend/community.js','index.html']){
 const source=fs.readFileSync(path.join(root,name),'utf8')
 assert.ok(source.includes('/assets/scribblab-brand-v2.png'),name)
 assert.ok(source.includes('alt="scribblab — Imaginations running wild."'),name)
 assert.ok(!source.includes('/assets/scribblab-brand-v1.png'),name)
 assert.ok(!source.includes('ss-brand-tagline'),name)
}
assert.doesNotMatch(landing,/<span>Imaginations running wild\.<\/span>/)
for(const [name,w,h] of [['brand',768,256],['icon',64,64]]){
 const png=fs.readFileSync(path.join(root,'backend/scribblab-'+name+'-v2.png'))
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
console.log('Landing: independent animation, pointer disruption and recovery, lamp flicker and scene-wide exposure, scurrying roach, rising bubbles, swirling lights, thicker smoke and moving rain, static reduced-motion fallback, legacy account links and image size passed.')
