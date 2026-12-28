let saving=null,confirmedState='',deltaBaseline='',latestState='',saveAttempt=null,saveBaseRev=live?.rev,saveError='',retryTimer=0,retryCount=0,backupAvailable=false,loadedDraft=null,recoveryCandidate=null,sourceBackup=null
let gradeEvents=[],legacyGradeSnapshot=''
function recordScore(event){if(live?.grading===1)gradeEvents.push({...event,band:bandNumber})}
const newSaveId=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
const draftPrefix=live&&!live.admin?'skillslab.unsaved.v1.'+live.uid+'.':''
const tabDraftKey=draftPrefix+'tab'
const draftKey=draftPrefix?draftPrefix+newSaveId():''
function readDraft(raw){
 try{const v=JSON.parse(raw);if(v?.attempt?.sameLatest){v.attempt.state=v.latest;delete v.attempt.sameLatest}return v&&v.uid===live.uid&&typeof v.latest==='string'&&Number.isInteger(v.baseRev)?v:null}catch{return null}
}
function localDraftCandidates(){
 try{return Object.keys(localStorage).filter(k=>k.startsWith(draftPrefix)).map(key=>({key,raw:localStorage.getItem(key)})).map(x=>({...x,draft:readDraft(x.raw)})).filter(x=>x.draft).sort((a,b)=>b.draft.at-a.draft.at)}catch{return []}
}
function loadDraft(){
 if(!draftPrefix)return null
 let raw=null
 try{raw=sessionStorage.getItem(tabDraftKey)}catch{}
 const draft=readDraft(raw)
 if(draft){
  sourceBackup={key:draft.key,raw}
  return draft
 }
 recoveryCandidate=localDraftCandidates()[0]||null
 return null
}
function removeSourceBackup(){
 if(!sourceBackup)return
 try{if(localStorage.getItem(sourceBackup.key)===sourceBackup.raw)localStorage.removeItem(sourceBackup.key)}catch{}
 sourceBackup=null
}
function clearDraft(){
 try{sessionStorage.removeItem(tabDraftKey)}catch{}
 try{localStorage.removeItem(draftKey)}catch{}
 removeSourceBackup()
 backupAvailable=false
}
function dirtySave(){return !!saveAttempt||!!legacyGradeSnapshot||gradeEvents.length>0||latestState!==confirmedState}
function persistDraft(){
 if(!draftPrefix||!dirtySave())return
 const attempt=saveAttempt?.state===latestState?{...saveAttempt,state:undefined,sameLatest:true}:saveAttempt
 const raw=JSON.stringify({uid:live.uid,key:draftKey,at:Date.now(),baseRev:saveBaseRev,latest:latestState,attempt,...(live.grading===1?{gradeEvents,legacyGradeSnapshot}: {})})
 let backed=false
 try{sessionStorage.setItem(tabDraftKey,raw);backed=true}catch{}
 try{localStorage.setItem(draftKey,raw);backed=true;removeSourceBackup()}catch{}
 backupAvailable=backed
}
function restoreDraft(){
 if(!recoveryCandidate)return
 if(!confirm('Resume the unsaved practice kept on this device?'))return
 try{sessionStorage.setItem(tabDraftKey,recoveryCandidate.raw);location.reload()}catch{alert('Unable to restore the local backup in this browser.')}
}
function downloadDraft(){
 const draft=dirtySave()?{uid:live.uid,baseRev:saveBaseRev,state:JSON.parse(latestState),gradeEvents}:recoveryCandidate?.draft
 if(!draft)return
 const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='bobblab-unsaved-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function useSavedProgress(){
 if(!confirm('Use the progress saved on the server instead? Any unsaved work in this tab will be discarded. Download a backup first if you need it.'))return
 clearDraft();latestState=confirmedState;saveAttempt=null;gradeEvents=[];legacyGradeSnapshot='';location.reload()
}
function showSaveStatus(){
 const el=document.getElementById('save-status')
 if(!el)return
 let kind='saved',message='Saved',actions=''
 if(saveError){
  kind='error';message=saveError==='conflict'?'Progress changed in another session. This tab cannot save. Please stop practising.':saveError==='session'?'Session ended. Log in again to recover unsaved progress.':saveError==='grading'?'This practice backup predates verified scoring. Download it and contact Admin before continuing.':'Progress could not be saved. Please contact Admin.'
  message+=backupAvailable?' Unsaved work is backed up on this device.':' Local backup is unavailable; keep this tab open.'
  actions='<button onclick="downloadDraft()">Download backup</button>'+(['conflict','grading'].includes(saveError)?'<button onclick="useSavedProgress()">Use saved progress</button>':'')
 }else if(dirtySave()){
  kind=retryTimer?'warning':'saving'
  message=retryTimer?'Connection interrupted — retrying automatically.': 'Saving…'
  if(retryTimer)message+=backupAvailable?' Unsaved work is backed up on this device.':' Local backup is unavailable; keep this tab open.'
  if(retryTimer)actions='<button onclick="retrySaveNow()">Retry now</button>'
 }else if(recoveryCandidate){
  kind='warning';message='Unsaved practice was found on this device.'
  actions='<button onclick="restoreDraft()">Review unsaved progress</button><button onclick="downloadDraft()">Download backup</button>'
 }
 el.dataset.kind=kind
 el.innerHTML='<span>'+message+'</span>'+actions
}
async function request(action,data={}){
 const controller=action==='save'||action==='studio'&&['save','chapter-save','create','chapter-create'].includes(data.action)?new AbortController():null
 const timer=controller?setTimeout(()=>controller.abort(),15000):null
 try{
  const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),...(controller?{signal:controller.signal}:{})})
  const out=await response.json().catch(()=>null)
  if(!response.ok||!out)throw Object.assign(Error(out?.error||'Connection interrupted.'),{status:response.ok?0:response.status,code:out?.code})
  if(live?.admin&&out.waiting)applyAdminWaiting(out.waiting)
  return out
 }finally{if(timer)clearTimeout(timer)}
}
function prepareDraft(){
 loadedDraft=loadDraft()
 if(!loadedDraft)return null
 const draft=loadedDraft
 try{
  const value=JSON.parse(draft.latest)
  if(!value?.levels||!Number.isInteger(value.practiceBand))throw Error('Invalid local draft')
  if(draft.attempt&&live.lastSaveId===draft.attempt.id&&live.rev===draft.attempt.rev+1){
   draft.baseRev=live.rev
   if(Array.isArray(draft.gradeEvents))draft.gradeEvents=draft.gradeEvents.slice(draft.attempt.grade?.length||0)
   if(draft.legacyGradeSnapshot===draft.attempt.state)draft.legacyGradeSnapshot=''
   if(draft.latest===draft.attempt.state&&!draft.gradeEvents?.length&&!draft.legacyGradeSnapshot){clearDraft();loadedDraft=null;return null}
   draft.attempt=null
  }
  if(draft.baseRev!==live.rev)saveError='conflict'
  if(live.grading===1){
   gradeEvents=Array.isArray(draft.gradeEvents)?draft.gradeEvents:[]
   legacyGradeSnapshot=typeof draft.legacyGradeSnapshot==='string'?draft.legacyGradeSnapshot:!Array.isArray(draft.gradeEvents)?draft.latest:''
  }
  return value
 }catch{loadedDraft=null;return null}
}
function initializeSaving(){
 if(!draftPrefix)return
 latestState=JSON.stringify(progressState())
 deltaBaseline=live.state?.levels?JSON.stringify(live.state):''
 if(!loadedDraft){confirmedState=latestState;return}
 confirmedState=''
 saveBaseRev=loadedDraft.baseRev
 saveAttempt=loadedDraft.attempt||null
 persistDraft()
}
function syncProgress(){
 if(!draftPrefix)return
 latestState=JSON.stringify(progressState())
 if(!dirtySave()){showSaveStatus();return}
 persistDraft()
 showSaveStatus()
 if(!saving&&!retryTimer&&!saveError)startSaving()
}
function retrySaveNow(){
 if(retryTimer){clearTimeout(retryTimer);retryTimer=0}
 if(!saving&&!saveError&&dirtySave())startSaving()
}
function startSaving(){
 if(saving||saveError||!dirtySave())return
 if(!saveAttempt){
  const state=legacyGradeSnapshot||latestState
  saveAttempt={id:newSaveId(),rev:live.rev,state}
  if(live.grading===1&&!legacyGradeSnapshot)saveAttempt.grade=gradeEvents.slice()
  if(live.progressDelta===1&&deltaBaseline&&typeof progressDelta!=='undefined'){
   const delta=progressDelta.encode(JSON.parse(deltaBaseline),JSON.parse(state))
   if(delta&&JSON.stringify(delta).length<state.length)saveAttempt.delta=delta
  }
 }
 persistDraft()
 showSaveStatus()
 const attempt=saveAttempt
 saving=(async()=>{
  try{
   const out=await request('save',{uid:live.uid,rev:attempt.rev,saveId:attempt.id,...(attempt.delta?{delta:attempt.delta}:{state:JSON.parse(attempt.state)}),...(attempt.grade?{grade:attempt.grade}:{})})
   live.rev=out.rev??attempt.rev+1
   saveBaseRev=live.rev
   confirmedState=attempt.state;deltaBaseline=attempt.state
   if(attempt.grade)gradeEvents=gradeEvents.slice(attempt.grade.length)
   if(legacyGradeSnapshot===attempt.state)legacyGradeSnapshot=''
   saveAttempt=null;retryCount=0
   if(dirtySave())persistDraft();else clearDraft()
  }catch(err){
   if(err.code==='grading_updated')saveError='grading'
   else if(err.status===409)saveError='conflict'
   else if(err.status===401||err.status===403)saveError='session'
   else if(err.status>=400&&err.status<500&&err.status!==408&&err.status!==429)saveError='rejected'
   else retryTimer=setTimeout(()=>{retryTimer=0;retrySaveNow()},Math.min(30000,1000*2**Math.min(++retryCount,5)))
   persistDraft()
  }finally{
   saving=null
   showSaveStatus()
   if(dirtySave()&&!retryTimer&&!saveError)startSaving()
   else if(!dirtySave()&&typeof cwLoad==='function'&&mode==='hub'&&!cw.loading)cwLoad('hub')
  }
 })()
}
if(live&&!live.admin){
 window.addEventListener('online',retrySaveNow)
 window.addEventListener('beforeunload',e=>{if(dirtySave()&&!backupAvailable){e.preventDefault();e.returnValue=''}})
}
if(live)window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function privateRecoveryCopies(){
 if(!live||live.admin)return []
 const prefixes=[draftPrefix,'skillsChallenge:'+live.uid+':','scribblab-studio-v1:'+live.uid+':']
 const copies=[]
 for(const storageName of ['localStorage','sessionStorage'])try{
  const storage=window[storageName]
  for(const key of Object.keys(storage))if(prefixes.some(prefix=>prefix&&key.startsWith(prefix)))copies.push([storage,key])
 }catch{}
 return copies
}
async function logout(){
 try{
  if(typeof studioCanLeave==='function'&&!await studioCanLeave())return
  if(typeof cwCanLeave==='function'&&!await cwCanLeave())return
  if(draftPrefix){
   syncProgress()
   if(saving)await saving
   if(dirtySave()&&!confirm(backupAvailable?'Progress has not yet reached the server. Log out anyway and keep the local backup?':'Progress has not been saved and no local backup is available. Log out anyway?'))return
  }
  const copies=privateRecoveryCopies()
  const clear=copies.length&&confirm('Using a shared device? Remove your local recovery copies when you log out? Choose OK to remove them (unsaved work in those copies will be lost), or Cancel to keep them for next time.')
  await request('logout')
  if(clear){let failed=false;for(const [storage,key] of copies)try{storage.removeItem(key)}catch{failed=true}if(failed)alert('Some local recovery copies could not be removed. Close this browser and clear its site data before sharing this device.')}
  location.replace('/')
 }catch(e){alert(e.message)}
}
async function manage(data){
 try{await request('manage',data);location.replace('/?accounts')}catch(e){alert(e.message)}
}
async function approveAccount(uid){
 if(!confirm('Approve this student to enter bobblab? Confirm you know who they are and have permission for them to join.'))return
 await manage({uid,approve:true})
}
function backupPanel(){
 const b=live.backup||{},last=b.latest,off=b.offsite||{};
 const remote=off.lastVerified?'Verified '+escapeStop(off.lastVerified.date)+' · '+off.counts.daily+' daily · '+off.counts.weekly+' weekly':off.busy?'Verifying…':off.enabled?'Waiting for first verified copy':'Not configured';
 return '<details class="box"><summary style="font-weight:650;cursor:pointer">Database recovery</summary><p><b>Encrypted offsite backup:</b> '+remote+'</p>'+(off.error?'<p role="status" style="color:#a52d38">'+escapeStop(off.error)+'</p>':'')+'<p>Daily local snapshots: '+(last?'Latest '+escapeStop(last.name.replace('skills-','').replace('.sqlite',''))+' · '+b.count+' retained':'No verified snapshot available yet')+'</p>'+(b.error?'<p role="status">'+escapeStop(b.error)+'</p>':'')+'<p><small>Local snapshots are on the Railway volume. Offsite copies, when configured, are encrypted before upload. A manual download contains private student records and password hashes; store it securely and do not share it.</small></p><div class=bar><button type="button" onclick="refreshBackupStatus()">Refresh status</button>'+(last?'<a href="/api/admin/backup.sqlite" onclick="return confirm(\'This backup contains private student data. Store it securely and do not share it. Download the latest verified snapshot?\')">Download latest backup</a>':'')+'</div></details>'
}
async function refreshBackupStatus(){try{live.backup=await request('backup-status');teacherView()}catch(e){alert(e.message)}}

