/* The writing rail uses real challenge, recognition and community data. */
const deskWritingTips=[
 "Let trembling fingers reveal fear instead of telling the reader someone is scared.",
 "Swap a weak verb and adverb for one powerful verb.",
 "Start with a sound that makes your reader curious.",
 "Describe a place through what your character notices first.",
 "Use a short sentence after a long one to build tension.",
 "Make an ordinary object seem mysterious by describing it closely.",
 "Give your character a small action that reveals a big emotion.",
 "Replace vague words such as 'nice' with a precise description.",
 "Let the weather reflect the mood without naming the emotion.",
 "Use a simile that your character would actually imagine.",
 "Begin a sentence with an action rather than a character's name.",
 "Use a sentence fragment for emphasis, not by accident.",
 "Try a prepositional phrase to vary a sentence opening.",
 "Begin with an adverb only when it adds something important.",
 "Put the most surprising detail at the end of a sentence.",
 "Combine two short related sentences to improve flow.",
 "Split an overloaded sentence where the idea changes.",
 "Read your sentences aloud to hear their rhythm.",
 "Vary sentence lengths to keep your reader interested.",
 "Check whether several consecutive sentences start the same way.",
 "Build suspense by revealing one clue at a time.",
 "Make your reader wait a little longer for the answer.",
 "Use silence to make a tense scene even more unsettling.",
 "Let an unexpected interruption change the direction of a scene.",
 "Make the stakes clear before danger arrives.",
 "Create a question in your reader's mind in the opening paragraph.",
 "Slow down the moment just before something important happens.",
 "Keep a secret from your reader without confusing them.",
 "Use a repeated sound or image to hint at approaching trouble.",
 "End a scene with a new problem rather than explaining everything.",
 "Give your character a goal before sending them on an adventure.",
 "Let a character make a mistake that changes the story.",
 "Reveal personality through dialogue and choices.",
 "Show a character's feelings through the way they speak.",
 "Give two characters different ways of reacting to the same event.",
 "Let what a character refuses to say reveal something about them.",
 "Use a meaningful gesture instead of an extra dialogue tag.",
 "Give an object a special meaning to your character.",
 "Let your character learn something through experience.",
 "Show how your character changes from the beginning to the end.",
 "Choose one vivid sensory detail instead of five ordinary ones.",
 "Describe a sound without relying on the word 'loud'.",
 "Use smell to transport your reader to a particular place.",
 "Let a texture reveal something unexpected about a setting.",
 "Describe movement with verbs that suggest its speed and direction.",
 "Use colour to create atmosphere, not just decoration.",
 "Try personification to bring an inanimate object to life.",
 "Use a metaphor to create a fresh connection between two ideas.",
 "Choose comparisons that fit the mood of your scene.",
 "Replace a familiar cliché with an image of your own.",
 "Give each paragraph one clear purpose.",
 "Connect a new paragraph to the idea that came before it.",
 "Begin an analytical paragraph with a clear, specific point.",
 "Choose evidence that directly supports your argument.",
 "Explain how an example proves your point rather than retelling it.",
 "Use a linking phrase when it clarifies a relationship between ideas.",
 "Finish a paragraph by showing why its main idea matters.",
 "Keep the focus of a persuasive paragraph on one argument.",
 "Challenge a possible objection respectfully and clearly.",
 "Make your conclusion more than a repetition of your introduction.",
 "Check each adjective: does it earn its place?",
 "Use two carefully chosen adjectives instead of a long list.",
 "Choose a specific noun before adding descriptive words.",
 "Replace 'went' with a verb that shows how someone moved.",
 "Replace a vague action with one the reader can picture.",
 "Remove an unnecessary 'very' and choose a stronger word.",
 "Look for repeated words and decide whether the repetition is intentional.",
 "Remove filler that does not change the meaning of a sentence.",
 "Use active verbs when they make an action clearer.",
 "Choose exact words rather than longer words just to sound impressive.",
 "Start a new paragraph when a different character speaks.",
 "Give dialogue a purpose beyond passing on information.",
 "Let a pause in conversation reveal discomfort.",
 "Keep dialogue natural by reading it aloud.",
 "Show a character speaking through an action instead of an unnecessary adverb.",
 "Use punctuation to make the rhythm of dialogue clear.",
 "Check that readers can tell who is speaking.",
 "Let a disagreement reveal what each character values.",
 "Create subtext by letting characters say less than they mean.",
 "Leave out greetings and small talk that do not advance the scene.",
 "Open a story at a moment when something is already changing.",
 "Let the setting create a problem for your character.",
 "Choose a title that creates curiosity without spoiling the story.",
 "Plant a detail early that becomes important later.",
 "Make sure your ending answers the story's central question.",
 "Give your reader a reason to care about the outcome.",
 "Use a specific detail to make an imaginary world feel real.",
 "Keep your point of view consistent within a scene.",
 "Let a character's decision drive the next event.",
 "Make sure each scene changes something in your story.",
 "Check that your tense stays consistent throughout a passage.",
 "Check subject and verb agreement, especially in long sentences.",
 "Look for missing punctuation at the end of sentences.",
 "Check that every pronoun clearly refers to the right person or thing.",
 "Replace an awkward clause with a more direct sentence.",
 "Read your final paragraph as if you were someone seeing it for the first time.",
 "Check your word count after removing unnecessary words.",
 "Leave time to revise your writing, not just proofread it.",
 "Find the strongest sentence in your draft and ask why it works.",
 "Before submitting, check that you have met every part of the task."
];
const deskFreePrompts=["A locked door opens by itself. What is on the other side?","A message appears inside a book that nobody has opened for a hundred years.","Your character hears their name whispered in an empty room.","Something ordinary has disappeared from the world overnight.","A stranger leaves a tiny parcel on your doorstep."];
let deskNoticeIndex=0,deskNoticeAt=0;
function deskDay(){return Math.floor((Date.now()+10*3600000)/86400000)}
function deskChallengeCountdown(close){
 if(!close)return '';
 const left=new Date(close).getTime()-Date.now();
 if(!Number.isFinite(left))return '';
 if(left<=0)return 'Closing now';
 const hours=Math.ceil(left/3600000),days=Math.ceil(left/86400000);
 return left<3600000?'Less than an hour remaining':left<86400000?hours+' '+(hours===1?'hour':'hours')+' remaining':days+' '+(days===1?'day':'days')+' remaining';
}
function deskNoticeItems(){
 const posts=(cw.data?.posts||[]).filter(p=>p.kind==='announcement'||p.kind==='event');
 const tips=Array.from({length:3},(_,i)=>({kind:'tip',body:deskWritingTips[(deskDay()*3+i)%deskWritingTips.length]}));
 const items=[];
 for(let i=0;i<Math.max(posts.length,tips.length);i++){if(posts[i])items.push(posts[i]);if(tips[i])items.push(tips[i])}
 return items;
}
function deskOpenAnnouncement(id){
 const a=(cw.data?.posts||[]).find(p=>p.kind==='announcement'&&Number(p.id)===id);
 if(a)cwModal(a.title,'<p class=cw-pre>'+cwE(a.body||'')+'</p>');
}
function deskNoticeHTML(){
 const items=deskNoticeItems(),n=items.length;deskNoticeIndex=((deskNoticeIndex%n)+n)%n;
 const item=items[deskNoticeIndex],kind=item.kind,tip=kind==='tip',event=kind==='event';
 const label=tip?'Writing tip':event?'Upcoming event':'Announcement';
 const content=tip?'<p class=desk-notice-tip>'+cwE(item.body)+'</p>':'<b>'+cwE(item.title)+'</b>'+(event?'<small>'+hubEventWhen(item)+'</small>':'')+(item.body?'<p>'+cwE(hubWriterExcerpt(item.body))+'</p>':'')+'<button type=button class=desk-small-link onclick="'+(event?'hubOpenEvent':'deskOpenAnnouncement')+'('+Number(item.id)+')">Read more →</button>';
 const dots=n<=8?items.map((_,i)=>'<button type=button class="desk-notice-dot'+(i===deskNoticeIndex?' active':'')+'" aria-label="Notice '+(i+1)+' of '+n+'" aria-current="'+(i===deskNoticeIndex?'true':'false')+'" onclick="deskNoticeGo('+i+')"></button>').join(''):'<small>'+(deskNoticeIndex+1)+' / '+n+'</small>';
 return '<div class=desk-notice-window><div class=desk-notice-slide><small class=desk-notice-kind>'+label+'</small>'+content+'</div></div><div class=desk-notice-nav><button type=button aria-label="Previous notice" onclick="deskNoticeGo(deskNoticeIndex-1)">‹</button><div class=desk-notice-dots>'+dots+'</div><button type=button aria-label="Next notice" onclick="deskNoticeGo(deskNoticeIndex+1)">›</button></div>';
}
function deskNoticeGo(index){
 const el=document.getElementById('desk-notice-content');if(!el)return;
 const n=deskNoticeItems().length,target=((index%n)+n)%n;
 deskNoticeAt=Date.now();if(target===deskNoticeIndex)return;
 const previous=el.querySelector('.desk-notice-slide:not(.desk-notice-exit)');
 const outgoing=previous?.cloneNode(true),focusLabel=el.querySelector('.desk-notice-nav')?.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
 deskNoticeIndex=target;el.innerHTML=deskNoticeHTML();
 if(focusLabel)[...el.querySelectorAll('.desk-notice-nav button')].find(b=>b.getAttribute('aria-label')===focusLabel)?.focus({preventScroll:true});
 const viewport=el.querySelector('.desk-notice-window'),incoming=viewport?.querySelector('.desk-notice-slide');
 if(!outgoing||!incoming||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 outgoing.classList.remove('desk-notice-enter');outgoing.classList.add('desk-notice-exit');
 outgoing.setAttribute('aria-hidden','true');outgoing.inert=true;
 incoming.classList.add('desk-notice-enter');viewport.prepend(outgoing);
 const finish=()=>{outgoing.remove();incoming.classList.remove('desk-notice-enter')};
 incoming.addEventListener('animationend',finish,{once:true});setTimeout(finish,2600);
}
function deskNoticeTick(){
 const el=document.getElementById('desk-notice-content'),rail=document.getElementById('desk-rail');
 if(!el||!rail||rail.hidden||document.hidden||rail.matches(':hover,:focus-within')||deskTyping(document.activeElement)||document.body.classList.contains('desk-focus')||document.querySelector('dialog[open]')||matchMedia('(prefers-reduced-motion: reduce)').matches){deskNoticeAt=Date.now();return}
 // The shared desk timer ticks every 5 seconds. Allow minor timer jitter.
 if(!deskNoticeAt||Date.now()-deskNoticeAt>=4900)deskNoticeGo(deskNoticeIndex+1);
}
function deskRailHTML(){
 const current=cw.data?.tasks?.find(t=>t.current),submitted=!!current?.work?.submitted,
 writers=(cw.data?.showcased||[]).filter(w=>w.writer),w=writers[0],p=cw.data?.progress,wk=p?.current,
 title=current?.title||'No challenge this week',image=current?.spec?.imageUrl||current?.spec?.image;
 const countdown=deskChallengeCountdown(current?.close);
 const imageHTML=image?'<img class=desk-challenge-img src="'+cwE(image)+'" alt="">':'';
 const summary=current?(submitted?'✓ View submission':'Start writing · '+current.spec.min+'–'+current.spec.max+' words'):'View challenges';
 const freePrompt=current?'':'<p class=desk-free-prompt>'+cwE(deskFreePrompts[deskDay()%deskFreePrompts.length])+'</p>';
 const challenge='<section class="desk-rail-section desk-challenge-section"><h2>'+ssIcon('target')+(submitted?'Weekly Challenge completed':'Weekly Challenge')+'</h2><button class=desk-rail-link onclick="deskChallenge('+Number(current?.id||0)+')">'+imageHTML+'<span><b>'+cwE(title)+'</b><small>'+cwE(summary)+'</small>'+(!submitted&&countdown?'<small class=desk-countdown>'+cwE(countdown)+'</small>':'')+'</span><span aria-hidden=true>›</span></button>'+freePrompt+((cw.data?.showcased||[]).some(x=>x.showcase)?'<button class=desk-small-link onclick="hubOpenShowcase()">Read featured entries →</button>':'')+'</section>';
 const writer='<section class="desk-rail-section desk-writer-section"><h2>'+ssIcon('achievements')+'Writer of the Week</h2>'+(w?'<button class=desk-rail-link onclick="hubFeaturedWriter(0)"><span class=desk-winner>'+((w.avatar&&avatarCanvas(w.avatar,'',192))||cwE(ssInitials(w.first)))+'</span><span><b>'+cwE(w.first)+'</b><small>'+cwE(w.title)+'</small></span><span aria-hidden=true>›</span></button>'+(w.body?'<blockquote class=desk-writer-excerpt>'+cwE(hubWriterExcerpt(w.body))+'</blockquote>':'')+'<button class=desk-small-link onclick="hubFeaturedWriter(0)">Read winning entry →</button>':'<p>Could it be you?</p>')+'</section>';
 const goals=[
  ['3 skill rounds',Math.min(3,Math.max(0,Number(wk?.rounds)||0)),3,'skills'],
  ['1 paragraph',Math.min(1,Math.max(0,Number(wk?.paragraphs)||0)),1,'paragraphs'],
  ['Weekly Challenge',Number(!!wk?.submitted),1,'challenge']
 ];
 const tiles=goals.map(([label,done,target,dest])=>{
  const earned=!!wk&&done>=target,status=earned?'Done':wk?done+' / '+target:'—';
  return '<button type=button class="desk-goal-tile'+(earned?' earned':'')+'" aria-label="'+cwE(label+' — '+(earned?'completed':wk?done+' of '+target+' completed':'progress unavailable'))+'" onclick="ssNavigate(\''+dest+'\')"><span class=desk-goal-check aria-hidden=true>'+(earned?'✓':'○')+'</span><span class=desk-goal-label>'+cwE(label)+'</span><small>'+status+'</small></button>'
 }).join('');
 const badge='<section class="desk-rail-section desk-badge-section"><h2>'+ssIcon('achievements')+(wk?.trifecta?'Badge earned':'Your next badge')+'</h2><div class=desk-badge-intro>'+rewardBadge('weekly',!!wk?.trifecta)+'<span><b>Weekly Writing Champion</b><small>'+(wk?.trifecta?'Congratulations!':wk?'Complete all three goals to unlock':cw.loading?'Loading progress…':'Goals open with the next challenge.')+'</small></span></div><div class=desk-goal-tiles aria-label="Weekly badge goals">'+tiles+'</div></section>';
 const notice='<section class="desk-rail-section desk-notice-section"><h2>'+ssIcon('megaphone')+'Imaginarium Noticeboard</h2><div id=desk-notice-content>'+deskNoticeHTML()+'</div></section>';
 return challenge+writer+badge+notice
}
function deskShelfCapacity(){
 return matchMedia('(min-width:1600px)').matches?10:matchMedia('(min-width:1440px)').matches?9:matchMedia('(min-width:1200px)').matches?8:matchMedia('(min-width:1000px)').matches?6:matchMedia('(min-width:650px)').matches?4:2
}
function deskShelfPool(){
 return [...hubLibrary.works.map(w=>({kind:'public',work:w})),...hubExemplars.map(w=>({kind:'sample',work:w}))]
}
function deskShelfCard(item){
 const w=item.work,click=item.kind==='sample'?'deskRead('+discoverBooks.indexOf(w)+',true)':'deskRead('+w.id+')';
 return '<div class=desk-book-slot><button type=button class=desk-book aria-label="'+cwE(w.title||'Untitled')+'" title="'+cwE(w.title||'Untitled')+'" onclick="'+click+'">'+discoverCover(w)+'</button></div>'
}
function deskShelfHTML(){
 const pool=deskShelfPool(),capacity=deskShelfCapacity(),count=Math.max(1,Math.min(pool.length,capacity));
 const offset=deskPressOffset%Math.max(1,pool.length),visible=Array.from({length:Math.min(pool.length,capacity)},(_,i)=>pool[(offset+i)%pool.length]);
 const disabled=pool.length<2;
 return '<div class=desk-shelf-title><h2>'+ssIcon('book')+'<span>Fresh off <br>the press</span></h2></div><div class=desk-shelf-content><div class=desk-shelf-row><button class=desk-shelf-arrow type=button aria-label="Previous books" onclick="deskRotate(-1)" '+(disabled?'disabled':'')+'>‹</button><div class=desk-books style="--desk-count:'+count+'"><div class=desk-book-track>'+(visible.length?visible.map(deskShelfCard).join(''):'<small class=desk-shelf-empty>'+(hubLibrary.loading?'Loading publications…':'No publications yet.')+'</small>')+'</div></div><button class=desk-shelf-arrow type=button aria-label="Next books" onclick="deskRotate(1)" '+(disabled?'disabled':'')+'>›</button></div></div>'
}
function deskShelfPaused(shelf){
 return deskChallengeOpen||document.hidden||deskTyping(document.activeElement)||document.body.classList.contains('desk-writing-active')||document.body.classList.contains('desk-focus')||shelf.matches(':hover,:focus-within')||document.querySelector('dialog[open]')||matchMedia('(prefers-reduced-motion: reduce)').matches
}
async function deskRotate(direction,automatic=false){
 if(automatic)deskNoticeTick();
 const shelf=document.getElementById('desk-shelf'),track=shelf?.querySelector('.desk-book-track'),pool=deskShelfPool(),count=Math.min(pool.length,deskShelfCapacity());
 if(!track||shelf.hidden||deskShelfAnimating||pool.length<2)return;
 if(automatic&&deskShelfPaused(shelf))return;
 const nextOffset=(deskPressOffset+direction+pool.length)%pool.length;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!track.animate){deskPressOffset=nextOffset;deskRefreshShelf();return}
 deskShelfAnimating=true;
 let animation,added;
 try{
  const nextIndex=direction>0?(deskPressOffset+count)%pool.length:nextOffset;
  track.insertAdjacentHTML(direction>0?'beforeend':'afterbegin',deskShelfCard(pool[nextIndex]));
  added=direction>0?track.lastElementChild:track.firstElementChild;
  added.querySelector('img')?.setAttribute('loading','eager');
  const distance=Math.abs(track.children[1].getBoundingClientRect().left-track.children[0].getBoundingClientRect().left);
  const start=direction>0?0:-distance,end=direction>0?-distance:0;
  animation=track.animate([{transform:'translateX('+start+'px)'},{transform:'translateX('+end+'px)'}],{duration:650,easing:'ease-in-out',fill:'forwards'});
  await animation.finished;
  if(!track.isConnected||shelf.hidden||!deskEnabled()){added?.remove();return}
  // Keep the overlapping covers in the DOM; reset the track at the exact same
  // visual position. No opacity change and no image reload between steps.
  (direction>0?track.firstElementChild:track.lastElementChild)?.remove();
  added=null;deskPressOffset=nextOffset;deskShelfSignature=deskShelfHTML();
 }catch{added?.remove()}finally{animation?.cancel();deskShelfAnimating=false}
}
function deskRefreshShelf(){
 const shelf=document.getElementById('desk-shelf');if(!shelf||shelf.hidden||!deskEnabled())return;
 const html=deskShelfHTML();
 if(deskShelfSignature!==html){deskShelfSignature=html;shelf.innerHTML=html;shelf.dataset.shelfMode='press';shelf.setAttribute('aria-label','Fresh off the press')}
}
