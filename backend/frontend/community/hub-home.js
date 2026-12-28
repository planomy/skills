function hubIcon(k){return '<span class=hub-icon>'+ssIcon(k)+'</span>'}
// Restrained, enamel-pin-style artwork; earned state uses the same silhouette as locked state.
const rewardPaths={
 practice:'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.9z',
 precision:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 11v2 M11 12h2',
 improved:'M4 19v-4 M10 19v-7 M16 19V8 M4 11l6-5 4 2 6-5 M15 3h5v5',
 paragraph:ssPaths.paragraphs,
 book:ssPaths.book,
 reader:'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M3 21v-2a7 7 0 0 1 14 0v2 M17 6h6 M20 3v6',
 weekly:'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v3a4 4 0 0 0 4 4 M17 5h4v3a4 4 0 0 1-4 4 M12 15v5 M7 21h10',
 flame:'M12 3c1 4 6 6 6 11a6 6 0 1 1-12 0c0-3 2-5 4-7 0 3 1 4 2 4 2-2 2-5 0-8z',
 check:'M5 12l4 4L19 6'
};
function rewardIcon(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+rewardPaths[key]+'"/></svg>'}
function rewardBadge(key,earned,tier){const rank=['bronze','silver','gold','special'].includes(tier)?' reward-tier-'+tier:'';return '<span class="reward-badge reward-badge-'+key+rank+(earned?' is-earned':'')+'" aria-hidden="true"><span class=reward-badge-face>'+rewardIcon(key)+'</span></span>'}
function hubTaskIcon(key){return '<span class="hub-task-icon hub-task-'+key+'" aria-hidden="true">'+(rewardPaths[key]?rewardIcon(key):ssIcon(key))+'</span>'}
function cwTrifecta(p){
 const w=p?.current,available=!!w,rounds=Math.min(w?.rounds||0,3),paragraphs=Math.min(w?.paragraphs||0,1);
 const checks=[['Complete 3 skill rounds',rounds+' / 3',rounds>=3,'draw(0)','Skills','skills'],['Complete a paragraph',paragraphs+' / 1',paragraphs>=1,"draw('paragraphs')",'Paragraphs','paragraphs'],['Submit the weekly challenge',w?.submitted?'1 / 1':'0 / 1',!!w?.submitted,'openWeeklyChallenge()','Weekly Challenge','challenge']];
 const count=checks.filter(x=>x[2]).length,earned=available&&!!w.trifecta;
 const left=3-count;
 const status=!p?(cw.loading?'Loading your progress…':'Progress unavailable. Try refreshing Home.'):!available?'Your next badge becomes available when a Weekly Challenge opens.':earned?'You earned your badge and 150 bonus points!':left===0?'All three goals completed. Your reward is being processed.':left+' more '+(left===1?'goal':'goals')+' to earn your badge and 150 bonus points.';
 return '<section class="hub-panel hub-trifecta'+(earned?' hub-badge-earned':'')+'"><div class=hub-badge-intro>'+rewardBadge('weekly',earned)+'<div class=hub-badge-copy><div class=hub-badge-eyebrow>'+(earned?'Badge earned this week':'Your next badge')+'</div><h3>Weekly Writing Champion</h3><p>'+status+'</p>'+(available?'<div class=hub-badge-progress><div class=hub-progress-track role=progressbar aria-label="Weekly badge goals completed" aria-valuemin=0 aria-valuemax=3 aria-valuenow='+count+'><span style="width:'+count*100/3+'%"></span></div><small>'+count+' of 3 goals completed</small></div>':'')+'</div></div>'+(available?'<div class=hub-badge-tasks>'+checks.map(([title,desc,done,action,destination,key])=>'<button type=button class="hub-badge-task'+(done?' is-done':'')+'" aria-label="Go to '+destination+' · '+desc+(done?' · completed':'')+'" onclick="'+action+'">'+hubTaskIcon(key)+'<span class=hub-task-name>'+title+'</span><span class=hub-task-count>'+desc+'</span><span class=hub-task-state aria-hidden=true>'+(done?rewardIcon('check'):'')+'</span></button>').join('')+'</div>':'<div class=hub-badge-tasks>'+checks.map(([, , ,action,destination,key])=>'<button type=button class="hub-badge-task" aria-label="Go to '+destination+'" onclick="'+action+'">'+hubTaskIcon(key)+'<span class=hub-task-name>'+({skills:'Practise skills',paragraphs:'Practise a paragraph',challenge:'View weekly challenges'}[key])+'</span><span class=hub-task-count></span><span aria-hidden=true>›</span></button>').join('')+'</div>')+'</section>';
}
function hubStreak(p){
 const n=Number(p?.streak||0),best=Number(p?.best||0),milestones=[2,4,8,10],next=milestones.find(x=>x>n);
 const previous=[0,2,4,8].filter(x=>x<=n).at(-1)||0,span=next?next-previous:10,steps=next?n-previous:10;
 const start=p&&n===0;
 const goal=start?(p.current?'Complete this week’s three writing goals.':'Complete the three weekly goals when the next challenge opens.'):next?(next-n)+' more '+(next-n===1?'week':'weeks')+' until your next bonus.':'All streak milestones achieved!';
 return '<section class="hub-panel hub-streak-panel"><div class=hub-stat-title>'+hubTaskIcon('flame')+'<h3>Writing streak</h3></div><div class=hub-streak-main><div class="hub-number'+(start?' hub-streak-start':'')+'">'+(p?start?'Start your streak!':n+' <span>'+(n===1?'week':'weeks')+'</span>':'—')+'</div></div>'+(p?'<p class=hub-streak-goal>'+goal+'</p>'+(start?'<small class=hub-first-bonus>First bonus at 2 weeks</small>':'')+'<div class="hub-progress-track hub-streak-track" role=progressbar aria-label="Progress to next streak bonus" aria-valuemin=0 aria-valuemax='+span+' aria-valuenow='+steps+'><span style="width:'+steps*100/span+'%"></span></div><div class=hub-streak-milestones aria-label="Streak bonus milestones">'+milestones.map(m=>'<span class="'+(n>=m?'is-earned':next===m?'is-next':'')+'" title="'+m+'-week bonus'+(n>=m?' achieved':'')+'">'+m+'w</span>').join('')+'</div><small class=hub-stat-foot>'+(best?'Personal best: '+best+' '+(best===1?'week':'weeks')+' · ':'')+'Breaks don’t count</small>':'')+'</section>';
}
function hubHero(){
 const first=String(live.name||'').trim().split(/\s+/)[0]||'writer';
 return '<section class="hub-hero hub-welcome has-stimulus"><span class="hub-stimulus hub-home-art" aria-hidden=true></span><div class=hub-hero-shade></div><div class=hub-hero-content><h1>Your next story starts here, '+cwE(first)+'.</h1><div class=hub-hero-actions><button class=hub-hero-button onclick="hubNewWriting()">'+ssIcon('challenge')+' New writing</button><button class=hub-hero-secondary onclick="openStudio(true)">Continue writing <span aria-hidden=true>→</span></button></div></div></section>';
}
const hubPrompts=[
 ['Mystery','Start a mystery','search'],
 ['Fantasy','Imagine a new world','stars'],
 ['Adventure','Write an adventure','compass']
];
const hubPromptIcons={
 search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M15 15l6 6',
 stars:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z M20 2v4 M18 4h4',
 compass:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M16.5 7.5l-3 6-6 3 3-6z'
};
async function hubNewWriting(genre='Adventure'){await openStudio();if(mode==='studio'&&!studioState.work&&!studioState.error&&!studioState.loading)await studioNew(genre)}
let hubPromptIndex=0,hubPromptTimer=null;
function hubPromptCard([genre,label,icon]){
 return '<button type=button class=hub-ghost data-genre="'+genre+'" onclick="hubNewWriting(this.dataset.genre)"><span class=hub-ghost-cover><svg aria-hidden=true viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width="1.6" stroke-linecap=round stroke-linejoin=round><path d="'+hubPromptIcons[icon]+'"/></svg><span class=hub-prompt-window><b class=hub-prompt-label>'+label+'</b></span><span class=hub-ghost-plus aria-hidden=true>+</span><small class=hub-ghost-caption>We love new stories.<strong>Imagine it. Write it!</strong></small></span></button>';
}
function hubStopPromptRotation(){if(hubPromptTimer!==null)clearInterval(hubPromptTimer);hubPromptTimer=null}
function hubRotatePrompt(){
 if(mode!=='hub'){hubStopPromptRotation();return}
 const card=document.querySelector('#hub-publications .hub-ghost');
 if(!card||document.hidden||card.matches(':hover,:focus-within'))return;
 hubPromptIndex=(hubPromptIndex+1)%hubPrompts.length;
 const [genre,label,icon]=hubPrompts[hubPromptIndex],current=card.querySelector('.hub-prompt-label');
 const animate=!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof current.animate==='function';
 if(animate){
  const outgoing=current.cloneNode(true);outgoing.setAttribute('aria-hidden','true');outgoing.classList.add('hub-prompt-outgoing');current.parentElement.append(outgoing);
  const exit=outgoing.animate([{transform:'translateY(0)'},{transform:'translateY(-110%)'}],{duration:550,easing:'ease-in-out',fill:'forwards'});
  exit.onfinish=()=>outgoing.remove();exit.oncancel=()=>outgoing.remove();
 }
 card.dataset.genre=genre;card.querySelector('svg path').setAttribute('d',hubPromptIcons[icon]);current.textContent=label;
 if(animate)current.animate([{transform:'translateY(110%)'},{transform:'translateY(0)'}],{duration:550,easing:'ease-in-out'});
}
function hubStartPromptRotation(){if(hubPromptTimer===null&&mode==='hub')hubPromptTimer=setInterval(hubRotatePrompt,4000)}
function hubReadExemplar(i){
 if(!Number.isInteger(i)||i<0||i>=discoverSampleCount)return;
 openDiscover();if(mode==='discover')return discoverRead(i)
}
// Shuffle once per session, then rotate through all the samples as space allows.
let hubExemplarDeck=[],hubExemplars=[];
function hubSelectExemplars(count){
 if(!hubExemplarDeck.length){
  hubExemplarDeck=discoverBooks.slice(0,discoverSampleCount).filter(b=>b.sampleCover);
  for(let i=hubExemplarDeck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[hubExemplarDeck[i],hubExemplarDeck[j]]=[hubExemplarDeck[j],hubExemplarDeck[i]]}
 }
 hubExemplars=hubExemplarDeck.splice(0,Math.max(0,count));
 hubExemplarDeck.push(...hubExemplars);
}
function hubPublications(){
 const books=hubLibrary.works.slice(0,4);
 const exemplars=hubExemplars.slice(0,4-books.length);
 return '<section id=hub-publications class=hub-publications><div class=hub-section-head><h2>Fresh off the press</h2><button class=hub-text-button onclick="openDiscover()">View all <span>→</span></button></div>'+(hubLibrary.loading?'<p class=hub-shelf-empty role=status>Loading publications…</p>':hubLibrary.error?'<p class=hub-shelf-empty role=status>Publications unavailable.</p>':'<div class=hub-books>'+books.map(w=>'<button class=hub-book type=button onclick="openDiscover('+w.id+')">'+discoverCover(w)+'<span class=hub-book-caption><b>'+cwE(w.title)+'</b><small>'+cwE(w.author)+'</small></span></button>').join('')+exemplars.map(w=>'<button class=hub-book type=button data-exemplar onclick="hubReadExemplar('+discoverBooks.indexOf(w)+')">'+discoverCover(w)+'<span class=hub-book-caption><b>'+cwE(w.title)+'</b><small>Exemplar · '+cwE(w.author)+'</small></span></button>').join('')+hubPromptCard(hubPrompts[hubPromptIndex])+'</div>')+'</section>';
}
