import test from 'node:test'
import assert from 'node:assert/strict'
import type { Game } from '../src/model.ts'
import { projectAccounts, nextWeek, schedule, start } from '../src/engine.ts'
import { plannedEffect, payroll, forecastCash } from '../src/rules.ts'
import { fresh, isGame, parseLibrary, saveTurn, serialize } from '../src/storage.ts'
import { officeQuote, manage } from '../src/management.ts'
import { remaining } from '../src/enterprise.ts'
import { propose } from '../src/advisor.ts'
import { boardQuote, bankAtClose, decide, recipeOf, teams } from '../src/board.ts'
import type { Decision } from '../src/board.ts'
import { continueCompany, creditBlocked, industryForecast, runCompanyWeek, settleIndustry } from '../src/industry.ts'
import { efficiencyOf, goals, headcount, mainSupport, seatsIn, seatsTaken, staffing, wageBill } from '../src/departments.ts'
import { adjustment, capitalStatus, ipoLock, offer, ownership } from '../src/capital.ts'
import { demandFor, erosion, forecastLine, marketNote, marketReaction, priceSheet, reactionText, rivalPrice, unitCost } from '../src/market.ts'
import { weeksToLaunch } from '../src/projection.ts'
import { business, byDept, catalogue, count, deptIds, emptyCrew, funds, turn, variantIds } from '../src/venture.ts'
import type { Growth, Recipe } from '../src/venture.ts'
import { build, post, read, reportWeek, week } from './play.ts'

const normal=()=>read(start())
function load(g:Game){
  const saved=serialize({...fresh(),auto:saveTurn(g)})
  const again=parseLibrary(saved)?.auto?.game
  assert.ok(again,'restore W'+turn(g)+' '+g.phase)
  assert.deepEqual(again,g)
  return again
}
function act(g:Game,d:Decision){
  const orig=JSON.stringify(g)
  const q=boardQuote(g,d)
  assert.equal(q.reason,'','W'+turn(g)+' '+d.kind+' '+q.reason)
  assert.equal(JSON.stringify(g),orig)
  assert.notEqual(q.next,g)
  assert.ok(isGame(q.next),'save after '+d.kind+' W'+turn(g))
  return q.next
}
const startup=()=>act(normal(),{kind:'start',id:'mint',withTeam:true})
const active=()=>week(week(startup()))
function tune(g:Game,recipe:Partial<Recipe>){
  const p=g.growth!.projects[0]
  return act(g,{kind:'tune',id:p.id,recipe:{...recipeOf(p),...recipe}})
}

