// Web Locks serialize the callbacks, but the next renderer may still have
// an earlier copy of localStorage. Bind the page to two independent tickets
// BEFORE it reads either game library. Reserve a new ticket in a committed
// IndexedDB transaction before a write. Only the opaque tickets go here.
// The v1 localStorage payload is still the sole copy of the game.
import {KEY,TRIAL_KEY} from './storage.ts'
import type {Result} from './vault.ts'

type Area='full'|'trial'
type Tickets=Partial<Record<Area,string>>
const storeName='order'
const row='areas'
const area=(key:string):Area=>key===TRIAL_KEY?'trial':'full'
const lockName=KEY+'.writer'

export type Exclusive=(job:()=>Result,key:string,source:string|undefined,check:()=>Result)=>Promise<Result>

export function acceptOrder(current:Tickets,observed:Tickets,write:Area,read?:Area){
  return current[write]===observed[write]&&(!read||current[read]===observed[read])
}

function connect():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(lockName,1)
    let abandoned=false
    req.onupgradeneeded=()=>req.result.createObjectStore(storeName)
    req.onerror=req.onblocked=()=>{abandoned=true;reject(new Error('Writer database unavailable'))}
    req.onsuccess=()=>{
      const db=req.result
      db.onversionchange=()=>db.close()
      if(abandoned)db.close()
      else resolve(db)
    }
  })
}

type Reservation={observed:Tickets,write:Area,read?:Area,token:string|undefined}

function transaction(db:IDBDatabase,take?:Reservation):Promise<Tickets|null>{
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(storeName,take?'readwrite':'readonly')
    const store=tx.objectStore(storeName)
    const get=store.get(row)
    let result:Tickets|null=null
    tx.onabort=()=>reject(tx.error??new Error('Reservation aborted'))
    // A successful put request alone is insufficient. The next renderer
    // must see this reservation before it can enter its critical section.
    tx.oncomplete=()=>resolve(result)
    get.onsuccess=()=>{
      const prior:unknown=get.result
      if(prior!==undefined&&(!prior||typeof prior!=='object'||Array.isArray(prior)||
        !Object.entries(prior).every(([key,v])=>(key==='trial'||key==='full')&&typeof v==='string'))){
        tx.abort()
        return
      }
      const saved:Tickets=prior??{}
      if(!take){result=saved;return}
      const {observed,write,read,token}=take
      if(!acceptOrder(saved,observed,write,read))return
      const withToken=(tickets:Tickets)=>{
        const updated={...tickets}
        if(token===undefined)delete updated[write]
        else updated[write]=token
        return updated
      }
      store.put(withToken(saved),row)
      // Do not silently accept an unseen change in the other area.
      result=withToken(observed)
    }
  })
}

type PageOrder={db:IDBDatabase,observed:Tickets}
let page:PageOrder|undefined

export async function prepareWriter(){
  // A denied API must not block the title or prevent playing and exporting.
  // A slow/stuck bootstrap can never promote an already-open page to writer.
  let timer=0
  const startup=new AbortController()
  try{
    if(!navigator.locks||!globalThis.indexedDB)return
    const prepare=async()=>{
      const db=await connect()
      try{
        const observed=await navigator.locks.request(lockName,{mode:'exclusive',signal:startup.signal},()=>transaction(db))
        if(!observed||startup.signal.aborted){db.close();return}
        return {db,observed}
      }catch{db.close();return}
    }
    const timeout=new Promise<undefined>(done=>{
      timer=window.setTimeout(()=>{startup.abort();done(undefined)},3000)
    })
    page=await Promise.race([prepare(),timeout])
  }catch{page=undefined}
  finally{window.clearTimeout(timer)}
}

// A suspended peer may keep a Web Lock. Withdraw only a request which is
// still waiting. Once admitted, the actual write and verification must
// finish before reporting any result, even if the tab is slow.
async function waitForWriter(write:()=>Promise<Result>):Promise<Result>{
  const queue=new AbortController()
  const timer=window.setTimeout(()=>queue.abort(),3000)
  try{
    return await navigator.locks.request(lockName,{mode:'exclusive',signal:queue.signal},()=>{
      window.clearTimeout(timer)
      if(queue.signal.aborted)return 'busy' as const
      return write()
    })
  }catch(e){
    if(queue.signal.aborted&&e instanceof DOMException&&e.name==='AbortError')return 'busy'
    throw e
  }finally{window.clearTimeout(timer)}
}

export const inWriteOrder:Exclusive=async(job,key,source,check)=>{
  const session=page
  if(!session||!navigator.locks)return 'unsafe'
  return waitForWriter(async():Promise<Result>=>{
    const state=check()
    if(state!=='saved')return state
    const write=area(key),prior=session.observed[write]
    const ticket=await transaction(session.db,{
      observed:session.observed,write,read:source?area(source):undefined,token:crypto.randomUUID()
    })
    if(!ticket)return 'conflict'
    session.observed=ticket
    const result=job()
    if(result!=='saved'&&result!=='unverified'){
      // Nothing was written. Release only our own reservation, without
      // invalidating another page when, for example, localStorage is full.
      // A failure here is conservative: a peer may need to reload.
      const restored=await transaction(session.db,{observed:ticket,write,token:prior}).catch(()=>null)
      if(restored)session.observed=restored
    }
    return result
  })
}
