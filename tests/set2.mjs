import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {practiceBank,practiceSet2,set2Skills,isSet2Id}=runInNewContext(readFileSync('backend/sets.js','utf8')+'\n'+readFileSync('backend/set2.js','utf8')+';({practiceBank,practiceSet2,set2Skills,isSet2Id})')
const ids=new Set()
assert.equal(set2Skills.length,35)
for(let b=0;b<5;b++){
 const original=practiceBank(b),snapshot=JSON.stringify(original),second=practiceSet2(b,original)
 assert.equal(Object.keys(second).length,35)
 assert.equal(JSON.stringify(original),snapshot)
 for(const k of set2Skills){
  const unit=second[k];assert.equal(unit.items.length,10);assert.ok(unit.tip)
  for(let j=0;j<10;j++){
   const q=unit.items[j],old=original[k].items[j],id=2000000+b*350+k*10+j
   if(k===22){
    assert.ok(q.stopActivity&&q.prompt&&q.answer)
    assert.ok(q.answer.split(/\s+/).length<q.prompt.split(/\s+/).length)
    assert.ok(!q.wrong)
   }else{
    const fresh=[33,34].includes(k)&&old.wrong?.length===1
    if(fresh)assert.notEqual(q.prompt+' '+q.answer,old.prompt+' '+old.answer)
    else{assert.equal(q.prompt,old.prompt);assert.equal(q.answer,old.answer)}
    assert.equal(q.wrong.length,1);assert.ok(q.wrong[0]&&q.wrongFeedback)
    assert.ok(!q.allValid&&!q.typedChoice&&!q.also)
    const accepted=[q.answer,...(!fresh&&old.allValid?old.wrong||[]:[]),...(!fresh?old.also||[]:[])]
    assert.ok(!accepted.some(a=>a.trim().toLowerCase()===q.wrong[0].trim().toLowerCase()))
   }
   assert.ok(!/[<>]|undefined/.test(JSON.stringify(q)))
   assert.ok(isSet2Id(id)&&!ids.has(id));ids.add(id)
  }
 }
 assert.ok(!isSet2Id(1999999)&&!isSet2Id(2001750))
}
assert.equal(ids.size,1750)
console.log('Set 2: 1,750 distinct IDs, 175 sets, preserved existing questions and fresh two-choice/stop-word exercises; Set 1 unmodified')
