// Playwright emulates foreground focus. For this additional Windows probe,
// run a headless child with its own new profile and an anonymous pipe.
// No connection to installed user profiles, no open debugging port or OS audio.
import {browserTarget} from '../../scripts/browser-target.mjs'
import {fresh,KEY,saveTurn,serialize} from '../../src/storage.ts'
import {companyCase} from '../companyCase.ts'
import {version} from '../../src/release.ts'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {join,dirname,basename} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtemp,rm,realpath,readFile,writeFile,mkdir} from 'node:fs/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {StringDecoder} from 'node:string_decoder'

const game=browserTarget(process.argv[2])
const offline=game.protocol==='file:'
const lib=fresh()
lib.auto=saveTurn(companyCase('mint',6))
Object.assign(lib.settings,{muted:false,music:28,room:30,effects:45,reduce:false})
const channel=process.env.BROWSER||'chrome'
assert.ok(['chrome','msedge'].includes(channel))
const exe=channel==='chrome'?join(process.env.ProgramFiles,'Google','Chrome','Application','chrome.exe'):
 join(process.env['ProgramFiles(x86)'],'Microsoft','Edge','Application','msedge.exe')
await realpath(exe)
const root=await realpath(tmpdir())
const base=await mkdtemp(join(root,'silicon-focus-'))
const args=['--no-first-run','--no-default-browser-check','--disable-background-networking',
  '--disable-sync','--headless','--disable-extensions','--mute-audio','--remote-debugging-pipe',
  '--user-data-dir='+base,'--window-size=1366,768','about:blank']
// Keep the inherited pipe on the process which we actually launched.
if(channel==='msedge')args.unshift('--edge-skip-compat-layer-relaunch')
const proc=spawn(exe,args,{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true})
const ended=once(proc,'exit')
const wait=n=>new Promise(r=>setTimeout(r,n))
const pending=new Map()
let buffer='',count=0,notify=()=>{}
let err=''
proc.stderr.on('data',t=>{err=(err+t.toString()).slice(-1024)})
proc.stdio[3].on('error',()=>{})
const parse=new StringDecoder('utf8')
proc.stdio[4].on('data',chunk=>{
 buffer+=parse.write(chunk)
 while(buffer.includes('\0')){
  const i=buffer.indexOf('\0')
  const v=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1)
  if(v.id){
    const go=pending.get(v.id)
    if(go){go(v);pending.delete(v.id)}
  }else notify(v)
 }
})
function send(method,params={},sessionId){
 const id=++count
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{pending.delete(id);reject(Error('timed out '+method+' '+err.slice(-180)))},16000)
  pending.set(id,r=>{clearTimeout(timer); if(r.error)reject(Error(JSON.stringify(r.error)));else resolve(r.result)})
  proc.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0')
 })
}
async function opening(fn){
 try{
   const info=await send('Browser.getVersion')
   console.log(info.product)
   const {targetInfos}=await send('Target.getTargets')
   const target=targetInfos.find(t=>t.type==='page'&&t.url==='about:blank')
   assert.ok(target)
   const {sessionId}=await send('Target.attachToTarget',{targetId:target.targetId,flatten:true})
   const page=(kind,params)=>send(kind,params,sessionId)
   await page('Page.enable')
   await page('Runtime.enable')
   await page('Network.enable')
   await page('Network.emulateNetworkConditions',{offline,latency:0,downloadThroughput:-1,uploadThroughput:-1})
   const call=async expression=>{
      const r=await page('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
      if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails).slice(-400))
      return r.result.value
   }
   const hide=()=>send('Target.createTarget',{url:'about:blank',newWindow:false,background:false})
   const show=()=>send('Target.activateTarget',{targetId:target.targetId})
   await fn({page,call,hide,show,target,info,sessionId})
 }finally{
   if(proc.exitCode===null&&proc.signalCode===null)await send('Browser.close').catch(()=>{})
   let timer
   const stopped=await Promise.race([ended.then(()=>true),new Promise(done=>timer=setTimeout(()=>done(false),8000))])
   clearTimeout(timer)
   if(!stopped){proc.kill();await ended}
   const where=await realpath(base)
   assert.equal(dirname(where),root)
   assert.match(basename(where),/^silicon-focus-[A-Za-z0-9]{6}$/)
   await rm(where,{recursive:true,force:true,maxRetries:10,retryDelay:300})
 }
}

