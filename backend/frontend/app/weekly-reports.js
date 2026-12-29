let weeklyLive={loading:false,data:null,error:'',status:'',recipient:'',sending:false,changing:false,sequence:0,view:'upcoming',cutoff:null,query:'',settings:false}
const mailStatus=s=>({accepted:'Accepted',queued:'Queued',sending:'Sending',retry:'Retry scheduled',failed:'Failed',review:'Needs review',skipped:'Skipped'})[s]||'Not sent';
const mailDate=t=>new Intl.DateTimeFormat('en-AU',{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'Australia/Brisbane'}).format(new Date(t));
async function loadWeeklyPreview(uid){
 const w=weeklyLive;if(w.sending||w.changing)return;
 const seq=++w.sequence,view=w.view;
 w.loading=true;w.error='';w.status='';
 if(page===6)teacherView();
 try{
  const args=uid===undefined?{}:{uid};if(classFilter!=='all')args.classId=Number(classFilter);
  if(view==='history'&&w.cutoff!==null)args.cutoff=w.cutoff;
  const data=await request(view==='upcoming'?'weekly-preview':'weekly-history',args);
  if(seq!==w.sequence)return;
  w.data=data;
  if(view==='history')w.cutoff=data.history?.cutoff??null;
 }catch(e){if(seq===w.sequence)w.error=e.message}
 finally{if(seq===w.sequence){w.loading=false;if(page===6)teacherView()}}
}
function weeklyView(view){
 const w=weeklyLive;if(w.sending||w.changing||w.view===view)return;
 w.view=view;w.data=null;w.cutoff=null;w.query='';loadWeeklyPreview();
}
function weeklyHistoryPeriod(value){
 const w=weeklyLive;w.cutoff=Number(value);w.data=null;w.query='';loadWeeklyPreview();
}
function weeklySearch(value){
 weeklyLive.query=value;const q=value.trim().toLowerCase();
 const rows=[...document.querySelectorAll('#mail-student-list .mail-person')];
 let count=0;
 rows.forEach(row=>{row.hidden=!row.dataset.search.includes(q);if(!row.hidden)count++});
 const empty=document.getElementById('mail-search-empty');if(empty)empty.hidden=count>0;
}
async function sendWeeklyTest(){
 const w=weeklyLive,data=w.data,r=data?.report;
 if(w.view!=='upcoming'||!r||w.loading||w.sending||w.changing)return;
 const recipient=document.getElementById('weekly-test-address')?.value.trim()||'';
 w.recipient=recipient;
 if(!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(recipient)){w.status='Enter a valid admin email address.';teacherView();return}
 if(!confirm('Send a test report for '+r.student+' to '+recipient+'? Use your own admin email address. No student mailout will occur.'))return;
 w.sending=true;w.status='Sending admin test…';teacherView();
 try{
  const result=await request('weekly-test',{uid:data.selectedUid,recipient,confirmed:true,week:r.start});
  w.status='Accepted by the email provider. '+result.attachments+' PDF certificate'+(result.attachments===1?'':'s')+' attached. Check your admin inbox.';
 }catch(e){w.status=e.message}
 finally{w.sending=false;if(page===6)teacherView()}
}
async function setWeeklyAutomation(enabled){
 const w=weeklyLive;
 if(w.changing||w.sending||w.loading)return;
 if(!confirm(enabled?'Enable automatic student emails every Sunday at 5 pm Brisbane time, starting at the next cutoff?':'Disable automatic weekly emails? Unsent reports will be stopped.'))return;
 w.changing=true;w.status='';teacherView();
 try{const result=await request('weekly-automation',{enabled,confirmed:true});if(w.data)w.data.automation=result;w.status=enabled?'Automatic Sunday mailouts enabled.':'Automatic student emails disabled.'}
 catch(e){w.status=e.message}
 finally{w.changing=false;if(page===6)teacherView()}
}
function openWeeklyPreviewCertificate(uid,i){
 if(Number.isSafeInteger(uid)&&uid>0&&Number.isInteger(i)&&i>=0&&i<=20)window.open('/api/weekly-certificate/'+uid+'/'+i+'.pdf','_blank','noopener')
}
function weeklyAutomationPanel(d,w){
 const e=escapeStop,a=d?.automation;if(!a)return '';
 const rows=a.runs.map(r=>{const c=r.counts;return [sortCell(e(r.dates),r.cutoff),r.total,c.accepted,c.queued+c.sending+c.retry,c.failed+c.review,c.skipped]});
 const history=rows.length?table(['Reporting week','Recipients','Accepted','Pending','Issues','Skipped'],rows,{key:'mailout-history',default:{col:0,asc:false}}):'<p>No automatic mailouts recorded yet.</p>';
 const issues=a.issues?.length?'<details><summary>Latest mailout issues ('+a.issues.length+')</summary>'+a.issues.map(x=>'<p>'+e(x.name)+' · '+e(x.status)+' · '+e(x.error||'')+'</p>').join('')+'</details>':'';
 return '<details class="box mail-settings" '+(w.settings?'open ':'')+'ontoggle="if(this.isConnected)weeklyLive.settings=this.open"><summary>Settings &amp; delivery history</summary><p>Every Sunday at 5 pm Brisbane time. Practice after the cutoff belongs to the next week. Eligible students receive their reports and earned PDFs automatically.</p><div class=bar><strong>Automatic sending: '+(a.enabled?'Enabled':'Disabled')+'</strong>' +(live.owner?'<button type="button" '+((w.changing||w.sending||w.loading||(d.mailReady===false&&!a.enabled))?'disabled ':'')+'onclick="setWeeklyAutomation('+!a.enabled+')">'+(w.changing?'Saving…':a.enabled?'Disable automatic emails':'Enable automatic emails')+'</button>':'')+'</div><p role=status>'+e(w.status)+'</p><h3>Mailout history</h3>'+history+'<small>Accepted means the email provider accepted the message, not confirmed inbox delivery.</small>'+issues+'</details>';
}
function mailFrame(html){
 // Sandbox the actual email body: no scripts, forms, popups or same-origin access.
 return html?'<iframe class="mail-frame" title="Weekly writing report email" sandbox="" referrerpolicy="no-referrer" srcdoc="'+escapeStop(html)+'"></iframe>':'';
}
function weeklyLiveView(){
 const w=weeklyLive,e=escapeStop,d=w.data,a=d?.automation,history=w.view==='history',h=history?d?.history:null,r=history?null:d?.report;
 const list=history?(h?.recipients||[]):(d?.eligible||[]);
 const selected=history?h?.selectedUid:d?.selectedUid;
 const disabled=w.loading||w.sending||w.changing;
 const stats=a?'<div class="mail-summary"><div><small>Automation</small><strong class="'+(a.enabled?'mail-on':'mail-off')+'">'+(a.enabled?'Enabled':'Disabled · test mode')+'</strong></div><div><small>Next scheduled cutoff</small><strong>'+e(mailDate(a.nextCutoff))+'</strong><small>Brisbane time</small></div>'+(d.summary?'<div><small>Eligible recipients</small><strong>'+d.summary.recipients+'</strong></div><div><small>Provisional certificates</small><strong>'+d.summary.awards+'</strong></div>':'<div><small>Mailouts recorded</small><strong>'+a.runs.length+'</strong></div>')+'</div>':'';
 const tabs='<div class="mail-toolbar"><div class="mail-tabs" role="group" aria-label="Mailout view"><button type="button" aria-pressed="'+!history+'" class="'+(!history?'selected':'')+'" '+((w.sending||w.changing)?'disabled ':'')+'onclick="weeklyView(\'upcoming\')">Upcoming mailout</button><button type="button" aria-pressed="'+history+'" class="'+(history?'selected':'')+'" '+((w.sending||w.changing)?'disabled ':'')+'onclick="weeklyView(\'history\')">Previous mailouts</button></div><button type="button" '+(disabled?'disabled ':'')+'onclick="loadWeeklyPreview('+(selected??'')+')">Refresh</button></div>';
 const periods=history&&a?.runs.length?'<label class="mail-period">Reporting week <select aria-label="Reporting week" '+(disabled?'disabled ':'')+'onchange="weeklyHistoryPeriod(this.value)">'+a.runs.map(run=>'<option value="'+run.cutoff+'"'+(run.cutoff===h?.cutoff?' selected':'')+'>'+e(run.dates)+'</option>').join('')+'</select></label>':'';
 const names=list.map(p=>{
  const meta=history?mailStatus(p.status):!p.receivesEmail?'Email opted out':p.awards?p.awards+' provisional award'+(p.awards===1?'':'s'):p.engaged?'Report preview':'No practice yet';
  return '<button type="button" class="mail-person'+(p.uid===selected?' selected':'')+'" data-search="'+e(p.name.toLowerCase())+'" '+(!p.name.toLowerCase().includes(w.query.trim().toLowerCase())?'hidden ':'')+'aria-pressed="'+(p.uid===selected)+'" '+(disabled?'disabled ':'')+'onclick="loadWeeklyPreview('+p.uid+')"><strong>'+e(p.name)+'</strong><small>'+e(meta)+'</small></button>';
 }).join('');
 const sidebar='<div class="mail-sidebar" role="complementary" aria-label="Mailout students"><div class="mail-list-head"><strong>Students</strong><small>'+list.length+'</small></div><input type="search" aria-label="Find student" placeholder="Find student…" value="'+e(w.query)+'" oninput="weeklySearch(this.value)"><div class="mail-students" id="mail-student-list">'+names+'<p id="mail-search-empty" '+(list.some(p=>p.name.toLowerCase().includes(w.query.trim().toLowerCase()))?'hidden':'')+'>'+(!list.length?'No recipients.':'No matching students.')+'</p></div></div>';
 let body='';
 if(w.loading)body='<div class="mail-empty" role=status>Loading '+(history?'mailout history':'this week’s results')+'…</div>';
 else if(w.error)body='<div class="mail-empty" role=alert>'+e(w.error)+'</div>';
 else if(history){
  const m=h?.message;
  if(!h)body='<div class="mail-empty"><h3>No previous mailouts yet</h3><p>Sunday reports will appear here after automatic sending begins. Admin test emails are not part of student mailout history.</p></div>';
  else if(!m)body='<div class="mail-empty">Select a student to view their mailout.</div>';
  else{
   const files=m.attachments.map(f=>'<div class="mail-attachment">'+(Number.isSafeInteger(f.awardId)&&f.awardId>0?'<button type="button" onclick="viewAchievementPDF('+f.awardId+')">'+e(f.filename)+'</button>':'<span>'+e(f.filename)+'</span>')+'</div>').join('');
   body='<div class="mail-message-head"><div><h3>'+e(m.name)+'</h3><small>'+e(h.dates)+'</small></div><span class="pill">'+e(mailStatus(m.status))+'</span></div><div class="mail-meta"><div><strong>To:</strong> '+e(m.recipient)+'</div>'+(m.subject?'<div><strong>Subject:</strong> '+e(m.subject)+'</div>':'')+'<div><strong>Updated:</strong> '+e(mailDate(m.updated))+'</div>'+(m.error?'<p>'+e(m.error)+'</p>':'')+'</div><div class="mail-files"><strong>Certificate attachments ('+m.attachments.length+')</strong>'+(files||'<small>No recorded attachments.</small>')+'</div>'+(m.html?mailFrame(m.html):'<div class="mail-empty">No archived email body is available for this record. It may not have been submitted, or predates the email archive.</div>');
  }
 }else if(r){
  const p=list.find(x=>x.uid===selected),files=r.awards.map((award,i)=>'<div class="mail-attachment"><button type="button" onclick="openWeeklyPreviewCertificate('+selected+','+i+')">'+e(award.name)+'.pdf</button></div>').join('');
  body='<div class="mail-message-head"><div><h3>'+e(r.student)+'</h3><small>'+e(r.dates)+' · Week to date</small></div><span class="pill">'+(p?.receivesEmail?'Live preview':'Opted out')+'</span></div><div class="mail-files"><strong>Provisional certificate attachments ('+r.awards.length+')</strong>'+(files||'<small>No awards qualified for so far this week.</small>')+'</div><div class="mail-test"><div class=bar><input id="weekly-test-address" type="email" aria-label="Admin email address" placeholder="Your admin email address" value="'+e(w.recipient)+'" '+(disabled?'disabled ':'')+'oninput="weeklyLive.recipient=this.value"><button type="button" '+((disabled||!d.mailReady)?'disabled ':'')+'onclick="sendWeeklyTest()">'+(w.sending?'Sending…':'Send test email')+'</button></div><small role=status>'+e(w.status||'Test only · no student email or permanent award is issued.')+'</small></div>'+mailFrame(d.previewHtml);
 }else body='<div class="mail-empty"><h3>No student selected</h3><p>Active verified students will appear here.</p></div>';
 return '<section class="mail-workspace">'+stats+tabs+periods+'<div class="mail-layout">'+sidebar+'<section class="mail-message" aria-label="Selected student email">'+body+'</section></div>'+weeklyAutomationPanel(d,w)+'</section>';
}

