import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build, post, read, week } from './play.ts'
import {islandSample} from './checkpoints.ts'
import { start } from '../src/engine.ts'
import { isFounder, staffIds } from '../src/model.ts'
import { draftSketch, fromSketch, saveSketch, tryWish } from '../src/interiorPlans.ts'
import { currentFloor, cost, deskFor, fitOut, identities, layoutProblem, shape, teamAt } from '../src/workplace.ts'
import { thank, wishState } from '../src/wishes.ts'
import { fresh, isGame, parseLibrary, serialize } from '../src/storage.ts'

test('all ten wish previews use real, connected floor space and never charge before purchase',()=>{
  for(const id of identities){
    let g=read(islandSample())
    if(!isFounder(id)){
      const hire=staffIds.find(i=>i===id)!
      g=post(g,hire)
    }
    const before=structuredClone(g)
    const f=currentFloor(g.company),a=tryWish(g,f,id)
    assert.ok(a,id)
    assert.equal(layoutProblem(g.company,'bay',a),'')
    assert.equal(wishState(g,id,a).ready,true)
    assert.deepEqual(g,before)
    assert.deepEqual(a.items.slice(0,f.items.length),f.items)
    assert.equal(tryWish(g,a,id),a)
    const changed=fitOut(g,a)
    assert.equal(g.cash-changed.cash,cost(a))
    assert.equal(fitOut(changed,a).cash,changed.cash)
    const ready=week(week(changed))
    assert.ok(wishState(ready,id).claimable)
    for(const pick of [0,1]){
      const reward=read(thank(ready,id),{pick})
      assert.equal(wishState(reward,id).claimed,true)
      assert.equal(thank(reward,id),reward)
      assert.ok(isGame(reward))
    }
  }
})
test('a shared sketch carries color, position and seats but never free purchases, locked rewards or new staff',()=>{
  const standard=read(start())
  const initial=currentFloor(standard.company)
  let day=post(build(standard,'garden'),'du')
  let f=currentFloor(day.company)
  for(const p of ['shen','xia','lin','xu'] as const)f=tryWish(day,f,p)!
  assert.ok(f)
  const layouts=saveSketch(undefined,day.company,f,2)
  const lib=parseLibrary(serialize({...fresh(),layouts}))
  assert.deepEqual(lib?.layouts,layouts)
  const sketch=lib!.layouts!.bay![2]!
  assert.equal('owned' in sketch,false)
  assert.ok(sketch.items.some(p=>p.owner==='du'))
  const trial=fromSketch(standard.company,initial,sketch)
  assert.equal(trial.reason,'')
  assert.equal(trial.omitted,1)
  assert.equal(trial.cost,32)
  assert.deepEqual(initial.owned,trial.proposed.owned)
  assert.ok(!trial.proposed.items.some(p=>p.owner==='du'||p.kind==='herbs'))
  const paid=fitOut(standard,trial.proposed)
  assert.equal(paid.cash,288)
  assert.equal(fromSketch(paid.company,currentFloor(paid.company),sketch).cost,0)
  const newTeam=post(standard,'tao')
  const refit=fromSketch(newTeam.company,currentFloor(newTeam.company),sketch)
  assert.ok(deskFor(refit.proposed,'tao'))
  assert.equal(refit.reason,'')
  day=post(build(week(day),'annex'),'gao')
  assert.ok(fromSketch(day.company,currentFloor(day.company),sketch).reason)
  const expanded=draftSketch(day.company,currentFloor(day.company))
  assert.ok(fromSketch(standard.company,initial,expanded).reason)
  assert.equal(tryWish(standard,initial,'chi'),undefined)
})
test('two sets of three plans survive backup, invalid furniture and forged inventory are rejected',()=>{
  const g=post(build(read(islandSample()),'branch'),'tao','river')
  const c=g.company
  assert.equal(c.town,'river')
  const f=currentFloor(c)
  const s=draftSketch(c,f)
  assert.deepEqual(teamAt(c,'river'),['tao'])
  assert.deepEqual([s.w,s.h],[shape(c,'river').w,shape(c,'river').h])
  const bay={...c,town:'bay' as const}
  const layouts=saveSketch(saveSketch(undefined,c,f,1),bay,currentFloor(bay),0)
  assert.deepEqual(parseLibrary(serialize({...fresh(),layouts}))?.layouts,layouts)
  for(const bad of [{...s,w:13},{...s,items:[...s.items,s.items[0]]},{...s,items:[{...s.items[1],kind:'fiddle'}]},{...s,owned:{lighthouse:1}}]){
    assert.equal(parseLibrary(JSON.stringify({v:1,...fresh(),layouts:{river:[bad,null,null]}})),null)
  }
})
