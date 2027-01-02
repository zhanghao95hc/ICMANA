import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inspectRecord,Vault} from '../src/vault.ts'
import {fresh,KEY,maxCharacters,parseLibrary,readStorage,saveTurn,serialize} from '../src/storage.ts'
import {start} from '../src/engine.ts'
import {islandSample} from './checkpoints.ts'
import {buyDress,wallet} from '../src/wardrobe.ts'

const full=()=>({...fresh(),auto:saveTurn(islandSample()),manual:Array.from({length:6},(_,n)=>saveTurn(start(false,n))),
  closet:{credited:{'44':100},special:{},paid:[],favorites:[]}})
test('salvage checks each whole slot without merging periods or generating funds',()=>{
 const data=full()
 const corrupted=structuredClone(data)
 corrupted.manual[5].game.week=-1
 const raw=serialize(corrupted)
 assert.equal(parseLibrary(raw),null)
 const {copy,slots}=inspectRecord(raw)
 assert.ok(copy)
 assert.equal(copy.manual.filter(Boolean).length,5)
 assert.equal(copy.manual[5],null)
 assert.deepEqual(copy.auto,data.auto)
 assert.deepEqual(wallet(copy),wallet(data))
 assert.match(slots[6],/损坏/)
 assert.deepEqual(parseLibrary(serialize(copy)),copy)
 const newer=structuredClone(data)
 Object.assign(newer.auto.game,{version:2})
 assert.match(inspectRecord(serialize(newer)).slots[0],/过新/)
 assert.equal(inspectRecord(serialize(newer)).copy?.auto,null)
 corrupted.closet.credited['44']=-11
 assert.equal(inspectRecord(serialize(corrupted)).copy,undefined)
 assert.equal(inspectRecord(JSON.stringify({...data,v:2})).copy,undefined)
 assert.equal(inspectRecord('[').copy,undefined)
 assert.equal(inspectRecord(' '.repeat(maxCharacters+1)).copy,undefined)
})
test('one winner for each pair of writes across 100 shared snapshots. No stale settings, outfit, load or import can replace it',async t=>{
 const state={raw:serialize(full()),bad:false,mismatch:false}
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 const store={getItem(k:string){assert.equal(k,KEY);return state.raw},setItem(k:string,value:string){
  assert.equal(k,KEY)
  if(state.bad)throw new DOMException('limit','QuotaExceededError')
  if(!state.mismatch)state.raw=value
 }}
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store})
 t.after(()=>{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else Reflect.deleteProperty(globalThis,'localStorage')})
 const session=()=>new Vault(readStorage(),async act=>{await Promise.resolve();return act()})
 for(let i=0;i<100;i++){
  const a=session(),b=session(),l=readStorage().library
  const before=state.raw
  const next={...l,settings:{...l.settings,muted:!l.settings.muted}}
  const kinds=['manual','auto','import','preference','load','purchase'] as const
  assert.deepEqual(await Promise.all([a.commit(next,'preference'),b.commit(l,kinds[i%6])]),['saved','conflict'])
  assert.deepEqual(parseLibrary(state.raw),next)
  assert.notEqual(before,state.raw)
 }
 const a=session(),prev=readStorage().library
 const purchase=buyDress(prev,'shen','date')
 assert.notEqual(purchase,prev)
 const before=state.raw
 state.bad=true
 assert.equal(await a.commit(purchase,'purchase'),'full')
 assert.equal(state.raw,before)
 assert.equal(await a.commit(full(),'import'),'full')
 assert.equal(state.raw,before)
 state.bad=false
 state.mismatch=true
 assert.equal(await a.commit(purchase,'purchase'),'unverified')
 state.mismatch=false
 assert.equal(a.awaitingReview,true)
 assert.equal(await a.commit(purchase,'purchase'),'unverified')
 assert.deepEqual(a.review(),{kind:'unchanged',state:'saved'})
 assert.equal(a.awaitingReview,false)
 assert.equal(await a.commit(purchase,'purchase'),'saved')
 assert.equal(wallet(readStorage().library).balance,wallet(purchase).balance)
 const stale=session()
 await a.commit(prev,'auto')
 await a.commit(purchase,'auto')
 assert.equal(await stale.commit(prev,'preference'),'conflict')
 state.raw=''
 const locked=session()
 assert.equal(await locked.commit(prev,'auto'),'blocked')
 assert.equal(state.raw,'')
 assert.equal(await locked.commit(prev,'recover'),'saved')
 assert.deepEqual(parseLibrary(state.raw),prev)
 assert.equal(await locked.commit({...prev,manual:[]},'import'),'invalid')
 assert.equal(await locked.commit({...prev,note:'a'.repeat(maxCharacters)} as typeof prev,'manual'),'tooLarge')
 assert.equal(await new Vault(readStorage(),async()=>{throw new Error('denied')}).commit(prev,'auto'),'unsafe')
})

