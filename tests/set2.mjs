import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {practiceBank,practiceSet2,set2Skills,isSet2Id}=runInNewContext(readFileSync('backend/sets.js','utf8')+'\n'+readFileSync('backend/set2.js','utf8')+';({practiceBank,practiceSet2,set2Skills,isSet2Id})')
const ids=new Set()
assert.equal(set2Skills.length,25)
for(let b=0;b<5;b++){
 const original=practiceBank(b),snapshot=JSON.stringify(original),second=practiceSet2(b,original)
 assert.equal(Object.keys(second).length,25)
 assert.equal(JSON.stringify(original),snapshot)
 for(const k of set2Skills){
  const unit=second[k];assert.equal(unit.items.length,10);assert.ok(unit.tip)
  for(let j=0;j<10;j++){
   const q=unit.items[j],old=original[k].items[j],id=2000000+b*350+k*10+j
   assert.equal(q.prompt,old.prompt);assert.equal(q.answer,old.answer)
   assert.equal(q.wrong.length,1);assert.ok(q.wrong[0]&&q.wrongFeedback)
   assert.ok(!q.allValid&&!q.typedChoice&&!q.also)
   const accepted=[old.answer,...(old.allValid?old.wrong||[]:[]),...(old.also||[])]
   assert.ok(!accepted.some(a=>a.trim().toLowerCase()===q.wrong[0].trim().toLowerCase()))
   assert.ok(!/[<>]|undefined/.test(JSON.stringify(q)))
   assert.ok(isSet2Id(id)&&!ids.has(id));ids.add(id)
  }
 }
 for(const k of [22,23,25,28,29,30,31,32,33,34])assert.ok(!second[k]&&!isSet2Id(2000000+b*350+k*10))
}
assert.equal(ids.size,1250)
console.log('Set 2: 1,250 distinct IDs, 125 sets, unchanged prompts and correct answers, one distinct distractor each; Set 1 unmodified')
