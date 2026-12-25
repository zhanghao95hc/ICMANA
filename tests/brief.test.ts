import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {Action, ActionId, Game} from '../src/model.ts'
import {has, campaignWeeks} from '../src/model.ts'
import {bridgeSample,islandSample} from './checkpoints.ts'
import {circuit,nextWeek,projectAccounts,playWeek,schedule,start} from '../src/engine.ts'
import {deadline,deskAdvice,offerPreview,propose} from '../src/advisor.ts'
import {clockOffset} from '../src/enterprise.ts'
import {solveClock,shiftClock} from '../src/management.ts'
import {agreementLock,clientReply,finishedJobs,jobs,requirementsFor,settleJob,signAgreement,signedJob,windowAt} from '../src/commissions.ts'
import {coastForecast,sites,station,tunedCount} from '../src/coast.ts'
import {sail,sailLock} from '../src/voyage.ts'
import {choosePayment,collect,market,payment} from '../src/finance.ts'
import {actionTip,clientDemand,forecastCash,payroll,plannedEffect,reason} from '../src/rules.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {thank,wishes,wishState} from '../src/wishes.ts'
import {condition,currentFloor,fitOut,identities,kinds,layoutProblem,nextId,refit,stateOf,storage} from '../src/workplace.ts'
import type {Kind} from '../src/workplace.ts'
import {build,desk,meet,post,read,survey,week} from './play.ts'

test('local client fees and reputation recover after three idle weeks, independently and across deliveries',()=>{
  for(const hard of [true,false]){
    let g=read(start(hard))
    for(let w=1;w<=32;w++){
      assert.equal(g.week,w)
      assert.equal(clientDemand(g,'consult').rate,[100,64,30,8][Math.min(w-1,3)])
      assert.equal(clientDemand(g,'pitch').rate,[100,64,30,8,8,30,64][(w-1)%7])
      const consult=plannedEffect(g,{id:'consult'})
      const pitch=plannedEffect(g,{id:'pitch'})
      assert.equal(consult.cash,Math.floor((56+Math.floor(g.rep/5))*clientDemand(g,'consult').rate/100))
      assert.equal(pitch.cash,Math.floor((16+Math.floor(g.rep*.5))*clientDemand(g,'pitch').rate/100))
      if(w===4)assert.match(actionTip(g,'consult'),/8%.*第 7 周/)
      const both=schedule(schedule(g,{id:'consult'}),{id:'pitch'})
      const cash=forecastCash(both).amount
      assert.equal(projectAccounts(both).cash,cash)
      assert.deepEqual(g.plan,[])
      g=week(g,'consult',(w-1)%7<4?'pitch':'rest')
    }
    assert.equal(g.phase,'end')
  }
})
const things:[Kind,number,number][]=[['lamp',2,0],['lamp',2,3],['plant',2,5],['bench',5,0],['water',4,2],['shelf',3,3],['drafting',0,4]]
function furnish(g:Game,list=things){
  let f=currentFloor(g.company)
  for(const [kind,x,y] of list)f=refit(f,{kind,x,y,id:nextId(f),dir:0})
  assert.equal(layoutProblem(g.company,'bay',f),'')
  const n=fitOut(g,f)
  assert.notEqual(g,n)
  assert.ok(isGame(n))
  return n
}

test('ten periods cover every week once, with two choices and no automatic subscription',()=>{
  const windows=jobs.flatMap(({start,end})=>Array.from({length:end-start+1},(_,i)=>start+i))
  assert.deepEqual(windows,Array.from({length:32},(_,i)=>i+1))
  assert.equal(new Set(jobs.flatMap(w=>w.choices.map(c=>c.name))).size,20)
  const g=read(start())
  assert.equal(signedJob(week(g)),undefined)
  const a=signAgreement(g,0,0)
  assert.equal(g.cash-a.cash,jobs[0].choices[0].cost)
  assert.equal(a.company.spent,1)
  assert.equal(signAgreement(a,0,1),a)
  assert.equal(signAgreement(g,1,0),g)
  assert.equal(agreementLock({...g,cash:2},0,1),'资金不足')
  assert.equal(agreementLock({...schedule(g,{id:'design'}),cash:11},0,1),'请先调整日程')
  assert.equal(agreementLock({...g,company:{...g.company,spent:2}},0,0),'本周事务已满')
  const b=week(week(a))
  assert.ok(!signedJob(b)?.result)
  const r=read(playWeek(schedule(schedule(b,{id:'rest'}),{id:'rest'})))
  assert.equal(signedJob(r)?.result,'missed')
  assert.ok(r.entries.some(t=>t.includes('委托逾期')&&t.includes('口碑 -4')))
  const once=structuredClone(r)
  settleJob(r)
  assert.deepEqual(r,once)
  const later=week(read(nextWeek(r)),'design','verify')
  const record=later.agreements![0]
  assert.deepEqual(requirementsFor(later,jobs[0].choices[0],record).map(r=>r.value),record.measurements)
  for(const bad of [[record,record],[{...record,result:'paid'}],[{...record,period:1}],[{...record,measurements:[]}],[{week:3,choice:0,period:0}]])
    assert.equal(isGame({...later,agreements:bad}),false)
})

