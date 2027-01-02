import test from 'node:test'
import assert from 'node:assert/strict'
import {companyCase} from './companyCase.ts'
import {reportWeek} from './play.ts'
import {weeklyStory} from '../src/story.ts'
import {bridgeStory} from '../src/sequel.ts'
import {shoreWeek} from '../src/shoreStory.ts'
import {schedule} from '../src/engine.ts'
import {defaults} from '../src/model.ts'
import {officeSignals} from '../src/officeSignals.ts'
import {changeCue,levels,renderSound,soundIds} from '../src/foley.ts'
import {footprint,validPortrait} from '../src/companyPortrait.ts'
import {snapshot} from '../src/highlights.ts'

test('the desk and its sound distinguish a real run from a licence picked up in week 13',()=>{
  const before=companyCase('mint',7),after=companyCase('mint',9)
  assert.equal(changeCue(before,after),'tape')
  assert.ok(officeSignals(after,1).prototype)
  const idle=companyCase('idle',13)
  assert.equal(idle.tapeWeek,13)
  assert.equal(officeSignals(idle,1).prototype,false)
  assert.notEqual(changeCue(before,idle),'tape')
  assert.deepEqual(officeSignals(companyCase('idle',23),3).accepted,[false,false])
  assert.deepEqual(officeSignals(companyCase('mint',23),3).accepted,[true,true])
  assert.equal(changeCue(after,before),undefined)
  assert.equal(changeCue(null,after),undefined)
  const plan=schedule(before,{id:'rest'})
  assert.equal(changeCue(before,plan),'plan')
  assert.equal(changeCue(plan,before),'undo')
  assert.equal(changeCue(before,reportWeek(before)),'paid')
  assert.equal(changeCue(before,{...before,company:{...before.company,mail:['test']}}),'post')
  assert.equal(changeCue(after,companyCase('plain')),'bye')
})
test('each local sound envelope is finite and audible, leaves headroom and starts and ends cleanly',()=>{
  assert.deepEqual(levels({...defaults,music:0,effects:undefined,room:undefined}),{effects:0,room:0})
  assert.deepEqual(levels({...defaults,music:0,effects:52,room:20}),{effects:52,room:20})
  for(const rate of [44100,48000])for(const id of [...soundIds,'room'] as const){
    const data=renderSound(id,rate)
    let peak=0,sum=0
    for(const n of data){peak=Math.max(peak,Math.abs(n));sum+=n*n}
    assert.ok(peak<=.25&&Math.sqrt(sum/data.length)>.001,id+' peak '+peak)
    if(id==='room'){
      assert.equal(data.length,Math.round(rate*9.62))
      assert.ok(Math.abs(data[0]-data.at(-1)!)<.02)
    }else{
      assert.equal(data[0],0)
      assert.ok(data.length/rate<1.2&&Math.abs(data.at(-1)!)<.001)
    }
  }
})
test('company-side narrative compares only ledger-backed direct costs and weekly one-time investments',()=>{
  for(const path of ['mint','expanded','public'] as const){
    const b=companyCase(path).growth!,p=footprint(b),s=snapshot(b)
    const peak=Math.max(...b.history.flatMap(r=>[r.investment,...r.lines.map(l=>l.cost)]))
    assert.equal(p.largest!.cost,peak)
    const row=b.history.find(r=>r.week===p.largest!.week)!
    assert.equal(p.largest!.id?row.lines.find(l=>l.id===p.largest!.id)?.cost:row.investment,peak)
    assert.ok(validPortrait(p,s))
    p.largest!.week=33
    assert.equal(validPortrait(p,s),false)
  }
})

test('the final Friday in the lab, on the bridge and on the island reflects the decisions that actually happened',()=>{
  const w=companyCase('plain',8)
  const lines=(frames:{text:string}[])=>frames.map(f=>f.text).join('')
  assert.match(lines(weeklyStory(w)),/码头那只狗/)
  assert.match(lines(weeklyStory({...w,flags:w.flags.map(f=>f==='wake'?'probe':f)})),/测试点/)
  assert.match(lines(bridgeStory(companyCase('idle',13))),/借来的底版/)
  assert.doesNotMatch(lines(bridgeStory(companyCase('mint',13))),/借来的底版/)
  assert.match(lines(shoreWeek(companyCase('idle',32))),/没架成站/)
  assert.doesNotMatch(lines(shoreWeek(companyCase('mint',32))),/没架成站/)
})