test('old companies incur nothing until they opt in, and the Monday checkpoint does not acquire hires',()=>{
  const g=normal(),old=load(g)
  assert.equal(old.growth,undefined)
  assert.equal(payroll(old),12)
  assert.equal(continueCompany(old),old)
  const n=act(g,{kind:'start',id:'mint',withTeam:true})
  assert.deepEqual(headcount(n.growth!),teams.small.crew)
  assert.equal(payroll(n),21)
  assert.equal(g.cash-n.cash,14+8+3+4+2)
  assert.equal(n.company.spent,2)
  assert.equal(remaining(n),0)
  const first=saveTurn(g),saved=saveTurn(n,first)
  assert.equal(saved.weekStart,g)
  assert.equal(load(saved.weekStart!).growth,undefined)
  assert.equal(weeksToLaunch(n).mint,2)
  assert.match(boardQuote(n,{kind:'space',site:'bay',change:1}).reason,/事务/)
  assert.equal(decide(n,{kind:'start',id:'mint'}),n)
  assert.equal(reportWeek(n).growth!.history[0].investment,31)
  assert.equal(bankAtClose(n),projectAccounts(n).cash)
  assert.equal(n.growth!.history.length,0)
})
test('hiring, severance, capacity, repeated floors and transfers have actual costs and no duplicated people',()=>{
  const g=normal()
  const tooMany={kind:'crew',site:'bay',crew:{...teams.small.crew,rd:3}} as const
  assert.equal(decide(g,tooMany),g)
  let n=build(g,'annex')
  assert.equal(seatsIn(n,'bay'),10)
  n=act(n,tooMany)
  assert.match(officeQuote(n,{kind:'leave',id:'annex'}).reason,/普通员工/)
  n=week(n,'consult','rest')
  n=act(n,{kind:'space',site:'bay',change:1})
  n=act(n,{kind:'space',site:'bay',change:1})
  assert.equal(seatsIn(n,'bay'),30)
  assert.equal(n.growth!.investment,56)
  n=week(n)
  assert.match(boardQuote(n,{kind:'space',site:'river',change:1}).reason,/分部/)
  n=build(n,'branch')
  const old=efficiencyOf(n,'fab').rate
  const cash=n.cash
  n=act(n,{kind:'move',site:'river',source:'bay',crew:{...emptyCrew(),fab:2}})
  assert.equal(n.cash,cash-2)
  assert.equal(seatsTaken(n.growth!),7)
  assert.ok(efficiencyOf(n,'fab').rate>old)
  assert.match(officeQuote(n,{kind:'leave',id:'branch'}).reason,/普通员工/)
  n=act(n,{kind:'space',site:'river',change:1})
  assert.equal(seatsIn(n,'river'),16)
  n=week(n,'consult','rest')
  assert.match(officeQuote(n,{kind:'leave',id:'branch'}).reason,/试制港/)
  n=act(n,{kind:'space',site:'river',change:-1})
  const before=n.cash,wages=wageBill(n.growth!)
  n=act(n,{kind:'crew',site:'river',crew:emptyCrew()})
  assert.equal(n.cash,before-2)
  assert.equal(wageBill(n.growth!),wages-2)
  assert.equal(load(n).growth!.sites.river.floors,0)
  assert.equal(decide(n,{kind:'crew',site:'bay',crew:{...emptyCrew(),rd:1.5}}),n)
})
test('schedule guard keeps reserved cash, supports legacy R&D only with free labor and protects manual assignments',()=>{
  const low=schedule({...normal(),cash:14},{id:'design'})
  assert.match(boardQuote(low,{kind:'start',id:'mint'}).reason,/日程/)
  const g=normal()
  const crew=act(g,{kind:'crew',site:'bay',crew:teams.small.crew})
  assert.ok(plannedEffect(crew,{id:'design'}).design!>plannedEffect(g,{id:'design'}).design!)
  let n=act(crew,{kind:'start',id:'mint'})
  assert.equal(mainSupport(n).rd,0)
  assert.equal(plannedEffect(n,{id:'design'}).design,plannedEffect(g,{id:'design'}).design)
  n=act(n,{kind:'allocate',id:'mint',slots:teams.small.crew})
  assert.deepEqual(mainSupport(n),emptyCrew())
  assert.match(boardQuote(n,{kind:'crew',site:'bay',crew:emptyCrew()}).reason,/分配/)
  n=week(n)
  n=act(n,{kind:'start',id:'basalt'})
  assert.deepEqual(staffing(n).assignments.basalt,emptyCrew())
  assert.equal(decide(n,{kind:'allocate',id:'basalt',slots:teams.small.crew}),n)
  n=act(n,{kind:'allocate',id:'mint'})
  n=tune(n,{priority:1})
  const alloc=staffing(n)
  assert.equal(alloc.assignments.basalt!.qa,1)
  for(const k of deptIds)assert.equal(alloc.free[k]+alloc.assignments.mint![k]+alloc.assignments.basalt![k],alloc.total[k])
  assert.equal(decide(n,{kind:'start',id:'kite'}),n)
  n=act(n,{kind:'stop',id:'basalt'})
  assert.deepEqual(staffing(n).assignments.basalt,emptyCrew())
  assert.equal(act(n,{kind:'resume',id:'basalt'}).growth!.projects[1].paused,false)
})
test('department heads, training, overtime and recovery persist and releasing a supervisor is safe',()=>{
  let g=post(normal(),'su')
  g=act(g,{kind:'crew',site:'bay',crew:teams.small.crew})
  const quick=act(g,{kind:'dept',dept:'qa',shift:'sprint',lead:'su'})
  assert.ok(wageBill(quick.growth!)>wageBill(g.growth!))
  assert.equal(efficiencyOf(quick,'qa').nextStress,10)
  assert.equal(decide(quick,{kind:'dept',dept:'rd',shift:'learn',lead:'su'}),quick)
  g=week(quick)
  assert.equal(g.growth!.teams.qa.stress,10)
  const before=JSON.stringify(g)
  const q=officeQuote(g,{kind:'release',id:'su'})
  assert.equal(q.reason,'')
  assert.equal(JSON.stringify(g),before)
  g=manage(g,{kind:'release',id:'su'})
  assert.equal(load(g).growth!.teams.qa.lead,undefined)
  g=act(g,{kind:'dept',dept:'rd',shift:'learn'})
  g=week(week(g,'consult','rest'))
  assert.equal(efficiencyOf(g,'rd').experience,8)
  const tired=efficiencyOf(g,'qa')
  assert.equal(tired.stress,58)
  g=act(g,{kind:'dept',dept:'qa',shift:'off'})
  g=week(g)
  assert.ok(efficiencyOf(g,'qa').stress<tired.stress)
})
test('actual sales respond to pricing, competing lines, campaigns, launches, inventory and suspension',()=>{
  let g=active()
  const p=g.growth!.projects[0]
  assert.equal(p.edition,1)
  assert.equal(p.sold,0)
  const high=tune(g,{price:10,ads:10})
  assert.ok(industryForecast(high).closing.receipts<industryForecast(g).closing.receipts)
  assert.ok(demandFor(tune(g,{ads:10}),{...p,ads:10}).demand>demandFor(g,p).demand)
  assert.ok(demandFor(g,p,{...g.growth!,projects:[p,{...p,id:'kite'}]}).demand<demandFor(g,p).demand)
  const signals=new Set(Array.from({length:20},(_,i)=>demandFor(g,p,business(g),i+1).demand))
  assert.ok(signals.size>=5)
  assert.ok(rivalPrice(p,1)>0)
  const forecast=industryForecast(high)
  assert.match(marketNote(high.growth!.projects[0],forecast.lines[0]),/同行/)
  const report=reportWeek(high)
  const last=report.growth!.history.at(-1)!
  const item=last.lines[0]
  assert.equal(item.receipts,item.sold*item.price)
  assert.equal(item.stock,item.made-item.sold)
  assert.ok(item.stock>0)
  assert.equal(report.cash,reportWeek({...high,growth:undefined}).cash+last.net)
  assert.equal(decide(report,{kind:'stop',id:'mint'}),report)
  const settled=structuredClone(report)
  settleIndustry(settled)
  assert.deepEqual(settled,report)
  g=act(read(nextWeek(report)),{kind:'stop',id:'mint'})
  const stopped=industryForecast(g).lines[0]
  assert.equal(stopped.record.sold,0)
  assert.equal(stopped.record.stock,item.stock)
  assert.equal(stopped.record.cost,Math.ceil(item.stock/8))
  g=tune(act(g,{kind:'resume',id:'mint'}),{price:4,ads:0,pace:0})
  const clearance=industryForecast(g).lines[0]
  assert.ok(clearance.record.sold>0)
  assert.equal(clearance.record.made,0)
  assert.equal(clearance.record.stock,item.stock-clearance.record.sold)
  const retired=act(g,{kind:'retire',id:'mint'})
  assert.equal(retired.growth!.projects.length,0)
  assert.equal(retired.cash,g.cash)
})
test('revision keeps selling the prior design until verification, then lowers the unit cost',()=>{
  let g=active()
  const p=g.growth!.projects[0]
  g=act(g,{kind:'revise',id:'mint'})
  assert.equal(g.growth!.projects[0].revising,true)
  assert.equal(decide(g,{kind:'revise',id:'mint'}),g)
  assert.ok(industryForecast(g).lines[0].record.sold)
  const f=forecastLine(g,g.growth!.projects[0],byDept(()=>3))
  assert.equal(f.next.edition,2)
  assert.equal(f.parts,f.record.made*unitCost(p))
  assert.equal(unitCost(f.next),catalogue.mint.cost-1)
  g=week(week(g))
  assert.equal(load(g).growth!.projects[0].edition,2)
})
test('invalid enterprise data never corrupts a library, including pinned staff, spoofed financing or duplicate receipts',()=>{
  const g=active(), b=g.growth!
  const invalid=(fn:(b:Growth)=>void)=>{
    const v=structuredClone(g)
    fn(v.growth!)
    assert.equal(isGame(v),false)
    assert.equal(parseLibrary(serialize({...fresh(),auto:saveTurn(v)})),null)
  }
  invalid(x=>x.sites.bay.crew.qa=100)
  invalid(x=>x.teams.fab.lead='gao')
  invalid(x=>x.history[0].lines[0].sold=4)
  invalid(x=>x.history[0].lines[0].reaction={flow:10,quote:0})
  invalid(x=>x.history[0].review={period:1,net:0,target:50,next:2})
  invalid(x=>x.history[0].decisions=['伪造结算'])
  invalid(x=>x.capital.raised=80)
  invalid(x=>x.projects.push(x.projects[0]))
  invalid(x=>x.projects[0].slots={...emptyCrew(),fab:90})
  invalid(x=>x.projects[0].pace=-1)
  invalid(x=>x.projects[0].stock=50000)
  invalid(x=>x.projects[0].test=100)
  invalid(x=>x.projects[0].variant='rugged')
  invalid(x=>x.projects[0].target='eco')
  invalid(x=>x.after={week:33,cash:7,mode:'road',spent:0,notes:[]})
  assert.equal(count(headcount(b)),6)
})

