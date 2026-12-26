import { committed, termsFor } from './market.ts'
import { loadPlans, returnPlans, turn, weeksKept } from './venture.ts'
import type { Game } from './model.ts'
import type { DealKind, Growth, LineResult, LoadPlan, Project, Renewal, ReturnPlan, Sku, Supply } from './venture.ts'

export const loadsName:Record<LoadPlan,string>={even:'均匀发货',front:'首周多交',back:'末周多交'}
export const offerName:Record<ReturnPlan,string>={steady:'常备单',rush:'加急单',repair:'修复单'}
export type Bid={deal:DealKind,loads?:LoadPlan,renewal?:Renewal}
export const sameSupply=(a:Supply,b:Supply)=>a.signed===b.signed&&a.kind===b.kind&&
  (a.loads??'even')===(b.loads??'even')&&a.renewal?.source===b.renewal?.source&&a.renewal?.plan===b.renewal?.plan

// Settlement rows already contain pilot pickups. Only fulfilled direct lots
// belong to the returning customer, including on a day both trucks arrive.
export function shippedRows(b:Growth,id:Sku,deal:Supply){
  return b.history.flatMap(close=>{
    const row=close.lines.find(r=>r.id===id&&r.supply&&sameSupply(r.supply,deal))
    return row?[{week:close.week,...committed(row)}]:[]
  })
}
export function shipmentBook(b:Growth,id:Sku,deal:Supply){
  const terms=termsFor(id,deal)
  const rows=shippedRows(b,id,deal)
  let sent=0,owed=0,fine=0
  for(const row of rows){sent+=row.direct;owed+=row.quota;fine+=row.fine}
  const complete=rows.length===terms.span&&rows.every((r,i)=>r.week===deal.signed+i)
  return {terms,deal,rows,sent,owed,fine,complete,revenue:sent*terms.rate}
}
export function lastDelivery(b:Growth,id:Sku,week:number){
  // Only the most recently completed contract can be renewed. A newer launch,
  // an assignment of the business or a partial history cannot create an offer.
  for(let i=b.history.length-1;i>=0;i--){
    const r=b.history[i]
    if(r.week>=week)continue
    if(r.week<week-2)return
    const s=r.lines.find(x=>x.id===id)?.supply
    if(!s)continue
    if(termsFor(id,s).until!==r.week)return
    const receipt=shipmentBook(b,id,s)
    if(!receipt.complete)return
    const plans:ReturnPlan[]=receipt.fine?['repair']:['steady','rush']
    return {...receipt,plans,expires:r.week+2}
  }
}
export type Visit=NonNullable<ReturnType<typeof lastDelivery>>
export function visitFor(b:Growth,p:Project,week:number){
  if(p.supply||p.paused||!p.edition)return
  const visit=lastDelivery(b,p.id,week)
  if(visit&&visit.deal.signed>=p.started&&(!b.after?.reorganized||b.after.reorganized<visit.deal.signed))return visit
}
export function dispatchNotice(g:Game){
  const b=g.growth
  if(!b)return
  const week=turn(g)
  const soon=b.projects.filter(p=>p.supply).sort((a,b)=>termsFor(a.id,a.supply!).until-termsFor(b.id,b.supply!).until)
  const visits=b.projects.flatMap(p=>{
    const visit=visitFor(b,p,week)
    return visit?[{id:p.id,visit}]:[]
  }).sort((a,b)=>a.visit.expires-b.visit.expires)
  return {visits,soon}
}
export function signable(b:Growth,p:Project,week:number,bid:Bid){
  if(bid.loads!==undefined&&!loadPlans.includes(bid.loads))return '请选择交付节奏'
  const request=bid.renewal
  if(request===undefined)return ''
  const v=visitFor(b,p,week)
  if(!request||!v||v.deal.kind!==bid.deal||v.deal.signed!==request.source||!v.plans.includes(request.plan))
    return '回访已过期或条件有变，请重新询价'
  return ''
}
export function signature(bid:Bid,week:number):Supply{
  const s:Supply={kind:bid.deal,signed:week}
  if(bid.loads&&bid.loads!=='even')s.loads=bid.loads
  if(bid.renewal)s.renewal={source:bid.renewal.source,plan:bid.renewal.plan}
  return s
}

export function validDispatch(b:Growth){
  const first=b.history[0]?.week
  const check=(p:Project|LineResult)=>{
    const s=p.supply
    if(!s)return true
    if(s.loads!==undefined&&!loadPlans.includes(s.loads))return false
    const q=s.renewal
    if(q===undefined)return true
    if(!q||typeof q!=='object'||!returnPlans.includes(q.plan)||!Number.isSafeInteger(q.source)||
      q.source<4||s.signed-q.source<2||s.signed-q.source>4||'started' in p&&p.started>q.source)return false
    if(first===undefined||q.source<first)return first!==undefined&&b.history.length===weeksKept
    const last=lastDelivery(b,p.id,s.signed)
    return !!last&&last.deal.signed===q.source&&last.deal.kind===s.kind&&last.plans.includes(q.plan)
  }
  for(const r of b.history)for(const l of r.lines){
    const deal=l.supply
    if(!check(l)||l.leg!==(deal?.loads?r.week-deal.signed:undefined))return false
    if(deal&&(deal.loads||deal.renewal)&&r.week>deal.signed&&r.week>first!){
      const before=b.history.find(c=>c.week===r.week-1)?.lines.find(line=>line.id===l.id)?.supply
      if(!before||!sameSupply(before,deal))return false
    }
  }
  if(!b.projects.every(check))return false
  const end=b.history.at(-1)
  // The last receipt is an independent copy of any open commitment.
  // Reorganisation is the only action that can transfer a live contract.
  if(end&&b.after?.reorganized!==end.week+1)for(const line of end.lines){
    const s=line.supply
    if(!s||!s.loads&&!s.renewal||termsFor(line.id,s).until<=end.week)continue
    const held=b.projects.find(p=>p.id===line.id)?.supply
    if(!held||!sameSupply(held,s))return false
  }
  for(const p of b.projects){
    const s=p.supply
    if(!s||!s.loads&&!s.renewal)continue
    if(!end||s.signed>end.week)continue
    const copy=end.lines.find(l=>l.id===p.id)?.supply
    if(!copy||!sameSupply(copy,s))return false
  }
  return true
}
