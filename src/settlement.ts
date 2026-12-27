import {deskReceipts} from './operatingIncome.ts'
import type {Game,Report} from './model.ts'
import { forecastCash, preview } from './rules.ts'

// The amount the player saw when pressing 'advance' belongs to this week.
// Never rebuild it from the latest prices, team or remaining inventory.
export type Budget = {
  start:number, scheduled:number, balance:number, ships:number, sales:number,
  choices:{label:string,amount:number}[],
  fees?:number, shipped?:number, received?:number, tape?:number, job?:number, credit?:number
}

export function budgetAtCommit(g:Game):Budget {
  const f=forecastCash(g)
  return {fees:deskReceipts(g),start:g.cash,scheduled:preview(g).cash-g.cash,balance:f.amount,ships:f.ships,sales:f.sales,choices:[]}
}

export function compareCash(r:Report){
  const b=r.budget
  if(!b)return
  const changes:{label:string,amount:number}[]=[...b.choices]
  const add=(label:string,amount:number)=>{if(amount)changes.push({label,amount})}
  const diff=r.after.cash-b.balance
  add('外售回款 · '+b.ships+' → '+(b.shipped??0)+' 批',(b.received??0)-b.sales)
  add('签字流片',b.tape??0)
  add('委托验收',b.job??0)
  add('紧急周转',b.credit??0)
  add('经营变化 · 日程、部门与现场服务',diff-changes.reduce((sum,item)=>sum+item.amount,0))
  return {prepared:b.start-r.before.cash, operating:b.balance-b.start-b.scheduled, diff, changes}
}

const amount=(n:unknown)=>Number.isSafeInteger(n)&&Math.abs(n as number)<1e7
export function budgetValid(v:unknown,final=false){
  if(v===undefined)return true
  const b=v as Budget
  if(!b||typeof b!=='object'||Array.isArray(b)||![b.start,b.scheduled,b.balance,b.ships,b.sales].every(amount)
    ||b.ships<0||b.sales<0||!Array.isArray(b.choices)||b.choices.length>32)return false
  if(!b.choices.every(c=>c&&amount(c.amount)&&typeof c.label==='string'&&c.label.length<=800))return false
  if([b.fees,b.job,b.credit,b.shipped,b.received].some(n=>n!==undefined&&(!amount(n)||n<0)))return false
  if(b.tape!==undefined&&(!amount(b.tape)||b.tape>=0))return false
  return (b.shipped===undefined)===(b.received===undefined)&&(!final||b.received!==undefined)
}
