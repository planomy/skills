// Optional student presentation. All activity, save, feedback and account operations
// continue to use the existing application functions. No demo student data is used.
const deskRooms=[
 {key:'midnight',name:'Midnight Study',goal:0,label:'Your first room'},
 {key:'treehouse',name:'Treehouse',goal:10,label:'skill rounds completed'},
 {key:'observatory',name:'Observatory',goal:5,label:'paragraphs completed'},
 {key:'underwater',name:'Underwater Library',goal:10,label:'paragraphs completed',track:'paragraph',badge:'paragraphs-10',achievement:'Paragraph Builder'},
 {key:'skyship',name:'Skyship Cabin',goal:500,label:'skill answers completed',track:'practice',badge:'answers-500',achievement:'Seasoned Writer'},
 {key:'conservatory',name:'Enchanted Conservatory',goal:4,label:'weeks in your best writing streak',track:'flame',badge:'streak-4',achievement:'Steady Writer'}
];
let deskOn=false;
try{
 const choice=new URLSearchParams(location.search).get('desk');
 if(choice==='1'||choice==='0')sessionStorage.setItem('scribblab-desk-preview',choice);
 deskOn=sessionStorage.getItem('scribblab-desk-preview')==='1';
}catch{}
const deskEnabled=()=>deskOn&&!!live&&!live.admin;
let deskRoom='midnight',deskOwner=null,deskShelfTimer=null,deskShelfSignature='',deskOpening=0;
let deskProjectQuery='',deskProjectPage=0;
let deskProjectFilter='all',deskPressOffset=0,deskShelfAnimating=false,deskToolsOpen=false,deskReaderQueue=null;
let deskRoomBadges=null,deskRoomBadgesLoading=false,deskRoomBadgesError=false;
let deskProjects=[],deskProjectsLoading=false,deskProjectsError='',deskProjectsSeq=0;
let deskChallengeOpen=false,deskChallengeClosing=false,deskProjectBusy=false,deskManuscriptScroll=0;
function deskProgress(){
 let rounds=0,paragraphs=0;
 for(const level of Object.values(levels)){
  for(const r of Object.values(level.rounds||{}))rounds+=Number(r?.count)||0;
  for(const r of Object.values(level.paragraphs||{}))if(r.locked?.length&&r.locked.every(Boolean))paragraphs++;
 }
 return [0,rounds,paragraphs,...deskRooms.slice(3).map(r=>Number(deskRoomBadges?.find(t=>t.key===r.track)?.progress)||0)]
}
function deskRoomAvailable(i,progress=deskProgress()){
 const room=deskRooms[i];if(!room)return false;
 return room.badge?!!deskRoomBadges?.find(t=>t.key===room.track)?.milestones?.some(m=>m.key===room.badge&&m.earned):(progress[i]||0)>=room.goal
}
async function deskLoadRoomBadges(){
 if(!deskEnabled()||deskRoomBadgesLoading)return;
 const owner=live.uid;
 deskRoomBadgesLoading=true;deskRoomBadgesError=false;
 try{
  while(typeof saving!=='undefined'&&saving)await saving;
  if(!deskEnabled()||live.uid!==owner||deskOwner!==owner)return;
  const data=await request('achievements');
  if(!deskEnabled()||live.uid!==owner||deskOwner!==owner)return;
  if(!Array.isArray(data.badgeTracks))throw Error('Room achievements unavailable');
  deskRoomBadges=data.badgeTracks
 }catch{if(deskOwner===owner)deskRoomBadgesError=true}
 finally{
  if(deskOwner===owner){
   deskRoomBadgesLoading=false;
   if(deskEnabled()&&live.uid===owner){
    deskApplyRoom(false);
    const grid=document.querySelector('dialog[open] .desk-room-grid');
    if(grid)grid.parentElement.innerHTML=deskRoomsHTML()
   }
  }
 }
}
function deskApplyRoom(loadBadges=true){
 if(deskOwner!==live.uid){
  deskOwner=live.uid;deskRoom='midnight';deskRoomBadges=null;deskRoomBadgesLoading=false;deskRoomBadgesError=false;deskProjects=[];deskProjectFilter='all';deskPressOffset=0;deskToolsOpen=false;deskReaderQueue=null;deskProjectsSeq++;deskProjectsLoading=false;deskProjectsError='';
  try{deskRoom=localStorage.getItem('scribblab-room:'+deskOwner)||'midnight'}catch{}
 }
 const i=deskRooms.findIndex(r=>r.key===deskRoom),preferred=deskRooms[i];
 // A saved milestone room can be restored only after the server confirms its
 // permanent badge. Keep the preference intact while loading or on errors.
 if(!preferred||(!preferred.badge&&!deskRoomAvailable(i)))deskRoom='midnight';
 const room=deskRoomAvailable(i)?preferred:deskRooms[0];
 document.body.dataset.deskRoom=room.key;
 const b=document.getElementById('desk-room-button');
 if(b)b.innerHTML=ssIcon('hub')+'<span>My rooms</span><small>'+cwE(room.name)+'</small>';
 if(loadBadges&&preferred?.badge&&!deskRoomBadges&&!deskRoomBadgesLoading&&!deskRoomBadgesError)deskLoadRoomBadges()
}
function deskChooseRoom(i){
 if(!deskEnabled()||!deskRooms[i]||!deskRoomAvailable(i))return;
 deskRoom=deskRooms[i].key;
 try{localStorage.setItem('scribblab-room:'+live.uid,deskRoom)}catch{}
 deskApplyRoom();document.querySelector('dialog')?.close();
 if(typeof mode!=='undefined'&&mode==='discover'&&typeof discoverState!=='undefined'&&discoverState.scope==='bookshelf'&&discoverState.book===null&&deskPlusAvailable()&&!live.plusShelf)discoverRefreshResults()
}
function deskRoomsHTML(){
 const progress=deskProgress(),unlockedCount=deskRooms.filter((r,i)=>deskRoomAvailable(i,progress)).length;
 return '<div class=desk-room-summary><strong>'+unlockedCount+' of '+deskRooms.length+' rooms unlocked</strong><span>Keep practising to discover new writing retreats.</span></div><div class=desk-room-grid>'+deskRooms.map((r,i)=>{
  const unlocked=deskRoomAvailable(i,progress),current=document.body.dataset.deskRoom===r.key,
   pending=r.badge&&!deskRoomBadges,
   completed=unlocked?r.goal:Math.min(progress[i],r.goal);
  const status=i===0?'Ready to explore':pending?(deskRoomBadgesError?'Progress unavailable':'Checking achievement…'):completed+' of '+r.goal+' '+r.label;
  return '<article class="desk-room-card'+(unlocked?' unlocked':' locked')+'"><div class=desk-room-art><img src="/assets/desk-'+r.key+'-v1.webp" alt="'+cwE(r.name)+'"><span class=desk-room-state>'+(current?'Current room':unlocked?'✓ Unlocked':'🔒 Locked')+'</span></div><h3>'+cwE(r.name)+'</h3>'+(r.achievement?'<small class=desk-room-achievement>'+cwE(r.achievement)+' badge</small>':'')+'<small>'+cwE(status)+'</small>'+(r.goal?'<div class=desk-room-progress role=progressbar aria-label="'+cwE(r.name)+' unlock progress" aria-valuemin=0 aria-valuemax='+r.goal+' '+(pending?'':'aria-valuenow='+completed)+'><span style="width:'+100*completed/r.goal+'%"></span></div>':'')+'<button type=button onclick="deskChooseRoom('+i+')" '+(!unlocked||current?'disabled':'')+'>'+(current?'Current room':unlocked?'Enter room':'Locked')+'</button></article>'
 }).join('')+'</div>'+(deskRoomBadgesError?'<p class=desk-room-hint role=status>Could not refresh achievement progress. <button type=button onclick="deskLoadRoomBadges()">Retry</button></p>':'')
}
function deskShowRooms(){
 if(deskDismissMatching('.desk-room-grid'))return;
 cwModal('My rooms','<div class=desk-room-panel>'+deskRoomsHTML()+'</div>');
 deskLoadRoomBadges()
}
async function deskSetEnabled(on){
 if(!live||live.admin)return;
 if(!on&&!await deskLeave())return;
 deskDismissMatching('.desk-project-panel');
 deskOn=!!on;try{sessionStorage.setItem('scribblab-desk-preview',on?'1':'0')}catch{}
 // Rendering the current state does not discard a draft or submit anything.
 if(!on){deskReaderQueue=null;openHub()}
 else if(mode==='hub'||(mode==='studio'&&!studioState.work))deskOpenHome();
 else{hubLoadPublications();draw(mode)}
}
// Count the currently visible news items, not unread notifications.
function deskNewsCount(){return (cw.data?.posts||[]).filter(p=>p.kind==='event'||p.kind==='announcement').length}
function deskNewsButton(){
 const n=deskNewsCount();
 return '<button id=desk-news-button class=desk-account-icon type=button aria-label="Announcements and events" aria-description="'+n+' current items" title="Announcements and events" onclick="deskNews()">'+ssIcon('calendar')+(n?'<span class=ss-notice-count aria-hidden=true>'+n+'</span>':'')+'</button>'
}
function deskUpdateNewsCount(){
 const button=document.getElementById('desk-news-button');
 if(button)button.outerHTML=deskNewsButton()
}
function deskShell(v,points,first,notices){
 const side=document.getElementById('student-shell-nav'),key=['home','play','paragraph','paragraphs'].includes(v)?'Practise':v==='discover'?'Read':'Write';
 document.body.classList.add('desk-enabled');
 const portrait=live.avatar?avatarCanvas(live.avatar,'',192):cwE(ssInitials(live.name));
 document.querySelector('header').innerHTML='<button type=button class=desk-logo aria-label="Home" onclick="ssNavigate(\'hub\')"><img class=brand-wordmark src="/assets/bobblab-brand-v1.png" alt="bobblab — Imaginations running wild."></button><button id=desk-room-button type=button onclick="deskShowRooms()" title="My rooms"></button><div class=desk-nav-slot></div><div class=desk-account><span id=save-status class=save-status role=status aria-live=polite></span>'+deskNewsButton()+'<button class=desk-account-icon type=button aria-label="My Achievements" title="My Achievements" onclick="ssNavigate(\'achievements\')">'+ssIcon('achievements')+'</button><button class="desk-account-icon desk-streak-icon" type=button id=desk-streak-icon aria-label="Writing streak" title="Writing streak" onclick="deskShowStreak()">'+rewardIcon('flame')+'<small>'+Number(cw.data?.progress?.streak||0)+'</small></button><button class=desk-account-icon data-publication-nav aria-label="Notifications" title="Notifications" onclick="ssNavigate(\'notifications\')">'+ssMenuIcon('notifications')+(publicationUnread?'<span class=ss-notice-count>'+publicationUnread+'</span>':'')+'</button><div class=desk-name><strong>'+cwE(first)+'</strong><small>★ '+points.toLocaleString('en-AU')+' points</small></div><details class=desk-profile><summary aria-label="My account"><span class=ss-profile-avatar>'+portrait+'</span></summary><div class=desk-dropdown><button onclick="ssNavigate(\'avatar\')">My Avatar</button><button onclick="deskShowRooms()">My rooms</button><button onclick="deskNews()">Announcements and events</button><button onclick="deskSetEnabled(false)">Classic layout</button><button onclick="logout()">Log out</button></div></details></div>';
 const groups=[['Write','challenge',[['Imaginarium','hub'],['My Studio','studio'],['Weekly Challenge'+(notices?' ('+notices+')':''),'challenge']]],['Read','book',[['Discover','discover'],['My Bookshelf','bookshelf']]],['Practise','skills',[['Skills','skills'],['Paragraphs','paragraphs']]]];
 side.dataset.signature='';
 side.innerHTML='';side.hidden=true;
 document.querySelector('.desk-nav-slot').innerHTML='<nav class=desk-nav aria-label="Student menu">'+groups.map(([name,icon,items])=>'<details class="desk-menu'+(name===key?' is-active':'')+'"><summary>'+ssIcon(icon)+' '+name+' <span aria-hidden=true>⌄</span></summary><div class=desk-dropdown>'+items.map(([label,destination])=>'<button type=button onclick="ssNavigate(\''+destination+'\')">'+cwE(label)+'</button>').join('')+'</div></details>').join('')+'</nav>';
 deskBindHoverMenus(document.querySelector('.desk-nav-slot .desk-nav'));
 deskApplyRoom()
}
function deskBindHoverMenus(nav){
 if(!nav)return;
 const menus=[...nav.querySelectorAll('.desk-menu')];
 const openMenu=menu=>{menus.forEach(other=>{if(other!==menu)other.open=false});menu.open=true};
 for(const menu of menus){
  const summary=menu.querySelector('summary');
  let mouseInside=false;
  menu.addEventListener('pointerenter',e=>{
   if(e.pointerType!=='mouse')return;
   mouseInside=true;openMenu(menu)
  });
  menu.addEventListener('pointerleave',e=>{
   if(e.pointerType!=='mouse')return;
   mouseInside=false;
   // Keep a keyboard-focused menu usable if a mouse happens to pass over it.
   if(!menu.contains(document.activeElement)||!document.activeElement?.matches(':focus-visible'))menu.open=false
  });
  summary.addEventListener('click',e=>{
   // Hover already opened the disclosure. Do not let the subsequent mouse
   // click close it; keyboard activation and touch retain native toggling.
   if(mouseInside&&e.detail>0){e.preventDefault();openMenu(menu)}
  });
  menu.addEventListener('toggle',()=>{if(menu.open)menus.forEach(other=>{if(other!==menu)other.open=false})});
  menu.addEventListener('click',e=>{if(e.target.closest('.desk-dropdown button'))menu.open=false},true)
 }
}
function deskNews(){
 if(deskDismissMatching('.desk-news-panel'))return;
 const posts=cw.data?.posts||[];
 cwModal('News','<div class=desk-news-panel>'+hubEvents(posts.filter(p=>p.kind==='event'))+hubAnnouncements(posts.filter(p=>p.kind==='announcement'))+'</div>')
}
async function deskOpenHome(){
 if(deskChallengeOpen&&!await deskCloseChallenge())return;
 if(mode==='studio'&&studioState.work){deskFocus(false);deskRefreshShelf();return}
 const seq=++deskOpening;
 hubStopPromptRotation();hubPromptIndex=0;hubLoadPublications();
 await cwLoad('hub');
 if(!deskEnabled()||seq!==deskOpening||mode!=='hub')return;
 if(studioState.work){draw('studio');return}
 await openStudio(true);
 if(!deskEnabled()||seq!==deskOpening||mode!=='studio'||studioState.error||studioState.loading||studioState.work||studioRecoveryItems().length)return;
 await studioNew()
}
async function deskLeave(){
 if(studioState.acting||studioState.inflight||studioState.loading||deskProjectBusy)return false;
 if(!await deskCloseChallenge())return false;
 if(mode==='challenge'&&!await cwCanLeave())return false;
 return true
}
async function deskNavigate(key){
 if(key==='notifications'){
  if(deskDismissMatching('.desk-notification-panel'))return;
  return openNotifications(true)
 }
 if(key==='achievements'){
  if(deskDismissMatching('.desk-achievement-panel'))return;
  return openMyAchievements(true)
 }
 if(!await deskLeave())return;
 if(key!=='studio')deskDismissMatching('.desk-project-panel');
 deskReaderQueue=null;
 if(key==='hub')return deskOpenHome();
 if(key==='studio')return deskToggleProjects();
 if(key==='challenge')return deskChallenge();
 const destinations={discover:()=>openDiscover(),bookshelf:()=>openBookshelf(),skills:()=>draw(0),paragraphs:()=>draw('paragraphs'),avatar:()=>openAvatar()};
 return destinations[key]?.()
}
function deskChallengeIsOpen(){return deskEnabled()&&deskChallengeOpen&&mode==='studio'}
function deskRenderChallenge(){
 if(!deskChallengeIsOpen())return;
 const root=m.querySelector('#studio-root');if(root)root.inert=true;
 let sheet=m.querySelector('#desk-challenge-sheet');
 const first=!sheet;
 if(!sheet){deskManuscriptScroll=m.scrollTop;m.scrollTop=0;sheet=document.createElement('section');sheet.id='desk-challenge-sheet';sheet.setAttribute('aria-label','Weekly Challenge writing sheet');m.append(sheet)}
 document.body.classList.add('desk-challenge-open');
 sheet.innerHTML='<div class=desk-challenge-top><button type=button onclick="deskCloseChallenge()">← My writing</button><span>Weekly Challenge</span></div>'+cwChallenge();
 deskRefreshRail();
 if(first)sheet.querySelector('button')?.focus({preventScroll:true});
}
async function deskCloseChallenge(){
 if(!deskChallengeOpen)return true;
 if(deskChallengeClosing)return false;
 deskChallengeClosing=true;
 try{
  if(!await cwCanLeave())return false;
  deskChallengeOpen=false;document.body.classList.remove('desk-challenge-open');
  m.querySelector('#desk-challenge-sheet')?.remove();m.scrollTop=deskManuscriptScroll;
  const root=m.querySelector('#studio-root');if(root)root.inert=false;
  deskRefreshRail();
  if(mode==='studio')document.getElementById('st-body')?.focus({preventScroll:true});
  return true
 }finally{deskChallengeClosing=false}
}
async function deskChallenge(id){
 if(!deskEnabled()||studioState.acting||studioState.inflight||deskProjectBusy)return;
 if(deskChallengeOpen){if(!await cwCanLeave())return}
 else{
  if(mode!=='studio'||!studioState.work){await deskOpenHome();if(mode!=='studio')return}
  if(studioState.loading)return;
  deskCloseTools();deskFocus(false);deskChallengeOpen=true;
 }
 if(id)cw.selected=id;else cw.selected=cw.data?.tasks?.find(t=>t.current)?.id??cw.selected;
 cw.original=null;
 await cwLoad('challenge',{overlay:true});
 if(deskChallengeIsOpen())await cwAcknowledgeFeedback()
}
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
function deskShowStreak(){
 if(deskDismissMatching('.desk-streak-panel'))return;
 const p=cw.data?.progress,streak=Number(p?.streak||0),wk=p?.current;
 const goals=Number((wk?.rounds||0)>=3)+Number((wk?.paragraphs||0)>=1)+Number(!!wk?.submitted);
 cwModal('Writing streak','<div class=desk-streak-panel><div class=desk-streak-large>'+rewardIcon('flame')+'<strong>'+streak+' '+(streak===1?'week':'weeks')+'</strong></div><p>Complete three skill rounds, a paragraph and the Weekly Challenge to keep your streak going.</p><p>'+goals+' of 3 goals completed this week.</p><button type=button onclick="deskDismissMatching(\'.desk-streak-panel\');ssNavigate(\'achievements\')">My achievements</button></div>')
}
function deskCabinetLock(){alert('No Bobblewick has ever been able to unlock this drawer! What could be hidden inside?')}
function deskProjectActivityHTML(){
 const a=studioState.activity;if(!a||deskProjectsLoading)return '';
 const count=n=>Number(n||0).toLocaleString('en-AU');
 return '<details class=desk-project-activity><summary aria-label="Your author activity">'+[['Readers',a.readers],['Followers',a.followers],['Reactions',a.reactions]].map(([label,n])=>'<span><b>'+count(n)+'</b> '+label+'</span>').join('')+'</summary><div class=desk-project-activity-detail>'+studioAuthorActivity()+'</div></details>'
}
function deskProjectsHTML(){
 const q=deskProjectQuery.trim().toLowerCase(),list=deskProjects.filter(w=>(deskProjectFilter==='all'||w.status===deskProjectFilter)&&(!q||[w.title,w.genre].some(v=>String(v||'').toLowerCase().includes(q))));
 const pages=Math.max(1,Math.ceil(list.length/3));deskProjectPage=Math.min(deskProjectPage,pages-1);
 const shown=list.slice(deskProjectPage*3,deskProjectPage*3+3);
 const controls='<div class=desk-project-controls aria-label="Filter my projects">'+[['all','All projects'],['draft','Drafts'],['pending','Awaiting review'],['published','Published']].map(([key,label])=>'<button type=button onclick="deskFilterProjects(\''+key+'\')" aria-pressed="'+(deskProjectFilter===key)+'">'+label+'</button>').join('')+'</div>';
 const cards=deskProjectsLoading?'<p role=status>Loading your projects…</p>':deskProjectsError?'<p role=alert>'+cwE(deskProjectsError)+'</p><button type=button onclick="deskLoadProjects()">Retry</button>':shown.length?shown.map(w=>'<button type=button class="desk-project-card'+(studioState.work?.id===w.id?' current':'')+'" title="'+cwE((w.title||'Untitled')+' · '+(w.genre||''))+'" onclick="deskProjectOpen('+w.id+')">'+discoverCover(studioBook(w))+'<span class=desk-project-info><strong>'+cwE(w.title||'Untitled')+'</strong><span class="desk-project-status desk-book-'+cwE(w.status)+'">'+cwE(studioLabel(w.status))+(w.chapterCount>1?' · '+w.chapterCount+' chapters':'')+'</span></span></button>').join(''):'<p>'+(deskProjectFilter==='all'&&!q?'Your next story starts here.':'No matching projects.')+'</p>';
 const arrows=pages>1?'<button class="desk-cabinet-arrow desk-cabinet-prev" type=button aria-label="Previous projects" '+(!deskProjectPage?'disabled':'')+' onclick="deskProjectTurn(-1)">‹</button><button class="desk-cabinet-arrow desk-cabinet-next" type=button aria-label="Next projects" '+(deskProjectPage>=pages-1?'disabled':'')+' onclick="deskProjectTurn(1)">›</button>':'';
 return deskProjectActivityHTML()+'<button type=button class=desk-cabinet-lock aria-label="Try the locked drawer" title="Try the locked drawer" onclick="deskCabinetLock()"></button><div class=desk-project-toolbar><button type=button class=blue onclick="deskProjectNew()">＋ New project</button></div><div class=desk-project-grid>'+cards+'</div>'+arrows+'<div class=desk-cabinet-footer>'+controls+'<input id=desk-project-search type=search aria-label="Search projects" placeholder="Search projects…" value="'+cwE(deskProjectQuery)+'" oninput="deskSearchProjects(this.value)"><button type=button onclick="deskProjectManage()">Manage</button>'+(pages>1?'<small role=status>'+(deskProjectPage+1)+' / '+pages+'</small>':'')+'</div>'
}
function deskRefreshProjects(){
 const panel=document.querySelector('dialog[open] .desk-project-panel');if(!panel)return;
 const search=document.getElementById('desk-project-search'),focused=search&&document.activeElement===search,pos=focused?search.selectionStart:null;
 panel.innerHTML=deskProjectsHTML();
 if(focused){const next=document.getElementById('desk-project-search');next?.focus({preventScroll:true});if(pos!==null)try{next.setSelectionRange(pos,pos)}catch{}}
}
function deskSearchProjects(q){deskProjectQuery=q;deskProjectPage=0;deskRefreshProjects()}
function deskProjectTurn(delta){deskProjectPage=Math.max(0,deskProjectPage+delta);deskRefreshProjects()}
async function deskLoadProjects(){
 const seq=++deskProjectsSeq;deskProjectsLoading=true;deskProjectsError='';deskRefreshProjects();
 try{const [r,a]=await Promise.all([studioApi('list'),studioApi('author-activity').catch(()=>null)]);if(seq!==deskProjectsSeq)return;deskProjects=r.works||[];studioState.activity=a?.activity||null;studioState.alias=r.alias||studioState.alias}
 catch(e){if(seq===deskProjectsSeq)deskProjectsError=e.message}
 finally{if(seq===deskProjectsSeq){deskProjectsLoading=false;deskRefreshProjects()}}
}
function deskToggleProjects(){
 if(deskDismissMatching('.desk-project-panel'))return;
 deskProjectFilter='all';deskProjectQuery='';deskProjectPage=0;deskProjectsLoading=true;
 cwModal('My Studio','<div class=desk-project-panel>'+deskProjectsHTML()+'</div>',false);
 return deskLoadProjects()
}
function deskFilterProjects(filter){
 if(!['all','draft','published','pending'].includes(filter))return;
 deskProjectFilter=filter;deskProjectPage=0;deskRefreshProjects()
}
async function deskProjectOpen(id){
 deskDismissMatching('.desk-project-panel');await deskSelectProject(id)
}
async function deskProjectNew(){
 deskDismissMatching('.desk-project-panel');await deskNewWriting()
}
async function deskProjectManage(){
 deskDismissMatching('.desk-project-panel');await deskManageProjects()
}
async function deskSaveBeforeSwitch(){
 if(studioState.acting||studioState.inflight||studioState.loading||studioState.conflict)return false;
 if(!studioState.work||!studioState.dirty)return true;
 if(!studioConfirmPrivacy('Save the current draft before switching projects'))return false;
 studioState.acting=true;studioLock();
 try{return !!(await studioFlush())&&!studioState.dirty}
 finally{studioState.acting=false;studioDraw()}
}
async function deskSelectProject(id,reload=false){
 if(!Number.isSafeInteger(id)||id<=0||!await deskLeave())return;
 if(mode!=='studio'){await deskOpenHome();if(mode!=='studio')return}
 if(studioState.work?.id===id&&!reload)return true;
 if(!await deskSaveBeforeSwitch())return;
 deskProjectBusy=true;
 try{await studioOpen(id);if(studioState.error){studioStatus(studioState.error);return false}return studioState.work?.id===id}
 finally{deskProjectBusy=false;deskRefreshShelf();deskRefreshProjects()}
}
async function deskNewWriting(){
 if(!await deskLeave())return;
 if(mode!=='studio'){await deskOpenHome();if(mode!=='studio')return}
 if(!await deskSaveBeforeSwitch())return;
 if(studioState.work&&!await studioCanLeave())return;
 await studioNew();deskRefreshShelf()
}
async function deskManageProjects(){
 if(!await deskLeave()||!await deskSaveBeforeSwitch())return;
 if(studioState.work&&!await studioCanLeave())return;
 await openStudio()
}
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
function deskElement(id,tag){
 let el=document.getElementById(id);if(!el){el=document.createElement(tag);el.id=id;document.body.append(el)}return el
}
function deskFocus(on){
 if(!deskEnabled())return;
 document.body.classList.toggle('desk-focus',!!on);
 const b=document.querySelector('.desk-focus-button');if(b){b.textContent=on?'Exit focus':'Focus';b.setAttribute('aria-pressed',String(!!on))}
 if(!on)document.body.classList.remove('desk-writing-active');
 if(deskToolsIsOpen())deskPositionTools()
}
function deskToolsIsOpen(){
 const panel=document.getElementById('desk-writing-tools');
 return !!panel&&(typeof panel.showPopover==='function'?panel.matches(':popover-open'):!panel.hidden)
}
function deskPositionTools(){
 const panel=document.getElementById('desk-writing-tools'),trigger=document.getElementById('desk-tools-trigger');
 if(!panel||!trigger)return;
 const r=trigger.getBoundingClientRect(),width=Math.min(365,innerWidth-24);
 const top=Math.min(Math.max(12,r.bottom+8),Math.max(12,innerHeight-275));
 panel.style.left=Math.max(12,Math.min(innerWidth-width-12,r.right-width))+'px';
 panel.style.top=top+'px';panel.style.maxHeight=Math.max(120,innerHeight-top-12)+'px'
}
function deskCloseTools(){
 const panel=document.getElementById('desk-writing-tools');
 if(panel){
  if(typeof panel.hidePopover==='function'){if(panel.matches(':popover-open'))panel.hidePopover()}
  else panel.hidden=true
 }
 deskToolsOpen=false;document.getElementById('desk-tools-trigger')?.setAttribute('aria-expanded','false')
}
function deskToggleTools(force){
 const panel=document.getElementById('desk-writing-tools'),trigger=document.getElementById('desk-tools-trigger');
 if(!panel||!trigger||deskChallengeOpen)return;
 const open=force===true||!deskToolsIsOpen();
 if(!open){deskCloseTools();return}
 deskPositionTools();
 if(typeof panel.showPopover==='function'){if(!panel.matches(':popover-open'))panel.showPopover()}
 else panel.hidden=false;
 deskToolsOpen=true;trigger.setAttribute('aria-expanded','true')
}
function deskConfigureStudio(){
 const root=m.querySelector('#studio-root'),paper=root?.querySelector('.st-paper');
 if(!paper)return;
 const primary=root.querySelector('.st-primary-actions'),chapter=root.querySelector('.st-chapters'),bar=root.querySelector('.st-editor-bar'),sidebar=root.querySelector('.st-sidebar'),tools=root.querySelector('.st-recovery-tools'),actions=paper.querySelector('.st-actions');
 if(primary)paper.insertBefore(primary,actions||null);
 if(chapter&&!chapter.querySelector('button'))chapter.hidden=true;
 if(!bar)return;
 // One toolbar button opens the original controls without using manuscript or
 // sidebar height. Native popovers escape the rotated paper's clipping.
 const panel=document.createElement('div');panel.id='desk-writing-tools';panel.setAttribute('role','region');panel.setAttribute('aria-label','Writing tools and cover');
 if(typeof panel.showPopover==='function')panel.setAttribute('popover','auto');else panel.hidden=true;
 panel.innerHTML='<div class=desk-tools-heading><strong>Writing tools &amp; cover</strong><button type=button aria-label="Close writing tools" onclick="deskCloseTools()">×</button></div>';
 const content=document.createElement('div');content.className='desk-tools-content';
 const genre=paper.querySelector('#st-genre'),genreLabel=paper.querySelector('label[for="st-genre"]');
 if(genreLabel)content.append(genreLabel);if(genre)content.append(genre);
 if(sidebar)content.append(sidebar);if(tools)content.append(tools);if(actions)content.append(actions);
 panel.append(content);document.body.append(panel);
 panel.addEventListener('toggle',()=>{if(panel.isConnected){deskToolsOpen=deskToolsIsOpen();document.getElementById('desk-tools-trigger')?.setAttribute('aria-expanded',String(deskToolsOpen))}});
 const back=bar.querySelector('button');if(back){back.textContent='My Studio';back.setAttribute('onclick','deskToggleProjects()');back.setAttribute('data-desk-projects','')}
 bar.insertAdjacentHTML('afterbegin','<button type=button onclick="deskNewWriting()">＋ New writing</button>');
 bar.insertAdjacentHTML('beforeend','<div class=desk-editor-controls><button id=desk-tools-trigger type=button aria-expanded="false" aria-controls="desk-writing-tools" popovertarget="desk-writing-tools" onclick="deskPositionTools();if(typeof document.getElementById(\'desk-writing-tools\').showPopover!==\'function\')deskToggleTools()">Writing tools &amp; cover</button><button type=button class=desk-focus-button aria-pressed="false" onclick="deskFocus(!document.body.classList.contains(\'desk-focus\'))">Focus</button></div>');
 if(deskToolsOpen&&!deskChallengeOpen&&!document.querySelector('dialog[open]'))deskToggleTools(true);else deskToolsOpen=false
}
function deskResetScroll(){
 if(deskEnabled()){const main=document.querySelector('main');if(main)main.scrollTop=0}
 window.scrollTo(0,0)
}
function deskAfterDraw(v){
 const rail=document.getElementById('desk-rail'),shelf=document.getElementById('desk-shelf'),props=document.getElementById('desk-props');
 const oldTools=document.getElementById('desk-writing-tools');
 if(oldTools){deskToolsOpen=deskToolsIsOpen();oldTools.remove()}
 if(!deskEnabled()){
  deskToolsOpen=false;
  document.body.classList.remove('desk-enabled','desk-writing-active','desk-focus','desk-writing-view','desk-challenge-open');deskChallengeOpen=false;
  delete document.body.dataset.deskView;delete document.body.dataset.deskRoom;
  if(rail)rail.hidden=true;if(shelf)shelf.hidden=true;if(props)props.hidden=true;
  if(deskShelfTimer){clearInterval(deskShelfTimer);deskShelfTimer=null}
  return
 }
 const previous=document.body.dataset.deskView;
 if(previous!==String(v)){deskDismissMatching('.desk-project-panel');deskResetScroll()}
 if(previous!==v||(v==='studio'&&!studioState.work))deskFocus(false);
 document.body.dataset.deskView=v;
 document.body.classList.remove('desk-writing-active');
 const writing=v==='studio'||v==='challenge'||v==='hub';
 document.body.classList.toggle('desk-writing-view',writing);
 const r=deskElement('desk-rail','aside'),s=deskElement('desk-shelf','footer');
 r.hidden=s.hidden=!writing;if(v!=='studio'||!studioState.work)deskToolsOpen=false
 const decor=deskElement('desk-props','div');decor.setAttribute('aria-hidden','true');decor.hidden=!(v==='studio'&&studioState.work);
 if(writing){
  r.setAttribute('aria-label','Writing news and progress');r.innerHTML=deskRailHTML();
  deskRefreshShelf();
  if(!deskShelfTimer)deskShelfTimer=setInterval(()=>deskRotate(1,true),5000)
 }else if(deskShelfTimer){clearInterval(deskShelfTimer);deskShelfTimer=null}
 if(v==='studio'){
  deskConfigureStudio();
  if(!studioState.work&&!studioState.loading&&!studioState.error){
   const hero=m.querySelector('.st-hero');if(hero&&!hero.querySelector('.desk-return-home'))hero.insertAdjacentHTML('afterbegin','<button type=button class=desk-return-home onclick="deskOpenHome()">← Imaginarium</button>');
  }
  if(deskChallengeOpen)deskRenderChallenge();
 }else if(deskChallengeOpen){deskChallengeOpen=false;document.body.classList.remove('desk-challenge-open')}
 if(v==='challenge')m.insertAdjacentHTML('afterbegin','<div class=desk-challenge-top><button type=button onclick="ssNavigate(\'hub\')">← Imaginarium</button><button class=desk-focus-button aria-pressed="false" onclick="deskFocus(!document.body.classList.contains(\'desk-focus\'))">Focus</button></div>');
 if(document.body.classList.contains('desk-focus'))deskFocus(true)
}
function deskTyping(target){
 return target?.matches?.('#st-body:not(:disabled),#st-title:not(:disabled),#st-chapter-title:not(:disabled),#cw-writing:not(:disabled)')
}
// Dismiss reading/collection pop-ups on a real backdrop click. Keep entry
// forms protected so an accidental click outside cannot discard typed work.
let deskBackdropDown=null;
function deskDismissMatching(selector){
 const dialog=document.querySelector('dialog[open]');
 if(!dialog?.querySelector(selector))return false;
 dialog.close();return true
}
function deskBackdropClick(e){
 const dialog=document.querySelector('dialog[open]');
 if(!dialog||e.target!==dialog)return null;
 const r=dialog.getBoundingClientRect();
 if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return null;
 if(dialog.querySelector('form:not([method=dialog]),input:not([readonly]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=hidden]),textarea:not([readonly]),[contenteditable=true]'))return null;
 return dialog
}
document.addEventListener('pointerdown',e=>{
 deskBackdropDown=deskEnabled()?deskBackdropClick(e):null;
 if(!deskEnabled())return;
 const tools=document.getElementById('desk-writing-tools');if(tools&&deskToolsIsOpen()&&!tools.contains(e.target)&&!document.getElementById('desk-tools-trigger')?.contains(e.target))deskCloseTools();
 document.querySelectorAll('.desk-profile[open],.desk-menu[open]').forEach(menu=>{if(!menu.contains(e.target))menu.open=false})
});
document.addEventListener('click',e=>{
 if(deskEnabled()&&deskBackdropDown&&deskBackdropDown===deskBackdropClick(e))deskBackdropDown.close();
 deskBackdropDown=null
});
document.addEventListener('focusin',e=>{
 if(deskEnabled())document.body.classList.toggle('desk-writing-active',!!deskTyping(e.target))
});
document.addEventListener('input',e=>{if(deskEnabled()&&deskTyping(e.target))document.body.classList.add('desk-writing-active')});
document.addEventListener('pointerdown',e=>{if(deskEnabled())document.body.classList.toggle('desk-writing-active',!!deskTyping(e.target))});
document.addEventListener('pointerout',e=>{if(deskEnabled()&&e.pointerType==='mouse'&&m.contains(e.target)&&(!(e.relatedTarget instanceof Node)||!m.contains(e.relatedTarget)))document.body.classList.remove('desk-writing-active')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&deskEnabled()&&!document.querySelector('dialog[open]')){const menu=document.querySelector('.desk-menu[open],.desk-profile[open]');if(menu){e.preventDefault();menu.open=false;menu.querySelector('summary')?.focus({preventScroll:true});return}if(deskChallengeIsOpen())deskCloseChallenge();else if(mode==='discover'&&discoverState.book!==null)deskCloseReader();else if(deskToolsIsOpen())deskCloseTools();else deskFocus(false)}});
if(typeof window!=='undefined')window.addEventListener('resize',()=>{if(deskEnabled()){deskRefreshShelf();if(deskToolsIsOpen())deskPositionTools()}});

