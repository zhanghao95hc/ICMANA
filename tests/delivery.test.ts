import test from 'node:test'
import assert from 'node:assert/strict'
import {datesFor} from '../src/agenda.ts'
import {boardQuote,decide,recipeOf} from '../src/board.ts'
import type {Decision} from '../src/board.ts'
import {dispatchNotice,loadsName,shipmentBook,signature,visitFor} from '../src/delivery.ts'
import {nextWeek,playWeek,start} from '../src/engine.ts'
import {pilotBid,trialLayout} from '../src/foundry.ts'
import {continueCompany,industryForecast,runCompanyWeek} from '../src/industry.ts'
import {committed,termsFor} from '../src/market.ts'
import type {Game} from '../src/model.ts'
import {compareSchedules,orderPreview} from '../src/orderPreview.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {loadPlans,skus,turn} from '../src/venture.ts'
import type {LoadPlan,ReturnPlan} from '../src/venture.ts'
import {read,week} from './play.ts'
import {propose} from '../src/advisor.ts'

function saved(g:Game){
  const snap=serialize({...fresh(),auto:saveTurn(g)})
  assert.deepEqual(parseLibrary(snap)?.auto?.game,g)
  return g
}
function act(g:Game,d:Decision){
  const before=structuredClone(g)
  const q=boardQuote(g,d)
  assert.equal(q.reason,'')
  assert.deepEqual(g,before)
  assert.notEqual(q.next,g)
  return saved(q.next)
}
const bid=(loads:LoadPlan,plan?:ReturnPlan,source=4)=>({kind:'supply',deal:'local',id:'mint',loads,
  ...(plan?{renewal:{source,plan}}:{})} as const)
const project=(g:Game)=>g.growth!.projects[0]
const visit=(g:Game)=>visitFor(g.growth!,project(g),turn(g))
const startMint=()=>act(read(start(false,42)),{kind:'start',id:'mint',withTeam:true})
const first=()=>week(week(week(startMint())))
function stock(g:Game,pace:number){
  return act(g,{kind:'tune',id:'mint',recipe:{...recipeOf(project(g)),pace}})
}

