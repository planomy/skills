/* The writing laboratory. All motion is local; no video, sound, tracking or network loop. */
(function(){
 'use strict';
 const W=1672,H=941,TAU=Math.PI*2,COUNT=17;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function createSimulation(random=Math.random){
  const pages=Array.from({length:COUNT},(_,i)=>({
   phase:i*TAU/COUNT+(random()-.5)*.27,
   speed:.23+random()*.13,
   drift:random()*TAU,
   rx:540+random()*155,ry:218+random()*60,
   size:112+random()*49,shape:random(),tilt:(random()-.5)*1.4,
   ox:0,oy:0,vx:0,vy:0,x:0,y:0,z:0,angle:0,roll:0,
   lines:Array.from({length:15},()=>.48+random()*.47)
  }));
  const effects=createEffects(random);
  let time=0;
  function step(dt,pointer=null){
   dt=clamp(dt,0,.05);time+=dt;
   for(const p of pages){
    p.angle=p.phase+time*p.speed+.10*Math.sin(time*.48+p.drift);
    const z=(Math.sin(p.angle)+1)/2;
    const baseX=W/2+Math.cos(p.angle)*p.rx+Math.sin(time*.77+p.drift)*25;
    const baseY=467+Math.sin(p.angle)*p.ry+Math.cos(time*.85+p.drift)*22;
    if(pointer&&pointer.active&&dt>0){
     const dx=baseX+p.ox-pointer.x,dy=baseY+p.oy-pointer.y,d=Math.hypot(dx,dy);
     const radius=205;
     if(d<radius){
      const angle=d>1?Math.atan2(dy,dx):p.angle;
      const force=1800*Math.pow(1-d/radius,1.35);
      p.vx+=Math.cos(angle)*force*dt;p.vy+=Math.sin(angle)*force*dt;
     }
    }
    // A damped spring guides the disrupted paper back into its orbit.
    p.vx=(p.vx-p.ox*2.9*dt)*Math.exp(-2.05*dt);
    p.vy=(p.vy-p.oy*2.9*dt)*Math.exp(-2.05*dt);
    p.ox=clamp(p.ox+p.vx*dt,-250,250);p.oy=clamp(p.oy+p.vy*dt,-170,170);
    p.x=baseX+p.ox;p.y=baseY+p.oy;p.z=z;
    p.roll=p.angle+Math.PI*.4+p.tilt+.52*Math.sin(time*1.35+p.drift)+clamp(p.vx/400,-.63,.63);
   }
   updateEffects(effects,dt,random);
   return pages;
  }
  step(0);
  return {pages,effects,step,get time(){return time}};
 }
 function drawPage(ctx,p,time){
  const z=p.z,scale=.45+z*.92, w=p.size*scale,h=w*(1.16+p.shape*.15);
  // Every sheet has its own perspective, curl and ink pattern.
  const flip=.50+.50*Math.abs(Math.sin(p.angle*1.5+time*.4+p.drift));
  const curl=Math.sin(time*1.55+p.drift)*h*.12,shade=0.37+z*.63;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.roll);
  ctx.scale(flip,.72+.23*Math.abs(Math.cos(p.angle+p.drift)));
  ctx.globalAlpha=.76+z*.22;
  ctx.beginPath();ctx.moveTo(-w*.48,-h*.49+curl);
  ctx.quadraticCurveTo(-w*.02,-h*.41-curl,w*.49,-h*.5);
  ctx.quadraticCurveTo(w*.43,h*.08,w*.47,h*.48-curl);
  ctx.quadraticCurveTo(-w*.05,h*.4+curl,-w*.51,h*.5);
  ctx.quadraticCurveTo(-w*.43,0,-w*.48,-h*.49+curl);ctx.closePath();
  const paper=ctx.createLinearGradient(-w/2,-h/2,w/2,h/2);
  paper.addColorStop(0,`rgb(${Math.round(170*shade)},${Math.round(148*shade)},${Math.round(118*shade)})`);
  paper.addColorStop(.46,`rgb(${Math.round(211*shade)},${Math.round(193*shade)},${Math.round(158*shade)})`);
  paper.addColorStop(1,`rgb(${Math.round(137*shade)},${Math.round(117*shade)},${Math.round(91*shade)})`);
  ctx.fillStyle=paper;ctx.fill();ctx.lineWidth=.75;ctx.strokeStyle='rgba(26,20,17,.8)';ctx.stroke();ctx.clip();
  // Broken dark ink strokes suggest manuscript writing without fake readable words.
  ctx.strokeStyle='rgba(38,28,23,.57)';ctx.lineWidth=Math.max(.45,w*.006);
  for(let j=0;j<p.lines.length;j++){
   const yy=-h*.34+j*h*.045,len=w*.73*p.lines[j],xx=-w*.36;
   ctx.beginPath();
   for(let k=0;k<15;k++){
    const start=xx+k*len/15,end=start+len/15*(.53+.25*Math.sin(k*1.8+j));
    const jitter=Math.sin(k*2.1+j*1.75+p.drift)*h*.004;
    ctx.moveTo(start,yy+jitter);ctx.lineTo(end,yy+jitter+h*.002);
   }
   ctx.stroke();
  }
  ctx.strokeStyle='rgba(35,25,17,.16)';ctx.lineWidth=.65;
  for(let k=0;k<17;k++){
   const yy=h*.32+k*h*.011;
   ctx.beginPath();ctx.moveTo(w*.28,yy);ctx.lineTo(w*.58,yy-h*.12);ctx.stroke();
  }
  ctx.restore();
 }
 // All coordinates are registered to the 1672 × 941 illustrated background.
 function createEffects(random){
  return {
   roach:{x:600,y:612,dir:1,distance:0,wait:1.1,speed:125,phase:0},
   bubbles:Array.from({length:8},(_,i)=>({age:-i*.49,x:(random()-.5)*2,size:2+random()*3.2,rise:17+random()*14,popY:502+random()*24})),
   sparks:Array.from({length:17},()=>({phase:random()*TAU,radius:9+random()*25,speed:.65+random()*.85,size:1+random()*1.35,drift:random()*TAU})),
   rain:Array.from({length:64},()=>({x:1225+random()*275,y:80+random()*350,speed:30+random()*105,length:8+random()*22,alpha:.13+random()*.23})),
   smoke:Array.from({length:32},(_,i)=>({phase:i/32,drift:random()*TAU,scale:.75+random()*.5}))
  };
 }
 function updateEffects(e,dt,random){
  if(dt<=0)return;
  const r=e.roach;
  if(r.distance>0){
   const d=Math.min(r.distance,r.speed*dt);
   r.x+=d*r.dir;r.phase+=d*.29;r.distance-=d;
   r.y=612+Math.sin(r.x*.026)*2.8;
   if(r.x<345||r.x>1340||r.distance<=0){
    r.x=clamp(r.x,345,1340);r.distance=0;r.wait=.35+random()*2;
   }
  }else if((r.wait-=dt)<=0){
   r.dir=r.x<490?1:r.x>1195?-1:random()<.24?-r.dir:r.dir;
   r.distance=85+random()*245;r.speed=105+random()*115;
  }
  for(const b of e.bubbles){
   b.age+=dt;
   const rise=(556-b.popY)/b.rise;
   if(b.age>rise+.24){
    b.age=-.15-random()*1.5;b.x=(random()-.5)*2;b.size=2+random()*3.2;b.rise=17+random()*14;b.popY=502+random()*24;
   }
  }
  for(const d of e.rain){
   d.y+=d.speed*dt;
   if(d.y>435){d.y=55-random()*60;d.x=1225+random()*275;}
  }
 }
 // Pane outlines traced from the glass; the wooden mullions must remain in front.
 const PANES=[
  [[85,158],[109,145],[109,178],[85,191]],[[85,202],[109,189],[109,250],[85,261]],[[85,273],[109,263],[109,298],[85,307]],[[85,320],[109,311],[109,365],[85,373]],
  [[122,95],[153,78],[153,144],[122,161]],[[122,174],[153,158],[153,234],[122,248]],[[122,260],[153,248],[153,292],[122,305]],[[122,317],[153,305],[153,354],[122,363]],
  [[166,73],[204,52],[204,122],[166,137]],[[166,150],[204,132],[204,217],[166,232]],[[166,245],[204,230],[204,274],[166,289]],[[166,302],[204,285],[204,342],[166,353]],
  [[217,45],[234,40],[234,106],[217,114]],[[217,126],[234,118],[234,206],[217,213]],[[217,225],[234,218],[234,263],[217,271]],[[217,284],[234,277],[234,331],[217,338]],
  [[265,28],[288,24],[288,80],[265,90]],[[265,103],[288,91],[288,170],[265,183]],[[265,198],[288,185],[288,226],[265,239]],[[265,253],[288,240],[288,323],[265,332]],
  [[324,36],[352,17],[352,48],[324,64]],[[324,79],[352,63],[352,147],[324,159]],[[324,176],[352,163],[352,215],[324,230]],[[324,244],[352,230],[352,306],[324,316]]
 ];
 function drawWindow(ctx,e,time){
  ctx.save();ctx.translate(1150,55);ctx.beginPath();
  for(const pane of PANES){ctx.moveTo(...pane[0]);for(const p of pane.slice(1))ctx.lineTo(...p);ctx.closePath();}
  ctx.clip();
  // Two bare branch silhouettes sway slowly in the wind beyond the glass.
  for(let j=0;j<2;j++){
   const sway=Math.sin(time*1.12+j*1.7)*.075+Math.sin(time*.47+j)*.04;
   ctx.save();ctx.translate(j?330:244,j?365:350);ctx.rotate(sway);
   ctx.strokeStyle='rgba(5,12,23,.73)';ctx.lineCap='round';ctx.lineJoin='round';
   ctx.lineWidth=j?5:7;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-27,-76,-69,-149);ctx.quadraticCurveTo(-91,-195,-132,-241);ctx.stroke();
   for(let k=0;k<5;k++){
    const x=-13-k*20,y=-39-k*38,side=k%2===0?-1:1;
    ctx.lineWidth=3.7-k*.42;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+side*22,y-16,x+side*(45-k*4),y-37);ctx.stroke();
    ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(x+side*22,y-18);ctx.lineTo(x+side*16,y-35);ctx.moveTo(x+side*31,y-26);ctx.lineTo(x+side*43,y-22);ctx.stroke();
   }
   ctx.restore();
  }
  // Delicate rain streaks slide down individual panes without crossing the frame.
  ctx.lineCap='round';
  for(const d of e.rain){
   const x=d.x-1150,y=d.y-55;
   ctx.strokeStyle='rgba(153,181,202,'+d.alpha*.78+')';ctx.lineWidth=.9;
   ctx.beginPath();ctx.moveTo(x+1,y-d.length);ctx.quadraticCurveTo(x-1,y-d.length*.4,x,y);ctx.stroke();
   ctx.fillStyle='rgba(189,211,226,'+d.alpha+')';ctx.beginPath();ctx.ellipse(x,y,.85,2.3,0,0,TAU);ctx.fill();
  }
  ctx.restore();
 }
 // Fixed lamp glow; the scene has a constant exposure in landing.html.
 function drawLamp(ctx){
  ctx.save();ctx.translate(665,375);ctx.scale(1,.78);
  const glow=ctx.createRadialGradient(0,0,1,0,0,172);
  glow.addColorStop(0,'rgba(255,221,157,.78)');
  glow.addColorStop(.24,'rgba(255,193,104,.35)');
  glow.addColorStop(1,'rgba(255,170,75,0)');
  ctx.fillStyle=glow;ctx.fillRect(-172,-172,344,344);ctx.restore();
 }
 function drawSmoke(ctx,e,time){
  for(const s of e.smoke){
   const life=(time*.20+s.phase)%1;
   const x=1113+Math.sin(life*6.3+s.drift)*life*28+Math.sin(time*.55+life*5)*life*30+life*24;
   const y=319-life*185,r=(6+life*42)*s.scale,opacity=(.22+.78*Math.sin(life*Math.PI))*.19*Math.min(1,(1-life)*8);
   ctx.save();ctx.translate(x,y);ctx.scale(1,.75);
   const mist=ctx.createRadialGradient(0,0,0,0,0,r);
   mist.addColorStop(0,'rgba(202,216,229,'+opacity+')');mist.addColorStop(.38,'rgba(183,202,217,'+opacity*.52+')');mist.addColorStop(1,'rgba(172,186,209,0)');
   ctx.fillStyle=mist;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
  }
 }
 function drawFlasks(ctx,e,time){
  // The glass itself masks the swirling lights; nothing spills over its rim.
  ctx.save();ctx.beginPath();ctx.ellipse(1115,515,38,38,0,0,TAU);ctx.clip();
  for(const s of e.sparks){
   const a=s.phase+time*s.speed, x=1115+Math.cos(a)*s.radius,y=515+Math.sin(a)*s.radius*.7+Math.sin(time*1.1+s.drift)*5;
   const strength=.44+.56*(Math.sin(a)+1)/2,r=5+s.size*2.8;
   const g=ctx.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,'rgba(178,235,224,'+strength*.8+')');g.addColorStop(.22,'rgba(104,198,183,'+strength*.44+')');g.addColorStop(1,'rgba(77,171,164,0)');
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
   ctx.fillStyle='rgba(204,248,230,'+strength*.85+')';ctx.beginPath();ctx.arc(x,y,s.size*.62,0,TAU);ctx.fill();
  }
  ctx.restore();
  // Conical flask: bubbles begin in the amber liquid, rise, then pop at different heights.
  ctx.save();ctx.beginPath();ctx.moveTo(1030,443);ctx.lineTo(1045,443);ctx.lineTo(1045,468);ctx.lineTo(1072,551);ctx.quadraticCurveTo(1080,569,1050,567);ctx.lineTo(1024,567);ctx.quadraticCurveTo(1000,570,1005,551);ctx.lineTo(1030,468);ctx.closePath();ctx.clip();
  for(const b of e.bubbles){
   if(b.age<0)continue;
   const y=Math.max(b.popY,556-b.age*b.rise),popAge=b.age-(556-b.popY)/b.rise;
   const room=clamp((y-468)*.31,4,24),x=1037+b.x*room+Math.sin(b.age*3+b.x*6)*1.6;
   ctx.strokeStyle='rgba(249,208,145,'+(popAge>0?.75*Math.max(0,1-popAge/.24):.66)+')';ctx.lineWidth=1.15;
   if(popAge>0){
    const r=b.size+popAge*30;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
    for(let j=0;j<3;j++){const a=j*TAU/3+b.x;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.lineTo(x+Math.cos(a)*(r+2),y+Math.sin(a)*(r+2));ctx.stroke();}
   }else{
    ctx.beginPath();ctx.arc(x,y,b.size,0,TAU);ctx.stroke();
    ctx.fillStyle='rgba(255,237,190,.72)';ctx.beginPath();ctx.arc(x-b.size*.32,y-b.size*.55,.85,0,TAU);ctx.fill();
   }
  }
  ctx.restore();
 }
 function drawRoach(ctx,r,time){
  // Small ink-rendered insect, with six articulated legs and two twitching antennae.
  ctx.save();ctx.translate(r.x,r.y);ctx.scale(r.dir*1.15,1.1);
  ctx.fillStyle='rgba(0,0,0,.5)';ctx.beginPath();ctx.ellipse(0,3,14,4,0,0,TAU);ctx.fill();
  ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=1.15;ctx.strokeStyle='#31251b';
  for(let side of [-1,1])for(let i=0;i<3;i++){
   const x=5-i*6,w=r.distance>0?Math.sin(r.phase+i*2.1+(side===1?Math.PI:0))*3.8:0;
   ctx.beginPath();ctx.moveTo(x,side*2);ctx.lineTo(x+w-2,side*6);ctx.lineTo(x-w-5,side*9);ctx.stroke();
  }
  ctx.fillStyle='#241a14';ctx.strokeStyle='#68503a';ctx.lineWidth=.8;
  ctx.beginPath();ctx.ellipse(-2,0,11,4.6,0,0,TAU);ctx.fill();ctx.stroke();
  ctx.fillStyle='#35251a';ctx.beginPath();ctx.ellipse(6,0,4.3,3.7,0,0,TAU);ctx.fill();
  ctx.strokeStyle='#886a46';ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(-12,0);ctx.quadraticCurveTo(-2,-1,5,0);ctx.stroke();
  ctx.strokeStyle='#564130';ctx.lineWidth=.9;
  for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(8,side*1.7);ctx.quadraticCurveTo(19,side*(5+Math.sin(time*8+side)*2),24,side*(9+Math.sin(time*5+side)*3));ctx.stroke();}
  ctx.restore();
 }
 function paint(ctx,simulation,reduced=false){
  const {time,effects}=simulation;
  ctx.clearRect(0,0,W,H);
  if(!reduced)drawWindow(ctx,effects,time);
  drawLamp(ctx);
  if(!reduced){drawSmoke(ctx,effects,time);drawFlasks(ctx,effects,time);drawRoach(ctx,effects.roach,time);}
  for(const page of simulation.pages.slice().sort((a,b)=>a.z-b.z))drawPage(ctx,page,time);
 }
 // Let the lore drift by slowly without making the reader chase moving text.
 function mountLore(){
  const lore=document.querySelector('.landing-lore');if(!lore)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let delay=3500,manual=false,hover=false;
  lore.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hover=true});
  lore.addEventListener('pointerleave',()=>{hover=false});
  // A deliberate touch, wheel or keyboard interaction gives control to the reader.
  for(const event of ['pointerdown','wheel','keydown'])lore.addEventListener(event,()=>{manual=true},{passive:true});
  setInterval(()=>{
   if(manual||hover||motion.matches||document.hidden||lore.contains(document.activeElement))return;
   const end=lore.scrollHeight-lore.clientHeight;if(end<=0)return;
   if(delay>0){delay-=150;return}
   if(lore.scrollTop>=end-1){lore.scrollTop=0;delay=3500;return}
   lore.scrollTop=Math.min(end,lore.scrollTop+1);
   if(lore.scrollTop>=end-1)delay=6500;
  },150);
 }
 function mount(){
  const canvas=document.querySelector('.lab-animation'),scene=document.querySelector('.lab-scene');
  if(!canvas||!scene)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const simulation=createSimulation(),pointer={active:false,x:0,y:0},motion=matchMedia('(prefers-reduced-motion: reduce)'),touch=matchMedia('(pointer: coarse)');
  let frame=0,last=0;
  function render(){paint(ctx,simulation,motion.matches)}
  function resize(){
   const bounds=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2200000/Math.max(1,bounds.width*bounds.height)));
   canvas.width=Math.max(1,Math.round(bounds.width*ratio));canvas.height=Math.max(1,Math.round(bounds.height*ratio));
   ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);render();
  }
  function tick(now){
   frame=0;if(document.hidden||motion.matches)return;
   // Draw at 30 fps on touch devices, preserving the same simulation speed.
   // Keep the desktop's 60 fps experience and cap the canvas pixel budget.
   if(touch.matches&&last&&now-last<1000/30-2){frame=requestAnimationFrame(tick);return}
   const dt=last?Math.min((now-last)/1000,.05):0;last=now;
   simulation.step(dt,pointer);render();frame=requestAnimationFrame(tick);
  }
  function resume(){
   if(frame)cancelAnimationFrame(frame);frame=0;last=0;
   if(!document.hidden&&!motion.matches)frame=requestAnimationFrame(tick);
   else render();
  }
  function move(event){
   const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
   pointer.active=!motion.matches&&event.isPrimary!==false;
   pointer.x=(event.clientX-r.left)*W/r.width;pointer.y=(event.clientY-r.top)*H/r.height;
  }
  function clear(){pointer.active=false}
  canvas.addEventListener('pointermove',move,{passive:true});
  canvas.addEventListener('pointerdown',event=>{move(event);if(event.pointerType!=='mouse')try{canvas.setPointerCapture(event.pointerId)}catch{}},{passive:true});
  canvas.addEventListener('pointerleave',clear);canvas.addEventListener('pointercancel',clear);
  canvas.addEventListener('pointerup',event=>{if(event.pointerType!=='mouse')clear()});
  document.addEventListener('visibilitychange',()=>{clear();resume()});
  motion.addEventListener?.('change',()=>{clear();resume()});
  window.addEventListener('resize',resize,{passive:true});
  resize();resume();
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={createSimulation,paint,W,H};
 if(typeof document!=='undefined'){mountLore();mount()}
})();
