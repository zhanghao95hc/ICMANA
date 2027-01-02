import type {Action,Game} from './model.ts'
import {agendaLock,choices} from './agenda.ts'
import {remaining} from './enterprise.ts'
import {booked,callAt,coverage} from './relay.ts'
import {forecastCash,tapeCost} from './rules.ts'
import {propose} from './advisor.ts'

// This is a constrained alternative to the main plan. Never displace a
// booked half-day, assume a future advance or spend the tape-out reserve.
export function matchPlan(g:Game){
  const job=callAt(g)
  if(!job||g.plan.length===2||g.growth?.after||g.phase!=='plan')return
  const row=booked(g)
  if(row?row.mask!==undefined:!remaining(g))return
  const preferred=propose(g).plan
  const options=choices(g).flat()
  let best:{plan:Action[],score:number,cash:number}|undefined
  for(const a of g.plan.length?[g.plan[0]]:options){
    for(const b of options){
      const plan=[a,b]
      if(coverage(job.pair,plan)!==3||agendaLock(g,plan))continue
      const f=forecastCash({...g,plan})
      const cash=f.amount-f.relay+job.rate*2
      if(f.amount-f.relay<(!g.tapeWeek&&g.week<=10?tapeCost(g):0))continue
      const same=plan.reduce((n,v,i)=>n+Number(preferred[i]?.id===v.id&&preferred[i]?.person===v.person),0)
      const score=same*100+Number(a.id!==b.id)*20+Math.min(15,cash/50)
      if(!best||score>best.score)best={plan,cash,score}
    }
  }
  return best
}