function liveAccounts(people){
 if(!live.owner)return ''
 const priority=p=>p.newlyActivated?2:!p.verified&&p.emailConfirmed&&!p.paused?1:0
 return table(['Student','Username','Years','Email','Access','Academy','Plus','Action'],[...people].sort((a,b)=>priority(b)-priority(a)).map(p=>[p.name,p.username,sortCell(bands[p.band],p.band),p.emailConfirmed?'Verified':'Pending',(p.paused?'Paused':p.verified?'Active':p.emailConfirmed?'Awaiting approval':'Awaiting email confirmation')+(p.newlyActivated?' <span class="pill" style="background:#e3f1ff;color:#124d9d">New</span>':'') ,'<input type=checkbox aria-label="Academy access for '+escapeStop(p.name)+'" '+(p.academy?'checked':'')+' onchange="manage({uid:'+p.uid+',academy:this.checked})">','<input type=checkbox aria-label="Plus access for '+escapeStop(p.name)+'" '+(p.plus?'checked':'')+' onchange="manage({uid:'+p.uid+',plus:this.checked})">',(!p.verified&&p.emailConfirmed&&!p.paused?btn('Approve','approveAccount('+p.uid+')','blue')+' ':'')+(p.newlyActivated?btn('Mark seen','manage({uid:'+p.uid+',activationSeen:true})')+' ':'')+btn(p.paused?'Restore':'Pause','manage({uid:'+p.uid+',paused:'+!p.paused+'})')]),{key:'live-accounts'})+backupPanel()
}

