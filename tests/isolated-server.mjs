import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {DatabaseSync} from 'node:sqlite'
export async function isolatedServer(label,{now}={}){
 const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));const port=listener.address().port;await new Promise(resolve=>listener.close(resolve))
 const dir=mkdtempSync(join(tmpdir(),'skills-'+label+'-')),dbPath=join(dir,'test.sqlite'),capture=join(dir,'mail.json'),mock=join(dir,'mail-mock.mjs'),clockFile=join(dir,'clock.txt'),historyFile=join(dir,'mail-history.jsonl'),origin='http://127.0.0.1:'+port
 if(now!==undefined)writeFileSync(clockFile,String(now))
 writeFileSync(mock,[
  "import {readFileSync,writeFileSync,appendFileSync} from 'node:fs'",
  "if(process.env.TEST_CLOCK)Date.now=()=>Number(readFileSync(process.env.TEST_CLOCK,'utf8'))",
  "const native=globalThis.fetch;globalThis.fetch=async(url,opts)=>{if(String(url)==='https://api.resend.com/emails'){writeFileSync(process.env.TEST_CAPTURE,opts.body);appendFileSync(process.env.TEST_HISTORY,JSON.stringify({payload:JSON.parse(opts.body),key:opts.headers?.['Idempotency-Key']||null})+'\\n');return new Response(JSON.stringify({id:'mock-mail'}),{status:200,headers:{'Content-Type':'application/json'}})}return native(url,opts)}"
 ].join('\n'))
 let child
 async function start(){
  child=spawn(process.execPath,['--import',mock,'backend/server.mjs'],{env:{...process.env,APP_URL:origin,PORT:String(port),DB_PATH:dbPath,ADMIN_PASSWORD:'local-test-admin',JOIN_CODE:'local-test-join',MAIL_FROM:'test@example.invalid',RESEND_API_KEY:'local-test',TEST_CAPTURE:capture,TEST_HISTORY:historyFile,TEST_CLOCK:now===undefined?'':clockFile},stdio:['ignore','pipe','inherit']})
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Server startup timed out')),20000);const done=()=>{clearTimeout(timer);resolve()};child.stdout.on('data',b=>{if(String(b).includes('Skills Lab ready'))done()});child.once('error',e=>{clearTimeout(timer);reject(e)});child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited: '+code))})})
 }
 async function stop(){if(!child||child.exitCode!==null||child.signalCode!==null)return;const done=new Promise(resolve=>child.once('exit',resolve));child.kill();await done}
 async function close(){await stop();rmSync(dir,{recursive:true,force:true})}
 async function post(path,body={},cookie='',originOverride=origin){
  const res=await fetch(origin+path,{method:'POST',headers:{...(cookie?{Cookie:cookie}:{}),Origin:originOverride,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)})
  const data=await res.json()
  return {status:res.status,data,cookie:res.headers.get('set-cookie')?.split(';')[0]||null}
 }
 const mail=()=>existsSync(capture)?JSON.parse(readFileSync(capture,'utf8')):null
 const mailHistory=()=>existsSync(historyFile)?readFileSync(historyFile,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[]
 const setNow=t=>{if(now===undefined)throw Error('Test clock is disabled');writeFileSync(clockFile,String(t))}
 try{await start();const db=new DatabaseSync(dbPath);const joinCode=db.prepare("SELECT code FROM class_groups WHERE name='TV1'").get().code;db.close();return {dir,dbPath,origin,post,mail,mailHistory,setNow,start,stop,close,joinCode}}catch(e){await close();throw e}
}
