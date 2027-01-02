import {test} from 'node:test'
import type {TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {emptyShelf,prepareTransfer,readArea,trialRecord} from '../src/trialMode.ts'
import {fresh,KEY,TRIAL_KEY,restoreLibrary,saveTurn,serialize} from '../src/storage.ts'
import {Vault} from '../src/vault.ts'
import type {Result} from '../src/vault.ts'
import {reportWeek} from './play.ts'
import {companyCase} from './companyCase.ts'
import {environment,maxSignals,recorder,report,sessionLog} from '../src/diagnostics.ts'
import type {Feedback} from '../src/diagnostics.ts'

const serial=(job:()=>Result)=>navigator.locks.request(KEY+'.writer',{mode:'exclusive'},job)

function replace(t:TestContext,key:string,value:unknown){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else Reflect.deleteProperty(globalThis,key)})
}
function source(){
  const sample=fresh()
  const start=companyCase('mint',12)
  sample.auto=saveTurn(reportWeek(start),saveTurn(start))
  sample.manual[3]=saveTurn(start)
  sample.settings.muted=true
  sample.settings.edition='original'
  sample.settings.businessSize=1.15
  sample.settings.challenge=true
  return restoreLibrary(serialize(sample))!
}
function setup(t:TestContext){
  const game=source()
  const db=new Map([[TRIAL_KEY,serialize(game)]])
  const flags={quota:false,failVerify:false,writes:0}
  replace(t,'navigator',{locks:{async request(key:string,opts:object,run:()=>unknown){
    assert.equal(key,KEY+'.writer')
    assert.deepEqual(opts,{mode:'exclusive'})
    await Promise.resolve()
    return run()
  }}})
  replace(t,'localStorage',{getItem:(k:string)=>db.get(k)??null,setItem:(k:string,raw:string)=>{
    if(flags.quota)throw new DOMException('limit','QuotaExceededError')
    flags.writes++
    if(!flags.failVerify)db.set(k,raw)
  }})
  return {db,game,flags}
}
test('handoff keeps the demo intact, keeps destination preferences, copies shared items and preserves slot numbers',async t=>{
  const {db,game,flags}=setup(t)
  const initial=readArea(false)
  assert.equal(initial.library.settings.muted,true)
  assert.equal(initial.library.settings.businessSize,1.15)
  assert.equal(initial.library.settings.challenge,undefined)
  assert.equal(initial.library.settings.edition,'family')
  assert.equal(emptyShelf(initial.library),true)
  assert.equal(db.has(KEY),false)
  const prefs=fresh()
  prefs.settings.music=17
  db.set(KEY,serialize(prefs))
  const from=new Vault(readArea(true),serial)
  const transfer=prepareTransfer(game)!
  assert.equal(await transfer(from),'saved')
  assert.equal(await transfer(from),'conflict')
  assert.equal(flags.writes,1)
  assert.equal(db.get(TRIAL_KEY),serialize(game))
  assert.deepEqual(readArea(false).library,{...game,settings:prefs.settings})
  assert.equal(prepareTransfer(game),undefined)
})
test('both revisions are compared inside one lock, including a mutation after clicking confirm',async t=>{
  const {db,game,flags}=setup(t)
  for(const key of [KEY,TRIAL_KEY]){
    const start=db.get(key)
    const from=new Vault(readArea(true),serial)
    const pending=prepareTransfer(game)!(from)
    db.set(key,'changed from another window')
    assert.equal(await pending,'conflict')
    assert.equal(db.get(key),'changed from another window')
    if(start)db.set(key,start)
    else db.delete(key)
  }
  assert.equal(flags.writes,0)
  const from=new Vault(readArea(true),serial)
  const copy=prepareTransfer(game)!
  from.pending=1
  assert.equal(await copy(from),'busy')
  from.pending=0
  flags.quota=true
  assert.equal(await copy(from),'full')
  flags.quota=false
  flags.failVerify=true
  assert.equal(await copy(from),'unverified')
  assert.equal(db.has(KEY),false)
  assert.equal(db.get(TRIAL_KEY),serialize(game))
  flags.failVerify=false
  assert.equal(await copy(from),'saved')
  assert.deepEqual(readArea(false).library,game)
})
test('unused companies with memories, outfits, balance or slots still need manual review',t=>{
  const {game,db}=setup(t)
  const f=fresh()
  f.album.pinned='chi'
  for(const data of [f,{...fresh(),manual:game.manual},{...fresh(),closet:{credited:{'44':23},special:{},paid:[],favorites:[]}}]){
    db.set(KEY,serialize(data))
    assert.ok(restoreLibrary(serialize(data)))
    assert.equal(prepareTransfer(game),undefined)
  }
  db.set(KEY,'invalid')
  assert.equal(prepareTransfer(game),undefined)
  db.delete(KEY)
  const newer=saveTurn(companyCase('mint',13))
  assert.equal(trialRecord({...game,auto:newer}),false)
  const mixed={...game,manual:[...game.manual.slice(1),newer]}
  assert.equal(trialRecord(mixed),false)
  assert.equal(prepareTransfer(mixed),undefined)
  assert.equal(prepareTransfer({...game,auto:game.manual[3]}),undefined)
  game.auto!.game.cash=-1
  assert.equal(prepareTransfer(game),undefined)
})
test('local diagnostics use bounded copies and enumerate every exported field',t=>{
  const rec=recorder()
  const secret='private-123'
  rec.track(secret as never,'saved')
  rec.track('constructor' as never,'saved')
  rec.track('save','__proto__' as never)
  assert.deepEqual(rec.copy(),[])
  for(let i=0;i<1004;i++)rec.track('save','saved')
  const rows=rec.copy()
  assert.equal(rows[0].count,999)
  rows[0].count=0
  assert.equal(rec.copy()[0].count,999)
  for(let i=0;i<100;i++)rec.track(i%2?'script':'asset','failure')
  assert.equal(rec.copy().length,maxSignals)
  rec.clear()
  assert.deepEqual(rec.copy(),[])
  const agent='Windows Chrome/142.0.0 Edg/144.2 '+secret
  replace(t,'navigator',{userAgent:agent,locks:{}})
  replace(t,'location',{protocol:'file:',href:secret})
  replace(t,'innerHeight',720)
  replace(t,'innerWidth',1280)
  assert.deepEqual(environment(agent,'file:',false,false,true),{browser:'Edge 144',platform:'Windows',page:'单文件',viewport:'常规',locks:true})
  sessionLog.track('save','conflict')
  t.after(sessionLog.clear)
  const notes={topic:'音效',impact:'改进建议',frequency:'有时出现',extra:secret} as const
  const output=report(notes)
  assert.ok(!output.includes(secret))
  assert.deepEqual(Object.keys(JSON.parse(output)).sort(),['environment','events','feedback','format','kind','version'])
  assert.equal(JSON.parse(report({...notes,topic:secret} as unknown as Feedback)).feedback,undefined)
})
