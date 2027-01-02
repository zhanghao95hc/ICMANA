import assert from 'node:assert/strict'
import {test} from 'node:test'
import {guideFor,routeFor} from '../src/guidance.ts'
import {coachDraftPage,lessonPlan} from '../src/coachPlan.ts'
import {propose} from '../src/advisor.ts'
import {adoptPlan,agendaLock,comparePlan,samePlan} from '../src/agenda.ts'
import {cancel,nextWeek,playWeek,schedule,start} from '../src/engine.ts'
import {coast,contracts,leads,people} from '../src/model.ts'
import type {Action} from '../src/model.ts'
import {certGoal,clockOffset,deliveryGoal} from '../src/enterprise.ts'
import {shiftClock,solveClock} from '../src/management.ts'
import {forecastCash,reason} from '../src/rules.ts'
import {sail,sailLock} from '../src/voyage.ts'
import {targetMet} from '../src/coast.ts'
import {chooseTarget} from '../src/mandates.ts'
import {continueCompany,runCompanyWeek} from '../src/industry.ts'
import {isGame} from '../src/storage.ts'
import {topics} from '../src/lessons.ts'
import {read,week} from './play.ts'
import {companyCase} from './companyCase.ts'

function reach(week:number){
  let g=read(start(false,42))
  while(g.week<week)g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  return g
}
const rest:Action={id:'rest'}

test('next step and preview stay in sync with the official slots, including undo',()=>{
  const opening=reach(1)
  for(const a of [rest,{id:'design'},{id:'verify'}] as Action[]){
    const g=schedule(opening,a)
    const guide=guideFor(g)
    assert.equal(guide.lead.action,guide.plan!.next?.id)
    assert.deepEqual(guide.plan?.choice.plan[0],a)
    assert.deepEqual(guideFor(cancel(g,0)),guideFor(opening))
  }
  const g=reach(3)
  assert.equal(guideFor(g).side?.id,'third')
  assert.equal(guideFor(g).lead.action,'layout')
  assert.equal(guideFor(g).plan!.base.goals[1].next,58)
  const t=reach(10)
  assert.deepEqual([t.shipped,t.orders,t.stock],[48,21,0])
  assert.deepEqual(lessonPlan(t).choice.plan,[{id:'order'},{id:'produce'}])
  assert.equal(guideFor(t).lead.action,'order')
  assert.equal(guideFor(schedule(t,{id:'order'})).lead.action,'produce')
  assert.equal(guideFor(t).side?.id,'newSerial')
  assert.notEqual(guideFor(reach(21)).lead.notice,'manual')
})

test('the field trip works both before and after tape-out, even on a dialogue save',()=>{
  const early=reach(6)
  assert.equal(guideFor(early).lead.id,'fieldTrip')
  const late=reach(9)
  assert.ok(late.tapeWeek)
  for(const g of [early,late])for(const person of people){
    const visit:Action={id:'explore',person}
    assert.equal(reason(g,visit),'')
    const start=playWeek(schedule(schedule(g,visit),rest))
    assert.ok(isGame(start))
    for(const pick of [0,1]){
      const report=read(start,{pick})
      assert.ok(report.clues.includes(person))
      assert.deepEqual(read(JSON.parse(JSON.stringify(start)),{pick}),report)
    }
  }
})

