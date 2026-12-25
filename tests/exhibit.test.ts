import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {Game} from '../src/model.ts'
import {start} from '../src/engine.ts'
import {propose} from '../src/advisor.ts'
import {projection,expectedIncome} from '../src/enterprise.ts'
import {attraction,exhibitAt,exhibitEffect,hasChip,placedCase,selectExhibit} from '../src/exhibit.ts'
import {fresh,isGame,parseLibrary,serialize,saveTurn} from '../src/storage.ts'
import {currentFloor,nextId,refit,fitOut,shape,obstruction} from '../src/workplace.ts'
import {read,week,post,build,desk} from './play.ts'
import {islandSample} from './checkpoints.ts'

function display(g:Game){
  const f=currentFloor(g.company),size=shape(g.company,g.company.town)
  for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){
    const draft=refit(f,{kind:'showcase',x,y,dir:0,id:nextId(f)})
    if(obstruction(g.company,g.company.town,draft))continue
    const updated=fitOut(g,draft)
    assert.notEqual(updated,g)
    assert.equal(g.cash-updated.cash,16)
    assert.equal(placedCase(updated,g.company.town),true)
    return updated
  }
  throw Error('office has no room for a case')
}
function through(g:Game,n:number){
  while(g.week<n){
    const [a,b]=propose(g).plan
    g=week(g,a,b)
  }
  return g
}

test('only real samples can be exhibited, the empty shell earns no income even with two cases',()=>{
  const b=read(start())
  const g=display(display(b))
  assert.equal(exhibitAt(g,'bay'),'shell')
  assert.deepEqual(projection(b,'fair','shen'),projection(g,'fair','shen'))
  assert.equal(selectExhibit(g,'bay','tide'),g)
  assert.equal(selectExhibit(g,'river','rail'),g)
  const corrupt={...g,company:{...g.company,exhibits:{bay:'rail' as const}}}
  assert.equal(isGame(corrupt),false)
  const sent=through(g,9)
  assert.ok(hasChip(sent,'tide'))
  assert.equal(exhibitEffect(sent,'bay').orders,6)
  const pinned=selectExhibit(sent,'bay','tide')
  const next=through(pinned,13)
  assert.equal(exhibitAt(next,'bay'),'tide')
  assert.equal(exhibitEffect(next,'bay').orders,10)
  const latest=selectExhibit(next,'bay','auto')
  assert.equal(exhibitAt(latest,'bay'),'rail')
  assert.equal(exhibitEffect(latest,'bay').saving,4)
  assert.equal(exhibitEffect(latest,'river').saving,0)
  assert.equal(selectExhibit(latest,'river','tide'),latest)
})

test('promotion bonuses are local, frozen at signing and unaffected by putting the case in storage',()=>{
  let g=through(read(start()),13)
  g=display(g)
  g=selectExhibit(g,'bay','tide')
  g=post(build(g,'branch'),'tao','river')
  assert.equal(g.company.town,'river')
  const original=projection(g,'roadshow','tao')
  g=display(g)
  const after=projection(g,'roadshow','tao')
  assert.equal(after.cost,original.cost-4)
  assert.equal(after.reach,original.reach+2)
  const signed=desk(g,{kind:'media',id:'roadshow',face:'tao'})
  const hq=projection(signed,'release','tao')
  const switched=selectExhibit(signed,'river','tide')
  assert.equal(projection(switched,'roadshow','tao').leads,projection(signed,'roadshow','tao').leads+10)
  assert.equal(projection(switched,'release','tao').leads,hq.leads)
  const room=currentFloor(switched.company)
  const n=fitOut(switched,{...room,items:room.items.filter(p=>p.kind!=='showcase')})
  assert.ok(!placedCase(n,'river'))
  assert.equal(exhibitEffect(n,'river').orders,0)
  assert.equal(exhibitEffect(n,'bay').orders,10)
  assert.deepEqual(n.company.media[0],after)
  const backup=serialize({...fresh(),auto:saveTurn(n)})
  const loaded=parseLibrary(backup)!.auto!.game
  const delivered=week(week(week(loaded)))
  assert.deepEqual(delivered.company.media[0],{...after,...expectedIncome(after)})
  const coast=through(selectExhibit(delivered,'river','auto'),23)
  assert.equal(exhibitAt(coast,'river'),'bird')
  assert.equal(exhibitAt(coast,'bay'),'tide')
  assert.ok(hasChip(coast,'rail'))
  assert.equal(attraction(coast,'bird').orders,3)
})

test('a failed shuttle and a legacy standalone voyage cannot mint earlier models',()=>{
  let g=read(start())
  while(g.week<13)g=week(g,'consult','rest')
  assert.equal(g.tapeWeek,13)
  assert.ok(!hasChip(g,'tide'))
  assert.equal(exhibitAt(g,'bay'),'rail')
  assert.equal(selectExhibit(g,'bay','tide'),g)
  const legacy=read(islandSample())
  assert.ok(!hasChip(legacy,'tide')&&!hasChip(legacy,'rail'))
  assert.equal(exhibitAt(legacy,'bay'),'bird')
})
