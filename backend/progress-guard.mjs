// Protect previously saved practice, while allowing the client's normal retries,
// unfinished rounds, and level switching. This is continuity validation, not
// authoritative grading: answer correctness is still calculated in the client.
function requireProgress(ok,message){
 if(!ok)throw Object.assign(new Error(message),{status:400,code:'progress_integrity'})
}
const validInt=n=>Number.isSafeInteger(n)&&n>=0;
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const scoreValid=r=>plain(r)&&[5,10].includes(r.total)&&validInt(r.correct)&&r.correct<=r.total;
function levels(state,band){
 if(!state)return {};
 return state.levels||{[band]:state};
}
export function checkProgressContinuity(next,previous,{registeredBand=1,legacyCount=35,packCount=0,at=Date.now()}={}){
 const nextLevels=levels(next,registeredBand),oldLevels=levels(previous,registeredBand);
 for(const [band,old] of Object.entries(oldLevels)){
  // A level that previously contained practice cannot silently disappear.
  if((old?.log?.length||Object.keys(old?.paragraphs||{}).length||Object.keys(old?.rounds||{}).length||old?.run))
   requireProgress(Object.hasOwn(nextLevels,band),'Saved year-level progress cannot be removed.');
 }
 for(const [band,level] of Object.entries(nextLevels)){
  const old=oldLevels[band]||{},log=level?.log,prior=old.log||[];
  requireProgress(Array.isArray(log)&&log.length>=prior.length,'Saved answers cannot be removed.');
  for(let i=0;i<log.length;i++){
   const x=log[i],p=prior[i];
   requireProgress(plain(x)&&validInt(x.id)&&validInt(x.time)&&typeof x.ok==='boolean'&&[0,5,10].includes(x.p),'Invalid answer record.');
   requireProgress(x.completed===undefined||typeof x.completed==='boolean','Invalid round completion flag.');
   if(p){
    requireProgress(x.id===p.id&&x.time===p.time&&x.ok===p.ok,'Previously recorded answers cannot be replaced.');
    requireProgress(x.p===p.p||(!p.ok&&p.p===0&&x.p===5),'Previously earned points cannot be changed.');
    requireProgress(p.completed!==true||x.completed===true,'Completed round records cannot be removed.');
   }else{
    const legacy=x.id<5*(legacyCount+(Number(band)===1?packCount:0));
    const modern=x.id>=1000000&&x.id<1000000+5*350&&Math.floor((x.id-1000000)/350)===Number(band);
    const second=x.id>=2000000&&x.id<2000000+5*350&&Math.floor((x.id-2000000)/350)===Number(band)&&([...Array(22).keys(),24,26,27].includes(Math.floor((x.id-2000000)%350/10)));
    requireProgress(legacy||modern||second,'Unknown question or wrong practice level. Reload Skills Lab.');
    requireProgress(x.ok?x.p===10:[0,5].includes(x.p),'Invalid answer points.');
    requireProgress(x.time>0&&x.time<=at+24*3600000,'Invalid answer date. Check your device clock.');
   }
  }
  const paragraphs=level?.paragraphs||{};
  for(const [key,p] of Object.entries(old.paragraphs||{})){
   const r=paragraphs[key];
   requireProgress(plain(r)&&Array.isArray(r.tries)&&Array.isArray(r.locked)&&Array.isArray(r.answers),'Saved paragraph progress cannot be removed.');
   requireProgress(p.tries.every((n,i)=>r.tries[i]>=n)&&p.locked.every((v,i)=>!v||r.locked[i]&&r.answers[i]===p.answers[i]),'Saved paragraph checks and completed gaps cannot be reversed.');
  }
  const rounds=level?.rounds||{};
  requireProgress(plain(rounds),'Invalid round history.');
  for(const [key,p] of Object.entries(old.rounds||{})){
   requireProgress(plain(rounds[key])&&rounds[key].count>=p.count,'Completed rounds cannot be removed.');
   if(Array.isArray(p.history)){
    const history=rounds[key].history;
    requireProgress(Array.isArray(history),'Saved round history cannot be removed.');
    for(const result of p.history){
     const r=history.find(x=>x?.number===result.number);
     requireProgress(r&&scoreValid(r)&&r.correct*result.total>=result.correct*r.total,'Saved best round results cannot be reduced.');
    }
   }
  }
  for(const r of Object.values(rounds)){
   requireProgress(plain(r)&&validInt(r.count)&&Array.isArray(r.recent),'Invalid round record.');
   if(r.history!==undefined){
    requireProgress(Array.isArray(r.history)&&r.history.every(x=>scoreValid(x)&&Number.isSafeInteger(x.number)&&x.number>=1&&x.number<=r.count&&(!x.ids||Array.isArray(x.ids)&&x.ids.length===x.total&&x.ids.every(validInt)))&&new Set(r.history.map(x=>x.number)).size===r.history.length,'Invalid saved round history.');
   }
  }
 }
}
