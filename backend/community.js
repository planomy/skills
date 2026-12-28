// Hub, Weekly Challenge and teacher planner. Private writing is separate from practice logs.
const cw={data:null,error:'',loading:false,seq:0,selected:null,drafts:new Map(),total:0,admin:null,term:null,review:null,drag:null,adminBusy:false,original:null}
const cwE=v=>escapeStop(v??'')
const cwDate=t=>new Date(t).toLocaleString('en-AU',{timeZone:'Australia/Brisbane',weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
const cwDay=t=>new Date(t+36000000).toISOString().slice(0,10)
const cwWords=s=>(s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length
const cwColours=['#dceaff','#ddf5e7','#fff0c6','#fbe0ed','#ebe3ff','#ffe5ce','#d9f3f7','#e2ebf1','#e7efca','#f6ddec','#d9e4fe','#f8e3b9']
const cwSkill=k=>bank[k]?.name||'Skill'
const cwApi=(action,b={})=>request('community',{action,...b})
function cwMarked(body,marks,skills,reactions=[]){
 const valid=marks.filter(x=>x.start>=0&&x.end<=body.length&&x.end>x.start&&skills.includes(x.skill))
 const safe=reactions.filter(x=>Number.isInteger(x.at)&&x.at>=0&&x.at<=body.length&&cwReviewEmojis.includes(x.emoji))
 const at=pos=>{
  const items=safe.filter(x=>x.at===pos).map(x=>'<span class=cw-public-reaction>'+cwE(x.emoji)+'</span>')
  return items.length?(pos>0&&!/\s/u.test(body[pos-1])?' ':'')+items.join(' ')+(pos<body.length&&!/[\s\p{P}]/u.test(body[pos])?' ':''):''
 }
 const bounds=[...new Set([0,body.length,...valid.flatMap(x=>[x.start,x.end]),...safe.map(x=>x.at)])].sort((a,b)=>a-b)
 let html=''
 for(let i=0;i<bounds.length-1;i++){
  const a=bounds[i],b=bounds[i+1],part=cwE(body.slice(a,b)),cover=valid.filter(x=>x.start<=a&&x.end>=b),starts=valid.filter(x=>x.start===a)
  const labels=[...new Set(cover.map(x=>skills.indexOf(x.skill)+1))]
  const marker=[...new Set(starts.map(x=>skills.indexOf(x.skill)+1))].map(n=>'<sup class=cw-mark-number style="background:'+cwColours[n-1]+'">'+n+'</sup>').join('')
  html+=at(a)
  html+=cover.length?'<span class=cw-highlight style="background:'+cwColours[labels[0]-1]+';'+(labels.length>1?'border-bottom:2px solid #4f46a5;':'')+'" title="'+cwE(labels.map(n=>n+' '+cwSkill(skills[n-1])).join(', '))+'">'+marker+part+'</span>':part
 }
 return html+at(body.length)||'<span class=cw-muted>Your annotated paragraph will appear here.</span>'
}
// A native textarea supplies reliable editing, selection, keyboard and mobile behaviour.
// Its aligned, non-interactive text layer paints the annotations in the same visible editor.
function cwVisual(body,marks,skills,bold=[],comments=[],editor=false){
 const valid=x=>x.start>=0&&x.end<=body.length&&x.end>x.start
 const m=marks.filter(x=>valid(x)&&skills.includes(x.skill)),b=bold.filter(valid),n=comments.filter(valid)
 const bounds=[...new Set([0,body.length,...[...m,...b,...n].flatMap(x=>[x.start,x.end])])].sort((a,b)=>a-b)
 let out=''
 for(let i=0;i<bounds.length-1;i++){
  const start=bounds[i],end=bounds[i+1],part=cwE(body.slice(start,end))
  const labels=[...new Set(m.filter(x=>x.start<=start&&x.end>=end).map(x=>skills.indexOf(x.skill)+1))]
  const isBold=b.some(x=>x.start<=start&&x.end>=end),noted=n.some(x=>x.start<=start&&x.end>=end)
  const nums=[...new Set(m.filter(x=>x.start===start).map(x=>skills.indexOf(x.skill)+1))]
  const cls=[labels.length?'cw-highlight':'',isBold?(editor?'cw-editor-bold':'cw-review-bold'):'',noted?'cw-note-anchor':''].filter(Boolean).join(' ')
  const style=labels.length?'background:'+cwColours[labels[0]-1]+';'+(labels.length>1?'box-shadow:inset 0 -2px #4f46a5;':''):''
  const markers=editor?'':nums.map(k=>'<sup class=cw-mark-number style="background:'+cwColours[k-1]+'">'+k+'</sup>').join('')
  out+=cls?'<span class="'+cls+'" style="'+style+'">'+markers+part+'</span>':part
 }
 return out+(editor?'&#8203;':'')
}
function cwEditor(id,body,marks,skills,bold=[],comments=[],attrs='',max=15000,placeholder='Write your paragraph here…'){
 return '<div class=cw-editor><div class=cw-editor-mirror aria-hidden=true id="'+id+'-mirror">'+cwVisual(body,marks,skills,bold,comments,true)+'</div><textarea id="'+id+'" wrap=soft rows=8 maxlength="'+max+'" aria-label="'+cwE(placeholder)+'" placeholder="'+cwE(placeholder)+'" '+attrs+'>\n'+cwE(body)+'</textarea></div>'
}
function cwEditorRefresh(id,body,marks,skills,bold=[],comments=[]){
 const mirror=document.getElementById(id+'-mirror');if(mirror)mirror.innerHTML=cwVisual(body,marks,skills,bold,comments,true)
}
function cwNotes(body,comments,student=null){
 return comments.length?'<div class=cw-review-notes>'+comments.map((m,i)=>'<div class=cw-review-note><b>'+cwE(body.slice(m.start,m.end))+'</b><span>'+cwE(m.text)+'</span>'+(student===null?'':'<button type=button aria-label="Remove comment" onclick="cwRemoveReviewComment('+student+','+i+')">×</button>')+'</div>').join('')+'</div>':''
}
function cwShiftRanges(ranges,old,next,preserve=false){
 let prefix=0,suffix=0
 while(prefix<old.length&&prefix<next.length&&old[prefix]===next[prefix])prefix++
 while(suffix<old.length-prefix&&suffix<next.length-prefix&&old[old.length-1-suffix]===next[next.length-1-suffix])suffix++
 const oldEnd=old.length-suffix,delta=next.length-old.length,newEnd=oldEnd+delta
 return ranges.flatMap(x=>{
  if(x.end<=prefix)return [x]
  if(x.start>=oldEnd)return [{...x,start:x.start+delta,end:x.end+delta}]
  if(!preserve)return []
  // Keep the surviving portion of a teacher's annotation when the copy is edited.
  if(x.start>=prefix&&x.end<=oldEnd)return []
  const start=x.start<prefix?x.start:newEnd,end=x.end>oldEnd?x.end+delta:prefix
  return end>start&&next.slice(start,end).trim()?[{...x,start,end}]:[]
 })
}
function cwLegend(skills){return '<div class=cw-legend>'+skills.map((k,i)=>'<span><i style="background:'+cwColours[i]+'">'+(i+1)+'</i>'+cwE(cwSkill(k))+'</span>').join('')+'</div>'}
const cwChallengeActive=()=>mode==='challenge'||(typeof deskChallengeIsOpen==='function'&&deskChallengeIsOpen());
function cwDrawChallenge(){if(typeof deskChallengeIsOpen==='function'&&deskChallengeIsOpen())deskRenderChallenge();else if(mode==='challenge')draw('challenge')}
async function cwLoad(view){
 const overlay=arguments[1]?.overlay===true;
 if(!live||live.admin)return
 const seq=++cw.seq;cw.loading=true;cw.error='';if(overlay)deskRenderChallenge();else draw(view)
 try{
  // A completed check can be queued behind the save for the final gap.
  // Wait for the entire queue, not just the first in-flight request.
  let data,rev;
  do{
   while(saving){await saving;if(seq!==cw.seq)return}
   rev=live.rev;data=await cwApi('view',{imageLinks:true});if(seq!==cw.seq)return
  }while(saving||live.rev!==rev)
  cw.data=data;cw.total=data.progress.total||0;if(typeof deskUpdateNewsCount==='function')deskUpdateNewsCount();for(const t of data.tasks){const d=cw.drafts.get(t.id);if(t.work?.submitted||d&&!d.dirty&&!d.busy&&t.work?.revision!==d.revision)cw.drafts.delete(t.id)}if(!data.tasks.some(t=>t.id===cw.selected))cw.selected=(data.tasks.find(t=>t.current)||data.tasks.at(-1))?.id??null}
 catch(e){if(seq===cw.seq)cw.error=e.message}
 finally{if(seq===cw.seq){cw.loading=false;if(overlay){if(deskChallengeIsOpen())deskRenderChallenge()}else if(mode===view)draw(view)}}
}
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
const followInbox={data:null,busy:false,error:'',seq:0};
const followApi=(action,extra={})=>request('following',{action,...extra,schema:2});
function applyPublicationUnread(n){
 if(!Number.isSafeInteger(n)||n<0)return;
 publicationUnread=n;
 const b=document.querySelector('[data-publication-nav]');if(!b)return;
 b.setAttribute('aria-description',n+' unread notifications');
 let count=b.querySelector('.ss-notice-count');
 if(n&&!count){count=document.createElement('span');count.className='ss-notice-count';count.setAttribute('aria-hidden','true');b.append(count)}
 if(n)count.textContent=n;else count?.remove();
}
function followApply(data){followInbox.data=data;applyPublicationUnread(data.unread)}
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
function cwKey(id){return 'skillsChallenge:'+live.uid+':'+id}
function cwPersist(draft){
 try{
  const saved=JSON.stringify({revision:draft.revision,body:draft.body,marks:draft.marks}),key=cwKey(draft.id)
  localStorage.setItem(key,saved);draft.localSaved=localStorage.getItem(key)===saved
 }catch{draft.localSaved=false}
 return draft.localSaved
}
function cwRecoveryStatus(draft){return cwPersist(draft)?'Local copy retained':'NOT SAVED — keep this page open and download a copy of your writing.'}
function cwDownloadDraft(){
 const d=cwCurrentDraft();if(!d)return
 const url=URL.createObjectURL(new Blob([d.body],{type:'text/plain;charset=utf-8'})),a=document.createElement('a')
 a.href=url;a.download='bobblab-challenge-draft.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
async function cwCanLeave(){
 for(const d of cw.drafts.values()){
  if(d.submitting){alert('Please wait for your submission to finish.');return false}
  if(d.dirty&&!(await cwSave(d))){
   if(!confirm(d.localSaved?'Your draft has not reached the server. Leave this screen with a local copy saved on this device?':'Your draft is NOT saved. Stay here to download a copy or retry saving. Leave anyway?'))return false
  }
 }
 return true
}
function cwForget(draft){try{localStorage.removeItem(cwKey(draft.id))}catch{}}
function cwGetDraft(task){
 if(cw.drafts.has(task.id))return cw.drafts.get(task.id)
 const w=task.work||{revision:0,body:'',marks:[]},draft={id:task.id,revision:w.revision,body:w.body,marks:w.marks,dirty:false,busy:null,timer:null,status:'Saved',selection:[0,0],submitted:w.submitted}
 if(!w.submitted){try{const backup=JSON.parse(localStorage.getItem(cwKey(task.id))||'null');if(backup&&typeof backup.body==='string'&&Array.isArray(backup.marks)){if(backup.revision===draft.revision){draft.body=backup.body;draft.marks=backup.marks;draft.dirty=true;draft.localSaved=true;draft.status='Local draft recovered';}else{draft.recovery=backup;draft.status='Another device saved a newer version. Local copy retained.'}}}catch{}}
 cw.drafts.set(task.id,draft);if(draft.dirty&&task.current)cwSchedule(draft)
 return draft
}
function cwTask(){return cw.data?.tasks.find(t=>t.id===cw.selected)}
function cwCurrentDraft(){const t=cwTask();return t?cwGetDraft(t):null}
async function cwChooseTask(id){if(!await cwCanLeave()){const select=document.querySelector('.cw-challenge-head select');if(select)select.value=String(cw.selected);return}cw.selected=Number(id);cw.original=null;cwDrawChallenge();cwAcknowledgeFeedback()}
function cwSelect(){const el=document.getElementById('cw-writing'),d=cwCurrentDraft();if(el&&d)d.selection=[el.selectionStart,el.selectionEnd]}
function cwWordMeter(body,spec){
 const count=cwWords(body),below=count<spec.min,over=count>spec.max
 return {count,tone:below||over?'red':'green',label:below?(spec.min-count)+' '+(spec.min-count===1?'word':'words')+' to go':over?(count-spec.max)+' '+(count-spec.max===1?'word':'words')+' over maximum':count===spec.max?'Maximum reached ✓':'Minimum reached ✓',detail:count+' / '+spec.max+' words'}
}
function cwWordMeterHTML(body,spec){
 const m=cwWordMeter(body,spec)
 return '<div class=cw-word-meter><strong id=cw-word-go class="cw-word-go '+m.tone+'" role=status aria-live=polite>'+m.label+'</strong><span id=cw-word-total>'+m.detail+'</span></div>'
}
function cwWordMeterRefresh(body,spec){
 const m=cwWordMeter(body,spec),go=document.getElementById('cw-word-go'),total=document.getElementById('cw-word-total')
 if(go){go.className='cw-word-go '+m.tone;if(go.textContent!==m.label)go.textContent=m.label}
 if(total&&total.textContent!==m.detail)total.textContent=m.detail
}
function cwInput(el,event){
 const d=cwCurrentDraft(),t=cwTask();if(!d||!t||d.submitted||d.submitting||!t.current)return
 const old=d.body,next=el.value
 // Do not accept incomplete IME composition as a saved editing operation.
 if(event?.isComposing){cwEditorRefresh('cw-writing',next,cwShiftRanges(d.marks,old,next),t.spec.skills);return}
 const count=cwWords(next),previous=cwWords(old)
 if(count>t.spec.max&&count>previous){
  // Reject the attempted insertion/paste without losing the existing text or marks.
  let start=0,end=0
  while(start<old.length&&start<next.length&&old[start]===next[start])start++
  while(end<old.length-start&&end<next.length-start&&old[old.length-1-end]===next[next.length-1-end])end++
  el.value=old;el.setSelectionRange(start,old.length-end);cwSelect()
  d.limitMessage='Maximum '+t.spec.max+' words — extra words were not added.'
  cwRefreshEditor();return
 }
 d.limitMessage=''
 if(next===old){cwSelect();cwRefreshEditor();return}
 d.marks=cwShiftRanges(d.marks,old,next)
 d.body=next;cwSelect();cwSchedule(d);cwRefreshEditor()
}
function cwAnnotate(k){
 const d=cwCurrentDraft(),t=cwTask();if(!d||!t||d.submitted)return
 cwSelect();const [start,end]=d.selection
 if(end<=start||!d.body.slice(start,end).trim()){d.status='Highlight some writing first, then choose a skill number.';cwRefreshEditor();return}
 if(!d.marks.some(m=>m.skill===k&&m.start===start&&m.end===end)){if(d.marks.length>=100){d.status='Up to 100 annotations allowed.';cwRefreshEditor();return}d.marks.push({skill:k,start,end})}
 cwSchedule(d);cwRefreshEditor()
}
function cwRemoveMark(i){const d=cwCurrentDraft();if(!d||d.submitted)return;d.marks.splice(i,1);cwSchedule(d);cwRefreshEditor()}
function cwRefreshEditor(){
 const t=cwTask(),d=cwCurrentDraft();if(!t||!d||!cwChallengeActive())return
 const set=(id,html)=>{const el=document.getElementById(id);if(el)el.innerHTML=html}
 cwEditorRefresh('cw-writing',d.body,d.marks,t.spec.skills)
 cwWordMeterRefresh(d.body,t.spec)
 set('cw-count',cwWords(d.body)+' words · target '+t.spec.min+'–'+t.spec.max)
 set('cw-status',cwE(d.limitMessage||d.status))
 set('cw-skill-list',cwSkills(t,d))
 set('cw-mark-list',cwMarkList(t,d))
 const submit=document.getElementById('cw-submit');if(submit)submit.disabled=d.submitting||!t.current||!t.spec.skills.every(k=>d.marks.some(m=>m.skill===k))||cwWords(d.body)<t.spec.min||cwWords(d.body)>t.spec.max
}
function cwSchedule(d){d.dirty=true;d.status=cwPersist(d)?'Saving draft…':'Saving draft… (no device backup)';clearTimeout(d.timer);d.timer=setTimeout(()=>cwSave(d),700)}
async function cwSave(d){
 clearTimeout(d.timer)
 if(d.busy){await d.busy;if(d.dirty&&!d.conflict)return cwSave(d);return !d.dirty}
 if(!d.dirty||d.submitted)return true
 if(d.conflict)return false
 const body=d.body,marks=JSON.parse(JSON.stringify(d.marks)),revision=d.revision
 d.busy=(async()=>{try{const out=await cwApi('draft',{id:d.id,revision,body,marks});d.revision=out.work.revision;d.dirty=d.body!==body||JSON.stringify(d.marks)!==JSON.stringify(marks);d.status=d.dirty?'Saving draft…':'Draft saved';if(d.dirty)cwPersist(d);else{cwForget(d);d.localSaved=false}}catch(e){d.status=e.message+' · '+cwRecoveryStatus(d);d.conflict=e.status===409}})()
 await d.busy;d.busy=null;if(d.dirty&&!d.conflict&&d.status==='Saving draft…')return cwSave(d)
 if(cw.selected===d.id)cwRefreshEditor()
 return !d.dirty
}
async function cwSaveNow(){const d=cwCurrentDraft();if(d)await cwSave(d)}
async function cwSubmit(){
 const d=cwCurrentDraft(),t=cwTask();if(!d||!t||d.submitting)return
 if(!confirm('Submit this paragraph and its annotations? Confirm that it contains no real names, addresses, school names, contact details or other identifying information. You cannot edit it after submission.'))return
 d.submitting=true;cwRefreshEditor();const el=document.getElementById('cw-writing');if(el)el.readOnly=true
 try{
  if(!(await cwSave(d)))throw Error('Your draft could not be saved. '+cwRecoveryStatus(d))
  const out=await cwApi('submit',{id:t.id,revision:d.revision,body:d.body,marks:d.marks});t.work=out.work;d.submitted=out.work.submitted;d.revision=out.work.revision;cwForget(d);cw.data.progress=out.progress;cw.total=out.progress.total;cwDrawChallenge()
 }catch(e){d.status=e.message+' · '+cwRecoveryStatus(d);if(el)el.readOnly=false}
 finally{d.submitting=false;cwRefreshEditor()}
}
function cwSkills(t,d){return t.spec.skills.map((k,i)=>'<button type=button class=cw-skill onpointerdown="if(event.pointerType===\'mouse\')event.preventDefault()" onclick="cwAnnotate('+k+')" '+(d.submitted||!t.current?'disabled':'')+'><i style="background:'+cwColours[i]+'">'+(i+1)+'</i><span>'+cwE(cwSkill(k))+'</span><span class=cw-tick>'+(d.marks.some(x=>x.skill===k)?'✓':'○')+'</span></button>').join('')}
function cwMarkList(t,d){return d.marks.map((x,i)=>'<span class=cw-chip><i style="background:'+cwColours[t.spec.skills.indexOf(x.skill)]+'">'+(t.spec.skills.indexOf(x.skill)+1)+'</i>'+cwE(d.body.slice(x.start,x.end).slice(0,80))+(d.submitted||!t.current?'':' <button type=button onclick="cwRemoveMark('+i+')" aria-label="Remove annotation">×</button>')+'</span>').join('')}
function cwChallenge(){
 const data=cw.data,t=cwTask(),top=studentTabs('challenge')+'<div class=bar style="justify-content:flex-end">'+btn('Refresh','openWeeklyChallenge()')+'</div>'+cwStatus()
 if(!t)return top+'<section class=cw-card><h3>No challenge available</h3><p>The next challenge will appear when it is ready.</p></section>'
 const d=cwGetDraft(t),w=t.work,locked=!!d.submitted||!!w?.submitted||!t.current,returned=w?.returned,showReturned=!!returned&&cw.original!==t.id
 return top+'<div class=cw-challenge-head><label>Challenge <select onchange="cwChooseTask(this.value)">'+data.tasks.map(x=>'<option value="'+x.id+'" '+(x.id===t.id?'selected':'')+'>'+cwE(x.term+' · Week '+(x.slot+1)+' · '+x.title)+(x.archived?' (archived)':x.work?.returned?' (feedback available)':x.current?' (current)':'')+'</option>').join('')+'</select></label><small>'+(t.archived?'Archived':'Closes '+cwDate(t.close))+'</small></div>'+
 '<section class=cw-card><small>'+cwE(t.genre)+' · '+t.spec.min+'–'+t.spec.max+' words</small><h2>'+cwE(t.title)+'</h2><p class=cw-pre>'+cwE(t.spec.instructions)+'</p>'+((t.spec.imageUrl||t.spec.image)?'<img class=cw-stimulus decoding="async" src="'+cwE(t.spec.imageUrl||t.spec.image)+'" alt="Writing stimulus">':'')+'</section>'+
 '<div class=cw-writing-grid><section class=cw-card><h3>Required skills</h3><p class=cw-muted>Highlight text in your paragraph, then click its numbered skill. A passage can carry more than one skill.</p><div id=cw-skill-list>'+cwSkills(t,d)+'</div></section><section class=cw-card><h3>Your paragraph</h3>'+(d.recovery?'<details><summary>Recover local copy</summary><textarea readonly rows=5>'+cwE(d.recovery.body)+'</textarea><small>Copy any missing text into the current version.</small></details>':'')+
  (locked?'<div class=cw-return-toolbar>'+(returned?'<b>Feedback returned '+cwDate(returned.at)+'</b>'+btn(showReturned?'View original':'View marked work','cw.original='+(showReturned?t.id:'null')+';cwDrawChallenge()'):'')+'</div><div class=cw-paper>'+ (showReturned?cwVisual(returned.body,returned.marks,t.spec.skills,returned.bold,returned.comments):cwMarked(d.body,d.marks,t.spec.skills))+'</div>'+(showReturned?cwNotes(returned.body,returned.comments):''):cwWordMeterHTML(d.body,t.spec)+cwEditor('cw-writing',d.body,d.marks,t.spec.skills,[],[],'oninput="cwInput(this,event)" oncompositionend="cwInput(this)" onselect="cwSelect()" onkeyup="cwSelect()" onclick="cwSelect()"'))+'<div class=cw-writing-meta>'+(locked?'<small id=cw-count>'+cwWords(d.body)+' words · target '+t.spec.min+'–'+t.spec.max+'</small>':'<small id=cw-status role=status>'+cwE(d.limitMessage||d.status)+'</small>')+'</div>'+
 (locked?'':'<div class=cw-mobile-skills><small>Highlight text, then select a skill number:</small><div>'+t.spec.skills.map((k,i)=>'<button type=button onpointerdown="if(event.pointerType===\'mouse\')event.preventDefault()" onclick="cwAnnotate('+k+')" title="'+cwE(cwSkill(k))+'" '+(locked?'disabled':'')+' style="background:'+cwColours[i]+'">'+(i+1)+'</button>').join('')+'</div></div>')+(locked?cwLegend(t.spec.skills):'<div id=cw-mark-list class=cw-mark-list>'+cwMarkList(t,d)+'</div>')+
 (locked?'<div class=cw-submitted>'+(d.submitted?(returned?'✓ Feedback available · 200 points':'✓ Submitted · 200 points')+(w?.approved?' · 100 approval bonus':''):'Challenge closed')+'</div>'+(w?.feedback?'<p class=cw-pre><b>Feedback:</b> '+cwE(w.feedback)+'</p>':''):'<div class=cw-actions>'+btn('Save draft','cwSaveNow()')+btn('Download draft','cwDownloadDraft()')+'<button id=cw-submit class=blue onclick="cwSubmit()" '+(!t.spec.skills.every(k=>d.marks.some(m=>m.skill===k))||cwWords(d.body)<t.spec.min||cwWords(d.body)>t.spec.max?'disabled':'')+'>Submit writing · +200 points</button></div>')+'</section></div>'
}
// Admin Hub and planner.
async function cwAdminLoad(){if(!live?.admin)return;cw.adminBusy=true;try{cw.admin=await cwApi('admin');if(!cw.admin.terms.some(t=>t.id===cw.term))cw.term=cw.admin.terms[0]?.id??null}catch(e){cw.error=e.message}finally{cw.adminBusy=false;if(page===7)teacherView()}}
async function cwAdminAction(action,b={}){try{cw.adminBusy=true;const data=await cwApi(action,b);if(data.terms){cw.admin=data;if(!cw.admin.terms.some(t=>t.id===cw.term))cw.term=data.terms[0]?.id??null}if(page===7)teacherView();return data}catch(e){alert(e.message);return null}finally{cw.adminBusy=false}}
function cwModal(title,html,modal=true){const d=document.querySelector('dialog');if(d.open&&d.matches(':modal')!==modal)d.close();d.classList.remove('cw-task-dialog');d.innerHTML='<form method=dialog class=cw-close><button type=submit>Close</button></form><h2>'+cwE(title)+'</h2>'+html;if(!d.open){if(modal)d.showModal();else d.show()}return d}
function cwField(label,name,value='',type='text',required=false){return '<label>'+cwE(label)+'<input type="'+type+'" name="'+name+'" value="'+cwE(value)+'" '+(required?'required':'')+'></label>'}
function cwArea(label,name,value='',rows=4){return '<label>'+cwE(label)+'<textarea name="'+name+'" rows="'+rows+'">'+cwE(value)+'</textarea></label>'}
function cwHubReviewTarget(data){
 const released=(data?.tasks||[]).filter(t=>t.data.published&&t.release<=data.at).sort((a,b)=>b.release-a.release)
 return released.find(t=>data.at<t.close)||released.find(t=>t.submissions>0)||released[0]||null
}
function cwSubmissionTasks(data){
 return [...(data?.tasks||[]),...(cw.includeArchived?(data?.archivedTasks||[]):[])].filter(t=>t.submissions>0||(t.data.published&&t.release<=data.at)).sort((a,b)=>b.release-a.release||a.id-b.id)
}
async function cwLoadSubmissions(id=null,includeArchived=cw.includeArchived){
 if(!cwReviewCanLeave()){teacherView();return}
 cw.includeArchived=!!includeArchived
 const seq=cw.submissionSeq=(cw.submissionSeq||0)+1
 cw.submissionLoading=true;cw.submissionError='';teacherView()
 const active=()=>page===8&&seq===cw.submissionSeq
 try{
  const data=await cwApi('admin');if(!active())return
  cw.admin=data
  const choices=cwSubmissionTasks(data),target=choices.find(t=>t.id===id)||cwHubReviewTarget(data)||choices[0]
  if(!target){cw.review=null;return}
  const review=await cwApi('submissions',{id:target.id});if(!active())return
  if(review.groups&&typeof live!=='undefined')live.groups=review.groups
  cwPrepareReview(review,cw.review?.challenge.id===target.id)
 }catch(e){if(active())cw.submissionError=e.message}
 finally{if(active()){cw.submissionLoading=false;teacherView()}}
}
function cwArchivedFilter(){
 return cw.admin?.archivedTasks?.length?'<label class=cw-inline><input type=checkbox onchange="cwLoadSubmissions(null,this.checked)" '+(cw.includeArchived?'checked':'')+'> Include archived challenges</label>':''
}
function cwSubmissionsView(){
 const publications=studioReviewEntry()
 if(cw.submissionLoading)return publications+'<section class=cw-card><p role=status>Loading submissions…</p></section>'
 if(cw.submissionError)return publications+'<section class=cw-card><p role=alert>'+cwE(cw.submissionError)+'</p>'+btn('Retry','cwLoadSubmissions()')+'</section>'
 if(cw.review)return publications+cwReviewView()
 return publications+'<div class=cw-actions>'+btn('Refresh','cwLoadSubmissions()')+cwArchivedFilter()+'</div><section class=cw-card><h3>No weekly challenge submissions yet</h3></section>'
}
function cwAdminHub(){
 const posts=cw.admin?.posts||[]
 return '<div class=cw-actions>'+btn('Add announcement',"cwPostEdit('announcement')",'blue')+btn('Add event',"cwPostEdit('event')",'blue')+btn('Refresh','cwAdminLoad()')+'</div>'+(cw.adminBusy&&!cw.admin?'<p>Loading…</p>':'')+'<div class="cw-grid cw-admin-hub-grid">'+['announcement','event'].map(kind=>'<section class=cw-card><h3>'+(kind==='event'?'Upcoming events':'Announcements')+'</h3>'+posts.filter(p=>p.kind===kind).map(p=>'<article class=cw-admin-post><h4>'+cwE(p.title)+(p.pinned?' · Pinned':'')+'</h4>'+(p.date?'<small>'+cwE(p.date+' · '+p.time)+'</small>':'')+'<p class=cw-pre>'+cwE(p.body)+'</p>'+(p.link?'<small>'+cwE(p.link)+'</small>':'')+'<div class=cw-actions>'+btn('Edit',"cwPostEdit('"+kind+"',"+p.id+")")+btn('Delete','cwDeletePost('+p.id+')')+'</div></article>').join('')+(!posts.some(p=>p.kind===kind)?'<p class=cw-muted>No posts yet.</p>':'')+'</section>').join('')+'</div><section class=cw-hub-planner aria-label="Weekly Challenges"><h2>Weekly Challenges</h2>'+cwAdminChallenge()+cwArchivedChallenges()+'</section>'
}
function cwPostEdit(kind,id=null){
 const p=cw.admin?.posts.find(x=>x.id===id)||{}
 cwModal(kind==='event'?'Upcoming event':'Announcement','<form class=cw-form onsubmit="cwSavePost(event,\''+kind+'\','+(id||'null')+')">'+cwField('Title','title',p.title,'text',true)+cwArea('Description','body',p.body)+(kind==='event'?cwField('Date','date',p.date,'date',true)+cwField('Time','time',p.time)+cwField('Ticket Tailor / booking link (optional)','link',p.link,'url')+'<label>Flyer (optional)<input type=file name=flyerFile accept="image/png,image/jpeg,image/webp"></label><small>PNG, JPG or WebP. Larger images are compressed to 350 KB or less.</small>'+(p.hasFlyer?'<label class=cw-inline><input type=checkbox name=removeFlyer> Remove existing flyer</label><small>A flyer is currently attached. Choose a new image to replace it.</small>':''):'')+'<label class=cw-inline><input type=checkbox name=pinned '+(p.pinned?'checked':'')+'> Pin to top</label><button class=blue>Save</button><small role=status class=cw-post-status></small></form>')
}
async function cwSavePost(event,kind,id){
 event.preventDefault();const f=event.currentTarget,fd=new FormData(f),data=Object.fromEntries(fd),save=f.querySelector('button[type=submit],button.blue'),status=f.querySelector('.cw-post-status')
 if(save.disabled)return
 save.disabled=true;data.pinned=fd.has('pinned');delete data.flyerFile;delete data.removeFlyer
 try{
  const file=fd.get('flyerFile')
  if(kind==='event'&&file?.size){status.textContent='Preparing flyer…';data.flyer=(await cwImagePrepare(file)).data}
  else if(kind==='event'&&fd.has('removeFlyer'))data.flyer=null
  if(!f.isConnected||!f.closest('dialog')?.open)return
  status.textContent='Saving…';const r=await cwAdminAction('post',{kind,id,data})
  if(r&&f.isConnected)f.closest('dialog').close()
 }catch(e){status.textContent=e.message}
 finally{save.disabled=false;if(status.textContent==='Saving…')status.textContent=''}
}
async function cwDeletePost(id){if(confirm('Remove this post from Home?'))await cwAdminAction('delete-post',{id})}
function cwTermNew(){cwModal('New term planner','<form class=cw-form onsubmit="cwCreateTerm(event)">'+cwField('Term name','label','Term 1 · '+new Date().getFullYear(),'text',true)+cwField('First release date (Sunday)','start','','date',true)+'<small>Ten weekly slots, released Sunday 5 pm Brisbane time. Leave a slot unpublished for a break.</small><button class=blue>Create term</button></form>')}
async function cwCreateTerm(event){event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));const r=await cwAdminAction('term',data);if(r){cw.term=r.terms.find(t=>t.label===data.label&&cwDay(t.start)===data.start)?.id??r.terms[0].id;document.querySelector('dialog').close();teacherView()}}
function cwAddChallenge(){
 const data=cw.admin,term=data?.terms.find(t=>t.id===cw.term)
 if(!data)return
 const slots=term?Array.from({length:term.weeks},(_,i)=>i).filter(i=>!data.tasks.some(t=>t.term===term.id&&t.slot===i)&&term.start+i*604800000>data.at):[]
 cwModal('Add challenge','<form class=cw-form onsubmit="cwAddChoice(event)"><label>Release week <select name=slot><option value=current>Current week — publish now</option>'+slots.map(i=>'<option value="'+i+'">Week '+(i+1)+' · '+cwDay(term.start+i*604800000)+'</option>').join('')+'</select></label><small>Challenges close at 5 pm Brisbane time on Sunday.</small><button class=blue>Continue</button></form>')
}
async function cwAddChoice(event){
 event.preventDefault()
 const slot=new FormData(event.currentTarget).get('slot')
 if(slot!=='current'){cwTaskEdit(Number(slot));return}
 const r=await cwAdminAction('current-term')
 if(!r)return
 cw.term=r.currentTerm
 const term=r.terms.find(t=>t.id===cw.term),i=Math.floor((r.at-term.start)/604800000)
 const task=r.tasks.find(t=>t.term===term.id&&t.slot===i)
 teacherView()
 if(task?.locked){document.querySelector('dialog').close();alert('This week already has a challenge with student work or rewards.');return}
 cwTaskEdit(i)
}
function cwSelectedTasks(){return [...document.querySelectorAll('.cw-task-select:checked')].map(el=>Number(el.value))}
function cwUpdateSelection(){
 const boxes=[...document.querySelectorAll('.cw-task-select:not(:disabled)')],n=cwSelectedTasks().length,all=document.querySelector('#cw-select-all'),del=document.querySelector('#cw-delete-selected')
 if(all){all.checked=boxes.length>0&&n===boxes.length;all.indeterminate=n>0&&n<boxes.length}
 if(del){del.disabled=n===0;del.textContent='Delete selected ('+n+')'}
}
function cwSelectAll(el){document.querySelectorAll('.cw-task-select:not(:disabled)').forEach(box=>box.checked=el.checked);cwUpdateSelection()}
async function cwDeleteSelected(empty=false){
 const term=cw.admin?.terms.find(t=>t.id===cw.term);if(!term)return
 const ids=empty?[]:cwSelectedTasks()
 if(!empty&&!ids.length)return
 cwRemoveSelection(term,ids)
}
const cwCanPurge=()=>typeof live==='undefined'||!live||live.owner===true
function cwRemoveSelection(term,ids){
 const tasks=cw.admin.tasks.filter(t=>t.term===term.id),protectedCount=tasks.filter(t=>ids.includes(t.id)&&t.locked).length,removingTerm=tasks.length===ids.length
 const args=term.id+','+term.revision+','+JSON.stringify(ids)
 if(!protectedCount){
  if(confirm(removingTerm?'Delete this term and its unused challenges?':'Delete '+ids.length+' selected challenge(s)?'))cwRemoveConfirmed(term.id,term.revision,ids,'unused')
  return
 }
 cwModal('Remove '+ids.length+' challenge'+(ids.length===1?'':'s'),'<p>'+protectedCount+' selected challenge'+(protectedCount===1?' has':'s have')+' student work or rewards.</p><div class=cw-card><h3>Archive (recommended)</h3><p>Remove from the planner and public Hub. Student writing, feedback and points remain available. Unused challenges are deleted.</p><button type=button class=blue onclick="cwRemoveConfirmed('+args+',\'archive\')">Archive and remove</button></div>' +(cwCanPurge()?'<div class=cw-card><h3>Permanently delete</h3><p>Erase selected challenges, student writing, approvals, awards and associated points. This cannot be undone from bobblab.</p><button type=button class=cw-delete onclick="cwRemoveConfirmed('+args+',\'purge\')">Permanently delete</button></div>':''))
}
async function cwRemoveConfirmed(term,revision,ids,mode){
 if(cw.adminBusy||mode==='purge'&&!cwCanPurge())return
 const confirmation=mode==='purge'?prompt('This permanently deletes the selected challenges, their student work and points. Type DELETE to confirm.'):''
 if(mode==='purge'&&confirmation!=='DELETE')return
 const r=await cwAdminAction('delete-tasks',{term,revision,ids,mode,confirmation})
 if(r)document.querySelector('dialog')?.close()
}
function cwArchivedChallenges(){
 const tasks=cw.admin?.archivedTasks||[]
 if(!tasks.length)return ''
 return '<details class=cw-card><summary>Archived challenges ('+tasks.length+')</summary>'+tasks.map(t=>'<div class=cw-admin-post><b>'+cwE(t.data.title)+'</b><small> · '+cwDay(t.release)+' · '+t.submissions+' submissions</small><div class=cw-actions>'+(cwCanPurge()?btn('Permanently delete','cwPurgeArchived('+t.id+','+t.revision+')'):'')+'</div></div>').join('')+'</details>'
}
async function cwPurgeArchived(id,revision){
 if(!cwCanPurge()||cw.adminBusy||prompt('Permanently delete archived challenge, student writing, feedback and points? Type DELETE to confirm.')!=='DELETE')return
 await cwAdminAction('purge-archived',{id,revision,confirmation:'DELETE'})
}
function cwAdminChallenge(){
 const data=cw.admin,term=data?.terms.find(t=>t.id===cw.term)
 if(cw.adminBusy&&!data)return '<p role=status>Loading challenges…</p>'
 const tasks=data?.tasks.filter(x=>x.term===cw.term)||[]
 const top='<div class=cw-actions>'+btn('New term','cwTermNew()')+btn('Add challenge','cwAddChallenge()','blue')+(data?.terms.length?'<label>Term <select onchange="cw.term=Number(this.value);teacherView()">'+data.terms.map(t=>'<option value="'+t.id+'" '+(t.id===cw.term?'selected':'')+'>'+cwE(t.label)+'</option>').join('')+'</select></label>':'')+'</div>'
 if(!term)return top+'<div class=cw-card><h3>Plan your term</h3><p>Create a term to schedule challenges in advance, or add a challenge for this week.</p></div>'
 return top+'<section class=cw-card><div class=cw-planner-head><div><h3>'+cwE(term.label)+'</h3><small>'+tasks.length+' / '+term.weeks+' prepared · '+tasks.filter(c=>c.data.published).length+' scheduled</small></div><small>Drag future rows to reorder · arrows work on touchscreens</small></div><div class=cw-actions cw-bulk-actions>'+(tasks.length?'<label class=cw-inline><input id=cw-select-all type=checkbox onchange="cwSelectAll(this)" > Select all</label><button class=cw-delete id=cw-delete-selected disabled onclick="cwDeleteSelected()">Delete selected (0)</button>':'<button class=cw-delete onclick="cwDeleteSelected(true)">Delete term</button>')+'</div><div class=cw-planner>'+Array.from({length:term.weeks},(_,i)=>{
  const t=tasks.find(x=>x.slot===i),release=term.start+i*604800000,closed=release+604800000<=data.at,future=release>data.at,locked=t?.locked||closed
  return '<div class=cw-plan-row '+(future?'draggable=true ondragstart="cw.drag='+i+';event.dataTransfer.setData(\'text/plain\',\''+i+'\')" ondragover="event.preventDefault()" ondrop="cwDrop(event,'+i+')"':'')+'>'+(t?'<input class=cw-task-select type=checkbox value="'+t.id+'" aria-label="Select week '+(i+1)+' for deletion" onchange="cwUpdateSelection()" >':'<span></span>')+'<span class=cw-grip>'+ (future?'⠿':'·')+'</span><div class=cw-week><b>W'+(i+1)+'</b><small>'+cwDay(release)+'</small></div><div class=cw-plan-title><b>'+cwE(t?.data.title||'Empty slot')+'</b><small>'+(t?cwE(t.data.genre)+' · '+t.data.skills.length+' skills · '+(t.data.published?(future?'Scheduled':closed?'Closed':'Live'):'Draft'):'Not prepared')+'</small></div><div class=cw-plan-actions>'+(!locked?btn(t?'Edit':'Create','cwTaskEdit('+i+')',t?'':'blue'):'')+(future?btn('↑','cwMove('+i+',-1)')+btn('↓','cwMove('+i+',1)'):'')+'</div></div>'
 }).join('')+'</div></section>'
}
async function cwReorder(from,to){
 const term=cw.admin?.terms.find(t=>t.id===cw.term);if(!term||from===to||to<0||to>=term.weeks)return
 const list=Array.from({length:term.weeks},(_,i)=>cw.admin.tasks.find(t=>t.term===cw.term&&t.slot===i)?.id??null)
 const [x]=list.splice(from,1);list.splice(to,0,x);await cwAdminAction('reorder',{term:term.id,revision:term.revision,order:list})
}
function cwDrop(event,to){event.preventDefault();const from=cw.drag;cw.drag=null;if(Number.isInteger(from))cwReorder(from,to)}
function cwMove(from,delta){cwReorder(from,from+delta)}
// One matrix edits the effective requirements for every year band, including inherited values.
function cwMatrixDefaults(v){
 return bands.map((_,i)=>{const o=v.bands?.[i],enabled=o?.enabled!==false,s=enabled&&o?o:v;return {enabled,min:s.min??80,max:s.max??120,skills:[...(s.skills||[])]}})
}
function cwMatrixMarkup(v){
 const rows=cwMatrixDefaults(v),names=bands.map(b=>'Years '+b)
 const check=(attrs,label,checked)=>'<input type=checkbox '+attrs+' aria-label="'+cwE(label)+'" '+(checked?'checked':'')+'>'
 const num=(attrs,label,value)=>'<input type=number min=10 max=1500 step=1 '+attrs+' aria-label="'+cwE(label)+'" value="'+value+'">'
 const row=(label,all,cells)=>'<tr><th scope=row>'+label+'</th><td>'+all+'</td>'+cells.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>'
 const word=(label,key)=>row(label,num('data-all-word="'+key+'" onchange="cwMatrixAllWords(this)" placeholder="Mixed"',label+' for all years',rows.every(r=>r[key]===rows[0][key])?rows[0][key]:''),rows.map((r,i)=>num('data-word="'+key+'" data-band="'+i+'" onchange="cwMatrixUpdate(this.form)" required',label+' · '+names[i],r[key])))
 return '<div class=cw-matrix-scroll role=region aria-label="Skill and word requirements" tabindex=0><table class=cw-matrix><colgroup><col class=cw-matrix-skill><col class=cw-matrix-all>'+rows.map(()=>'<col class=cw-matrix-band>').join('')+'</colgroup><thead><tr><th scope=col>Skill / requirement</th><th scope=col>ALL</th>'+bands.map(b=>'<th scope=col>'+cwE(b.replace('–','/'))+'</th>').join('')+'</tr>'+
 row('Include year band',check('data-all-include onchange="cwMatrixAllInclude(this)"','Include all year bands',rows.every(r=>r.enabled)),rows.map((r,i)=>check('data-include="'+i+'" onchange="cwMatrixUpdate(this.form)"','Include '+names[i],r.enabled)))+
 word('Minimum words','min')+word('Maximum words','max')+row('Skills selected','<span class=cw-matrix-total title="Skills common to all included years">—</span>',rows.map((_,i)=>'<span class=cw-matrix-count data-count="'+i+'">0</span>'))+'</thead><tbody>'+
 bank.slice(0,35).map((s,k)=>row(cwE(s.name),check('data-all-skill="'+k+'" onchange="cwMatrixAllSkill(this)"',s.name+' · All years',rows.every(r=>r.skills.includes(k))),rows.map((r,i)=>check('data-skill="'+k+'" data-band="'+i+'" onchange="cwMatrixUpdate(this.form)"',s.name+' · '+names[i],r.skills.includes(k))))).join('')+'</tbody></table></div>'
}
function cwMatrixRows(form){
 return bands.map((_,i)=>({enabled:form.querySelector('[data-include="'+i+'"]').checked,min:Number(form.querySelector('[data-word=min][data-band="'+i+'"]').value),max:Number(form.querySelector('[data-word=max][data-band="'+i+'"]').value),skills:[...form.querySelectorAll('[data-skill][data-band="'+i+'"]:checked')].map(x=>Number(x.dataset.skill))}))
}
function cwMatrixUpdate(form){
 const rows=cwMatrixRows(form),included=rows.filter(r=>r.enabled)
 const allInclude=form.querySelector('[data-all-include]');allInclude.checked=included.length===rows.length;allInclude.indeterminate=included.length>0&&included.length<rows.length
 for(const el of form.querySelectorAll('[data-all-skill]')){const k=Number(el.dataset.allSkill),n=rows.filter(r=>r.skills.includes(k)).length;el.checked=n===rows.length;el.indeterminate=n>0&&n<rows.length}
 rows.forEach((r,i)=>{
  for(const el of form.querySelectorAll('[data-band="'+i+'"]'))el.disabled=!r.enabled
  const count=form.querySelector('[data-count="'+i+'"]');count.textContent=r.enabled?r.skills.length+' / 12':'—';count.classList.toggle('invalid',r.enabled&&(r.skills.length<1||r.skills.length>12))
 })
 for(const el of form.querySelectorAll('[data-all-word]')){const key=el.dataset.allWord;el.value=rows.every(r=>r[key]===rows[0][key])&&rows[0][key]>0?rows[0][key]:''}
 form.querySelector('.cw-matrix-total').textContent=included.length?included[0].skills.filter(k=>included.every(r=>r.skills.includes(k))).length:'—'
}
function cwMatrixAllSkill(el){for(const box of el.form.querySelectorAll('[data-skill="'+el.dataset.allSkill+'"]'))box.checked=el.checked;cwMatrixUpdate(el.form)}
function cwMatrixAllInclude(el){for(const box of el.form.querySelectorAll('[data-include]'))box.checked=el.checked;cwMatrixUpdate(el.form)}
function cwMatrixAllWords(el){if(!el.value)return;for(const box of el.form.querySelectorAll('[data-word="'+el.dataset.allWord+'"]'))box.value=el.value;cwMatrixUpdate(el.form)}
function cwMatrixPayload(rows){
 const included=rows.filter(r=>r.enabled)
 if(!included.length)throw Error('Include at least one year band.')
 for(let i=0;i<rows.length;i++){
  const r=rows[i];if(!r.enabled)continue
  if(!Number.isInteger(r.min)||!Number.isInteger(r.max)||r.min<10||r.max>1500||r.max<r.min)throw Error('Years '+bands[i]+': set a valid word range (10–1,500).')
  if(r.skills.length<1||r.skills.length>12)throw Error('Years '+bands[i]+': choose 1–12 distinct skills.')
 }
 const base=included[0],out={min:base.min,max:base.max,skills:[...base.skills],bands:{}}
 rows.forEach((r,i)=>{if(!r.enabled)out.bands[i]={enabled:false};else if(r.min!==base.min||r.max!==base.max||r.skills.length!==base.skills.length||r.skills.some(k=>!base.skills.includes(k)))out.bands[i]={min:r.min,max:r.max,skills:[...r.skills],enabled:true}})
 return out
}
const cwImageLimit=350000
function cwImageRead(file){
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read the image.'));r.readAsDataURL(file)})
}
async function cwImagePrepare(file){
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Copy or choose a PNG, JPEG or WebP image.')
 if(file.size>40*1024*1024)throw Error('This image is too large to process. Choose a smaller image.')
 const original=await cwImageRead(file),img=new Image()
 await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Could not open this image.'));img.src=original})
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 if(!ctx)throw Error('Image compression is unavailable in this browser.')
 let scale=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight))
 for(let attempt=0;attempt<12;attempt++){
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height)
  // Even a small source may contain EXIF, GPS or textual metadata. Always
  // draw the pixels into a new image instead of sending the original file.
  if(attempt===0&&file.size<=cwImageLimit){
   const fresh=await new Promise(resolve=>canvas.toBlob(resolve,file.type,.9))
   if(fresh&&fresh.size<=cwImageLimit)return {data:await cwImageRead(fresh),size:fresh.size,compressed:false}
  }
  ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over'
  for(const quality of [.86,.72,.56]){
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality))
   const result=blob?.type==='image/webp'?blob:await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality))
   if(result&&result.size<=cwImageLimit)return {data:await cwImageRead(result),size:result.size,compressed:true}
  }
  scale*=.78
 }
 throw Error('Could not reduce this image to 350 KB. Try a smaller image.')
}
function cwImageMarkup(){
 return '<div class=cw-image-field><label for=cw-image-file>Optional image (PNG, JPEG or WebP, under 350 KB)</label><div class=cw-image-paste tabindex=0 role=group aria-label="Paste challenge image"><input id=cw-image-file type=file name=image accept="image/png,image/jpeg,image/webp" onchange="cwImagePick(this.form,this.files[0]);this.value=null"><small>Click here and paste an image (⌘V / Ctrl+V), or choose a file. Large images are automatically compressed.</small></div><div class=cw-image-result><img class=cw-image-preview alt="Challenge image preview" hidden><div><small class=cw-image-status role=status aria-live=polite></small><button class=cw-image-remove type=button onclick="cwImageRemove(this.form)" hidden>Remove image</button></div></div></div>'
}
function cwImageRender(form,message=''){
 const image=form.dataset.image||'',preview=form.querySelector('.cw-image-preview'),remove=form.querySelector('.cw-image-remove')
 if(image)preview.src=image;else preview.removeAttribute('src')
 preview.hidden=!image;remove.hidden=!image&&!form._cwImageBusy
 form.querySelector('.cw-image-status').textContent=message
 form.querySelector('#cw-task-save').disabled=!!form._cwImageBusy
}
function cwImageRemove(form){
 form._cwImageSeq=(form._cwImageSeq||0)+1;form._cwImageBusy=false;form.dataset.image=''
 cwImageRender(form,'Image removed.')
}
async function cwImagePick(form,file){
 if(!file)return
 const seq=form._cwImageSeq=(form._cwImageSeq||0)+1
 form._cwImageBusy=true;cwImageRender(form,'Preparing image…')
 try{
  const result=await cwImagePrepare(file)
  if(!form.isConnected||seq!==form._cwImageSeq)return
  form.dataset.image=result.data;form._cwImageBusy=false
  cwImageRender(form,(result.compressed?'Compressed to ':'Image ready · ')+Math.ceil(result.size/1000)+' KB')
 }catch(e){
  if(!form.isConnected||seq!==form._cwImageSeq)return
  form._cwImageBusy=false;cwImageRender(form,e.message)
 }
}
function cwPasteImage(event){
 const items=Array.from(event.clipboardData?.items||[])
 const file=items.find(x=>x.kind==='file'&&x.type.startsWith('image/'))?.getAsFile()||Array.from(event.clipboardData?.files||[]).find(x=>x.type.startsWith('image/'))
 if(!file)return
 event.preventDefault();cwImagePick(event.currentTarget,file)
}
function cwTaskEdit(slot,copyId=null){
 const term=cw.admin.terms.find(t=>t.id===cw.term),current=term.start+slot*604800000<=cw.admin.at
 const old=cw.admin.tasks.find(t=>t.term===cw.term&&t.slot===slot),copy=cw.admin.tasks.find(t=>t.id===copyId),v=copy?.data||old?.data||{genre:'Narrative',min:80,max:120,skills:[],bands:{}}
 cwModal('Week '+(slot+1)+' · '+(old?'Edit challenge':'Create challenge'),'<form class=cw-form id=cw-task-form onpaste="cwPasteImage(event)" onsubmit="cwSaveTask(event,'+slot+','+(old?.revision??'null')+')">'+(!old&&cw.admin.tasks.length?'<label>Duplicate an existing challenge <select onchange="if(this.value)cwTaskEdit('+slot+',Number(this.value))"><option value="">Start from scratch</option>'+cw.admin.tasks.map(t=>'<option value="'+t.id+'" '+(t.id===copyId?'selected':'')+'>'+cwE(t.label+' · '+t.data.title)+'</option>').join('')+'</select></label>':'')+
 cwField('Title','title',v.title,'text',true)+'<label>Genre <select name=genre>'+['Narrative','Persuasive','Informative','Analytical'].map(x=>'<option '+(x===v.genre?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+cwArea('Writing instructions / stimulus','instructions',v.instructions,5)+
 cwImageMarkup()+
 '<h3>Requirements by year band</h3>'+cwMatrixMarkup(v)+'<label class=cw-inline><input type=checkbox name=published '+((old?v.published:current||v.published)?'checked':'')+'> '+(current?'Publish immediately':'Schedule this challenge for automatic release')+'</label><div class=cw-actions><button id=cw-task-save class=blue>Save challenge</button>'+(old?'<button type=button onclick="cwDeleteTask('+old.id+')">Delete challenge</button>':'')+'</div></form>')
 const form=document.querySelector('#cw-task-form');form.dataset.image=v.image||'';form.closest('dialog').classList.add('cw-task-dialog');form.closest('dialog').scrollTop=0;cwMatrixUpdate(form);cwImageRender(form,v.image?'Current image':'')
}
async function cwSaveTask(event,slot,revision){
 event.preventDefault();const form=event.currentTarget;if(form._cwImageBusy)return;const fd=new FormData(form)
 let requirements;try{requirements=cwMatrixPayload(cwMatrixRows(form))}catch(e){alert(e.message);return}
 const data={title:fd.get('title'),genre:fd.get('genre'),instructions:fd.get('instructions'),published:fd.has('published'),...requirements,image:form.dataset.image||''}

 const result=await cwAdminAction('task',{term:cw.term,slot,revision,data});if(result)document.querySelector('dialog').close()
}
function cwDeleteTask(id){const term=cw.admin.terms.find(t=>t.id===cw.term);if(term)cwRemoveSelection(term,[id])}
function cwReviewCanLeave(){if(cw.reviewBusy||cw.review?.rows.some(w=>w.saving)){alert('Please wait for the current save to finish.');return false}return !cw.review?.rows.some(w=>w.dirty)||confirm('Leave this screen without saving all teacher feedback?')}
async function cwOpenReview(id){return cwLoadSubmissions(id)}
const cwReviewEmojis=['👊','💥','🧨','🔥','⚡','🎯','💯','👌','✅','👏','🙌','👍','🏆','⭐','😍','🤩','😎','😊','😁','😂','🤣','😱','😮','🤯','👀','🤔','🧐','💭','✏️','🔍','⚠️','❓','💡','🧠','🚀','✨','❤️','💙','💎']
const cwReviewEmojiNames=['Punch','Explosion','Dynamite','Fire','Lightning','Bullseye','Perfect','Excellent','Correct','Applause','Celebration','Thumbs up','Trophy','Star','Love it','Amazing','Cool','Smile','Grin','Laugh','Rolling laugh','Surprised','Wow','Mind blown','Look again','Thinking','Examine','Thought','Pencil','Inspect','Attention','Question','Idea','Brain','Rocket','Sparkles','Heart','Blue heart','Gem']
function cwReviewRow(student){return cw.review?.rows.find(x=>x.student===student)}
function cwReviewEdit(row){
 if(!row.edit){
  const saved=row.teacher_draft||row.teacher_returned
  row.edit=saved?JSON.parse(saved):{body:row.body,marks:row.marks.map(x=>({...x})),bold:[],comments:[],feedback:row.feedback||''}
 }
 return row.edit
}
function cwPrepareReview(review,preserve=false){
 const old=cw.reviewSelected
 cw.review=review;cw.reviewFilter=preserve?(cw.reviewFilter||'all'):'all';cw.reviewSort=preserve?(cw.reviewSort||'name'):'name';cw.reviewSelected=preserve?old:(review.rows.find(w=>!w.archived&&!w.returned_at)||review.rows.find(w=>!w.archived))?.student
 cwReviewNormalize()
}
function cwReviewVisibleRows(){
 const rows=(cw.review?.rows||[]).filter(w=>typeof classMatchesUid!=='function'||(w.classId!==undefined?classMatches(w):classMatchesUid(w.student))).filter(w=>cw.reviewFilter==='archived'?!!w.archived:!w.archived&&(cw.reviewFilter==='unmarked'?!w.returned_at:cw.reviewFilter==='returned'?!!w.returned_at:true))
 return rows.sort((a,b)=>cw.reviewSort==='year'?a.year-b.year||a.name.localeCompare(b.name):a.name.localeCompare(b.name))
}
function cwReviewNormalize(){const rows=cwReviewVisibleRows();if(!rows.some(w=>w.student===cw.reviewSelected))cw.reviewSelected=rows[0]?.student??null}
function cwReviewRender(){
 const list=document.querySelector('.cw-mark-list'),scroll=list?.scrollTop||0
 cwReviewNormalize();teacherView()
 const next=document.querySelector('.cw-mark-list');if(next)next.scrollTop=scroll
}
function cwReviewBlocked(){return cw.reviewBusy||cw.review?.rows.some(w=>w.saving)}
function cwReviewChoose(student){if(cwReviewBlocked())return;cw.reviewSelected=student;cwReviewRender()}
function cwReviewSetFilter(value){if(cwReviewBlocked())return;cw.reviewFilter=value;cwReviewRender()}
function cwReviewSetSort(value){if(cwReviewBlocked())return;cw.reviewSort=value;cwReviewRender()}
function cwReviewStep(delta){const rows=cwReviewVisibleRows(),i=rows.findIndex(w=>w.student===cw.reviewSelected);if(rows[i+delta])cwReviewChoose(rows[i+delta].student)}
function cwReviewFields(w){return w.fields??={feedback:cwReviewEdit(w).feedback||'',publicNote:w.public_note||'',approved:!!w.approved}}
function cwReviewFormInput(form,student){const w=cwReviewRow(student);if(!w||w.saving)return;const f=cwReviewFields(w);f.feedback=form.elements.feedback.value;f.publicNote=form.elements.publicNote.value;f.approved=!!w.approved||form.elements.approved.checked;cwReviewDirty(student)}
async function cwReviewFlag(el,student,flag){
 const row=cwReviewRow(student),value=el.checked
 if(!row||cwReviewBlocked()){el.checked=!!row?.[flag];return}
 let permission=false,replaceWriters=[]
 if(flag==='archived'&&value&&row.dirty){alert('Save the teacher feedback before archiving this submission.');el.checked=false;return}
 if(flag!=='archived'&&value){if(row.dirty){alert('Save your edited writing first, then approve the saved copy for publication.');el.checked=!!row[flag];return}permission=confirm('Publish the saved edited copy under the student’s pen name? Confirm it contains no identifying details and you have permission to publish it.');if(!permission){el.checked=!!row[flag];return}}
 if(flag==='writer'&&value){
  const others=cw.review.rows.filter(w=>w.writer&&w.student!==student).sort((a,b)=>a.student-b.student)
  if(others.length&&!confirm('Replace '+others.map(w=>w.name).join(', ')+' as Writer of the Week?')){el.checked=!!row[flag];return}
  replaceWriters=others.map(w=>w.student)
 }
 cw.reviewBusy=true;el.disabled=true
 try{
  const result=await cwApi('review-flags',{challenge:cw.review.challenge.id,student,flag,value,permission,replaceWriters,reviewRevision:row.review_revision})
  for(const f of result.flags){const w=cwReviewRow(f.student);if(!w)continue;Object.assign(w,{showcase:f.showcase,writer:f.writer,archived:f.archived,public_copy:f.published_copy?'approved':null});if(w.review_revision===f.priorRevision)w.review_revision=f.review_revision}
 }catch(e){alert(e.message)}
 finally{cw.reviewBusy=false;cwReviewRender()}
}
function cwReviewSkills(row){return [...new Set([...(row.spec?.skills||[]),...row.marks.map(x=>x.skill)])]}
function cwReviewDirty(student){const row=cwReviewRow(student);if(!row||row.saving)return;row.dirty=true;row.saveMessage='';const status=document.querySelector('#cw-review-'+student+' .cw-review-status');if(status)status.textContent='Unsaved changes'}
function cwReviewEditorUpdate(student){
 cwReviewDirty(student)
 const row=cwReviewRow(student),e=cwReviewEdit(row),id='cw-review-text-'+student
 cwEditorRefresh(id,e.body,e.marks,cwReviewSkills(row),e.bold,e.comments)
 const notes=document.getElementById('cw-review-notes-'+student);if(notes)notes.innerHTML=cwNotes(e.body,e.comments,student)
}
function cwReviewInput(el,student){
 const row=cwReviewRow(student),e=cwReviewEdit(row),old=e.body,next=el.value
 e.marks=cwShiftRanges(e.marks,old,next,true);e.bold=cwShiftRanges(e.bold,old,next,true);e.comments=cwShiftRanges(e.comments,old,next,true);e.body=next
 cwReviewEditorUpdate(student)
}
function cwInsertReviewEmoji(student,index){
 const el=document.getElementById('cw-review-text-'+student),row=cwReviewRow(student)
 if(!el||!row||row.saving)return
 const pos=el.selectionEnd,emoji=cwReviewEmojis[index],addition=(pos&&!/\s/u.test(el.value[pos-1])?' ':'')+emoji+(!el.value[pos]||/\s/u.test(el.value[pos])?'':' ')
 if(el.value.length+addition.length>30000)return
 el.setRangeText(addition,pos,pos,'end');cwReviewInput(el,student);el.focus()
}
function cwReviewBold(student){
 const el=document.getElementById('cw-review-text-'+student),row=cwReviewRow(student),e=cwReviewEdit(row),start=el.selectionStart,end=el.selectionEnd
 if(start===end||!e.body.slice(start,end).trim()){alert('Select the writing you want to mark in bold.');return}
 if(e.bold.some(x=>x.start<=start&&x.end>=end))e.bold=e.bold.flatMap(x=>x.end<=start||x.start>=end?[x]:[...(x.start<start?[{start:x.start,end:start}]:[]),...(x.end>end?[{start:end,end:x.end}]:[])])
 else if(e.bold.length<200)e.bold.push({start,end})
 e.bold=e.bold.filter(x=>e.body.slice(x.start,x.end).trim())
 cwReviewEditorUpdate(student);el.focus()
}
function cwReviewComment(student){
 const el=document.getElementById('cw-review-text-'+student),row=cwReviewRow(student),e=cwReviewEdit(row),start=el.selectionStart,end=el.selectionEnd
 if(start===end||!e.body.slice(start,end).trim()){alert('Select a word or passage to comment on.');return}
 const msg=prompt('Inline comment (visible only to the student after return):')
 if(msg?.trim()&&e.comments.length<100){e.comments.push({start,end,text:msg.trim().slice(0,500)});cwReviewEditorUpdate(student)}
 el.focus()
}
function cwRemoveReviewComment(student,i){const row=cwReviewRow(student),e=cwReviewEdit(row);e.comments.splice(i,1);cwReviewEditorUpdate(student)}
function cwReviewReset(student){
 const row=cwReviewRow(student),e=cwReviewEdit(row)
 if(!confirm('Reset the marked copy to the original student writing?'))return
 Object.assign(e,{body:row.body,marks:row.marks.map(x=>({...x})),bold:[],comments:[]});document.getElementById('cw-review-text-'+student).value=e.body;cwReviewEditorUpdate(student)
}
function cwReviewToolbar(student){
 return '<div class=cw-review-tools><button type=button class=cw-bold-tool onpointerdown="event.preventDefault()" onclick="cwReviewBold('+student+')"><b>B</b> Bold</button><button type=button onpointerdown="event.preventDefault()" onclick="cwReviewComment('+student+')">Comment</button><button type=button onclick="cwReviewReset('+student+')">Reset to original</button></div><div class=cw-emoji-toolbar aria-label="Feedback emojis">'+cwReviewEmojis.map((emoji,i)=>'<button type=button title="'+cwReviewEmojiNames[i]+'" aria-label="'+cwReviewEmojiNames[i]+'" onpointerdown="event.preventDefault()" onclick="cwInsertReviewEmoji('+student+','+i+')">'+emoji+'</button>').join('')+'</div>'
}
function cwReviewList(rows){
 const flag=(w,key,label)=>'<label class="cw-mark-flag" title="'+label+'"><input type=checkbox aria-label="'+label+' · '+cwE(w.name)+'" '+(w[key]?'checked ':'')+(cwReviewBlocked()?'disabled ':'')+'onchange="cwReviewFlag(this,'+w.student+',\''+key+'\')"></label>'
 return '<div class=cw-mark-list><div class=cw-mark-head><span>Student</span><span title="Showcase">📖</span><span title="Writer of the Week">🏆</span><span title="Archive / restore">📦</span></div>'+rows.map(w=>'<div class="cw-mark-row'+(w.student===cw.reviewSelected?' selected':'')+'"><button type=button class=cw-mark-name '+(w.student===cw.reviewSelected?'aria-current="true" ':'')+'onclick="cwReviewChoose('+w.student+')" title="'+cwE(w.name)+'"><b>'+cwE(w.name)+'</b><small>Y'+w.year+' · '+(w.dirty?'Unsaved':w.returned_at?'✓ Returned':w.teacher_draft?'Draft saved':'Unmarked')+'</small></button>'+flag(w,'showcase','Showcase')+flag(w,'writer','Writer of the Week')+flag(w,'archived',w.archived?'Restore submission':'Archive submission')+'</div>').join('')+(!rows.length?'<p class=cw-muted>No submissions in this filter.</p>':'')+'</div>'
}
function cwReviewView(){
 const r=cw.review,rows=cwReviewVisibleRows();cwReviewNormalize();const w=cwReviewRow(cw.reviewSelected),i=rows.findIndex(w=>w.student===cw.reviewSelected),scoped=r.rows.filter(w=>typeof classMatchesUid!=='function'||(w.classId!==undefined?classMatches(w):classMatchesUid(w.student))),active=scoped.filter(w=>!w.archived),returned=active.filter(w=>w.returned_at).length
 const filter='<select aria-label="Filter submissions" onchange="cwReviewSetFilter(this.value)">'+[['all','All active'],['unmarked','Unmarked'],['returned','Returned'],['archived','Archived']].map(([key,label])=>'<option value="'+key+'" '+((cw.reviewFilter||'all')===key?'selected':'')+'>'+label+'</option>').join('')+'</select><select aria-label="Sort submissions" onchange="cwReviewSetSort(this.value)"><option value=name '+(cw.reviewSort!=='year'?'selected':'')+'>Name</option><option value=year '+(cw.reviewSort==='year'?'selected':'')+'>Year</option></select>'
 const pager='<div class=cw-mark-pager><button type=button onclick="cwReviewStep(-1)" '+(i<=0?'disabled':'')+'>← Previous</button><small>'+(i+1)+' of '+rows.length+'</small><button type=button onclick="cwReviewStep(1)" '+(i>=rows.length-1?'disabled':'')+'>Next →</button></div>'
 const tasks=cwSubmissionTasks(cw.admin),options=tasks.some(t=>t.id===r.challenge.id)?tasks:[{id:r.challenge.id,data:r.challenge.data,submissions:r.rows.length},...tasks]
 const chooser='<label>Challenge <select aria-label="Select challenge" onchange="cwOpenReview(Number(this.value))">'+options.map(t=>'<option value="'+t.id+'" '+(t.id===r.challenge.id?'selected':'')+'>'+cwE(t.data.title||'Untitled challenge')+(t.release?' · '+cwDay(t.release):'')+(t.archived_at?' · Archived':'')+' · '+t.submissions+' submissions</option>').join('')+'</select></label>'
 return '<div class=cw-actions>'+chooser+btn('Refresh','cwOpenReview('+r.challenge.id+')')+cwArchivedFilter()+'</div><div class=cw-mark-title><h3>'+cwE(r.challenge.data.title)+' · '+r.rows.length+' submissions</h3><small>'+returned+' of '+active.length+' active returned</small></div>'+(r.rows.filter(w=>w.writer).length>1?'<p class=cw-mark-warning>Multiple legacy winners are selected. Uncheck the extras or select a new winner to keep only one.</p>':'')+(!r.rows.length?'<p>No weekly challenge submissions yet.</p>':'<div class=cw-mark-workspace><aside class=cw-mark-sidebar aria-label="Student submissions"><div class=cw-mark-filters>'+filter+'</div>'+cwReviewList(rows)+'</aside><div class=cw-mark-main>'+(w?pager+cwReviewArticle(w):'<section class=cw-card><p>No submissions in this filter.</p></section>')+'</div></div>')
}
function cwReviewArticle(w){
 const key=w.student,skills=cwReviewSkills(w),e=cwReviewEdit(w),fields=cwReviewFields(w)
 return '<article class=cw-card cw-review" id="cw-review-'+key+'"><div class=cw-review-head><h3>'+cwE(w.name)+' · Year '+w.year+'</h3><small>'+cwDate(w.submitted)+' · '+cwWords(w.body)+' words</small></div><div class=cw-review-returned id="cw-returned-'+key+'">'+(w.returned_at?'Returned '+cwDate(w.returned_at):'Awaiting feedback')+(w.archived?' · Archived':'')+'</div>'+
 '<form class=cw-form oninput="cwReviewFormInput(this,'+key+')" onsubmit="cwReviewSave(event,'+key+')">'+cwReviewToolbar(key)+cwEditor('cw-review-text-'+key,e.body,e.marks,skills,e.bold,e.comments,'oninput="cwReviewInput(this,'+key+')"',30000,'Marked copy of student writing')+'<div id="cw-review-notes-'+key+'">'+cwNotes(e.body,e.comments,key)+'</div>'+cwLegend(skills)+
 '<details class=cw-review-original><summary>Original student submission</summary><div class=cw-paper>'+cwMarked(w.body,w.marks,skills)+'</div></details>'+cwArea('Private teacher feedback','feedback',fields.feedback,3)+cwArea('Public showcase comment (optional)','publicNote',fields.publicNote,2)+
 '<div class=cw-review-flags><label class=cw-inline><input type=checkbox name=approved '+(fields.approved?'checked ':'')+(w.approved?'disabled':'')+'> Approve · +100 points</label>'+(w.showcase?'<span class=cw-mark-tag>📖 Showcase</span>':'')+(w.writer?'<span class=cw-mark-tag>🏆 Writer of the Week</span>':'')+'</div><small>Only the explicitly approved edited copy, pen name, avatar and public comment appear in the community. Private feedback stays private. Saving edits to published text hides it until approved again.</small>'+((w.showcase||w.writer)?'<div class=cw-actions><small>'+ (w.public_copy?'Published copy approved':'Not visible — approval required')+'</small><button type=button onclick="cwReviewRepublish('+key+')">Approve published copy</button></div>':'')+'<div class=cw-actions><button type=submit name=action value=draft>Save draft</button><button type=submit name=action value=return>Return to student</button><button class=blue type=submit name=action value=next>Return &amp; open next →</button></div><small class=cw-review-status role=status>'+cwE(w.saveMessage||(w.dirty?'Unsaved changes':''))+'</small></form></article>'
}
async function cwReviewRepublish(student){
 const w=cwReviewRow(student)
 if(!w||!(w.showcase||w.writer))return
 await cwReviewFlag({checked:true,disabled:false},student,w.showcase?'showcase':'writer')
}
async function cwReviewSave(event,student){
 event.preventDefault();const action=event.submitter?.value;await cwReviewApply(event.currentTarget,student,action==='return'||action==='next',action==='next')
}
async function cwReviewApply(form,student,send,advance=false){
 const row=cwReviewRow(student),e=cwReviewEdit(row);if(cwReviewBlocked())return
 const fd=new FormData(form),approved=!!row.approved||fd.has('approved'),before=cwReviewVisibleRows(),index=before.findIndex(w=>w.student===student)
 if(approved&&!row.approved&&!confirm('Approve this submission and award 100 bonus points?'))return
 const status=form.querySelector('.cw-review-status');status.textContent=send?'Returning…':'Saving…';row.saving=true
 const controls=[...form.querySelectorAll('button,textarea,input')],disabled=controls.map(b=>b.disabled);controls.forEach(b=>b.disabled=true)
 const feedback=fd.get('feedback'),publicNote=fd.get('publicNote'),annotation={body:e.body,marks:e.marks,bold:e.bold,comments:e.comments}
 try{
  const result=await cwApi('review',{challenge:cw.review.challenge.id,student,feedback,publicNote,approved,reviewRevision:row.review_revision,annotation,returnToStudent:send})
  e.feedback=feedback;Object.assign(row,{teacher_draft:JSON.stringify({...annotation,feedback}),review_revision:result.reviewRevision,returned_at:result.returnedAt,public_note:publicNote,public_copy:result.publishedCopy?'approved':null,approved,fields:{feedback,publicNote,approved}})
  if(send){row.feedback=feedback;row.teacher_returned=row.teacher_draft;document.getElementById('cw-returned-'+student).textContent='Returned '+cwDate(result.returnedAt)}
  row.dirty=false
  row.saveMessage=send?'Returned to student ✓':'Draft saved ✓'
  if(send&&advance){const next=[...before.slice(index+1),...before.slice(0,index)].find(w=>!w.returned_at&&!w.archived)||before[index+1];if(next)cw.reviewSelected=next.student}
 }catch(e){row.saveMessage=e.message;status.textContent=e.message}
 finally{row.saving=false;controls.forEach((b,i)=>b.disabled=disabled[i]);if(row.approved)form.elements.approved.disabled=true;cwReviewRender()}
}


// Discover: a student-only preview. No student content, identity or feedback is sent to a server.
const discoverBooks=[
 {title:'The Midnight Express',sampleCover:'/assets/exemplar-midnight-express-v1.webp',author:'ShadowFox',genre:'Mystery',symbol:'☾',theme:'midnight',featured:true,body:'The station clock struck thirteen. Milo checked his watch. Midnight.\n\nA silver train slid into the station without a sound. Its windows glowed, although not a single passenger sat inside. On the nearest carriage, someone had written his name in the dust.\n\nMilo stepped back. The doors parted. A small paper ticket fluttered onto the platform. One destination was printed across it: Tomorrow.\n\nHe picked it up. Suddenly, every clock in the station began ticking backwards.'},
 {title:'The Last Guardian',sampleCover:'/assets/exemplar-last-guardian-v1.webp',author:'SilverWolf',genre:'Fantasy',symbol:'✦',theme:'forest',featured:true,body:'For centuries, the forest had whispered one warning: never touch the golden tree.\n\nWhen its final leaf drifted to the ground, Elara heard a voice beneath the roots. “At last,” it breathed. “Someone who can listen.”\n\nShe knelt beside the ancient trunk. A trembling green light pulsed through the bark. Beyond the clearing, the shadows began to retreat.\n\nElara understood. She had not been chosen to guard a tree. She had been chosen to teach an entire forest how to grow again.'},
 {title:'A School Without Bells',sampleCover:'/assets/exemplar-school-without-bells-v1.webp',author:'BluePhoenix',genre:'Persuasive',symbol:'!',theme:'sun',body:'Imagine a school where students finish a fascinating discussion rather than abandoning it when a bell rings.\n\nFlexible lesson endings could encourage deeper learning. Students could complete a scientific experiment, finish a paragraph or ask one more important question without being interrupted.\n\nOf course, schools need schedules. But schedules should support learning, not rule it. Longer flexible blocks and clear teacher guidance could give students the best of both worlds.'},
 {title:'The Map of Nowhere',sampleCover:'/assets/exemplar-map-of-nowhere-v1.webp',author:'InkDragon',genre:'Adventure',symbol:'◇',theme:'ocean',body:'The map was blank until rain touched it. Then rivers, mountains and tiny islands appeared across the paper.\n\nAda followed the winding trail through her backyard, past the lemon tree and towards the old fence. Where the map showed a waterfall, a single drop of water hung in the air.\n\nShe pressed her palm against it. The garden stretched, twisted and dissolved.\n\nBeyond the fence lay an ocean, and a wooden boat waited patiently at her feet.'},
 {title:'The Robot Who Hated Tidying',sampleCover:'/assets/exemplar-robot-who-hated-tidying-v1.webp',author:'PixelPenguin',genre:'Humour',symbol:'⚙',theme:'berry',body:'Everyone expected my robot to tidy my bedroom. Unfortunately, it had other ideas.\n\n“Sock detected,” it announced. “Deploying sock to the moon.”\n\nBefore I could stop it, the robot launched my favourite sock into the ceiling fan. Then it labelled the entire cupboard “abstract art”.\n\nMum opened the door. “Is your room clean?”\n\nThe robot turned to her. “Define clean.”\n\nWe both knew it was going back to the shop.'},
 {title:'Small Things',sampleCover:'/assets/exemplar-small-things-v1.webp',author:'MoonQuill',genre:'Poetry',symbol:'❋',theme:'dusk',hidden:true,body:'A seed beneath the garden wall,\nA raindrop poised before its fall,\nA feather caught against the sky,\nA quiet wave as friends pass by.\n\nNot every wonder shouts its name;\nThe little things can burn like flame.\nLook closely when the world seems still —\nAnd find the magic waiting there.'},
 {title:'The Seventh Door',sampleCover:'/assets/exemplar-seventh-door-v1.webp',author:'Starling',genre:'Mystery',symbol:'Ⅶ',theme:'violet',hidden:true,body:'Six doors lined the hallway. The seventh appeared only when nobody was looking.\n\nNina tested the theory. She faced the wall, counted slowly and turned. There it was: a narrow blue door, no taller than her shoulder.\n\nA note was pinned to the handle. “Please knock. The universe is sleeping.”\n\nNina knocked. From somewhere inside came a tremendous yawn.'},
 {title:'Postcard from Mars',sampleCover:'/assets/exemplar-postcard-from-mars-v1.webp',author:'OrbitOwl',genre:'Science fiction',symbol:'✺',theme:'ember',hidden:true,body:'Dear Earth,\n\nThe sunsets here are blue. I thought you would like to know that. Our vegetable garden has produced its first tiny potato, and the entire colony has been invited to admire it.\n\nYesterday, I found a stone shaped exactly like a heart. I am sending a photograph because the stone is too heavy to post.\n\nI miss the sound of rain. When I return, I promise never to complain about a rainy day again.\n\nLove, Ari'}
];
const discoverSampleCount=discoverBooks.length;
const discoverReactions=[['❤️','Loved it'],['👏','Great writing'],['🔥','Exciting'],['😮','Unexpected'],['😂','Made me laugh'],['💡','Creative']];
const discoverMessages=['Your ending was brilliant!','I could really picture the setting.','Your vocabulary was impressive.','I couldn’t stop reading!','I loved your creativity.','You inspired me to write something.','Your writing made me think.','I’d love to read more.'];
const discoverState={genre:'All',query:'',scope:'all',book:null,gems:[],feedback:new Map()};
function discoverInstallStyle(){
 if(document.getElementById('discover-style'))return;
 const style=document.createElement('style');style.id='discover-style';style.textContent=DISCOVER_CSS+'\n'+DISCOVER_CSS.replaceAll('#dc-root','.desk-project-panel')+'\n'+DISCOVER_CSS.split('\n').filter(line=>/^#dc-root \.dc-[a-z]+\{--dc-accent:/.test(line)).map(line=>line.replace('#dc-root','.hub-books')).join('\n');document.head.append(style);
 window.addEventListener('resize',discoverSyncShelfControls);
}
async function openDiscover(publicationId=null,chapterPosition=null,scope='all',fromDeskShelf=false){
 if(!live||live.admin)return;
 if(typeof deskEnabled==='function'&&deskEnabled()){
  if(document.querySelector('dialog[open] .desk-notification-panel')){
   if(!await deskLeave())return;
   deskDismissMatching('.desk-notification-panel')
  }
  if(!fromDeskShelf)deskReaderQueue=null
 }
 const seq=discoverState.seq=(discoverState.seq||0)+1;
 if(publicationId!==null||scope!==discoverState.scope){discoverState.genre='All';discoverState.query=''}
 discoverState.scope=publicationId!==null?'all':['following','bookshelf'].includes(scope)?scope:'all';
 discoverState.towerCollection='all';
 if(typeof deskPlusReset==='function')deskPlusReset(true);
 discoverState.book=null;discoverState.gems=[];discoverState.shelfOffsets=[];discoverBooks.splice(discoverSampleCount);discoverState.libraryStatus='Loading publications…';draw('discover');(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0));
 try{
  const result=await studioApi(discoverState.scope==='bookshelf'?'bookshelf':discoverState.scope==='following'?'following':'library');if(seq!==discoverState.seq)return;
  if(discoverState.scope==='bookshelf'&&typeof result.plus==='boolean'){const changed=live.plus!==result.plus||live.plusShelf!==result.plusShelf;live.plus=result.plus;live.academy=result.academy;live.plusShelf=result.plusShelf;if(changed&&mode==='discover'&&discoverState.book===null&&typeof deskEnabled==='function'&&deskEnabled())draw('discover')}
  discoverState.gems=Array.isArray(result.hiddenGems)?result.hiddenGems.filter(Number.isSafeInteger):[];
  if(publicationId!==null&&!result.works.some(w=>w.id===publicationId)){const single=await studioApi('publication',{id:publicationId});if(seq!==discoverState.seq)return;result.works.push(...single.works);result.reading={...result.reading,...single.reading}}
  for(const w of result.works){if(!studioGenres.includes(w.genre)||!studioThemes.some(t=>t[0]===w.theme))continue;discoverBooks.push({...w,reading:result.reading?.[w.id]||null,real:true,symbol:studioThemes.find(t=>t[0]===w.theme)?.[2]||'✦'})}
  discoverState.libraryStatus='';
  if(publicationId!==null&&mode==='discover'){
   const idx=discoverBooks.findIndex(w=>w.real&&w.id===publicationId);
   if(idx>=0){await discoverRead(idx,chapterPosition)}
   else discoverState.libraryStatus='This publication is no longer available.'
  }
 }catch(e){if(seq===discoverState.seq)discoverState.libraryStatus='Publications unavailable: '+e.message}
 finally{if(seq===discoverState.seq&&mode==='discover'&&discoverState.book===null){discoverRefreshResults();const status=document.getElementById('dc-library-status');if(status)status.textContent=discoverState.libraryStatus}}
}
function openBookshelf(){return openDiscover(null,null,'bookshelf')}
const studioCoverUrl=w=>'/api/studio-cover/'+Number(w.id)+'.png?v='+Number(w.revision||0);
function discoverCover(b){if(b.coverTemplate&&typeof studioTemplateCover==='function')return studioTemplateCover(b.coverTemplate,b.title,b.author);if(!b.real&&b.sampleCover)return '<div class="dc-cover dc-upload" aria-hidden="true"><img src="'+cwE(b.sampleCover)+'" alt="" loading="lazy" decoding="async"></div>';if(b.hasCover&&Number.isSafeInteger(b.id)&&b.id>0)return '<div class="dc-cover dc-upload" aria-hidden="true"><img src="'+studioCoverUrl(b)+'" alt="" loading="lazy" decoding="async"></div>';return '<div class="dc-cover dc-'+b.theme+'" aria-hidden="true"><span class=dc-cover-symbol>'+cwE(b.symbol)+'</span><span class=dc-cover-title style="--cover-title-size:'+((b.title||'').length<=12?18:(b.title||'').length<=25?15:(b.title||'').length<=45?12:10)+'cqi">'+cwE(b.title)+'</span><span class=dc-cover-author>'+cwE(b.author)+'</span></div>'}
// Classification uses published chapters only, or 1,000 words in a standalone piece.
function discoverWordCount(b){return (String(b.body||'').trim().match(/\S+/gu)||[]).length}
function discoverIsBook(b){return (b.chapterCount||1)>1||discoverWordCount(b)>=1000}
function discoverBookLength(b){return (b.chapterCount||1)>1?b.chapterCount+' chapters':discoverWordCount(b).toLocaleString('en-AU')+' words'}
function discoverCard(b,featured=false){
 const i=discoverBooks.indexOf(b),r=b.reading,shelf=discoverState.scope==='bookshelf',isBook=discoverIsBook(b);
 const card='<button type=button class=dc-book title="'+cwE(b.title)+'" aria-label="'+cwE('Read '+b.title+' by '+b.author)+'" onclick="discoverRead('+i+')">'+discoverCover(b)+'<span class=dc-card-info><span class=dc-card-title>'+cwE(b.title)+'</span><span class=dc-card-author>'+cwE(b.author)+'</span><small>'+cwE(b.genre)+(!b.real?' · Sample':b.staff?' · Staff':'')+(isBook?' · '+cwE(discoverBookLength(b)):'')+'</small>'+(featured&&typeof b.body==='string'?'<span class=dc-excerpt>'+cwE(b.body.split('\n\n')[0].slice(0,180))+'</span>':'')+(shelf&&r?.started?'<span class=dc-reading-note>'+cwE(r.finished?'Finished reading':r.newChapter?'New chapter available':'Continue · Chapter '+r.position+' of '+r.latestPosition)+'</span>':'')+'<span class=dc-read>'+(shelf&&r?.started&&!r.finished?'Continue reading →':'Read →')+'</span></span></button>'
 if(!b.real||!r)return card
 const label=(r.saved?'Remove bookmark for ':'Save to bookshelf: ')+b.title;
 return '<div class=dc-book-wrap>'+card+'<div class=dc-card-actions><button type=button class=dc-save-book aria-pressed="'+!!r.saved+'" aria-label="'+cwE(label)+'" title="'+cwE(label)+'" onclick="discoverChangeReading('+i+',\'reader-bookmark\',{enabled:'+(!r.saved)+'})"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg></button>'+(shelf?'<button type=button class=dc-remove-book aria-label="Remove '+cwE(b.title)+' from bookshelf" title="Remove from bookshelf" onclick="discoverRemoveBook('+i+')">×</button>':'')+'</div></div>'
}
function discoverShelf(title,books,highlight=false){return books.length?'<section class="dc-shelf'+(highlight?' dc-featured':'')+'"><h2>'+cwE(title)+'</h2><div class=dc-books>'+books.map(b=>discoverCard(b,highlight)).join('')+'</div></section>':''}
function discoverBrowseShelf(title,books,key,empty=''){
 if(!books.length&&!empty)return '';
 return '<section class="dc-shelf dc-scroll-shelf"><div class=dc-shelf-heading><h2>'+cwE(title)+'</h2>'+(books.length>1?'<div class=dc-shelf-arrows hidden><button type=button aria-label="Previous '+key+'" onclick="discoverScrollShelf(\''+key+'\',-1)">‹</button><button type=button aria-label="More '+key+'" onclick="discoverScrollShelf(\''+key+'\',1)">›</button></div>':'')+'</div>'+(books.length?'<div id="dc-shelf-'+key+'" class=dc-books tabindex=0 role=region aria-label="'+cwE(title)+'" onscroll="discoverSyncShelfControls()">'+books.map(b=>discoverCard(b)).join('')+'</div>':'<p class=dc-shelf-empty>'+cwE(empty)+'</p>')+'</section>'
}
function discoverSyncShelfControls(){
 document.querySelectorAll('#dc-root .dc-scroll-shelf').forEach(shelf=>{
  const track=shelf.querySelector('.dc-books'),arrows=shelf.querySelector('.dc-shelf-arrows');
  if(!track||!arrows)return;
  const max=track.scrollWidth-track.clientWidth,buttons=arrows.querySelectorAll('button');
  if(buttons.length!==2)return;
  arrows.hidden=max<=2;
  buttons[0].disabled=track.scrollLeft<=2;buttons[1].disabled=track.scrollLeft>=max-2
 })
}
function discoverScrollShelf(key,delta){
 const track=document.getElementById('dc-shelf-'+key);if(!track)return;
 track.scrollBy({left:delta*Math.max(110,track.clientWidth-120),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
}
function discoverMatches(){const query=discoverState.query.trim().toLocaleLowerCase();return discoverBooks.filter(b=>(discoverState.scope==='all'||b.real)&&(discoverState.scope!=='bookshelf'||b.reading?.listed)&&(discoverState.genre==='All'||discoverState.genre===b.genre)&&(!query||[b.title,b.author,b.genre].some(s=>s.toLocaleLowerCase().includes(query))))}
function discoverResults(){
 const list=discoverMatches();
 if(discoverState.scope!=='bookshelf'&&typeof deskEnabled==='function'&&deskEnabled())return deskDiscoverResults(list);
 if(discoverState.scope==='bookshelf'&&typeof deskPlusAvailable==='function'&&deskPlusAvailable())return deskPlusShelfResults(list);
 if(discoverState.scope==='bookshelf')return list.length?discoverShelf('Continue reading',list.filter(b=>b.reading.started&&!b.reading.finished))+discoverShelf('Want to read',list.filter(b=>!b.reading.started))+discoverShelf('Finished reading',list.filter(b=>b.reading.finished)):(discoverState.query.trim()||discoverState.genre!=='All'?'<p class=dc-empty>No matching saved books.</p>':'<section class=dc-empty><h2>Your bookshelf is empty</h2><p>Save a book in Discover or start reading one to add it here.</p><button type=button onclick="openDiscover()">Browse Discover</button></section>')
 if(discoverState.scope==='following')return list.length?discoverShelf('Authors you follow',list):'<p class=dc-empty>No matching publications from followed authors. Follow writers in Discover to build your reading list.</p>';
 if(discoverState.query.trim()||discoverState.genre!=='All')return '<p class=dc-result-count role=status>'+list.length+' publication'+(list.length===1?'':'s')+' found</p>'+(list.length?discoverBrowseShelf('Browse books',list.filter(discoverIsBook),'books')+discoverBrowseShelf('Browse stories',list.filter(b=>!discoverIsBook(b)),'stories'):'<p class=dc-empty>No matching publications. Try a different title, author or genre.</p>');
 const selected=list.filter(b=>b.real&&b.featured),featured=selected.length?selected:list.filter(b=>!b.real&&b.featured),
  gems=discoverState.gems.map(id=>list.find(b=>b.real&&b.id===id&&!b.featured)).filter(Boolean),
  featuredSet=new Set([...featured,...gems]),browse=list.filter(b=>b.real&&!featuredSet.has(b)).concat(list.filter(b=>!b.real&&!featuredSet.has(b)));
 return discoverShelf('Featured stories',featured,true)+
  discoverBrowseShelf('Browse books',list.filter(discoverIsBook),'books','No books published yet.')+
  discoverBrowseShelf('Browse stories',browse.filter(b=>!discoverIsBook(b)),'stories')+
  discoverShelf('Hidden Gems',gems,true)
}
function discoverSurprise(){const list=discoverMatches().filter(b=>b.real);if(!list.length){const status=document.getElementById('dc-library-status');if(status)status.textContent='No matching publications yet.';return}discoverRead(discoverBooks.indexOf(list[Math.floor(Math.random()*list.length)]))}
function discoverFilter(genre){if(!['All',...discoverBooks.map(b=>b.genre)].includes(genre))return;discoverState.genre=genre;const genreSelect=document.getElementById('desk-plus-genre');if(genreSelect)genreSelect.value=genre;if(typeof deskPlusReset==='function')deskPlusReset();document.querySelectorAll('#dc-root [data-dc-genre]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dcGenre===genre)));discoverRefreshResults()}
function discoverSearch(value){discoverState.query=value;if(typeof deskPlusReset==='function')deskPlusReset();discoverRefreshResults()}
function discoverShelfOffsets(){return [...document.querySelectorAll('#dc-root .dc-scroll-shelf .dc-books')].map(track=>[track.id,track.scrollLeft])}
function discoverRestoreShelfOffsets(offsets){for(const [id,left] of offsets||[]){const track=document.getElementById(id);if(track)track.scrollLeft=left}discoverSyncShelfControls()}
function discoverRefreshResults(preserveScroll=false){const el=document.getElementById('dc-results');if(el){const offsets=preserveScroll?discoverShelfOffsets():[];el.innerHTML=discoverResults();discoverRestoreShelfOffsets(offsets)}}
async function discoverRead(i,position=null){
 const b=discoverBooks[i];if(!b)return;if(discoverState.book===null)discoverState.shelfOffsets=discoverShelfOffsets();discoverState.book=i;
 if(b.real){b.readerLoading=true;b.readerError='';b.readerChapters=null;b.readerIndex=0;b.readerFeedbackStatus=''}
 draw('discover');(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0));document.getElementById('dc-reader-title')?.focus({preventScroll:true});
 if(!b.real)return;
 try{
  const r=await studioApi('read-chapters',{id:b.id});b.readerChapters=r.chapters;
  const requested=position??(b.reading?.newChapter?Math.min(b.reading.position+1,b.reading.latestPosition):b.reading?.position||1)
  b.readerIndex=Math.max(0,r.chapters.findIndex(c=>c.position===requested))
  if(b.reading?.canInteract){
   try{const x=await studioApi('reader-open',{id:b.id,position:r.chapters[b.readerIndex].position});b.reading=x.reading}catch(e){b.readerFeedbackStatus='Reading position could not be saved: '+e.message}
  }
 }catch(e){b.readerError=e.message}
 finally{b.readerLoading=false;if(mode==='discover'&&discoverState.book===i&&discoverBooks[i]===b)draw('discover')}
}
async function discoverChooseChapter(i,n){
 const b=discoverBooks[i];if(discoverState.book!==i||!b?.readerChapters?.[n]||b.readerBusy)return;b.readerIndex=n;
 draw('discover');document.getElementById('dc-reader-title')?.focus({preventScroll:true});(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))
 if(b.reading?.canInteract)await discoverChangeReading(i,'reader-open',{position:b.readerChapters[n].position},false)
}
async function discoverChangeReading(i,action,extra={},redraw=true){
 const b=discoverBooks[i];if(!b?.real||!b.reading||(!b.reading.canInteract&&!['reader-bookmark','reader-remove'].includes(action))||b.readerBusy)return;b.readerBusy=true
 try{
  const result=await studioApi(action,{id:b.id,...extra});b.reading=result.reading;
  b.readerFeedbackStatus=action==='reader-feedback'?'Your encouragement is saved.':action==='reader-finish'?(extra.enabled?'Marked as finished.':'Marked as currently reading.'):action==='reader-bookmark'?(extra.enabled?'Saved to your bookshelf.':'Bookmark removed.'):action==='reader-remove'?'Removed from your bookshelf.':''
 }catch(e){b.readerFeedbackStatus=e.message}
 finally{
  b.readerBusy=false;
  if(mode==='discover'&&discoverBooks[i]===b){
   if(discoverState.book===i){if(redraw)draw('discover');else{const status=document.getElementById('dc-feedback-status');if(status)status.textContent=b.readerFeedbackStatus||''}}
   else if(discoverState.book===null){discoverRefreshResults(true);const status=document.getElementById('dc-library-status');if(status)status.textContent=b.readerFeedbackStatus||''}
  }
 }
}
function discoverRemoveBook(i){if(confirm('Remove this book from your bookshelf? Your encouragement will stay with the author.'))discoverChangeReading(i,'reader-remove')}
function discoverChapterBody(b,i){
 if(b.readerLoading)return '<p role=status>Loading writing…</p>';
 if(b.readerError)return '<p role=alert>'+cwE(b.readerError)+'</p>';
 const list=b.readerChapters||[{body:b.body,position:1,title:''}],n=b.readerIndex||0,c=list[n]||list[0];
 const navigation=list.length>1?'<div class=dc-chapter-nav><button type=button onclick="discoverChooseChapter('+i+','+(n-1)+')" '+(n===0?'disabled':'')+'>← Previous</button><label><span class=dc-chapter-label>Chapter</span><select aria-label="Choose chapter" onchange="discoverChooseChapter('+i+',Number(this.value))">'+list.map((x,j)=>'<option value="'+j+'" '+(j===n?'selected':'')+'>'+cwE(chapterLabel(x.position,x.title))+'</option>').join('')+'</select></label><button type=button onclick="discoverChooseChapter('+i+','+(n+1)+')" '+(n===list.length-1?'disabled':'')+'>Next →</button></div>':'';
 return navigation+'<div class=dc-story>'+((list.length>1&&c.title)?'<h2>'+cwE(c.title)+'</h2>':'')+c.body.split('\n\n').map(p=>'<p>'+cwE(p)+'</p>').join('')+'</div>'+(list.length>1&&n<list.length-1?'<button type=button class=dc-next-chapter onclick="discoverChooseChapter('+i+','+(n+1)+')">Next chapter →</button>':'')
}
function discoverBack(){const prev=discoverState.book;discoverState.book=null;draw('discover');discoverRestoreShelfOffsets(discoverState.shelfOffsets);if(prev!==null)document.querySelector('#dc-root .dc-book[onclick="discoverRead('+prev+')"]')?.focus({preventScroll:true});(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))}
function discoverFeedback(i){if(!discoverState.feedback.has(i))discoverState.feedback.set(i,{reactions:new Set(),message:null});return discoverState.feedback.get(i)}
function discoverReact(i,r){
 if(discoverState.book!==i||!discoverReactions[r])return;const b=discoverBooks[i];
 if(b.real){const chosen=new Set(b.reading?.reactions||[]);if(chosen.has(r))chosen.delete(r);else chosen.add(r);return discoverChangeReading(i,'reader-feedback',{reactions:[...chosen],message:b.reading?.message??null})}
 const f=discoverFeedback(i);if(f.reactions.has(r))f.reactions.delete(r);else f.reactions.add(r);document.querySelectorAll('#dc-root [data-dc-reaction]').forEach(b=>b.setAttribute('aria-pressed',String(f.reactions.has(Number(b.dataset.dcReaction)))));document.getElementById('dc-feedback-status').textContent='Demo reaction updated.'
}
function discoverEncourage(i,j){
 if(discoverState.book!==i||!discoverMessages[j])return;const b=discoverBooks[i];
 if(b.real)return discoverChangeReading(i,'reader-feedback',{reactions:b.reading?.reactions||[],message:b.reading?.message===j?null:j})
 const f=discoverFeedback(i);f.message=f.message===j?null:j;document.querySelectorAll('#dc-root [data-dc-message]').forEach(b=>b.setAttribute('aria-pressed',String(f.message===Number(b.dataset.dcMessage))));document.getElementById('dc-feedback-status').textContent=f.message===null?'Encouragement cleared.':'Demo encouragement selected. It has not been sent.'
}
function discoverFeedbackPanel(i,b){
 const f=b.real?{reactions:new Set(b.reading?.reactions||[]),message:b.reading?.message}:discoverFeedback(i);
 return '<section class=dc-feedback><h2>What did you think?</h2><div class=dc-reactions>'+discoverReactions.map(([emoji,label],r)=>'<button type=button data-dc-reaction="'+r+'" aria-pressed="'+f.reactions.has(r)+'" onclick="discoverReact('+i+','+r+')"><span>'+emoji+'</span>'+cwE(label)+'</button>').join('')+'</div><h3>Encourage the author</h3><div class=dc-messages>'+discoverMessages.map((msg,j)=>'<button type=button data-dc-message="'+j+'" aria-pressed="'+(f.message===j)+'" onclick="discoverEncourage('+i+','+j+')">'+cwE(msg)+'</button>').join('')+'</div><p id=dc-feedback-status role=status>'+cwE(b.real?(b.readerFeedbackStatus||'The author can see your encouragement, but not who sent it.'):'Preview only — reactions and encouragement are not sent or shared.')+'</p></section>'
}
function discoverReader(i){
 const b=discoverBooks[i],r=b.reading;
 let back='<button class=dc-back onclick="discoverBack()">← '+(discoverState.scope==='bookshelf'?'My Bookshelf':'Discover')+'</button>';
 if(typeof deskEnabled==='function'&&deskEnabled())back=deskReaderToolbar(i,back);
 if(b.real){
 const current=b.readerChapters?.[b.readerIndex||0],latest=current&&current.position===b.readerChapters.at(-1).position;
 const bookmark=r&&!b.readerLoading&&!b.readerError?'<button type=button class="dc-save-book dc-reader-bookmark" aria-pressed="'+r.saved+'" onclick="discoverChangeReading('+i+',\'reader-bookmark\',{enabled:'+(!r.saved)+'})">'+(r.saved?'✓ Saved to bookshelf':'Save to bookshelf')+'</button>':'';
 const tools=r?.canInteract&&!b.readerLoading&&!b.readerError&&r.started&&(latest||r.finished)?'<div class=dc-reader-tools><button type=button onclick="discoverChangeReading('+i+',\'reader-finish\',{enabled:'+(!r.finished)+',position:'+Number(current?.position||1)+'})">'+(r.finished?'Mark as reading':'Mark finished reading')+'</button></div>':'';
 return back+'<article class=dc-reader><div class=dc-reader-head>'+discoverCover(b)+'<div><small>'+cwE(b.genre)+(b.staff?' · Staff publication':' · Student publication')+'</small><h1 id=dc-reader-title tabindex=-1>'+cwE(b.title)+'</h1><p>By '+cwE(b.author)+'</p></div><div class=dc-reader-side>'+(b.staff?'':'<button type=button class=author-meet onclick="discoverAuthor('+i+')" aria-label="Meet the author">'+authorPortrait(b.avatar,b.author)+'<span>Meet the author</span></button>')+bookmark+'</div></div>'+tools+discoverChapterBody(b,i)+(!b.staff&&r?.canInteract&&!b.readerLoading&&!b.readerError&&r.started?discoverFeedbackPanel(i,b):b.readerFeedbackStatus?'<p role=status>'+cwE(b.readerFeedbackStatus)+'</p>':'')+'</article>'
 }
 return back+'<article class=dc-reader><div class=dc-reader-head>'+discoverCover(b)+'<div><small>'+cwE(b.genre)+' · Sample publication</small><h1 id=dc-reader-title tabindex=-1>'+cwE(b.title)+'</h1><p>By '+cwE(b.author)+'</p></div></div><div class=dc-story>'+b.body.split('\n\n').map(p=>'<p>'+cwE(p)+'</p>').join('')+'</div>'+discoverFeedbackPanel(i,b)+'</article>'
}
function renderDiscover(){
 const genres=['All',...new Set(discoverBooks.map(b=>b.genre))],shelf=discoverState.scope==='bookshelf',deskShelf=shelf&&typeof deskEnabled==='function'&&deskEnabled(),plusShelf=deskShelf&&deskPlusAvailable();
 if(discoverState.book!==null)return '<div id=dc-root>'+discoverReader(discoverState.book)+'</div>';
 if(!shelf&&typeof deskEnabled==='function'&&deskEnabled())return deskDiscoverView(genres);
 if(plusShelf)return '<div id=dc-root class="dc-browse dc-plus-browse"><div class=dc-browse-header><h1>My Bookshelf</h1>'+deskPlusStylesButton()+'<div class=dc-follow-tabs><button type=button aria-pressed=true onclick="openBookshelf()">My Bookshelf</button><button type=button aria-pressed=false onclick="openDiscover(null,null,\'all\')">All publications</button><button type=button aria-pressed=false onclick="openDiscover(null,null,\'following\')">Following</button></div></div><div class=dc-controls><input id=dc-search type=search aria-label="Search publications" placeholder="Search books…" value="'+cwE(discoverState.query)+'" oninput="discoverSearch(this.value)"><div class=dc-genres><select id=desk-plus-genre aria-label="Filter by genre" onchange="discoverFilter(this.value)">'+genres.map(g=>'<option value="'+cwE(g)+'" '+(discoverState.genre===g?'selected':'')+'>'+cwE(g==='All'?'All genres':g)+'</option>').join('')+'</select></div></div><p class=dc-preview id=dc-library-status role=status>'+cwE(discoverState.libraryStatus||'')+'</p><div id=dc-results>'+discoverResults()+'</div></div>';

 return '<div id=dc-root class="dc-browse"><div class=dc-browse-header><h1>'+(shelf?'My Bookshelf':'Discover')+'</h1><div class=dc-follow-tabs><button type=button aria-pressed="'+(discoverState.scope==='all')+'" onclick="openDiscover(null,null,\'all\')">All publications</button><button type=button aria-pressed="'+(discoverState.scope==='following')+'" onclick="openDiscover(null,null,\'following\')">Following</button><button type=button aria-pressed="'+shelf+'" onclick="openBookshelf()">My Bookshelf</button>'+(!shelf?'<button type=button onclick="discoverSurprise()">Surprise me</button>':deskShelf?deskPlusStylesButton():'')+'</div></div><div class=dc-controls><input id=dc-search type=search aria-label="Search publications" placeholder="Search titles, authors or genres…" value="'+cwE(discoverState.query)+'" oninput="discoverSearch(this.value)"><div class=dc-genres aria-label="Filter by genre">'+genres.map(g=>'<button type=button data-dc-genre="'+cwE(g)+'" aria-pressed="'+(discoverState.genre===g)+'" onclick="discoverFilter(this.dataset.dcGenre)">'+cwE(g)+'</button>').join('')+'</div></div><p class=dc-preview id=dc-library-status role=status>'+cwE(discoverState.libraryStatus||'')+'</p><div id=dc-results>'+discoverResults()+'</div>'+(!shelf?'<p class=dc-preview>Student publications are teacher-approved. Sample publications are fictional.</p>':'')+'</div>'
}

const DISCOVER_CSS="#student-shell-nav .dc-menu-icon{display:grid;place-items:center;font-size:25px;line-height:1}\n#dc-root{display:grid;gap:21px;max-width:1400px;margin:auto;color:#102447;min-width:0}\n#dc-root button:focus-visible,#dc-root input:focus-visible{outline:3px solid #2d8cf2;outline-offset:3px}\n#dc-root .dc-hero{position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;min-height:175px;border-radius:21px;padding:26px 35px;color:white;background:radial-gradient(ellipse at 95% 0%,#0ab5ee66,transparent 55%),linear-gradient(115deg,#092c72,#145fc4 70%,#1389d8);box-shadow:0 6px 20px #174a961c}\n#dc-root .dc-hero h1{font-size:clamp(32px,4vw,52px);letter-spacing:-1.8px;margin:0}\n#dc-root .dc-hero p{font-size:clamp(17px,2vw,24px);margin:8px 0 0;color:#d8edff}\n#dc-root .dc-hero-decoration{position:absolute;right:6%;font-size:clamp(100px,20vw,240px);color:#b9eaff44;z-index:-1;text-shadow:0 0 40px #70e8ff88;transform:rotate(12deg)}\n#dc-root .dc-preview{margin:0;color:#52658a;font-size:13px}\n#dc-root .dc-controls{display:grid;gap:12px}\n#dc-root .dc-controls input{width:min(100%,480px);cursor:text;background:white;border:1px solid #c7d9ee}\n#dc-root .dc-genres,#dc-root .dc-messages{display:flex;gap:8px;flex-wrap:wrap}\n#dc-root .dc-genres button,#dc-root .dc-messages button{font-size:13px;padding:9px 14px;border-radius:20px;border-color:#cbd9ed}\n#dc-root button[aria-pressed=true]{background:#135bc6;color:#fff;border-color:#135bc6}\n#dc-root #dc-results{display:grid;gap:24px;min-width:0}\n#dc-root .dc-shelf h2{font-size:22px;margin:0 0 12px;letter-spacing:-.45px}\n#dc-root .dc-books{display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:15px;align-items:stretch}\n#dc-root .dc-book{text-align:left;padding:0;border:1px solid #dce5f1;border-radius:13px;overflow:hidden;background:white;box-shadow:0 4px 12px #1d437411;display:flex;flex-direction:column;min-width:0;transition:transform .15s,box-shadow .15s}\n#dc-root .dc-book:hover{border-color:#8fb9ee;box-shadow:0 7px 18px #1d437422;transform:translateY(-2px)}\n#dc-root .dc-cover{position:relative;isolation:isolate;overflow:hidden;aspect-ratio:4/5;width:100%;display:flex;flex-direction:column;justify-content:space-between;padding:14px 13px 15px 19px;color:white;text-shadow:0 2px 6px #0006;background:radial-gradient(ellipse at 75% 15%,var(--dc-accent),transparent 68%),linear-gradient(135deg,var(--dc-light),var(--dc-dark));box-shadow:inset 5px 0 0 #0003}\n#dc-root .dc-cover:before{content:\"\";position:absolute;inset:9px;border:1px solid #ffffff35;pointer-events:none;z-index:-1}\n#dc-root .dc-cover-symbol{font-size:clamp(40px,7vw,85px);line-height:1;align-self:center;color:#ffffffe0;text-shadow:0 0 20px var(--dc-accent)}\n#dc-root .dc-cover-title{font:700 clamp(19px,2.25vw,33px)/1.03 Georgia,serif;overflow-wrap:anywhere;text-wrap:balance}\n#dc-root .dc-cover-author{font-size:10px;letter-spacing:.8px;text-transform:uppercase;color:#ffffffd9}\n#dc-root .dc-midnight{--dc-accent:#4282d7;--dc-light:#193362;--dc-dark:#07152c}\n#dc-root .dc-forest{--dc-accent:#9bca66;--dc-light:#28665c;--dc-dark:#102b34}\n#dc-root .dc-sun{--dc-accent:#ffcf77;--dc-light:#b86b22;--dc-dark:#713312}\n#dc-root .dc-ocean{--dc-accent:#67d9dd;--dc-light:#1c7090;--dc-dark:#123d71}\n#dc-root .dc-berry{--dc-accent:#f99cc1;--dc-light:#a84a77;--dc-dark:#4f224e}\n#dc-root .dc-dusk{--dc-accent:#e1b5f2;--dc-light:#8562a7;--dc-dark:#39295f}\n#dc-root .dc-violet{--dc-accent:#8e83f8;--dc-light:#4b3e8e;--dc-dark:#201744}\n#dc-root .dc-ember{--dc-accent:#f4a064;--dc-light:#a74b44;--dc-dark:#572b44}\n#dc-root .dc-upload{padding:0;background:#f4f7fc;box-shadow:none}#dc-root .dc-upload:before{display:none}#dc-root .dc-upload img{width:100%;height:100%;object-fit:contain;display:block}#dc-root .dc-reader-head .dc-upload{padding:0}\n#dc-root .dc-storm{--dc-accent:#a7c4e8;--dc-light:#455c7d;--dc-dark:#182238}\n#dc-root .dc-rose{--dc-accent:#efb5c4;--dc-light:#914a64;--dc-dark:#411e3c}\n#dc-root .dc-gold{--dc-accent:#e3bc61;--dc-light:#775a27;--dc-dark:#302216}\n#dc-root .dc-glacier{--dc-accent:#b6efff;--dc-light:#367b9e;--dc-dark:#14364f}\n#dc-root .dc-space{--dc-accent:#ab85ef;--dc-light:#443773;--dc-dark:#11152b}\n#dc-root .dc-desert{--dc-accent:#eec18b;--dc-light:#a75e36;--dc-dark:#512c25}\n#dc-root .dc-jungle{--dc-accent:#a6d67b;--dc-light:#2e6944;--dc-dark:#132c25}\n#dc-root .dc-noir{--dc-accent:#aeb6c3;--dc-light:#414551;--dc-dark:#14161c}\n#dc-root .dc-coral{--dc-accent:#ffbdad;--dc-light:#c1636d;--dc-dark:#733447}\n#dc-root .dc-electric{--dc-accent:#77e8f0;--dc-light:#2862ad;--dc-dark:#18266a}\n#dc-root .dc-lavender{--dc-accent:#e5c1ff;--dc-light:#8965b5;--dc-dark:#45365e}\n#dc-root .dc-crimson{--dc-accent:#f19494;--dc-light:#a8324b;--dc-dark:#451426}\n#dc-root .dc-teal{--dc-accent:#64e3c9;--dc-light:#238681;--dc-dark:#164854}\n#dc-root .dc-copper{--dc-accent:#f5bc88;--dc-light:#a75533;--dc-dark:#4a3028}\n#dc-root .dc-slate{--dc-accent:#a6b7cd;--dc-light:#586880;--dc-dark:#252e43}\n#dc-root .dc-verdant{--dc-accent:#d1dd89;--dc-light:#6e8441;--dc-dark:#354222}\n#dc-root .dc-card-info{display:grid;gap:5px;padding:12px;min-width:0}\n#dc-root .dc-card-title{font-size:15px;font-weight:750;line-height:1.25}\n#dc-root .dc-card-info small{font-size:12px;line-height:1.3}\n#dc-root .dc-back{justify-self:start;background:white}\n#dc-root .dc-reader{background:white;border:1px solid #cfdef1;border-radius:20px;max-width:800px;width:100%;margin:auto;padding:clamp(18px,3vw,38px);box-shadow:0 4px 20px #1d437411}\n#dc-root .dc-reader-head{display:flex;gap:25px;align-items:center;border-bottom:1px solid #e2eaf5;padding-bottom:24px}\n#dc-root .dc-reader-head .dc-cover{width:120px;flex:0 0 120px;border-radius:6px;padding:10px 12px}\n#dc-root .dc-reader-head .dc-cover-symbol{font-size:36px}\n#dc-root .dc-reader-head .dc-cover-title{font-size:16px}\n#dc-root .dc-reader-head .dc-cover-author{font-size:8px}\n#dc-root .dc-reader h1{font-size:clamp(25px,4vw,42px);margin:8px 0;line-height:1.1}\n#dc-root .dc-reader-head p{margin:0;color:#52658a}\n#dc-root .dc-story{font:19px/1.85 Georgia,serif;color:#23354c;padding:12px 0;white-space:pre-line;overflow-wrap:anywhere}\n#dc-root .dc-story p{margin:17px 0}\n#dc-root .dc-feedback{border-top:1px solid #deebfa;padding-top:18px}\n#dc-root .dc-feedback h2{font-size:21px}\n#dc-root .dc-feedback h3{font-size:16px;margin:22px 0 10px}\n#dc-root .dc-reactions{display:grid;grid-template-columns:repeat(auto-fit,minmax(85px,1fr));gap:8px;margin-top:12px}\n#dc-root .dc-reactions button{display:grid;gap:4px;place-items:center;font-size:11px;padding:10px 5px;min-height:66px}\n#dc-root .dc-reactions span{font-size:23px}\n#dc-root #dc-feedback-status,#dc-root .dc-result-count{font-size:13px;color:#52658a}\n#dc-root .dc-empty{background:#fff;padding:20px;border-radius:12px}\n@media(max-width:650px){#student-shell-nav nav{overflow-x:auto;justify-content:flex-start!important}#student-shell-nav nav .ss-nav-button{flex:0 0 68px;min-width:68px}#dc-root .dc-books{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}#dc-root .dc-hero{padding:22px;min-height:145px}#dc-root .dc-card-info{padding:9px}#dc-root .dc-reader-head{gap:14px}#dc-root .dc-reader-head .dc-cover{width:90px;flex-basis:90px}#dc-root .dc-reader-head .dc-cover-title{font-size:12px}#dc-root .dc-story{font-size:17px}}\n@media(prefers-reduced-motion:reduce){#dc-root .dc-book{transition:none}}\n\n#dc-root .dc-read{color:#1b60b8;font-size:12px;font-weight:750;margin-top:3px}#dc-root .dc-excerpt{color:#435675;font-size:14px;font-weight:500;line-height:1.55} @media(min-width:700px){#dc-root .dc-featured .dc-books{grid-template-columns:repeat(2,minmax(0,1fr))}#dc-root .dc-featured .dc-book{flex-direction:row;align-items:stretch}#dc-root .dc-featured .dc-cover{flex:0 0 136px;width:136px;min-height:175px}#dc-root .dc-featured .dc-cover-title{font-size:21px}#dc-root .dc-featured .dc-cover-symbol{font-size:45px}#dc-root .dc-featured .dc-card-info{align-content:center;padding:18px}#dc-root .dc-featured .dc-card-title{font-size:19px}}";


// My Studio. Writing and publication state are stored by the authenticated Studio API.
const studioGenres=['Adventure','Fantasy','Mystery','Humour','Poetry','Persuasive','Science fiction','Other'];
const studioThemes=[['midnight','Midnight','☾'],['forest','Forest','✦'],['sun','Golden','!'],['ocean','Ocean','◇'],['berry','Berry','⚙'],['dusk','Dusk','❋'],['violet','Violet','Ⅶ'],['ember','Ember','✺'],["storm","Storm","ϟ"],["rose","Rose","✿"],["gold","Gilded","♛"],["glacier","Glacier","❄"],["space","Galaxy","✧"],["desert","Desert","△"],["jungle","Jungle","❋"],["noir","Noir","◐"],["coral","Coral","≈"],["electric","Electric","↯"],["lavender","Lavender","✾"],["crimson","Crimson","◆"],["teal","Lagoon","◈"],["copper","Copper","✦"],["slate","Slate","○"],["verdant","Meadow","✳"]];
const studioState={works:[],activity:null,alias:'',work:null,loading:false,error:'',status:'',dirty:false,conflict:false,timer:null,inflight:null,seq:0,acting:false,chapter:0,attempt:null,key:null,local:false,started:0,retries:0,coverChange:undefined,firstTitle:undefined};
// Original curated story-cover artwork; IDs are stable and stored, not duplicated per child.
const studioCoverSheets=[["Mystery","mystery",["The Forbidden Door","The Clock That Stopped","The Missing Lighthouse","The Library at Midnight","The Letter in the Floorboards","The House With No Windows","The Secret of Platform Nine","The Silent Suitcase","A Footprint in the Snow","The Vanishing Violin","The Map Under the Bed","The Key in the Rain","The Last Train Home","The Empty Portrait","The Mystery of Room 13","The Whispering Bell","The Case of the Silver Feather","The Unmarked Envelope","The Shadow in the Attic","The Hidden Staircase"]],["Fantasy","fantasy",["The Dragon in My Pocket","The Paper Kingdom","The Island Above the Clouds","The Moon’s Apprentice","The Forest of Lost Wishes","The Girl Who Spoke to Stars","The Crown of Thorns and Gold","The Last Spell","The Secret of the Glass Castle","The River That Ran Backwards","The Fox and the Silver Moon","The Castle on the Whale","The Forgotten Garden","The Little Giant","The Mountain That Walked","The Wish Collector","The Lantern of Dreams","The Enchanted Tailor","The City Beneath the Roots","When the Sky Turned Green"]],["Adventure","adventure",["The Edge of the Map","The Lost Valley","The River of Gold","Beyond the Last Mountain","Shipwrecked!","The Race Against the Storm","The Compass That Lied","The Treasure Beneath the Tide","The Wildest Road","Into the Blue","The Forgotten Expedition","The Secret Island","The Bridge to Nowhere","The Boy Who Followed the Wind","Escape from the Glacier","The Cave of Echoes","The Journey Home","The Desert of Hidden Cities","The Mountain of the Sun","The Wooden Submarine"]],["Science fiction","science",["The Last Human","A Postcard from Saturn","The Robot Who Dreamed","The Door to Tomorrow","The Girl Who Stole Gravity","The Other Earth","The Moon Station","The Timekeeper","The Planet with Two Suns","The Alien in the Garden Shed","The Signal from Nowhere","The City of Tomorrow","The Pocket Universe","The Midnight Rocket","The Day the Machines Slept","The Worst Superhero Ever","The Penguin Principal","My Teacher Is a Time Traveller","The Invisible Homework","The Great Biscuit Heist"]],["Humour","mixed",["The Day My Dog Became Mayor","The Great Sock Escape","The Duck Who Hated Water","The Lunchbox of Doom","How to Train Your Grandma","The Extremely Unlucky Wizard","The World’s Smallest Giant","The Homework-Eating Hamster","The Cat Who Ran the School","The Most Boring Adventure Ever","The Footsteps Upstairs","The Forgotten Doll","The House at the End of the Lane","The Mirror That Blinked","The Thing Under the Stairs","The Midnight Visitor","The Graveyard of Broken Toys","The Tree That Remembered","The Door That Knocked Back","The Fog That Followed Me"]]];
const studioCoverTemplates=studioCoverSheets.flatMap(([genre,sheet,titles],si)=>titles.map((title,i)=>({id:si*20+i+1,title,sheet,cell:i,genre:sheet==='science'&&i>=15?'Humour':sheet==='mixed'&&i>=10?'Spooky':genre})));
const studioTemplate=id=>studioCoverTemplates.find(c=>c.id===id);
const studioGallery={open:false,genre:'All'};
function studioTemplateCover(id,title,author='',review=false,gallery=false){
 const t=studioTemplate(id);if(!t)return '';
 const type=t.genre==='Science fiction'?'science':t.genre.toLowerCase(),index=t.cell;
 return '<div class="st-template-cover st-template-'+type+' st-template-type-'+(id%3)+(review?' st-template-review':'')+'"'+(review?'':' aria-hidden=true')+'><img '+(review?'id=st-review-cover ':'')+'src="/assets/writing-covers-'+t.sheet+'-v1.webp" alt="" '+(review?'':'loading=lazy ')+'style="left:-'+(index%4*100)+'%;top:-'+(Math.floor(index/4)*100)+'%"><span class=st-template-shade></span><span class="st-template-title'+(title.length>30?' st-template-long':'')+'">'+cwE(title||'Untitled')+'</span><span class=st-template-author>'+cwE(author)+'</span></div>'
}
function studioGalleryOpen(){if(studioState.loading||studioState.acting||studioState.work)return;studioGallery.open=true;studioGallery.genre='All';studioDraw();(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))}
function studioGalleryClose(){studioGallery.open=false;studioDraw();(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))}
function studioGalleryFilter(genre){if(!['All',...new Set(studioCoverTemplates.map(t=>t.genre))].includes(genre))return;studioGallery.genre=genre;studioDraw()}
function studioGalleryView(){
 const genres=['All','Mystery','Fantasy','Adventure','Science fiction','Humour','Spooky'],covers=studioCoverTemplates.filter(t=>studioGallery.genre==='All'||t.genre===studioGallery.genre);
 return '<div id=studio-root class=st-gallery><div class=st-gallery-head><button type=button onclick="studioGalleryClose()">← My Studio</button><h1>Your Story Awaits</h1><p>Choose a cover, then imagine the story behind it.</p></div><div class=st-gallery-filters aria-label="Filter book covers">'+genres.map(g=>'<button type=button data-genre="'+cwE(g)+'" aria-pressed="'+(studioGallery.genre===g)+'" onclick="studioGalleryFilter(this.dataset.genre)">'+cwE(g)+'</button>').join('')+'<span role=status>'+covers.length+' covers</span></div><div class=st-gallery-grid>'+covers.map(t=>'<button type=button class=st-gallery-book aria-label="'+cwE('Write '+t.title)+'" onclick="studioChooseCover('+t.id+')">'+studioTemplateCover(t.id,t.title,'',false,true)+'</button>').join('')+'</div></div>'
}
async function studioChooseCover(id){
 const t=studioTemplate(id);if(!t||studioState.loading||studioState.acting||studioState.work)return;
 studioGallery.open=false;await studioNew(t.genre==='Spooky'?'Mystery':t.genre);
 const w=studioState.work;if(!w)return;
 w.title=t.title;w.coverTemplate=t.id;w.hasCover=true;studioPanelState.cover=true;
 studioState.dirty=true;studioStatus('Unsaved story — click Save draft when ready.');studioDraw();(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0));document.getElementById('st-body')?.focus()
}
const studioApi=(action,data={})=>request('studio',{action,...data});
const studioWords=s=>(s.trim().match(/\S+/gu)||[]).length;
const studioLabel=s=>({draft:'Private draft',pending:'Awaiting review',published:'Published'}[s]||s);
const studioBook=w=>({id:w.id,revision:w.revision,hasCover:w.hasCover,coverTemplate:w.coverTemplate,title:w.title||'Untitled',author:studioState.alias,theme:w.theme,symbol:studioThemes.find(x=>x[0]===w.theme)?.[2]||'✦'});
function studioDraw(){if(mode==='studio')draw('studio')}
function studioStatus(message){studioState.status=message;const el=document.getElementById('studio-status');if(el)el.textContent=message}
const studioRecoveryPrefix=()=>live?.uid&&!live.admin?'scribblab-studio-v1:'+live.uid+':':'';
const studioUnique=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function studioResetRecovery(){studioState.key=null;studioState.attempt=null;studioState.local=false;studioState.started=0;studioState.retries=0;clearTimeout(studioState.timer)}
function studioResetEditor(){studioResetRecovery();studioState.coverChange=undefined;studioState.firstTitle=undefined}
function studioCurrentPayload(){const w=studioState.work,c=studioChapter();return c?{id:w.id,revision:w.revision,chapterId:c.id,chapterTitle:c.title,body:c.body,...(c.id===-1&&studioState.firstTitle!==undefined?{firstTitle:studioState.firstTitle}:{})}:{...studioPayload(w),...(studioState.coverChange!==undefined?{image:studioState.coverChange}:{})}}
const studioSaveAction=p=>p.id===0?'create':p.chapterId===-1?'chapter-create':p.chapterId?'chapter-save':'save';
function studioJournal(){
 const w=studioState.work,prefix=studioRecoveryPrefix(),snapshot=studioState.attempt;if(!w||!prefix||!snapshot)return false;
 try{if(!studioState.key)studioState.key=prefix+studioUnique();
 localStorage.setItem(studioState.key,JSON.stringify({payload:snapshot,attempt:snapshot,title:w.title||'Untitled',savedAt:Date.now(),genre:w.genre,theme:w.theme}));return studioState.local=true}catch{return studioState.local=false}
}
function studioClearJournal(){try{if(studioState.key)localStorage.removeItem(studioState.key)}catch{}studioResetRecovery()}
function studioRecoveryItems(){
 const prefix=studioRecoveryPrefix(),items=[];if(!prefix)return items;
 try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key?.startsWith(prefix))continue;try{const data=JSON.parse(localStorage.getItem(key));if(data?.payload&&typeof data.payload.body==='string'&&Number.isSafeInteger(data.payload.id))items.push({...data,key})}catch{}}}catch{}
 return items.sort((a,b)=>b.savedAt-a.savedAt)
}
let studioRecoveryShown=[];
function studioRecoveryPanel(){
 const items=studioRecoveryShown=studioRecoveryItems();
 return items.length?'<section class=st-recovery><h2>Writing to recover</h2><p>These copies are saved on this device, not necessarily on the server.</p>'+items.map((r,i)=>'<div class=st-recovery-row><div><b>'+cwE(r.title)+(r.payload.chapterId?' — '+cwE(r.payload.chapterTitle||'Chapter'):'')+'</b><small>'+new Date(r.savedAt).toLocaleString()+' · '+studioWords(r.payload.body)+' words</small></div><button onclick="studioRecover('+i+')">Recover</button><button onclick="studioDownloadRecovery('+i+')">Download</button><button onclick="studioDiscardRecovery('+i+')">Discard</button></div>').join('')+'</section>':''
}
function studioShownItem(i){const old=studioRecoveryShown[i],item=studioRecoveryItems().find(r=>r.key===old?.key);if(item&&item.savedAt!==old.savedAt){alert('This recovery copy has changed in another tab. Refresh My Studio before continuing.');studioDraw();return null}return item}
function studioDiscardRecovery(i){const item=studioShownItem(i);if(!item||!confirm('Discard this device recovery copy? Only the server-saved version, if any, will remain.'))return;try{localStorage.removeItem(item.key);studioDraw()}catch{alert('Could not remove the copy.')}}
function studioDownloadRecovery(i){const item=studioShownItem(i);if(item)studioDownloadText(item.title,[{title:item.payload.chapterTitle||'',body:item.payload.body}])}
async function studioRecover(i){
 const item=studioShownItem(i);if(!item||studioState.acting||!studioConfirmPrivacy('Recover and save'))return;const p=item.payload;studioState.acting=true;
 try{
  let result;
  // Replay confirmed attempts exactly; a lost response must not create a second book.
  if(item.attempt){try{result=await studioApi(studioSaveAction(item.attempt),item.attempt)}catch(e){if(e.status!==404&&e.status!==409)throw e}}
  // Older device journals may contain newer writing than their recorded attempt.
  // Keep that writing instead of discarding it after the earlier attempt replays.
  if(result&&Object.keys(p).some(k=>!['saveId','acknowledged'].includes(k)&&p[k]!==item.attempt[k])){
   const newer={...p,id:result.work.id,revision:result.work.revision,...(p.chapterId?{chapterId:result.chapterId||p.chapterId}:{}),saveId:studioUnique(),acknowledged:true};
   result=await studioApi(studioSaveAction(newer),newer);
  }
  if(!result&&p.id>0&&p.chapterId!==-1){
   try{const w=(await studioApi('get',{id:p.id})).work,c=p.chapterId?w.chapters.find(x=>x.id===p.chapterId):null;
    if(w.revision===p.revision&&(!p.chapterId||c)&&(c||w).status==='draft')result=await studioApi(studioSaveAction(p),{...p,saveId:studioUnique(),acknowledged:true});
   }catch(e){if(e.status!==404&&e.status!==409)throw e}
  }
  if(!result){
   if(!confirm('The original may have changed or been deleted. Recover this writing as a separate private draft?'))return;
   result=await studioApi('create',{id:0,revision:0,title:((p.chapterId?item.title+' — '+(p.chapterTitle||'Chapter'):p.title||item.title)+' (recovered)').slice(0,100),body:p.body,genre:p.genre||item.genre||'Adventure',theme:p.theme||item.theme||'midnight',chapterTitle:p.chapterTitle||'',...(p.image!=null?{image:p.image}:{}),...(p.coverTemplate?{coverTemplate:p.coverTemplate}:{}),saveId:studioUnique(),acknowledged:true});
  }
  localStorage.removeItem(item.key);studioResetEditor();studioState.work=result.work;studioState.chapter=result.chapterId||((p.chapterId>0&&result.work.id===p.id)?p.chapterId:0);studioState.dirty=false;studioState.conflict=false;studioStatus('Recovered and saved privately.');
 }catch(e){alert(e.message+' Your device copy has not been discarded.')}finally{studioState.acting=false;studioDraw()}
}
function studioConfirmPrivacy(action){return confirm(action+'?\n\nI confirm that my writing and cover contain no real names, school names, addresses, contact details, personal photos or other identifying information. I have permission to use my cover.')}
async function studioCanLeave(){
 if(studioState.acting||studioState.inflight)return false;
 if(studioState.dirty&&!confirm('Leave without saving? Your changes will be lost. Only the last saved version will remain.'))return false;
 studioResetEditor();studioState.work=null;studioState.chapter=0;studioState.dirty=false;studioState.conflict=false;studioState.status='';studioDraw();return true
}
function studioInstallStyle(){
 if(document.getElementById('studio-style'))return;
 const el=document.createElement('style');el.id='studio-style';const css=STUDIO_CSS+DISCOVER_CSS.replaceAll('#dc-root','#studio-root');el.textContent=css+css.replaceAll('#studio-root','#desk-writing-tools');document.head.append(el);
}
async function openStudio(resume=false){
 if(!live||live.admin)return;
 studioInstallStyle();
 if(studioState.work&&(studioState.dirty||studioState.inflight||studioState.acting||studioState.conflict)){draw('studio');return}
 if(studioState.loading&&mode==='studio')return;
 studioGallery.open=false;studioResetEditor();studioState.work=null;studioState.chapter=0;studioState.error='';studioState.loading=true;draw('studio');(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0));
 try{
  // Recovery copies take priority over opening an older server-saved draft.
  if(resume&&!studioRecoveryItems().length){
   const r=await studioApi('resume');
   if(mode!=='studio')return;
   if(r.work){studioState.alias=r.alias;studioState.work=r.work;studioState.chapter=r.chapterId;studioState.dirty=false;studioState.conflict=false;studioState.status='';return}
  }
  const [r,a]=await Promise.all([studioApi('list'),studioApi('author-activity').catch(()=>null)]);studioState.works=r.works;studioState.alias=r.alias;studioState.activity=a?.activity||null
 }
 catch(e){studioState.error=e.message}
 finally{studioState.loading=false;studioDraw()}
}
function studioCard(w){return '<div class=st-card-wrap><button type=button class=st-card onclick="studioOpen('+w.id+')">'+discoverCover(studioBook(w))+'<span class=st-card-info><b>'+cwE(w.title||'Untitled')+'</b><small>'+cwE(w.genre)+' · '+studioLabel(w.status)+((w.chapterCount||1)>1?' · '+w.chapterCount+' chapters':'')+(w.pendingChapters?' · '+w.pendingChapters+' awaiting review':'')+'</small></span></button>'+(w.status==='draft'?'<button type=button class=st-card-remove aria-label="Delete draft" title="Move draft to recycle bin" onclick="studioDeleteFromList('+w.id+','+w.revision+')">×</button>':'')+'</div>'}
async function studioDeleteFromList(id,revision){
 if(studioState.acting||!confirm('Move this draft and all its chapters to the recycle bin for 30 days?'))return;
 studioState.acting=true;try{await studioApi('delete',{id,revision})}catch(e){alert(e.message)}finally{studioState.acting=false;if(mode==='studio')await openStudio()}
}
function studioAuthorActivity(){
 const a=studioState.activity;if(!a)return '';
 const count=n=>Number(n||0).toLocaleString('en-AU');
 return '<section class=st-author-activity><h2>Your author activity</h2><div class=st-author-stats>'+[['Readers',a.readers],['Followers',a.followers],['Reactions',a.reactions]].map(([label,n])=>'<div><strong>'+count(n)+'</strong><span>'+label+'</span></div>').join('')+'</div><small>Unique readers who opened your published stories. Only you can see your totals.</small>'+((a.reactions||a.messageCounts?.some(Boolean))?'<details class=st-reader-appreciation><summary>What readers enjoyed</summary><div class=st-reader-reactions>'+discoverReactions.map(([emoji,label],i)=>a.reactionCounts?.[i]?'<span>'+emoji+' '+cwE(label)+' · '+count(a.reactionCounts[i])+'</span>':'').join('')+'</div>'+discoverMessages.map((msg,i)=>a.messageCounts?.[i]?'<div class=st-reader-message><span>'+cwE(msg)+'</span><b>'+count(a.messageCounts[i])+'</b></div>':'').join('')+'</details>':'')+'</section>'
}
function studioView(){
 if(studioState.work)return studioEditor();
 if(studioGallery.open)return studioGalleryView();
 return '<div id="studio-root"><section class=st-hero><div><h1>My Studio</h1><p>Let your imagination run wild.</p>'+(studioState.alias?'<p class=st-alias>Pen name: <b>'+cwE(studioState.alias)+'</b></p>':'')+'</div><div class=author-hero-actions><button type=button class=st-new onclick="authorEditOpen()" '+(studioState.loading?'disabled':'')+'>My author profile</button><button type=button class=st-new onclick="studioTrashOpen()">Recycle bin</button><button type=button class=st-new onclick="studioGalleryOpen()" '+(studioState.loading?'disabled':'')+'>Choose a cover</button><button type=button class=st-new onclick="studioNew()" '+(studioState.loading?'disabled':'')+'>+ New writing</button></div></section>'+
 studioRecoveryPanel()+(!studioState.loading&&!studioState.error?studioAuthorActivity():'')+(studioState.loading?'<p role=status>Loading your writing…</p>':studioState.error?'<p role=alert>'+cwE(studioState.error)+'</p><button onclick="openStudio()">Retry</button>':studioState.works.length?['draft','pending','published'].map(status=>{const list=studioState.works.filter(w=>w.status===status);return list.length?'<section><h2>'+({draft:'My drafts',pending:'Awaiting review',published:'My publications'}[status])+'</h2><div class=st-grid>'+list.map(studioCard).join('')+'</div></section>':''}).join(''):'<section class=st-empty><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7C9 4 5 4 2 5v15c4-1 7-1 10 2 3-3 6-3 10-2V5c-3-1-7-1-10 2z M12 7v15"/></svg><h2>No writing yet</h2><p>Create your first piece using + New writing.</p></section>')+'</div>'
}
async function studioNew(genre='Adventure'){
 if(studioState.loading||studioState.acting||studioState.work)return;
 studioGallery.open=false;studioResetEditor();studioResetPanels();studioState.work={id:0,revision:0,title:'',body:'',genre:studioGenres.includes(genre)?genre:'Adventure',theme:'midnight',status:'draft',hasCover:false,chapters:[],chapterTitle:'',note:''};
 studioState.chapter=0;studioState.status='Not saved. Click Save draft to keep your writing.';studioState.conflict=false;studioState.dirty=false;studioDraw()
}
async function studioOpen(id){
 if(studioState.loading||studioState.acting)return;
 studioState.loading=true;studioState.error='';studioDraw();
 try{const r=await studioApi('get',{id});studioResetEditor();studioResetPanels();studioState.work=r.work;studioState.chapter=0;studioState.dirty=false;studioState.conflict=false;studioState.status=''}
 catch(e){studioState.error=e.message}
 finally{studioState.loading=false;studioDraw()}
}
function studioChapter(){return studioState.work?.chapters?.find(c=>c.id===studioState.chapter)||null}
const chapterLabel=(position,title)=>'Chapter '+position+(title?' — '+title:'');
function studioChapterStrip(w){
 const chapters=w.chapters||[],active=studioState.chapter,c=studioChapter(),editable=(c||w).status==='draft',ready=!c||w.status==='published'&&chapters.filter(x=>x.position<c.position).every(x=>x.status==='published');
 return '<div class=st-chapters>'+ (chapters.length?'<div class=st-chapter-list><button type=button aria-pressed="'+(!active)+'" onclick="studioSelectChapter(0)">'+cwE(chapterLabel(1,w.chapterTitle))+'<small>'+studioLabel(w.status)+'</small></button>'+chapters.map(c=>'<button type=button draggable="'+(c.status==='draft')+'" ondragstart="studioChapterDrag(event,'+c.id+')" ondragover="event.preventDefault()" ondrop="studioChapterDrop(event,'+c.id+')" aria-pressed="'+(active===c.id)+'" onclick="studioSelectChapter('+c.id+')">'+cwE(chapterLabel(c.position,c.title))+'<small>'+studioLabel(c.status)+'</small></button>').join('')+'</div>':'')+'<div class=st-primary-actions><button type=button class=st-add-chapter onclick="studioAddChapter()" '+(chapters.length>=29?'disabled':'')+'>+ Add chapter</button>'+(editable?'<button type=button onclick="studioSaveManual()">Save draft</button><button type=button class=blue onclick="'+(c?'studioSubmitChapter()':'studioSubmit()')+'" '+(ready?'':'disabled')+'>Submit for review</button>':'')+'</div></div>'
}
function studioLock(){document.querySelectorAll('#studio-root input,#studio-root textarea,#studio-root select,#studio-root button,#desk-writing-tools input,#desk-writing-tools select,#desk-writing-tools button').forEach(el=>el.disabled=true)}
async function studioFlush(){
 if(studioState.inflight)await studioState.inflight;
 if(studioState.conflict)return false;
 const previous=studioState.attempt;
 if(studioState.dirty)await studioSave();
 // If an earlier confirmed attempt succeeded but newer edits remain, this
 // explicit confirmation also covers the current writing.
 if(previous&&studioState.dirty&&!studioState.conflict&&!studioState.attempt)await studioSave();
 return !studioState.dirty&&!studioState.conflict
}
async function studioSelectChapter(id){
 const w=studioState.work;if(!w||studioState.acting||studioState.chapter===id||id&&!w.chapters?.some(c=>c.id===id))return;
 if(studioState.dirty&&!confirm('Switch chapters without saving? Your unsaved changes will be lost.'))return;
 studioState.acting=true;studioLock();
 try{if(studioState.dirty){const r=await studioApi('get',{id:w.id});studioResetEditor();studioState.work=r.work}studioState.chapter=id;studioState.status='';studioState.dirty=false;studioState.conflict=false}
 catch(e){studioStatus(e.message)}finally{studioState.acting=false;studioDraw()}
}
function studioAddChapter(){
 const w=studioState.work;if(!w||studioState.acting||studioState.conflict)return;
 if(!w.id||studioState.dirty){studioStatus('Save your draft before adding another chapter.');return}
 const count=(w.chapters||[]).length,first=count===0&&w.status!=='pending';
 cwModal('Add chapter','<form id=st-chapter-form class=st-chapter-form onsubmit="event.preventDefault();studioAddChapterConfirm()">'+(first?'<label for=st-first-title>Name the current chapter</label><input id=st-first-title maxlength=100 placeholder="Chapter 1" value="'+cwE(w.chapterTitle||'')+'"><small>Leave blank for Chapter 1.</small>':'')+'<label for=st-new-chapter-title>New chapter title</label><input id=st-new-chapter-title maxlength=100 placeholder="Chapter '+(count+2)+'"><small>Leave blank to use its number.</small><button type=submit class=blue>Add chapter</button></form>')
}
function studioAddChapterConfirm(){
 const first=document.getElementById('st-first-title'),next=document.getElementById('st-new-chapter-title'),w=studioState.work;
 if(!next||!w?.id||studioState.dirty||studioState.acting)return;
 if(first)studioState.firstTitle=first.value;
 w.chapters.push({id:-1,position:w.chapters.length+2,title:next.value,body:'',status:'draft',revision:0,note:''});
 studioState.chapter=-1;studioState.dirty=true;document.querySelector('dialog')?.close();studioStatus('Unsaved chapter — click Save draft.');studioDraw()
}
async function studioChapterAction(action,extra={}){
 const w=studioState.work,c=studioChapter();if(!w||studioState.acting||studioState.conflict)return;
 if(studioState.dirty&&action!=='chapter-delete'){studioStatus('Save your draft before making this change.');return}
 studioState.acting=true;studioLock();
 try{
  if(action==='chapter-delete'&&c?.id===-1){w.chapters=w.chapters.filter(x=>x.id!==-1);studioResetEditor();studioState.chapter=0;studioState.dirty=false;studioState.status='Unsaved chapter discarded.';return}
  const r=await studioApi(action,{id:w.id,revision:w.revision,...(c?{chapterId:c.id}:{}),...extra});
  studioResetEditor();studioState.work=r.work;studioState.dirty=false;studioState.status=action==='version-restore'?'Version restored and saved privately.':action==='chapter-delete'?'Chapter moved to recycle bin.':'Saved privately.';
  if(action==='chapter-delete')studioState.chapter=0;
 }catch(e){studioState.conflict=e.status===409;studioStatus(e.message)}
 finally{studioState.acting=false;studioDraw()}
}
async function studioSubmitChapter(){
 const c=studioChapter(),w=studioState.work;if(!c||c.status!=='draft'||studioState.acting||studioState.conflict)return;
 if(w.status!=='published'||w.chapters.some(x=>x.position<c.position&&x.status!=='published')){studioStatus('Publish the previous chapter first.');return}
 if(studioWords(c.body)<20){studioStatus('Add at least 20 words before submitting.');return}
 if(!studioConfirmPrivacy('Submit this chapter for review'))return;
 studioState.acting=true;studioLock();
 try{if(!await studioFlush())return;const r=await studioApi('chapter-submit',{...studioCurrentPayload(),acknowledged:true});studioState.work=r.work;studioState.dirty=false;studioStatus('Submitted for teacher review.')}
 catch(e){studioState.conflict=e.status===409;studioStatus(e.message)}finally{studioState.acting=false;studioDraw()}
}
function studioChapterDrag(e,id){const c=studioState.work?.chapters?.find(x=>x.id===id);if(c?.status!=='draft'){e.preventDefault();return}e.dataTransfer.setData('text/plain',String(id));e.dataTransfer.effectAllowed='move'}
function studioChapterDrop(e,target){e.preventDefault();studioReorderChapter(Number(e.dataTransfer.getData('text/plain')),target)}
function studioReorderChapter(id,target){
 const list=(studioState.work?.chapters||[]).filter(c=>c.status==='draft').map(c=>c.id),a=list.indexOf(id),b=list.indexOf(target);
 if(a<0||b<0||a===b)return;list.splice(a,1);list.splice(b,0,id);studioChapterAction('chapter-reorder',{order:list})
}
function studioChapterMove(step){const c=studioChapter(),list=(studioState.work?.chapters||[]).filter(x=>x.status==='draft'),i=list.findIndex(x=>x.id===c?.id);if(i>=0&&list[i+step])studioReorderChapter(c.id,list[i+step].id)}
function studioDownloadText(title,parts){
 const esc=s=>String(s||'').replace(/[\s\S]/g,ch=>{const n=ch.charCodeAt(0);return ch==='\\'||ch==='{'||ch==='}'?'\\'+ch:ch==='\n'?'\\par\n':ch==='\r'?'':ch==='\t'?'\\tab ':n<32||n>126?'\\u'+(n>32767?n-65536:n)+'?':ch});
 const content='{\\rtf1\\ansi\\uc1\\deff0{\\fonttbl{\\f0 Calibri;}}\\fs24\\b\\fs36 '+esc(title)+'\\b0\\fs24\\par\\par '+parts.map(p=>(p.title?'\\b '+esc(p.title)+'\\b0\\par ':'')+esc(p.body)+'\\par\\par ').join('')+'}';
 const url=URL.createObjectURL(new Blob([content],{type:'application/rtf'})),a=document.createElement('a');
 a.href=url;a.download=(String(title||'My writing').replace(/[\\/:*?"<>|]/g,'_').slice(0,90)||'My writing')+'.rtf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function studioManuscriptParts(w){const multi=w.chapters?.length;return [{title:multi?chapterLabel(1,w.chapterTitle):w.chapterTitle||'',body:w.body},...(w.chapters||[]).map(c=>({title:chapterLabel(c.position,c.title),body:c.body}))]}
// A gentle personal-backup reminder, once per device/account per week.
const studioReminderSeen=new Map()
const studioReminderKey=()=>live?.uid&&!live.admin?'scribblab-manuscript-reminder:'+live.uid:''
function studioReminderDue(w,at=Date.now()){
 const key=studioReminderKey();if(!key||!w||studioManuscriptParts(w).reduce((n,p)=>n+studioWords(p.body||''),0)<250)return false
 let previous=studioReminderSeen.get(key)||0
 try{previous=Math.max(previous,Number(localStorage.getItem(key))||0)}catch{}
 return !previous||at-previous>=7*86400000
}
function studioDismissDownloadReminder(){
 const key=studioReminderKey();if(key){const at=Date.now();studioReminderSeen.set(key,at);try{localStorage.setItem(key,String(at))}catch{}}
 document.getElementById('st-download-reminder')?.remove()
}
function studioMaybePromptDownload(){
 try{
  const root=document.getElementById('studio-root'),w=studioState.work
  if(mode!=='studio'||!root||document.getElementById('st-download-reminder')||!studioReminderDue(w))return
  const toast=document.createElement('aside');toast.id='st-download-reminder';toast.className='st-download-reminder';toast.setAttribute('aria-label','Manuscript backup reminder')
  toast.innerHTML='<div role="status"><b>Keep a copy of your writing</b><p>Your work is saved on bobblab. Keep a copy on your own device, too.</p></div><div class="st-reminder-actions"><button type="button" onclick="studioDismissDownloadReminder()">Later</button><button type="button" class="blue" onclick="studioDownload()">Download manuscript</button></div>'
  root.append(toast)
  const key=studioReminderKey(),at=Date.now();studioReminderSeen.set(key,at);try{localStorage.setItem(key,String(at))}catch{}
 }catch{} // a reminder must never interfere with saving
}
function studioDownload(){const w=studioState.work;if(w){studioDownloadText(w.title||'Untitled',studioManuscriptParts(w));studioDismissDownloadReminder()}}
function studioPrint(){
 const w=studioState.work;if(!w)return;
 const page=window.open('','_blank');if(!page){alert('Allow pop-ups to print or save a PDF. You can still download the Word-compatible copy.');return}
 page.opener=null;page.document.write('<!doctype html><html><head><meta charset=utf-8><title>'+cwE(w.title||'Untitled')+'</title><style>body{font:12pt Georgia,serif;line-height:1.65;max-width:760px;margin:2cm auto;padding:0 1cm}h1,h2{line-height:1.25;break-after:avoid}p{white-space:pre-wrap;overflow-wrap:anywhere}section+section{break-before:page}@media print{body{margin:0;padding:0}button{display:none}} </style></head><body><button onclick="window.print()">Print / Save as PDF</button><h1>'+cwE(w.title||'Untitled')+'</h1>'+studioManuscriptParts(w).map(p=>'<section>'+(p.title?'<h2>'+cwE(p.title)+'</h2>':'')+'<p>'+cwE(p.body)+'</p></section>').join('')+'</body></html>');page.document.close();page.focus();
}
const studioTools=editable=>'<div class=st-recovery-tools>'+(editable&&studioState.work?.id&&studioState.chapter!==-1?'<button onclick="studioHistoryOpen()">Version history</button>':'')+'<button onclick="studioDownload()">Download for Word</button><button onclick="studioPrint()">Print / Save PDF</button></div>';
async function studioHistoryOpen(){
 if(studioState.acting)return;const w=studioState.work,c=studioChapter();if(!w?.id||c?.id===-1)return;if(studioState.dirty){studioStatus('Save your draft before viewing version history.');return}studioState.acting=true;
 try{
  studioLock();
  const d=cwModal('Version history','<p>Loading…</p>');
  const data=await studioApi('history',{id:w.id,chapterId:c?.id||0});
  if(!d.open)return;
  cwModal('Version history','<p>Up to 100 saved versions of this chapter. Restoring a version keeps your current writing in the history too.</p>'+(data.versions.length?data.versions.map((v,i)=>'<div class=st-recovery-row><div><b>'+new Date(v.savedAt).toLocaleString()+'</b><small>'+v.words+' words'+(i===0?' · Latest saved version':'')+'</small></div><button onclick="studioVersionPreview('+v.id+')">View</button></div>').join(''):'<p>No saved versions yet. Write something and save it first.</p>'));
 }catch(e){alert(e.message)}finally{studioState.acting=false;studioDraw()}
}
async function studioVersionPreview(id){
 const w=studioState.work;if(!w)return;try{
 const r=await studioApi('version-preview',{id:w.id,chapterId:studioState.chapter,versionId:id});
 cwModal('Saved version','<h3>'+cwE(r.content.chapterTitle||r.content.title||'Untitled')+'</h3><div class=st-version-text>'+cwE(r.content.body)+'</div><div class=st-recovery-tools><button onclick="studioHistoryOpen()">Back to versions</button><button class=blue onclick="studioVersionRestore('+id+')">Restore this version</button></div>');
 }catch(e){alert(e.message)}
}
async function studioVersionRestore(id){
 if(!confirm('Restore this version? Your current writing will remain in version history.')||studioState.acting)return;
 document.querySelector('dialog')?.close();await studioChapterAction('version-restore',{chapterId:studioState.chapter,versionId:id})
}
async function studioTrashOpen(){
 if(studioState.acting)return;const d=cwModal('Recycle bin','<p>Loading…</p>');try{
 const r=await studioApi('trash-list');if(!d.open)return;
 cwModal('Recycle bin','<p>Deleted writing can be recovered for 30 days. If a book was also deleted, restore the book before its individual chapters.</p>'+(r.items.length?r.items.map(t=>'<div class=st-recovery-row><div><b>'+cwE(t.title)+'</b><small>Recover until '+new Date(t.expiresAt).toLocaleDateString()+'</small></div><button onclick="studioTrashRestore('+t.id+')">Restore</button></div>').join(''):'<p>Your recycle bin is empty.</p>'))
 }catch(e){if(d.open)cwModal('Recycle bin','<p role=alert>'+cwE(e.message)+'</p>')}
}
async function studioTrashRestore(id){
 if(studioState.acting)return;studioState.acting=true;try{
 const r=await studioApi('trash-restore',{trashId:id});document.querySelector('dialog')?.close();studioResetEditor();studioState.work=r.work;studioState.chapter=r.chapterId||0;studioState.dirty=false;studioState.conflict=false;studioStatus('Restored as a private draft.');
 }catch(e){alert(e.message)}finally{studioState.acting=false;studioDraw()}
}
// A narrative reference from the existing 35-skill bank. Keep it beside the
// manuscript; no scoring, requirements or save fields are added.
const studioAuthorGroups=[
 ['words','Word choice',[[0,'Choose precise, powerful verbs.'],[1,'Choose adjectives that add meaningful detail.'],[2,'Use exact colour shades where they help the reader picture a scene.'],[3,'Replace very + a word with a stronger choice.'],[4,'Choose precise vocabulary, not just longer words.'],[5,'Use sight, sound, smell, touch and taste.'],[6,'Replace weak verb–adverb combinations when a precise verb works better.']]],
 ['sentences','Professional sentences',[[7,'Combine four related actions by the same character.'],[8,'Use three distinct descriptive groups.'],[9,'Add useful background or detail with a clause or phrase.'],[10,'Add purpose, motivation, consequence or accompanying action.'],[11,'Pair what a character holds in each hand when it adds meaning.'],[12,'Introduce a character with two distinct roles or qualities.'],[13,'Use paired em dashes to insert relevant detail.']]],
 ['starts','Sentence starts',[[14,'Set the circumstances, contrast or context for the action.'],[15,'Begin with a location or spatial detail.'],[16,'Begin with a time or moment.'],[17,'Begin with a reason, purpose or cause.'],[18,'Begin with an action using an -ing verb; keep the subject clear.'],[19,'Begin with an emotion that adds context.'],[20,'Vary openings with comparisons, probability or other purposeful structures.']]],
 ['craft','Writing craft',[[21,'Replace weak verb phrases when a stronger verb preserves the meaning.'],[22,'Remove unnecessary stop words.'],[23,'Keep sentences concise without losing meaning.'],[24,'Use simile, metaphor and personification deliberately.'],[26,'Reveal feelings or qualities through actions and details.'],[27,'Build suspense with uncertainty, atmosphere, pacing or complications.'],[29,'Connect ideas and events clearly.']]],
 ['accuracy','Accuracy',[[33,'Check punctuation, including dialogue and sentence boundaries.'],[34,'Check grammar, tense, agreement and sentence clarity.']]]
];
const studioSentenceHints={action:'Move the story forward with actions and events.',thinking:'Reveal thoughts, questions and decisions.',feeling:'Reveal emotions and reactions.',description:'Help readers picture or sense the details.',atmosphere:'Create the mood of the scene.',story:'Reveal a character’s background, hopes, fears, memories or secrets.',dialogue:'Let characters speak and reveal their personalities.'};
const studioPanelState={cover:false,skills:false,groups:new Set(['author'])};
function studioResetPanels(){studioPanelState.cover=false;studioPanelState.skills=false;studioPanelState.groups=new Set(['author'])}
function studioTogglePanel(key,node){if(node.isConnected)studioPanelState[key]=node.open}
function studioToggleGuideGroup(key,node){if(!node.isConnected)return;if(node.open)studioPanelState.groups.add(key);else studioPanelState.groups.delete(key)}
function studioGuideGroup(key,title,items){
 return '<details class=st-guide-group'+(studioPanelState.groups.has(key)?' open':'')+' ontoggle="studioToggleGuideGroup(\''+key+'\',this)"><summary>'+cwE(title)+'</summary><dl class=st-guide-list>'+items.map(([name,hint])=>'<div><dt>'+cwE(name)+'</dt><dd>'+cwE(hint)+'</dd></div>').join('')+'</dl></details>'
}
function studioAuthorReference(){
 const types=Object.keys(authorDefinitions).map(type=>[type.charAt(0).toUpperCase()+type.slice(1),studioSentenceHints[type]||authorDefinitions[type][0]]);
 return '<details id=st-author-skills class="st-fold st-skills-panel"'+(studioPanelState.skills?' open':'')+' ontoggle="studioTogglePanel(\'skills\',this)"><summary class=st-skills-toggle><svg aria-hidden=true viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width="1.7" stroke-linecap=round stroke-linejoin=round><path d="M12 6v15M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2Z"/></svg>Author skills</summary><div class=st-guide-content><p class=st-guide-intro>Choose skills that strengthen your narrative. You don’t need to use every technique.</p>'+studioGuideGroup('author',cwSkill(25),types)+studioAuthorGroups.map(([key,title,items])=>studioGuideGroup(key,title,items.map(([id,hint])=>[cwSkill(id),hint]))).join('')+'</div></details>'
}
function studioCoverPreview(w){return typeof studioState.coverChange==='string'?'<div class="dc-cover dc-upload"><img src="data:image/png;base64,'+cwE(studioState.coverChange)+'" alt=""></div>':discoverCover(studioBook(w))}
function studioCoverPanel(w,editable){
 return '<details id=st-book-cover class="st-fold st-cover-panel"'+(studioPanelState.cover?' open':'')+' ontoggle="studioTogglePanel(\'cover\',this)"><summary>Book cover</summary><div class=st-cover-body><div id=st-cover-preview>'+studioCoverPreview(w)+'</div>'+(editable?'<div class=st-cover-actions><button type=button onclick="document.getElementById(\'st-cover-file\').click()">'+(w.hasCover?'Replace cover':'Upload cover')+'</button><input id=st-cover-file type=file accept="image/png,image/jpeg,image/webp" aria-label="Upload cover" hidden onchange="studioUploadCover(this)">'+(w.hasCover?'<button type=button onclick="studioChangeCover(null)">Remove cover</button>':'')+'</div>'+(!w.hasCover?'<div class=st-palette aria-label="Cover designs">'+studioThemes.map(([theme,label,symbol])=>'<button type=button class="dc-'+theme+'" title="'+label+'" aria-label="'+label+'" aria-pressed="'+(w.theme===theme)+'" onclick="studioEdit(\'theme\',\''+theme+'\')">'+symbol+'</button>').join('')+'</div>':''):'')+'</div></details>'
}
function studioSidebar(w,editable){return '<aside class=st-sidebar aria-label="Writing tools">'+studioAuthorReference()+studioCoverPanel(w,editable)+'</aside>'}
function studioChapterEditor(w,c){
 const editable=c.status==='draft',locked=editable?'':' disabled',ready=w.status==='published'&&(w.chapters||[]).filter(x=>x.position<c.position).every(x=>x.status==='published');
 const drafts=(w.chapters||[]).filter(x=>x.status==='draft'),idx=drafts.findIndex(x=>x.id===c.id);
 return '<div id=studio-root><div class=st-editor-bar><button onclick="studioBack()">← My Studio</button><span class="st-pill st-'+c.status+'">'+studioLabel(c.status)+'</span><span id=studio-status role=status>'+cwE(studioState.status||(editable?'Saved privately.':''))+'</span></div>'+studioTools(editable)+'<h2>'+cwE(w.title||'Untitled')+'</h2>'+studioChapterStrip(w)+(c.note?'<section class=st-note><b>Teacher feedback</b><p>'+cwE(c.note)+'</p></section>':'')+'<div class=st-layout><section class=st-paper><label for=st-chapter-title>Chapter '+c.position+' title (optional)</label><input id=st-chapter-title maxlength=100 value="'+cwE(c.title)+'" placeholder="Chapter '+c.position+'" oninput="studioEdit(\'chapterTitle\',this.value)"'+locked+'><label for=st-body><span class=st-writing-label>Your writing</span> <span id=st-count>'+studioWords(c.body)+' words</span></label><textarea id=st-body maxlength=20000 rows=16 placeholder="Start writing here…" oninput="studioEdit(\'body\',this.value)"'+locked+'>'+cwE(c.body)+'</textarea><div class=st-actions>'+(editable?'<button onclick="studioChapterMove(-1)" aria-label="Move chapter earlier" '+(idx<=0?'disabled':'')+'>↑</button><button onclick="studioChapterMove(1)" aria-label="Move chapter later" '+(idx>=drafts.length-1?'disabled':'')+'>↓</button><button class=st-danger onclick="if(confirm(\'Move this chapter to the recycle bin for 30 days?\'))studioChapterAction(\'chapter-delete\')">Delete chapter</button>':'<button onclick="if(confirm(\'Withdraw this chapter? Any later published chapters will also return to draft.\'))studioChapterAction(\'chapter-withdraw\')">'+(c.status==='published'?'Unpublish and edit':'Withdraw submission')+'</button>')+'</div>'+(!ready&&editable?'<small>Publish the previous chapter first.</small>':'')+'</section>'+studioSidebar(w,false)+'</div></div>'
}

function studioEditor(){
 const w=studioState.work,c=studioChapter();if(c)return studioChapterEditor(w,c);
 const editable=w.status==='draft',locked=editable?'':' disabled',n=studioWords(w.body);
 return '<div id=studio-root><div class=st-editor-bar><button onclick="studioBack()">← My Studio</button><span class="st-pill st-'+w.status+'">'+studioLabel(w.status)+'</span><span id=studio-status role=status>'+cwE(studioState.status||(editable?'Saved privately.':''))+'</span></div>'+studioTools(editable)+
 studioChapterStrip(w)+(w.note?'<section class=st-note><b>Teacher feedback</b><p>'+cwE(w.note)+'</p></section>':'')+
 '<div class=st-layout><section class=st-paper><label for=st-title>Title</label><input id=st-title maxlength=100 placeholder="Give your writing a title" value="'+cwE(w.title)+'" oninput="studioEdit(\'title\',this.value)"'+locked+'><label for=st-genre>Genre</label><select id=st-genre onchange="studioEdit(\'genre\',this.value)"'+locked+'>'+studioGenres.map(g=>'<option'+(w.genre===g?' selected':'')+'>'+cwE(g)+'</option>').join('')+'</select>'+((w.chapters||[]).length?'<label for=st-chapter-title>Chapter 1 title (optional)</label><input id=st-chapter-title maxlength=100 value="'+cwE(w.chapterTitle||'')+'" placeholder="Chapter 1" oninput="studioEdit(\'chapterTitle\',this.value)"'+locked+'>':'')+'<label for=st-body><span class=st-writing-label>Your writing</span> <span id=st-count>'+n+' words</span></label><textarea id=st-body maxlength=20000 rows=16 placeholder="Start writing here…" oninput="studioEdit(\'body\',this.value)"'+locked+'>'+cwE(w.body)+'</textarea>'+
 '<div class=st-actions>'+(editable?'<button class=st-danger type=button onclick="studioDelete()">Delete draft</button>':'<button type=button onclick="studioWithdraw()">'+(w.status==='published'?'Unpublish and edit':'Withdraw submission')+'</button>')+'</div>'+(editable?'<small>Only you can see a draft. Before saving or submitting, remove real names, contact details, school names and other personal information.</small>':w.status==='pending'?'<small>Your teacher must approve this before it appears in Discover.</small>':'<small>This piece is visible to signed-in students under your pen name.</small>')+'</section>'+
 studioSidebar(w,editable)+'</div></div>'
}
function studioUploadCover(input){
 const file=input.files?.[0];input.value='';if(!file)return;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024){studioStatus('Choose a PNG, JPG or WebP image under 10 MB.');return}
 studioChangeCover(file)
}
async function studioPrepareCover(file){
 const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read this image.'));reader.readAsDataURL(file)});
 const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not open this image.'));img.src=source});
 if(!image.width||!image.height||image.width*image.height>40000000)throw Error('Choose a smaller image.');
 const canvas=document.createElement('canvas');let scale=Math.min(320/image.width,400/image.height,1);
 for(let attempt=0;attempt<6;attempt++){
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const data=canvas.toDataURL('image/png').split(',')[1];if(data&&data.length<=460000)return data;scale*=.8
 }
 throw Error('Could not compress this cover.')
}
async function studioChangeCover(file){
 const w=studioState.work;if(!w||w.status!=='draft'||studioState.acting||studioState.conflict)return;
 studioState.acting=true;studioStatus(file?'Preparing cover…':'Removing cover…');studioLock();
 try{studioState.coverChange=file?await studioPrepareCover(file):null;w.coverTemplate=null;w.hasCover=!!studioState.coverChange;studioState.dirty=true;studioStatus('Unsaved cover — click Save draft.')}
 catch(e){studioStatus(e.message)}
 finally{studioState.acting=false;studioDraw()}
}
function studioEdit(field,value){
 const w=studioState.work,c=studioChapter();if(!w||(c||w).status!=='draft'||studioState.acting)return;
 if(c){if(field==='chapterTitle')c.title=value;else if(field==='body')c.body=value;else return}
 else{if(field==='theme'&&!studioThemes.some(x=>x[0]===value)||field==='genre'&&!studioGenres.includes(value))return;w[field]=value}
 studioState.dirty=true;studioStatus(studioState.conflict?'This draft changed elsewhere. Download your current writing before leaving.':'Unsaved changes — click Save draft.');
 const count=document.getElementById('st-count');if(count)count.textContent=studioWords((c||w).body)+' words';
 if(!c&&(field==='title'||field==='theme')){const cover=document.getElementById('st-cover-preview');if(cover)cover.innerHTML=studioCoverPreview(w);document.querySelectorAll('#studio-root .st-palette button,#desk-writing-tools .st-palette button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('dc-'+w.theme))))}
}
function studioPayload(w){return {id:w.id,revision:w.revision,title:w.title,body:w.body,genre:w.genre,theme:w.theme,chapterTitle:w.chapterTitle||'',...(w.coverTemplate!==undefined?{coverTemplate:w.coverTemplate}:{})}}
async function studioSave(){
 if(studioState.inflight)return studioState.inflight;
 const w=studioState.work,c=studioChapter();if(!w||(c||w).status!=='draft'||!studioState.dirty)return true;
 if(studioState.conflict)return false;
 const snapshot=studioState.attempt||(studioState.attempt={...studioCurrentPayload(),saveId:studioUnique(),acknowledged:true});studioJournal();studioStatus('Saving…');
 const task=(async()=>{
  try{
   const result=await studioApi(studioSaveAction(snapshot),snapshot);
   if(studioState.work!==w)return false;
   const payload=studioCurrentPayload();
   const changed=Object.keys(payload).some(k=>payload[k]!==snapshot[k])||Object.keys(snapshot).some(k=>!['saveId','acknowledged'].includes(k)&&snapshot[k]!==payload[k]);
   const selected=result.chapterId||c?.id||0;
   if(changed){
    w.id=result.work.id;w.revision=result.work.revision;w.updatedAt=result.work.updatedAt;
    if(c){const saved=result.work.chapters?.find(x=>x.id===selected);if(saved){c.id=saved.id;c.revision=saved.revision;studioState.chapter=c.id}studioState.firstTitle=undefined}
    else if(studioState.coverChange===snapshot.image){studioState.coverChange=undefined;w.hasCover=result.work.hasCover;w.coverTemplate=result.work.coverTemplate}
   }else{studioState.work=result.work;studioState.chapter=selected;studioState.coverChange=undefined;studioState.firstTitle=undefined}
   studioClearJournal();studioState.dirty=changed;studioStatus(changed?'Unsaved changes — click Save draft.':'Saved privately.');
   return !changed
  }catch(e){
   studioState.conflict=e.status===409;const local=studioJournal();
   if(e.status===400){studioClearJournal();studioStatus(e.message);return false}
   studioStatus((studioState.conflict?'This draft changed elsewhere.':e.status===401||e.status===403?'Sign in again to save.':(e.status===400?e.message:'Not yet saved to server.'))+(local?' Device copy saved.':' Device backup unavailable — download your writing.'));
   return false
  }finally{studioState.inflight=null}
 })();
 studioState.inflight=task;return task
}
async function studioSaveManual(){
 const w=studioState.work,c=studioChapter();if(!w||(c||w).status!=='draft'||studioState.acting||studioState.conflict)return;
 if(!w.id&&!w.title.trim()&&!w.body.trim()&&!w.hasCover){studioStatus('Add a title, writing or a cover before saving.');return}
 if(!studioConfirmPrivacy('Save draft'))return;
 studioState.acting=true;studioLock();if(!w.id)studioState.dirty=true;
 try{if(await studioFlush())studioStatus('Saved privately.')}finally{studioState.acting=false;studioDraw();if(!studioState.dirty)studioMaybePromptDownload()}
}
async function studioBack(){if(await studioCanLeave())await openStudio()}
async function studioSubmit(){
 const w=studioState.work;if(!w||w.status!=='draft'||studioState.acting||studioState.conflict)return;
 if(!w.title.trim()||studioWords(w.body)<20){studioStatus('Add a title and at least 20 words first.');return}
 if(!studioConfirmPrivacy('Submit to your teacher for review'))return;
 studioState.acting=true;studioLock();if(!w.id)studioState.dirty=true;
 try{
  if(!await studioFlush())return;
  const r=await studioApi('submit',{...studioPayload(studioState.work),acknowledged:true});studioState.work=r.work;studioState.dirty=false;studioStatus('Submitted for teacher review.');
 }catch(e){studioState.conflict=studioState.conflict||e.status===409;studioStatus(e.message)}
 finally{studioState.acting=false;studioDraw()}
}
async function studioWithdraw(){
 const w=studioState.work;if(!w||w.status==='draft'||studioState.acting)return;
 if(!confirm(w.status==='published'?'Remove this entire publication from Discover and edit Chapter 1?':'Withdraw this submission and make it a private draft?'))return;
 studioState.acting=true;
 try{const r=await studioApi('withdraw',{id:w.id,revision:w.revision});studioState.work=r.work;studioState.status='Returned to private draft.';studioState.dirty=false;studioState.conflict=false}
 catch(e){studioStatus(e.message)}
 finally{studioState.acting=false;studioDraw()}
}
async function studioDelete(){
 const w=studioState.work;if(!w||w.status!=='draft'||studioState.acting)return;
 if(!confirm(w.id?'Move this draft and all its chapters to the recycle bin for 30 days? Unsaved changes will be discarded.':'Discard this unsaved writing?'))return;
 studioState.acting=true;
 try{if(w.id)await studioApi('delete',{id:w.id,revision:w.revision});studioClearJournal();studioResetEditor();studioState.work=null;studioState.dirty=false;studioState.conflict=false}
 catch(e){studioStatus(e.message)}
 finally{studioState.acting=false;if(studioState.work)studioDraw();else openStudio()}
}
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
 window.addEventListener('online',()=>{for(const d of cw.drafts.values())if(d.dirty&&!d.conflict&&!d.submitted)cwSave(d)})
 window.addEventListener('beforeunload',e=>{if(studioState.dirty||studioState.inflight||[...cw.drafts.values()].some(d=>d.submitting||d.dirty&&!d.localSaved)){e.preventDefault();e.returnValue=''}});
}
const authorQuestions=[
 ['genre','My favourite genre',['Adventure','Fantasy','Mystery','Humour','Poetry','Persuasive','Science fiction','Other']],
 ['favourite','My favourite author or book'],
 ['superpower','My writing superpower',['Creating characters','Plot twists','Making people laugh','Building suspense','Describing worlds','Writing dialogue','Imagining new worlds','Other']],
 ['inspiration','My biggest inspiration'],
 ['world','If I could live in any fictional world…'],
 ['project','My dream writing project'],
 ['threeWords','Three words that describe me as a writer'],
 ['bio','About me']
];
function authorPortrait(config,author,size=128){return config&&typeof avatarCanvas==='function'?avatarCanvas(config,'author-avatar',size):'<span class=author-fallback aria-hidden=true>'+cwE((author||'A').charAt(0))+'</span>'}
function authorAnswers(answers){return '<dl class=author-answers>'+authorQuestions.filter(([k])=>answers?.[k]).map(([k,label])=>'<div'+(k==='bio'?' class=author-bio':'')+'><dt>'+cwE(label)+'</dt><dd>'+cwE(answers[k])+'</dd></div>').join('')+'</dl>'}
function authorDialog(title,html){const d=cwModal(title,'<div class=author-dialog>'+html+'</div>');if(typeof avatarPaintAll==='function')avatarPaintAll(d);return d}
let authorEditState=null,authorBusy=false,penNameState=null,penNameBusy=false;
function penNamePanel(){
 const p=penNameState;if(!p)return '';
 const pending=p.status==='pending',returned=p.status==='returned',legacy=/-[0-9A-F]{6}$/.test(p.alias);
 return '<section class=pen-name-panel id=pen-name-panel><details '+(pending||returned||legacy?'open':'')+'><summary>'+(pending?'Pen name awaiting approval':returned?'Pen name needs a change':'Choose your own pen name')+'</summary>'+
 '<p>Your current pen name is <b>'+cwE(p.alias)+'</b>. Only an admin-approved name will appear on your books and profile.</p>'+
 (pending?'<p class=author-note>Requested: <b>'+cwE(p.requested)+'</b> · Awaiting approval</p><button type=button onclick="penNameAction(true)">Withdraw request</button>':
 '<form id=pen-name-form onsubmit="event.preventDefault();penNameAction(false)"><label for=pen-name-input>New pen name</label><input id=pen-name-input maxlength=32 minlength=3 required placeholder="e.g. MoonQuill" value="'+cwE(p.status==='approved'?'':p.requested)+'"><small>Make it creative! No real names, school names, birth years or contact details.</small>'+
 (returned&&p.note?'<p class=author-note>'+cwE(p.note)+'</p>':'')+
 '<label class=author-check><input type=checkbox id=pen-name-confirm required> I have not included personal information.</label><button type=submit class=blue>Request pen name</button></form>')+
 '<p id=pen-name-message role=status></p></details></section>';
}
async function penNameAction(withdraw){
 if(penNameBusy||!penNameState)return;
 const panel=document.getElementById('pen-name-panel');if(!panel)return;
 const msg=panel.querySelector('#pen-name-message'),name=panel.querySelector('#pen-name-input')?.value||'',acknowledged=!!panel.querySelector('#pen-name-confirm')?.checked;
 penNameBusy=true;panel.querySelectorAll('button,input').forEach(el=>el.disabled=true);
 try{
  const r=await studioApi(withdraw?'pen-name-withdraw':'pen-name-submit',{name,acknowledged,revision:penNameState.revision});penNameState=r.penName;
  if(panel.isConnected){panel.outerHTML=penNamePanel();const next=document.getElementById('pen-name-panel');next.querySelector('details').open=true;next.querySelector('#pen-name-message').textContent=withdraw?'Request withdrawn.':'Sent to admin for approval.'}
 }catch(e){if(panel.isConnected)msg.textContent=e.message}
 finally{penNameBusy=false;if(panel.isConnected)panel.querySelectorAll('button,input').forEach(el=>el.disabled=false)}
}
async function authorEditOpen(){
 if(authorBusy)return;authorDialog('My author profile','<p>Loading…</p>');authorBusy=true;
 try{const r=await studioApi('profile-get');authorEditState=r.profile;penNameState=r.penName;if(penNameState){studioState.alias=penNameState.alias;const aliasLabel=document.querySelector('.st-alias b');if(aliasLabel)aliasLabel.textContent=studioState.alias}if(document.querySelector('dialog')?.open&&document.querySelector('.author-dialog'))authorEditRender()}
 catch(e){if(document.querySelector('dialog')?.open)authorDialog('My author profile','<p role=alert>'+cwE(e.message)+'</p>')}
 finally{authorBusy=false}
}
function authorEditRender(message=''){
 const p=authorEditState,a=p.answers||{},locked=p.status==='pending',disabled=locked?' disabled':'';
 const label=p.status==='published'?'Published':locked?'Awaiting review':'Private draft';
 authorDialog('My author profile','<div class=author-heading>'+authorPortrait(live.avatar,studioState.alias)+'<div><h3>'+cwE(studioState.alias)+'</h3><span class=author-status>'+label+'</span></div></div>'+penNamePanel()+
 (p.note?'<p class=author-note>'+cwE(p.note)+'</p>':'')+(p.hasApproved&&p.status!=='published'?'<p>Your last approved profile is still visible.</p>':'')+
 '<form id=author-form onsubmit="event.preventDefault();authorEditSave(true)"><div class=author-fields>'+authorQuestions.map(([k,q,options])=>'<label'+(k==='bio'?' class=author-bio':'')+'>'+cwE(q)+(k==='bio'?'<span id=author-count>'+studioWords(a.bio||'')+' / 100 words</span><textarea name=bio rows=5 maxlength=1500 oninput="authorWordCount()"'+disabled+'>'+cwE(a.bio||'')+'</textarea>':options?'<select name="'+k+'"'+disabled+'><option value="">Choose one…</option>'+options.map(v=>'<option'+(a[k]===v?' selected':'')+'>'+cwE(v)+'</option>').join('')+'</select>':'<input name="'+k+'" maxlength=120 value="'+cwE(a[k]||'')+'"'+disabled+'>')+'</label>').join('')+'</div>'+
 '<p id=author-message role=status>'+cwE(message)+'</p><div class=author-actions>'+(locked?'<button type=button onclick="authorEditAction(\'profile-withdraw\')">Withdraw submission</button>':'<button type=button onclick="authorEditSave(false)">Save draft</button><button type=submit class=blue>Submit for review</button>')+(p.hasApproved?'<button type=button onclick="authorEditAction(\'profile-hide\')">Hide public profile</button>':'')+'</div></form>')
}
function authorWordCount(){const bio=document.querySelector('#author-form [name=bio]'),count=document.getElementById('author-count');if(!bio||!count)return;const n=studioWords(bio.value);count.textContent=n+' / 100 words';count.classList.toggle('over',n>100)}
async function authorEditSave(submit){
 if(authorBusy||!authorEditState)return;
 const form=document.getElementById('author-form'),answers=Object.fromEntries(new FormData(form)),msg=document.getElementById('author-message');
 if(studioWords(answers.bio||'')>100){msg.textContent='About me must be 100 words or fewer.';return}
 if(submit&&!confirm('Submit your profile? Make sure it contains no real names, school names or contact details.'))return;
 await authorEditAction(submit?'profile-submit':'profile-save',{answers,acknowledged:submit});
}
async function authorEditAction(action,extra={}){
 if(authorBusy||!authorEditState)return;
 if(action==='profile-hide'&&!confirm('Hide your public author profile?'))return;
 authorBusy=true;const form=document.getElementById('author-form');form?.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=true);
 try{authorEditState=(await studioApi(action,{revision:authorEditState.revision,...extra})).profile;if(form?.isConnected)authorEditRender(action==='profile-submit'?'Submitted for review.':'Saved.')}
 catch(e){if(form?.isConnected){document.getElementById('author-message').textContent=e.message;form.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=authorEditState.status==='pending'&&!['BUTTON'].includes(el.tagName))}}
 finally{authorBusy=false}
}
async function discoverAuthor(i){
 const b=discoverBooks[i];if(!b?.real)return;
 const d=authorDialog('Meet the author','<p>Loading…</p>');
 try{const p=await studioApi('author-profile',{id:b.id});if(!d.open||!d.querySelector('.author-dialog'))return;authorDialog('Meet the author','<div class=author-heading>'+authorPortrait(p.avatar,p.author,192)+'<h3>'+cwE(p.author)+'</h3>'+(p.canFollow?'<button type=button id=author-follow-toggle data-work="'+b.id+'" aria-pressed="'+!!p.following+'" onclick="authorToggleFollow('+i+','+(!p.following)+')">'+(p.following?'✓ Following':'+ Follow')+'</button>':'')+'</div><p id=author-follow-status role=status></p>'+(p.answers?authorAnswers(p.answers):'<p>No author profile published yet.</p>')+'<h3>Published works</h3><div class=author-works>'+p.works.map(w=>'<button onclick="authorOpenWork('+Number(w.id)+')">'+discoverCover({...w,symbol:studioThemes.find(t=>t[0]===w.theme)?.[2]||'✦'})+'<span>'+cwE(w.title)+'</span></button>').join('')+'</div>')}
 catch(e){if(d.open&&d.querySelector('.author-dialog'))authorDialog('Meet the author','<p role=alert>'+cwE(e.message)+'</p>')}
}
async function authorToggleFollow(i,enabled){
 const b=discoverBooks[i],button=document.getElementById('author-follow-toggle');if(!b?.real||!button||Number(button.dataset.work)!==b.id||button.disabled)return;
 button.disabled=true;const status=document.getElementById('author-follow-status');
 try{const data=await followApi('set',{id:b.id,enabled});followApply(data);if(button.isConnected){button.textContent=data.isFollowing?'✓ Following':'+ Follow';button.setAttribute('aria-pressed',String(data.isFollowing));button.onclick=()=>authorToggleFollow(i,!data.isFollowing);if(status)status.textContent=''}}
 catch(e){if(status?.isConnected)status.textContent=e.message}
 finally{if(button.isConnected)button.disabled=false}
}
function authorOpenWork(id){document.querySelector('dialog')?.close();openDiscover(id)}
let authorReview={rows:[],selected:null,busy:false};
async function authorReviewOpen(){
 if(!live?.admin||authorReview.busy)return;
 authorReview.busy=true;authorReview.selected=null;authorDialog('Author profiles','<p>Loading…</p>');
 try{authorReview.rows=(await studioApi('profile-queue')).profiles;authorReviewRender()}
 catch(e){authorDialog('Author profiles','<p role=alert>'+cwE(e.message)+'</p>')}
 finally{authorReview.busy=false}
}
function authorReviewRender(message=''){
 if(!document.querySelector('dialog')?.open)return;
 const p=authorReview.rows.find(x=>x.id===authorReview.selected);
 authorDialog('Author profiles',(message?'<p role=alert>'+cwE(message)+'</p>':'')+(p?'<button onclick="authorReviewSelect(null)">← Profile queue</button><h3>'+cwE(p.studentName)+' · '+cwE(p.author)+'</h3>'+(p.status==='pending'?'<h3>Awaiting review</h3>'+authorAnswers(p.answers)+'<label class=author-check><input type=checkbox id=author-reviewed> I checked for suitability and personal information.</label><button class=blue onclick="authorReviewDecision(\'profile-approve\')">Approve profile</button><label>Private feedback<textarea id=author-note maxlength=1000 rows=3></textarea></label><button onclick="authorReviewDecision(\'profile-return\')">Return to draft</button>':'')+(p.approved?'<h3>Published profile</h3>'+authorAnswers(p.approved)+'<button onclick="authorReviewDecision(\'profile-remove\')">Remove public profile</button>':''):authorReview.rows.length?'<div class=author-review-list>'+authorReview.rows.map(x=>'<button onclick="authorReviewSelect('+x.id+')"><b>'+cwE(x.studentName)+'</b><small>'+cwE(x.author)+' · '+(x.status==='pending'?'Awaiting review':'Published')+'</small></button>').join('')+'</div>':'<p>No author profiles awaiting review or published yet.</p>'))
}
function authorReviewSelect(id){if(authorReview.busy)return;authorReview.selected=id;authorReviewRender()}
async function authorReviewDecision(action){
 const p=authorReview.rows.find(x=>x.id===authorReview.selected);if(!p||authorReview.busy)return;
 const reviewed=!!document.getElementById('author-reviewed')?.checked,note=document.getElementById('author-note')?.value||'';
 if(action==='profile-approve'&&!reviewed){alert('Tick the review confirmation first.');return}
 if(!confirm(action==='profile-approve'?'Publish this author profile?':action==='profile-return'?'Return this profile for editing?':'Remove this public profile?'))return;
 authorReview.busy=true;
 try{await studioApi(action,{id:p.id,revision:p.revision,reviewed,note});authorReview.rows=(await studioApi('profile-queue')).profiles;authorReview.selected=null;authorReviewRender()}
 catch(e){authorReviewRender(e.message)}
 finally{authorReview.busy=false}
}

let penNameReview={rows:[],selected:null,busy:false};
const penNameDialog=html=>authorDialog('Pen name requests','<div class=pen-name-review>'+html+'</div>');
const penNameDialogOpen=d=>d?.open&&!!d.querySelector('.pen-name-review');
async function penNameReviewOpen(){
 if(!live?.admin||penNameReview.busy)return;
 penNameReview.busy=true;penNameReview.selected=null;const d=penNameDialog('<p>Loading…</p>');
 try{penNameReview.rows=(await studioApi('pen-name-queue')).requests;if(penNameDialogOpen(d))penNameReviewRender()}
 catch(e){if(penNameDialogOpen(d))penNameDialog('<p role=alert>'+cwE(e.message)+'</p>')}
 finally{penNameReview.busy=false}
}
function penNameReviewSelect(id){if(penNameReview.busy)return;penNameReview.selected=id;penNameReviewRender()}
function penNameReviewRender(message=''){
 if(!penNameDialogOpen(document.querySelector('dialog')))return;
 const p=penNameReview.rows.find(r=>r.id===penNameReview.selected);
 penNameDialog((message?'<p role=status>'+cwE(message)+'</p>':'')+(p?
 '<button onclick="penNameReviewSelect(null)">← Pen name queue</button><h3>'+cwE(p.studentName)+'</h3><p>Current pen name: '+cwE(p.alias)+'</p><p>Requested pen name:</p><h2>'+cwE(p.requested)+'</h2><label class=author-check><input id=pen-name-reviewed type=checkbox> I checked this name for suitability, impersonation and personal information.</label><button class=blue onclick="penNameReviewDecision(true)">Approve pen name</button><label>Private feedback<textarea id=pen-name-note maxlength=1000 rows=3></textarea></label><button onclick="penNameReviewDecision(false)">Return for changes</button>':
 penNameReview.rows.length?'<div class=pen-name-queue>'+penNameReview.rows.map(r=>'<div class=pen-name-row><button type=button class=pen-name-detail onclick="penNameReviewSelect('+r.id+')" title="Review or return request"><b>'+cwE(r.studentName)+'</b><small>'+cwE(r.alias)+' → '+cwE(r.requested)+'</small></button><button type=button class="blue pen-name-approve" onclick="penNameReviewDecision(true,'+r.id+')">Approve</button></div>').join('')+'</div>':'<p>No pen names awaiting approval.</p>'));
}
async function penNameReviewDecision(approve,id=null){
 const direct=id!==null&&approve===true,p=penNameReview.rows.find(r=>r.id===(direct?id:penNameReview.selected)),d=document.querySelector('dialog');
 if(!live?.admin||!p||penNameReview.busy||!penNameDialogOpen(d))return;
 // The explicitly displayed name and Approve button are the administrator's review confirmation.
 const reviewed=direct||!!document.getElementById('pen-name-reviewed')?.checked,note=direct?'':document.getElementById('pen-name-note')?.value||'';
 if(approve&&!reviewed){alert('Tick the review confirmation first.');return}
 if(!direct&&!confirm(approve?'Approve this pen name for all public writing?':'Return this pen name for changes?'))return;
 penNameReview.busy=true;d.querySelectorAll('.pen-name-review button').forEach(b=>b.disabled=true);
 try{
  await studioApi(approve?'pen-name-approve':'pen-name-return',{id:p.id,revision:p.revision,reviewed,note});
  penNameReview.rows=penNameReview.rows.filter(r=>r.id!==p.id);penNameReview.selected=null;
  try{penNameReview.rows=(await studioApi('pen-name-queue')).requests}catch{}
  if(penNameDialogOpen(d))penNameReviewRender(approve?'Pen name approved.':'Request returned.')
 }
 catch(e){
  if(e.status===409){try{penNameReview.rows=(await studioApi('pen-name-queue')).requests;penNameReview.selected=null}catch{}}
  if(penNameDialogOpen(d))penNameReviewRender(e.message)
 }
 finally{penNameReview.busy=false}
}

const studioReview={works:[],busy:false,error:'',selected:null}
function adminWaitingNumber(key){
 const v=key.startsWith('menu:')?live?.waiting?.menu?.[key.slice(5)]:live?.waiting?.[key];
 return Number.isSafeInteger(v)&&v>0?v:0
}
function adminWaitingBadge(key){
 const n=adminWaitingNumber(key);
 return '<span class=admin-waiting-count data-admin-waiting="'+key+'" aria-hidden=true '+(n?'':'hidden')+'>'+(n||'')+'</span>'
}
function applyAdminWaiting(waiting){
 if(!live?.admin||!waiting||!Number.isFinite(waiting.at)||waiting.at<(live.waiting?.at||0))return;
 live.waiting=waiting;
 // Update just the counters; never replace an open teacher review editor.
 document.querySelectorAll('[data-admin-waiting]').forEach(el=>{
  const n=adminWaitingNumber(el.dataset.adminWaiting);el.textContent=String(n||'');el.hidden=!n;
  const button=el.closest('button');if(button){if(n)button.setAttribute('aria-description',n+' awaiting review');else button.removeAttribute('aria-description')}
 })
}
const editorialUI={works:[],work:null,dirty:false,busy:false,error:'',image:undefined,part:0}
function editorialCanLeave(){return !editorialUI.busy&&(!editorialUI.dirty||confirm('Discard unsaved publication changes?'))}
function editorialClose(){
 if(!editorialCanLeave())return false;
 editorialUI.work=null;editorialUI.dirty=false;editorialUI.image=undefined;document.querySelector('dialog')?.close();return true
}
async function editorialOpen(){
 if(!live?.admin||editorialUI.busy)return;
 studioInstallStyle();Object.assign(editorialUI,{work:null,dirty:false,busy:true,error:'',image:undefined,works:[]});editorialRender();
 try{editorialUI.works=(await studioApi('editor-list')).works}catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
async function editorialChoose(id){
 if(!editorialCanLeave())return;
 Object.assign(editorialUI,{busy:true,error:'',dirty:false,image:undefined,part:0});
 try{editorialUI.work=id?(await studioApi('editor-get',{id})).work:{id:0,revision:0,title:'',author:'',genre:'Adventure',theme:'midnight',status:'draft',parts:[{title:'',body:''}]}}
 catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
async function editorialBack(){
 if(editorialCanLeave())await editorialOpen()
}
function editorialEdit(key,value){
 if(editorialUI.busy||!editorialUI.work)return;
 editorialUI.work[key]=value;editorialUI.dirty=true;editorialStatus('Unsaved changes')
}
function editorialPartEdit(key,value){
 if(editorialUI.busy||!editorialUI.work)return;
 editorialUI.work.parts[editorialUI.part][key]=value;editorialUI.dirty=true;editorialStatus('Unsaved changes')
}
function editorialPart(index){
 if(editorialUI.busy||!editorialUI.work?.parts[index])return;
 editorialUI.part=index;editorialRender()
}
function editorialAddPart(){
 const w=editorialUI.work;if(editorialUI.busy||!w||w.parts.length>=30)return;
 w.parts.push({title:'',body:''});editorialUI.part=w.parts.length-1;editorialUI.dirty=true;editorialRender()
}
function editorialRemovePart(){
 const w=editorialUI.work;if(editorialUI.busy||!w||w.parts.length<=1||editorialUI.part!==w.parts.length-1)return;
 if(!confirm('Remove the last chapter from this manuscript?'))return;
 w.parts.pop();editorialUI.part=w.parts.length-1;editorialUI.dirty=true;editorialRender()
}
function editorialStatus(message){const el=document.getElementById('editorial-status');if(el)el.textContent=message}
async function editorialCover(file){
 if(editorialUI.busy||!editorialUI.work)return;
 editorialUI.busy=true;editorialRender();
 try{editorialUI.image=file?await studioPrepareCover(file):null;editorialUI.dirty=true;editorialUI.error=''}
 catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
async function editorialSave(publish){
 const w=editorialUI.work;if(!live?.admin||!w||editorialUI.busy)return;
 if(!w.title.trim()||!w.author.trim())return editorialStatus('Enter a title and author name.')
 if(publish&&w.parts.some(c=>!c.body.trim()))return editorialStatus('Complete all chapters before publishing.')
 if(publish&&!confirm(w.status==='published'?'Publish these edits to all students?':'Publish this writing and cover to signed-in students?'))return;
 editorialUI.busy=true;editorialUI.error='';editorialRender();
 try{
  const result=await studioApi('editor-save',{id:w.id,revision:w.revision,title:w.title,author:w.author,genre:w.genre,theme:w.theme,parts:w.parts,publish,...(editorialUI.image===undefined?{}:{image:editorialUI.image})});
  Object.assign(editorialUI,{work:result.work,dirty:false,image:undefined});
 }catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender();if(!editorialUI.error)editorialStatus(publish?'Published in Discover.':'Private draft saved.')}
}
async function editorialFeature(){
 const w=editorialUI.work;if(!live?.admin||!w||editorialUI.busy||w.status!=='published')return;
 editorialUI.busy=true;editorialUI.error='';
 try{w.featured=(await studioApi('feature',{id:w.id,enabled:!w.featured})).featured}
 catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
async function editorialUnpublish(){
 const w=editorialUI.work;if(!live?.admin||!w||editorialUI.busy||w.status!=='published')return;
 if(editorialUI.dirty)return editorialStatus('Save or discard your edits before unpublishing.');
 if(!confirm('Remove this writing from Discover and Fresh off the press? Your manuscript stays as a private draft.'))return;
 editorialUI.busy=true;editorialUI.error='';editorialRender();
 try{editorialUI.work=(await studioApi('editor-unpublish',{id:w.id,revision:w.revision})).work}
 catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
function editorialRender(){
 const {work:w,works,busy,error,part,dirty,image}=editorialUI;
 let content='';
 if(!w){
  content='<div class=cw-actions><button type=button class=blue onclick="editorialChoose(0)" '+(busy?'disabled':'')+'>+ New publication</button></div><p>Publish your own stories and chapter books directly. Featured publications share the four places in Discover.</p>'+(!busy?(works.length?'<div class=st-review-list>'+works.map(x=>'<button type=button onclick="editorialChoose('+x.id+')"><b>'+cwE(x.title)+'</b><small>'+cwE(x.author)+' · '+cwE(x.genre)+' · '+(x.status==='published'?'Published':'Draft')+(x.featured?' · ★ Featured':'')+'</small></button>').join('')+'</div>':'<p>No staff publications yet.</p>'):'')
 }else{
  const c=w.parts[part],off=busy?' disabled':'',img=image?('data:image/png;base64,'+image):image===undefined&&w.hasCover?studioCoverUrl(w):'';
  const field=(label,key,val,max)=>'<label>'+label+'<input style="width:100%" maxlength='+max+' value="'+cwE(val)+'" oninput="editorialEdit(\''+key+'\',this.value)"'+off+'></label>';
  content='<div class=cw-actions><button type=button onclick="editorialBack()"'+off+'>← My publications</button><strong>'+(w.status==='published'?'Published':'Private draft')+'</strong></div>'+
   '<div style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">'+field('Title','title',w.title,100)+field('Author / pen name','author',w.author,100)+
   '<label>Genre<select style="width:100%" onchange="editorialEdit(\'genre\',this.value)"'+off+'>'+studioGenres.map(g=>'<option'+(g===w.genre?' selected':'')+'>'+cwE(g)+'</option>').join('')+'</select></label>'+
   '<label>Cover theme<select style="width:100%" onchange="editorialEdit(\'theme\',this.value)"'+off+'>'+studioThemes.map(t=>'<option value="'+t[0]+'"'+(t[0]===w.theme?' selected':'')+'>'+cwE(t[0])+'</option>').join('')+'</select></label></div>'+
   '<div class=cw-actions>'+(img?'<img src="'+cwE(img)+'" alt="Publication cover" style="width:72px;max-height:100px;object-fit:contain">':'')+'<label>Cover image<input type=file accept="image/*" onchange="if(this.files[0])editorialCover(this.files[0])"'+off+'></label>'+(img?'<button type=button onclick="editorialCover(null)"'+off+'>Remove cover</button>':'')+'</div>'+
   '<div class=cw-actions><label>Chapter<select onchange="editorialPart(Number(this.value))"'+off+'>'+w.parts.map((p,i)=>'<option value='+i+(part===i?' selected':'')+'>Chapter '+(i+1)+(p.title?' — '+cwE(p.title):'')+'</option>').join('')+'</select></label><button type=button onclick="editorialAddPart()"'+(busy||w.parts.length>=30?' disabled':'')+'>+ Add chapter</button>'+(w.parts.length>1&&part===w.parts.length-1?'<button type=button onclick="editorialRemovePart()"'+off+'>Remove last chapter</button>':'')+'</div>'+
   '<label>Chapter title (optional)<input style="width:100%" maxlength=100 value="'+cwE(c.title)+'" oninput="editorialPartEdit(\'title\',this.value)"'+off+'></label><label>Writing<textarea rows=12 maxlength=20000 style="font:17px/1.6 Georgia,serif" oninput="editorialPartEdit(\'body\',this.value)"'+off+'>'+cwE(c.body)+'</textarea></label>'+
   '<div class=cw-actions>'+(w.status==='draft'?'<button type=button onclick="editorialSave(false)"'+off+'>Save draft</button>':'')+'<button type=button class=blue onclick="editorialSave(true)"'+off+'>'+(w.status==='published'?'Publish changes':'Publish')+'</button>'+(w.status==='published'?'<button type=button onclick="editorialFeature()"'+off+'>'+(w.featured?'★ Unfeature':'☆ Feature in Discover')+'</button><button type=button onclick="editorialUnpublish()"'+(busy||dirty?' disabled':'')+'>Unpublish</button>':'')+'</div>'
 }
 const d=cwModal('My publications','<div class="studio-admin editorial-admin">'+(error?'<p role=alert>'+cwE(error)+'</p>':'')+'<p id=editorial-status role=status>'+ (busy?'Working…':dirty?'Unsaved changes':'')+'</p>'+content+'</div>');
 d.querySelector('.cw-close').onsubmit=e=>{e.preventDefault();editorialClose()};
 d.oncancel=e=>{if(d.querySelector('.editorial-admin')){e.preventDefault();editorialClose()}};
}

function studioReviewEntry(){return '<section class=cw-card><div class=cw-actions><h3>Publications</h3>'+btn('My publications','editorialOpen()','')+btn('Review publications'+adminWaitingBadge('publications'),'studioReviewOpen()','blue')+btn('Review author profiles'+adminWaitingBadge('profiles'),'authorReviewOpen()','')+btn('Review pen names'+adminWaitingBadge('penNames'),'penNameReviewOpen()','')+'</div></section>'}
async function studioReviewOpen(){
 if(!live?.admin||studioReview.busy)return;
 studioInstallStyle();studioReview.error='';studioReview.selected=null;studioReview.busy=true;studioReviewRender(true);
 try{studioReview.works=(await studioApi('queue')).works}
 catch(e){studioReview.error=e.message}
 finally{studioReview.busy=false;if(document.querySelector('dialog')?.open&&document.querySelector('.studio-admin'))studioReviewRender()}
}
function studioFeatureControl(w){
 return w.status==='published'&&!w.chapterId?'<button type=button class=st-feature-toggle data-feature-key="'+cwE(w.reviewKey)+'" aria-pressed="'+!!w.featured+'" onclick="studioToggleFeatured(this.dataset.featureKey)">'+(w.featured?'★ Featured':'☆ Feature')+'</button>':''
}
async function studioToggleFeatured(key){
 const w=studioReview.works.find(x=>x.reviewKey===key);
 if(!live?.admin||studioReview.busy||!w||w.status!=='published'||w.chapterId)return;
 const status=document.getElementById('st-feature-status');
 const buttons=[...document.querySelectorAll('.st-feature-toggle')];buttons.forEach(b=>b.disabled=true);
 studioReview.busy=true;
 try{
  const result=await studioApi('feature',{id:w.id,enabled:!w.featured});w.featured=!!result.featured;
  for(const b of buttons)if(b.dataset.featureKey===key){b.setAttribute('aria-pressed',String(w.featured));b.textContent=w.featured?'★ Featured':'☆ Feature'}
  if(status)status.textContent=w.featured?'Featured in Discover.':'Removed from Featured.'
 }catch(e){if(status)status.textContent=e.message}
 finally{studioReview.busy=false;buttons.forEach(b=>b.disabled=false)}
}
function studioReviewRender(first=false){
 const w=studioReview.works.find(x=>x.reviewKey===studioReview.selected);
 const featureStatus='<p id=st-feature-status role=status></p>';
 const detail=w?'<button onclick="studioReviewSelect(null)">← Publication queue</button><h2>'+cwE(w.title)+(w.chapterNumber?' · '+cwE(chapterLabel(w.chapterNumber,w.chapterTitle)):w.chapterTitle?' · '+cwE(chapterLabel(1,w.chapterTitle)):'')+'</h2>'+(w.firstTitle!==null&&w.firstTitle!==undefined?'<p>Proposed Chapter 1 title: '+cwE(w.firstTitle||'Chapter 1')+'</p>':'')+'<p><b>'+cwE(w.studentName)+'</b> · '+cwE(w.author)+' · '+cwE(w.genre)+' · '+studioLabel(w.status)+'</p>'+studioFeatureControl(w)+(w.status==='published'&&!w.chapterId?featureStatus:'')+(w.coverTemplate?studioTemplateCover(w.coverTemplate,w.title,w.author,true):w.hasCover?'<img id=st-review-cover class=st-review-cover src="'+studioCoverUrl(w)+'" alt="Submitted cover">':'')+'<div class=st-review-body>'+cwE(w.body)+'</div>'+(w.status==='pending'?'<label class=st-check><input id=st-reviewed type=checkbox> I have reviewed the writing and cover for suitability, personal details and photos.</label><button class=blue onclick="studioReviewDecision(\'approve\')">Approve &amp; publish</button>':'')+'<label for=st-review-note>Private feedback (optional)</label><textarea id=st-review-note maxlength=1000 rows=4 placeholder="Feedback for the student"></textarea><button onclick="studioReviewDecision(\'return\')">'+(w.status==='published'?'Remove from Discover':'Return to draft')+'</button>':'';
 const queue=studioReview.works.length?'<p class=st-feature-hint>Feature up to four published books at the top of Discover.</p>'+featureStatus+['pending','published'].map(status=>{const rows=studioReview.works.filter(x=>x.status===status);return rows.length?'<h3>'+(status==='pending'?'Awaiting review':'Published')+'</h3><div class=st-review-list>'+rows.map(x=>'<div class=st-review-row><button class=st-review-item onclick="studioReviewSelect(\''+x.reviewKey+'\')"><b>'+cwE(x.title)+(x.chapterNumber?' · '+cwE(chapterLabel(x.chapterNumber,x.chapterTitle)):x.chapterTitle?' · '+cwE(chapterLabel(1,x.chapterTitle)):'')+'</b><small>'+cwE(x.studentName)+' · '+cwE(x.genre)+' · '+cwE(x.author)+'</small></button>'+studioFeatureControl(x)+'</div>').join('')+'</div>':''}).join(''):'<p>No publications awaiting review or published yet.</p>';
 const inner='<div class=studio-admin>'+(studioReview.error?'<p role=alert>'+cwE(studioReview.error)+'</p>':'')+(studioReview.busy?'<p role=status>Loading…</p>':w?detail:queue)+'</div>';
 const d=document.querySelector('dialog');if(first||!d.open)cwModal('Publication review',inner);else d.innerHTML='<form method=dialog class=cw-close><button>Close</button></form><h2>Publication review</h2>'+inner;
}
function studioReviewSelect(id){if(studioReview.busy)return;studioReview.selected=id;studioReview.error='';studioReviewRender()}
async function studioReviewDecision(action){
 const w=studioReview.works.find(x=>x.reviewKey===studioReview.selected);if(!w||studioReview.busy)return;
 const reviewed=!!document.getElementById('st-reviewed')?.checked,note=document.getElementById('st-review-note')?.value||'';
 const cover=document.getElementById('st-review-cover'),reviewedCover=!w.hasCover||!!(cover?.complete&&cover.naturalWidth>0);
 if(action==='approve'&&(!reviewed||!reviewedCover)){alert('Review the writing and cover, then tick the confirmation.');return}
 if(!confirm(action==='approve'?'Publish this approved piece to signed-in bobblab students?':'Return this publication to draft? If this is a chapter, later chapters will also be hidden.'))return;
 studioReview.busy=true;studioReview.error='';
 try{await studioApi(action,{id:w.id,chapterId:w.chapterId,revision:w.revision,reviewed,reviewedCover,note});studioReview.selected=null;studioReview.works=(await studioApi('queue')).works}
 catch(e){studioReview.error=e.message}
 finally{studioReview.busy=false;if(document.querySelector('dialog')?.open&&document.querySelector('.studio-admin'))studioReviewRender()}
}

const STUDIO_CSS="#studio-root{display:grid;gap:22px;max-width:1250px;margin:auto;min-width:0;color:#102447}\n#studio-root .st-hero{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;border-radius:21px;min-height:150px;padding:28px 36px;color:#fff;background:radial-gradient(ellipse at 89% 0%,#19a6ed77,transparent 65%),linear-gradient(115deg,#102d68,#1268c9);box-shadow:0 5px 18px #173e7422}\n#studio-root .st-hero h1{margin:0;font-size:clamp(31px,4vw,48px);letter-spacing:-1.5px}\n#studio-root .st-hero p{color:#d7edff;font-size:19px;margin:7px 0 0}\n#studio-root .st-new{border:0;background:#fff;color:#124b9c;box-shadow:0 4px 12px #071c4733;padding:13px 18px}\n#studio-root .st-hero .st-alias{margin:12px 0 0;color:#d7edff;font-size:14px;overflow-wrap:anywhere}#studio-root .st-alias b{font-weight:600;color:white}\n#studio-root h2{font-size:21px;margin:0 0 13px}\n#studio-root .st-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,195px));gap:15px}\n#studio-root .st-card{padding:0;text-align:left;overflow:hidden;border-radius:13px;background:white;border:1px solid #dbe5f3;box-shadow:0 4px 12px #153e7512;display:flex;flex-direction:column}\n#studio-root .st-card-info{display:grid;gap:4px;padding:12px;line-height:1.25;overflow-wrap:anywhere}\n#studio-root .st-card-info b{color:#132c58}\n#studio-root .st-empty{background:white;border:1px solid #dce7f4;border-radius:18px;padding:34px 20px;display:grid;justify-items:center;text-align:center;gap:8px}#studio-root .st-empty svg{width:34px;height:34px;color:#7599c4}#studio-root .st-empty h2{margin:0;color:#294b76;font-size:18px;font-weight:600}#studio-root .st-empty p{margin:0;color:#53658a;font-size:14px}\n#studio-root .st-editor-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n#studio-root .st-pill{border-radius:18px;padding:7px 12px;font-size:12px;font-weight:700;background:#e1eaf7;color:#32518c}\n#studio-root .st-pending{background:#fff1d5;color:#785210}\n#studio-root .st-published{background:#d9f3e6;color:#166b43}\n#studio-status{font-size:13px;color:#52658a;flex:1;min-width:130px}\n#studio-root .st-layout{display:grid;grid-template-columns:minmax(0,1fr) 215px;gap:20px;align-items:start}\n#studio-root .st-paper,#studio-root .st-cover-panel,#studio-root .st-note{background:#fff;border:1px solid #dce7f4;border-radius:17px;padding:22px;min-width:0}\n#studio-root .st-paper{display:grid;gap:11px}\n#studio-root label,.studio-admin label{display:block;font-size:14px;font-weight:700}\n#studio-root label #st-count{float:right;color:#52658a;font-size:12px;font-weight:500}\n#studio-root input,#studio-root select,#studio-root textarea,.studio-admin textarea{width:100%;min-width:0;background:#fff;border:1px solid #becfe5;border-radius:10px;padding:11px;color:#11284c;font:inherit}\n#studio-root input,#studio-root textarea{cursor:text}\n#studio-root select{font-weight:600}\n#studio-root textarea{font:18px/1.7 Georgia,serif;resize:vertical;min-height:280px;white-space:pre-wrap}\n#studio-root textarea:disabled,#studio-root input:disabled,#studio-root select:disabled{opacity:1;background:#f7faff;color:#253b5f}\n#studio-root .st-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}\n#studio-root .st-danger{color:#a33d3d;border-color:#efcdcd;margin-left:auto}\n#studio-root .st-note{border-color:#eed9ae;background:#fff9ee}\n#studio-root .st-note p{white-space:pre-wrap;margin:6px 0 0}\n#studio-root .st-cover-panel h2{font-size:17px}\n#studio-root .st-cover-panel .dc-cover{border-radius:7px}\n #studio-root .st-cover-actions{display:flex;flex-direction:column;gap:6px;margin-top:10px}#studio-root .st-cover-actions input[hidden]{display:none}#studio-root .st-cover-actions button{font-size:13px;padding:8px}\n.studio-admin .st-review-cover{width:min(280px,100%);max-height:400px;object-fit:contain;justify-self:center;border:1px solid #dce7f4;border-radius:8px}\n#studio-root .st-palette{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:14px}\n#studio-root .st-palette button{background:linear-gradient(135deg,var(--dc-light),var(--dc-dark));color:white;padding:7px 0;border-radius:7px;border:2px solid transparent}\n#studio-root .st-palette button[aria-pressed=true]{outline:2px solid #1a87e0;outline-offset:1px}\ndialog:has(.studio-admin){width:min(820px,94vw);max-width:94vw;max-height:88vh;overflow:auto}\n.studio-admin{display:grid;gap:13px;text-align:left}\n.studio-admin .st-review-list{display:grid;gap:8px}\n.studio-admin .st-review-list button{display:grid;gap:5px;text-align:left}\n.studio-admin h2,.studio-admin h3,.studio-admin p{margin:0}\n.studio-admin .st-review-body{white-space:pre-wrap;overflow-wrap:anywhere;font:18px/1.6 Georgia,serif;border:1px solid #dce7f4;border-radius:12px;background:#f8faff;padding:18px;max-height:45vh;overflow:auto}\n.studio-admin .st-check{display:flex;align-items:flex-start;gap:10px;line-height:1.5}\n.studio-admin .st-check input{width:20px;height:20px;flex:none}\n#student-shell-nav .st-menu-icon{display:grid;place-items:center;font-size:25px;line-height:1}\n@media(max-width:740px){#studio-root .st-layout{grid-template-columns:1fr}#studio-root .st-cover-panel{max-width:320px;width:100%;grid-row:1}#studio-root .st-cover-panel{display:grid;grid-template-columns:100px 1fr;gap:12px;align-items:center}#studio-root .st-cover-panel h2{grid-column:1/-1;margin:0}#studio-root .st-cover-panel .st-cover-actions,#studio-root .st-cover-panel .st-palette{grid-column:1/-1}#studio-root .st-palette{margin:0}#studio-root .st-cover-panel .dc-cover-title{font-size:14px}#studio-root .st-cover-panel .dc-cover-symbol{font-size:34px}#studio-root .st-cover-panel .dc-cover-author{font-size:8px}#studio-root .st-paper{padding:15px}#studio-root .st-hero{padding:22px}#studio-root .st-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#studio-root .st-card .dc-cover-title{font-size:20px}}\n";