// Plus bookshelves are a visual layer over the same authenticated reading
// collection. Nothing here creates a book, changes reading progress or unlocks a room.
const deskPlusThemes=[
 {key:'midnight',name:'Midnight library'},
 {key:'treehouse',name:'Treehouse shelves'},
 {key:'alchemist',name:'The alchemist’s cabinet'},
 {key:'celestial',name:'Celestial library'}
];
const deskPlusReadingFilters=[['all','All saved'],['reading','Continue reading'],['waiting','Want to read'],['finished','Finished reading']];
let deskPlusPage=0,deskPlusFilter='all',deskPlusBusy=false;
const deskPlusAvailable=()=>deskEnabled()&&live.plus===true;
function deskPlusTheme(){
 const chosen=deskPlusThemes.find(t=>t.key===live?.plusShelf);
 return chosen?.key||({midnight:'midnight',treehouse:'treehouse',observatory:'celestial',underwater:'celestial',skyship:'alchemist',conservatory:'treehouse'}[document.body.dataset.deskRoom]||'midnight')
}
function deskPlusCapacity(width=document.documentElement?.clientWidth||1600){
 return width>=1500?6:width>=1200?5:width>=900?4:width>=620?3:2
}
function deskPlusReset(resetFilter=false){deskPlusPage=0;if(resetFilter)deskPlusFilter='all'}
function deskPlusStylesButton(){
 return '<button type=button class=desk-plus-style-button onclick="deskShowShelfStyles()" title="Choose a bookshelf style">'+(deskPlusAvailable()?'Shelf style':'Shelf styles')+' <span>Plus</span></button>'
}
function deskShowShelfStyles(){
 if(!deskEnabled())return;
 if(deskDismissMatching('.desk-plus-picker'))return;
 const access=deskPlusAvailable(),chosen=live.plusShelf;
 cwModal('Bookshelf styles','<div class=desk-plus-picker><div class=desk-plus-picker-head><span class=desk-plus-pill>bobblab Plus</span>'+(access?'<button type=button aria-pressed="'+!chosen+'" onclick="deskChoosePlusShelf(null)">Match my room</button>':'<span>Ask your teacher about Plus access.</span>')+'</div><div class=desk-plus-theme-grid>'+deskPlusThemes.map(t=>'<button type=button class=desk-plus-theme aria-pressed="'+(access&&deskPlusTheme()===t.key)+'" '+(!access?'disabled':'onclick="deskChoosePlusShelf(\''+t.key+'\')"')+'><img src="/assets/bookshelf-'+t.key+'-v2.webp" alt=""><span>'+cwE(t.name)+'</span>'+(access&&deskPlusTheme()===t.key?'<small>✓ Current</small>':!access?'<small>Plus</small>':'')+'</button>').join('')+'</div><p role=status id=desk-plus-style-status></p></div>')
}
async function deskChoosePlusShelf(theme){
 if(!deskPlusAvailable()||deskPlusBusy||!(theme===null||deskPlusThemes.some(t=>t.key===theme)))return;
 deskPlusBusy=true;
 try{
  const result=await request('plus-shelf',{theme});live.plus=result.plus;live.plusShelf=result.plusShelf;
  document.querySelector('dialog')?.close();
  if(mode==='discover'&&discoverState.scope==='bookshelf'&&discoverState.book===null)draw('discover')
 }catch(e){const status=document.getElementById('desk-plus-style-status');if(status)status.textContent=e.message}
 finally{deskPlusBusy=false}
}
function deskPlusReadingGroup(b){return b.reading?.finished?'finished':b.reading?.started?'reading':'waiting'}
function deskPlusSetFilter(filter){
 if(!deskPlusReadingFilters.some(([key])=>key===filter))return;
 deskPlusFilter=filter;deskPlusPage=0;discoverRefreshResults()
}
function deskPlusTurnPage(n){deskPlusPage=Math.max(0,deskPlusPage+n);discoverRefreshResults()}
function deskPlusBook(b){
 const i=discoverBooks.indexOf(b),r=b.reading,group=deskPlusReadingGroup(b);
 const status=group==='finished'?'Finished':r.newChapter?'New chapter':group==='reading'?'Chapter '+r.position+' of '+r.latestPosition:'Want to read';
 const label=(r.saved?'Remove bookmark for ':'Save to bookshelf: ')+b.title;
 return '<div class=desk-plus-book><div class=desk-plus-volume><button type=button class="dc-book desk-plus-read" aria-label="'+cwE('Read '+b.title+' by '+b.author+' · '+status)+'" title="'+cwE(b.title+' — '+b.author+' · '+status)+'" onclick="discoverRead('+i+')">'+discoverCover(b)+'</button><div class=desk-plus-actions><button type=button class=desk-plus-bookmark aria-pressed="'+!!r.saved+'" aria-label="'+cwE(label)+'" title="'+cwE(label)+'" onclick="discoverChangeReading('+i+',\'reader-bookmark\',{enabled:'+!r.saved+'})"><svg aria-hidden=true width=14 height=14 viewBox="0 0 24 24" fill="none" stroke=currentColor stroke-width=2><path d="M6 4h12v17l-6-4-6 4z"/></svg></button><button type=button class=desk-plus-remove aria-label="'+cwE('Remove '+b.title+' from bookshelf')+'" title="Remove from bookshelf" onclick="discoverRemoveBook('+i+')">×</button></div><span class=desk-plus-book-status>'+cwE(status)+'</span></div></div>'
}
function deskPlusShelfResults(list){
 const order={reading:0,waiting:1,finished:2};
 const filtered=list.filter(b=>deskPlusFilter==='all'||deskPlusReadingGroup(b)===deskPlusFilter).sort((a,b)=>order[deskPlusReadingGroup(a)]-order[deskPlusReadingGroup(b)])
 const capacity=deskPlusCapacity(),size=capacity*2,pages=Math.max(1,Math.ceil(filtered.length/size));
 deskPlusPage=Math.min(deskPlusPage,pages-1);
 const visible=filtered.slice(deskPlusPage*size,(deskPlusPage+1)*size),theme=deskPlusTheme();
 const empty=discoverState.libraryStatus?'':discoverState.query.trim()||discoverState.genre!=='All'||deskPlusFilter!=='all'?'<div class=desk-plus-empty><strong>No matching books</strong><button type=button onclick="deskPlusSetFilter(\'all\');discoverFilter(\'All\');document.getElementById(\'dc-search\').value=\'\';discoverSearch(\'\')">Clear filters</button></div>':'<div class=desk-plus-empty><strong>Your bookshelf is waiting for you</strong><span>Save a book in Discover or start reading one.</span><button type=button onclick="openDiscover()">Browse Discover</button></div>';
 return '<section id=desk-plus-shelf aria-label="My illustrated bookshelf"><div class=desk-plus-toolbar><div class=desk-plus-filters><select id=desk-plus-reading aria-label="Reading status" onchange="deskPlusSetFilter(this.value)">'+deskPlusReadingFilters.map(([key,label])=>'<option value="'+key+'" '+(deskPlusFilter===key?'selected':'')+'>'+cwE(label)+'</option>').join('')+'</select></div><div class=desk-plus-pagination><span role=status>'+filtered.length+' '+(filtered.length===1?'book':'books')+(pages>1?' · '+(deskPlusPage+1)+' / '+pages:'')+'</span>'+'</div></div><div class=desk-plus-stage data-shelf-theme="'+theme+'" style="--shelf-capacity:'+capacity+'"><div class="desk-plus-row desk-plus-top">'+visible.slice(0,capacity).map(deskPlusBook).join('')+'</div><div class="desk-plus-row desk-plus-bottom">'+visible.slice(capacity).map(deskPlusBook).join('')+'</div>'+(pages>1?'<button type=button class="desk-plus-page-arrow desk-plus-prev" aria-label="Previous shelf page" '+(!deskPlusPage?'disabled':'')+' onclick="deskPlusTurnPage(-1)">‹</button><button type=button class="desk-plus-page-arrow desk-plus-next" aria-label="Next shelf page" '+(deskPlusPage>=pages-1?'disabled':'')+' onclick="deskPlusTurnPage(1)">›</button>':'')+(!visible.length?empty:'')+'</div></section>'
}
// Uploaded covers can have any portrait (or landscape) proportion. Size the
// physical book to the image, rather than cropping it to a generic 4:5 cover.
if(typeof window!=='undefined'){
 document.addEventListener('load',event=>{
  const img=event.target;
  if(img.matches?.('#desk-plus-shelf .desk-plus-read > .dc-upload img')&&img.naturalWidth&&img.naturalHeight){
   img.closest('.desk-plus-volume')?.style.setProperty('--shelf-cover-ratio',String(img.naturalWidth/img.naturalHeight));
  }
 },true);
 let lastShelfCapacity=deskPlusCapacity();
 window.addEventListener('resize',()=>{const capacity=deskPlusCapacity();if(capacity===lastShelfCapacity)return;lastShelfCapacity=capacity;if(document.getElementById('desk-plus-shelf'))discoverRefreshResults()})
}

