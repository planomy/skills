// Optional student presentation. All activity, save, feedback and account operations
// continue to use the existing application functions. No demo student data is used.
const deskRooms=[
 {key:'midnight',name:'Midnight Study',goal:0,label:'Your first room'},
 {key:'treehouse',name:'Treehouse',goal:10,label:'skill rounds completed'},
 {key:'observatory',name:'Observatory',goal:5,label:'paragraphs completed'}
];
let deskOn=false;
try{
 const choice=new URLSearchParams(location.search).get('desk');
 if(choice==='1'||choice==='0')sessionStorage.setItem('scribblab-desk-preview',choice);
 deskOn=sessionStorage.getItem('scribblab-desk-preview')==='1';
}catch{}
const deskEnabled=()=>deskOn&&!!live&&!live.admin;
let deskRoom='midnight',deskOwner=null,deskShelfTimer=null,deskShelfSignature='',deskOpening=0;
function deskProgress(){
 let rounds=0,paragraphs=0;
 for(const level of Object.values(levels)){
  for(const r of Object.values(level.rounds||{}))rounds+=Number(r?.count)||0;
  for(const r of Object.values(level.paragraphs||{}))if(r.locked?.length&&r.locked.every(Boolean))paragraphs++;
 }
 return [0,rounds,paragraphs]
}
function deskRoomAvailable(i){return (deskProgress()[i]||0)>=deskRooms[i].goal}
function deskApplyRoom(){
 if(deskOwner!==live.uid){
  deskOwner=live.uid;deskRoom='midnight';
  try{deskRoom=localStorage.getItem('scribblab-room:'+deskOwner)||'midnight'}catch{}
 }
 const i=deskRooms.findIndex(r=>r.key===deskRoom);
 if(i<0||!deskRoomAvailable(i))deskRoom='midnight';
 document.body.dataset.deskRoom=deskRoom;
 const room=deskRooms.find(r=>r.key===deskRoom),b=document.getElementById('desk-room-button');
 if(b)b.innerHTML=ssIcon('hub')+'<span>My rooms</span><small>'+cwE(room.name)+'</small>'
}
function deskChooseRoom(i){
 if(!deskEnabled()||!deskRooms[i]||!deskRoomAvailable(i))return;
 deskRoom=deskRooms[i].key;
 try{localStorage.setItem('scribblab-room:'+live.uid,deskRoom)}catch{}
 deskApplyRoom();document.querySelector('dialog')?.close()
}
function deskShowRooms(){
 const progress=deskProgress();
 cwModal('My rooms','<div class="desk-room-grid">'+deskRooms.map((r,i)=>{
  const unlocked=deskRoomAvailable(i),current=deskRoom===r.key;
  return '<article class="desk-room-card"><img src="/assets/desk-'+r.key+'-v1.webp" alt="'+cwE(r.name)+'"><h3>'+cwE(r.name)+'</h3><small>'+(i===0?'Ready to explore':Math.min(progress[i],r.goal)+' of '+r.goal+' '+r.label)+'</small><button type=button onclick="deskChooseRoom('+i+')" '+(!unlocked||current?'disabled':'')+'>'+(current?'Current room':unlocked?'Enter room':'Locked')+'</button></article>'
 }).join('')+'</div><p class=desk-room-hint>Complete Skills and Paragraphs to unlock more rooms.</p>');
}
function deskSetEnabled(on){
 if(!live||live.admin)return;
 deskOn=!!on;try{sessionStorage.setItem('scribblab-desk-preview',on?'1':'0')}catch{}
 // Rendering the current state does not discard a draft or submit anything.
 if(on&&mode==='hub')openHub();else draw(mode)
}
function deskShell(v,points,first,notices){
 const side=document.getElementById('student-shell-nav'),key=['home','play','paragraph','paragraphs'].includes(v)?'Practise':v==='discover'?'Read':'Write';
 document.body.classList.add('desk-enabled');
 const portrait=live.avatar?avatarCanvas(live.avatar,'',192):cwE(ssInitials(live.name));
 document.querySelector('header').innerHTML='<button type=button class=desk-logo aria-label="Home" onclick="ssNavigate(\'hub\')"><img class=brand-wordmark src="/assets/scribblab-brand-v3.png" alt="scribblab — Imaginations running wild."></button><button id=desk-room-button type=button onclick="deskShowRooms()"></button><div class=desk-account><span id=save-status class=save-status role=status aria-live=polite></span><button class=desk-account-icon type=button aria-label="Announcements and events" title="Announcements and events" onclick="deskNews()">'+ssIcon('calendar')+'</button><button class=desk-account-icon type=button aria-label="My Achievements" title="My Achievements" onclick="ssNavigate(\'achievements\')">'+ssIcon('achievements')+'</button><button class=desk-account-icon data-publication-nav aria-label="Notifications" title="Notifications" onclick="ssNavigate(\'notifications\')">'+ssMenuIcon('notifications')+(publicationUnread?'<span class=ss-notice-count>'+publicationUnread+'</span>':'')+'</button><div class=desk-name><strong>'+cwE(first)+'</strong><small>★ '+points.toLocaleString('en-AU')+' points</small></div><details class=desk-profile><summary aria-label="My account"><span class=ss-profile-avatar>'+portrait+'</span></summary><div class=desk-dropdown><button onclick="ssNavigate(\'avatar\')">My Avatar</button><button onclick="deskShowRooms()">My rooms</button><button onclick="deskNews()">Announcements and events</button><button onclick="deskSetEnabled(false)">Classic layout</button><button onclick="logout()">Log out</button></div></details></div>';
 const groups=[['Write','challenge',[['Writing desk','hub'],['My Studio','studio'],['Weekly Challenge'+(notices?' ('+notices+')':''),'challenge']]],['Read','book',[['Discover','discover'],['My Bookshelf','bookshelf']]],['Practise','skills',[['Skills','skills'],['Paragraphs','paragraphs']]]];
 side.dataset.signature='';
 side.innerHTML='<nav class=desk-nav aria-label="Student menu">'+groups.map(([name,icon,items])=>'<details class="desk-menu'+(name===key?' is-active':'')+'"><summary>'+ssIcon(icon)+' '+name+' <span aria-hidden=true>⌄</span></summary><div class=desk-dropdown>'+items.map(([label,destination])=>'<button type=button onclick="ssNavigate(\''+destination+'\')">'+cwE(label)+'</button>').join('')+'</div></details>').join('')+'</nav>';
 deskApplyRoom()
}
function deskNews(){
 const posts=cw.data?.posts||[];
 cwModal('News',hubEvents(posts.filter(p=>p.kind==='event'))+hubAnnouncements(posts.filter(p=>p.kind==='announcement')))
}
async function deskOpenHome(){
 const seq=++deskOpening;
 hubStopPromptRotation();hubPromptIndex=0;hubLoadPublications();
 await cwLoad('hub');
 if(!deskEnabled()||seq!==deskOpening||mode!=='hub')return;
 await openStudio(true);
 if(!deskEnabled()||seq!==deskOpening||mode!=='studio'||studioState.error||studioState.loading||studioState.work||studioRecoveryItems().length)return;
 // New work is an ordinary in-memory Studio draft. The existing explicit
 // privacy acknowledgement, Save draft and Submit for review still apply.
 await studioNew()
}
async function deskLeave(){
 if(mode==='studio'&&(studioState.acting||studioState.work&&!await studioCanLeave()))return false;
 if(mode==='challenge'&&!await cwCanLeave())return false;
 return true
}
async function deskChallenge(id){
 if(!await deskLeave())return;
 if(id)await cwOpenReturned(id);else openWeeklyChallenge()
}
async function deskRead(id,sample=false){
 if(!await deskLeave())return;
 if(sample)hubReadExemplar(id);else openDiscover(id)
}
function deskRailHTML(){
 const current=cw.data?.tasks?.find(t=>t.current),submitted=!!current?.work?.submitted,
 writers=(cw.data?.showcased||[]).filter(w=>w.writer),w=writers[0],p=cw.data?.progress,wk=p?.current,
 goals=Number((wk?.rounds||0)>=3)+Number((wk?.paragraphs||0)>=1)+Number(!!wk?.submitted),
 title=current?.title||'No challenge this week',image=current?.spec?.imageUrl||current?.spec?.image;
 const challenge='<section class=desk-rail-section><h2>'+ssIcon('target')+(submitted?'Weekly Challenge completed':'Weekly Challenge')+'</h2><button class=desk-rail-link onclick="deskChallenge('+Number(current?.id||0)+')">'+(image?'<img class=desk-challenge-img src="'+cwE(image)+'" alt="">':'')+'<span><b>'+cwE(title)+'</b><small>'+(submitted?'✓ View submission':current?'Start writing · '+current.spec.min+'–'+current.spec.max+' words':'View challenges')+'</small></span><span aria-hidden=true>›</span></button>'+((cw.data?.showcased||[]).some(x=>x.showcase)?'<button class=desk-small-link onclick="hubOpenShowcase()">Read featured entries →</button>':'')+'</section>';
 const writer='<section class=desk-rail-section><h2>'+ssIcon('achievements')+'Writer of the Week</h2>'+(w?'<button class=desk-rail-link onclick="hubFeaturedWriter(0)"><span class=desk-winner>'+((w.avatar&&avatarCanvas(w.avatar,'',192))||cwE(ssInitials(w.first)))+'</span><span><b>'+cwE(w.first)+'</b><small>'+cwE(w.title)+'</small></span><span aria-hidden=true>›</span></button>':'<p>Could it be you?</p>')+'</section>';
 const progress=wk?'<div class=desk-goal-track role=progressbar aria-label="Weekly badge goals completed" aria-valuemin=0 aria-valuemax=3 aria-valuenow="'+goals+'"><span style="width:'+goals/3*100+'%"></span></div><small>'+goals+' of 3 goals completed</small>':'<small>'+(cw.loading?'Loading progress…':'Goals open with the next challenge.')+'</small>';
 const badge='<section class=desk-rail-section><h2>'+ssIcon('achievements')+(wk?.trifecta?'Badge earned':'Your next badge')+'</h2><b>Weekly Writing Champion</b>'+progress+'<div class=desk-rail-actions><button class=desk-small-link onclick="ssNavigate(\'achievements\')">View goals</button><button class=desk-small-link onclick="ssNavigate(\'skills\')">Practise now →</button></div></section>';
 const streak='<button class=desk-streak onclick="ssNavigate(\'achievements\')">'+rewardIcon('flame')+' Writing streak <b>'+(p?Number(p.streak||0)+' '+(p.streak===1?'week':'weeks'):'—')+'</b></button>';
 return challenge+writer+badge+streak
}
function deskShelfHTML(){
 const books=hubLibrary.works.slice(0,4),exemplars=hubExemplars.slice(0,4-books.length);
 return '<div class=desk-shelf-title><button onclick="ssNavigate(\'discover\')"><h2>'+ssIcon('book')+'<span>Fresh off<br>the press</span></h2><small>View all →</small></button></div><button class=desk-shelf-arrow type=button aria-label="Previous books" onclick="deskRotate(-1)">‹</button><div class=desk-books>'+books.map(w=>'<button type=button aria-label="'+cwE(w.title)+'" title="'+cwE(w.title)+'" onclick="deskRead('+w.id+')">'+discoverCover(w)+'</button>').join('')+exemplars.map(w=>'<button type=button aria-label="'+cwE(w.title)+'" title="'+cwE(w.title)+'" onclick="deskRead('+discoverBooks.indexOf(w)+',true)">'+discoverCover(w)+'</button>').join('')+(books.length+exemplars.length?'':hubLibrary.loading?'<small>Loading publications…</small>':'<small>No publications yet.</small>')+'</div><button class=desk-shelf-arrow type=button aria-label="Next books" onclick="deskRotate(1)">›</button>'
}
function deskRotate(direction,automatic=false){
 const shelf=document.getElementById('desk-shelf'),books=shelf?.querySelector('.desk-books');
 if(!books||books.children.length<2)return;
 if(automatic&&(document.hidden||document.body.classList.contains('desk-writing-active')||document.body.classList.contains('desk-focus')||shelf.matches(':hover,:focus-within')||document.querySelector('dialog[open]')||matchMedia('(prefers-reduced-motion: reduce)').matches))return;
 if(direction>0)books.append(books.firstElementChild);else books.prepend(books.lastElementChild);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&books.animate)books.animate([{opacity:.55,transform:'translateX('+(direction>0?'12px':'-12px')+')'},{opacity:1,transform:'translateX(0)'}],{duration:280,easing:'ease-out'})
}
function deskRefreshShelf(){
 const shelf=document.getElementById('desk-shelf');if(!shelf||shelf.hidden||!deskEnabled())return;
 const html=deskShelfHTML();if(deskShelfSignature!==html){deskShelfSignature=html;shelf.innerHTML=html}
}
function deskElement(id,tag){
 let el=document.getElementById(id);if(!el){el=document.createElement(tag);el.id=id;document.body.append(el)}return el
}
function deskFocus(on){
 if(!deskEnabled())return;
 document.body.classList.toggle('desk-focus',!!on);
 const b=document.querySelector('.desk-focus-button');if(b){b.textContent=on?'Exit focus':'Focus';b.setAttribute('aria-pressed',String(!!on))}
 if(!on)document.body.classList.remove('desk-writing-active')
}
function deskConfigureStudio(){
 const root=m.querySelector('#studio-root'),paper=root?.querySelector('.st-paper');
 if(!paper)return;
 const primary=root.querySelector('.st-primary-actions'),chapter=root.querySelector('.st-chapters'),bar=root.querySelector('.st-editor-bar'),sidebar=root.querySelector('.st-sidebar'),tools=root.querySelector('.st-recovery-tools'),actions=paper.querySelector('.st-actions');
 if(primary)paper.insertBefore(primary,actions||null);
 if(chapter&&!chapter.querySelector('button'))chapter.hidden=true;
 // Keep cover design, genre, download/print, version history and draft deletion
 // accessible in a compact expandable section. Preserve the existing elements.
 const details=document.createElement('details');details.className='desk-editor-tools';
 const summary=document.createElement('summary');summary.textContent='Writing tools & cover';details.append(summary);
 const genre=paper.querySelector('#st-genre'),genreLabel=paper.querySelector('label[for="st-genre"]');
 if(genreLabel)details.append(genreLabel);if(genre)details.append(genre);
 if(tools)details.append(tools);if(sidebar)details.append(sidebar);if(actions)details.append(actions);
 paper.append(details);
 if(bar)bar.insertAdjacentHTML('beforeend','<button type=button class=desk-focus-button aria-pressed="false" onclick="deskFocus(!document.body.classList.contains(\'desk-focus\'))">Focus</button>');
}
function deskAfterDraw(v){
 const rail=document.getElementById('desk-rail'),shelf=document.getElementById('desk-shelf'),props=document.getElementById('desk-props');
 if(!deskEnabled()){
  document.body.classList.remove('desk-enabled','desk-writing-active','desk-focus','desk-writing-view');
  delete document.body.dataset.deskView;delete document.body.dataset.deskRoom;
  if(rail)rail.hidden=true;if(shelf)shelf.hidden=true;if(props)props.hidden=true;
  if(deskShelfTimer){clearInterval(deskShelfTimer);deskShelfTimer=null}
  return
 }
 const previous=document.body.dataset.deskView;
 if(previous!==v||(v==='studio'&&!studioState.work))deskFocus(false);
 document.body.dataset.deskView=v;
 document.body.classList.remove('desk-writing-active');
 const writing=v==='studio'||v==='challenge'||v==='hub';
 document.body.classList.toggle('desk-writing-view',writing);
 const r=deskElement('desk-rail','aside'),s=deskElement('desk-shelf','footer');
 r.hidden=s.hidden=!writing;
 const decor=deskElement('desk-props','div');decor.setAttribute('aria-hidden','true');decor.hidden=!(v==='studio'&&studioState.work);
 if(writing){
  r.setAttribute('aria-label','Writing news and progress');r.innerHTML=deskRailHTML();
  s.setAttribute('aria-label','Fresh off the press');deskRefreshShelf();
  if(!deskShelfTimer)deskShelfTimer=setInterval(()=>deskRotate(1,true),5000)
 }else if(deskShelfTimer){clearInterval(deskShelfTimer);deskShelfTimer=null}
 if(v==='studio')deskConfigureStudio();
 if(v==='challenge')m.insertAdjacentHTML('afterbegin','<div class=desk-challenge-top><button type=button onclick="ssNavigate(\'hub\')">← Writing desk</button><button class=desk-focus-button aria-pressed="false" onclick="deskFocus(!document.body.classList.contains(\'desk-focus\'))">Focus</button></div>');
 if(document.body.classList.contains('desk-focus'))deskFocus(true)
}
function deskTyping(target){
 return target?.matches?.('#st-body:not(:disabled),#st-title:not(:disabled),#st-chapter-title:not(:disabled),#cw-writing:not(:disabled)')
}
document.addEventListener('focusin',e=>{
 if(deskEnabled())document.body.classList.toggle('desk-writing-active',!!deskTyping(e.target))
});
document.addEventListener('input',e=>{if(deskEnabled()&&deskTyping(e.target))document.body.classList.add('desk-writing-active')});
document.addEventListener('pointerdown',e=>{if(deskEnabled())document.body.classList.toggle('desk-writing-active',!!deskTyping(e.target))});
document.addEventListener('pointerout',e=>{if(deskEnabled()&&e.pointerType==='mouse'&&m.contains(e.target)&&(!(e.relatedTarget instanceof Node)||!m.contains(e.relatedTarget)))document.body.classList.remove('desk-writing-active')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&deskEnabled()&&!document.querySelector('dialog[open]'))deskFocus(false)});