const bank=`Powerful Verbs|Replace the highlighted words with one precise verb.|High above the gorge, an eagle [flew round and round] until it spotted a rabbit.:circled:dived:hovered|Without waking the cat, a field mouse [moved slowly and quietly] across the kitchen tiles.:crept:bounded:scampered|As the storm broke, rain [fell in heavy sheets] across the oval.:poured:drizzled:sprinkled|Spotting a gap between the defenders, Mia [ran at full speed] towards the try line.:sprinted:jogged:trotted|After three days without food, the wolf [ate every scrap of] its meal in seconds.:devoured:nibbled:sampled
Precise Adjectives|Choose the adjective that fits.|A window you can see through:transparent|A towel soaked in water:sodden|A path covered in ice:slippery|A vase that breaks easily:fragile|A room without light:dark
Fancy Colours|Match the shade to its colour.|Cerulean:blue|Crimson:red|Emerald:green|Ivory:white|Amber:golden yellow
Replacing VERY|Replace both words.|Very tired:exhausted|Very big:enormous|Very scared:terrified|Very hungry:starving|Very small:tiny
Sophisticated Vocab|Upgrade everyday vocabulary with a precise alternative.|Brave:courageous|Silent:quiet|Rapid:fast|Cheerful:happy|Difficult:hard
Sensory Language|Complete the sentence with a vivid sensory phrase.|A sharp whistle:hearing|A bitter flavour:taste|A rough blanket:touch|A flash of silver:sight|A whiff of smoke:smell
Replacing Adverbs|Replace the highlighted verb and adverb with a precise alternative.|Mia [ran quickly] towards the gate.:sprinted:dashed:raced|Ben [walked slowly] home.:trudged:plodded:ambled|She [spoke quietly].:whispered:murmured:muttered|He [pulled hard] on the rope.:yanked:tugged:heaved|The engine [shook violently].:shuddered:juddered:rattled
Quadruple Verbs|Choose the last action that fits.|Diving in, Max kicked, surfaced and __ for air.:gasped|Taking aim, Liv steadied her bow, drew the string and __ the arrow.:released|Opening the book, Ben found his page, sat down and __ aloud.:read|Grabbing a bowl, Jo added flour, cracked an egg and __ the batter.:whisked|Reaching the door, Ali found his key, unlocked the door and __ inside.:stepped
Triple Descriptors|Choose the third descriptive group.|With its steep cliffs, icy peaks and __, the mountain loomed.:rocky slopes|With its soft fur, pointed ears and __, the kitten purred.:tiny paws|With its brass bell, shiny handlebars and __, the bike gleamed.:silver spokes|With its salty waves, white sand and __, the beach beckoned.:tidal pools|With its tall mast, white sails and __, the yacht glided past.:wooden deck
Information Adders|Choose WHO for people, WHICH for objects or WHERE for places in these sentences.|My aunt, __ sings opera, waved.:who|The vase, __ had cracked, leaked.:which|The park, __ we met, closed.:where|Sam, __ lives nearby, called.:who|The jetty, __ we fish, collapsed.:where
Phrase Injectors|Choose the phrase that explains the detail.|She checked the lock again, __.:wondering if the door was secure|He whispered, __.:for fear of waking the baby|The dam burst, __.:thus flooding the valley|She won the race, __.:which earned her a medal|He wrapped the vase, __.:with a layer of bubble wrap
Double Hand|Choose the missing object.|A bow in one hand, __ in the other, she aimed.:an arrow|A bucket in one hand, __ in the other, he built a sandcastle.:a spade|A palette in one hand, __ in the other, she painted.:a brush|A bat in one hand, __ in the other, he walked to the cricket nets.:a helmet|A bowl in one hand, __ in the other, he whisked eggs.:a whisk
A / And / Name|Match the two roles to the action.|A pilot and flight instructor, Jo __.:landed the plane|A baker and pastry chef, Kim __.:iced the cake|A vet and animal rescuer, Ted __.:treated the injured koala|A poet and novelist, Lea __.:signed her new book|A sailor and navigator, Max __.:plotted a sea route
Em Dash Descriptors|Choose the pair between the dashes.|The ice — __ — cracked.:thin and brittle|The soup — __ — steamed.:hot and spicy|The puppy — __ — barked.:fluffy and playful|The cave — __ — echoed.:deep and rocky|The trumpet — __ — gleamed.:brass and polished
Context Starts|Choose the opening that expresses the clue.|Absence • __ a sound, she slipped away.:Without|Contrast • __ the rain, we played outside.:Despite|Alternative • __ driving, we walked.:Instead of|Source • __ the forecast, rain was due.:According to|Purpose • __ saving water, we installed a tank.:With a view to
WHERE Starts|Complete the location.|__ the bridge, fish swam between the pylons.:Beneath|__ the summit, a flag flew from the highest point.:At|__ the two houses, a narrow lane ran.:Between|__ the clouds, the jet flew in clear sky.:Above|__ the locked chest, a jewel lay hidden.:Inside
WHEN Starts|Choose the opening that matches the time clue.|Earlier • __ the race began, we warmed up.:Before|Later • __ crossing the finish line, we collected medals.:After|Throughout • __ the entire concert, we stayed silent.:During|Simultaneous • __ Dad cooked, I set the table.:While|Starting point • __ last July, we have lived here.:Since
WHY Starts|Choose the cause.|Because of __, the river flooded.:heavy rain|Due to __, the plane could not land safely.:thick fog|Because of __, the cake burnt.:the extra hour in the oven|Due to __, my bike needed a new tube.:a puncture|Because of __, we needed candles indoors.:a blackout
ING Starts|Match the opening action.|__ through the pool, I practised freestyle.:Swimming|__ the dough, I dusted my hands with flour.:Kneading|__ down the slope, I gripped my ski poles.:Skiing|__ the guitar, I broke a string.:Strumming|__ a hole, I struck rock with my shovel.:Digging
Feeling Starts|Choose the feeling suggested.|__ by the joke, she burst out laughing.:Amused|__ by the unfair decision, he shook with rage.:Enraged|__ by the sudden crash, I jumped in fright.:Startled|__ by the good news, she danced for joy.:Delighted|__ by the puzzle, he scratched his head in confusion.:Baffled
Advanced Starts|Identify the opening.|Like a rocket, she shot away.:Simile|Perhaps he forgot.:Probability|Silently, she crept away.:Adverb of manner|The ocean roared.:Noun group|Probably, we will win.:Probability
Weak Verbs|Replace the phrase with one past-tense verb.|was waiting:waited|got a prize for winning:won|had a discussion about:discussed|gave a loud shout:shouted|was running:ran
Stop Words|Which word can go without changing the fact?|The dog actually barked.:actually|I basically finished my homework.:basically|She simply smiled. Remove the filler.:simply|We literally walked home. Remove the emphasis.:literally|The film was really funny. Remove the intensifier.:really
Concise Writing|Choose the shorter equivalent.|At this point in time:now|In the event that:if|Due to the fact that:because|Prior to:before|In order to:to
Figurative Language|Identify the technique.|Her smile was like sunshine.:Simile|The classroom was a zoo.:Metaphor|The wind whispered my name.:Personification|Six slippery snakes slid south.:Alliteration|Pop! Bang! Hiss!:Onomatopoeia
Author Sentences|Choose the sentence that performs the requested narrative function.|Ben slammed the gate.:Action|His coat was long and grey.:Description|Could the map be wrong, he wondered.:Thinking|He felt utterly alone.:Feeling|An uneasy silence hung over the town.:Atmosphere
Show, Don’t Tell|Type the phrase that best shows the requested quality.|Nervous:Her knees trembled before the speech.|Angry:He clenched his fists and slammed the door.|Exhausted:His eyelids kept drooping.|Excited:She bounced as the tickets arrived.|Embarrassed:His cheeks burned as everyone laughed.
Building Tension|Choose the next paragraph in the six-part story.|After WHO:WHERE|After WHERE:WHAT|After WHAT:TENSION|After TENSION:COMPLICATION|After COMPLICATION:RESOLUTION
Persuasive Hooks|Match the opening to its topic.|School starting later:Why does learning begin before we are awake?|Plastic waste:That bottle could outlive us all.|Free reading:One library card unlocks a thousand worlds.|Road safety:One speeding car. One school crossing.|Playgrounds:Where did all the swings go?
Connectives|Choose a starter for the stated purpose.|Introduce the first reason:Firstly|Add another reason:Furthermore|Introduce a contrast:However|Introduce an example:For instance|Wrap up the argument:In conclusion
Persuasive Devices|Name the device.|Who would want a polluted beach?:Rhetorical question|Together we can protect our coast.:Inclusive language|Cleaner, greener, safer.:Rule of three|We must act. We must care. We must change.:Repetition|A defenceless puppy whimpered in pain.:Emotive language
Modality|Choose the expression matching the clue.|Obligation • Schools __ provide water.:must|Possibility • The idea __ work.:might|Advice • You __ consider both sides.:should|Certainty • This __ happen tomorrow.:will definitely|Prohibition • Visitors __ enter this area.:must not
Using Evidence|Which evidence directly supports the claim?|Shade cools playgrounds.:The shaded bench measured 8°C cooler.|Students want a library club.:Most pupils voted to join the club.|The new bus saves time.:The trip now takes ten fewer minutes.|Our garden attracts wildlife.:We counted twice as many butterflies.|The refill station cuts waste.:Fewer bottles appeared in the bins.
Punctuation|Choose the missing mark.|Where is my hat__:question mark|I packed apples__ pears and plums.:comma|The dog__s collar is red.:apostrophe|I need three things__ glue, paper and string.:colon|The sun has set__ (plain statement):full stop
Grammar|Choose the missing word.|Yesterday we __ to the pool.:went|The dogs __ barking now.:are|My sister __ a new bike.:has|I __ ready now.:am|Tomorrow we __ visit Gran.:will`.split('\n').map(r=>{let [name,h,...a]=r.split('|');return {name,h,a:a.map(v=>v.split(':'))}})
