import {BOBBLAB_URL} from './branding.mjs'
// Fixed completed calendar weeks, Brisbane time (UTC+10 year round).
const DAY=86400000;
const day=t=>Math.floor((t+36000000)/DAY);
const weekday=d=>((d+3)%7+7)%7;
// Brisbane Sunday 17:00 = Sunday 07:00 UTC. Keep pre-cutover history intact.
export function reportingDay(t,cutover=Infinity){
 const d=day(t);
 return t>=cutover&&weekday(d)===6&&t>=d*DAY+7*3600000?d+1:d;
}
export function nextSundayCutoff(t){
 const d=day(t),end=d+6-weekday(d),candidate=end*DAY+7*3600000;
 return candidate>t?candidate:candidate+7*DAY;
}
const fmt=new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const shortFmt=new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',timeZone:'UTC'});
export function weeklyWindow(now=Date.now(),offset=0,cutover=Infinity){
 const today=reportingDay(now,cutover), end=today-weekday(today)-1-offset*7,start=end-6;
 return {start,end,from:today-end,to:today-start+1,dates:fmt.format(new Date(start*DAY))+' – '+fmt.format(new Date(end*DAY))};
}
// Bucket report records once per reporting run. Replaying years of awards
// otherwise rescans the same lifetime records for every historical week.
export function prepareWeeklyStats(p,now=Date.now(),cutover=Infinity){
 const base=weeklyWindow(now,0,cutover).from,buckets=new Map()
 const add=(records,key)=>{for(const r of records){const index=Math.floor((r.day-base)/7);if(!Number.isFinite(index))continue
  if(!buckets.has(index))buckets.set(index,{rows:[],para:[]})
  buckets.get(index)[key].push(r)
 }}
 add(p.rounds||[],'rows');add((p.paragraphs||[]).flatMap(r=>r.events||[]),'para')
 return {base,buckets}
}
export function weeklyReport(p,names,now=Date.now(),offset=0,cutover=Infinity,prepared=prepareWeeklyStats(p,now,cutover)){
 const window=weeklyWindow(now,offset,cutover),memo=new Map()
 function stats(offset){
  if(memo.has(offset))return memo.get(offset)
  const from=window.from+offset*7,key=(from-prepared.base)/7
  const {rows,para}=prepared.buckets.get(key)||{rows:[],para:[]},sum=(a,k)=>a.reduce((n,r)=>n+(r[k]||0),0)
  const questions=rows.reduce((n,r)=>n+(r.n??1),0),gaps=sum(para,'gaps'),n=questions+gaps,correct=sum(rows,'correct')+sum(para,'first');
  const result={rows,questions,gaps,n,correct,accuracy:n?Math.round(100*correct/n):null,paragraphs:sum(para,'completed'),checks:sum(para,'checks'),points:sum(rows,'points')+sum(para,'points')}
  memo.set(offset,result);return result
 }
 const c=stats(0),old=stats(1),change=c.accuracy===null||old.accuracy===null?null:c.accuracy-old.accuracy;
 const awards=[];
 if(c.n>=50)awards.push({name:'Practice Champion',detail:c.n+' answers',symbol:'★',color:'#b78930'});
 if(c.n>=20&&c.accuracy>=90)awards.push({name:'Precision Writer',detail:c.accuracy+'% accuracy',symbol:'◎',color:'#b78930'});
 if(c.n>=20&&old.n>=20&&change>=10)awards.push({name:'Most Improved',detail:change+' percentage points higher',symbol:'↗',color:'#2455c5'});
 if(c.paragraphs>=3)awards.push({name:'Paragraph Master',detail:c.paragraphs+' paragraphs completed',symbol:'✎',color:'#2455c5'});
 const bySkill=new Map()
 for(const r of c.rows){const a=bySkill.get(r.skill)||{n:0,correct:0};a.n+=r.n??1;a.correct+=r.correct;bySkill.set(r.skill,a)}
 const ranked=names.map((name,i)=>{
  const {n=0,correct=0}=bySkill.get(i)||{}
  return {name,n,rate:n?Math.round(100*correct/n):null};
 }).filter(x=>x.name&&x.n>=5);
 const strongest=ranked.filter(x=>x.rate>=80).sort((a,b)=>b.rate-a.rate||b.n-a.n).slice(0,3);
 const revisit=[...ranked].sort((a,b)=>a.rate-b.rate||b.n-a.n).find(x=>x.rate<90);
 const challenge=revisit?'Complete two rounds of '+revisit.name+' and aim for 90% accuracy.':c.n>=50?'Answer '+(Math.ceil((c.n+1)/10)*10)+' questions and aim for 90% accuracy.':c.n?'Aim for 50 answers next week, one short session at a time.':'Complete one short skills round to get started.';
 const trend=[3,2,1,0].map(offset=>({label:shortFmt.format(new Date((window.end-offset*7)*DAY)),accuracy:stats(offset).accuracy}));
 const progress=(name,rate,detail)=>({name,rate:rate===null?null:Math.round(Math.max(0,Math.min(100,rate))),detail});
 const awardProgress=[
  progress('Practice Champion',c.n/50*100,c.n+' / 50 answers'),
  progress('Precision Writer',c.accuracy===null?null:Math.min(c.n/20,c.accuracy/90)*100,(c.accuracy===null?'No accuracy yet':c.accuracy+'% / 90% accuracy')+' · '+(c.n>=20?'Minimum 20 answers achieved ✓':c.n+' / 20 minimum answers')),
  progress('Paragraph Master',c.paragraphs/3*100,c.paragraphs+' / 3 paragraphs'),
  progress('Most Improved',c.n>=20&&old.n>=20&&change!==null?change/10*100:null,c.n>=20&&old.n>=20&&change!==null?(change>0?'+':'')+change+' / +10 percentage points':'At least 20 answers in each of two consecutive weeks needed')
 ].filter(a=>!awards.some(earned=>earned.name===a.name));
 const encouragement=[];
 if(strongest.length)encouragement.push('You achieved '+strongest[0].rate+'% accuracy in '+strongest[0].name+' this week. Keep it up!');
 else if(c.n)encouragement.push('You completed '+c.n+' '+(c.n===1?'answer':'answers')+' this week. Every bit of practice helps build your writing skills.');
 else if(c.paragraphs)encouragement.push('Well done on completing '+c.paragraphs+' '+(c.paragraphs===1?'paragraph':'paragraphs')+' this week!');
 else if(c.checks)encouragement.push('You kept working on your paragraphs this week. Keep going!');
 if(c.n>0&&c.n<50)encouragement.push('You were '+(50-c.n)+' '+(50-c.n===1?'answer':'answers')+' away from Practice Champion. Aim for 50 in the new week!');
 const comparison=c.accuracy===null?'Your next round will start your accuracy record.':old.accuracy===null?'You achieved '+c.accuracy+'% accuracy this week.':'Previous week: '+old.accuracy+'% · This week: '+c.accuracy+'%'+(change>0?' · Up '+change+' percentage points!':'');
 return {student:p.name,firstName:p.name.trim().split(/\s+/)[0],dates:window.dates,preview:offset===-1,asOf:offset===-1?fmt.format(new Date(day(now)*DAY)):null,start:window.start,end:window.end,engaged:!!(c.n||c.paragraphs||c.checks),n:c.n,points:c.points,questions:c.questions,gaps:c.gaps,accuracy:c.accuracy,paragraphs:c.paragraphs,change,awards,awardProgress,strongest,encouragement:encouragement.join(' '),challenge,comparison,trend};
}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function weeklyEmail(r,{test=false,attached=false,appUrl=BOBBLAB_URL}={}){
 const intro=r.engaged?'Here is what you achieved in your writing practice this week.':'A fresh week is a fresh start. Try one short activity to get your writing practice going again.';
 const greeting=(r.engaged?'Well done, ':'Ready for a fresh start, ')+r.firstName+'!';
 const metric=(label,value)=>'<td width="50%" style="padding:6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f6fc;border:1px solid #e1e7f0;border-radius:10px"><tr><td style="padding:18px 10px;text-align:center"><strong style="font-size:29px;color:#1949a8">'+esc(value)+'</strong><br><span style="font-size:13px;color:#475569">'+esc(label)+'</span></td></tr></table></td>';
 const heading=t=>'<h2 style="font-size:18px;color:#102b65;margin:26px 0 12px">'+esc(t)+'</h2>';
 // Use explicit widths for BOTH segments, a fixed table layout and non-empty
 // cells for email clients that expand empty cells or ignore a single width.
 const meter=rate=>{
  if(rate===null)return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;table-layout:fixed"><tr><td width="100%" height="9" bgcolor="#e6edf8" style="width:100%;height:9px;font-size:1px;line-height:9px">&nbsp;</td></tr></table>';
  const pct=Math.max(0,Math.min(100,Math.round(rate)));
  const cell=(w,color)=>'<td width="'+w+'%" height="9" bgcolor="'+color+'" style="width:'+w+'%;height:9px;background-color:'+color+';font-size:1px;line-height:9px">&nbsp;</td>';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;table-layout:fixed"><tr>'+(pct>0?cell(pct,'#2759c3'):'')+(pct<100?cell(100-pct,'#e6edf8'):'')+'</tr></table>';
 };
 const bar=(label,rate)=>'<tr><td width="48%" style="padding:7px 8px 7px 0;font-size:13px">'+esc(label)+'</td><td width="37%" style="width:37%;padding:7px 0">'+meter(rate)+'</td><td width="15%" align="right" style="padding-left:8px;font-size:13px;font-weight:bold">'+(rate===null?'—':rate+'%')+'</td></tr>';
 const table=rows=>'<table role="presentation" width="100%" cellspacing="0" cellpadding="0">'+rows.join('')+'</table>';
 const awards=r.awards.length?heading('Your awards this week')+r.awards.map(a=>'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0;background:#fff8e8;border:1px solid #e7d2a2;border-radius:8px"><tr><td width="48" align="center" style="font-size:26px;color:#9b6c16;padding:12px">★</td><td style="padding:12px 8px"><strong style="color:#102b65">'+esc(a.name)+'</strong><br><span style="font-size:13px;color:#61543d">'+esc(a.detail)+'</span></td></tr></table>').join('')+'<p style="font-size:13px;color:#475569">'+(attached?(test&&r.preview?'Preview PDF certificates are attached. These are provisional, not issued awards.':'Your personalised PDF certificates are attached. Find them again in My Achievements in bobblab.'):'Your teacher can view and print your achievement certificates.')+'</p>':heading('Your next achievement awaits')+'<p>Every round brings you closer to an award.</p>';
 const nextAwards=r.awardProgress.length?heading(r.awards.length?'Your next goals':'Your next achievement awaits')+'<p style="font-size:13px;color:#475569">See how close you came this week. Awards reset for each new reporting week.</p>'+r.awardProgress.map(a=>'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:12px 0"><tr><td style="padding-bottom:3px;font-weight:bold;color:#102b65;font-size:14px">'+esc(a.name)+'</td></tr><tr><td style="padding-bottom:6px;font-size:13px;color:#475569">'+esc(a.detail)+'</td></tr>'+(a.rate===null?'':'<tr><td>'+meter(a.rate)+'</td></tr>')+'</table>').join(''):'';
 const metrics=r.engaged?'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'+metric('Total answers',r.n)+metric('Accuracy',r.accuracy===null?'—':r.accuracy+'%')+'</tr><tr>'+metric('Points earned',r.points.toLocaleString('en-AU'))+metric('Paragraphs completed',r.paragraphs)+'</tr></table><p style="font-size:12px;color:#64748b">Total answers include skill questions and paragraph gaps. Accuracy uses first-check results.</p>':'';
 const community=r.community?heading('Weekly Challenge')+'<p>'+esc((r.community.submitted?'Submitted':'Not submitted')+' · '+(r.community.trifecta?'Trifecta completed':'Trifecta not completed')+' · '+r.community.bonus+' bonus points · '+r.community.streak+'-week streak')+'</p>':'';
 const html='<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#edf2f8;font-family:Arial,sans-serif;color:#24334d;line-height:1.5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:18px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border:1px solid #dce4ef;border-radius:12px"><tr><td align="center" bgcolor="#102b65" style="padding:26px 12px;color:#fff"><h1 style="margin:0;font-size:26px">bobblab</h1><p style="margin:8px 0 4px;letter-spacing:1px;font-size:13px">YOUR WEEKLY WRITING REPORT</p><span style="font-size:13px;color:#dbe8ff">' +esc(r.dates+(r.preview?' · Week to date, '+r.asOf:''))+'</span></td></tr><tr><td style="padding:24px">'+(test?'<p style="padding:10px;background:#fff4dc;color:#785400;font-size:13px"><strong>ADMIN TEST ONLY</strong> · Not sent to the student.</p>':'')+'<h2 style="font-size:22px;color:#102b65;margin:0 0 10px">'+esc(greeting)+'</h2><p>'+esc(intro)+'</p>'+(r.encouragement?'<p>'+esc(r.encouragement)+'</p>':'')+metrics+community+(r.engaged?heading('Your accuracy')+'<p>'+esc(r.comparison)+'</p>'+table(r.trend.map(x=>bar(x.label,x.accuracy)))+(r.awards.length?awards:'')+nextAwards+(r.strongest.length?heading('Your strongest skills')+table(r.strongest.map(x=>bar(x.name,x.rate))):''):'')+'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;background:#edf4ff;border-left:4px solid #2759c3"><tr><td style="padding:16px"><strong style="color:#102b65">Your challenge for next week</strong><br>'+esc(r.challenge)+'</td></tr></table><p>Keep up the good work!<br>Mr C</p><table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td bgcolor="#1949a8" style="border-radius:8px"><a href="'+esc(appUrl)+'" style="display:block;padding:14px 24px;color:white;font-weight:bold;text-decoration:none">Let’s get practising!</a></td></tr></table></td></tr><tr><td align="center" style="padding:16px;color:#64748b;font-size:12px;border-top:1px solid #e1e7f0">bobblab · Your personal writing progress'+(!test?' · To stop weekly reports, sign in and change your preference in My Achievements.':'')+'</td></tr></table></td></tr></table></body></html>';
 const text=(test?'ADMIN TEST ONLY — Not sent to the student.\n\n':'')+'bobblab | '+r.dates+(r.preview?' · Week to date, '+r.asOf:'')+'\n\n'+greeting+'\n'+intro+'\n'+(r.encouragement?r.encouragement+'\n':'')+(r.engaged?'\nTotal answers: '+r.n+'\nPoints earned: '+r.points+'\nAccuracy: '+(r.accuracy===null?'—':r.accuracy+'%')+'\nParagraphs completed: '+r.paragraphs+'\n'+r.comparison+'\n'+r.trend.map(x=>x.label+': '+(x.accuracy===null?'—':x.accuracy+'%')).join('\n')+'\n'+r.awards.map(a=>a.name+': '+a.detail).join('\n')+(attached&&r.awards.length?(test&&r.preview?'\nPreview PDF certificates are attached. These are provisional, not issued awards.':'\nYour personalised PDF certificates are attached. Find them again in My Achievements.'):'')+'\n'+r.awardProgress.map(a=>a.name+': '+a.detail).join('\n')+'\n'+r.strongest.map(s=>s.name+': '+s.rate+'%').join('\n'):'')+(r.community?'\nWeekly Challenge: '+(r.community.submitted?'Submitted':'Not submitted')+' · '+r.community.bonus+' bonus points · '+r.community.streak+'-week streak\n':'')+'\n\nYour challenge: '+r.challenge+'\n\nMr C\n'+appUrl+(!test?'\nTo stop weekly reports, sign in and change your preference in My Achievements.':'');
 return {subject:(test?'[ADMIN TEST] ':'')+'bobblab – '+(r.engaged?'Your weekly writing report':'A fresh week of writing'),html,text};
}

export function completedAwardWeeks(p,now=Date.now(),cutover=Infinity){
 const w=weeklyWindow(now,0,cutover),days=[...(p.rounds||[]).map(r=>r.day),...(p.paragraphs||[]).flatMap(r=>(r.events||[]).map(e=>e.day))];
 return [...new Set(days.filter(d=>Number.isSafeInteger(d)&&d>=w.from).map(d=>Math.floor((d-w.from)/7)))].sort((a,b)=>b-a);
}
