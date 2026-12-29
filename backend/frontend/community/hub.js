const hubLibrary={works:[],loading:false,error:false,seq:0};
async function hubLoadPublications(){
 const seq=++hubLibrary.seq;hubLibrary.works=[];hubLibrary.loading=true;hubLibrary.error=false;
 try{const expanded=typeof deskEnabled==='function'&&deskEnabled(),count=expanded?24:4;const data=await studioApi('latest',expanded?{limit:count}:{});if(seq!==hubLibrary.seq)return;
  hubLibrary.works=data.works.filter(w=>Number.isSafeInteger(w.id)&&w.id>0&&studioGenres.includes(w.genre)&&studioThemes.some(t=>t[0]===w.theme)).slice(0,count).map(w=>({...w,symbol:studioThemes.find(t=>t[0]===w.theme)?.[2]||'✦'}));
  hubSelectExemplars(Math.max(0,(expanded?10:4)-hubLibrary.works.length))
 }catch{if(seq===hubLibrary.seq)hubLibrary.error=true}
 finally{if(seq===hubLibrary.seq){hubLibrary.loading=false;if(mode==='hub'){const shelf=document.getElementById('hub-publications');if(shelf){shelf.outerHTML=hubPublications();if(!(typeof deskEnabled==='function'&&deskEnabled()))hubStartPromptRotation()}}if((typeof deskEnabled==='function'&&deskEnabled()))deskRefreshShelf()}}
}
function openHub(){if((typeof deskEnabled==='function'&&deskEnabled()))return deskOpenHome();hubStopPromptRotation();hubPromptIndex=0;hubLoadPublications();cwLoad('hub')}
function openWeeklyChallenge(){if(typeof deskEnabled==='function'&&deskEnabled())return deskChallenge();cw.original=null;return cwLoad('challenge').then(cwAcknowledgeFeedback)}
async function cwOpenReturned(id){if(typeof deskEnabled==='function'&&deskEnabled())return deskChallenge(id);cw.selected=id;cw.original=null;await cwLoad('challenge');await cwAcknowledgeFeedback()}
async function cwAcknowledgeFeedback(){const t=cwTask(),r=t?.work?.returned;if(!cwChallengeActive()||!r?.unread)return;try{const result=await cwApi('feedback-seen',{id:t.id,returnedAt:r.at});t.work=result.work;if(cwChallengeActive()&&cw.selected===t.id)cwDrawChallenge()}catch{}}
function cwStatus(){return cw.loading&&!cw.data?'<p role=status>Loading…</p>':cw.error?'<p role=alert>'+cwE(cw.error)+'</p>':''}
// Shared student navigation. Hub content retains the line icons; the student menu uses colourful game-style icons.
const ssPaths={avatar:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2',hub:'M3 10l9-7 9 7v11H3z M9 21v-8h6v8',skills:'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',paragraphs:'M5 3h10l4 4v14H5z M15 3v5h4 M8 12h8 M8 16h8',challenge:'M14 5l5 5 M3 21l5-1 13-13-4-4L4 16z',achievements:'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v3a4 4 0 0 0 4 4 M17 5h4v3a4 4 0 0 1-4 4 M12 15v5 M7 21h10',calendar:'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h2 M12 14h2 M7 17h2 M12 17h2',megaphone:'M3 9h5l13-5v16L8 15H3z M8 15l2 6h4l-2-5',book:'M12 5C8 2 5 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-3-1-6-2-10 1z M12 5v16',target:'M21 11a9 9 0 1 1-9-8 M17 12a5 5 0 1 1-5-5 M12 12l9-9 M17 3h4v4',chat:'M3 4h18v13h-9l-6 5v-5H3z M7 10h1 M12 10h1 M17 10h1'};
const ssIcon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+ssPaths[k]+'"/></svg>';
const ssItems=[
 ['', [['hub','Home','openHub()']]],
 ['Write',[['studio','My Studio','openStudio()'],['challenge','Weekly Challenge','openWeeklyChallenge()']]],
 ['Read',[['discover','Discover','openDiscover()'],['bookshelf','My Bookshelf','openBookshelf()']]],
 ['Practise',[['skills','Skills','draw(0)'],['paragraphs','Paragraphs',"draw('paragraphs')"]]],
 ['', [['notifications','Notifications','openNotifications()'],['achievements','My Achievements','openMyAchievements()'],['avatar','My Avatar','openAvatar()']]]
];
const ssMenuPaths={"bookshelf":"M3 4h5v16H3z M8 4h5v16H8z M15 5l4-1 4 15-4 1z M2 20h21","notifications":"M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4","hub":"M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z","discover":"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M16.5 7.5l-3 6-6 3 3-6z","studio":"M14 3l7 7-3 8-15 3 3-15 8-3z M3 21l8.5-8.5 M11.5 10.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z M14 3l7 7","skills":"M2 9 12 4l10 5-10 5z M6 11v6c3 3 9 3 12 0v-6 M22 9v7","paragraphs":"M3 5h18 M3 10h12 M3 15h18 M3 20h12","challenge":"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z","achievements":"M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v3a4 4 0 0 0 4 4 M17 5h4v3a4 4 0 0 1-4 4 M12 15v5 M7 21h10","avatar":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2z"};
const ssMenuIcon=k=>'<span class="ss-menu-icon-slot" aria-hidden="true"><svg class="ss-menu-outline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="'+ssMenuPaths[k]+'"/></svg></span>';
const ssInitials=n=>String(n||'').trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase();
// Private author notifications; sidebar count is refreshed with existing presence responses.
let publicationUnread=0;
let authorActivityUnread=0,authorActivityOwner=null;
function currentAuthorUnread(){return typeof live!=='undefined'&&live?.uid===authorActivityOwner?authorActivityUnread:0}
const followInbox={data:null,busy:false,error:'',seq:0};
const followApi=(action,extra={})=>request('following',{action,...extra,schema:2});
function updateNoticeBadge(b,n,label){
 if(!b)return;
 b.setAttribute('aria-description',n+' unread '+label);
 let count=b.querySelector('.ss-notice-count');
 if(n&&!count){count=document.createElement('span');count.className='ss-notice-count';count.setAttribute('aria-hidden','true');b.append(count)}
 if(n)count.textContent=n;else count?.remove();
}
function applyPublicationUnread(n,authorCount){
 if(!Number.isSafeInteger(n)||n<0)return;
 publicationUnread=n;
 if(Number.isSafeInteger(authorCount)&&authorCount>=0){authorActivityOwner=live?.uid;authorActivityUnread=authorCount}
 updateNoticeBadge(document.querySelector('[data-publication-nav]'),n,'notifications');
 updateNoticeBadge(document.querySelector('[data-author-activity-nav]'),currentAuthorUnread(),'author activity notifications');
}
function followApply(data){followInbox.data=data;applyPublicationUnread(data.unread,data.authorActivityUnread)}
function refreshNotifications(){
 const panel=document.querySelector('dialog[open] .desk-notification-panel');
 if(panel)panel.innerHTML=renderNotifications(true);
 else if(mode==='notifications')draw('notifications')
}
async function openNotifications(asDialog=false){
 if(!live||live.admin)return;const seq=++followInbox.seq;
 followInbox.busy=true;followInbox.error='';
 if(asDialog){const dialog=cwModal('Notifications','<div class=desk-notification-panel>'+renderNotifications(true)+'</div>');const close=dialog.querySelector('.cw-close button');if(close){close.textContent='×';close.setAttribute('aria-label','Close notifications')}}
 else{draw('notifications');(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))}

 try{const data=await followApi('view');if(seq===followInbox.seq)followApply(data)}
 catch(e){if(seq===followInbox.seq)followInbox.error=e.message}
 finally{if(seq===followInbox.seq){followInbox.busy=false;refreshNotifications()}}
}
async function followInboxAction(action,extra={}){
 if(followInbox.busy)return false;followInbox.busy=true;followInbox.error='';
 try{followApply(await followApi(action,extra));return true}
 catch(e){followInbox.error=e.message;return false}
 finally{followInbox.busy=false;refreshNotifications()}
}
async function openPublicationNotice(id){
 const note=followInbox.data?.items.find(n=>n.id===id&&n.kind==='publication');if(!note||followInbox.busy)return;
 if(await followInboxAction('read',{id}))openDiscover(note.workId,note.chapter);
}
async function openFeedbackNotice(id){
 const note=followInbox.data?.items.find(n=>n.id===id&&n.kind==='feedback');if(!note||followInbox.busy)return;
 if(await followInboxAction('read',{kind:'feedback',id}))openDiscover(note.workId);
}
function renderFeedbackNotice(n){
 const emojis=(n.reactions||[]).map(i=>discoverReactions[i]?.join(' ')).filter(Boolean).join(' · ');
 const message=Number.isInteger(n.message)?discoverMessages[n.message]||'':'';
 return '<button type=button class="publication-notice-row feedback-notice'+(n.read?'':' unread')+'" onclick="openFeedbackNotice('+n.id+')"><span class=publication-notice-icon>'+rewardIcon('reader')+'</span><span class=publication-notice-copy><strong>Someone left feedback on your writing!</strong><span>'+cwE(n.title)+'</span>'+(emojis?'<span>'+cwE(emojis)+'</span>':'')+(message?'<span>'+cwE(message)+'</span>':'')+'<small>'+cwDate(n.created)+'</small></span>'+(n.read?'':'<span class=publication-unread-dot aria-label="Unread"></span>')+'<span aria-hidden=true>›</span></button>';
}
async function openBookshelfNotice(id){
 const note=followInbox.data?.items.find(n=>n.id===id&&n.kind==='bookshelf');if(!note||followInbox.busy)return;
 if(await followInboxAction('read',{kind:'bookshelf',id}))openDiscover(note.workId);
}
function renderBookshelfNotice(n){
 return '<button type=button class="publication-notice-row bookshelf-notice'+(n.read?'':' unread')+'" onclick="openBookshelfNotice('+n.id+')"><span class=publication-notice-icon>'+rewardIcon('book')+'</span><span class=publication-notice-copy><strong>Someone saved your writing to their bookshelf!</strong><span>'+cwE(n.title)+'</span><small>'+cwDate(n.created)+'</small></span>'+(n.read?'':'<span class=publication-unread-dot aria-label="Unread"></span>')+'<span aria-hidden="true">›</span></button>';
}
function openFollowerNotice(id){return followInboxAction('read',{kind:'follower',id})}
async function openReviewNotice(id){
 const note=followInbox.data?.items.find(n=>n.kind==='review'&&n.id===id);if(!note||followInbox.busy)return;
 if(!await followInboxAction('read',{kind:'review',id}))return;
 // Never replace an editor with unsaved work. Existing Studio recovery remains in control.
 if(typeof deskEnabled==='function'&&deskEnabled()){
  deskDismissMatching('.desk-notification-panel');
  if(note.topic==='profile'||note.topic==='pen-name'){await authorEditOpen();return}
  await deskSelectProject(note.workId,true);if(note.chapterId&&studioState.work?.id===note.workId)await studioSelectChapter(note.chapterId);return
 }
 await openStudio();
 if(mode!=='studio'||studioState.loading||studioState.work||studioState.error)return;
 if(note.topic==='profile'||note.topic==='pen-name'){await authorEditOpen();return}
 if(!studioState.works.some(w=>w.id===note.workId))return;
 await studioOpen(note.workId);
 if(note.chapterId&&studioState.work?.id===note.workId)await studioSelectChapter(note.chapterId);
}
function renderReviewNotice(n){
 const topic={'work':'writing','chapter':'chapter','profile':'author profile','pen-name':'pen name'}[n.topic]||'submission';
 const approved=n.outcome==='approved',removed=n.outcome==='removed';
 const title=approved?'Your '+topic+' has been approved!':removed?'Your author profile has been removed':'Your '+topic+' was returned for changes';
 const detail=approved&&['work','chapter'].includes(n.topic)?'Now published in Discover.':approved&&n.topic==='pen-name'?'Your new pen name is ready to use.':approved?'Your author profile is ready.':removed?'Open your author profile to check its status.':'Open My Studio to review the feedback.';
 return '<button type=button class="publication-notice-row review-notice'+(n.read?'':' unread')+'" onclick="openReviewNotice('+n.id+')"><span class=publication-notice-icon>'+rewardIcon(approved?'check':'paragraph')+'</span><span class=publication-notice-copy><strong>'+cwE(title)+'</strong>'+(n.title?'<span>'+cwE(n.title)+'</span>':'')+'<span>'+cwE(detail)+'</span><small>'+cwDate(n.created)+'</small></span>'+(n.read?'':'<span class=publication-unread-dot aria-label="Unread"></span>')+'<span aria-hidden=true>›</span></button>';
}
async function openWriterAward(id){
 const note=followInbox.data?.items.find(n=>n.kind==='writer-award'&&n.id===id);if(!note||followInbox.busy)return;
 if(await followInboxAction('read',{kind:'writer-award',id})){
  if(typeof deskEnabled==='function'&&deskEnabled())deskDismissMatching('.desk-notification-panel');
  await cwOpenReturned(note.challengeId)
 }
}
function renderWriterAward(n){
 return '<button type=button class="publication-notice-row review-notice writer-award-notice'+(n.read?'':' unread')+'" onclick="openWriterAward('+n.id+')"><span class=publication-notice-icon aria-hidden=true>🏆</span><span class=publication-notice-copy><strong>Congratulations! You’re our Writer of the Week!</strong><span>'+cwE(n.title)+'</span><span>Your writing has been featured on Home.</span><small>'+cwDate(n.created)+'</small></span>'+(n.read?'':'<span class=publication-unread-dot aria-label="Unread"></span>')+'<span aria-hidden=true>›</span></button>';
}
function renderNoticeRow(n){
 if(n.kind==='writer-award')return renderWriterAward(n);
 if(n.kind==='review')return renderReviewNotice(n);
 if(n.kind==='feedback')return renderFeedbackNotice(n);
 if(n.kind==='bookshelf')return renderBookshelfNotice(n);
 if(n.kind==='follower')return '<button type=button class="publication-notice-row follower-notice'+(n.read?'':' unread')+'" onclick="openFollowerNotice('+n.id+')"><span class="publication-notice-icon follower-notice-icon">'+rewardIcon('reader')+'</span><span class=publication-notice-copy><strong>You’ve gained a new follower!</strong><span>Someone is looking forward to your next publication.</span><small>'+cwDate(n.created)+'</small></span>'+(n.read?'':'<span class=publication-unread-dot aria-label="Unread"></span>')+'</button>';
 if(n.kind!=='publication'||!n.author)return '<p role=status>New notification available. Refresh bobblab to view it.</p>';
 return '<button type=button class="publication-notice-row'+(n.read?'':' unread')+'" onclick="openPublicationNotice('+n.id+')"><span class=publication-notice-icon>'+rewardIcon('book')+'</span><span class=publication-notice-copy><strong>'+cwE(n.author)+(n.chapter?' published Chapter '+n.chapter:' published a new work')+'</strong><span>'+cwE(n.title)+(n.chapterTitle?' · '+cwE(n.chapterTitle):'')+'</span><small>'+cwDate(n.created)+'</small></span>'+(n.read?'':'<span class=publication-unread-dot aria-label="Unread"></span>')+'<span aria-hidden=true>›</span></button>';
}
function renderNotifications(asDialog=false){
 const d=followInbox.data,items=d?.items||[],authors=d?.following||[];
 const modes=[['none','In-app only'],['instant','Email when new writing is published'],['digest','Weekly email digest']];
 return '<div id=publication-notifications><div class=publication-notice-head>'+(asDialog?'':'<h1>Notifications</h1>')+'<button type=button onclick="openNotifications('+asDialog+')">Refresh</button></div>'+(followInbox.error?'<p role=alert>'+cwE(followInbox.error)+'</p>':'')+(followInbox.busy&&!d?'<p role=status>Loading notifications…</p>':!d?'<p>No notifications available.</p>':'<section class=publication-notice-panel><div class=publication-notice-head><h2>Updates</h2>'+(d.unread?'<button type=button class=hub-text-button onclick="followInboxAction(\'read-all\')">Mark all as read</button>':'')+'</div>'+(items.length?items.map(renderNoticeRow).join(''):'<p class=publication-empty>'+(authors.length?'No new writing from followed authors yet.':'Follow an author in Discover to be notified when they publish new writing.')+'</p>')+'</section><section class=publication-notice-panel><div class=publication-notice-head><h2>Authors I follow</h2><button type=button class=hub-text-button onclick="openDiscover(null,null,\'following\')">See their writing ›</button></div>'+(authors.length?authors.map(alias=>'<div class=publication-follow-row><span>'+cwE(alias)+'</span><button type=button data-alias="'+cwE(alias)+'" onclick="followInboxAction(\'unfollow\',{alias:this.dataset.alias})">Unfollow</button></div>').join(''):'<p class=publication-empty>You haven’t followed any authors yet.</p>')+'</section><section class=publication-notice-panel><h2>Email alerts</h2><label class=publication-email-label for=publication-email-mode>New publications</label><select id=publication-email-mode onchange="followInboxAction(\'email\',{mode:this.value})">'+modes.map(([key,label])=>'<option value="'+key+'" '+(d.emailMode===key?'selected ':'')+(!d.emailAvailable&&key!=='none'?'disabled':'')+'>'+label+'</option>').join('')+'</select><p class=publication-empty>'+(d.emailAvailable?'Emails go to the registered account address. Ask a parent or carer before enabling email alerts.':'Email alerts are unavailable; in-app notifications still work.')+'</p></section>')+'</div>';
}
function ssSidebarNews(posts=[]){
 return '<section class=ss-news aria-label="Announcements and events">'+[['event','Upcoming events','calendar',hubEventsContent],['announcement','Announcements','megaphone',hubAnnouncementsContent]].map(([kind,label,icon,render])=>'<section class=ss-news-group data-kind="'+kind+'"><h2 class=ss-news-heading>'+ssIcon(icon)+'<span>'+label+'</span></h2><div class=ss-news-items>'+render(posts.filter(p=>p.kind===kind))+'</div></section>').join('')+'</section>';
}
async function ssNavigate(key){
 if(typeof deskEnabled==='function'&&deskEnabled())return deskNavigate(key);
 if(mode==='studio'&&(studioState.acting||studioState.work&&!await studioCanLeave()))return
 if(mode==='challenge'&&key!=='challenge'&&!await cwCanLeave())return
 const destinations={hub:()=>openHub(),studio:()=>openStudio(),challenge:()=>openWeeklyChallenge(),discover:()=>openDiscover(),bookshelf:()=>openBookshelf(),skills:()=>draw(0),paragraphs:()=>draw('paragraphs'),notifications:()=>openNotifications(),achievements:()=>openMyAchievements(),avatar:()=>openAvatar()};
 return destinations[key]?.()
}
function studentShell(v){
 if(v!=='hub')hubStopPromptRotation();
 const side=document.getElementById('student-shell-nav'),enabled=!!live&&!live.admin;
 document.body.classList.toggle('student-shell',enabled);if(!side)return;
 side.hidden=!enabled;if(!enabled)return;
 discoverInstallStyle();
 const key=v==='discover'&&discoverState.scope==='bookshelf'?'bookshelf':['home','play'].includes(v)?'skills':v==='paragraph'?'paragraphs':v;
 const points=stats(allLog())[2]+lifetimeParagraphPoints()+cw.total;
 const unread=(cw.data?.tasks||[]).filter(t=>t.work?.returned?.unread).length;
 const pending=Number((cw.data?.tasks||[]).some(t=>t.current&&!t.work?.submitted));
 const notices=unread+pending;
 const first=String(live.name||'').trim().split(/\s+/)[0]||'Student';
 if((typeof deskEnabled==='function'&&deskEnabled())){
  deskShell(v,points,first,notices);
  if(v==='discover'){m.innerHTML=renderDiscover();discoverSyncShelfControls()}
  if(v==='studio')m.innerHTML=studioView();
  if(v==='notifications')m.innerHTML=renderNotifications();
  return
 }
 document.body.classList.remove('desk-enabled');
 const news=ssSidebarNews(cw.data?.posts||[]),signature=JSON.stringify([key,live.name,live.avatar,points,unread,pending,publicationUnread,news]);
 if(side.dataset.signature!==signature){
  const navScroll=side.querySelector('nav')?.scrollLeft||0;
  side.dataset.signature=signature;
  side.innerHTML='<div class=ss-nav-inner><div class=ss-brand><img class="brand-wordmark" src="/assets/bobblab-brand-v1.png" alt="bobblab — Imaginations running wild." width="768" height="256"></div><nav aria-label="Student menu">'+ssItems.map(([group,items],i)=>'<div class="ss-nav-group'+(i===ssItems.length-1?' ss-nav-account':'')+'"'+(group?' role=group aria-label="'+group+'"':'')+'>'+(group?'<span class=ss-nav-heading aria-hidden=true>'+group+'</span>':'')+'<div class=ss-nav-group-items>'+items.map(([k,label,action])=>'<button type=button class="ss-nav-button'+(k===key?' active':'')+'" '+(k===key?'aria-current="page"':'')+(k==='notifications'?' data-publication-nav aria-description="'+publicationUnread+' unread notifications"':'')+(k==='challenge'&&notices?' aria-description="'+(unread?unread+' unread feedback. ':'')+(pending?'Current challenge available.':'')+'"':'')+' onclick="ssNavigate(\''+k+'\')">'+ssMenuIcon(k)+'<span class=ss-menu-label>'+label+'</span>'+(k==='challenge'&&notices?'<span class=ss-notice-count aria-hidden=true>'+notices+'</span>':'')+(k==='notifications'&&publicationUnread?'<span class=ss-notice-count aria-hidden=true>'+publicationUnread+'</span>':'')+'</button>').join('')+'</div></div>').join('')+'</nav>'+news+'</div>';
  // Keep the selected item in view when the mobile menu scrolls horizontally.
  const nav=side.querySelector('nav'),active=nav.querySelector('[aria-current="page"]');
  nav.scrollLeft=navScroll;
  if(active&&nav.scrollWidth>nav.clientWidth){const n=nav.getBoundingClientRect(),a=active.getBoundingClientRect();if(a.left<n.left)nav.scrollLeft+=a.left-n.left;else if(a.right>n.right)nav.scrollLeft+=a.right-n.right}
 }
 const portrait=live.avatar?avatarCanvas(live.avatar,'',192):cwE(ssInitials(live.name));
 document.querySelector('header').innerHTML='<div class=ss-header-title><span class=ss-mobile-brand><img class="brand-wordmark" src="/assets/bobblab-brand-v1.png" alt="bobblab — Imaginations running wild." width="768" height="256"></span><div class=ss-header-profile><button type=button class=ss-profile-avatar aria-label="Edit my avatar" onclick="ssNavigate(\'avatar\')">'+portrait+'</button><div class=ss-profile-info><strong title="'+cwE(live.name)+'">'+cwE(first)+'</strong><span class=ss-profile-points><span class=ss-points-coin aria-hidden=true>★</span> '+points.toLocaleString('en-AU')+' points</span></div></div></div><div class=ss-user>'+'<span id=save-status class=save-status role=status aria-live=polite></span>'+btn('Try the Imaginarium','deskSetEnabled(true)')+btn('Log out','logout()')+'</div>';
 if(v==='discover'){m.innerHTML=renderDiscover();discoverSyncShelfControls()}
 if(v==='studio')m.innerHTML=studioView();
 if(v==='notifications')m.innerHTML=renderNotifications();
}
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
function hubChallenge(current,show=[]){
 const completed=!!current?.work?.submitted;
 const details=current?.spec?.instructions?.trim().replace(/\s+/g,' ')||'',teaser=details.length>95?details.slice(0,92).replace(/\s+\S*$/,'')+'…':details;
 const featured=show.some(w=>w.showcase)?'<button type=button class="hub-text-button hub-showcase-link" onclick="hubOpenShowcase()">Read featured entries <span aria-hidden=true>→</span></button>':'';
 const image=current?.spec?.imageUrl||current?.spec?.image;
 return '<section class="hub-panel hub-feature-challenge'+(completed?' hub-challenge-completed':'')+'"><div class=hub-card-title>'+(completed?'<span class=hub-icon>'+rewardIcon('check')+'</span>':hubIcon('target'))+'<h3>'+(completed?'Weekly Challenge Completed':'Weekly Challenge')+'</h3></div>'+(current?'<div class=hub-challenge-body>'+(image?'<img src="'+cwE(image)+'" alt="" loading="lazy" decoding="async">':'')+'<div class=hub-challenge-copy><h4>'+cwE(current.title)+'</h4>'+(completed?'<p class=hub-completed-message>Successfully submitted · +200 points earned</p>':(teaser?'<p>'+cwE(teaser)+'</p>':'')+'<small>'+cwE(current.genre)+' · '+current.spec.min+'–'+current.spec.max+' words · Closes '+cwDate(current.close)+'</small>')+'<div class=hub-challenge-actions><button class=blue onclick="'+(completed?'cwOpenReturned('+Number(current.id)+')':'openWeeklyChallenge()')+'">'+(completed?'View submission':current.work?.body?'Continue challenge':'Start challenge')+'</button>'+(completed?'':'<small>+200 points</small>')+'</div></div></div>':'<div class=hub-empty><p>No challenge this week.</p><button class=hub-text-button onclick="draw(0)">Explore skills <span>→</span></button></div>')+featured+'</section>';
}
function hubWriterExcerpt(body){
 const text=String(body||'').trim().replace(/\s+/gu,' ');
 if(text.length<=155)return text;
 const prefix=text.slice(0,155),sentence=prefix.match(/^(.{60,}[.!?])(?:\s|$)/u);
 return sentence?sentence[1]:prefix.replace(/\s+\S*$/u,'')+'…';
}
function hubFeaturedWriter(i){
 const w=(cw.data?.showcased||[]).filter(w=>w.writer)[i];if(!w)return;
 cwModal('Writer of the Week — '+w.first,'<div class=hub-featured-reading><h3>'+cwE(w.title)+'</h3><div class=cw-paper>'+cwMarked(w.body,w.marks,w.skills,w.reactions||[])+'</div>'+(w.note?'<div class=hub-featured-feedback><b>Teacher feedback</b><p class=cw-pre>'+cwE(w.note)+'</p></div>':'')+'</div>');
}
function hubRecognition(writers){
 const w=writers[0];
 return '<section class="hub-panel hub-writer">'+(w?'<h3>Writer of the Week</h3><article class=hub-spotlight><div class=hub-spotlight-author><span class=hub-featured-portrait aria-hidden=true>'+((w.avatar&&typeof avatarCanvas==='function'?avatarCanvas(w.avatar,'hub-winner-avatar',192):'')||cwE(ssInitials(w.first)))+'</span><div><b>'+cwE(w.first)+'</b><small>'+cwE(w.title)+'</small></div></div><blockquote class=hub-spotlight-excerpt><span class=hub-spotlight-quote>'+cwE(hubWriterExcerpt(w.body))+'</span></blockquote><button type=button class=hub-spotlight-read onclick="hubFeaturedWriter(0)">Read featured writing <span aria-hidden=true>›</span></button></article>'+(writers.length>1?'<details class=hub-previous-writers><summary>Previous featured writers</summary>'+writers.slice(1).map((x,i)=>'<button type=button onclick="hubFeaturedWriter('+(i+1)+')">'+cwE(x.first)+' · '+cwE(x.title)+' <span aria-hidden=true>›</span></button>').join('')+'</details>':''):'<div class=hub-writer-placeholder><span class=hub-writer-medallion aria-hidden=true></span><div><h3>Writer of the Week</h3><p>Our next featured writer</p><strong>Could it be you?</strong></div></div>')+'</section>';
}
function hubEventWhen(e){return cwE(new Date(e.date+'T00:00:00Z').toLocaleString('en-AU',{day:'numeric',month:'short',timeZone:'UTC'})+(e.time?' · '+e.time:''))}
function hubEventBooking(e){return e.link?'<a class=hub-ticket href="'+cwE(e.link)+'" target="_blank" rel="noopener noreferrer">Book tickets ↗</a>':''}
function hubEventsContent(events){
 return events.length?events.map(e=>'<article class=hub-event><h4><button type=button class=hub-event-title onclick="hubOpenEvent('+Number(e.id)+')">'+cwE(e.title)+'</button></h4><div class=hub-event-meta>'+hubEventWhen(e)+'</div>'+hubEventBooking(e)+'</article>').join(''):'<div class=hub-empty><p>No upcoming events.</p></div>';
}
async function hubOpenEvent(id){
 const e=cw.data?.posts?.find(p=>p.kind==='event'&&p.id===id);if(!e)return
 const d=cwModal(e.title,'<div class=hub-event-flyer><div class=hub-event-flyer-when>'+hubEventWhen(e)+'</div>'+(e.hasFlyer?'<div class=hub-event-flyer-image role=status>Loading flyer…</div>':'')+(e.body?'<p class=cw-pre>'+cwE(e.body)+'</p>':'')+hubEventBooking(e)+'</div>'),image=d.querySelector('.hub-event-flyer-image')
 if(!image)return
 try{
  const result=await cwApi('event-flyer',{id})
  if(!d.open||!image.isConnected)return
  image.innerHTML=result.image&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(result.image)?'<img src="'+cwE(result.image)+'" alt="'+cwE(e.title)+' event flyer">':'<p>Flyer unavailable.</p>'
 }catch(e){if(d.open&&image.isConnected)image.textContent='Flyer unavailable. Event details are below.'}
}
function hubEvents(events){return '<section class="hub-panel hub-notice"><div class=hub-card-title>'+hubIcon('calendar')+'<h3>Upcoming Events</h3></div>'+hubEventsContent(events)+'</section>'}
function hubAnnouncementsContent(ann){
 return ann.length?ann.map(a=>'<article class=hub-announcement>'+(a.pinned?'<small>PINNED</small>':'')+'<h4>'+cwE(a.title)+'</h4><p class=cw-pre>'+cwE(a.body)+'</p></article>').join(''):'<div class=hub-empty><p>You’re all caught up.</p></div>';
}
function hubAnnouncements(ann){return '<section class="hub-panel hub-notice"><div class=hub-card-title>'+hubIcon('megaphone')+'<h3>Announcements</h3></div>'+hubAnnouncementsContent(ann)+'</section>'}
function hubShowcase(show){
 return '<section class="hub-showcase hub-showcase-dialog">'+(show.length?show.map(w=>'<article class=hub-show-piece><div class=hub-show-main><div class=hub-show-author><span class=hub-author-avatar aria-hidden=true>'+(w.avatar&&typeof avatarCanvas==='function'?avatarCanvas(w.avatar):cwE(ssInitials(w.first)))+'</span><h3>'+cwE(w.first)+'</h3><span class=hub-show-tag>'+cwE(w.title)+'</span></div><div class=hub-show-writing>'+cwMarked(w.body,w.marks,w.skills,w.reactions||[])+'</div><div class=hub-show-skills><h4>Writing skills used</h4>'+cwLegend(w.skills)+'</div></div>'+(w.note?'<div class=hub-feedback>'+ssIcon('chat')+'<b>Feedback:</b><span class=cw-pre>'+cwE(w.note)+'</span></div>':'')+'</article>').join(''):'<div class=hub-show-empty>'+ssIcon('book')+'<div><h3>No featured writing yet.</h3></div></div>')+'</section>';
}
function hubOpenShowcase(){
 const show=(cw.data?.showcased||[]).filter(w=>w.showcase);
 if(!show.length)return;
 const dialog=cwModal('Weekly Challenge Showcase',hubShowcase(show));
 if(dialog&&typeof avatarPaintAll==='function')avatarPaintAll(dialog);
}
function cwHub(){
 const data=cw.data,p=data?.progress,current=data?.tasks.find(t=>t.current),posts=data?.posts||[],show=data?.showcased||[],ann=posts.filter(x=>x.kind==='announcement'),events=posts.filter(x=>x.kind==='event'),writers=show.filter(x=>x.writer);
 return '<div class=hub-layout>'+cwStatus()+(data?.tasks.filter(t=>t.work?.returned?.unread).map(t=>'<section class=cw-return-notice><div><b>Your writing has been marked!</b><small>'+cwE(t.title)+'</small></div>'+btn('View feedback','cwOpenReturned('+t.id+')','blue')+'</section>').join('')||'')+hubHero()+hubPublications()+'<div class=hub-feature-grid>'+hubRecognition(writers)+hubChallenge(current,show)+'</div><div class=hub-section-head><h2>My achievements</h2><button type=button class=hub-text-button onclick="openMyAchievements()">My badge collection <span aria-hidden=true>›</span></button></div><div class=hub-stat-grid>'+cwTrifecta(p)+hubStreak(p)+'</div><div class="hub-community-grid hub-news-home">'+hubEvents(events)+hubAnnouncements(ann)+'</div></div>';
}
