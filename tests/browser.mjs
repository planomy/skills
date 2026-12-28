// The release gate still runs one ordered browser suite with the same isolated
// server, shared fixtures and finally block. Individual .mjs.inc files are
// focused source fragments, not separate test entry points.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'

const suite=new URL('./browser-suite.mjs',import.meta.url)
const seen=new Set()
const source=readFileSync(suite,'utf8').trimEnd().split(/\r?\n/).map(line=>{
 const match=/^\/\/ @include (browser\/[\w.-]+\.mjs\.inc)$/.exec(line)
 if(!match||seen.has(match[1]))throw Error('Invalid or duplicate browser suite include: '+line)
 seen.add(match[1])
 return readFileSync(new URL(match[1],suite),'utf8')
}).join('')

// The assembled module has the same directory as the original entry, so
// relative imports and createRequire(import.meta.url) retain their resolution.
const hook=registerHooks({
 load(url,context,nextLoad){
  if(url===suite.href)return {format:'module',source,shortCircuit:true}
  return nextLoad(url,context)
 }
})
try{await import(suite.href)}finally{hook.deregister()}
