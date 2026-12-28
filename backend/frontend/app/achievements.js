const studentAwardTypes=[
 {name:'Practice Champion',key:'practice',goal:'Complete 50 answers in a week.'},
 {name:'Precision Writer',key:'precision',goal:'Reach 90% accuracy with at least 20 answers in a week.'},
 {name:'Most Improved',key:'improved',goal:'Improve by 10 percentage points across two consecutive weeks, with 20 or more answers each week.'},
 {name:'Paragraph Master',key:'paragraph',goal:'Complete 3 paragraphs in a week.'},
 {name:'Weekly Trifecta',label:'Weekly Writing Champion',key:'weekly',goal:'Complete 3 skill rounds, a paragraph and the Weekly Challenge in one week.'}
];
let myBadgeTracks=[],myAwards=null,myAwardsError='',myAwardsBusy=false,myAwardsSequence=0,myWeeklyEmails=true,myWeeklyPreferenceBusy=false,myWeeklyPreferenceMessage='';
function viewAchievementPDF(id){
 if(Number.isSafeInteger(id)&&id>0)window.open('/api/certificate/'+id+'.pdf','_blank','noopener');
}
function studentTabs(selected){return ''}
function refreshMyAchievements(){
 const panel=document.querySelector('dialog[open] .desk-achievement-panel');
 if(panel)panel.innerHTML=renderMyAchievements(true);
 else if(mode==='achievements')draw('achievements')
}
async function openMyAchievements(asDialog=false){
 if(!live||live.admin)return;
 const seq=++myAwardsSequence;
 myAwards=null;myBadgeTracks=[];myAwardsError='';myAwardsBusy=true;
 if(asDialog)cwModal('My achievements','<div class=desk-achievement-panel>'+renderMyAchievements(true)+'</div>');
 else draw('achievements');
 try{const data=await request('achievements');if(seq===myAwardsSequence){myAwards=data.awards;myBadgeTracks=Array.isArray(data.badgeTracks)?data.badgeTracks:[];myWeeklyEmails=data.weeklyEmails;myWeeklyPreferenceMessage=''}}
 catch(e){if(seq===myAwardsSequence)myAwardsError=e.message}
 finally{if(seq===myAwardsSequence){myAwardsBusy=false;refreshMyAchievements()}}
}
async function setMyWeeklyEmails(enabled){
 if(myWeeklyPreferenceBusy)return;
 myWeeklyPreferenceBusy=true;myWeeklyPreferenceMessage='Saving…';refreshMyAchievements();
 try{const result=await request('weekly-preference',{enabled});myWeeklyEmails=result.weeklyEmails;myWeeklyPreferenceMessage=enabled?'Weekly emails enabled.':'Weekly emails turned off. You can still collect awards.'}
 catch(e){myWeeklyPreferenceMessage=e.message}
 finally{myWeeklyPreferenceBusy=false;refreshMyAchievements()}
}
function renderBadgeTrack(track){
 const e=escapeStop,fmt=n=>Number(n).toLocaleString('en-AU'),milestones=track.milestones||[],next=milestones.find(m=>!m.earned),earned=milestones.filter(m=>m.earned).length;
 const n=Math.max(0,Number(track.progress)||0),target=next?.target||milestones.at(-1)?.target||1;
 const goal=next?(track.key==='flame'?'Reach a '+next.target+'-week streak to unlock '+next.name+'.':fmt(Math.max(0,target-n))+' more '+(target-n===1?(track.key==='practice'?'skill answer':track.key==='paragraph'?'completed paragraph':'published work'):track.unit)+' to unlock '+next.name+'.'):'All badges in this track unlocked!';
 const points=track.key==='flame'?'Best streak: '+fmt(n)+' '+(n===1?'week':'weeks'):fmt(n)+' '+(n===1?(track.key==='practice'?'skill answer':track.key==='paragraph'?'completed paragraph':'published work'):track.unit);
 return '<section class=reward-track><div class=reward-track-head><div><h3>'+e(track.title)+'</h3><p>'+e(goal)+'</p></div><span>'+earned+' / '+milestones.length+' unlocked</span></div><div class=reward-track-progress><small>'+e(points)+'</small><div class=hub-progress-track role=progressbar aria-label="'+e(track.title)+' progress to next badge" aria-valuemin=0 aria-valuemax='+target+' aria-valuenow='+Math.min(n,target)+'><span style="width:'+Math.min(100,n/target*100)+'%"></span></div></div><div class=reward-milestones>'+milestones.map(m=>'<div class="achievement-count reward-collection-item">'+rewardBadge(track.key,m.earned,m.tier)+'<span class="reward-tier-label">'+e(m.tier==='special'?'Special':m.tier.charAt(0).toUpperCase()+m.tier.slice(1))+'</span><h3>'+e(m.name)+'</h3><p>'+fmt(m.target)+' '+e(m.target===1&&track.key==='book'?'published work':track.unit)+'</p><span class="reward-earned-count'+(m.earned?' earned':'')+'">'+(m.earned?'Earned':'Not earned yet')+'</span></div>').join('')+'</div></section>';
}
function renderMyAchievements(asDialog=false){
 const e=escapeStop,awards=myAwards||[];
 const top=studentTabs('achievements')+(!myAwardsBusy?'<div class=bar style="justify-content:flex-end">'+btn('Refresh','openMyAchievements('+asDialog+')')+'</div>':'');
 if(myAwardsBusy)return top+'<p role=status>Loading your achievements…</p>';
 if(myAwardsError)return top+'<p role=alert>'+e(myAwardsError)+'</p>';
 const preferences='<section class=box style="margin-top:20px"><h3>Weekly emails</h3><label><input type="checkbox" '+(myWeeklyEmails?'checked ':'')+(myWeeklyPreferenceBusy?'disabled ':'')+'onchange="setMyWeeklyEmails(this.checked)"> Receive weekly writing reports</label><p role="status">'+e(myWeeklyPreferenceMessage)+'</p></section>';
 const weeklyUnlocked=studentAwardTypes.filter(a=>awards.some(x=>x.name===a.name)).length;
 const totalMilestones=myBadgeTracks.reduce((n,t)=>n+t.milestones.length,0),milestonesUnlocked=myBadgeTracks.reduce((n,t)=>n+t.milestones.filter(m=>m.earned).length,0);
 const unlocked=weeklyUnlocked+milestonesUnlocked;
  const counts=studentAwardTypes.map(a=>{const n=awards.filter(x=>x.name===a.name).length;return '<div class="achievement-count reward-collection-item">'+rewardBadge(a.key,n>0)+'<h3>'+e(a.label||a.name)+'</h3><span class="reward-earned-count'+(n?' earned':'')+'">'+(n?n+' earned':'Not earned yet')+'</span><p>'+e(a.goal)+'</p></div>'}).join('');
 const cards=awards.map(a=>'<article class="achievement-record"><div class="achievement-ribbon">'+awardRibbon(a.symbol,a.color)+'</div><div class="achievement-info"><h3>'+e(a.name)+'</h3><p>'+e(a.detail)+'</p><small>'+e(a.dates)+'</small><div class="achievement-actions"><button type="button" onclick="viewAchievementPDF('+a.id+')">View / print</button><a href="/api/certificate/'+a.id+'.pdf?download=1">Download PDF</a></div></div></article>').join('');
 return '<section class="my-achievements">'+top+'<div class="reward-collection-heading"><div><h2>My badge collection</h2><p>Weekly badges arrive with certificates. Milestone badges unlock as you reach each goal.</p></div><strong>'+unlocked+' of '+(studentAwardTypes.length+totalMilestones)+' unlocked</strong></div><h2 class=reward-section-title>Weekly badges</h2><div class="achievement-counts reward-collection">'+counts+'</div>'+(myBadgeTracks.length?'<h2 class=reward-section-title>Milestone badges</h2><div class=reward-tracks>'+myBadgeTracks.map(renderBadgeTrack).join('')+'</div>':'')+'<h2>My certificates</h2>'+(cards?'<div class="achievement-records">'+cards+'</div>':'<div class="achievement-empty"><h3>Your first award awaits!</h3><p>Complete 50 answers, achieve 90% accuracy with at least 20 answers, improve by 10 percentage points across two qualifying weeks, or complete three paragraphs in a week.</p><p>New certificates are available after the Sunday 5 pm Brisbane reporting cutoff.</p>'+btn('Start practising',asDialog?"document.querySelector('dialog[open]')?.close();ssNavigate('skills')":'draw(0)','blue')+'</div>')+preferences+'</section>';
}

