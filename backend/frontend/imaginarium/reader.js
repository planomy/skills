function deskReadKey(w){return w.real?'p:'+w.id:'s:'+discoverBooks.indexOf(w)}
function deskShelfReadKey(item){return item.kind==='public'?'p:'+item.work.id:'s:'+discoverBooks.indexOf(item.work)}
async function deskRead(id,sample=false){
 if(!await deskLeave())return;
 deskReaderQueue=deskShelfPool().map(deskShelfReadKey);
 await deskOpenReaderKey((sample?'s:':'p:')+id)
}
async function deskOpenReaderKey(key){
 const sample=key.startsWith('s:'),id=Number(key.slice(2));
 if(mode==='discover'){
  const idx=sample?id:discoverBooks.findIndex(w=>w.real&&w.id===id);
  if(idx>=0&&discoverBooks[idx])return discoverRead(idx)
 }
 if(sample){await openDiscover(null,null,'all',true);if(mode==='discover'&&deskReaderQueue)return discoverRead(id)}
 else await openDiscover(id,null,'all',true)
}
function deskReaderOrder(i){
 const current=discoverBooks[i],key=deskReadKey(current),queue=deskReaderQueue||discoverMatches().map(deskReadKey);
 return queue.includes(key)?queue:[key,...queue]
}
function deskReaderToolbar(i,back){
 const queue=deskReaderOrder(i),position=queue.indexOf(deskReadKey(discoverBooks[i])),fromShelf=!!deskReaderQueue,loading=!!discoverBooks[i].readerLoading;
 return '<div class=desk-reader-toolbar>'+(fromShelf?'<button type=button onclick="deskCloseReader()">← Imaginarium</button>':back)+'<div class=desk-reader-arrows><button type=button aria-label="Previous story" title="Previous story" onclick="deskReaderStep(-1)" '+(loading||position<=0?'disabled':'')+'>‹</button><span>'+Number(position+1)+' / '+queue.length+'</span><button type=button aria-label="Next story" title="Next story" onclick="deskReaderStep(1)" '+(loading||position>=queue.length-1?'disabled':'')+'>›</button></div><button class=desk-reader-close type=button aria-label="Close story" title="Close story" onclick="deskCloseReader()">×</button></div>'
}
async function deskReaderStep(direction){
 const i=discoverState.book;if(i===null||!discoverBooks[i]||discoverBooks[i].readerLoading)return;
 const queue=deskReaderOrder(i),position=queue.indexOf(deskReadKey(discoverBooks[i])),next=queue[position+direction];
 if(next)await deskOpenReaderKey(next)
}
async function deskCloseReader(){
 if(deskReaderQueue){deskReaderQueue=null;discoverState.book=null;await deskOpenHome()}
 else discoverBack()
}
function deskRefreshRail(){
 const r=document.getElementById('desk-rail');
 if(r&&!r.hidden){
  r.innerHTML=deskRailHTML();
  if(typeof avatarPaintAll==='function')avatarPaintAll(r)
 }
 const counter=document.querySelector('.desk-name small');
 if(counter)counter.textContent='★ '+(stats(allLog())[2]+lifetimeParagraphPoints()+cw.total).toLocaleString('en-AU')+' points';
 const streak=document.getElementById('desk-streak-icon'),weeks=Number(cw.data?.progress?.streak||0);
 if(streak){streak.querySelector('small').textContent=weeks;streak.title=weeks+'-week writing streak';streak.setAttribute('aria-label',weeks+'-week writing streak')}
}
