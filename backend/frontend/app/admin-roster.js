let page=0,filterBy='All students',period=7,selected=null,reportBand='All levels',reportSet='All sets',resultsTab='skills',activityTab='skills',paragraphScope='period',paragraphReportBand='All levels'
let classFilter='all',groupTeachers=[],groupBusy=false,groupError='',teacherInvite=null,rosterEpoch=0
const classMatches=p=>classFilter==='all'||Number(p.classId||0)===Number(classFilter)
const classMatchesUid=uid=>classMatches(roster.find(p=>p.uid===uid)||{})
function classFilterMenu(){
 const choices=[{id:'all',name:'All classes'},{id:0,name:'Unassigned'},...(live?.groups||[])]
 return '<label>Class <select aria-label="Filter by class" onchange="setClassFilter(this.value)">'+choices.map(g=>'<option value="'+g.id+'" '+(String(g.id)===classFilter?'selected':'')+'>'+escapeStop(g.name)+(g.archived?' (archived)':'')+'</option>').join('')+'</select></label>'
}
function setClassFilter(value){
 if(page===8&&cwReviewBlocked()||page===6&&(weeklyLive.sending||weeklyLive.changing)){teacherView();return}
 classFilter=value;selected=null
 if(page===8&&cw.review)cwReviewNormalize()
 if(page===6){weeklyLive.data=null;loadWeeklyPreview()}else teacherView()
}
function classAssignment(p){
 const current=p.classId||0,options=[{id:0,name:'Unassigned'},...(live?.groups||[]).filter(g=>!g.archived||g.id===current)]
 return '<select class=class-assignment aria-label="Class for '+escapeStop(p.name)+'" onchange="groupAdmin(\'assign\',{uid:'+p.uid+',classId:Number(this.value)})">'+options.map(g=>'<option value="'+g.id+'" '+(g.id===current?'selected':'')+'>'+escapeStop(g.name)+(g.archived?' (archived)':'')+'</option>').join('')+'</select>'
}
async function groupAdmin(action,attrs={}){
 if(groupBusy)return
 groupBusy=true;groupError='';rosterEpoch++
 try{
  const result=await request('admin-groups',{action,...attrs})
  live.groups=result.classes;groupTeachers=result.teachers||[]
  live.rosterVersion=null;roster.splice(0,roster.length,...result.roster);allRounds=roster.flatMap(p=>p.rounds.map(r=>({...r,student:p.id})))
  if(result.inviteLink){
   const t=groupTeachers.find(t=>t.id===result.inviteId)
   if(t){
    teacherInvite={id:t.id,link:result.inviteLink}
    cwModal('Teacher password setup','<div class="cw-form"><div style="display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 16px;overflow-wrap:anywhere"><strong>Name</strong><span>'+escapeStop(t.name)+'</span><strong>Username</strong><span>'+escapeStop(t.username)+'</span><strong>Email</strong><span>'+escapeStop(t.email)+'</span></div><p>The email includes a private, one-time password setup link, valid for 24 hours from creation.</p><button id="teacher-invite-send" type=button class=blue onclick="sendTeacherInvite()" '+(live.ready?'':'disabled')+'>Send setup email</button><p id="teacher-invite-status" role=status>'+(!live.ready?'Email delivery is not configured. Copy the link instead.':'')+'</p><details><summary>Copy setup link instead</summary><textarea id="teacher-invite-link" readonly rows=3 style="width:100%;box-sizing:border-box;margin:8px 0">'+escapeStop(result.inviteLink)+'</textarea><button type=button onclick="copyTeacherInvite()">Copy setup link</button></details></div>')
   }
  }
 }catch(e){groupError=e.message;alert(e.message)}
 finally{groupBusy=false;teacherView()}
}
async function sendTeacherInvite(){
 const invite=teacherInvite,button=document.getElementById('teacher-invite-send'),status=document.getElementById('teacher-invite-status')
 if(!invite||!button||button.disabled)return
 const token=new URL(invite.link).hash.slice('#reset='.length)
 button.disabled=true;button.textContent='Sending…';status.textContent=''
 try{
  const result=await request('teacher-invite-email',{id:invite.id,token})
  button.textContent='Email sent ✓';status.textContent='Accepted for delivery to '+result.email+'.'
 }catch(e){button.textContent='Retry send';button.disabled=false;status.textContent=e.message}
}
async function copyTeacherInvite(){const el=document.querySelector('#teacher-invite-link');try{await navigator.clipboard.writeText(el.value);alert('Setup link copied.')}catch{el.select();alert('Select and copy the link manually.')}} 
function addTeacher(){
 cwModal('Add teacher','<form class=cw-form onsubmit="createTeacher(event)">'+cwField('Full name','name','','text',true)+cwField('Username','username','','text',true)+'<small>Example: Mr P. Usernames are not case-sensitive.</small>'+cwField('Email address','email','','email',true)+'<small>Teachers can manage activities, challenges, student work, class assignments and mailouts. Only the owner can change platform settings.</small><button class=blue>Create and generate setup link</button></form>')
}
async function createTeacher(event){event.preventDefault();await groupAdmin('teacher-create',Object.fromEntries(new FormData(event.currentTarget)))}
function teacherAccountsView(){
 return '<div class=bar>'+btn('Add teacher','addTeacher()','blue')+btn('Refresh',"groupAdmin('view')")+'</div><p>Teacher accounts manage learning and student communication. Class setup, teacher accounts and platform settings are owner-only. Keep setup links private.</p>'+table(['Name','Username','Email','Status','Action'],[['Owner','admin','—','Active (protected)','—'],...groupTeachers.map(t=>[escapeStop(t.name),escapeStop(t.username),escapeStop(t.email),t.paused?'Paused':t.activated?'Active':'Setup pending',btn('Edit username','editTeacherUsername('+t.id+')')+' '+btn('Password setup link',"inviteTeacher("+t.id+")")+' '+(t.id===live.adminTeacherId?'This account':btn(t.paused?'Restore':'Pause',"groupAdmin('teacher-pause',{id:"+t.id+",paused:"+!t.paused+"})"))])],{key:'teacher-accounts'})
}
function editTeacherUsername(id){
 const t=groupTeachers.find(x=>x.id===id);if(!t)return
 cwModal('Edit username','<form class=cw-form onsubmit="saveTeacherUsername(event,'+id+')">'+cwField('Username','username',t.username,'text',true)+'<small>Spaces and capitals are allowed. The new username replaces the old one; the password stays the same.</small><button class=blue>Save username</button></form>')
}
async function saveTeacherUsername(event,id){event.preventDefault();const username=new FormData(event.currentTarget).get('username');await groupAdmin('teacher-username',{id,username});if(!groupError)document.querySelector('dialog').close()}
function inviteTeacher(id){if(confirm('Generate a new password setup / reset link for this teacher?'))groupAdmin('teacher-invite',{id})}
function classGroupsView(){
 return '<div class=bar>'+btn('Add class','editClass()','blue')+btn('Refresh',"groupAdmin('view')")+'</div><p>Give students their class registration code. Assign existing students using the Class column in Students.</p>'+table(['Class','Registration code','Students','Status','Actions'],(live.groups||[]).map(g=>[escapeStop(g.name),'<code>'+escapeStop(g.code)+'</code>',g.students,g.archived?'Archived':'Active',btn('Rename','editClass('+g.id+')')+' '+btn(g.archived?'Restore':'Archive','archiveClass('+g.id+','+!g.archived+')')+' '+btn('Edit code','editClassCode('+g.id+')')]),{key:'class-groups'})
}
function editClass(id=null){const g=(live.groups||[]).find(x=>x.id===id);cwModal(g?'Rename class':'Add class','<form class=cw-form onsubmit="saveClass(event,'+(id??'null')+')">'+cwField('Class name','name',g?.name||'','text',true)+'<button class=blue>Save class</button></form>')}
async function saveClass(event,id){event.preventDefault();const name=new FormData(event.currentTarget).get('name');await groupAdmin(id?'class-rename':'class-create',{id,name});if(!groupError)document.querySelector('dialog').close()}
function archiveClass(id,archived){if(confirm(archived?'Archive this class? Students retain their progress and existing membership, but its registration code stops working.':'Restore this class and its registration code?'))groupAdmin('class-archive',{id,archived})}
function editClassCode(id){
 const g=(live.groups||[]).find(x=>x.id===id);if(!g)return
 cwModal('Edit registration code · '+escapeStop(g.name),'<form class=cw-form onsubmit="saveClassCode(event,'+id+')"><label>Registration code<input name=code required minlength=6 maxlength=32 pattern="[A-Za-z0-9\\-]{6,32}" value="'+escapeStop(g.code)+'"></label><small>Use 6–32 letters, numbers or hyphens. Codes are case-sensitive. Changing the code does not affect existing students.</small><div class=cw-actions><button class=blue>Save code</button><button type=button onclick="rotateClassCode('+id+')">Generate random code</button></div></form>')
}
async function saveClassCode(event,id){event.preventDefault();const code=new FormData(event.currentTarget).get('code').trim();await groupAdmin('class-code',{id,code});if(!groupError)document.querySelector('dialog').close()}
async function rotateClassCode(id){if(confirm('Generate a new registration code? The old code will stop working.')){await groupAdmin('class-code',{id});if(!groupError)document.querySelector('dialog').close()}}
const reportingPeriods=[7,28,70,365,Infinity]
const periodLabel=p=>p===Infinity?'All time':'Last '+p+' days'
const paragraphRange=()=>period===Infinity?null:period
function setReportingPeriod(index){
 period=reportingPeriods[index]??7
 if(period===Infinity&&filterBy==='Improving')filterBy='All students'
 teacherView()
}
const reportingFilters=()=>Object.keys(filters).filter(f=>period!==Infinity||f!=='Improving')
let allRounds=roster.flatMap(p=>p.rounds.map(r=>({...r,student:p.id})))
function totals(rows){
  const n=rows.reduce((v,r)=>v+(r.n??(live?1:5)),0)
  const rate=n?Math.round(100*rows.reduce((v,r)=>v+r.correct,0)/n):null
  return {n,rate,accuracy:n?rate+'%':'—',completed:rows.reduce((v,r)=>v+(r.completedCount??Number(!!r.completed)),0),minutes:Math.round(rows.reduce((v,r)=>v+r.minutes,0)),skills:new Set(rows.map(r=>r.skill)).size}
}
function studentData(p){
  const current=totals(p.rounds.filter(r=>r.day<period))
  const previous=totals(p.rounds.filter(r=>r.day>=period&&r.day<2*period))
  const change=current.n&&previous.n?current.rate-previous.rate:null
  const paragraph=paragraphStats(p.paragraphs||[],paragraphRange()),previousParagraph=period===Infinity?{rate:null}:paragraphStats(p.paragraphs||[],2*period,period)
  const paragraphChange=paragraph.rate!==null&&previousParagraph.rate!==null?paragraph.rate-previousParagraph.rate:null
  const lifetime=paragraphStats(p.paragraphs||[]),day=live?p.lastDay:p.rounds[0]?.day
  const challengesCompleted=(p.challengeDays||[]).filter(day=>day>=0&&day<period).length
  return {...p,...current,change,paragraph,paragraphChange,lifetime,challengesCompleted,active:p.online&&!p.paused,last:day==null?(lifetime.started?'Date unknown':'Never'):day===0?'Today':day===1?'Yesterday':day+' days ago'}
}
function skillData(rows){
  return bank.slice(0,baseCount).map(({name},i)=>{
    const matches=rows.filter(r=>r.skill===i)
    return {name,i,...totals(matches),students:new Set(matches.map(r=>r.student)).size}
  })
}
const lowFirst=(a,b)=>(a.rate??101)-(b.rate??101)||b.n-a.n
const link=(name,action)=>btn(name,action,'link')
const badge=(name,style='')=>'<span class="pill '+style+'">'+name+'</span>'
const card=(title,value,note,ring='')=>'<div class=box><label>'+title+'</label>'+ring+'<b>'+value+'</b><small>'+note+'</small></div>'
const shortcutCard=(title,value,note,label,action)=>'<button type=button class="box online-card overview-shortcut" onclick="'+action+'"><span class=online-title>'+title+'</span><b>'+value+'</b><small>'+note+'</small></button>'
const onlineCard=count=>'<button type=button class="box online-card" onclick="navigate(1,\'Online now\')" aria-label="View '+count+' online '+(count===1?'student':'students')+'"><span class=online-title>Online now<span class="online-dot'+(count?' active':'')+'" aria-hidden=true></span></span><b>'+count+'</b></button>'
const ring=rate=>'<span class=ring style="--val:'+(rate||0)+'%"></span>'
// Shared admin sorting. Store sort state by table, not by column label globally.
const adminSortState=new Map()
const sortCell=(html,value)=>({html,value})
const sortMissing=v=>v===null||v===undefined||v===''||(typeof v==='number'&&!Number.isFinite(v))
function sortValue(cell){
 if(cell&&typeof cell==='object'&&Object.hasOwn(cell,'value'))return cell.value
 if(typeof cell==='number')return Number.isFinite(cell)?cell:null
 const text=String(cell??'').replace(/<[^>]*>/g,'').trim()
 if(!text||/^[—–-]$/.test(text))return null
 if(/^[+-]?\d[\d,]*(?:\.\d+)?%?$/.test(text))return Number(text.replace(/[,%]/g,''))
 return text
}
function compareSort(a,b,asc){
 const am=sortMissing(a),bm=sortMissing(b)
 if(am||bm)return am===bm?0:am?1:-1
 const cmp=typeof a==='number'&&typeof b==='number'?a-b:String(a).localeCompare(String(b),'en-AU',{numeric:true,sensitivity:'base'})
 return asc?cmp:-cmp
}
function sortedAdminRows(rows,state){
 return rows.map((row,i)=>({row,i})).sort((a,b)=>compareSort(sortValue(a.row[state.col]),sortValue(b.row[state.col]),state.asc)||a.i-b.i)
}
const sortArrow=(active,asc)=>active?(asc?'↑':'↓'):'↕'
const table=(titles,rows,options={})=>{
 const key=options.key||'admin-'+page+'-'+titles.join('-'),fallback=options.default||{col:0,asc:true}
 const state=adminSortState.get(key)||fallback
 adminSortState.set(key,state)
 const isSortable=i=>titles[i]!=='Action'&&!(options.unsortable||[]).includes(i)
 const headers=titles.map((x,i)=>{
  const label=options.headerLabels?.[i]?escapeStop(options.headerLabels[i]).replace(/\n/g,'<br> '):x
  if(!isSortable(i))return '<th scope="col">'+label+'</th>'
  const active=state.col===i
  return '<th scope="col" aria-sort="'+(active?(state.asc?'ascending':'descending'):'none')+'"><button type="button" class="sort-header'+(active?' sort-active':'')+'" '+(options.headerLabels?'title="'+escapeStop(x)+'" aria-label="Sort by '+escapeStop(x)+'" ':'')+'data-sort-col="'+i+'" onclick="sortAdminTable(this)"><span>'+label+'</span><span class="sort-arrow" aria-hidden="true">'+sortArrow(active,state.asc)+'</span></button></th>'
 }).join('')
 const body=sortedAdminRows(rows,state).map(({row,i})=>'<tr data-sort-index="'+i+'">'+row.map(cell=>{
  const html=cell&&typeof cell==='object'&&Object.hasOwn(cell,'html')?cell.html:cell
  const value=sortValue(cell)
  return '<td data-sort-value="'+escapeStop(JSON.stringify(sortMissing(value)?null:value))+'">'+html+'</td>'
 }).join('')+'</tr>').join('')
 const columns=options.widths?'<colgroup>'+options.widths.map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup>':''
 return '<div class="scroll" data-sort-scroll="'+escapeStop(key)+'"><table data-sort-key="'+escapeStop(key)+'">'+columns+'<thead><tr>'+headers+'</tr></thead><tbody>'+body+'</tbody></table>'+(rows.length?'':'<p>No matches for this filter.</p>')+'</div>'
}
function sortAdminTable(button){
 const t=button.closest('table[data-sort-key]'),col=Number(button.dataset.sortCol)
 if(!t||!Number.isInteger(col))return
 const key=t.dataset.sortKey,old=adminSortState.get(key),label=button.querySelector('span')?.textContent||''
 const asc=old?.col===col?!old.asc:/^(Student|Skill|Group|Years|Year band|Username|Genre|Current Activity|Email|Access|Status|Demo status|Last practice|Paragraph)$/.test(label)
 const state={col,asc};adminSortState.set(key,state)
 const value=row=>{try{return JSON.parse(row.cells[col]?.dataset.sortValue??'null')}catch{return null}}
 const body=t.tBodies[0]
 const rows=Array.from(body.rows).sort((a,b)=>compareSort(value(a),value(b),asc)||Number(a.dataset.sortIndex)-Number(b.dataset.sortIndex))
 // Move existing rows, retaining hidden search matches, controls and focus.
 for(const row of rows)body.appendChild(row)
 for(const b of t.querySelectorAll('.sort-header')){
  const active=Number(b.dataset.sortCol)===col
  b.classList.toggle('sort-active',active)
  b.closest('th').setAttribute('aria-sort',active?(asc?'ascending':'descending'):'none')
  b.querySelector('.sort-arrow').textContent=sortArrow(active,asc)
 }
}

