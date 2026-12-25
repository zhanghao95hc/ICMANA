import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,schedule,projectAccounts} from '../src/engine.ts'
import {read,week,build} from './play.ts'
import {islandSample,bridgeSample} from './checkpoints.ts'
import {currentLines,designs,fixCount,managed,pending,projects,sampleHint,samples} from '../src/arrayLab.ts'
import type {Lines,Design} from '../src/arrayLab.ts'
import {repair,releaseDesign,projectQuote} from '../src/repair.ts'
import {isGame,parseLibrary,fresh,serialize} from '../src/storage.ts'
import type {Game} from '../src/model.ts'
import {plannedEffect,forecastCash} from '../src/rules.ts'
import {coastForecast} from '../src/coast.ts'
import {sail} from '../src/voyage.ts'
import {remaining,tasks} from '../src/enterprise.ts'

function combinations(max:number){
  const sets:number[][]=[]
  for(let mask=0;mask<256;mask++){
    const used=Array.from({length:8},(_,i)=>i).filter(i=>mask&(1<<i))
    if(used.length<=max)sets.push(used)
  }
  return sets
}
const unique=samples.map((v,i)=>{
  const results:Lines[]=[]
  for(const rows of combinations(v.rows))for(const cols of combinations(v.cols)){
    if(!pending({rows,cols},i).length)results.push({rows,cols})
  }
  return results
})
function fixed(g:Game,p:Design){
  for(const i of [0,1,2]){
    const at=p*3+i
    const v=unique[at][0]
    assert.equal(repair(g,at,'submit'),g)
    for(const axis of ['cols','rows'] as const)for(const index of v[axis]){
      const before=structuredClone(g)
      g=repair(g,at,{axis,index})
      assert.ok(isGame(g))
      assert.equal(currentLines(g,at)[axis].length,currentLines(before,at)[axis].length+1)
    }
    g=repair(g,at,'submit')
    assert.ok(currentLines(g,at).sealed)
    assert.equal(repair(g,at,'reset'),g)
    assert.equal(fixCount(g,p),i+1)
  }
  return g
}

test('the nine SRAM arrays have one full repair each, hints do not spend or mutate anything',()=>{
  assert.equal(unique.length,9)
  const model=read(islandSample())
  for(const [i,solutions] of unique.entries()){
    assert.equal(solutions.length,1,'sample '+i)
    const v=solutions[0],d=samples[i]
    assert.ok(d.faults.every(f=>Number.isInteger(f)&&f>=0&&f<64))
    assert.equal(new Set(d.faults).size,d.faults.length)
    assert.equal(v.rows.length,d.rows)
    assert.equal(v.cols.length,d.cols)
    assert.match(sampleHint(v,i),/已覆盖/)
    const g=repair(model,i,{axis:'cols',index:v.cols[0]})
    const partial=currentLines(g,i)
    assert.match(sampleHint(partial,i),/可以换掉/)
    const wrong=Array.from({length:8},(_,i)=>i).find(n=>!v.rows.includes(n))!
    assert.match(sampleHint({...partial,rows:[wrong]},i),/不够/)
    assert.deepEqual(currentLines(repair(g,i,{axis:'cols',index:v.cols[0]}),i),{rows:[],cols:[]})
    assert.equal(model.repairs,undefined)
    assert.equal(g.cash,model.cash)
    assert.equal(g.company.spent,0)
    assert.equal(repair(model,i,{axis:'rows',index:9}),model)
    assert.equal(repair(model,i,{axis:'rows',index:-1}),model)
    assert.deepEqual(currentLines(repair(g,i,'reset'),i),currentLines(model,i))
  }
})
test('a project has one commercial choice, compatible with saving, payroll and reserved actions',()=>{
  const startDay=read(start())
  assert.equal(repair(startDay,0,{axis:'cols',index:0}),startDay)
  const opens=[week(week(startDay)),read(bridgeSample()),read(islandSample())]
  for(const p of projects){
    const source=opens[p]
    assert.equal(repair(source,(p+1)*3,{axis:'cols',index:0}),source)
    assert.equal(releaseDesign(source,p,'retain'),source)
    const g=fixed(source,p)
    assert.equal(managed(g,p),undefined)
    const file=serialize({...fresh(),auto:{at:1,game:g}})
    assert.equal(serialize(parseLibrary(file)!),file)
    const poor={...g,cash:designs[p].cost-1}
    assert.equal(releaseDesign(poor,p,'retain'),poor)
    const full={...g,company:{...g.company,spent:tasks(g)}}
    assert.equal(releaseDesign(full,p,'license'),full)
    const staged=schedule({...g,cash:designs[p].cost+1},{id:p===0?'design':'produce'})
    assert.ok(staged.plan.length)
    assert.equal(projectQuote(staged,p,'retain').reason,'为已排日程预留资金')
    const sell=read(releaseDesign(g,p,'license'))
    const live=read(releaseDesign(g,p,'retain'))
    assert.equal(managed(live,p),'retain')
    assert.equal(sell.cash,g.cash+designs[p].fee)
    assert.equal(live.cash,g.cash-designs[p].cost)
    for(const n of [sell,live]){
      assert.ok(isGame(n))
      assert.equal(releaseDesign(n,p,'retain'),n)
      assert.equal(releaseDesign(n,p,'license'),n)
      assert.equal(n.company.spent,g.company.spent+1)
      assert.equal(remaining(n),remaining(g)-1+Number(n===live&&p===1))
      assert.equal(projectAccounts(n).cash,forecastCash(n).amount)
      assert.equal(isGame({...n,repairs:undefined}),false)
      assert.equal(isGame({...n,flags:[...n.flags,'retain-'+p,'license-'+p]}),false)
    }
    if(p===0)assert.equal(plannedEffect(live,{id:'produce'}).cash!,plannedEffect(sell,{id:'produce'}).cash!+6)
    if(p===1){
      assert.equal(tasks(live),3)
      const branch=build(live,'branch')
      assert.equal(tasks(branch),4)
      assert.ok(isGame(build(build(branch,'garden'),'studio')))
    }
    if(p===2){
      const launch=sail(live,{kind:'erect',id:'pier'})
      assert.equal(coastForecast(launch).indexing,4)
      assert.equal(coastForecast(sail(sell,{kind:'erect',id:'pier'})).indexing,0)
      assert.equal(projectAccounts(launch).cash,forecastCash(launch).amount)
    }
  }
})
test('malformed repair snapshots do not get past the backup validator',()=>{
  const g=read(bridgeSample())
  for(const v of [null,[],{0:{}},{0:{rows:[2],cols:[],sealed:true}},{1:{rows:[1,1],cols:[]}},{6:{rows:[0],cols:[]}},{'00':{rows:[],cols:[]}},{1:{rows:[0],cols:[-1]}}]){
    assert.equal(isGame({...g,repairs:v}),false)
  }
})