// Clock-tower Discover is independent of the Classic catalogue and Plus bookshelf.
function deskDiscoverIcon(genre){
 const icons={
  All:'<path d="M12 5C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1zm0 0v15"/>',
  Mystery:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 5 5" stroke-width="3"/>',
  Fantasy:'<path fill="currentColor" stroke="none" d="M2 21c3-5 6-6 6-10L3 8l7-1 3-5 2 4 6-2-2 5 3 3-6 2-2-2c-1 3-1 5 4 9H2z"/><circle cx="15.5" cy="8.5" r=".8" fill="#332015" stroke="none"/>',
  Persuasive:'<path d="M20 11a8 8 0 0 1-8 8H8l-5 3 1-6a8 8 0 1 1 16-5Z"/><path d="M7 9h10M7 13h7"/>',
  Adventure:'<path d="m2 20 8-15 5 9 3-5 4 11H2Z"/><path d="m7 11 3 2 3-2"/>',
  Humour:'<path d="M3 5c6 3 12 3 18 0v6c0 6-4 10-9 12-5-2-9-6-9-12V5Z"/><path d="M7 16q5 5 10 0M7 11l2-1m6 0 2 1"/>',
  Poetry:'<path fill="currentColor" stroke="none" d="M21 2C10 2 5 9 6 18l-4 4 2 1 5-6c8 0 12-7 12-15Z"/><path d="m7 18 11-12" stroke="#412815" stroke-width="1.3"/>',
  'Science fiction':'<circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="12" ry="4" transform="rotate(-30 12 12)" stroke="#342013" stroke-width="4"/><ellipse cx="12" cy="12" rx="12" ry="4" transform="rotate(-30 12 12)" stroke-width="1.6"/>'
 };
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[genre]||icons.All)+'</svg>'
}
let deskDiscoverClockTimer;
function deskDiscoverClock(){
 requestAnimationFrame(()=>{
  clearInterval(deskDiscoverClockTimer);
  function tick(){
   const clock=document.getElementById('dc-tower-clock');
   if(!clock){clearInterval(deskDiscoverClockTimer);return}
   const now=new Date(),m=now.getMinutes()+now.getSeconds()/60,h=now.getHours()%12+m/60;
   clock.querySelector('[data-hour]').setAttribute('transform','rotate('+h*30+')');
   clock.querySelector('[data-minute]').setAttribute('transform','rotate('+m*6+')');
   clock.setAttribute('aria-label','Local time: '+now.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}));
  }
  tick();if(document.getElementById('dc-tower-clock'))deskDiscoverClockTimer=setInterval(tick,1000);
 });
 return '<svg id="dc-tower-clock" viewBox="0 0 1586 992" preserveAspectRatio="none" role="img" aria-label="Local time"><g transform="translate(131 271) scale(.70 1)" fill="#2b190e" stroke="#ba8b49" stroke-width="1.6" stroke-linejoin="round"><g data-hour><path d="M-8 14L-5 -41Q-19 -55 -5 -68L0 -94 5 -68Q19 -55 5 -41L8 14 0 24Z"/><path d="M0 -40L0 -77" stroke="#e2b675" stroke-width="1.3"/></g><g data-minute><path d="M-5 18L-3 -74Q-14 -87 -4 -100L0 -139 4 -100Q14 -87 3 -74L5 18 0 25Z"/><path d="M0 -73L0 -121" stroke="#e2b675" stroke-width="1.2"/></g><circle r="10" fill="#472715" stroke="#d8a66a"/><circle r="4" fill="#e5b877"/></g></svg>'
}
function deskDiscoverView(genres){
 const tabs=[['all','All publications'],['following','Following']];
 return '<div id=dc-root class="dc-browse dc-clocktower"><div class=dc-tower-heading><h1>Discover</h1></div>'+deskDiscoverClock()+'<div class=dc-tower-tabs>'+tabs.map(([key,label])=>'<button type=button aria-pressed="'+(discoverState.scope===key)+'" onclick="openDiscover(null,null,\''+key+'\')">'+label+'</button>').join('')+'<button type=button onclick="openBookshelf()">My Bookshelf</button></div><div class=dc-tower-search><span class=dc-tower-search-icon aria-hidden=true>'+deskDiscoverIcon('Mystery')+'</span><input id=dc-search type=search aria-label="Search publications" placeholder="Search titles, authors or genres…" value="'+cwE(discoverState.query)+'" oninput="discoverSearch(this.value)"><button type=button onclick="discoverSearch(document.getElementById(\'dc-search\').value)">'+deskDiscoverIcon('Mystery')+' Search</button><button type=button class=dc-tower-surprise onclick="discoverSurprise()">✦ Surprise me</button></div><div class=dc-genres aria-label="Filter by genre">'+genres.map(g=>'<button type=button data-dc-genre="'+cwE(g)+'" aria-pressed="'+(discoverState.genre===g)+'" onclick="discoverFilter(this.dataset.dcGenre)"><span class=dc-tower-dial aria-hidden=true>'+deskDiscoverIcon(g)+'</span><span class=dc-tower-label>'+cwE(g)+'</span></button>').join('')+'</div><div id=dc-results>'+deskDiscoverResults(discoverMatches())+'</div><p id=dc-library-status class=dc-tower-status role=status>'+cwE(discoverState.libraryStatus||'')+'</p></div>'
}
function deskDiscoverCollection(value){
 discoverState.towerCollection=value;discoverRefreshResults();document.getElementById('dc-tower-collection')?.focus({preventScroll:true})
}
function deskDiscoverResults(list){
 const following=discoverState.scope==='following',selected=list.filter(b=>b.real&&b.featured),featured=selected.length?selected:list.filter(b=>!b.real&&b.featured),gems=discoverState.gems.map(id=>list.find(b=>b.real&&b.id===id&&!b.featured)).filter(Boolean);
 const groups={all:[...new Set([...featured,...gems,...list.filter(b=>b.real),...list])],featured,books:list.filter(discoverIsBook),stories:list.filter(b=>!discoverIsBook(b)),gems};
 const key=discoverState.towerCollection||'all',books=following?list:(groups[key]||groups.all);
 const choices=[['all','All stories & books'],['featured','Featured stories'],['books','Browse books'],['stories','Browse stories'],['gems','Hidden Gems']];
 return '<section class="dc-shelf dc-scroll-shelf dc-tower-display"><div class=dc-tower-shelf-controls>'+(following?'<h2>Authors you follow</h2>':'<select id=dc-tower-collection aria-label="Publication collection" onchange="deskDiscoverCollection(this.value)">'+choices.map(([k,label])=>'<option value="'+k+'" '+(key===k?'selected':'')+'>'+label+'</option>').join('')+'</select>')+'<span role=status>'+books.length+' publication'+(books.length===1?'':'s')+'</span>'+(books.length>1?'<div class=dc-shelf-arrows hidden><button type=button aria-label="Previous publications" onclick="deskDiscoverScroll(-1)">‹</button><button type=button aria-label="More publications" onclick="deskDiscoverScroll(1)">›</button></div>':'')+'</div>'+(books.length?'<div id=dc-shelf-tower class=dc-books tabindex=0 role=region aria-label="Publications" onscroll="discoverSyncShelfControls()">'+books.map(deskDiscoverCard).join('')+'</div>':'<p class=dc-tower-empty>'+(following?'No matching publications from followed authors.':'No matching publications. Try another collection, title or genre.')+'</p>')+'</section>'
}
function deskDiscoverScroll(direction){
 const el=document.getElementById('dc-shelf-tower');if(el)el.scrollBy({left:direction*(el.clientWidth+parseFloat(getComputedStyle(el).columnGap||0)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
}
function deskDiscoverCard(b){
 const i=discoverBooks.indexOf(b),r=b.reading;
 return '<article class=dc-tower-book><button type=button class=dc-book title="'+cwE(b.title)+'" aria-label="'+cwE('Read '+b.title+' by '+b.author)+'" onclick="discoverRead('+i+')">'+discoverCover(b)+'<span class=dc-tower-book-title>'+cwE(b.title)+'</span><span class=dc-tower-author>'+cwE(b.author)+'</span><span class=dc-tower-read>▶ Read</span></button>'+(b.real&&r?'<button type=button class=dc-tower-save aria-label="'+cwE((r.saved?'Remove bookmark for ':'Save to bookshelf: ')+b.title)+'" aria-pressed="'+!!r.saved+'" onclick="discoverChangeReading('+i+',\'reader-bookmark\',{enabled:'+(!r.saved)+'})">'+(r.saved?'✓ Saved':'♧ Save')+'</button>':'')+'</article>'
}