// Compare an identical 24-week demand cycle on clones of the same public
// company. Expansion without unlocking production must still carry payroll.
function compareOperations(base:Game){
  const original=structuredClone(base)
  function run(strategy:'unchanged'|'match'|'orders'|'hire'|'supply'|'cut'|'premium'){
    let g=structuredClone(base)
    const expand=strategy==='hire'||strategy==='supply'
    if(expand){
      g=act(g,{kind:'space',site:'island',change:1})
      g=act(g,{kind:'crew',site:'island',crew:{rd:1,qa:1,fab:5,sales:5}})
    }
    let missed=0,peakStock=0
    for(let w=33;w<=56;w++){
      for(const p of g.growth!.projects){
        if(strategy==='unchanged')continue
        const recipe=recipeOf(p)
        recipe.price=rivalPrice(p,w,g.growth)+(strategy==='cut'?-1:strategy==='premium'?2:0)
        if(expand||strategy==='orders')recipe.policy='demand'
        if(strategy==='supply')recipe.pace=20
        const q=boardQuote(g,{kind:'tune',id:p.id,recipe})
        assert.ok(!q.reason||q.reason==='方案没有变化')
        g=q.next
      }
      const cash=bankAtClose(g)
      g=runCompanyWeek(g)
      assert.equal(turn(g),w+1)
      assert.equal(funds(g),cash)
      const lines=g.growth!.history.at(-1)!.lines
      missed+=lines.reduce((n,r)=>n+r.demand-r.sold,0)
      peakStock=Math.max(peakStock,lines.reduce((n,r)=>n+r.stock,0))
    }
    const receipts=g.growth!.receipts-base.growth!.receipts
    const net=g.growth!.net-base.growth!.net
    return {receipts,net,missed,peakStock}
  }
  const idle=run('unchanged'),follow=run('match'),orders=run('orders'),staff=run('hire'),scaled=run('supply')
  const cut=run('cut'),premium=run('premium')
  if(process.env.SHOW_OPERATIONS)console.table({idle,follow,orders,staff,scaled,cut,premium})
  assert.ok(follow.net>idle.net)
  assert.equal(staff.receipts,orders.receipts)
  assert.equal(staff.missed,orders.missed)
  assert.equal(orders.net-staff.net,24*(5+2+2+5+5)) // rent plus 12 employees
  assert.ok(scaled.receipts>staff.receipts&&scaled.net>orders.net&&scaled.missed<staff.missed)
  assert.ok(cut.missed>follow.missed)
  assert.ok(premium.peakStock>follow.peakStock)
  assert.deepEqual(base,original)
}

