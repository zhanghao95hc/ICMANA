// Exercise delayed native audio calls in a disposable browser. Never record,
// unmute or adjust any output device. All music stays inside the game page.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {companyCase} from '../companyCase.ts'
import {fresh,serialize,saveTurn,restoreLibrary,KEY} from '../../src/storage.ts'
import {version} from '../../src/release.ts'

const channel=process.env.BROWSER||'chrome'
const target=browserTarget(process.argv[2])
const offline=target.protocol==='file:'
const browser=await chromium.launch({channel})
try{
  const p=await browser.newPage({offline,locale:'zh-CN',viewport:{width:1366,height:768}})
  const {issues,requests}=observePage(p,target)
  p.setDefaultTimeout(9500)
  p.setDefaultNavigationTimeout(60000)
  const lib=fresh()
  lib.auto=saveTurn(companyCase('plain',6))
  Object.assign(lib.settings,{room:18,effects:40,music:16,muted:false,reduce:true})
  await p.addInitScript(([key,data])=>{
    localStorage.setItem(key,data)
    const log=window.audioTest={tracks:[],loops:new Set(),starts:0,stops:0,calls:[]}
    window.Audio=class extends Audio {
      constructor(...args){super(...args);log.tracks.push(this)}
    }
    function defer(kind,execute){
      log.calls.push(kind)
      if(log.next!==kind)return execute()
      log.next=undefined
      return new Promise(resolve=>{
        log.release=()=>{log.release=undefined;resolve(execute())}
      })
    }
    window.AudioContext=class extends AudioContext {
      constructor(...args){super(...args);log.ctx=this}
      resume(){return defer('resume',()=>super.resume())}
      suspend(){return defer('suspend',()=>super.suspend())}
    }
    const {start,stop}=AudioBufferSourceNode.prototype
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop){log.starts++;log.loops.add(this)}
      return start.apply(this,args)
    }
    AudioBufferSourceNode.prototype.stop=function(...args){
      if(this.loop){log.stops++;log.loops.delete(this)}
      return stop.apply(this,args)
    }
    log.visibility=hidden=>{
      if(hidden)Object.defineProperty(document,'hidden',{value:true,configurable:true})
      else delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    }
  },[KEY,serialize(lib)])
  await p.goto(target.href)
  assert.equal(await p.locator('.edition-link small').innerText(),version)
  await p.getByRole('button',{name:'继续游戏',exact:true}).click()
  const running=()=>p.waitForFunction(()=>{
    const a=window.audioTest
    return a.ctx?.state==='running'&&a.loops.size===1&&a.tracks.some(t=>!t.paused&&t.volume>0&&t.currentTime>0)
  })
  const idle=()=>p.waitForFunction(()=>{
    const a=window.audioTest
    return a.ctx.state==='suspended'&&!a.loops.size&&a.tracks.every(t=>t.paused&&!t.volume)
  })
  await running()

  // The page hid during resume. Suspend after that operation resolves.
  await p.evaluate(()=>window.audioTest.visibility(true))
  await idle()
  await p.evaluate(()=>{
    const a=window.audioTest
    a.next='resume'
    a.visibility(false)
    a.visibility(true)
    a.release()
  })
  await p.waitForFunction(()=>window.audioTest.calls.at(-1)==='suspend')
  await idle()

  // The page returned during suspend. Restart exactly one office loop.
  await p.evaluate(()=>window.audioTest.visibility(false))
  await running()
  await p.evaluate(()=>{
    const a=window.audioTest
    a.next='suspend'
    a.visibility(true)
    a.visibility(false)
    a.release()
  })
  await p.waitForFunction(()=>window.audioTest.calls.at(-1)==='resume')
  await running()

  // pagehide can precede a visibility update. A hidden page stays quiet.
  await p.evaluate(()=>{
    window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await idle()
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  await running()
  for(let n=0;n<6;n++){
    await p.evaluate(()=>{
      const a=window.audioTest
      a.visibility(true)
      a.visibility(false)
      a.visibility(true)
    })
    await idle()
    await p.evaluate(()=>window.audioTest.visibility(false))
    await running()
  }
  await p.evaluate(()=>window.audioTest.visibility(true))
  await idle()
  const stats=await p.evaluate(()=>{
    const a=window.audioTest
    return {starts:a.starts,stops:a.stops,calls:a.calls.length,tracks:a.tracks.length}
  })
  assert.equal(stats.starts,stats.stops)
  assert.ok(stats.starts>=10&&stats.tracks<=2)
  const save=restoreLibrary(await p.evaluate(key=>localStorage.getItem(key),KEY))
  assert.equal(save.auto.game.week,6)
  assert.deepEqual(issues,[])
  if(offline)assert.deepEqual([...requests],[target.href])
  console.log(version,browser.version(),target.protocol,'audio delayed resume and suspend, pagehide and six visibility bursts',stats)
}finally{await browser.close()}
