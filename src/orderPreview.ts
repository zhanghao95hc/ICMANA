import { trajectory } from './projection.ts'
import { channelsFor, termsFor } from './market.ts'
import type { Bid } from './delivery.ts'
import { sameSupply, shipmentBook, signature } from './delivery.ts'
import type { Game } from './model.ts'
import type { Project, Supply } from './venture.ts'
import { turn } from './venture.ts'

// Compare with ordinary retail over the very same weeks. The forecast keeps
// this Monday's choices but does not predict story, staff or pricing decisions.
function view(g:Game,id:Project['id'],supply?:Supply){
  const b=g.growth!
  return trajectory({...g,growth:{...b,projects:b.projects.map(p=>p.id===id?{...p,supply}:p)}})
}
export function compareSchedules(g:Game,p:Project,bid:Bid){
  const baseline=view(g,p.id)
  const simulate=(loads:NonNullable<Supply['loads']>)=>evaluate(g,p,signature({...bid,loads},turn(g)),baseline)
  return {even:simulate('even'),front:simulate('front'),back:simulate('back')}
}
export function orderPreview(g:Game,p:Project,deal:Supply){
  return evaluate(g,p,deal,p.supply?undefined:view(g,p.id))
}
function evaluate(g:Game,p:Project,deal:Supply,baseline?:ReturnType<typeof trajectory>){
  const book=shipmentBook(g.growth!,p.id,deal)
  const trial=view(g,p.id,deal)
  const rows=trial.rows.flatMap(({r},i)=>{
    const l=r.lines.find(x=>x.id===p.id)
    if(!l?.supply||!sameSupply(l.supply,deal))return []
    const {deal:d,spot,retail}=channelsFor(l)
    return [{week:r.week,quota:d.quota,direct:d.direct,fine:d.fine,stock:l.stock,
      trial:d.trial,spot,retail,revenue:d.revenue,made:l.made,
      net:r.net,delta:baseline?r.net-baseline.rows[i].r.net:0}]
  })
  return {
    book,rows,
    threat:rows.find(x=>x.fine>0),
    paid:rows.reduce((n,row)=>n+row.revenue,book.revenue),
    fines:rows.reduce((n,row)=>n+row.fine,book.fine),
    change:rows.reduce((n,row)=>n+row.delta,0),
    past:book.rows.length,
    remaining:termsFor(p.id,deal).until-turn(g)+1
  }
}
export type Dispatch=ReturnType<typeof orderPreview>
