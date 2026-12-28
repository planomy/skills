// Keep the published browser assets byte-for-byte ordered while editing smaller source files.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const directive=/^(?:\/\/ @include (backend\/frontend\/[\w./-]+)|\/\* @include (backend\/frontend\/[\w./-]+) \*\/|<!-- @include (backend\/frontend\/[\w./-]+) -->)$/;
function readFrontendSource(file,encoding='utf8'){
 const source=fs.readFileSync(file,encoding);
 if(typeof source!=='string'||!source.includes('@include backend/frontend/'))return source;
 const parts=source.trimEnd().split(/\r?\n/).map(line=>{
  const match=directive.exec(line);
  if(!match)throw new Error('Invalid frontend include manifest: '+file);
  const target=path.resolve(root,match[1]||match[2]||match[3]);
  if(!target.startsWith(path.join(root,'backend','frontend')+path.sep))throw new Error('Invalid source path');
  return fs.readFileSync(target,encoding);
 });
 return parts.join('');
}
module.exports=readFrontendSource;
