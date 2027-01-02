import {channelsFor} from './market.ts'
import {skus} from './venture.ts'
import type {Close,Growth,Sku} from './venture.ts'

// A quote is a receipt, not an order. It never makes any future delivery,
// allocates a slot or adds funds. Each manual revision replaces this week only.
type Entry={id:Sku,price:number,wanted:number,retail:number,contracts:number,cost:number}
export type Estimate={week:number,lines:Entry[],fixed:number}
export function receipt(r:Close):Estimate{
  const lines=r.lines.map(l=>{
    const parts=channelsFor(l)
    return {id:l.id,price:l.price,wanted:parts.needed,retail:parts.retail,contracts:l.receipts-parts.retailCash,cost:l.cost}
  })
  return {week:r.week,lines,fixed:r.rent+r.wages+r.filing}
}
export function rememberForecast(b:Growth,r:Close){
  b.estimates=[...(b.estimates??[]).filter(q=>q.week<r.week).slice(-3),receipt(r)]
}
const whole=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1e8
export function validEstimates(b:Growth,week:number){
  const list=b.estimates
  return list===undefined||Array.isArray(list)&&list.length<=4&&list.every((p,i)=>p&&
    whole(p.week)&&p.week<=(week)&&p.week>(list[i-1]?.week??0)&&whole(p.fixed)&&Array.isArray(p.lines)&&
    p.lines.length<=skus.length&&p.lines.every(l=>l&&skus.includes(l.id)&&whole(l.price)&&l.price<=999&&
       whole(l.retail)&&whole(l.wanted)&&l.retail<=l.wanted&&whole(l.contracts)&&whole(l.cost))&&
    p.lines.length===new Set(p.lines.map(l=>l.id)).size)
}
export function earnings(r:Estimate){
  return r.lines.reduce((a,l)=>a+l.retail*l.price+l.contracts-l.cost,-r.fixed)
}
export function reconcile(p:Estimate,current:Close){
  const now=receipt(current)
  let price=0,demand=0,supply=0,direct=0,cost=0
  // First reprice last week's sales. Additional requests and unfilled
  // requests are valued at the new price. Flat-price deliveries are separate.
  for(const id of skus){
    const a=p.lines.find(l=>l.id===id),b=now.lines.find(l=>l.id===id)
    if(!a&&!b)continue
    const rate=b?.price??a!.price
    const wanted=(b?.wanted??0)-(a?.wanted??0)
    const sold=(b?.retail??0)-(a?.retail??0)
    price+=(a?.retail??0)*(rate-(a?.price??0))
    demand+=wanted*rate
    supply+=(sold-wanted)*rate
    direct+=(b?.contracts??0)-(a?.contracts??0)
    cost+=(a?.cost??0)-(b?.cost??0)
  }
  const rows=[
    {label:'零售单价',amount:price},{label:'零售询价',amount:demand},{label:'供货与渠道',amount:supply},
    {label:'长单、试单和现货',amount:direct},{label:'直接成本',amount:cost},{label:'工资、租金与披露',amount:p.fixed-now.fixed}
  ]
  const previous=earnings(p)
  return {rows,net:current.net,previous,delta:current.net-previous,
    main:rows.filter(row=>row.amount).sort((a,b)=>Math.abs(b.amount)-Math.abs(a.amount))[0]}
}