for(const challenge of [false,true])test('from six employees to IPO, dividends and open-ended play through W80 · '+(challenge?'challenge':'standard'),()=>{
  let g=act(read(start(challenge)),{kind:'start',id:'mint',withTeam:true})
  const decisions:Record<number,Decision[]>={
    2:[{kind:'invest',share:15}],
    4:[{kind:'space',site:'bay',change:1},{kind:'crew',site:'bay',crew:{rd:3,qa:2,fab:5,sales:3}}],
    5:[{kind:'start',id:'basalt'}],
    9:[{kind:'revise',id:'mint'}],
    13:[{kind:'revise',id:'basalt'}],
    17:[{kind:'revise',id:'mint'}],
    20:[{kind:'audit'}],22:[{kind:'ipo',share:18}],23:[{kind:'payout',rate:15}]
  }
  assert.match(ipoLock(g),/周数/)
  for(let i=1;i<=32;i++){
    const initial=g.cash
    if(i===22){
      assert.equal(ipoLock(g),'')
      const privatePath=act(g,{kind:'withdraw'})
      assert.equal(privatePath.cash,g.cash)
      assert.equal(privatePath.growth!.capital.audit,undefined)
      assert.equal(decide(privatePath,{kind:'ipo',share:18}),privatePath)
      assert.ok(offer(business(g),10).own>offer(business(g),25).own)
    }
    for(const d of decisions[i]??[])g=act(g,d)
    if(i===2){
      assert.equal(g.cash-initial,90)
      assert.equal(decide(g,{kind:'invest',share:25}),g)
      assert.equal(industryForecast(g).closing.raised,90)
      assert.ok(industryForecast(g).closing.net<0)
    }
    if(i===20||i===21){
      assert.match(ipoLock(g),/审计/)
      assert.equal(decide(g,{kind:'ipo',share:18}),g)
    }
    if(i===22){
      const capital=g.growth!.capital
      assert.equal(capitalStatus(g.growth!),'已上市')
      assert.equal(ownership(capital),69.7)
      assert.equal(g.cash-initial,capital.raised-90)
      assert.equal(decide(g,{kind:'ipo',share:25}),g)
      assert.equal(industryForecast(g).closing.filing,8)
      assert.match(boardQuote(g,{kind:'issue'}).reason,/26 周/)
    }
    const [a,b]=propose(g).plan
    const planned={...g,plan:[a,b]}
    assert.equal(projectAccounts(planned).cash,forecastCash(planned).amount)
    const reported=load(reportWeek(g,a,b))
    assert.equal(reported.growth!.history.at(-1)?.week,i)
    const total=reported.growth!.receipts
    g=read(nextWeek(reported))
    assert.equal(g.growth!.receipts,total)
  }
  assert.equal(g.phase,'end')
  const record=JSON.stringify({...g,growth:undefined})
  const final=g.cash
  assert.ok(g.growth!.capital.listing!.dividends>0)
  let next=load(continueCompany(g))
  assert.equal(continueCompany(next),next)
  assert.equal(funds(next),final)
  if(!challenge)compareOperations(next)
  for(let i=33;i<=80;i++){
    assert.equal(turn(next),i)
    if(i===33){
      next=act(next,{kind:'mode',mode:'research'})
      const down=structuredClone(next)
      down.growth!.after!.cash=-250
      const deficit=industryForecast(down)
      assert.equal(deficit.closing.dividend,0)
      assert.equal(deficit.closing.interest,8)
      assert.equal(funds(load(runCompanyWeek(down))),bankAtClose(down))
      const cut=act(down,{kind:'conserve'})
      assert.equal(cut.growth!.after!.mode,'service')
      assert.ok(bankAtClose(cut)>bankAtClose(down))
      assert.deepEqual(cut.growth!.sites,down.growth!.sites)
    }
    if(i===34){
      const good=structuredClone(next)
      good.growth!.capital.listing!.mood=88
      const a=adjustment(business(good),turn(good),'issue')
      const issue=load(act(good,{kind:'issue'}))
      assert.equal(issue.growth!.capital.listing!.float,22)
      assert.equal(issue.growth!.capital.raised,good.growth!.capital.raised+a.cash)
      assert.equal(issue.growth!.receipts,good.growth!.receipts)
      assert.equal(funds(issue),funds(good)+a.cash)
      assert.equal(decide(issue,{kind:'buyback'}),issue)
      let later=issue
      for(let j=0;j<4;j++)later=load(runCompanyWeek(later))
      assert.equal(act(later,{kind:'buyback'}).growth!.capital.listing!.float,18)
    }
    if(i===34)next=act(next,{kind:'space',site:'river',change:1})
    if(i===35)next=act(next,{kind:'space',site:'reef',change:1})
    if(i===36)next=act(next,{kind:'space',site:'island',change:1})
    if(i===37)next=act(next,{kind:'start',id:'loom'})
    if(i===38)next=act(next,{kind:'crew',site:'island',crew:{rd:4,qa:3,fab:1,sales:4}})
    if(i===40){
      const crisis=structuredClone(next)
      crisis.growth!.after!.cash=-236
      for(const p of crisis.growth!.projects){p.pace=0;p.ads=20}
      assert.ok(creditBlocked(crisis))
      assert.equal(runCompanyWeek(crisis),crisis)
      const rescued=load(act(crisis,{kind:'reorganize'}))
      assert.equal(funds(rescued),funds(crisis))
      assert.equal(seatsTaken(rescued.growth!),0)
      assert.equal(creditBlocked(rescued),false)
      assert.equal(rescued.growth!.projects.length,3)
      assert.equal(rescued.growth!.projects[0].edition,crisis.growth!.projects[0].edition)
      assert.equal(decide(rescued,{kind:'reorganize'}),rescued)
      assert.deepEqual(rescued.growth!.after!.delivery,next.growth!.after!.delivery)
      const paused=act(rescued,{kind:'resume',id:'mint'})
      // An unrecoverable supply liability after this week's sole restructure
      // must not strand a player at the credit limit.
      paused.growth!.after!.cash=-240
      paused.growth!.projects[0].ads=20
      assert.match(boardQuote(paused,{kind:'supply',id:'mint',deal:'group'}).reason,/员工/)
      assert.ok(creditBlocked(paused))
      assert.match(boardQuote(paused,{kind:'supply',id:'mint',deal:'local'}).reason,/透支/)
      let restart=rescued
      for(let step=0;step<60&&funds(restart)<100;step++)restart=runCompanyWeek(restart)
      assert.ok(funds(restart)>=100)
      restart=act(act(restart,{kind:'resume',id:'mint'}),{kind:'resume',id:'basalt'})
      assert.match(boardQuote(restart,{kind:'resume',id:'loom'}).reason,/席位/)
      restart=act(restart,{kind:'space',site:'reef',change:1})
      restart=act(restart,{kind:'resume',id:'loom'})
      assert.ok(load(restart).growth!.projects.every(p=>!p.shelved))
    }
    const expected=bankAtClose(next)
    next=runCompanyWeek(next)
    assert.equal(funds(next),expected)
    assert.equal(next.cash,final)
    assert.equal(JSON.stringify({...next,growth:undefined}),record)
    assert.equal(next.growth!.history.length,12)
    assert.equal(next.growth!.after!.spent,0)
    next=load(next)
  }
  const listed=next.growth!.capital.listing!
  assert.equal(listed.reviews,14)
  assert.ok(listed.dividends>0)
  assert.ok(listed.founderPaid!>0&&listed.founderPaid!<listed.dividends)
  const balance=funds(next)
  const q=adjustment(business(next),turn(next),'buyback')
  const paid=act(next,{kind:'buyback'})
  assert.equal(funds(paid),balance-q.cash)
  assert.equal(ownership(paid.growth!.capital),q.own)
  assert.equal(paid.growth!.capital.listing!.float,14)
  assert.equal(decide(paid,{kind:'issue'}),paid)
  assert.equal(decide(paid,{kind:'buyback'}),paid)
  assert.ok(next.growth!.projects[2].sold>0)
})

