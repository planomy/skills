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
