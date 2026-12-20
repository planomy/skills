// Run from repository root with node tests/bank.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const build=runInNewContext(readFileSync('backend/sets.js','utf8')+';practiceBank')
const seen=new Set()
for(let band=0;band<5;band++){
 const sets=build(band)
 assert.equal(sets.length,35)
 for(const {items,tip} of sets){
  assert.ok(tip)
  assert.equal(items.length,10)
  for(const q of items){
   const key=JSON.stringify(q)
   assert.ok(!seen.has(key),q.prompt)
   seen.add(key)
   assert.ok(q.prompt&&q.answer&&!/[<>]|undefined/.test(key),key)
   const options=[q.answer,...(q.wrong||q.also)].map(s=>s.trim().toLowerCase())
   assert.ok(options.every(Boolean))
   assert.equal(options.length,new Set(options).size,key)
   if(q.wrong&&!q.economy)assert.ok([2,3].includes(options.length))
   if(q.allValid){if(q.economy){assert.ok(options.length>=1&&options.length<=3);const original=q.prompt.match(/\[([^\]]+)\]/)[1].trim().split(/\s+/).length;assert.ok(options.every(o=>o.split(/\s+/).length<=original/2))}else assert.equal(options.length,3);assert.ok(options.every(o=>Object.keys(q.feedback).some(k=>k.trim().toLowerCase()===o&&q.feedback[k])));assert.match(q.prompt,/\[[^\]\r\n]+\]|__/)}
  }
 }
}
console.log(seen.size+' distinct question records across five bands')