test('a replacement is a preview only, including reversed plans and exhausted budgets',()=>{
  const g={...reach(12),shipped:25,yield:91,stock:0,orders:100,plan:[rest,rest]}
  const before=JSON.stringify(g)
  const {lead,plan}=guideFor(g)
  assert.equal(lead.link?.tab,coachDraftPage)
  assert.ok(plan?.changesBooked&&plan.deadline)
  assert.ok(plan.choice.ready)
  assert.deepEqual(plan.choice.plan[0],rest)
  assert.equal(JSON.stringify(g),before)
  const n=adoptPlan(g,plan.choice.plan)
  assert.equal(n.cash,g.cash)
  assert.equal(n.company.spent,g.company.spent)
  const r=read(playWeek(n))
  assert.ok(r.shipped>=contracts[r.route].goal)
  assert.equal(r.shipped,plan.choice.closing.shipped)
  const lost={...g,orders:0,stock:0,shipped:0,yield:10}
  assert.equal(lessonPlan(lost).deadline,false)
  assert.equal(lessonPlan(lost).missed,true)
  assert.ok(!guideFor(lost).lead.advance)
  assert.match(guideFor(lost).lead.text,/重排/)
  const reversed={...g,shipped:21,yield:70,plan:[{id:'produce'},{id:'trim'}] as Action[]}
  assert.ok(!comparePlan(reversed,reversed.plan).ready)
  const fix=lessonPlan(reversed)
  assert.ok(fix.choice.ready)
  assert.deepEqual(fix.choice.plan,[{id:'trim'},{id:'produce'}])
  const dry={...reach(4),cash:0,plan:[rest,rest]}
  const help=guideFor(dry)
  assert.equal(help.lead.link?.tab,coachDraftPage)
  assert.equal(help.plan!.choice.closing.cash,forecastCash({...dry,plan:help.plan!.choice.plan}).amount)
  assert.ok(help.plan!.choice.closing.cash>=0)
})

test('deadline, missed tape, licence offered and declined are distinct routes',()=>{
  let g=reach(1)
  while(g.week<11)g=week(g,'consult','rest',{pick:g.week===6?1:0})
  const offer=guideFor(g)
  assert.match(offer.lead.text,/测试文档/)
  assert.equal(routeFor(g).route[1].name,'设计授权')
  const no=week(g,'consult','rest',{pick:1})
  assert.equal(guideFor(no).plan?.base.goals.length,0)
  assert.match(guideFor(no).lead.text,/已结束/)
  const signed=week(g,'consult','rest')
  assert.deepEqual(guideFor(signed).plan?.base.goals.map(v=>v.goal),[65,65,65])
  const after=week(no,'consult','rest')
  assert.equal(routeFor(after).step,2)
  assert.match(routeFor(after).route[1].note,/错过授权/)
})

test('trial and full players have different instructions at the same week 12 report',()=>{
  const r=read(playWeek({...reach(12),plan:[rest,rest]}))
  assert.equal(r.phase,'report')
  assert.match(guideFor(r,true).lead.text,/试玩小结.*带档继续/)
  assert.match(guideFor(r).lead.text,/踏查/)
  assert.equal(guideFor(r,true).lead.topic,'report')
})

test('station setup is manual, does not consume future inventory and stops asking once covered',()=>{
  const g=reach(23)
  const one=sail(g,{kind:'erect',id:'pier'})
  const two=sail(one,{kind:'erect',id:'reed'})
  assert.equal(guideFor(g).lead.site,'pier')
  assert.equal(guideFor(one).lead.site,'reed')
  assert.equal(guideFor(two).lead.action,'produce')
  const made=schedule(two,{id:'produce'})
  assert.equal(guideFor(made).lead.site,undefined)
  assert.match(guideFor(made).lead.text,/入库/)
  const next=week(two,'produce','rest')
  assert.equal(guideFor(next).lead.site,'pan')
  const done=sail(next,{kind:'erect',id:'pan'})
  assert.equal(guideFor(done).lead.reserve,0)
  const late={...two,week:32}
  assert.ok(!guideFor(late).lead.site)
  assert.match(guideFor(late).lead.text,/事务/)
  assert.equal(guideFor(late).lead.link?.to,'agenda')
  assert.doesNotMatch(guideFor(late).lead.text,/下周再建/)
  const current={...sail(done,{kind:'reserve',value:0}),week:27,shipped:95}
  assert.ok(coast(current))
  current.isles={...current.isles,stations:current.isles.stations.map(s=>({...s,recorded:40}))}
  assert.notEqual(guideFor(current).lead.link?.to,'chart')
})

