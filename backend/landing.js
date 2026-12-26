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
   return pages;
  }
  step(0);
  return {pages,step,get time(){return time}};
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
 function paint(ctx,simulation,reduced=false){
  const time=simulation.time;
  ctx.clearRect(0,0,W,H);
  // Warm, very slow breathing light directly over the illustrated bulb.
  const pulse=.68+.32*Math.sin(time*1.14);
  ctx.save();ctx.translate(665,375);ctx.scale(1,.73);
  const glow=ctx.createRadialGradient(0,0,1,0,0,132);
  glow.addColorStop(0,'rgba(255,221,157,'+(.19+.12*pulse)+')');
  glow.addColorStop(.2,'rgba(255,193,104,'+(.09+.08*pulse)+')');
  glow.addColorStop(1,'rgba(255,170,75,0)');
  ctx.fillStyle=glow;ctx.fillRect(-132,-132,264,264);ctx.restore();
  // Mist exits the open neck of the tallest flask around (1113,320).
  if(!reduced)for(let i=0;i<19;i++){
   const life=(time*.18+i/19)%1, x=1113+Math.sin(life*6.1+i*.59)*life*37+life*28;
   const y=319-life*170, r=5+life*34, opacity=Math.sin(life*Math.PI)*.12;
   ctx.save();ctx.translate(x,y);ctx.scale(1,.73);
   const mist=ctx.createRadialGradient(0,0,0,0,0,r);
   mist.addColorStop(0,'rgba(208,221,232,'+opacity+')');mist.addColorStop(.45,'rgba(191,205,217,'+opacity*.43+')');mist.addColorStop(1,'rgba(172,186,209,0)');
   ctx.fillStyle=mist;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
  }
  for(const page of simulation.pages.slice().sort((a,b)=>a.z-b.z))drawPage(ctx,page,time);
 }
 function mount(){
  const canvas=document.querySelector('.lab-animation'),scene=document.querySelector('.lab-scene');
  if(!canvas||!scene)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const simulation=createSimulation(),pointer={active:false,x:0,y:0},motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,last=0;
  function render(){paint(ctx,simulation,motion.matches)}
  function resize(){
   const bounds=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,1.65);
   canvas.width=Math.max(1,Math.round(bounds.width*ratio));canvas.height=Math.max(1,Math.round(bounds.height*ratio));
   ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);render();
  }
  function tick(now){
   frame=0;if(document.hidden||motion.matches)return;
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
 if(typeof document!=='undefined')mount();
})();
