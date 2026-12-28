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
