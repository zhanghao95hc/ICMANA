import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,nextWeek,playWeek,projectAccounts,start} from '../src/engine.ts'
import {comparePlan,suggest} from '../src/agenda.ts'
import {budgetValid,mainChange,scheduledLots} from '../src/settlement.ts'
import {tapeQuote} from '../src/rules.ts'
import {isGame} from '../src/storage.ts'
import {sail} from '../src/voyage.ts'
import {allClips,settleCoast,station} from '../src/coast.ts'
import {buildingWindow,recoveryOptions} from '../src/coastWindow.ts'
import {tasks} from '../src/enterprise.ts'
import type {Action,Game} from '../src/model.ts'

function first(g:Game,upgrade=false){
  while(g.phase==='read'){
    const choices=g.script[0].options
    g=advance(g,choices?upgrade&&choices.some(o=>o.effect?.tape)?1:0:undefined)
  }
  return g
}
function at(week:number){
  let g=first(start(false,61784355))
  while(g.week<week){
    assert.equal(g.phase,'plan')
    g=first(nextWeek(first(playWeek({...g,plan:suggest(g,'goal')}))))
  }
  return g
}

test('tape quote, real opening cash and yield at the production slot reconcile in four W8–9 paths',()=>{
  const g=at(8)
  const p={...g,plan:suggest(g,'goal')}
  const quote=comparePlan(p,p.plan)
  assert.equal(quote.closing.cash,311)
  assert.equal(quote.tape?.cost,68)
  const results=[]
  for(const premium of [false,true]){
    const q=tapeQuote(quote.closing,premium)
    const r=first(playWeek(p),premium)
    assert.equal(r.cash,q.balance)
    assert.equal(r.yield,q.yield)
    assert.equal(mainChange(r.reports.at(-1)!)?.amount,-q.cost)
    const w=first(nextWeek(r))
    for(const reverse of [false,true]){
      const plan:Action[]=[{id:'produce'},{id:'trim'}]
      if(reverse)plan.reverse()
      const lots=scheduledLots(w,plan)
      const sample=comparePlan(w,plan)
      const end=first(playWeek({...w,plan}))
      const b=end.reports.at(-1)!.budget!
      assert.deepEqual(b.lots,lots)
      assert.equal(b.shipped,lots[0].good)
      assert.equal(b.shipped,sample.ships)
      assert.ok(isGame(end))
      assert.ok(budgetValid({...b,lots:undefined},true))
      assert.ok(!budgetValid({...b,lots:[{...lots[0],good:80}]}))
      assert.ok(!budgetValid({...b,lots:[{...lots[0],rate:-1}]}))
      results.push([r.cash,r.yield,lots[0].input,b.shipped,end.yield,end.cash])
    }
  }
  assert.deepEqual(results,[[243,80,60,48,99,284],[243,80,60,57,99,302],[211,89,60,53,99,262],[211,89,60,59,99,274]])
  assert.equal(g.plan.length,0)
})

function realClips(g:Game){
  const n=structuredClone(g)
  for(;n.week<=32;n.week++)settleCoast(n)
  return allClips(n)
}
test('comparing now and next Monday uses remaining battery, actual stock and the same weather with no mutations',()=>{
  const g=at(23)
  const copy=structuredClone(g)
  for(const route of ['harbor','ocean'] as const){
    const n={...g,route}
    const w=buildingWindow(n)!
    const order={kind:'erect',id:'pier'} as const
    const now=sail(n,order)
    const next=projectAccounts(n)
    next.week++
    next.company.spent=0
    const delay=sail(next,order)
    assert.equal(w.now.clips,realClips(now))
    assert.equal(w.later.clips,realClips(delay))
    assert.equal(w.lost,2)
    assert.equal(w.now.close?.cash,projectAccounts(now).cash)
    assert.equal(w.ships-w.foregone!,projectAccounts(now).shipped-g.shipped)
    station(now,'pier')!.tuned=true
    assert.equal(w.now.tuned,realClips(now))
    assert.ok(!recoveryOptions(now)?.options.some(o=>o.site==='pier'))
    assert.equal(buildingWindow(now,'pier'),undefined)
    const rain={...now,week:27}
    station(rain,'pier')!.power=1
    const other=sail(rain,{kind:'erect',id:'reed'})
    const current=buildingWindow(other,'pan')!
    if(current.later.clips!==undefined){
      const last=projectAccounts(other)
      last.week++
      last.company.spent=0
      assert.equal(current.later.clips,realClips(sail(last,{kind:'erect',id:'pan'})))
    }
  }
  assert.deepEqual(g,copy)
})
test('no free station, fictitious power, delayed construction past the deadline or combined rescue promise',()=>{
  const g=at(23)
  assert.match(buildingWindow({...g,cash:0})!.now.lock,/资金/)
  assert.match(buildingWindow({...g,stock:0})!.now.lock,/库存/)
  assert.match(buildingWindow({...g,company:{...g.company,spent:tasks(g)}})!.now.lock,/事务/)
  assert.match(buildingWindow(g,'tower')!.now.lock,/先建/)
  assert.match(buildingWindow({...g,week:32})!.later.lock,/验收周/)
  assert.equal(buildingWindow({...g,stock:0})!.later.clips,undefined)
  const n=sail({...g,week:32},{kind:'erect',id:'pier'})
  const options=recoveryOptions(n)!
  assert.ok(options.options.every(o=>o.total<options.minimum))
  assert.equal(options.options.some(o=>o.name==='现在补能'),false)
  assert.equal(buildingWindow({...g,phase:'report'}),undefined)
  assert.equal(buildingWindow(at(1)),undefined)
})
