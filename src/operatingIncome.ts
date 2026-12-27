import type { Game, Report } from './model.ts'
import type { Growth } from './venture.ts'

// Only payments that have actually posted. Earlier versions had no totals
// for ancillary fees; accept their specific receipts, never a general '+ cash'
// line (which could be a loan, advance, expense reversal or forecast).
function receipt(row:string,pattern:RegExp){
  const amount=Number(pattern.exec(row)?.[1])
  return Number.isSafeInteger(amount)&&amount>0&&amount<1e7?amount:0
}
function deskFees(row:string){
  return receipt(row,/^(?:晶圆修复 · .+　授权转让|校时验收　资金|.+调谐　服务费) \+(\d+) 万/)
}
function priorFees(entries:string[]){
  return entries.reduce((sum,row)=>sum+(
    deskFees(row)||
    receipt(row,/^(?:技术外包|客户路演|桥梁试装)　资金\+(\d+)万/)||
    receipt(row,/^(?:.+ 签约　服务费|折青群岛 · .+ · 服务费|港口灯会　.+ · 合作费|结对试作 · .+　[^·]+) \+(\d+) 万/)||
    receipt(row,/^(?:微澜 01|回响 02) · (?:授权托管　每周收取|续交旧单　.+ · 周末实收|现场维保　.+ · 净收) (\d+) 万/)
  ),0)
}

export const deskReceipts=(g:Game)=>g.takings??g.entries.reduce((sum,row)=>sum+deskFees(row),0)
export function deskPayment(g:Game,amount:number){
  if(amount>0)g.takings=deskReceipts(g)+amount
}
export function postFee(g:Game,amount:number){
  // An in-flight legacy week keeps using the legacy record until its recap.
  if(g.budget?.fees!==undefined&&amount>0)g.budget.fees+=amount
}
export function weeklyReceipts(r:Report){
  const fees=r.budget?.fees??priorFees(r.entries)
  if(r.budget)return fees+r.budget.received!+(r.budget.job??0)
  return fees+r.entries.reduce((sum,row)=>sum+(
    receipt(row,/^周末交付　\d+ 批，回款 (\d+) 万/)||
    receipt(row,/^周末交付 · .+ · 实收 (\d+) 万/)||
    receipt(row,/^上周尾款到账　\+(\d+) 万/)||
    receipt(row,/^委托完成 · .+　到账 (\d+) 万/)
  ),0)
}

// Core operations after delivery finance the original offices first. Store
// the available surplus before the rolling 12-week history drops a row.
export const continuedFees=(b:Growth)=>b.after?.corePaid??b.history.reduce((s,r)=>s+(r.week>32?r.core:0),0)
export function operatingIncome(g:Game){
  const b=g.growth,last=b?.history.at(-1)
  const settled=g.reports.at(-1)?.week??0
  const pending=!b?.after&&last&&last.week>settled?last.receipts:0
  const projects=(b?.receipts??0)-pending
  const orders=g.reports.reduce((sum,r)=>sum+weeklyReceipts(r),0)
  const ongoing=b?.after?continuedFees(b):0
  return {orders,projects,ongoing,total:orders+projects+ongoing}
}
