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
