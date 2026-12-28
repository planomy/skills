const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=require('../backend/frontend-sources.cjs');
const entries=['index.html','backend/community.js','backend/community.css','backend/desk.js','backend/desk.css'];
const seen=new Set();
for(const entry of entries){
 const manifest=fs.readFileSync(entry,'utf8'),source=read(entry);
 for(const match of manifest.matchAll(/@include (backend\/frontend\/[\w./-]+)/g)){
  assert.ok(!seen.has(match[1]),'Duplicate source: '+match[1]);seen.add(match[1]);
  assert.ok(fs.statSync(match[1]).isFile(),match[1]);
 }
 assert.notEqual(source,manifest,entry);
 if(entry.endsWith('.js'))new vm.Script(source,{filename:entry});
}
const html=read('index.html'),start=html.indexOf('<script>',html.indexOf('/backend/progress-delta.js'));
assert.ok(start>=0&&html.lastIndexOf('</script>')>start);
new vm.Script(html.slice(start+8,html.lastIndexOf('</script>')),{filename:'index.html'});
assert.match(read('backend/community.js'),/function renderDiscover\(/);
assert.match(read('backend/desk.js'),/function deskDiscoverView\(/);
assert.equal(read('backend/landing.html'),fs.readFileSync('backend/landing.html','utf8'));
console.log('Frontend source manifests: unique files, assembled scripts and fallback passed.');
