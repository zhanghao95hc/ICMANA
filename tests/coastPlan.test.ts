import assert from 'node:assert/strict'
import test from 'node:test'
import { start, nextWeek, playWeek } from '../src/engine.ts'
import { coast, type Game } from '../src/model.ts'
import { nextStation, stationImpact, scenarios, listeningPlan } from '../src/coastPlan.ts'
import { coastSignal, comparePlan } from '../src/agenda.ts'
import { sail } from '../src/voyage.ts'
import { modes, allClips, settleCoast, targetMet } from '../src/coast.ts'
import { forecastCash } from '../src/rules.ts'
import { propose } from '../src/advisor.ts'
import { read } from './play.ts'

function sea(challenge=false,route:0|1=0):Game{
  let g=read(start(challenge,92),{route})
  for(let i=1;i<23;i++)g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  assert.ok(coast(g))
  return g
}
test('a quote uses actual prices, immediate parts and future charge without spending them',()=>{
  const g=sea()
  const before=structuredClone(g)
  const pier=nextStation(g)!
  assert.equal(pier.id,'pier')
  assert.equal(pier.can,true)
  for(const mode of modes)assert.equal(listeningPlan(g,mode).clips,0)
  assert.equal(stationImpact(g,'tower'),undefined)
  const preview=stationImpact(g,'pier')!
  const built=sail(g,{kind:'erect',id:'pier'})
  assert.equal(preview.cash,forecastCash(built).amount)
  assert.equal(preview.ships,forecastCash(built).ships)
  assert.equal(preview.gain,preview.clips)
  assert.ok(preview.gain>=20)
  assert.equal(nextStation(built)?.id,'reed')
  assert.equal(stationImpact(built,'pier'),undefined)
  assert.deepEqual(g,before)
})

test('weather, interruptions and batteries project exactly through the last Friday in each mode',()=>{
  let g=sea(true,1)
  g=sail(g,{kind:'erect',id:'pier'})
  g=sail(g,{kind:'erect',id:'reed'})
  const first=structuredClone(g)
  const {selected,plans,best}=scenarios(g)
  assert.equal(plans.length,3)
  assert.equal(selected.mode,g.isles!.mode)
  assert.equal(best.clips,Math.max(...plans.map(p=>p.clips)))
  assert.ok(plans.some(p=>p.weeks.some(d=>d.active===1)))
  for(const plan of plans){
    const real=structuredClone(g)
    real.isles!.mode=plan.mode
    for(const row of plan.weeks){
      assert.equal(real.week,row.week)
      const before=allClips(real)
      settleCoast(real)
      assert.equal(allClips(real),row.total)
      assert.equal(row.clips,row.total-before)
      real.week++
    }
    assert.equal(plan.clips,allClips(real))
  }
  assert.deepEqual(first,g)
})

test('keeping the proposed schedule alone does not silently install a station. Following the station hints can pass either contract',()=>{
  for(const challenge of [false,true])for(const route of [0,1] as const){
    let g=sea(challenge,route)
    assert.ok(coastSignal(g,comparePlan(g,propose(g).plan).closing)?.risk)
    for(let w=23;w<=32;w++){
      const next=nextStation(g)
      if(next?.can)g=sail(g,{kind:'erect',id:next.id})
      const upcoming=nextStation(g)
      g=sail(g,{kind:'reserve',value:upcoming?.reserve??0})
      const options=scenarios(g)
      if(options.selected.need&&options.best.clips>options.selected.clips)g=sail(g,{kind:'mode',value:options.best.mode})
      const current=comparePlan(g,propose(g).plan)
      const approved=g.isles!.stations.length
      g=read(playWeek({...g,plan:current.plan}))
      assert.equal(g.isles!.stations.length,approved)
      if(w!==32)g=read(nextWeek(g))
    }
    assert.ok(targetMet(g),g.route+' / '+allClips(g)+' 段 / '+g.shipped+' 批')
  }
})
