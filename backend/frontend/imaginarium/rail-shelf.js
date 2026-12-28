function deskRailHTML(){
 const current=cw.data?.tasks?.find(t=>t.current),submitted=!!current?.work?.submitted,
 writers=(cw.data?.showcased||[]).filter(w=>w.writer),w=writers[0],p=cw.data?.progress,wk=p?.current,
 title=current?.title||'No challenge this week',image=current?.spec?.imageUrl||current?.spec?.image;
 const challenge='<section class=desk-rail-section><h2>'+ssIcon('target')+(submitted?'Weekly Challenge completed':'Weekly Challenge')+'</h2><button class=desk-rail-link onclick="deskChallenge('+Number(current?.id||0)+')">'+(image?'<img class=desk-challenge-img src="'+cwE(image)+'" alt="">':'')+'<span><b>'+cwE(title)+'</b><small>'+(submitted?'✓ View submission':current?'Start writing · '+current.spec.min+'–'+current.spec.max+' words':'View challenges')+'</small></span><span aria-hidden=true>›</span></button>'+((cw.data?.showcased||[]).some(x=>x.showcase)?'<button class=desk-small-link onclick="hubOpenShowcase()">Read featured entries →</button>':'')+'</section>';
 const writer='<section class=desk-rail-section><h2>'+ssIcon('achievements')+'Writer of the Week</h2>'+(w?'<button class=desk-rail-link onclick="hubFeaturedWriter(0)"><span class=desk-winner>'+((w.avatar&&avatarCanvas(w.avatar,'',192))||cwE(ssInitials(w.first)))+'</span><span><b>'+cwE(w.first)+'</b><small>'+cwE(w.title)+'</small></span><span aria-hidden=true>›</span></button>':'<p>Could it be you?</p>')+'</section>';
 const goals=[
  ['3 skill rounds',Math.min(3,Math.max(0,Number(wk?.rounds)||0)),3,'skills'],
  ['1 paragraph',Math.min(1,Math.max(0,Number(wk?.paragraphs)||0)),1,'paragraphs'],
  ['Weekly Challenge',Number(!!wk?.submitted),1,'challenge']
 ];
 const tiles=goals.map(([label,done,target,dest])=>{
  const earned=!!wk&&done>=target,status=earned?'Done':wk?done+' / '+target:'—';
  return '<button type=button class="desk-goal-tile'+(earned?' earned':'')+'" aria-label="'+cwE(label+' — '+(earned?'completed':wk?done+' of '+target+' completed':'progress unavailable'))+'" onclick="ssNavigate(\''+dest+'\')"><span class=desk-goal-check aria-hidden=true>'+(earned?'✓':'○')+'</span><span class=desk-goal-label>'+cwE(label)+'</span><small>'+status+'</small></button>'
 }).join('');
 const badge='<section class="desk-rail-section desk-badge-section"><h2>'+ssIcon('achievements')+(wk?.trifecta?'Badge earned':'Your next badge')+'</h2><b>Weekly Writing Champion</b><div class=desk-goal-tiles aria-label="Weekly badge goals">'+tiles+'</div>'+(!wk?'<small>'+(cw.loading?'Loading progress…':'Goals open with the next challenge.')+'</small>':'')+'</section>';
 return challenge+writer+badge
}
function deskShelfCapacity(){
 return matchMedia('(min-width:1600px)').matches?10:matchMedia('(min-width:1440px)').matches?9:matchMedia('(min-width:1200px)').matches?8:matchMedia('(min-width:1000px)').matches?6:matchMedia('(min-width:650px)').matches?4:2
}
function deskShelfPool(){
 return [...hubLibrary.works.map(w=>({kind:'public',work:w})),...hubExemplars.map(w=>({kind:'sample',work:w}))]
}
function deskShelfCard(item){
 const w=item.work,click=item.kind==='sample'?'deskRead('+discoverBooks.indexOf(w)+',true)':'deskRead('+w.id+')';
 return '<div class=desk-book-slot><button type=button class=desk-book aria-label="'+cwE(w.title||'Untitled')+'" title="'+cwE(w.title||'Untitled')+'" onclick="'+click+'">'+discoverCover(w)+'</button></div>'
}
function deskShelfHTML(){
 const pool=deskShelfPool(),capacity=deskShelfCapacity(),count=Math.max(1,Math.min(pool.length,capacity));
 const offset=deskPressOffset%Math.max(1,pool.length),visible=Array.from({length:Math.min(pool.length,capacity)},(_,i)=>pool[(offset+i)%pool.length]);
 const disabled=pool.length<2;
 return '<div class=desk-shelf-title><h2>'+ssIcon('book')+'<span>Fresh off <br>the press</span></h2></div><div class=desk-shelf-content><div class=desk-shelf-row><button class=desk-shelf-arrow type=button aria-label="Previous books" onclick="deskRotate(-1)" '+(disabled?'disabled':'')+'>‹</button><div class=desk-books style="--desk-count:'+count+'"><div class=desk-book-track>'+(visible.length?visible.map(deskShelfCard).join(''):'<small class=desk-shelf-empty>'+(hubLibrary.loading?'Loading publications…':'No publications yet.')+'</small>')+'</div></div><button class=desk-shelf-arrow type=button aria-label="Next books" onclick="deskRotate(1)" '+(disabled?'disabled':'')+'>›</button></div></div>'
}
function deskShelfPaused(shelf){
 return deskChallengeOpen||document.hidden||deskTyping(document.activeElement)||document.body.classList.contains('desk-writing-active')||document.body.classList.contains('desk-focus')||shelf.matches(':hover,:focus-within')||document.querySelector('dialog[open]')||matchMedia('(prefers-reduced-motion: reduce)').matches
}
async function deskRotate(direction,automatic=false){
 const shelf=document.getElementById('desk-shelf'),track=shelf?.querySelector('.desk-book-track'),pool=deskShelfPool(),count=Math.min(pool.length,deskShelfCapacity());
 if(!track||shelf.hidden||deskShelfAnimating||pool.length<2)return;
 if(automatic&&deskShelfPaused(shelf))return;
 const nextOffset=(deskPressOffset+direction+pool.length)%pool.length;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!track.animate){deskPressOffset=nextOffset;deskRefreshShelf();return}
 deskShelfAnimating=true;
 let animation,added;
 try{
  const nextIndex=direction>0?(deskPressOffset+count)%pool.length:nextOffset;
  track.insertAdjacentHTML(direction>0?'beforeend':'afterbegin',deskShelfCard(pool[nextIndex]));
  added=direction>0?track.lastElementChild:track.firstElementChild;
  added.querySelector('img')?.setAttribute('loading','eager');
  const distance=Math.abs(track.children[1].getBoundingClientRect().left-track.children[0].getBoundingClientRect().left);
  const start=direction>0?0:-distance,end=direction>0?-distance:0;
  animation=track.animate([{transform:'translateX('+start+'px)'},{transform:'translateX('+end+'px)'}],{duration:650,easing:'ease-in-out',fill:'forwards'});
  await animation.finished;
  if(!track.isConnected||shelf.hidden||!deskEnabled()){added?.remove();return}
  // Keep the overlapping covers in the DOM; reset the track at the exact same
  // visual position. No opacity change and no image reload between steps.
  (direction>0?track.firstElementChild:track.lastElementChild)?.remove();
  added=null;deskPressOffset=nextOffset;deskShelfSignature=deskShelfHTML();
 }catch{added?.remove()}finally{animation?.cancel();deskShelfAnimating=false}
}
function deskRefreshShelf(){
 const shelf=document.getElementById('desk-shelf');if(!shelf||shelf.hidden||!deskEnabled())return;
 const html=deskShelfHTML();
 if(deskShelfSignature!==html){deskShelfSignature=html;shelf.innerHTML=html;shelf.dataset.shelfMode='press';shelf.setAttribute('aria-label','Fresh off the press')}
}