function engagementView(people){
 if(live?.admin)return mailModeTabs()+(mailMode==='custom'?customMailView():weeklyLiveView());
 const eligible=people.filter(p=>!p.paused).sort((a,b)=>a.name.localeCompare(b.name))
 const p=eligible.find(p=>String(p.id)===String(engagementStudent))||eligible[0]
 if(!p)return '<section class=box>No active student accounts available.</section>'
 const current=totals(p.rounds.filter(r=>r.day>=0&&r.day<7)),previous=totals(p.rounds.filter(r=>r.day>=7&&r.day<14))
 const para=paragraphStats(p.paragraphs||[],7),prior=paragraphStats(p.paragraphs||[],14,7)
 const n=current.n+para.total,oldN=previous.n+prior.total
 const correct=p.rounds.filter(r=>r.day>=0&&r.day<7).reduce((a,r)=>a+r.correct,0)+para.first
 const oldCorrect=p.rounds.filter(r=>r.day>=7&&r.day<14).reduce((a,r)=>a+r.correct,0)+prior.first
 const accuracy=n?Math.round(100*correct/n):null,oldAccuracy=oldN?Math.round(100*oldCorrect/oldN):null
 const awards=[]
 if(n>=50)awards.push('Practice Champion')
 if(n>=20&&accuracy>=90)awards.push('Precision Writer')
 if(n>=20&&oldN>=20&&accuracy-oldAccuracy>=10)awards.push('Most Improved')
 if(para.completed>=3)awards.push('Paragraph Master')
 const safe=escapeStop(p.name.trim().split(/\s+/)[0])
 const ranked=skillData(p.rounds.filter(r=>r.day>=0&&r.day<7)).filter(x=>x.n>=5)
 const strongest=[...ranked].sort((a,b)=>b.rate-a.rate||b.n-a.n).slice(0,3)
 const revisit=[...ranked].sort(lowFirst).find(x=>x.rate<90)
 const challenge=revisit?'Complete two rounds of '+escapeStop(revisit.name)+' and aim for 90% accuracy.':n>=50?'Answer '+(Math.ceil((n+1)/10)*10)+' questions and aim for 90% accuracy.':n?'Aim for 50 answers next week, one short session at a time.':'Complete one short skills round to get started.'
 const awardInfo={'Practice Champion':['★',n+' answers','#b78930'],'Precision Writer':['◎',accuracy+'% accuracy','#b78930'],'Most Improved':['↗',(accuracy-oldAccuracy)+' percentage points higher','#2455c5'],'Paragraph Master':['✎',para.completed+' paragraphs completed','#2455c5']}
 const fmt=new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',year:'numeric',timeZone:'Australia/Brisbane'}),now=new Date(),dates=fmt.format(new Date(now.getTime()-6*86400000))+' – '+fmt.format(now)
 engagementCertificates=awards.map(name=>({student:p.name,name,detail:awardInfo[name][1],symbol:awardInfo[name][0],color:awardInfo[name][2],dates}))
 const medal=name=>{const [symbol,detail,color]=awardInfo[name];return '<button type=button class=engagement-medal onclick="printEngagementCertificate('+awards.indexOf(name)+')"><div class=award-ribbon>'+awardRibbon(symbol,color)+'</div><strong>'+name+'</strong><small>'+detail+'</small><small class=certificate-link>View certificate</small></button>'}
 const comparison=accuracy===null?'Your next round will start your accuracy record.':oldAccuracy===null?'You achieved '+accuracy+'% accuracy this week.': 'Last week: '+oldAccuracy+'% · This week: '+accuracy+'%'+(accuracy>oldAccuracy?' · Up '+(accuracy-oldAccuracy)+' percentage points!':'')
 return '<section class=box><div class=bar><h2>Weekly report preview</h2><span class=pill>Preview only · Sending disabled</span></div><p>Rolling seven-day preview. No emails are sent and no awards are issued from this screen.</p><select aria-label="Preview student" onchange="engagementStudent=this.value;teacherView()">'+eligible.map(x=>'<option value="'+escapeStop(String(x.id))+'"'+(x.id===p.id?' selected':'')+'>'+escapeStop(x.name)+'</option>').join('')+'</select></section><section class="box engagement-preview"><div class=engagement-banner><h2>bobblab</h2><p>Your weekly writing report</p><small>'+dates+'</small></div><div class=engagement-body><h2>'+ (n?'Well done, ':'Ready for a fresh start, ')+safe+'!</h2><p>'+(n?'Here is what you achieved this week.':'Try a short writing activity this week to get started again.')+'</p><div class=cards>'+card('Total answers',n,'Skills + paragraph gaps')+card('Accuracy',accuracy===null?'—':accuracy+'%','First-check results')+card('Skill questions',current.n,'Answered')+card('Paragraphs',para.completed,'Completed')+'</div><h3>Your accuracy</h3><p>'+comparison+'</p>'+(accuracy===null?'':'<div class=engagement-track><i style="width:'+accuracy+'%"></i></div>')+'<h3>'+(awards.length?'🏆 You earned '+awards.length+' award'+(awards.length===1?'':'s')+' this week!':'Your next achievement awaits')+'</h3>'+(awards.length?'<div class=engagement-awards>'+awards.map(medal).join('')+'</div>':'<p>Every round brings you closer to an award.</p>')+(strongest.length?'<h3>Your strongest skills</h3>'+strongest.map(x=>'<div class=engagement-skill><span>'+escapeStop(x.name)+'</span><span class=engagement-track><i style="width:'+x.rate+'%"></i></span><strong>'+x.rate+'%</strong></div>').join(''):'')+'<div class=engagement-challenge><h3>🎯 Your challenge for next week</h3><p>'+challenge+'</p></div><a class=engagement-cta href="/">Let’s get practising!</a></div></section>'
}
function teacherView(){
  if(live?.admin&&!live.owner&&[4,9,10].includes(page))page=0
  const scrollPositions=new Map(Array.from(m.querySelectorAll('[data-sort-scroll]'),el=>[el.dataset.sortScroll,{left:el.scrollLeft,top:el.scrollTop}]))
  const sortFocus=document.activeElement?.closest?.('button[data-sort-col]'),focusKey=sortFocus?.closest('table')?.dataset.sortKey,focusCol=sortFocus?.dataset.sortCol
  const people=roster.filter(classMatches).map(studentData),allowed=new Set(people.map(p=>p.id)),rows=allRounds.filter(r=>r.day<period&&allowed.has(r.student))
  const view=[overview,students,resultsView,activities,accounts,paragraphsView,engagementView,cwAdminHub,cwSubmissionsView,classGroupsView,teacherAccountsView][page]
  const nav=(live?.admin&&live.owner?[0,1,2,3,7,8,6,9,10,4]:live?.admin?[0,1,2,3,7,8,6]:[0,1,2,3,7,8,6,4]).map(i=>btn('<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg><span class=teacher-nav-label>'+sections[i]+'</span>'+adminWaitingBadge('menu:'+i),'navigate('+i+')',i===page?'selected':'')).join('')
  m.innerHTML=`<div class="teacher${page===0?' teacher-overview':''}"><nav aria-label="Teacher menu">${nav}</nav><div style="min-width:0">
  <div class=bar>${page===0?'<span style="margin-right:auto" aria-hidden="true"></span>':'<h1>'+sections[page]+'</h1>'}${page===3||page===5||selected===-1?(live?badge('Shared question bank'):badge('Local data')):live?badge(people.length+' accounts · Live updates'):badge('Demo · 30 fictional students')}${live?.admin&&[0,1,2,4,6,8].includes(page)&&!(page===6&&mailMode==='custom')?classFilterMenu():''}${page<3&&selected!==-1?selectMenu('Reporting period',reportingPeriods.map(periodLabel),periodLabel(period),'setReportingPeriod(this.selectedIndex)'):''}</div>
  <div class=teacher-content>${view(people,rows)}</div></div></div>`
  if(live?.admin&&live.waiting)applyAdminWaiting(live.waiting)
  for(const el of m.querySelectorAll('[data-sort-scroll]')){const pos=scrollPositions.get(el.dataset.sortScroll);if(pos){el.scrollLeft=pos.left;el.scrollTop=pos.top}}
  if(focusKey!==undefined&&focusCol!==undefined){const target=Array.from(m.querySelectorAll('button[data-sort-col]')).find(b=>b.dataset.sortCol===focusCol&&b.closest('table')?.dataset.sortKey===focusKey);target?.focus({preventScroll:true})}
  if(page===3&&document.getElementById('imports'))panel()
  if(page===6&&mailMode==='custom')customMailSync()
}

