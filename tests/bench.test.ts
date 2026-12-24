import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { BenchSetting, Game, Route } from '../src/model.ts'
import { advance, start, schedule, playWeek } from '../src/engine.ts'
import { has } from '../src/model.ts'
import { estimates, applyEffect, preview } from '../src/rules.ts'
import { validSetting, adjust, assess, acceptBench, attenuation, baseSetting, capacitors, measure, recommendation, requirements } from '../src/bench.ts'
import { isGame, fresh, parseLibrary, serialize } from '../src/storage.ts'

function proceed(g:Game,route:Route='harbor'){
  while(g.phase==='read'){
    const line=g.script[0]
    g=advance(g,line.options?Math.max(0,line.options.findIndex(o=>o.effect?.route===route)):undefined)
  }
  return g
}
const solutions:Record<Route,BenchSetting>={
  harbor:{bias:50,cap:2.2,chop:false},ocean:{bias:70,cap:2.2,chop:true}
}
for(const route of ['harbor','ocean'] as const){
  test(route+': sweep all 90 valid points, each hint converges to an attainable spec',()=>{
    let wins=0
    for(let bias=20;bias<=100;bias+=10)for(const cap of capacitors)for(const chop of [false,true]){
      let s={bias,cap,chop}
      const r=measure(s)
      assert.ok(validSetting(s))
      assert.ok(r.band>0&&r.power>0&&r.noise>0)
      assert.ok(Math.abs(attenuation(r.band,r.band)+3.01)<.01)
      if(assess(route,r).pass)wins++
      let steps=0
      while(!assess(route,measure(s)).pass){
        const {change}=recommendation(route,s)
        assert.equal(Object.keys(change).length,1)
        s={...s,...change}
        assert.ok(validSetting(s))
        assert.ok(++steps<=4)
      }
      assert.equal(recommendation(route,s).id,'xu')
    }
    assert.equal(wins,route==='harbor'?4:2)
    assert.equal(assess(route,measure(baseSetting)).pass,false)
    assert.equal(assess(route,measure(solutions[route])).pass,true)
    assert.equal(assess(route,measure(solutions[route==='harbor'?'ocean':'harbor'])).pass,false)
  })
  test(route+': bench bonus is awarded once, reaches the ledger and carries to tapeout',()=>{
    const initial=proceed(start(),route)
    assert.equal(acceptBench(initial),initial)
    const draft=adjust(initial,baseSetting)
    assert.equal(acceptBench(draft),draft)
    const tuned=adjust(draft,solutions[route])
    assert.ok(isGame(tuned))
    const serialized=serialize({...fresh(),auto:{at:Date.now(),game:tuned}})
    const passed=acceptBench(parseLibrary(serialized)!.auto!.game)
    assert.ok(isGame(passed))
    assert.ok(has(passed,'bench'))
    assert.equal(initial.bench,undefined)
    assert.equal(passed.cash-initial.cash,requirements[route].fee)
    assert.equal(passed.rep-initial.rep,4)
    assert.equal(passed.yield,0)
    assert.equal(passed.plan.length,0)
    assert.equal(acceptBench(passed),passed)
    assert.equal(adjust(passed,baseSetting),passed)
    assert.equal(passed.entries.length,1)
    const week=proceed(playWeek(schedule(schedule(passed,{id:'design'}),{id:'layout'})))
    assert.match(week.reports[0].entries[0],/前端调试验收/)
    assert.equal(week.cash,282+requirements[route].fee)
    assert.equal(week.cash,week.reports[0].after.cash)
    const tape={week:8,design:100,layout:100,verify:100}
    const normal=estimates({...initial,...tape})
    Object.assign(passed,tape)
    applyEffect(passed,{tape:'regular'})
    assert.equal(passed.yield,normal.yield+3)
    assert.equal(acceptBench(week),week)
    assert.equal(adjust(week,baseSetting),week)
  })
}
test('acceptance after tapeout caps yield, drops redundant work, recalculates remaining stock',()=>{
  const g=proceed(start())
  Object.assign(g,{week:9,tapeWeek:8,yield:97,rep:99})
  const planned=schedule(schedule(g,{id:'trim'}),{id:'produce'})
  const winner=acceptBench(adjust(planned,solutions.harbor))
  assert.equal(winner.yield,99)
  assert.equal(winner.rep,100)
  assert.deepEqual(winner.plan,[{id:'produce'}])
  assert.match(winner.entries[0],/良率\+2%/)
  assert.equal(preview(winner).stock,59)
  assert.equal(planned.yield,97)
  assert.equal(planned.plan.length,2)
  assert.equal(acceptBench(winner),winner)
})
test('invalid calibration and unrecognized endings cannot replace a good save',()=>{
  const g=proceed(start())
  const valid=solutions.harbor
  for(const v of [null,{},false,[],{...valid,bias:53},{...valid,bias:0},{...valid,cap:7},{...valid,chop:0}]){
    assert.ok(!validSetting(v))
    assert.ok(!isGame({...g,bench:v}))
  }
  assert.equal(isGame({...g,flags:['bench']}),false)
  assert.equal(isGame({...g,bench:baseSetting,flags:['bench']}),false)
  for(const ending of ['','unrecognized','constructor','toString'])assert.equal(isGame({...g,phase:'end',ending}),false)
  const oldSave=fresh()
  assert.ok(parseLibrary(serialize(oldSave)))
  oldSave.album.unlocked.push('shen-cover')
  assert.equal(parseLibrary(serialize(oldSave)),null)
})
