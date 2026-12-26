import assert from 'node:assert/strict'
import test from 'node:test'
import {boardQuote,decide,estimatedIndustry,recipeOf} from '../src/board.ts'
import type {Decision} from '../src/board.ts'
import {leftToDo} from '../src/departments.ts'
import {start} from '../src/engine.ts'
import {propose} from '../src/advisor.ts'
import {trialLayout} from '../src/foundry.ts'
import {channelsFor,committed,marketReaction} from '../src/market.ts'
import {continueCompany,runCompanyWeek} from '../src/industry.ts'
import {orderPreview} from '../src/orderPreview.ts'
import {trajectory} from '../src/projection.ts'
import {spotModes,spotOpportunity,spotTerms} from '../src/spot.ts'
import type {Placement} from '../src/spot.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {skus,turn} from '../src/venture.ts'
import type {Game} from '../src/model.ts'
import {read,week} from './play.ts'

const bid=(mode:Placement,w=6)=>({kind:'spot',mode,id:'mint',week:w} as const)
const line=(g:Game)=>estimatedIndustry(g).lines[0].record
const project=(g:Game)=>g.growth!.projects[0]
function safe(g:Game,d:Decision){
  const copy=structuredClone(g)
  const q=boardQuote(g,d)
  assert.equal(q.reason,'')
  assert.deepEqual(g,copy)
  assert.ok(isGame(q.next))
  return q.next
}
function until(g:Game,w:number){
  while(g.week<w)g=week(g,...propose(g).plan)
  return g
}
function setup(w=6){
  return until(safe(read(start(false,2)),{kind:'start',id:'mint',withTeam:true}),w)
}
function adjust(g:Game,price:number,pace:number){
  return safe(g,{kind:'tune',id:'mint',recipe:{...recipeOf(project(g)),price,pace}})
}
test('每四周至多一封现货询单，错开相邻周，四个行业都有不同的收货人',()=>{
  const contacts=new Set<string>()
  for(const id of skus){
    const g=start(false,129)
    let last=-1,visits=0,previous=''
    for(let w=1;w<=404;w++){
      const o=spotTerms(g,id,w)
      if(!o)continue
      assert.ok(w-last>=2&&w-last<=8)
      assert.notEqual(previous,o.buyer.name)
      assert.ok(o.buyer.thanks&&o.buyer.wish&&o.qty>0&&o.rate>0)
      previous=o.buyer.name
      last=w
      visits++
      contacts.add(previous)
    }
    assert.equal(visits,100)
  }
  assert.equal(contacts.size,16)
  const g=setup()
  assert.equal(spotOpportunity(read(start(false,2))),undefined)
  assert.equal(spotOpportunity(g)?.buyer.name,'旧物修理社')
  assert.equal(spotOpportunity(adjust(g,1,0))?.buyer.name,spotOpportunity(g)?.buyer.name)
  assert.equal(spotOpportunity(week(g)),undefined)
})
test('主动让出零售和只清余货的数量、净额、信任均按真实出货计，读档不重领',()=>{
  const g=adjust(setup(),3,1)
  const base=line(g)
  assert.deepEqual([base.sold,base.stock,base.trust],[6,2,42])
  for(const mode of spotModes){
    const next=safe(g,bid(mode))
    const f=line(next),sold=mode==='early'?4:2
    assert.equal(f.spot?.qty,sold)
    assert.equal(f.stock,0)
    assert.equal(f.sold,8)
    assert.equal(f.trust,mode==='early'?39:42)
    assert.equal(f.receipts,sold*7+(f.sold-sold)*3)
    assert.equal(leftToDo(g)-leftToDo(next),1)
    assert.equal(next.cash,g.cash)
    assert.equal(decide(next,bid('early')),next)
    assert.equal(decide(next,{kind:'stop',id:'mint'}),next)
    assert.equal(decide(next,{kind:'retire',id:'mint'}),next)
    const saved=parseLibrary(serialize({...fresh(),auto:saveTurn(next,{game:g,weekStart:g,at:0})}))!.auto!
    assert.deepEqual(saved.game,next)
    assert.deepEqual(saved.weekStart,g)
    const closed=week(saved.game)
    assert.deepEqual(closed.growth!.history.at(-1)!.lines[0],f)
    assert.equal(project(closed).spot,undefined)
    assert.equal(decide(closed,bid(mode)),closed)
    assert.equal(closed.reports.at(-1)!.entries.filter(s=>s.includes('现货单　')).length,1)
  }
})
for(const price of [4,9])test('同周自提、长单、现货与零售独立计价，周结算与推演一致 · 零售价 '+price,()=>{
  const early=adjust(setup(4),price,24)
  let g=week(safe(week(early),{kind:'supply',id:'mint',deal:'local',loads:'front'}))
  const mask=trialLayout('mint',6,'rush',3)!
  g=safe(g,{kind:'book',mask:mask.mask,run:mask.run})
  const old=line(g)
  const next=safe(g,bid('early'))
  const a=line(next),d=committed(a)
  assert.deepEqual(committed(old),d)
  assert.equal(d.trial,6)
  assert.equal(d.direct,4)
  assert.equal(a.spot?.qty,price===4?3:4)
  assert.equal(a.receipts,price===4?57:64)
  const mix=channelsFor(a)
  assert.equal(mix.retailCash+mix.spotCash+d.revenue+d.sample!.total,a.receipts)
  assert.equal(mix.needed,a.demand-d.trial-d.quota-a.spot!.qty)
  assert.equal(mix.retail,a.sold-d.trial-d.direct-a.spot!.qty)
  assert.equal(a.sold+a.stock,project(g).stock+a.made+a.wafer!.received)
  if(price===4)assert.equal(decide(g,bid('spare')),g)
  const offer=orderPreview(next,project(next),project(next).supply!)
  assert.equal(offer.rows[0].spot,a.spot!.qty)
  assert.equal(offer.rows[0].direct,d.direct)
  assert.equal(offer.rows[0].retail,a.sold-a.spot!.qty-d.direct-d.trial)
  assert.deepEqual(trajectory(next).rows[0].r.lines[0],a)
  assert.deepEqual(week(next).growth!.history.at(-1)!.lines[0],a)
  const r={...a,spot:undefined,sold:a.sold-a.spot!.qty,demand:a.demand-a.spot!.qty,cap:a.cap-a.spot!.qty}
  const past=next.growth!.history
  const market=(x:typeof a)=>marketReaction('mint',7,[...past,{week:6,lines:[x]}])
  assert.deepEqual(market(a),market(r))
})
test('拒绝抢跑、伪造报价与假批数，后续改排产仍先交长单',()=>{
  const g=setup()
  assert.equal(decide(g,bid('early',5)),g)
  assert.equal(decide(g,{...bid('early'),mode:'other' as Placement}),g)
  const signed=safe(g,bid('early'))
  const mandatory=safe(signed,{kind:'supply',deal:'local',id:'mint',loads:'front'})
  const first=line(mandatory)
  assert.ok(committed(first).direct>0)
  const copy=structuredClone(signed)
  project(copy).spot!.week=7
  assert.equal(isGame(copy),false)
  delete project(copy).spot
  assert.equal(isGame(copy),false)
  const duplicate=structuredClone(signed)
  duplicate.entries.push(duplicate.entries.find(line=>line.startsWith('现货单 · '))!)
  assert.equal(isGame(duplicate),false)
  const closed=week(mandatory)
  for(const key of ['rate','qty'] as const){
    const fake=structuredClone(closed)
    fake.growth!.history.at(-1)!.lines[0].spot![key]++
    assert.equal(isGame(fake),false)
  }
})
test('第 33 周后的询单跨越滚动历史仍可存取，四周预测不自动接单，旧结局保持原样',()=>{
  const last=until(setup(),32)
  const finale=week(last,...propose(last).plan)
  const record=structuredClone(finale.reports)
  let g=continueCompany(finale),accepted=0
  for(let i=0;i<90;i++){
    const w=turn(g)
    if(spotOpportunity(g)&&!boardQuote(g,bid('early',w)).reason){
      g=safe(g,bid('early',w))
      accepted++
      const future=trajectory(g).rows
      assert.ok(future[0].r.lines[0].spot)
      assert.ok(future.slice(1).every(row=>!row.r.lines[0].spot))
    }
    const before=estimatedIndustry(g).closing
    g=runCompanyWeek(g)
    assert.equal(turn(g),w+1)
    assert.deepEqual(g.growth!.history.at(-1),before)
    assert.ok(isGame(g))
    if(i%11===0)assert.deepEqual(parseLibrary(serialize({...fresh(),auto:saveTurn(g)}))?.auto?.game,g)
  }
  assert.ok(accepted>=20)
  assert.deepEqual(g.reports,record)
})