function draw(v){mode=v;if(live){if(!live.admin){if(v==='admin')return;syncProgress();sendPresence()}}else try{saveLocal();local=true}catch{local=false}
let [n,a]=stats(d.log),p=stats(allLog())[2]+lifetimeParagraphPoints()+(live&&!live.admin?cw.total:0),run=d.run,done=run?.rows.every(r=>r.done),per=i=>stats(d.log.filter(x=>group(topic(x.id))==i))
const checkedParagraphs=Object.values(d.paragraphs||{}).filter(r=>r.tries.some(t=>t>0))
const paragraphGaps=checkedParagraphs.reduce((sum,r)=>sum+r.tries.length,0)
const firstCorrect=checkedParagraphs.reduce((sum,r)=>sum+r.locked.filter((locked,i)=>locked&&r.tries[i]===1).length,0)
if(paragraphGaps){a=Math.round(100*(d.log.filter(x=>x.ok).length+firstCorrect)/(n+paragraphGaps))+'%'}
document.querySelector('header').innerHTML='<strong class="app-brand"><img class="brand-wordmark" src="/assets/bobblab-brand-v1.png" alt="bobblab — Imaginations running wild." width="768" height="256"></strong>'+(v==='home'?'':'<span><b>'+p+'</b> all-time points</span><span><b>'+a+'</b> level accuracy</span>')+' Oliver '+(v=='play'?'':btn(v=='admin'?'Student':'Admin',v=='admin'?'draw(0)':'draw(2)'))+(local?'':'<small>Session only</small>')
if(v==='admin')document.querySelector('header').innerHTML='<strong class="app-brand"><img class="brand-wordmark" src="/assets/bobblab-brand-v1.png" alt="bobblab — Imaginations running wild." width="768" height="256"></strong> Teacher demo '+btn('Student view','draw(0)')+(local?'':'<small>Session only</small>')
if(live)document.querySelector('header').innerHTML='<strong class="app-brand"><img class="brand-wordmark" src="/assets/bobblab-brand-v1.png" alt="bobblab — Imaginations running wild." width="768" height="256"></strong>'+(live.admin?escapeStop(live.adminName||'Teacher'):live.name)+(live.admin?'':' <span id=save-status class=save-status role=status aria-live=polite></span>')+btn('Log out','logout()')
studentShell(v)
if(live&&!live.admin)showSaveStatus()
if(v=='home')m.innerHTML=renderDashboard(run,done,p,stats(d.log)[1])
if(v==='paragraphs')m.innerHTML=renderParagraphDashboard()
if(v==='hub')m.innerHTML=cwHub()
if(v==='challenge')m.innerHTML=cwChallenge()
if(v==='achievements')m.innerHTML=renderMyAchievements()
if(v==='avatar')m.innerHTML=avatarEditor()
if(v==='paragraph')m.innerHTML=renderParagraph()
if(v=='play'){let s=bank[run.i];m.innerHTML='<div class=bar>'+(done?'':btn('← Skills','draw(0)'))+'<h2>'+(s?.name||(run.i==-1?'Mixed practice':'Review mistakes'))+(s&&hasSet2(group(run.i))?' · Set '+practiceSet(run):'')+' <small>Years '+bands[bandNumber]+'</small></h2>'+btn('Teach Me','help('+(s?run.i:topic((run.rows.find(r=>!r.done)||run.rows[0]).id))+')','teach')+'<div class=meter>'+run.rows.map(r=>'<span class="'+(r.done?'fill':'')+'"></span>').join('')+'</div>'+run.rows.filter(r=>r.done).length+' of '+run.rows.length+' complete</div>'+(practiceSet(run)===2?practiceInstructions(run):'')+run.rows.map((r,j)=>row(r,j,!s,flash?.[0]===j?flash[1]:0)).join('')+(done?completionBar(run):'')}
flash=null;if(v==='admin')teacherView()
if(typeof deskAfterDraw==='function')deskAfterDraw(v)
if(live&&!live.admin){avatarPaintAll();if(v==='avatar')avatarRefresh()}
}
let presenceBusy=false, rosterBusy=false
async function sendPresence(){
 if(!live||live.admin||presenceBusy)return
 const run=d.run,playing=mode==='play'&&run,paragraph=mode==='paragraph'?paragraphRecord():null
 const screen=document.hidden?'away':(mode==='challenge'||(typeof deskChallengeIsOpen==='function'&&deskChallengeIsOpen()))?'challenge':mode==='paragraphs'?'paragraphs':paragraph?(paragraph.locked.every(Boolean)?'complete':'play'):playing?(run.rows.every(r=>r.done)?'complete':'play'):'home'
 const skill=playing?(run.i>=35?group(run.i):run.i):-1
 presenceBusy=true;const owner=live.uid;
 try{const data=await request('presence',{screen,band:bandNumber,skill:skill>=-2&&skill<35?skill:-1,set:playing?practiceSet(run):undefined,genre:paragraph?paragraphGenre:undefined,done:paragraph?paragraph.locked.filter(Boolean).length:playing?run.rows.filter(r=>r.done).length:0,total:paragraph?paragraph.locked.length:playing?run.rows.length:0});if(live?.uid===owner)applyPublicationUnread(data.publicationUnread,data.authorActivityUnread)}catch{}finally{presenceBusy=false}
}
// Apply the server's version-bound roster change atomically. Never modify the
// current roster until the whole patch is validated; a missed version prompts
// a complete reload on the next poll.
function mergeRosterDelta(current,patch,base){
 if(!patch||patch.base!==base||!Array.isArray(patch.order)||!Array.isArray(patch.rows)||!Array.isArray(patch.metadata))return null
 const validUid=uid=>Number.isSafeInteger(uid)&&uid>0
 const map=new Map(current.map(p=>[p.uid,p])),seen=new Set()
 const order=new Set(patch.order)
 if(order.size!==patch.order.length||patch.order.some(uid=>!validUid(uid)))return null
 for(const p of patch.rows){
  if(!p||!validUid(p.uid)||!order.has(p.uid)||seen.has(p.uid)||!Array.isArray(p.rounds)||!Array.isArray(p.paragraphs))return null
  seen.add(p.uid);map.set(p.uid,p)
 }
 for(const p of patch.metadata){
  if(!p||!validUid(p.uid)||!order.has(p.uid)||seen.has(p.uid)||!map.has(p.uid))return null
  if(['id','rounds','paragraphs','lastDay'].some(key=>Object.hasOwn(p,key)))return null
  seen.add(p.uid)
  const {rounds,paragraphs,lastDay}=map.get(p.uid)
  map.set(p.uid,{...p,rounds,paragraphs,lastDay})
 }
 if(patch.order.some(uid=>!map.has(uid)))return null
 return patch.order.map((uid,id)=>{const p=map.get(uid);return p.id===id?p:{...p,id}})
}
async function refreshRoster(){
 if(!live?.admin||mode!=='admin'||(page>=3&&!(page===4&&live.owner))||selected!==null||document.hidden||rosterBusy||groupBusy)return
 rosterBusy=true
 const viewPage=page,viewTab=resultsTab,base=live.rosterVersion,epoch=rosterEpoch
 try{
  const data=await request('roster',{summary:true,known:base,delta:true})
  if(mode!=='admin'||(page>=3&&!(page===4&&live.owner))||selected!==null||page!==viewPage||(page===2&&resultsTab!==viewTab)||groupBusy||epoch!==rosterEpoch||live.rosterVersion!==base)return
  if(data.unchanged===true)return
  const nextRoster=Array.isArray(data.roster)?data.roster:mergeRosterDelta(roster,data.rosterDelta,base)
  if(!nextRoster){live.rosterVersion=null;return}
  // Metadata-only changes leave the same derived rounds and positional IDs.
  const roundsChanged=nextRoster.length!==roster.length||nextRoster.some((p,i)=>p.uid!==roster[i]?.uid||p.rounds!==roster[i]?.rounds)
  // Accounts only needs account metadata, not a redraw for every practice answer.
  const accountsChanged=viewPage!==4||nextRoster.length!==roster.length||nextRoster.some((p,i)=>['uid','name','username','band','classId','verified','emailConfirmed','paused','newlyActivated'].some(k=>p[k]!==roster[i]?.[k]))||(data.groups&&JSON.stringify(data.groups)!==JSON.stringify(live.groups))
  live.rosterVersion=data.rosterVersion||null
  const input=m.querySelector('input[aria-label="Find a student"],input[aria-label="Find a skill"]')
  const value=input?.value||'',focused=document.activeElement===input
  roster.splice(0,roster.length,...nextRoster);if(data.groups)live.groups=data.groups
  if(roundsChanged)allRounds=roster.flatMap(p=>p.rounds.map(r=>({...r,student:p.id})))
  if(!accountsChanged)return
  const recoveryOpen=viewPage===4&&m.querySelector('details.box')?.open
  teacherView()
  if(recoveryOpen){const recovery=m.querySelector('details.box');if(recovery)recovery.open=true}
  const next=m.querySelector('input[aria-label="Find a student"],input[aria-label="Find a skill"]')
  if(next){next.value=value;searchRows(value);if(focused)next.focus({preventScroll:true})}
 }catch{}finally{rosterBusy=false}
}
let adminWaitingBusy=false
async function refreshAdminWaiting(){
 if(!live?.admin||mode!=='admin'||document.hidden||adminWaitingBusy)return
 adminWaitingBusy=true
 try{await request('admin-waiting')}catch{}finally{adminWaitingBusy=false}
}
if(live){
 if(live.admin){setInterval(()=>{if((page<3||page===4&&live?.owner)&&selected===null)refreshRoster();else refreshAdminWaiting()},10000);document.addEventListener('visibilitychange',refreshAdminWaiting)}
 else{setInterval(()=>{if(!document.hidden)sendPresence()},10000);document.addEventListener('visibilitychange',sendPresence)}
}
const render=draw;draw=v=>render(['home','play','admin'][v]||v);if(live?.admin&&live.owner&&location.search==='?accounts')page=4;if(live&&!live.admin)openHub();else draw(live?.admin?2:0)
