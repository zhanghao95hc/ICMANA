import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,schedule,playWeek,nextWeek,cancel,circuit,remember} from '../src/engine.ts'
import {people,emptyAlbum,has,makeArt} from '../src/model.ts'
import type {Action,ActionId,Game,Person} from '../src/model.ts'
import {trace,levels,createBoard,circuitFor,rotate} from '../src/circuit.ts'
import {reason} from '../src/rules.ts'
import {verdict} from '../src/story.ts'

export function read(g:Game,route=0,yes=true){
  let steps=0
  while(g.phase==='read'){
    assert.ok(steps++<300)
    const top=g.script[0]
    let option:number|undefined
    if(top.options){
      option=top.options.findIndex(o=>o.effect?.flag==='fix')
      if(option===-1)option=top.options.some(o=>o.effect?.route)?route:!yes&&top.options.some(o=>o.effect?.partner)?1:0
    }
    g=advance(g,option)
  }
  return g
}
export function fullRun(p:Person='shen',route=0,yes=true){
  let g=read(start(),route)
  const actions=['design layout','verify design','layout visit','review visit','shen xia','xu lin','outing pitch','consult visit','trim produce','order produce',yes?'visit rest':'rest rest','order produce']
  actions.push(...Array(20).fill('consult rest'))
  for(const [i,pair] of actions.entries()){
    assert.equal(g.week,i+1)
    for(const token of pair.split(' ')){
      const a:Action=people.includes(token as Person)?{id:'explore',person:token as Person}:token==='visit'?{id:'visit',person:p}:{id:token as ActionId}
      assert.equal(reason(g,a),'','week '+g.week+' '+a.id+' '+reason(g,a))
      g=schedule(g,a)
    }
    g=read(playWeek(g),route,yes)
    assert.equal(g.phase,'report')
    assert.equal(g.reports.length,i+1)
    g=read(nextWeek(g),route,yes)
  }
  return g
}
for(const id of people)for(const route of [0,1])test('complete campaign '+id+' '+route,()=>{
  const g=fullRun(id,route)
  assert.equal(g.phase,'end')
  assert.equal(g.partner,id)
  assert.equal(g.tapeWeek,8)
  assert.equal(g.company.initialEnding,'听见潮汐')
  assert.equal(g.ending,'散落的绿灯')
  assert.equal(g.reports.length,32)
  assert.equal(g.history.filter(f=>f.art==='exhibit').length,5)
  assert.equal(g.clues.length,4)
  assert.ok(g.history.length>100)
  assert.deepEqual(g.history.filter(f=>f.art===makeArt(id,'end')).length,6)
  assert.ok(g.products![0].shipped>=100)
  assert.ok(g.cash>0)
  assert.ok(g.yield>=86)
  assert.ok(has(g,'fix'))
  const a=remember(emptyAlbum(),g)
  assert.ok(a.unlocked.includes(makeArt(id,'end')))
  assert.equal(a.outcomes.length,6)
  assert.ok(a.outcomes.includes('听见潮汐')&&a.outcomes.includes('慢车靠站'))
})
test('friendship path does not silently form a relationship',()=>{
  const g=fullRun('lin',0,false)
  assert.equal(g.partner,null)
  assert.ok(!g.history.some(f=>f.art.endsWith('-end')))
})
test('week boundary, dependencies and queue cancellation',()=>{
  let g=read(start())
  assert.equal(g.phase,'plan')
  assert.match(reason(g,{id:'layout'}),/30/)
  assert.equal(schedule(g,{id:'layout'}),g)
  assert.equal(playWeek(g),g)
  g=schedule(schedule(g,{id:'design'}),{id:'layout'})
  assert.equal(g.plan.length,2)
  assert.equal(cancel(g,0).plan.length,0)
  assert.equal(cancel(g,1).plan[0].id,'design')
  assert.equal(g.cash,320)
  assert.equal(g.design,12)
  const r=read(playWeek(g))
  assert.equal(r.week,1)
  assert.equal(r.cash,282)
  assert.equal(r.layout,38)
  assert.equal(r.design,62)
  assert.equal(r.verify,12)
  assert.equal(playWeek(r),r)
})
test('circuits solve by connectivity and pay once',()=>{
  for(const [i,l] of levels.entries()){
    assert.equal(trace(createBoard(i)).on,false)
    assert.equal(trace(circuitFor(i)).on,true)
    let g=read(start());g.week=l.week
    let count=0
    while(!trace(g.turns[i]).on && count++<21)g=circuit(g,i,'hint')
    assert.ok(has(g,'board'+i))
    assert.equal(g.entries.length,1)
    assert.equal(circuit(g,i,0),g)
    assert.equal(circuit(g,i,'reset'),g)
  }
  for(let mask=0;mask<16;mask++)assert.equal(rotate(rotate(rotate(rotate(mask)))),mask)
})
test('late run, assisted credit, bankruptcy and missed window',()=>{
  let g=read(start())
  g.week=9;g.design=100;g.layout=100;g.verify=100
  g=read(playWeek(schedule(schedule(g,{id:'rest'}),{id:'rest'})))
  assert.equal(g.tapeWeek,9)
  assert.equal(g.cash,262)
  g=read(start())
  g.cash=0;g.week=8
  g=read(playWeek(schedule(schedule(g,{id:'rest'}),{id:'rest'})))
  assert.equal(g.tapeWeek,0)
  assert.ok(has(g,'credit'))
  assert.equal(g.cash,78)
  g=nextWeek(g)
  g.cash=0;g.week=12
  g=read(nextWeek(read(playWeek(schedule(schedule(g,{id:'rest'}),{id:'rest'})))))
  assert.equal(g.ending,'散场之后')
  g=read(start())
  while(g.week<12){
    g=read(nextWeek(read(playWeek(schedule(schedule(g,{id:'rest'}),{id:'rest'})))))
  }
  g=read(playWeek(schedule(schedule(g,{id:'rest'}),{id:'rest'})))
  assert.equal(verdict(g),'搁浅的样片')
  const relay=read(nextWeek(g))
  assert.equal(relay.tapeWeek,13)
  assert.equal(relay.company.initialEnding,'搁浅的样片')
  g.design=g.layout=g.verify=70;assert.equal(verdict(g),'另一条航线')
})
test('no choices taken by a skip at a decision',()=>{
  let g=start()
  for(let n=0;n<20&&!g.script[0].options;n++)g=advance(g)
  assert.ok(g.script[0].options)
  assert.equal(advance(g),g)
  assert.equal(advance(g,42),g)
  const other=advance(g,1)
  assert.equal(g.route,'harbor')
  assert.equal(other.route,'ocean')
  assert.notEqual(g.history.length,other.history.length)
})
