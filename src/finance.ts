import { contracts, campaignWeeks } from './model.ts'
import type { Game } from './model.ts'
import { hired } from './enterprise.ts'

export type Payment='term'|'spot'
export type Ledger={mode:Payment,due:number}
export const newLedger=():Ledger=>({mode:'term',due:0})
const cycle=[
  {label:'平稳',rate:50},
  {label:'加急',rate:40},
  {label:'宽松',rate:60},
  {label:'平稳',rate:50}
] as const
export function market(g:Game,week=g.week){
  const entry=cycle[(week-1)%4]
  const buyer=hired(g,'du')?5:0
  const brand=g.company.brand>=40?5:0
  return {...entry,buyer,brand,margin:entry.rate+buyer+brand}
}
// Gross invoice, subcontracting, working capital and collection are displayed
// separately. Use integer ten-thousands throughout, with one rounding per invoice.
export function payment(g:Game,ships:number,mode=g.ledger?.mode){
  const gross=ships*contracts[g.route].price
  const closing=g.week===campaignWeeks
  const funds=g.ledger
  const carried=funds?.due??0
  const net=funds?Math.floor(gross*market(g).margin/100):gross
  const discount=funds&&mode==='spot'&&!closing?Math.ceil(net*.16):0
  const due=funds&&mode==='term'&&!closing?Math.floor(net*.6):0
  const current=net-due-discount
  return {gross,net,carried,closing,discount,due,current,cash:current+carried,cost:gross-net}
}
export function collect(g:Game,ships:number){
  const p=payment(g,ships)
  if(g.ledger){
    g.ledger.due=p.due
    if(p.carried)g.entries.push('上周尾款到账　+'+p.carried+' 万')
    if(ships)g.entries.push('周末交付 · '+ships+' 批　合同额 '+p.gross+' 万 · 封测与物流 −'+p.cost+' 万'+
      (p.discount?' · 贴现 −'+p.discount+' 万':'')+' · 实收 '+p.current+' 万'+(p.due?' · 下周收 '+p.due+' 万':p.closing?' · 全部结清':''))
  }else if(ships)g.entries.push('周末交付　'+ships+' 批，回款 '+p.cash+' 万')
  g.cash+=p.cash
}
export function choosePayment(g:Game,mode:Payment):Game{
  if(!g.ledger||!g.tapeWeek||g.phase!=='plan'||g.week===campaignWeeks||g.ledger.mode===mode||!['term','spot'].includes(mode))return g
  return {...g,ledger:{...g.ledger,mode}}
}
export function ledgerOK(g:Game){
  if(g.ledger===undefined)return true
  const l=g.ledger
  if(!l||!['term','spot'].includes(l.mode)||!Number.isSafeInteger(l.due)||l.due<0||l.due>100000)return false
  if(!g.tapeWeek&&l.due)return false
  if((g.phase==='report'||g.phase==='end')&&g.week===campaignWeeks&&l.due)return false
  return true
}