test('locked-price replenishment uses actual delivery, charges shortfalls once and survives reload',()=>{
  const early=active()
  assert.match(boardQuote(early,{kind:'supply',id:'mint',deal:'local'}).reason,/第 4 周/)
  const ready=week(early)
  assert.match(boardQuote(ready,{kind:'supply',id:'mint',deal:'group'}).reason,/20 人/)
  let g=act(ready,{kind:'supply',id:'mint',deal:'local'})
  const before=g.growth!.projects[0].trust
  const f=industryForecast(g).lines[0]
  assert.equal(f.deal.direct,f.deal.quota)
  assert.ok(f.deal.direct>0)
  assert.equal(f.deal.fine,0)
  assert.equal(f.record.receipts,f.deal.revenue+(f.record.sold-f.deal.quota)*f.record.price)
  assert.equal(decide(g,{kind:'retire',id:'mint'}),g)
  assert.equal(decide(g,{kind:'stop',id:'mint'}),g)
  assert.equal(decide(g,{kind:'supply',id:'mint',deal:'local'}),g)
  assert.equal(projectAccounts(g).cash,forecastCash(g).amount)
  g=load(week(g))
  assert.equal(g.growth!.projects[0].supply!.signed,4)
  const repriced=tune(g,{price:10})
  assert.equal(industryForecast(repriced).lines[0].deal.revenue,f.deal.revenue)
  const stopped=tune(repriced,{pace:0})
  const q=industryForecast(stopped).lines[0]
  assert.ok(q.deal.fine>0)
  assert.equal(q.record.cost,q.deal.fine)
  assert.equal(q.record.receipts,0)
  assert.ok(q.record.trust<before)
  const actual=load(reportWeek(stopped))
  assert.equal(actual.growth!.projects[0].supply,undefined)
  assert.ok(actual.entries.some(line=>line.includes('赔付')))
  assert.equal(actual.cash-reportWeek({...stopped,growth:undefined}).cash,-wageBill(g.growth!)-q.deal.fine)
  const n=read(nextWeek(actual))
  assert.equal(industryForecast(n).lines[0].deal.fine,0)
  assert.ok(boardQuote(n,{kind:'stop',id:'mint'}).next.growth!.projects[0].paused)
})
function groupReady(){
  let g=week(active())
  g=act(g,{kind:'invest',share:25})
  g=act(g,{kind:'space',site:'bay',change:1})
  g=week(g)
  g=build(g,'branch')
  g=act(g,{kind:'crew',site:'bay',crew:{rd:3,qa:3,fab:8,sales:2}})
  g=act(g,{kind:'crew',site:'river',crew:{rd:0,qa:1,fab:2,sales:1}})
  // Hire AND adjust production before the customer inspects delivery history.
  const undersupplied=week(g,'consult','rest')
  assert.match(boardQuote(undersupplied,{kind:'supply',id:'mint',deal:'group'}).reason,/信任/)
  const follow=rivalPrice(g.growth!.projects[0],turn(g),g.growth)
  g=week(tune(g,{pace:30,price:follow}),'consult','rest')
  return g
}
test('only a verified invitation can waive trust for a small group recovery shipment',()=>{
  let g=groupReady()
  const source=g.week
  const bulk={kind:'supply',id:'mint',deal:'group'} as const
  g=act(g,{...bulk,loads:'back'})
  g=tune(g,{pace:0})
  for(let i=0;i<3;i++)g=load(week(g,'consult','rest'))
  assert.ok(g.growth!.projects[0].trust<45)
  assert.match(boardQuote(g,bulk).reason,/信任/)
  assert.equal(decide(g,{...bulk,renewal:{source,plan:'rush'}}),g)
  assert.equal(decide(g,{...bulk,renewal:{source:source-1,plan:'repair'}}),g)
  const invited=load(act(g,{...bulk,renewal:{source,plan:'repair'}}))
  assert.equal(invited.growth!.projects[0].supply!.renewal!.plan,'repair')
  assert.equal(invited.cash,g.cash)
  assert.equal(industryForecast(invited).lines[0].deal.revenue,0)
})
test('a large customer requires staff, multiple occupied cities and trust, and pays only for shipped lots',()=>{
  let g=groupReady()
  const old=g.cash
  g=act(g,{kind:'supply',id:'mint',deal:'group'})
  assert.equal(g.cash,old)
  const signed=g.week
  for(let i=0;i<3;i++){
    const quote=industryForecast(g).lines[0]
    assert.ok(quote.deal.revenue>0)
    assert.equal(quote.deal.until,signed+2)
    g=load(week(g))
    assert.equal(!!g.growth!.projects[0].supply,i<2)
  }
})