test('all schedules preserve volume and rate, even when the year or a project changes',()=>{
  for(const id of skus)for(const kind of ['local','group'] as const)for(const signed of [4,11,31,32,40,57,108]){
    for(const plan of [undefined,'steady','rush','repair'] as const){
      const renewal=plan?{source:signed-2,plan}:undefined
      const base=termsFor(id,{kind,signed,renewal})
      for(const loads of loadPlans){
        const t=termsFor(id,{kind,signed,renewal,loads})
        assert.equal(t.total,base.total)
        assert.equal(t.rate,base.rate)
        assert.equal(t.loads.reduce((a,v)=>a+v,0),t.total)
        assert.ok(t.loads.every(v=>v>=1))
        assert.equal(Math.sign(t.loads[0]-t.loads.at(-1)!),loads==='front'?1:loads==='back'?-1:0)
      }
    }
  }
})
for(const loads of loadPlans)test('calendar matches the signed schedule and actual weekly delivery · '+loadsName[loads],()=>{
  const g=first(),copy=structuredClone(g),d=bid(loads)
  const options=compareSchedules(g,project(g),d)
  for(const m of loadPlans)assert.deepEqual(options[m],orderPreview(g,project(g),signature(bid(m),4)))
  const draft=orderPreview(g,project(g),signature(d,4))
  assert.deepEqual(g,copy)
  let next=act(g,d)
  assert.deepEqual(project(next).supply,signature(d,4))
  assert.equal(next.company.spent,g.company.spent+1)
  assert.equal(next.cash,g.cash)
  assert.equal(decide(next,d),next)
  assert.equal(draft.remaining,2)
  assert.equal(draft.rows.length,2)
  const dates=datesFor(next).filter(e=>e.summary.includes('长单'))
  for(let i=0;i<2;i++){
    const part=draft.rows[i]
    assert.ok(dates[i].detail.includes(part.quota+' 批'))
    const f=industryForecast(next).lines[0]
    assert.equal(f.deal.quota,part.quota)
    assert.equal(f.deal.fine,part.fine)
    assert.equal(f.deal.direct,part.direct)
    next=saved(week(next))
    const r=next.growth!.history.at(-1)!.lines[0]
    assert.deepEqual(committed(r),{...f.deal,trial:0,sample:undefined})
  }
  const v=visit(next)!
  assert.equal(v.expires,7)
  assert.equal(v.revenue,draft.paid)
  assert.equal(v.fine,draft.fines)
  assert.equal(dispatchNotice(next)!.visits.length,1)
  assert.ok(visit(week(next)))
  assert.equal(visit(week(week(next))),undefined)
})
test('renewal requires the most recent customer, one choice, real fulfilment and a live offer',()=>{
  const g=week(week(act(first(),bid('even'))))
  assert.deepEqual(visit(g)!.plans,['steady','rush'])
  for(const d of [bid('back','repair'),bid('back','rush',5),bid('back','rush',3),
    {...bid('front'),loads:'bad' as LoadPlan},{...bid('front'),renewal:null as never}]){
    assert.equal(decide(g,d),g)
  }
  for(const plan of visit(g)!.plans){
    const d=bid('back',plan)
    const t=termsFor('mint',signature(d,6))
    assert.equal(t.span,plan==='rush'?2:3)
    let next=act(g,d)
    assert.equal(visit(next),undefined)
    assert.equal(decide(next,{...bid('even'),deal:'group'}),next)
    for(const batches of t.loads){
      assert.equal(industryForecast(next).lines[0].deal.quota,batches)
      next=saved(week(next))
    }
    assert.equal(visit(next)!.deal.signed,6)
    assert.equal(decide(next,d),next)
  }
  const late=week(week(g))
  assert.equal(decide(late,bid('front','steady')),late)
  const retired=act(g,{kind:'retire',id:'mint'})
  const again=act(retired,{kind:'start',id:'mint'})
  assert.equal(visit(week(week(again))),undefined)
})
test('late supplies lead to a smaller repair order with a service bonus, never a free payout',()=>{
  const g=week(week(act(stock(first(),0),bid('even'))))
  const v=visit(g)!
  assert.ok(v.fine>0)
  assert.ok(v.sent<v.owed)
  assert.deepEqual(v.plans,['repair'])
  assert.equal(decide(g,bid('even','steady')),g)
  const rescue=act(g,bid('back','repair'))
  const f=industryForecast(rescue).lines[0]
  assert.equal(f.deal.direct,0)
  assert.equal(f.deal.fine,f.deal.quota)
  assert.equal(f.deal.revenue,0)
  const ready=stock(rescue,12)
  const fixed=industryForecast(ready).lines[0]
  assert.equal(fixed.deal.fine,0)
  assert.ok(fixed.record.trust>f.record.trust)
  assert.equal(visit(week(week(ready)))!.fine,0)
})
test('pilot pickups never count as direct long-order deliveries or ordinary retail',()=>{
  const offer=pilotBid(3,'mint')!
  const draft=trialLayout('mint',3,'shared',3)!
  let g=week(week(startMint()))
  g=stock(g,0)
  g=act(g,{kind:'book',run:draft.run,mask:draft.mask})
  g=act(week(g),bid('front'))
  const real=industryForecast(g).lines[0]
  const preview=orderPreview(g,project(g),project(g).supply!)
  assert.equal(real.sample?.qty,offer.qty)
  assert.equal(real.record.sold,offer.qty)
  assert.equal(preview.rows[0].trial,offer.qty)
  assert.equal(preview.rows[0].retail,0)
  const after=saved(week(g))
  const book=shipmentBook(after.growth!,'mint',project(g).supply!)
  assert.equal(book.sent,0)
  assert.equal(book.revenue,0)
  assert.equal(book.fine,book.owed*book.terms.penalty)
  assert.equal(book.rows[0].trial,offer.qty)
})
test('a stale or forged schedule cannot amend a company or silently grant premium rates',()=>{
  const g=week(week(act(first(),bid('even'))))
  const next=week(act(g,bid('front','rush')))
  const bad=(mutate:(game:Game)=>void)=>{
    const copy=structuredClone(next)
    mutate(copy)
    assert.equal(isGame(copy),false)
  }
  bad(g=>{project(g).supply!.renewal!.source=3})
  bad(g=>{project(g).supply!.renewal!.plan='repair'})
  bad(g=>{project(g).supply!.loads='back'})
  bad(g=>{delete project(g).supply})
  bad(g=>{g.growth!.history.at(-1)!.lines[0].leg=1})
  bad(g=>{delete g.growth!.history.at(-1)!.lines[0].leg})
})
test('the last story delivery can carry over into ongoing operations, with an exact four-week forecast',()=>{
  let g=startMint()
  while(g.week<32)g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  g=act(g,bid('back'))
  g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  assert.equal(g.phase,'end')
  g=saved(continueCompany(g))
  assert.equal(turn(g),33)
  const frozen=g.reports
  g=saved(runCompanyWeek(g))
  assert.ok(visit(g))
  for(let i=0;i<10;i++){
    const v=visit(g)!
    const d=bid(loadPlans[i%3],v.plans.at(-1),v.deal.signed)
    const forecast=orderPreview(g,project(g),signature(d,turn(g)))
    const without=g
    g=act(g,d)
    let other=without,delta=0
    for(const part of forecast.rows){
      other=runCompanyWeek(other)
      g=saved(runCompanyWeek(g))
      const close=g.growth!.history.at(-1)!
      assert.equal(part.net,close.net)
      const x=committed(close.lines[0])
      assert.equal(part.direct,x.direct)
      assert.equal(part.fine,x.fine)
      delta+=close.net-other.growth!.history.at(-1)!.net
      assert.deepEqual(g.reports,frozen)
    }
    assert.equal(forecast.change,delta)
  }
  assert.equal(g.growth!.history.length,12)
})
