// Fixed completed calendar weeks, Brisbane time (UTC+10 year round).
const DAY=86400000;
const day=t=>Math.floor((t+36000000)/DAY);
const fmt=new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export function weeklyWindow(now=Date.now()){
 const today=day(now), weekday=((today+3)%7+7)%7, end=today-weekday-1,start=end-6;
 return {start,end,from:today-end,to:today-start+1,dates:fmt.format(new Date(start*DAY))+' – '+fmt.format(new Date(end*DAY))};
}
export function weeklyReport(p,names,now=Date.now()){
 const window=weeklyWindow(now), rounds=p.rounds||[], events=(p.paragraphs||[]).flatMap(r=>r.events||[]);
 function stats(offset){
  const from=window.from+offset*7,to=from+7,within=r=>r.day>=from&&r.day<to;
  const rows=rounds.filter(within),para=events.filter(within),sum=(a,k)=>a.reduce((n,r)=>n+(r[k]||0),0);
  const questions=rows.reduce((n,r)=>n+(r.n??1),0),gaps=sum(para,'gaps'),n=questions+gaps,correct=sum(rows,'correct')+sum(para,'first');
  return {rows,questions,gaps,n,correct,accuracy:n?Math.round(100*correct/n):null,paragraphs:sum(para,'completed'),checks:sum(para,'checks')};
 }
 const c=stats(0),old=stats(1),change=c.accuracy===null||old.accuracy===null?null:c.accuracy-old.accuracy;
 const awards=[];
 if(c.n>=50)awards.push({name:'Practice Champion',detail:c.n+' answers',symbol:'★',color:'#b78930'});
 if(c.n>=20&&c.accuracy>=90)awards.push({name:'Precision Writer',detail:c.accuracy+'% accuracy',symbol:'◎',color:'#b78930'});
 if(c.n>=20&&old.n>=20&&change>=10)awards.push({name:'Most Improved',detail:change+' percentage points higher',symbol:'↗',color:'#2455c5'});
 if(c.paragraphs>=3)awards.push({name:'Paragraph Master',detail:c.paragraphs+' paragraphs completed',symbol:'✎',color:'#2455c5'});
 const ranked=names.map((name,i)=>{
  const rows=c.rows.filter(r=>r.skill===i),n=rows.reduce((a,r)=>a+(r.n??1),0),correct=rows.reduce((a,r)=>a+r.correct,0);
  return {name,n,rate:n?Math.round(100*correct/n):null};
 }).filter(x=>x.name&&x.n>=5);
 const strongest=[...ranked].sort((a,b)=>b.rate-a.rate||b.n-a.n).slice(0,3);
 const revisit=[...ranked].sort((a,b)=>a.rate-b.rate||b.n-a.n).find(x=>x.rate<90);
 const challenge=revisit?'Complete two rounds of '+revisit.name+' and aim for 90% accuracy.':c.n>=50?'Answer '+(Math.ceil((c.n+1)/10)*10)+' questions and aim for 90% accuracy.':c.n?'Aim for 50 answers next week, one short session at a time.':'Complete one short skills round to get started.';
 const trend=[3,2,1,0].map(offset=>({label:fmt.format(new Date((window.end-offset*7)*DAY)),accuracy:stats(offset).accuracy}));
 const comparison=c.accuracy===null?'Your next round will start your accuracy record.':old.accuracy===null?'You achieved '+c.accuracy+'% accuracy this week.':'Previous week: '+old.accuracy+'% · This week: '+c.accuracy+'%'+(change>0?' · Up '+change+' percentage points!':'');
 return {student:p.name,firstName:p.name.trim().split(/\s+/)[0],dates:window.dates,start:window.start,end:window.end,engaged:!!(c.n||c.paragraphs||c.checks),n:c.n,questions:c.questions,gaps:c.gaps,accuracy:c.accuracy,paragraphs:c.paragraphs,change,awards,strongest,challenge,comparison,trend};
}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function weeklyEmail(r,{test=false}={}){
 const intro=r.engaged?'Here is what you achieved in your writing practice this week.':'A fresh week is a fresh start. Try one short activity to get your writing practice going again.';
 const greeting=(r.engaged?'Well done, ':'Ready for a fresh start, ')+r.firstName+'!';
 const metric=(label,value)=>'<td width="50%" style="padding:6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f6fc;border:1px solid #e1e7f0;border-radius:10px"><tr><td style="padding:18px 10px;text-align:center"><strong style="font-size:29px;color:#1949a8">'+esc(value)+'</strong><br><span style="font-size:13px;color:#475569">'+esc(label)+'</span></td></tr></table></td>';
 const heading=t=>'<h2 style="font-size:18px;color:#102b65;margin:26px 0 12px">'+esc(t)+'</h2>';
 const bar=(label,rate)=>'<tr><td style="padding:7px 8px 7px 0;font-size:13px">'+esc(label)+'</td><td width="37%" style="padding:7px 0"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#e6edf8"><tr><td width="'+(rate??0)+'%" height="9" bgcolor="#2759c3"></td><td height="9"></td></tr></table></td><td align="right" style="padding-left:8px;font-size:13px;font-weight:bold">'+(rate===null?'—':rate+'%')+'</td></tr>';
 const table=rows=>'<table role="presentation" width="100%" cellspacing="0" cellpadding="0">'+rows.join('')+'</table>';
 const awards=r.awards.length?heading('Your awards this week')+r.awards.map(a=>'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0;background:#fff8e8;border:1px solid #e7d2a2;border-radius:8px"><tr><td width="48" align="center" style="font-size:26px;color:#9b6c16;padding:12px">★</td><td style="padding:12px 8px"><strong style="color:#102b65">'+esc(a.name)+'</strong><br><span style="font-size:13px;color:#61543d">'+esc(a.detail)+'</span></td></tr></table>').join('')+'<p style="font-size:13px;color:#475569">Your teacher can view and print your achievement certificates.</p>':heading('Your next achievement awaits')+'<p>Every round brings you closer to an award.</p>';
 const metrics=r.engaged?'<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'+metric('Total answers',r.n)+metric('Accuracy',r.accuracy===null?'—':r.accuracy+'%')+'</tr><tr>'+metric('Skill questions',r.questions)+metric('Paragraphs completed',r.paragraphs)+'</tr></table><p style="font-size:12px;color:#64748b">Total answers include skill questions and paragraph gaps. Accuracy uses first-check results.</p>':'';
 const html='<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#edf2f8;font-family:Arial,sans-serif;color:#24334d;line-height:1.5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:18px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border:1px solid #dce4ef;border-radius:12px"><tr><td align="center" bgcolor="#102b65" style="padding:26px 12px;color:#fff"><h1 style="margin:0;font-size:26px">Mr C’s Skills Lab</h1><p style="margin:8px 0 4px;letter-spacing:1px;font-size:13px">YOUR WEEKLY WRITING REPORT</p><span style="font-size:13px;color:#dbe8ff">'+esc(r.dates)+'</span></td></tr><tr><td style="padding:24px">'+(test?'<p style="padding:10px;background:#fff4dc;color:#785400;font-size:13px"><strong>ADMIN TEST ONLY</strong> · Not sent to the student.</p>':'')+'<h2 style="font-size:22px;color:#102b65;margin:0 0 10px">'+esc(greeting)+'</h2><p>'+esc(intro)+'</p>'+metrics+(r.engaged?heading('Your accuracy')+'<p>'+esc(r.comparison)+'</p>'+table(r.trend.map(x=>bar(x.label,x.accuracy)))+awards+(r.strongest.length?heading('Your strongest skills')+table(r.strongest.map(x=>bar(x.name,x.rate))):''):'')+'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;background:#edf4ff;border-left:4px solid #2759c3"><tr><td style="padding:16px"><strong style="color:#102b65">Your challenge for next week</strong><br>'+esc(r.challenge)+'</td></tr></table><p>Keep up the good work!<br>Mr C</p><table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td bgcolor="#1949a8" style="border-radius:8px"><a href="https://skills.scribblers.au" style="display:block;padding:14px 24px;color:white;font-weight:bold;text-decoration:none">Let’s get practising!</a></td></tr></table></td></tr><tr><td align="center" style="padding:16px;color:#64748b;font-size:12px;border-top:1px solid #e1e7f0">Mr C’s Skills Lab · Your personal writing progress</td></tr></table></td></tr></table></body></html>';
 const text=(test?'ADMIN TEST ONLY — Not sent to the student.\n\n':'')+'Mr C’s Skills Lab | '+r.dates+'\n\n'+greeting+'\n'+intro+'\n'+(r.engaged?'\nTotal answers: '+r.n+'\nSkill questions: '+r.questions+'\nAccuracy: '+(r.accuracy===null?'—':r.accuracy+'%')+'\nParagraphs completed: '+r.paragraphs+'\n'+r.comparison+'\n'+r.trend.map(x=>x.label+': '+(x.accuracy===null?'—':x.accuracy+'%')).join('\n')+'\n'+r.awards.map(a=>a.name+': '+a.detail).join('\n')+'\n'+r.strongest.map(s=>s.name+': '+s.rate+'%').join('\n'):'')+'\n\nYour challenge: '+r.challenge+'\n\nMr C\nhttps://skills.scribblers.au';
 return {subject:(test?'[ADMIN TEST] ':'')+'Mr C’s Skills Lab – '+(r.engaged?'Your weekly writing report':'A fresh week of writing'),html,text};
}