test('cost control is explicit, cannot secretly fire people and leaves delivery obligations intact',()=>{
  const g=act(week(active()),{kind:'supply',id:'mint',deal:'local'})
  const high=tune(g,{ads:20,price:10,pace:28})
  const old=structuredClone(high)
  const q=boardQuote(high,{kind:'conserve'})
  assert.deepEqual(old,high)
  assert.equal(q.reason,'')
  const next=load(q.next)
  assert.ok(bankAtClose(next)>bankAtClose(high))
  assert.equal(next.company.spent,high.company.spent)
  assert.deepEqual(next.growth!.sites,high.growth!.sites)
  assert.deepEqual(next.growth!.projects[0].supply,high.growth!.projects[0].supply)
  assert.equal(next.growth!.projects[0].ads,0)
  assert.equal(forecastCash(next).amount,projectAccounts(next).cash)
})


test('the retail market observes two closes, reprices and reallocates inquiries, while a direct contract is excluded',()=>{
  const g=active()
  const item=industryForecast(g).closing.lines[0]
  const quote=(week:number,sold:number,price:number,demand=10,cap=10)=>({week,lines:[{...item,sold,price,rival:5,demand,cap}]})
  const pair=(sold:number,price:number)=>[quote(3,sold,price),quote(4,sold,price)]
  assert.equal(marketReaction('mint',5,[quote(4,3,4)]),undefined)
  assert.equal(marketReaction('mint',5,[quote(2,1,4),quote(4,1,4)]),undefined)
  assert.equal(marketReaction('mint',5,[quote(3,0,4,0,0),quote(4,4,4)]),undefined)
  assert.deepEqual(marketReaction('mint',5,pair(4,4)),{quote:-1,flow:-15})
  assert.deepEqual(marketReaction('mint',5,pair(10,6)),{quote:1,flow:10})
  assert.deepEqual(marketReaction('mint',5,pair(10,5)),{quote:0,flow:10})
  assert.equal(marketReaction('mint',5,pair(8,5)),undefined)
  const supply={kind:'local',signed:4} as const
  const direct=[4,5].map(week=>({week,lines:[{...item,supply,demand:6,sold:1,price:4,rival:5}]}))
  assert.notEqual(marketReaction('mint',6,direct)?.quote,-1,'wholesale delivery cannot trigger a retail price war')
  let under=tune(g,{price:3,pace:3})
  under=load(week(week(under)))
  const p=under.growth!.projects[0]
  const signal=industryForecast(under).lines[0].record
  assert.deepEqual(signal.reaction,{quote:-1,flow:-15})
  assert.match(reactionText(signal.reaction),/转单/)
  assert.equal(signal.rival,rivalPrice(p,under.week)-1)
  assert.equal(rivalPrice(p,under.week,under.growth),signal.rival)
  const quiet=demandFor(under,p,{...under.growth!,history:[]})
  assert.ok(signal.demand<quiet.demand)
  const report=load(reportWeek(under))
  assert.deepEqual(report.growth!.history.at(-1)!.lines[0],signal)
})