test('the postgame uses the live ledger and four-week progress, including pausing and debt',()=>{
  const end=companyCase('plain')
  let g=continueCompany(end)
  assert.equal(guideFor(end).lead.id,'continue')
  assert.equal(routeFor(g).step,5)
  assert.match(guideFor(g).lead.text,/不用再排/)
  g=chooseTarget(g,'care')
  for(let n=0;n<4;n++){
    const before=JSON.stringify(g)
    const a=guideFor(g)
    assert.equal(a.plan,undefined)
    assert.match(a.lead.title,new RegExp(n+'/4'))
    assert.match(a.lead.text,/第 36 周末/)
    assert.equal(JSON.stringify(g),before)
    g=runCompanyWeek(g)
  }
  assert.equal(guideFor(g).lead.id,'futureLetter')
  assert.equal(guideFor(g).lead.link?.to,'markets')
  assert.equal(guideFor(chooseTarget(g,'skip')).lead.id,'future')
  const debt=structuredClone(g)
  debt.growth!.after!.cash=-200
  assert.equal(guideFor(debt).lead.id,'futureCash')
  assert.equal(debt.cash,end.cash)
})

test('every partner goal gives an action or explains why it cannot be met',()=>{
  const g=continueCompany(companyCase('public'))
  for(const k of ['listed','floor','stock','care'] as const){
    const s=chooseTarget(g,k,k==='stock'?'basalt':undefined)
    const goal=s.growth!.after!.goals!.active!
    assert.equal(goal.kind,k)
    const a=guideFor(s).lead
    assert.equal(a.id,'futureGoal-'+k)
    assert.match(a.text,({listed:/净额/,floor:/园区/,stock:/余货/,care:/维保/})[k])
    if(k==='floor')goal.maxFloors=goal.floors+1
    else if(k==='care')goal.negative=1
    else goal.fines=3
    assert.match(guideFor(s).lead.text,/无法达成/)
  }
})

// Follow only the instruction in the office, or the two-slot draft for
// optional activities. No consultant, prebuilt end state or autoplay.
for(const route of [0,1] as const)for(const challenge of [false,true]){
  test('32-week guide · contract '+route+' · challenge '+challenge,()=>{
    let g=read(start(challenge,12),{route})
    const phases=new Set<number>()
    for(let w=1;w<=32;w++){
      assert.equal(g.week,w)
      assert.equal(g.phase,'plan')
      phases.add(routeFor(g).step)
      for(let i=0;i<12;i++){
        const before=JSON.stringify(g)
        const {lead:a,plan}=guideFor(g)
        assert.equal(JSON.stringify(g),before)
        assert.ok(topics.includes(a.topic))
        assert.notEqual(a.notice,'manual')
        assert.ok(plan)
        assert.equal(agendaLock(g,plan.choice.plan),'')
        assert.ok(plan.choice.plan.length===2)
        assert.ok(plan.changesBooked||samePlan(g.plan,plan.choice.plan.slice(0,g.plan.length)))
        const order=a.site?{kind:'erect' as const,id:a.site}:a.mode?{kind:'mode' as const,value:a.mode}:
          a.reserve!==undefined?{kind:'reserve' as const,value:a.reserve}:undefined
        if(order){
          assert.equal(sailLock(g,order),'')
          g=sail(g,order)
        }else if(a.id==='clock')g=read(solveClock(shiftClock(g,-clockOffset(g))))
        else if(a.link?.to==='bridge'){
          const person=leads.find(person=>!reason(g,{id:'survey',person}))
          assert.ok(person)
          g=schedule(g,{id:'survey',person})
        }else if(a.action){
          assert.equal(plan.next?.id,a.action)
          assert.equal(reason(g,{id:a.action}),'')
          g=schedule(g,{id:a.action})
        }else if(plan.changesBooked||g.plan.length<2)g=adoptPlan(g,plan.choice.plan)
        else break
        assert.notEqual(i,11,'the same help must not trap the player')
      }
      assert.equal(g.plan.length,2)
      const r=read(playWeek(g))
      assert.equal(r.phase,'report')
      assert.notEqual(guideFor(r).lead.notice,'manual')
      assert.ok(r.cash>=0)
      if(w===8)assert.equal(r.tapeWeek,8)
      if(w===12)assert.ok(r.shipped>=contracts[r.route].goal&&r.yield>=contracts[r.route].yieldGoal)
      if(w===22)assert.ok(r.shipped>=deliveryGoal(g)&&r.company.quality>=certGoal(g))
      if(w===32)assert.ok(targetMet(r))
      g=read(nextWeek(r),{route})
    }
    assert.deepEqual([...phases],[0,1,2,3])
    assert.equal(routeFor(g).step,4)
    assert.equal(g.phase,'end')
    assert.ok(isGame(g))
  })
}
