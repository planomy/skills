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
 deskDismissMatching('.desk-project-panel,.desk-manage-panel');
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
 document.querySelector('header').innerHTML='<button type=button class=desk-logo aria-label="Home" onclick="ssNavigate(\'hub\')"><img class=brand-wordmark src="/assets/bobblab-brand-v1.png" alt="bobblab — Imaginations running wild."></button><button id=desk-room-button type=button onclick="deskShowRooms()" title="My rooms"></button><div class=desk-nav-slot></div><div class=desk-account><span id=save-status class=save-status role=status aria-live=polite></span>'+deskNewsButton()+'<button class=desk-account-icon type=button aria-label="My Achievements" title="My Achievements" onclick="ssNavigate(\'achievements\')">'+ssIcon('achievements')+'</button><button class="desk-account-icon desk-streak-icon" type=button id=desk-streak-icon aria-label="Writing streak" title="Writing streak" onclick="deskShowStreak()">'+rewardIcon('flame')+'<small>'+Number(cw.data?.progress?.streak||0)+'</small></button>'+deskAuthorButton()+'<button class=desk-account-icon data-publication-nav aria-label="Notifications" title="Notifications" onclick="ssNavigate(\'notifications\')">'+ssMenuIcon('notifications')+(publicationUnread?'<span class=ss-notice-count>'+publicationUnread+'</span>':'')+'</button><div class=desk-name><strong>'+cwE(first)+'</strong><small>★ '+points.toLocaleString('en-AU')+' points</small></div><details class=desk-profile name=desk-header-menu><summary aria-label="My account"><span class=ss-profile-avatar>'+portrait+'</span></summary><div class=desk-dropdown><button onclick="ssNavigate(\'avatar\')">My Avatar</button><button onclick="deskShowRooms()">My rooms</button><button onclick="deskNews()">Announcements and events</button><button onclick="deskSetEnabled(false)">Classic layout</button><button onclick="logout()">Log out</button></div></details></div>';
 const groups=[['Write','challenge',[['Imaginarium','hub'],['My Studio','studio'],['Weekly Challenge'+(notices?' ('+notices+')':''),'challenge']]],['Read','book',[['Discover','discover'],['My Bookshelf','bookshelf']]],['Practise','skills',[['Skills','skills'],['Paragraphs','paragraphs']]]];
 side.dataset.signature='';
 side.innerHTML='';side.hidden=true;
 document.querySelector('.desk-nav-slot').innerHTML='<nav class=desk-nav aria-label="Student menu">'+groups.map(([name,icon,items])=>'<details class="desk-menu'+(name===key?' is-active':'')+'" name=desk-header-menu><summary>'+ssIcon(icon)+' '+name+' <span aria-hidden=true>⌄</span></summary><div class=desk-dropdown>'+items.map(([label,destination])=>'<button type=button onclick="ssNavigate(\''+destination+'\')">'+cwE(label)+'</button>').join('')+'</div></details>').join('')+'</nav>';
 deskBindHoverMenus(document.querySelector('.desk-nav-slot .desk-nav'));
 deskApplyRoom()
}
function deskBindHoverMenus(nav){
 if(!nav)return;
 const menus=[...nav.querySelectorAll('.desk-menu')];
 const group=[...(nav.closest?.('header')||nav).querySelectorAll('.desk-menu,.desk-profile,.desk-author-activity')];
 const closeOthers=menu=>group.forEach(other=>{if(other!==menu)other.open=false});
 const openMenu=menu=>{closeOthers(menu);menu.open=true};
 for(const menu of menus){
  const summary=menu.querySelector('summary');
  let mouseInside=false,lastPointerType='';
  summary.addEventListener('pointerdown',e=>{lastPointerType=e.pointerType});
  // Only the actual header tab can activate hover; the overlapping dropdown
  // must never open a neighbouring tab while the pointer is moving across it.
  summary.addEventListener('pointerenter',e=>{
   if(e.pointerType!=='mouse')return;
   mouseInside=true;openMenu(menu)
  });
  menu.addEventListener('pointerleave',e=>{
   if(e.pointerType!=='mouse')return;
   mouseInside=false;
   if(!menu.contains(document.activeElement)||!document.activeElement?.matches(':focus-visible'))menu.open=false
  });
  summary.addEventListener('click',e=>{
   e.preventDefault();
   if(mouseInside&&e.detail>0&&lastPointerType==='mouse')openMenu(menu);
   else if(menu.open)menu.open=false;
   else openMenu(menu)
  });
  // Close only after the selected button receives its click (including touch).
  menu.addEventListener('click',e=>{if(e.target.closest('.desk-dropdown button'))menu.open=false})
 }
 for(const menu of group)menu.addEventListener('toggle',()=>{
  if(!menu.open)return;
  closeOthers(menu);
  if(menu.matches?.('.desk-author-activity'))deskLoadAuthorActivity(menu)
 })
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
 // Viewing the project cabinet does not leave or modify the current manuscript.
 // A project switch still runs the editor's save/leave guards.
 if(key==='studio')return deskToggleProjects();
 if(!await deskLeave())return;
 deskDismissMatching('.desk-project-panel,.desk-manage-panel');
 deskReaderQueue=null;
 if(key==='hub')return deskOpenHome();
 if(key==='challenge')return deskChallenge();
 const destinations={discover:()=>openDiscover(),bookshelf:()=>openBookshelf(),skills:()=>draw(0),paragraphs:()=>draw('paragraphs'),avatar:()=>openAvatar()};
 return destinations[key]?.()
}