test('the quote comparison previews each retail price without altering staff, contract rates or cash',()=>{
  const g=act(week(active()),{kind:'supply',id:'mint',deal:'local'})
  const p=g.growth!.projects[0], s=staffing(g)
  const before=structuredClone(g)
  const sheet=priceSheet(g,p,s.power(s.assignments.mint!))
  assert.equal(sheet.length,10)
  for(const row of sheet){
    const next=decide(g,{kind:'tune',id:'mint',recipe:{...recipeOf(p),price:row.record.price}})
    const f=industryForecast(next)
    assert.deepEqual(row.record,f.lines[0].record)
    assert.equal(row.margin,f.lines[0].margin)
    const settled=reportWeek(next)
    assert.deepEqual(row.response,marketReaction('mint',turn(g)+1,settled.growth!.history))
    assert.deepEqual(settled.growth!.history.at(-1)!.lines[0],row.record)
  }
  assert.deepEqual(g,before)
})


test('four engineering paths consume different work and take effect on the following supply week only',()=>{
  const base=act(week(active()),{kind:'supply',id:'mint',deal:'local'})
  const live=base.growth!.projects[0]
  const power=byDept(()=>8)
  const ref=forecastLine(base,live,power)
  const workloads=new Set<string>()
  for(const variant of variantIds){
    let g=load(act(base,{kind:'revise',id:'mint',variant}))
    const inLab=g.growth!.projects[0]
    workloads.add(JSON.stringify(goals(inLab)))
    const lab=forecastLine(g,inLab,power)
    assert.equal(lab.parts,ref.parts)
    assert.equal(lab.record.variant,undefined)
    assert.equal(lab.record.receipts,ref.record.receipts)
    assert.equal(lab.record.sold,ref.record.sold)
    assert.equal(lab.deal.revenue,ref.deal.revenue)
    assert.equal(lab.next.variant,variant)
    assert.equal(lab.next.target,undefined)
    for(let w=0;w<5&&g.growth!.projects[0].revising;w++)g=load(week(g))
    const p=g.growth!.projects[0]
    assert.equal(p.edition,2)
    assert.equal(p.variant,variant)
    const normal={...p,variant:'standard' as const}
    const a=forecastLine(g,p,power),b=forecastLine(g,normal,power)
    if(variant==='rugged'){
      assert.equal(erosion({...p,age:15}),0)
      assert.equal(erosion({...normal,age:15}),32)
      const test={...p,price:4,pace:44,stock:10,trust:55}
      const r=forecastLine(g,test,power)
      assert.equal(r.missed,0)
      assert.equal(r.next.trust,forecastLine(g,{...test,variant:'standard'},power).next.trust+2)
    }
    if(variant==='compact'){
      assert.ok(a.volume>b.volume)
      assert.equal(unitCost(p),1)
      assert.equal(unitCost({...p,id:'loom'}),7)
      assert.ok(a.record.demand<=b.record.demand)
    }
    if(variant==='eco'){
      assert.equal(unitCost(p),2)
      assert.ok(a.record.demand>=b.record.demand)
    }
    assert.equal(a.record.variant,variant)
    const again=act(g,{kind:'revise',id:'mint',variant:'standard'})
    assert.equal(again.growth!.projects[0].variant,variant)
    assert.equal(forecastLine(again,again.growth!.projects[0],power).next.variant,'standard')
  }
  assert.equal(workloads.size,4)
})