// Listen to actual visibility and lifecycle events. Do not replace document.hidden
// or manufacture DOM events. WebAudio instrumentation delegates to the real nodes.
function observe(address,key,initial){
 if(location.href!==address)return
 localStorage.setItem(key,initial)
 const a=window.observations={signals:[],loops:new Set(),starts:0,stops:0,tracks:[],sound:0}
 for(const name of ['visibilitychange','freeze','resume'])
   document.addEventListener(name,e=>a.signals.push([e.type,document.visibilityState,e.isTrusted]))
 window.AudioContext=class extends AudioContext {
   constructor(...args){super(...args);a.ctx=this}
 }
 window.Audio=class extends Audio {
   constructor(...args){super(...args);a.tracks.push(this)}
 }
 const {start,stop}=AudioBufferSourceNode.prototype
 AudioBufferSourceNode.prototype.start=function(...args){
   if(this.loop){a.loops.add(this);a.starts++}else a.sound++
   return start.apply(this,args)
 }
 AudioBufferSourceNode.prototype.stop=function(...args){
   if(this.loop){a.loops.delete(this);a.stops++}
   return stop.apply(this,args)
 }
 a.read=()=>({visible:document.visibilityState,state:a.ctx?.state,loops:a.loops.size,starts:a.starts,
   stops:a.stops,sound:a.sound,playing:a.tracks.filter(t=>!t.paused&&t.volume>0&&t.currentTime>0).length,
   stopped:a.tracks.every(t=>t.paused&&t.volume===0),signals:a.signals})
}