test('furniture placement, two uninterrupted weekends, gift ownership and the one-time conversation agree',()=>{
  const first=read(start())
  const arranged=furnish(first)
  for(const id of ['shen','xia','lin'] as const){
    assert.ok(!wishState(first,id).ready&&wishState(arranged,id).ready)
    assert.ok(condition(arranged.company,id).focus>=78)
  }
  assert.equal(thank(arranged,'shen'),arranged)
  const once=week(arranged,'design','layout')
  assert.equal(once.wishes?.shen,1)
  const cleared=fitOut(once,currentFloor(first.company))
  assert.equal(week(cleared).wishes?.shen,undefined)
  const two=week(once,'verify','review')
  assert.equal(wishState(two,'shen').claimable,true)
  assert.ok(has(two,'collection-greenhouse'))
  for(const town of ['bay','river'] as const)assert.equal(storage(currentFloor(two.company,town),'greenhouse'),1)
  const taken=read(thank(two,'xia'))
  assert.equal(taken.cash-two.cash,16)
  assert.equal(stateOf(taken.company,'xia'),Math.min(100,stateOf(two.company,'xia')+10))
  const bond=read(thank(two,'shen'),{pick:1})
  assert.equal(bond.bond.shen,two.bond.shen+8)
  assert.equal(thank(taken,'xia'),taken)
  const away=fitOut(taken,currentFloor(first.company))
  assert.ok(wishState(away,'lin').claimable)
  const shown=furnish(away,[['greenhouse',2,0]])
  assert.equal(storage(currentFloor(shown.company),'greenhouse'),0)
  assert.equal(storage(currentFloor(week(shown).company),'greenhouse'),0)
  assert.ok(condition(shown.company,'shen').comfort>condition(first.company,'shen').comfort)
  for(const id of identities)assert.ok(wishes[id].things.every(kind=>kinds.includes(kind)))
  for(const wrong of [{shen:3},{shen:0},{none:2}])assert.equal(isGame({...shown,wishes:wrong}),false)
})

test('advice never erases a deliberate first choice, mutates the game or books invalid actions',()=>{
  const reply=schedule(read(start()),meet('lin'))
  const recommendation=propose(reply)
  assert.deepEqual(recommendation.plan[0],meet('lin'))
  assert.equal(recommendation.added.length,1)
  assert.deepEqual(propose({...reply,plan:recommendation.plan}).added,[])
  for(const challenge of [false,true])for(const route of [0,1] as const)for(const initial of [start(challenge),bridgeSample(challenge),islandSample(challenge)]){
    let g=read(initial,{route})
    while(g.phase==='plan'){
      if(g.isles){
        const k=sites.find(site=>!station(g,site))
        if(k)g=sail(g,{kind:'erect',id:k})
      }
      const baseline=structuredClone(g)
      const hints=deskAdvice(g)
      const {plan,balance}=propose(g)
      assert.deepEqual(baseline,g)
      assert.ok(hints.goal&&hints.tips.length)
      assert.equal(plan.length,2)
      for(const a of plan){
        assert.equal(reason(g,a),'')
        g=schedule(g,a)
      }
      assert.equal(balance,forecastCash(g).amount)
      g=read(nextWeek(read(playWeek(g))))
    }
    assert.equal(g.week,campaignWeeks)
    assert.ok(g.cash>=0&&g.tapeWeek)
  }
})

