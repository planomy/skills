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
 discoverState.book=null;discoverState.gems=[];discoverState.shelfOffsets=[];discoverState.weeklyReadingCount=null;discoverBooks.splice(discoverSampleCount);discoverState.libraryStatus='Loading publications…';draw('discover');(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0));
 try{
  const result=await studioApi(discoverState.scope==='bookshelf'?'bookshelf':discoverState.scope==='following'?'following':'library');if(seq!==discoverState.seq)return;
  if(discoverState.scope==='bookshelf'&&typeof result.plus==='boolean'){const changed=live.plus!==result.plus||live.plusShelf!==result.plusShelf;live.plus=result.plus;live.academy=result.academy;live.plusShelf=result.plusShelf;if(changed&&mode==='discover'&&discoverState.book===null&&typeof deskEnabled==='function'&&deskEnabled())draw('discover')}
  discoverState.weeklyReadingCount=Number.isSafeInteger(result.weeklyReadingCount)?result.weeklyReadingCount:null;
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