await opening(async({page,call,hide,show,info,sessionId})=>{
 const events=[],requests=new Set(),watch=new Set([sessionId])
 notify=msg=>{
  if(!watch.has(msg.sessionId))return
  if(msg.method==='Network.requestWillBeSent'){
    const url=msg.params.request.url
    if(!/^(data|blob):/.test(url))requests.add(url)
  }
  if(msg.method==='Runtime.exceptionThrown')events.push(msg.params.exceptionDetails.text)
 }
 const source='('+observe.toString()+')('+[game.href,KEY,serialize(lib)].map(x=>JSON.stringify(x)).join(',')+')'
 await page('Page.addScriptToEvaluateOnNewDocument',{source})
 const visit=await page('Page.navigate',{url:game.href})
 assert.ok(!visit.errorText,visit.errorText)
 async function until(test,label){
  const start=Date.now()
  while(Date.now()-start<12000){
   const state=await call('window.observations?.read()')
   if(state&&test(state))return state
   await wait(80)
  }
  throw Error(label+' still pending '+JSON.stringify(await call('window.observations?.read()')))
 }
 await until(()=>true,'page')
 const pos=await call(`new Promise((resolve,reject)=>{
    const start=Date.now()
    function poll(){
      const button=document.querySelector('button[aria-label="继续游戏"]')
      if(button?.offsetWidth){
        const r=button.getBoundingClientRect()
        resolve({x:r.left+r.width/2,y:r.top+r.height/2});return
      }
      if(Date.now()-start>12000){reject('title unavailable');return}
      setTimeout(poll,50)
    }
    poll()
  })`)
 assert.equal(await call('document.querySelector(".edition-link small")?.textContent'),version)
 for(const type of ['mousePressed','mouseReleased'])
  await page('Input.dispatchMouseEvent',{type,...pos,button:'left',clickCount:1})
 const active=s=>s.visible==='visible'&&s.state==='running'&&s.loops===1&&s.playing===1
 const silent=s=>s.visible==='hidden'&&s.state==='suspended'&&s.loops===0&&s.stopped
 await until(active,'game audio')
 await wait(400)
 const before=await call('localStorage.getItem('+JSON.stringify(KEY)+')')
 const count=6
 for(let n=0;n<count;n++){
   const {targetId}=await hide()
   const quiet=await until(silent,'hidden')
   if(n%2===0){
     await page('Page.setWebLifecycleState',{state:'frozen'})
     await wait(320)
     await page('Page.setWebLifecycleState',{state:'active'})
     const again=await until(s=>silent(s)&&s.signals.at(-1)?.[0]==='resume','hidden after resume')
     assert.equal(again.sound,quiet.sound)
   }
   await show()
   await until(active,'return')
   await send('Target.closeTarget',{targetId})
 }
 const last=await until(active,'finish')
 assert.equal(last.starts,last.stops+1)
 assert.equal(last.loops,1)
 const expected=[]
 for(let n=0;n<count;n++){
   expected.push(['visibilitychange','hidden',true])
   if(n%2===0)expected.push(['freeze','hidden',true],['resume','hidden',true])
   expected.push(['visibilitychange','visible',true])
 }
 assert.deepEqual(last.signals,expected)
 assert.deepEqual(events,[])
 assert.equal(await call('localStorage.getItem('+JSON.stringify(KEY)+')'),before)
 // The peer changes one preference while the first page is genuinely
 // frozen. Confirm the persisted game stays the same and the original
 // page presents its conflict UI on wake, without rewriting that record.
 const peer=await hide()
 await until(silent,'before conflict')
 const peerSession=(await send('Target.attachToTarget',{targetId:peer.targetId,flatten:true})).sessionId
 watch.add(peerSession)
 const second=(method,args)=>send(method,args,peerSession)
 await second('Network.enable')
 await second('Network.emulateNetworkConditions',{offline,latency:0,downloadThroughput:-1,uploadThroughput:-1})
 await second('Runtime.enable')
 let saved
 await page('Page.setWebLifecycleState',{state:'frozen'})
 try{
   const next=await second('Page.navigate',{url:game.href})
   assert.ok(!next.errorText,next.errorText)
   const operate=async expression=>{
     const r=await second('Runtime.evaluate',{expression,userGesture:true,returnByValue:true})
     assert.ok(!r.exceptionDetails,r.exceptionDetails?.text)
     return r.result.value
   }
   const click=async selector=>{
     const until=Date.now()+10000
     do{
       if(await operate('(()=>{const b=document.querySelector('+JSON.stringify(selector)+');if(!b)return false;b.click();return true})()'))return
       await wait(80)
     }while(Date.now()<until)
     throw Error('No such control '+selector)
   }
   await click('button[aria-label="游戏设置"]')
   await click('.motion-switch')
   const until=Date.now()+9000
   do{
     saved=await operate('localStorage.getItem('+JSON.stringify(KEY)+')')
     if(saved&&JSON.parse(saved).settings.reduce)break
     await wait(80)
   }while(Date.now()<until)
   const updated=JSON.parse(saved)
   const previous=JSON.parse(before)
   assert.equal(previous.settings.reduce,false)
   assert.equal(updated.settings.reduce,true)
   assert.notEqual(previous._revision,updated._revision)
   previous._revision=updated._revision
   previous.settings.reduce=true
   assert.deepEqual(updated,previous)
 }finally{
   await page('Page.setWebLifecycleState',{state:'active'})
 }
 await show()
 await until(s=>active(s)&&s.signals.length>=expected.length+4,'conflict wake')
 const warning=await call('document.querySelector(".save-warning")?.innerText')
 assert.match(warning||'',/其他窗口已操作存档/)
 assert.equal(await call('localStorage.getItem('+JSON.stringify(KEY)+')'),saved)
 const awake=await call('window.observations.read()')
 assert.equal(awake.starts,awake.stops+1)
 assert.equal(awake.starts,count+2)
 assert.deepEqual(awake.signals.slice(expected.length),[
   ['visibilitychange','hidden',true],['freeze','hidden',true],
   ['resume','hidden',true],['visibilitychange','visible',true]
 ])
 await send('Target.closeTarget',{targetId:peer.targetId})
 assert.deepEqual(events,[])
 const result={version,channel,build:info.product,offline,tabs:count+1,freezeResume:count/2+1,starts:awake.starts,
   stops:awake.stops,singleLoop:true,unchanged:true,peerWriteProtected:true,trustedEvents:awake.signals.length}
 if(offline){
   assert.deepEqual([...requests],[game.href])
   result.htmlSha256=createHash('sha256').update(await readFile(fileURLToPath(game))).digest('hex')
 }else assert.ok([...requests].every(url=>new URL(url).origin===game.origin))
 if(process.env.PROOF_DIR){
  const dir=process.env.PROOF_DIR
  await mkdir(dir,{recursive:true})
  await writeFile(join(dir,'visibility-'+channel+'-'+(offline?'file':'web')+'.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
 }
 console.log('PASS',JSON.stringify(result))
})
