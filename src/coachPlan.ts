import {agendaLock,comparePlan,samePlan,suggest} from './agenda.ts'
import type {Comparison} from './agenda.ts'
import {objective} from './coast.ts'
import {nextStation} from './coastPlan.ts'
import {certGoal,deliveryGoal} from './enterprise.ts'
import {coast,contracts,labStats,sequel} from './model.ts'
import type {Action,ActionId,Game} from './model.ts'
import {forecastCash,licenseWindow,plannedEffect,preview,reason,scheduleLabel} from './rules.ts'

// This entry opens a new, uncommitted sheet. It never replaces a draft under
// an open help window or stores a second version of the player's schedule.
export const coachDraftPage=-3
export const planWords=(list:Action[])=>list.map(scheduleLabel).join(' → ')
const room=(c:Comparison)=>c.tape?.balance??c.closing.cash
const passes=(c:Comparison)=>c.ready&&room(c)>=0

// Prioritise a real bottleneck. For example, 21 open orders cannot cover
// 24 missing deliveries, even with enough chips to ship all 21 this Friday.
function firstChoice(g:Game,c:Comparison){
  const staged=preview(g)
  const suggestions:ActionId[]=[]
  const safeIncome:ActionId[]=['pitch','consult']
  const income=(id:ActionId)=>plannedEffect(staged,{id}).cash??0
  safeIncome.sort((a,b)=>income(b)-income(a))
  const nearTape=!!c.tape&&g.week>=7
  const cash=c.closing.cash
  const need=nearTape?c.tape!.cost:0
  const site=nextStation(g)
  const shortOfParts=site&&g.week<32&&staged.stock<site.parts
  const goal=coast(g)?objective(g).ship:sequel(g)?deliveryGoal(g):contracts[g.route].goal
  if(cash<need)suggestions.push(...safeIncome)
  if(!g.tapeWeek){
    if(g.week===1)suggestions.push(staged.design<30?'design':'layout')
    if(g.week===2&&c.goals[2].next<c.goals[2].goal&&!g.plan.some(a=>a.id==='verify'))suggestions.push('verify')
    const missing=c.goals.map((v,i)=>({id:labStats[i],gap:v.goal-v.next})).filter(v=>v.gap>0).sort((a,b)=>b.gap-a.gap)
    if(missing.length===3&&missing.every(m=>m.gap>=12))suggestions.push('review')
    if(missing[0]?.id==='layout'&&staged.design<30)suggestions.push('design')
    for(const m of missing)suggestions.push(m.id)
  }else{
    if(shortOfParts)suggestions.push('produce')
    if(sequel(g)&&c.closing.company.quality<certGoal(g))suggestions.push('harden','fieldTest')
    if(!coast(g)&&!sequel(g)&&c.closing.yield<contracts[g.route].yieldGoal)suggestions.push('trim')
    if(c.closing.shipped<goal){
      if(g.plan.length===1&&c.closing.orders>0&&!c.closing.stock)suggestions.push('produce','screen')
      if(c.closing.orders<goal-c.closing.shipped)suggestions.push('order')
      if(c.closing.orders>0||staged.stock<goal-g.shipped)suggestions.push('produce','screen')
    }
  }
  if(staged.morale<70)suggestions.push('rest')
  suggestions.push(...safeIncome,'rest')
  for(const id of suggestions){
    const a={id}
    if(reason(g,a))continue
    const next=forecastCash({...g,plan:[...g.plan,a]}).amount
    if(next>=need||next>cash)return a
  }
  return {id:'rest'} as Action
}

function complete(g:Game,base:Comparison){
  const plan=[...g.plan]
  let state=base
  while(plan.length<2){
    const a=firstChoice({...g,plan},state)
    plan.push(a)
    state=comparePlan(g,plan)
  }
  return state
}

// Only search at an actual deadline, and only if the simple plan misses.
// Free-time activities, irreversible management decisions and story choices
// never enter the comparison. Preserve a booked half-week whenever possible.
function atDeadline(g:Game,c:Comparison,normal:Comparison){
  if(c.clock.left||passes(normal)||!c.goals.length||licenseWindow(g)?.state==='closed')return
  if(coast(g)&&c.goals.some(k=>k.name!=='外售'&&k.next<k.goal))return
  const pool:ActionId[]=g.tapeWeek?[
    ...(sequel(g)?['harden','fieldTest'] as const:[]),'trim','produce','screen','order','pitch','consult','rest'
  ]:['design','layout','verify','review','overtime','pitch','consult','rest']
  const options=pool.map(id=>({id}))
  const pairs:Action[][]=[]
  if(g.plan.length)for(const a of options){
    pairs.push([g.plan[0],a])
    if(g.plan[1])pairs.push([a,g.plan[1]])
  }
  for(const a of options)for(const b of options)pairs.push([a,b])
  for(const pair of pairs){
    if(samePlan(pair,normal.plan)||agendaLock(g,pair))continue
    const test=comparePlan(g,pair)
    if(passes(test))return test
  }
}

export function lessonPlan(g:Game){
  const base=comparePlan(g,g.plan)
  const cashRisk=base.closing.cash<0
  const saving=!!base.tape&&g.week>=7&&base.tape.balance<0
  const suggested=complete(g,base)
  const deadline=atDeadline(g,base,suggested)
  let choice=deadline??suggested
  // If the player's remaining slot cannot cover payroll, compare the same
  // cash template the player can inspect by hand. Do not claim it always works.
  const required=base.tape&&g.week>=7?base.tape.cost:0
  if(!deadline&&choice.closing.cash<required){
    const keep=comparePlan(g,suggest(g,'cash'))
    if(keep.closing.cash>choice.closing.cash)choice=keep
    if(g.plan.length&&choice.closing.cash<required){
      const replace=comparePlan(g,suggest(g,'cash',[]))
      if(replace.closing.cash>choice.closing.cash)choice=replace
    }
  }
  const changesBooked=!samePlan(g.plan,choice.plan.slice(0,g.plan.length))
  const next=changesBooked?undefined:choice.plan[g.plan.length]
  return {base,choice,changesBooked,next,cashRisk,saving,deadline:!!deadline,
    missed:!base.clock.left&&!passes(choice)&&!!base.goals.length}
}
export type LessonPlan=ReturnType<typeof lessonPlan>