const selectMenu=(label,options,value,action)=>'<select aria-label="'+label+'" onchange="'+action+'">'+options.map(x=>'<option'+(value===x?' selected':'')+'>'+x+'</option>').join('')+'</select>'
function navigate(index,filter='All students',id=null){
  if(live?.admin&&!live.owner&&[4,9,10].includes(index))return
  if(page===8){if(!cwReviewCanLeave())return;cw.submissionSeq=(cw.submissionSeq||0)+1;cw.review=null;cw.submissionLoading=false}
  if(index===5){index=3;activityTab='paragraphs'}
  page=index;filterBy=filter;selected=id;reportBand='All levels';if(page===2&&id!==null)resultsTab='skills';teacherView();window.scrollTo(0,0)
   if(page<3||page===4&&live?.owner)refreshRoster()
   if(page===7&&live?.admin)cwAdminLoad()
   if(page===8&&live?.admin)cwLoadSubmissions()
   if((page===9||page===10)&&live?.admin)groupAdmin('view')
   if(page===6&&live?.admin&&mailMode==='custom')loadCustomMail()
   else if(page===6&&live?.admin&&!weeklyLive.sending)loadWeeklyPreview((weeklyLive.view==='history'?weeklyLive.data?.history?.selectedUid:weeklyLive.data?.selectedUid)??undefined)
}
function studentLink(p){return link(p.name,'navigate(1,filterBy,'+p.id+')')}
const reportDay=86400000
const dateLabel=(d,opts)=>d.toLocaleDateString('en-AU',{...opts,timeZone:'UTC'})
function chartPlan(rows,p=period,now=Date.now()){
 const today=Math.floor((now+10*3600000)/reportDay)
 const asDate=age=>new Date((today-age)*reportDay)
 const result=[]
 if(p===7||p===28||p===70){
  const size=p===7?1:p===28?4:7
  for(let start=p-size;start>=0;start-=size){
   const d=asDate(start)
   result.push({lo:start,hi:start+size,label:size===1?(start?dateLabel(d,{weekday:'short'}):'Today'):dateLabel(d,{day:'numeric',month:'short'})})
  }
  return {buckets:result,caption:p===7?'Daily':p===28?'Four-day totals':'Weekly totals'}
 }
 const maxDay=p===Infinity?rows.reduce((n,r)=>Math.max(n,Number.isFinite(r.day)&&r.day>=0?r.day:0),0):p-1
 const oldest=asDate(maxDay),newest=asDate(0)
 const monthSpan=(newest.getUTCFullYear()-oldest.getUTCFullYear())*12+newest.getUTCMonth()-oldest.getUTCMonth()+1
 const size=p===Infinity?(monthSpan>48?12:monthSpan>12?3:1):1
 const startMonth=Math.floor(oldest.getUTCMonth()/size)*size
 for(let t=Date.UTC(oldest.getUTCFullYear(),startMonth,1);t<=newest.getTime();){
  const d=new Date(t),next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+size,1)
  const lo=Math.max(0,today-next/reportDay+1),hi=Math.min(maxDay+1,today-t/reportDay+1)
  const label=size===12?String(d.getUTCFullYear()):size===3?'Q'+(Math.floor(d.getUTCMonth()/3)+1)+' '+String(d.getUTCFullYear()).slice(-2):dateLabel(d,{month:'short',year:'2-digit'})
  if(hi>lo)result.push({lo,hi,label})
  t=next
 }
 return {buckets:result,caption:size===12?'Yearly totals':size===3?'Quarterly totals':'Monthly totals'}
}