test('a denied read after a successful write never retries the debit and only unlocks against the original revision',async t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const initial=serialize(full())
  const state={raw:initial as string|null,writes:0,denyAfter:1,faults:0}
  const store={
    getItem(k:string){
      assert.equal(k,KEY)
      if(state.faults>0){state.faults--;throw new DOMException('blocked','SecurityError')}
      return state.raw
    },
    setItem(k:string,v:string){
      assert.equal(k,KEY)
      state.faults=state.denyAfter
      state.raw=v
      state.writes++
    }
  }
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store})
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else Reflect.deleteProperty(globalThis,'localStorage')})
  const open=()=>new Vault(readStorage(),async task=>task())
  const base=readStorage().library,owned=buyDress(base,'shen','date')
  assert.notEqual(base,owned)
  const a=open()
  assert.equal(await a.commit(owned,'purchase'),'saved')
  assert.equal(state.writes,1)
  assert.equal(a.check(),'saved')
  assert.equal(a.review(),undefined)
  assert.equal(wallet(readStorage().library).balance,wallet(owned).balance)
  const transferred=state.raw!
  state.raw=initial
  state.denyAfter=3
  const b=open()
  assert.equal(await b.commit(owned,'purchase'),'unverified')
  assert.equal(b.awaitingReview,true)
  assert.equal(b.check(),'unverified')
  assert.equal(b.review()?.kind,'unavailable')
  const proof=b.review()
  assert.equal(proof?.kind,'present')
  assert.equal(wallet(proof.disk.library).balance,wallet(owned).balance)
  assert.equal(b.matches(proof.raw),true)
  for(const kind of ['auto','manual','retry','load','preference','recover','purchase','import','layout'] as const)
    assert.equal(await b.commit(base,kind),'unverified')
  assert.equal(state.writes,2)
  assert.equal(state.raw,proof.raw)
  state.raw=transferred
  assert.equal(b.matches(proof.raw),false)
  assert.equal(b.review()?.kind,'other')
  state.raw=null
  assert.equal(b.review()?.kind,'other')
  state.raw=initial
  assert.equal(b.check(),'unverified')
  assert.deepEqual(b.review(),{kind:'unchanged',state:'saved'})
  state.raw=transferred
  assert.equal(await b.commit(base,'auto'),'conflict')
  assert.equal(state.writes,2)
  state.raw='['
  const damaged=open()
  state.denyAfter=2
  assert.equal(await damaged.commit(base,'recover'),'unverified')
  assert.equal(damaged.review()?.kind,'present')
  state.raw='['
  assert.deepEqual(damaged.review(),{kind:'unchanged',state:'blocked'})
  assert.equal(await damaged.commit(base,'manual'),'blocked')
  assert.equal(state.writes,3)
})

test('the ticket check treats full and trial independently and requires both tickets for transfer',async()=>{
  const {acceptOrder}=await import('../src/writeOrder.ts')
  const none={},a={full:'1'},b={full:'2'},c={trial:'3'},d={full:'2',trial:'3'}
  assert.ok(acceptOrder(none,none,'full'))
  assert.ok(!acceptOrder(a,none,'full'))
  assert.ok(!acceptOrder(none,a,'full'))
  assert.ok(!acceptOrder(a,b,'full'))
  assert.ok(!acceptOrder(a,c,'trial'))
  assert.ok(acceptOrder(d,b,'full'))
  assert.ok(acceptOrder(d,c,'trial'))
  assert.ok(!acceptOrder(d,b,'full','trial'))
  assert.ok(!acceptOrder(d,c,'full','trial'))
  assert.ok(acceptOrder(d,d,'full','trial'))
})