test('induction dilutes average skill and fatigue while internal transfers retain both',()=>{
  let g=act(active(),{kind:'space',site:'bay',change:1})
  g=act(g,{kind:'dept',dept:'fab',shift:'sprint'})
  g=week(g)
  const before=g.growth!.teams.fab
  assert.ok(before.xp>0&&before.stress>0)
  g=act(g,{kind:'crew',site:'bay',crew:{...teams.small.crew,fab:4}})
  const avg=g.growth!.teams.fab
  assert.equal(avg.xp,Math.floor(before.xp/2))
  assert.equal(avg.stress,Math.round(before.stress/2))
  g=act(g,{kind:'dept',dept:'fab',shift:'learn'})
  const housed=build(g,'branch')
  const kept={...housed.growth!.teams.fab}
  const moved=load(act(housed,{kind:'move',site:'river',source:'bay',crew:{...emptyCrew(),fab:3}}))
  assert.deepEqual(moved.growth!.teams.fab,kept)
  assert.ok(efficiencyOf(moved,'fab').local>0)
  const trained=week(moved)
  assert.equal(trained.growth!.teams.fab.xp,avg.xp+5)
})

test('flexible production respects headcount, sales channels, stock, locked deliveries and the player ceiling',()=>{
  const g=act(week(active()),{kind:'supply',id:'mint',deal:'local'})
  const p={...g.growth!.projects[0],price:6,pace:32}
  const power={rd:0,qa:1,fab:10,sales:0}
  const run=(recipe:Partial<typeof p>)=>forecastLine(g,{...p,...recipe},power)
  const fixed=run({}),orders=run({policy:'demand'}),buffer=run({policy:'buffer'})
  assert.equal(orders.record.stock,0)
  assert.equal(orders.planning,1)
  assert.equal(fixed.record.made,32)
  assert.equal(fixed.planning,0)
  assert.equal(buffer.record.stock,3)
  assert.equal(orders.record.receipts,buffer.record.receipts)
  assert.equal(fixed.record.receipts,orders.record.receipts)
  assert.ok(orders.margin>buffer.margin&&buffer.margin>fixed.margin)
  assert.equal(orders.deal.fine,0)
  const stock=run({policy:'demand',stock:30})
  assert.equal(stock.record.made,0)
  assert.equal(stock.planning,0)
  assert.ok(stock.record.stock>0)
  const low=run({policy:'buffer',pace:1})
  assert.equal(low.record.made,1)
  assert.ok(low.deal.fine>0)
  const s=load(tune(g,{policy:'buffer'}))
  const next=load(week(s))
  assert.equal(next.growth!.projects[0].policy,'buffer')
  assert.equal(next.growth!.history.at(-1)!.lines[0].planning,1)
  assert.equal(tune(next,{policy:'fixed'}).growth!.projects[0].policy,'fixed')
})


test('company letters are earned on closing, stay on the week first earned and cannot be forged into a backup',()=>{
  let g=active()
  assert.equal(g.growth!.record!.stamps.sale,undefined)
  const capture=load(reportWeek(g))
  assert.equal(capture.growth!.record!.stamps.sale,3)
  assert.equal(g.growth!.record!.stamps.sale,undefined)
  g=act(read(nextWeek(capture)),{kind:'space',site:'bay',change:1})
  g=act(g,{kind:'crew',site:'bay',crew:{rd:3,qa:3,fab:7,sales:2}})
  assert.equal(g.growth!.record!.stamps.team,undefined)
  g=load(week(g))
  const b=g.growth!
  assert.equal(b.record!.stamps.team,4)
  assert.equal(b.record!.peakTeam,15)
  assert.equal(b.record!.stamps.sale,3)
  assert.equal(b.record!.bestReceipts,Math.max(...b.history.map(r=>r.receipts)))
  const invalid=structuredClone(g)
  invalid.growth!.record!.stamps.hundred=turn(invalid)+1
  assert.equal(isGame(invalid),false)
})

