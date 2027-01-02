import {test} from 'node:test'
import assert from 'node:assert/strict'
import {soundGate} from '../src/soundGate.ts'

function delayed(initial:AudioContextState){
  const controls:Array<{on:boolean,resolve:()=>void,reject:()=>void}>=[]
  let state=initial
  const schedule=(on:boolean)=>new Promise<void>((resolve,reject)=>{
    controls.push({on,resolve:()=>{state=on?'running':'suspended';resolve()},reject:()=>reject(Error('unavailable'))})
  })
  const enable=soundGate({
    get state(){return state},
    resume:()=>schedule(true),
    suspend:()=>schedule(false)
  })
  const complete=async(fail=false)=>{
    const op=controls.shift()!
    if(fail)op.reject()
    else op.resolve()
    await Promise.resolve()
  }
  return {enable,complete,queued:()=>controls.map(c=>c.on),state:()=>state}
}

test('leaving the page while the audio engine is resuming suspends it once it is ready',async()=>{
  const {enable,queued,complete,state}=delayed('suspended')
  enable(true)
  enable(false)
  enable(false)
  assert.deepEqual(queued(),[true])
  await complete()
  assert.deepEqual(queued(),[false])
  await complete()
  assert.equal(state(),'suspended')
  assert.deepEqual(queued(),[])
})

test('returning during a pending suspension resumes exactly once, using the last setting',async()=>{
  const {enable,queued,complete,state}=delayed('running')
  enable(false)
  for(let i=0;i<25;i++){enable(true);enable(false)}
  enable(true)
  assert.deepEqual(queued(),[false])
  await complete()
  assert.deepEqual(queued(),[true])
  enable(false)
  enable(true)
  await complete()
  assert.equal(state(),'running')
  assert.deepEqual(queued(),[])
})

test('blocked audio does not spin, leak a rejection or prevent a later user action',async()=>{
  const {enable,queued,complete,state}=delayed('suspended')
  enable(true)
  await complete(true)
  assert.deepEqual(queued(),[])
  enable(true)
  await complete()
  assert.equal(state(),'running')
  enable(false)
  enable(true)
  await complete(true)
  assert.deepEqual(queued(),[])
  assert.equal(state(),'running')
  const closed=delayed('closed')
  closed.enable(true)
  closed.enable(false)
  assert.deepEqual(closed.queued(),[])
  let calls=0
  const denied=()=>{calls++;throw Error('device missing')}
  const rejected=soundGate({state:'suspended',resume:denied,suspend:denied})
  rejected(true)
  rejected(false)
  rejected(true)
  assert.equal(calls,2)
})
