import {committed} from './market.ts'
import type {Close,LineResult,Sku} from './venture.ts'

// Extra silicon closes the first gap only. Contractual deliveries and
// factory pickup are already included in both demand and capacity.
export const shortfall=(r:LineResult)=>Math.max(0,Math.min(r.demand,r.cap)-r.sold)
export const unreachable=(r:LineResult)=>Math.max(0,r.demand-r.cap)
export const horizon=4
export const measures=['receipts','direct','fixed','short','channel','fines','waste','stock','fab'] as const
export type Reading=Record<typeof measures[number],number>
export type Benchmark={week:number,products:Sku[],expected:Reading[],actual:Reading[]}
export function measure(r:Close):Reading{
  const v={receipts:r.receipts,direct:r.direct,fixed:r.wages+r.rent+r.filing,short:0,channel:0,fines:0,waste:0,stock:0,fab:0}
  for(const l of r.lines){
    v.short+=shortfall(l)
    v.channel+=unreachable(l)
    v.fines+=committed(l).fine
    v.waste+=l.wafer?.waste??0
    v.stock+=l.stock
    v.fab+=l.wafer?.fee??0
  }
  return v
}
export const operating=(r:Reading)=>r.receipts-r.direct-r.fixed
export function aggregate(list:Reading[]):Reading{
  const total:Reading={receipts:0,direct:0,fixed:0,short:0,channel:0,fines:0,waste:0,stock:0,fab:0}
  for(const row of list)for(const key of measures)total[key]=key==='stock'?row.stock:total[key]+row[key]
  return total
}
export function recordActual(mark:Benchmark,r:Close){
  if(r.week!==mark.week+mark.actual.length||mark.actual.length>=horizon)return
  mark.actual.push(measure(r))
}
