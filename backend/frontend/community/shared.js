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
