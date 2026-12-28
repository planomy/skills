// Old activation/reset links use a fragment that is invisible to the server.
// Route them to the account form even if an admin or another student is signed in.
if(/^#(?:activate|reset)=[a-f0-9]{64}$/.test(location.hash))location.replace('/?account=1'+location.hash)
const live=window.LAB
const registeredBand=live?.band??1
let bandNumber=registeredBand
// Stop Words uses its own two-stage question format at the existing skill index.
const stopWords=new Set("a an the and but or so yet nor for to of in on at by as up out off with from into onto over under about after since until is am are was were be been being has have had do does did done can could may might must will would shall need ought i you he she it we they me him her us them my your his our their its mine yours this that these those which who whom whose what where when why how if than not no yes all any some each every both few many much more most less very just only even quite too also still then now here there again once such should really".split(" "))
const stopData=[[["The dog was running as fast as it could across the grass.","The dog raced across the grass."],["The little boy was very happy when he got his new bike.","The boy grinned at his new bike."],["There was a bird that was sitting on the branch of the tree.","A bird perched on the tree branch."],["The rain was coming down so hard that the path was wet.","Heavy rain soaked the path."],["The girl was able to climb to the top of the hill.","The girl climbed the hill."],["The cat went into the box and then it fell asleep.","The cat climbed inside the box and slept."],["It was a very cold day and the wind was blowing hard.","An icy wind howled."],["The boy was looking at the sky and he saw a bright star.","The boy spotted a bright star overhead."],["The big waves came up onto the beach and made the sand wet.","Huge waves soaked the beach."],["The children were very quiet as they went into the library.","The children tiptoed into the library."]],[["The frightened rabbit was trying to get away from the fox that was chasing it.","The frightened rabbit sprinted away from the pursuing fox."],["The old gate was making a loud sound as it was being opened.","The old gate creaked as it opened."],["There were a lot of people who came to the hall to hear the speech.","A large crowd gathered inside the hall for the speech."],["The clouds were very dark and they were moving across the sky very quickly.","Dark clouds swept rapidly across the sky."],["The girl was so nervous that she could not make herself speak to the crowd.","Nervousness silenced the girl before the crowd."],["The students had to go to the creek so they could collect samples of the water.","The students visited the creek to collect water samples."],["The light from the moon was shining on the water and made it look silver.","Moonlight transformed the water into shimmering silver."],["The boy got his bag and then he ran out of the house.","Grabbing his bag, the boy dashed outside."],["The school should have a garden so that the students can learn how to grow vegetables.","A school garden would teach students vegetable-growing skills."],["The horse was moving slowly along the path because it was very tired.","Exhausted, the horse trudged along the path."]],[["The writer is trying to show that the character is lonely and that she does not have anyone that she can talk to.","The writer depicts the character's loneliness through her emotional isolation and absence of companionship."],["The man was feeling angry because of the fact that his friend had not told him the truth.","His friend's dishonesty enraged him."],["The waves were so powerful that they were able to break apart the rocks that were near the coast.","Powerful waves fractured the coastal rocks."],["The school should have more trees so that the students can have somewhere that is cool during lunch.","Planting additional trees would provide cooler lunchtime spaces for students."],["The girl was looking down at the floor because she did not want to look at him.","Avoiding his gaze, the girl stared at the floor."],["The music in the film is used to make the people who are watching feel more nervous.","The film's soundtrack intensifies the audience's anxiety."],["When the rain began to fall, the hikers had to find a place where they could stay dry.","As rain fell, the hikers searched for shelter."],["The character is not sure about what she should do because she has to make a difficult choice.","The character struggles with a difficult decision."],["There are many people who think that the park should be kept as a place for children to play.","Many people support preserving the park for children's recreation."],["The person who wrote the poem is trying to make the reader understand how sad the loss of a friend can be.","The poet conveys the grief of losing a friend."]],[["The author uses the setting of the empty house so that the reader can see that the character is very lonely.","The author's deserted setting emphasises the character's isolation."],["The director has used the dim lighting so that the people who are watching can understand that the character is in danger.","The director's dim lighting signals danger to the audience."],["The speaker uses the word we so that the people listening can feel that they are part of the issue.","The speaker's inclusive pronoun 'we' positions listeners as participants in the issue."],["The way that the character speaks to his brother shows that he does not have much respect for him.","The character's dialogue reveals his disrespect towards his brother."],["The writer is trying to show that people can be harmed by the way that other people judge them.","The writer exposes the damaging consequences of judgement."],["The music gets louder as the scene goes on so that it makes the audience feel that the danger is getting closer.","The soundtrack's increasing volume intensifies the audience's sense of approaching danger."],["The author has used the image of a cage to show that the character is not able to make her own choices.","The cage symbolises the character's restricted autonomy."],["The narrator only tells the story from her point of view so that we do not know what the other characters are thinking.","The narrator's limited perspective conceals other characters' thoughts."],["The speaker uses a question at the end of the speech so that people can think about what they should do next.","The speaker's concluding rhetorical question encourages listeners to consider their next action."],["The fact that the two characters react in different ways to the same event shows that they do not have the same values.","The characters' contrasting reactions reveal their divergent values."]],[["The author has used the image of the locked door to show that the character is unable to escape from the expectations that are placed on her by society. This is used to make the reader think about the way that society can limit people.","The locked door symbolises the character's confinement within societal expectations, prompting readers to confront restrictions on individual autonomy."],["The director shows the character from a low angle so that the audience can see that he has a lot of power over the other characters. This makes the scene feel as though he is in control.","Low-angle framing establishes the character's dominance, positioning audiences to recognise his authority over others."],["The speaker makes use of the pronoun we because she wants the audience to feel that they are all part of the same problem and that they can do something about it.","The speaker's inclusive pronoun 'we' constructs collective responsibility, encouraging audiences to participate in addressing the shared problem."],["The author does not let the reader know what the other characters are thinking. This means that the reader has to see the events in the story from the point of view of the narrator.","Restricted narration confines readers to the narrator's perspective, withholding access to other characters' thoughts."],["The character is shown to be silent when the other people are being treated badly. This is used to show that people can play a part in injustice even when they do not do anything themselves.","The character's silence foregrounds passive complicity, exposing how inaction perpetuates injustice."],["The poet keeps using the image of the sea throughout the poem to show that the memories of the past keep coming back to the person who is speaking.","Recurring maritime imagery conveys the speaker's persistent recollections of the past."],["The character begins the story as a person who believes that success is all about how much money he has. By the end of the story, he comes to see that his relationships are of greater importance to him.","The protagonist's transformation challenges materialistic definitions of success, privileging meaningful relationships over financial wealth."],["The writer puts the two descriptions of the neighbourhood next to each other so that the reader can see that people who live in the same place can have very different experiences of it.","Juxtaposed descriptions expose contrasting experiences within the same neighbourhood, complicating readers' understanding of shared environments."],["The speaker uses facts about the number of people who have lost their jobs to show that the issue is not just something that affects a few individuals. This helps the audience see how large the problem is.","Employment statistics establish the issue's widespread consequences, compelling audiences to recognise its systemic scale."],["The film ends without telling us whether the character has made the right choice. This means that the audience has to think about the decision for themselves rather than being told what to believe.","The ambiguous ending invites audiences to independently evaluate the protagonist's decision, resisting a prescribed moral judgement."]]]
const stopParts=text=>text.match(/\p{L}+(?:[’'-]\p{L}+)*|[^\p{L}]+/gu)||[]
const isStopWord=word=>stopWords.has(word.toLowerCase())
const isWord=part=>/^\p{L}/u.test(part)
function stopStats(text){
 const words=stopParts(text).filter(isWord)
 const stops=words.filter(isStopWord).length
 return {words:words.length,stops,percent:Math.round(100*stops/Math.max(1,words.length))}
}
function stopWordSet(level){
 const tip='Imagine a bus with one seat for every word. Stop words (the, and, with, can, for, so, etc.) are necessary grammatical glue, but too many leave fewer seats for contextual meaning. Click every stop word in the original, then type the stronger model sentence or passage exactly. Compare the word counts and seats reclaimed. Stop words are not wrong in themselves: keep the words you need for clarity.'+(level===4?' Aim for approximately 28% stop words in Year 12 analytical writing, as a guide to meaningful expression rather than a rigid rule.':'')
 return {tip,items:stopData[level].map(([prompt,answer])=>({prompt,answer,also:[],clue:'Identify the stop words, then reproduce the model.',stopActivity:true}))}
}
const courses=Array.from({length:5},(_,i)=>{const sets=practiceBank(i);sets[22]=stopWordSet(i);sets[25].tip='Identify the seven author sentence types: action (what happens), thinking (thoughts), feeling (emotions), description (details), atmosphere (mood), story (background information beyond the visible scene) and dialogue (spoken words). Choose the sentence whose main purpose matches the requested type.';return sets})
const offset=1000000
const secondCourses=courses.map((first,band)=>practiceSet2(band,first))
const topic=id=>id>=offset?Math.floor(((id-(isSet2Id(id)?set2Offset:offset))%350)/10):Math.floor(id/5)
const itemFor=id=>isSet2Id(id)?secondCourses[Math.floor((id-set2Offset)/350)]?.[topic(id)]?.items[id%10]:id>=offset?courses[Math.floor((id-offset)/350)]?.[topic(id)]?.items[id%10]:null
const courseIds=(i,set=1)=>Array.from({length:10},(_,j)=>(set===2?set2Offset:offset)+bandNumber*350+10*i+j)
const hasSet2=i=>set2Skills.includes(i)
const practiceSet=run=>run?.rows?.length&&run.rows.every(r=>isSet2Id(r.id))?2:1
const roundSet=round=>round?.ids?.length&&round.ids.every(isSet2Id)?2:1
function answerPair(id){
 const q=itemFor(id)
 return q?[q.prompt,q.answer,...(q.wrong||[])]:bank[topic(id)].a[id%5]
}
const cleanAnswer=s=>s.trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'").toLowerCase()
function checkWord(j,form){
 const r=d.run.rows[j],q=itemFor(r.id),text=cleanAnswer(form.elements.response.value)
 if(!text||r.done)return
 if(q.typedChoice){
  const k=r.opts.findIndex(w=>cleanAnswer(w)===text)
  if(k<0){form.querySelector('.vocab-retry').textContent='Check the spelling of a suggested alternative and try again.';form.elements.response.focus();return}
  if(r.tried?.includes(k)){form.querySelector('.vocab-retry').textContent='Choose a different alternative.';return}
  answer(j,k,{kind:'typed',text})
  document.getElementById('answer'+(r.done?d.run.rows.findIndex(x=>!x.done):j))?.focus({preventScroll:false})
  return
 }
 if(q.allValid){
  const selected=Object.keys(q.feedback).find(w=>cleanAnswer(w)===text)
  if(!selected){form.querySelector('.vocab-retry').textContent='Check the spelling of a suggested alternative and try again.';form.elements.response.focus();return}
  r.opts=Object.keys(q.feedback)
  answer(j,r.opts.indexOf(selected),{kind:'typed',text})
  return
 }
 const accepted=[q.answer,...q.also].some(a=>cleanAnswer(a)===text)
 answer(j,accepted?0:1+(r.tried?.length||0),{kind:'typed',text})
 const next=accepted?d.run.rows.findIndex(x=>!x.done):j
 document.getElementById('answer'+next)?.focus({preventScroll:false})
}
// Keep shared teaching directions above the set; retain question-specific cues.
function practiceInstructions(run){
 const modern=run.rows.some(r=>itemFor(r.id))
 const tip=run.i>=0?(modern?(practiceSet(run)===2?secondCourses[bandNumber][run.i]?.tip:courses[bandNumber][run.i]?.tip):bank[run.i]?.h):'Follow the instruction for each skill. Teach Me covers the first unfinished question.'
 return tip?'<p class=set-instruction>'+tip+'</p>':''
}
const hookDefinitions={"rhetorical question":["a ","A question asked to make the audience think, rather than to obtain an answer.","Should every child have a safe place to play?","How can a society claim to value equality while tolerating exclusion?"],"direct address":["","Speak straight to the audience using words such as you or your.","You deserve a playground where you feel safe.","Your choices influence the kind of community we become."],"personification":["","Give a non-human object or idea a human quality or action.","The overflowing bin groaned beneath the rubbish.","The neglected river cries out for restoration."],"metaphor":["a ","Describe one thing as another to create a vivid comparison, without using like or as.","Kindness is a seed that grows.","A free press is a shield against unchecked authority."],"sound":["","Open with a sound to capture attention and draw the audience into the situation.","Splash! Another bottle lands in the creek.","Clang! The factory gates close for the final time."],"scenario":["a ","Present a brief situation that helps the audience picture the issue and understand its consequences.","A child arrives at school without breakfast and struggles to concentrate.","A qualified graduate submits application after application, receiving no response because of a disability."],"imperative":["an ","Begin with a command or instruction that urges the audience to think or act.","Protect our playground.","Question the evidence before accepting a claim."],"contrast":["","Place two different or opposing ideas side by side to emphasise their difference.","Some children have a full lunchbox; others have none.","We demand transparency from others while defending our own secrecy."],"paradox":["a ","Present an idea that seems contradictory at first but reveals a deeper truth.","Sometimes slowing down helps you get more done.","The pursuit of absolute security can undermine the freedoms it seeks to protect."],"provocative statement":["a ","Make a bold or surprising claim that challenges the audience's thinking and invites a response.","Homework should never be more important than family time.","A society's success should be measured by its treatment of the vulnerable, not its wealth."]}
function hookInstruction(r){
 if(topic(r.id)!==28)return null
 const match=itemFor(r.id)?.prompt.match(/^(.+?)\s*·\s*Choose the hook using ([^.]+)\.$/)
 return match&&Object.hasOwn(hookDefinitions,match[2])?{topic:match[1],type:match[2]}:null
}
function hookExample(type){return hookDefinitions[type][bandNumber>=3?3:2]}
function toggleHookTip(button){
 const wrap=button.parentElement,open=wrap.classList.toggle('open')
 button.setAttribute('aria-expanded',String(open))
}
function closeHookTip(event,button){
 if(event.key==='Escape'){button.parentElement.classList.remove('open');button.setAttribute('aria-expanded','false');button.blur()}
}
function renderHookPrompt(hook,j){
 const type=hook.type,[article,definition]=hookDefinitions[type]
 return '<div class=hook-instruction>Choose the hook using '+article+'<span class=hook-term-wrap><button type=button class=hook-term aria-expanded=false aria-describedby="hook-tip-'+j+'" onclick="toggleHookTip(this)" onkeydown="closeHookTip(event,this)">'+escapeStop(type)+'</button><span class=hook-tip id="hook-tip-'+j+'" role=tooltip><b>'+escapeStop(type.charAt(0).toUpperCase()+type.slice(1))+'</b>'+escapeStop(definition)+'<br><i>Example: '+escapeStop(hookExample(type))+'</i></span></span>.</div>'
}
function hookGuide(){
 return '<p>A persuasive hook captures attention and introduces an issue. Identify the technique in each question. Use the definitions below to distinguish the ten types.</p><dl class=hook-guide>'+Object.entries(hookDefinitions).map(([type,[article,definition]])=>'<div><dt>'+escapeStop(type.charAt(0).toUpperCase()+type.slice(1))+'</dt><dd>'+escapeStop(definition)+'</dd><dd class=hook-example>'+escapeStop(hookExample(type))+'</dd></div>').join('')+'</dl>'
}

const deviceDefinitions={"Rule of three":["Choose a continuation using three parallel ideas","Present three related ideas together for rhythm, emphasis and impact.","Our park provides shade, shelter and space.","Policy should protect rights, promote fairness and preserve accountability."],"Repetition":["Choose a continuation that repeats key words or phrases","Repeat significant words or phrases to reinforce a message.","We need clean air. We need clean water.","We demand transparency. We demand integrity."],"Rhetorical question":["Choose a continuation that asks a rhetorical question","Ask a question to make the audience think, not to obtain an answer.","Who would want a rubbish-filled playground?","What does progress mean if opportunity remains unequal?"],"Inclusive language":["Choose an inclusive word","Use words such as we, our and us to create shared responsibility or belonging.","Together, we can protect our beach.","Our collective choices shape our democratic institutions."],"Emotive language":["Choose the most emotive word","Choose words that appeal to feelings and influence an audience's response.","The abandoned kitten was terrified.","The policy leaves vulnerable families destitute."],"Modality":["Choose a word expressing strong obligation","Use language to show certainty, possibility or obligation. Must signals strong obligation; might signals possibility.","Everyone must follow the safety rules.","Institutions must disclose conflicts that compromise public trust."],"Analogy":["Choose a continuation that uses an analogy","Compare two situations to explain how a similar relationship works.","Saving water is like saving pocket money: small amounts add up.","Unchecked misinformation spreads like an untreated infection."],"Evidence":["Choose the continuation supported by the supplied evidence","Use relevant facts, observations or data to support a claim. Do not invent evidence.","The playground survey found that 18 of 20 students wanted more shade. (Practice data.)","The survey recorded a decline from 40 to 25 incidents after the intervention. (Practice data.)"],"Expert opinion":["Choose the continuation using the supplied expert opinion","Use a relevant specialist's informed judgement to support your argument. Check their expertise and source.","A veterinarian advises keeping pets hydrated during hot weather. (Practice source.)","An urban planner argues that accessible public transport reduces barriers to employment. (Practice source.)"],"Concession and rebuttal":["Choose a continuation that acknowledges and counters an opposing view","Acknowledge a reasonable opposing point, then explain why your position remains stronger.","Although gardening takes time, sharing the jobs makes it manageable.","While regulation may impose short-term costs, it can prevent enduring public harm."]}
function connectiveInstruction(r){
 if(topic(r.id)!==29)return null
 return (itemFor(r.id)?.prompt||pair(r.id)[0]).match(/^(Choose the connective|Choose the most cohesive continuation)\.\s*·\s*/)
}
function deviceInstruction(r){
 if(topic(r.id)!==30)return null
 const raw=itemFor(r.id)?.prompt||pair(r.id)[0]
 const m=raw.match(/^([^·]+?)\s*·\s*(.+)$/)
 if(!m||!Object.hasOwn(deviceDefinitions,m[1]))return null
 const name=m[1],details=m[2].replace(/\s*·\s*Choose the continuation using this technique\.$/,'').replace(/^Choose (?:inclusive language|the most emotive word|strong obligation)\.\s*/,'')
 return {name,details,action:deviceDefinitions[name][0]}
}
function deviceBody(device){
 const raw=device.details
 if(raw.startsWith('Claim:')){
  const m=raw.match(/^(Claim: .+?)(\.\s+)((?:Practice data|Practice measurements|Source): .+)$/)
  if(m)return '<span class=device-context>'+escapeStop(m[1]+'.')+'</span><span class=device-context>'+escapeStop(m[3])+'</span>'
 }
 if(raw.startsWith('Practice source:')){
  const m=raw.match(/^(Practice source: .+?)\.\s+([^.!?]+)\.$/)
  if(m)return '<span class=device-context>'+escapeStop(m[1]+'.')+'</span><span class=device-context>Goal: '+escapeStop(m[2])+'.</span>'
 }
 return escapeStop(raw)
}
function deviceTerm(device,j){
 const name=device.name,definition=deviceDefinitions[name][1],example=deviceDefinitions[name][bandNumber>=3?3:2]
 return '<span class=hook-term-wrap><button type=button class=hook-term aria-expanded=false aria-describedby="device-tip-'+j+'" onclick="toggleHookTip(this)" onkeydown="closeHookTip(event,this)">'+escapeStop(name)+'</button><span class=hook-tip id="device-tip-'+j+'" role=tooltip><b>'+escapeStop(name)+'</b>'+escapeStop(definition)+'<br><i>Example: '+escapeStop(example)+'</i></span></span>'
}
function deviceGuide(){
 return '<p>Persuasive devices strengthen arguments in different ways. Choose the device requested in each question. Evidence and expert sources in these exercises are fictional practice material, supplied in the question.</p><dl class=hook-guide>'+Object.entries(deviceDefinitions).map(([name,[action,definition,junior,senior]])=>'<div><dt>'+escapeStop(name)+'</dt><dd>'+escapeStop(definition)+'</dd><dd class=hook-example>'+escapeStop(bandNumber>=3?senior:junior)+'</dd></div>').join('')+'</dl>'
}
function showInstruction(r){
 const skill=topic(r.id)
 if(skill!==26&&skill!==27)return null
 const raw=itemFor(r.id)?.prompt||pair(r.id)[0]
 return skill===26?raw.match(/^(Show [^·]+?)\.\s*·\s*/):raw.match(/^(Build tension through [^·]+?)\.\s*·\s*/)
}
function separatedInstruction(r){
 const skill=topic(r.id)
 if(![31,32,33,34].includes(skill))return null
 const raw=itemFor(r.id)?.prompt
 if(!raw||!raw.includes(' · '))return null
 const [first,...rest]=raw.split(' · ')
 let heading=first.replace(/\.$/,''),body=rest.join(' · ')
 if(skill===31||skill===32){
  const tail=body.match(/^(.+[.!?])\s+((?:Choose|What) .+[.?])$/)
  if(tail){body=tail[1];heading+=' — '+tail[2].replace(/\.$/,'')}
 }else if(/^(Type|Choose)\b/.test(first)){
  // The prompt begins with a genuine instruction; the example follows.
 }else if(/^(Which|Choose)\b/.test(body)){
  // Some punctuation items present the intended meaning before the instruction.
  heading=body.replace(/\.$/,'');body=first
 }else return null
 if(skill===32){
  const m=body.match(/^(Claim: .+?)(\.\s+)(Evidence: .+)$/)
  if(m)body='<span class=device-context>'+escapeStop(m[1]+'.')+'</span><span class=device-context>'+escapeStop(m[3])+'</span>'
  else body=escapeStop(body)
 }else body=escapeStop(body)
 if(itemFor(r.id)?.set2)heading=heading.replace(/^Type\b/,'Choose')
 return {heading,body}
}
const authorDefinitions={"action":["Shows what a character physically does or what happens in the scene.","Lachlan slammed the gate and sprinted down the path.","She gathered the documents, turned towards the exit and disappeared into the crowd."],"thinking":["Reveals a character's thoughts, questions, decisions or internal reasoning.","Could the missing key be beneath the cushion?","Perhaps his resentment had prevented him from recognising her kindness."],"feeling":["Communicates a character's emotion or internal emotional response.","A wave of relief washed over Mia.","An unfamiliar tenderness surfaced beneath her lingering resentment."],"description":["Describes the appearance or sensory qualities of a person, place or object.","Tiny silver scales covered the fish's slippery body.","Cracked marble tiles bordered the intricately carved wooden doors."],"atmosphere":["Creates the mood of a scene through its surroundings, rather than simply listing what is there.","An eerie silence hung over the empty playground.","A suffocating unease permeated the otherwise orderly courtroom."],"story":["Adds background, history or meaningful information beyond what is happening in the immediate scene.","Three years earlier, his family had moved from Darwin.","For decades, the family had concealed the circumstances surrounding their departure."],"dialogue":["Shows what a character says aloud, revealing information, personality or relationships.","“Wait for me!” Ella called.","“You have mistaken my silence for agreement,” she replied."]}
function authorInstruction(r){
 if(topic(r.id)!==25)return null
 const m=(itemFor(r.id)?.prompt||pair(r.id)[0]).match(/^(.+?)\s*·\s*Choose (a|an) (\w+) sentence\.$/)
 return m&&Object.hasOwn(authorDefinitions,m[3])?{scenario:m[1],article:m[2],type:m[3]}:null
}
function authorExample(type){return authorDefinitions[type][bandNumber>=3?2:1]}
function renderAuthorPrompt(author,j){
 const {scenario,article,type}=author
 return escapeStop(scenario)+'<span class=hook-instruction style="display:block">Choose '+article+' <span class=hook-term-wrap><button type=button class=hook-term aria-expanded=false aria-describedby="author-tip-'+j+'" onclick="toggleHookTip(this)" onkeydown="closeHookTip(event,this)">'+escapeStop(type)+' sentence</button><span class=hook-tip id="author-tip-'+j+'" role=tooltip><b>'+escapeStop(type.charAt(0).toUpperCase()+type.slice(1))+' sentence</b>'+escapeStop(authorDefinitions[type][0])+'<br><i>Example: '+escapeStop(authorExample(type))+'</i></span></span>.</span>'
}
function authorGuide(){
 return '<p>Authors use different sentence types to develop a story. Choose the sentence whose main purpose matches the requested type. A sentence may have several effects; focus on its primary function.</p><dl class=hook-guide>'+Object.entries(authorDefinitions).map(([type,[definition]])=>'<div><dt>'+escapeStop(type.charAt(0).toUpperCase()+type.slice(1))+' sentence</dt><dd>'+escapeStop(definition)+'</dd><dd class=hook-example>'+escapeStop(authorExample(type))+'</dd></div>').join('')+'</dl>'
}
function displayPrompt(r){
 const q=itemFor(r.id),raw=q?.prompt||pair(r.id)[0]
 if(topic(r.id)===25){
  const author=raw.match(/^(.+?)\s*·\s*(Choose (?:a|an) .+ sentence\.)$/)
  if(author)return escapeStop(author[1])+'<br>'+escapeStop(author[2])
 }
 const show=showInstruction(r),connective=connectiveInstruction(r),device=deviceInstruction(r),separated=separatedInstruction(r)
 if(separated)return separated.body
 if(show)return raw.slice(show[0].length)
 if(connective)return raw.slice(connective[0].length)
 if(device)return deviceBody(device)
 if(d.run.i<0)return raw
 // Only remove exact, generic directions; never remove a target technique or context.
 const generic=['Choose the details that belong between the em dashes.','Choose the details that belong between the em dashes:','Choose the details that belong between the dashes.','Choose the details that belong between the dashes:']
 for(const prefix of generic)if(raw.startsWith(prefix+' '))return raw.slice(prefix.length).trim().replace(/^·\s*/,'')
 return raw
}
function resultLabel(r,answer){
 const points=Math.max(0,(10-5*(r.tried?.length||0)))
 return '<div class=answer-result role=status><span>✓ '+answer+'</span><span class=earned>+'+points+'</span></div>'
}
function questionLabel(r,j){const show=showInstruction(r),hook=hookInstruction(r),connective=connectiveInstruction(r),device=deviceInstruction(r),separated=separatedInstruction(r);return '<span class="hint'+(device?' hook-instruction':'')+'">Question '+(j+1)+(d.run.i<0?' · '+bank[topic(r.id)].name+(isSet2Id(r.id)?' · Set 2':''):'')+(show?' · '+show[1]:'')+(hook?' · '+escapeStop(hook.topic):'')+(connective?' · '+connective[1]:'')+(device?' · '+deviceTerm(device,j)+' — '+escapeStop(device.action):'')+(separated?' · '+escapeStop(separated.heading):'')+'</span>'}
function escapeStop(text){return String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function stopTargets(q){return stopParts(q.prompt).map((part,index)=>isStopWord(part)?index:-1).filter(index=>index>=0)}
function stopReady(r,q){return r.done||stopTargets(q).every(index=>r.stopPicked?.includes(index))}
function stopWordRow(r,j,q){
 const parts=stopParts(q.prompt),targets=stopTargets(q),picked=targets.filter(index=>r.stopPicked?.includes(index)),ready=stopReady(r,q)
 const original=stopStats(q.prompt),model=stopStats(q.answer),percent=Math.round(100*picked.length/Math.max(1,targets.length))
 const left=parts.map((part,index)=>{
  if(!isWord(part))return escapeStop(part)
  const selected=(r.done&&isStopWord(part))||picked.includes(index),missed=r.stopWrong?.includes(index)&&!selected&&!ready
  return '<button type=button id="stopword-'+j+'-'+index+'" class="stop-token'+(selected?' picked':missed?' missed':'')+'" aria-pressed="'+selected+'" onclick="pickStopWord('+j+','+index+')"'+(ready?' disabled':'')+'>'+escapeStop(part)+'</button>'
 }).join('')
 const stats=ready?'<small class=stop-stats>'+original.words+' words · '+original.percent+'% stop words</small>':''
 let panel
 if(!ready)panel='<b style="color:inherit">Identify every stop word.</b><div>'+picked.length+' of '+targets.length+' identified</div><div class=stop-progress role=progressbar aria-label="Stop words identified" aria-valuenow="'+picked.length+'" aria-valuemin="0" aria-valuemax="'+targets.length+'"><span style="width:'+percent+'%"></span></div><small>Click the words in the sentence.</small><p class=stop-message role=status>'+escapeStop(r.stopMessage||'')+'</p>'
 else{
  panel='<div style="color:#076344;font-weight:700">✓ All stop words identified</div><div class=stop-model>'+escapeStop(q.answer)+'</div><div class=stop-summary>'+model.words+' words · '+model.percent+'% stop words <span class=stop-seats>'+(original.words-model.words)+' seats reclaimed</span></div>'
  if(r.done)panel+=resultLabel(r,'Reproduced accurately')
  else panel+='<form class=stop-copy onsubmit="checkStopCopy('+j+',this);return false"><textarea id=answer'+j+' name=response rows=3 maxlength=900 spellcheck=false autocomplete=off required aria-label="Reproduce the improved sentence" placeholder="Type the improved version here…" oninput="saveStopDraft('+j+',this.value)" onpaste="event.preventDefault()" ondrop="event.preventDefault()">'+escapeStop(r.stopDraft||'')+'</textarea><small class=stop-message role=status>'+escapeStop(r.stopMessage||'')+'</small><button class=blue>Check</button></form>'
 }
 return '<div id=stop-row-'+j+' class="line stop-row'+(r.done?' completed':'')+'"><div class=q>'+questionLabel(r,j)+'<div class=stop-text>'+left+'</div>'+stats+'</div><div class="choices stack"><div class=stop-panel>'+panel+'</div></div></div>'
}
let stopSaveTimer
function queueStopSave(){
 if(live&&!live.admin){latestState=JSON.stringify(progressState());if(dirtySave())persistDraft();showSaveStatus()}
 clearTimeout(stopSaveTimer)
 stopSaveTimer=setTimeout(()=>{if(live){if(!live.admin)syncProgress()}else try{saveLocal()}catch{}},650)
}
function replaceStopRow(j,focusId){
 const r=d.run.rows[j],q=itemFor(r.id),node=document.getElementById('stop-row-'+j)
 if(node)node.outerHTML=stopWordRow(r,j,q)
 if(focusId)document.getElementById(focusId)?.focus({preventScroll:true})
 queueStopSave()
}
function noteStopMistake(r,time=Date.now()){
 if(!r.tried){
  d.log.push({id:r.id,ok:false,p:0,time})
  d.miss=d.miss.filter(x=>x!==r.id);d.miss.push(r.id);r.tried=[]
 }
 r.tried.push(1+r.tried.length)
}
function pickStopWord(j,index){
 const r=d.run?.rows[j],q=r&&itemFor(r.id)
 if(!q?.stopActivity||stopReady(r,q))return
 const part=stopParts(q.prompt)[index]
 if(!part||!isWord(part))return
 r.stopPicked??=[];r.stopWrong??=[]
 if(r.stopPicked.includes(index)||r.stopWrong.includes(index))return
 const time=Date.now();recordScore({kind:'stop-pick',j,index,time})
 if(isStopWord(part)){r.stopPicked.push(index);r.stopMessage=''}
 else{r.stopWrong.push(index);noteStopMistake(r,time);r.stopMessage='That word contributes meaning. Keep looking.'}
 replaceStopRow(j,stopReady(r,q)?'answer'+j:'stopword-'+j+'-'+index)
}
function saveStopDraft(j,value){
 const r=d.run?.rows[j]
 if(r&&!r.done&&itemFor(r.id)?.stopActivity)r.stopDraft=value
}
const cleanStopCopy=text=>text.trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
function checkStopCopy(j,form){
 const r=d.run?.rows[j],q=r&&itemFor(r.id)
 if(!q?.stopActivity||r.done||!stopReady(r,q))return
 const value=form.elements.response.value
 if(cleanStopCopy(value)!==cleanStopCopy(q.answer)){
  const time=Date.now();recordScore({kind:'stop-copy',j,text:value,time});r.stopDraft=value;noteStopMistake(r,time);r.stopMessage='Check the wording, spelling and punctuation, then try again.'
  replaceStopRow(j,'answer'+j);return
 }
 delete r.stopDraft;delete r.stopMessage
 answer(j,0,{kind:'stop-copy',text:value})
 const next=d.run.rows.findIndex(x=>!x.done)
 if(next>=0){const input=document.getElementById('answer'+next)||document.querySelector('#stop-row-'+next+' .stop-token:not(:disabled)');input?.focus({preventScroll:false})}
}
function practiceRow(r,j,gain){
 const q=itemFor(r.id),attempts=r.tried?.length||0
 if(q.stopActivity)return stopWordRow(r,j,q)
 let text=displayPrompt(r).replace(/\[([^\]]+)\]/g,'<mark>$1</mark>').replace('__','<mark>　?　</mark>')
 const strip=questionLabel(r,j),hook=hookInstruction(r),author=authorInstruction(r)
 if(hook)text=renderHookPrompt(hook,j)
 if(author)text=renderAuthorPrompt(author,j)
 let body=''
 if(q.allValid&&r.done&&r.selected)text=displayPrompt(r).replace(/\[([^\]]+)\]/g,'<mark>'+r.selected+'</mark>').replace('__','<mark>'+r.selected+'</mark>')
 if(q.set2&&r.done)text=displayPrompt(r).replace(/\[([^\]]+)\]/g,'<mark>'+escapeStop(q.answer)+'</mark>').replace('__','<mark>'+escapeStop(q.answer)+'</mark>')
 if(q.set2&&d.run.i<0)text='<span class=hint>'+escapeStop(set2Directions[topic(r.id)])+'</span>'+text
 if(q.typedChoice&&r.done)text=displayPrompt(r).replace('__','<mark>'+q.answer+'</mark>')
 if(r.done)body=resultLabel(r,r.selected||q.answer)
 else if(q.typedChoice)body='<div class=vocab-options aria-label="Suggested phrases">'+r.opts.map((w,k)=>'<div'+(r.tried?.includes(k)?' style="text-decoration:line-through"':'')+'>'+w+'</div>').join('')+'</div><form class=word onsubmit="checkWord('+j+',this);return false"><input maxlength=140 name=response id=answer'+j+' autocomplete=off spellcheck=false required aria-label="Type a suggested phrase" placeholder="Type your answer"><button class=blue>Check</button><small class=vocab-retry role=status></small></form>'
 else if(q.allValid)body='<div class=vocab-options aria-label="Vocabulary suggestions">'+Object.keys(q.feedback).map(w=>'<span>'+w+'</span>').join('')+'</div><form class=word onsubmit="checkWord('+j+',this);return false"><input maxlength=140 name=response id=answer'+j+' autocomplete=off spellcheck=false required aria-label="Type a suggested alternative" placeholder="Type your answer"><button class=blue>Check</button><small class=vocab-retry role=status></small></form>'
 else if(q.wrong)body=r.opts.map((x,k)=>r.tried?.includes(k)?'<button class=bad disabled>✕ '+x+'</button>':btn(x,'answer('+j+','+k+')')).join('')
 else{
  const hint=attempts>=2?'Model answer: '+q.answer:q.clue||(attempts?'Starts with '+q.answer[0].toUpperCase():'')
  if(hint)text+='<span class=hint>'+hint+'</span>'
  body='<form class=word onsubmit="checkWord('+j+',this);return false"><input maxlength=140 name=response id=answer'+j+' autocomplete=off spellcheck=false required aria-label="Answer '+(j+1)+'" placeholder="Type your answer"><button class=blue>Check</button>'+(attempts?'<small class=vocab-retry role=status>Try again.</small>':'')+'</form>'
 }
 if(q.set2&&attempts)body+='<small class=set2-feedback role=status>'+escapeStop(q.wrongFeedback)+'</small>'
 if(q.set2&&r.done&&q.correctFeedback)body+='<small class=set2-feedback>'+escapeStop(q.correctFeedback)+'</small>'
 return '<div class="line'+(r.done?' completed':'')+'"><div class=q>'+strip+text+'</div><div class="choices '+(!r.done&&(q.allValid||q.typedChoice||q.wrong?.some(x=>x.length>18)||q.answer.length>18)?'stack':'')+'">'+body+'</div></div>'
}
let auditBand=1,auditSet=1
function libraryView(){
 if(auditSet===2){
  const preview=set2Skills.map(i=>{const set=secondCourses[auditBand][i];return '<details><summary>'+bank[i].name+' · 10</summary><p>'+escapeStop(set.tip)+'</p><ol>'+set.items.map(q=>'<li>'+escapeStop(q.prompt)+'<br><b>'+escapeStop(q.answer)+'</b> <small>'+(q.stopActivity?'Identify stop words · Reproduce model':('Incorrect: '+escapeStop(q.wrong[0])+' · '+escapeStop(q.wrongFeedback)))+'</small></li>').join('')+'</ol></details>'}).join('')
  return '<div class=bar><h2>Set 2 · 350 questions</h2>'+selectMenu('Preview year band',bands,bands[auditBand],'auditBand=this.selectedIndex;teacherView()')+selectMenu('Preview set',['Set 1','Set 2'],'Set 2','auditSet=this.selectedIndex+1;teacherView()')+'</div>'+preview
 }

 const preview=courses[auditBand].map((set,i)=>'<details><summary>'+bank[i].name+' · 10</summary><p>'+set.tip+'</p><ol>'+set.items.map(q=>'<li>'+q.prompt+'<br><b>'+[q.answer,...(q.also||[])].join(' / ')+'</b> <small>'+(q.stopActivity?'Identify stop words · Reproduce model':q.allValid?'Type any · All valid · '+q.wrong.join(' / ')+' · '+Object.entries(q.feedback).map(([w,m])=>w+': '+m).join('; '):q.wrong?'Other choices · '+q.wrong.join(' / '):'Typed · '+q.clue)+'</small></li>').join('')+'</ol></details>').join('')
 return '<div class=bar><h2>Set 1 · 350 questions</h2>'+selectMenu('Preview year band',bands,bands[auditBand],'auditBand=this.selectedIndex;teacherView()')+selectMenu('Preview set',['Set 1','Set 2'],'Set 1','auditSet=this.selectedIndex+1;teacherView()')+'</div>'+preview+'<h2>Extra packs · Years 5–6</h2><section id=imports></section>'+packs.map(s=>'<details><summary>'+s.skill+' · '+s.setId+'</summary>'+s.items.map(q=>'<p>'+q.prompt+' → <b>'+q.answer+'</b></p>').join('')+'</details>').join('')
}