test('installments survive idle weeks, spot discount and final closing without double collection',()=>{
  const g=read(islandSample(true))
  assert.equal(g.cash,150)
  assert.equal(payroll(g),16)
  const bill=payment(g,9)
  assert.deepEqual(bill,{gross:18,net:10,carried:0,closing:false,discount:0,due:6,current:4,cash:4,cost:8})
  assert.equal(forecastCash(g).sales,4)
  const spot=choosePayment(g,'spot')
  assert.equal(forecastCash(spot).sales,8)
  assert.equal(choosePayment(spot,'spot'),spot)
  assert.equal(choosePayment(read(start(true)),'spot').ledger!.mode,'term')
  const next=week(g,'rest','rest',{pick:1})
  assert.equal(next.ledger?.due,6)
  assert.equal(forecastCash(next).sales,6)
  const later=week(next)
  assert.equal(later.ledger?.due,0)
  const final={...next,week:32}
  assert.equal(choosePayment(final,'spot'),final)
  const invoice=payment(final,50,'spot')
  assert.equal(invoice.due,0)
  assert.equal(invoice.discount,0)
  const before=final.cash
  collect(final,50)
  assert.equal(final.cash,before+invoice.net+6)
  collect(final,0)
  assert.equal(final.cash,before+invoice.net+6)
  assert.equal(market(post(g,'du')).margin,market(g).margin+5)
  assert.equal(market({...g,company:{...g.company,brand:40}}).margin,market(g).margin+5)
  assert.equal(payment(read(islandSample()),9).cash,18)
  for(const ledger of [{mode:'cash',due:3},{mode:'term',due:-5},{mode:'term',due:1.2},null])assert.equal(isGame({...g,ledger}),false)
})

test('rewind stays in the same company, week and difficulty, through export and reload',()=>{
  for(const first of [start(),bridgeSample(),islandSample(true)]){
    const p=read(first,{route:1})
    const checkpoint=saveTurn(p,saveTurn(first))
    assert.equal(checkpoint.weekStart,p)
    const q=signAgreement(p,windowAt(p),0)
    const report=read(playWeek({...q,plan:propose(q).plan}))
    const auto=saveTurn(report,saveTurn(q,checkpoint))
    const copy=parseLibrary(serialize({...fresh(),auto,manual:[auto,null,null,null,null,null]}))
    assert.deepEqual(copy?.manual[0]?.weekStart,p)
    assert.deepEqual(copy?.auto?.game,report)
    const n=read(nextWeek(report))
    assert.deepEqual(saveTurn(n,auto).weekStart,n)
    for(const weekStart of [q,n,report,{...p,ledger:p.ledger?undefined:{mode:'term' as const,due:0}}]){
      assert.equal(parseLibrary(serialize({...fresh(),auto:{...auto,weekStart}})),null)
    }
  }
})


function tour(choice:0|1,challenge:boolean){
  let g=read(start(challenge),{route:1})
  if(choice)g=furnish(g)
  for(let n=1;n<=32;n++){
    assert.equal(!!g.ledger,challenge)
    assert.equal(g.week,n)
    const at=windowAt(g)
    if(jobs[at].start===n)g=signAgreement(g,at,choice)
    assert.ok(signedJob(g))
    for(const [day,level] of [[1,0],[4,1],[8,2]])if(n===day)
      for(let i=0;i<30&&!has(g,'board'+level);i++)g=circuit(g,level,'hint')
    if(choice&&n===3)g=build(g,'studio')
    if(choice&&[4,6,14,16,19,24,26].includes(n))
      g=desk(g,{kind:'media',id:[6,14,19,26].includes(n)?'release':'journal',face:'shen'})
    if(!choice&&n===14)g=read(solveClock(shiftClock(g,-clockOffset(g))))
    if(n>=23){
      g=sail(g,{kind:'reserve',value:tunedCount(g)<6?45:0})
      if(n>=24||!choice)for(const [i,id] of sites.entries()){
        if(station(g,id))continue
        if(sailLock(g,{kind:'erect',id}))break
        g=sail(g,{kind:'erect',id})
        g=sail(g,{kind:'tune',id,dial:{center:15-[4,10,7,5,9,8][i],width:[3,3,5,5,7,7][i],gain:[3,4,3,4,4,3][i]}})
      }
      if(n===29)g=read(sail(g,{kind:'mystery'}))
      assert.ok(coastForecast(g).clips>=0)
    }
    let plan:(Action|ActionId)[]=propose(g).plan
    if(choice&&n===2)assert.deepEqual(plan,[{id:'explore',person:'shen'},{id:'explore',person:'xia'}])
    if(!choice&&n===13)assert.deepEqual(plan,[survey('shen'),survey('xia')])
    if(choice&&(n===14||n===15)||n>=18)plan=['produce','order']
    if(n===23)plan=[g.yield>=99?'order':'trim','produce']
    if(n===27||n===28)plan=['rest',n===28&&choice?'rest':'order']
    g=week(g,plan[0],plan[1],{route:1})
    if(jobs[at].end===n)assert.equal(g.agreements?.at(-1)?.result,'paid',JSON.stringify(g.agreements?.at(-1)))
    if(n>=3)assert.ok(has(g,'collection-owl'))
  }
  return g
}
test('the twenty commissions are attainable in two continuous 32-week paths on both difficulties',()=>{
  for(const choice of [0,1] as const){
    const standard=tour(choice,false),hard=tour(choice,true)
    for(const g of [standard,hard]){
      assert.equal(finishedJobs(g),10)
      assert.equal(g.reports.length,32)
      assert.equal(g.ending,'候鸟归航')
      assert.equal(g.ledger?.due??0,0)
      assert.equal(storage(currentFloor(g.company),'lighthouse'),1)
      assert.equal(storage(currentFloor(g.company,'river'),'owl'),1)
      assert.ok(isGame(g))
    }
    assert.ok(hard.cash<standard.cash)
  }
})

test('a client forecast includes ordinary weekly work and staff actions but never grants rewards',()=>{
  const startJob=signAgreement(read(start()),0,0)
  const early=offerPreview(startJob,0)
  assert.equal(early.due,false)
  assert.equal(deadline(startJob),null)
  assert.equal(early.goals[0].value,early.goals[0].now+3)
  const baseline=week(week(startJob))
  const snapshot=structuredClone(baseline)
  const risk=deadline(baseline)!
  assert.ok(!risk.passes&&risk.missing.includes('电路设计')&&risk.missing.includes('验证覆盖'))
  const expired=read(playWeek(schedule(schedule(baseline,{id:'rest'}),{id:'rest'})))
  // The first week-three answer adds five verification points, the second
  // instead adds six design points. Neither may leak into pre-choice forecasts.
  assert.deepEqual(signedJob(expired)?.measurements,[risk.goals[0].value,risk.goals[1].value+5])
  const alt=read(playWeek(schedule(schedule(baseline,{id:'rest'}),{id:'rest'})),{pick:1})
  assert.deepEqual(signedJob(alt)?.measurements,[risk.goals[0].value+6,risk.goals[1].value])
  assert.ok(clientReply(signedJob(expired)!).includes('旧机芯'))
  assert.deepEqual(baseline,snapshot)

  const scheduled=schedule(schedule(week(week(startJob,'design','layout')),{id:'verify'}),{id:'design'})
  const truth=structuredClone(scheduled)
  const receipt=deadline(scheduled)!
  assert.ok(receipt.due&&receipt.passes)
  const paid=read(playWeek(scheduled))
  assert.deepEqual(signedJob(paid)?.measurements,[receipt.goals[0].value,Math.min(100,receipt.goals[1].value+5)])
  assert.ok(clientReply(signedJob(paid)!).includes('小外孙'))
  assert.deepEqual(scheduled,truth)
  assert.equal(clientReply(signedJob(scheduled)!), '')
  assert.equal(new Set(jobs.flatMap(w=>w.choices.flatMap(d=>d.replies))).size,40)
})

test('previewing island commissions cannot consume inventory, payables, battery or the current week',()=>{
  let g=signAgreement(read(islandSample(true)),7,0)
  g=sail(g,{kind:'erect',id:'pier'})
  g=schedule(schedule(g,{id:'order'}),{id:'produce'})
  const before=structuredClone(g)
  const p=projectAccounts(g)
  assert.ok(p.isles!.stations[0].recorded>0&&p.isles!.stations[0].power<6)
  assert.ok(p.ledger!.due>0)
  assert.equal(p.cash,forecastCash(g).amount)
  assert.equal(offerPreview(g,1,p).goals[0].value,p.shipped)
  assert.deepEqual(offerPreview(g,0,p),offerPreview(g,0))
  assert.deepEqual(g,before)
})
