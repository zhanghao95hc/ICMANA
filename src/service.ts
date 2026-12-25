import {acceptedResult} from './exhibit.ts'
import { pct } from './model.ts'
import type { Game, Report, Route, Snapshot } from './model.ts'
import { expert, hired, workingLine } from './enterprise.ts'

// A deadline freezes acceptance, not the physical inventory. Products retain
// their own quote and lots. Late orders can never qualify a different device.
export type Line='tide'|'rail'
export const policies=['license','supply','care'] as const
export type Policy=typeof policies[number]
export const policyName={license:'授权托管',supply:'续交旧单',care:'现场维保'}
export const productInfo={
  tide:{name:'微澜 01',week:12,place:'临津港',upgrade:'低噪前端',effect:'后续每次量产多投 6 组晶圆'},
  rail:{name:'回响 02',week:22,place:'栖川桥',upgrade:'同步采样',effect:'至少两站运行时每周多合成 3 段录音'}
} as const
export type Product={
  line:Line,result:string,route?:Route,shipped:number,stock:number,orders:number,
  rate:number,policy:Policy,late:number,visits:number,earned:number,
  upgrade?:number,lot?:number
}
export const getProduct=(g:Game,line:Line)=>g.products?.find(p=>p.line===line)
export const upgraded=(g:Game,line:Line)=>!!getProduct(g,line)?.upgrade
export const qualified=(p:Product)=>acceptedResult(p.result)
export function handover(g:Game,line:Line,result:string,source:Snapshot=g,route?:Route){
  if(getProduct(g,line))return
  const product:Product={line,result,route,shipped:source.shipped,stock:source.stock,orders:source.orders,
    rate:line==='tide'?source.yield:g.company.quality,policy:'license',late:0,visits:0,earned:0}
  if(source===g&&line==='tide')product.orders+=g.company.reserved
  if(canSupply(product)&&product.orders&&product.stock)product.policy='supply'
  g.products??=[]
  g.products.push(product)
}
export const canSupply=(p:Product)=>!['另一条航线','搁浅的样片'].includes(p.result)
export const lifetimeSales=(g:Game)=>g.shipped+(g.products??[]).reduce((s,p)=>s+p.shipped+p.late,0)
// Contract counters start at zero for every device. Record only new
// make-up shipments on the weekly report so the company graph can count
// them without letting them qualify the current contract.
export const weekShipments=(r:Report)=>Math.max(0,r.after.shipped-r.before.shipped)+(r.oldOrdersFilled??0)
export function oldOrdersThisWeek(g:Game){
  if(!g.products?.length)return 0
  const total=g.products.reduce((sum,p)=>sum+p.late,0)
  return total-g.reports.reduce((sum,r)=>sum+(r.oldOrdersFilled??0),0)
}
export const serviceTotals=(g:Game)=>(g.products??[]).reduce((s,p)=>({earned:s.earned+p.earned,visits:s.visits+p.visits}),{earned:0,visits:0})
export function policyForecast(g:Game,p:Product,policy=p.policy){
  const line=productInfo[p.line].name
  const upgrade=Number(!!p.upgrade)
  if(policy==='supply'){
    const sold=canSupply(p)?Math.min(p.orders,p.stock,workingLine(g)?18:hired(g,'du')?15:12):0
    const cash=Math.floor(sold*(p.route==='ocean'?16:12)*(g.ledger?7:10)/100)
    return {cash,sold,used:sold,rep:0,morale:0,detail:sold?'补交 '+sold+' 批 · 周末实收 '+cash+' 万':!canSupply(p)?'尚未投产':!p.orders?'旧单已清':'需要补货',line}
  }
  if(policy==='care'){
    if(!canSupply(p))return {cash:0,sold:0,used:0,rep:0,morale:0,line,detail:'没有在役机组'}
    const pro=hired(g,'cheng')
    const used=Math.min(p.stock,1)
    const cash=3+Number(qualified(p))+Number(pro)+upgrade+(expert(g,'cheng')?3:0)-(used?0:3)
    const morale=pro?0:-2
    return {cash,sold:0,used,rep:1,morale,line,detail:(used?'用 1 批备件':'外采 −3 万')+' · 口碑 +1'+(expert(g,'cheng')?' · 巡检 +3 万':'')+(pro?'':' · 士气 −2')}
  }
  const cash=(qualified(p)||p.result==='另一条航线'?2:p.shipped?1:0)+upgrade
  return {cash,sold:0,used:0,rep:0,morale:0,line,detail:cash?'每周收取 '+cash+' 万，不消耗库存':'保留设计，暂无授权费'}
}
export const serviceIncome=(g:Game)=>(g.products??[]).reduce((s,p)=>s+policyForecast(g,p).cash,0)
export function settleService(g:Game){
  for(const p of g.products??[]){
    const q=policyForecast(g,p)
    g.cash+=q.cash
    g.morale=pct(g.morale+q.morale)
    g.rep=pct(g.rep+q.rep)
    p.earned+=q.cash
    p.stock-=q.used
    p.orders-=q.sold
    p.late+=q.sold
    if(p.policy==='care')p.visits++
    const fallback=p.policy==='supply'&&(!p.stock||!p.orders)
    if(q.cash||p.policy!=='license')g.entries.push(q.line+' · '+policyName[p.policy]+'　'+q.detail+
      (p.policy==='care'?' · 净收 '+q.cash+' 万':'')+(fallback?' · 下周转托管':''))
    if(fallback)p.policy='license'
  }
}
export function changePolicy(g:Game,line:Line,policy:Policy):Game{
  const p=getProduct(g,line)
  if(g.phase!=='plan'||!p||p.policy===policy||!policies.includes(policy))return g
  if(policy==='supply'&&!policyForecast(g,p,policy).sold||policy==='care'&&!canSupply(p))return g
  return {...g,products:g.products!.map(row=>row===p?{...p,policy}:row)}
}
// A historical save may predate the unified ledger. Reconstruct only receipts
// for which a real report exists. Do not mint back pay, deposits or lots twice.
export function importReceipts(g:Game){
  if(g.products!==undefined)return
  for(const line of ['tide','rail'] as const){
    const week=productInfo[line].week
    const source=g.reports.find(r=>r.week===week)?.after
    const result=line==='tide'?g.company.initialEnding:g.isles?.previous
    if(week<g.week&&source&&result)handover(g,line,result,source)
  }
}
export function validProducts(g:Game){
  if(g.products===undefined)return true
  if(!Array.isArray(g.products)||!g.products.length||g.products.length>2)return false
  let last=0
  for(const row of g.products){
    if(!row||!['tide','rail'].includes(row.line))return false
    const at=productInfo[row.line].week
    const report=g.reports.find(r=>r.week===at)
    const result=row.line==='tide'?g.company.initialEnding:g.isles?.previous
    if(!report||!result||result!==row.result||at>=g.week||last>=at)return false
    if(row.route!==undefined&&row.route!=='harbor'&&row.route!=='ocean')return false
    if(!policies.includes(row.policy)||row.policy!=='license'&&!canSupply(row))return false
    if([row.earned,row.shipped,row.late,row.orders,row.stock,row.rate,row.visits].some(x=>!Number.isInteger(x)||x<0||x>100000))return false
    const elapsed=g.week-at
    if(row.rate>100||row.visits>elapsed||row.late>18*(elapsed-row.visits)||row.earned>28*elapsed)return false
    if(row.shipped!==report.after.shipped||row.line==='tide'&&row.rate!==report.after.yield)return false
    if(row.stock+row.late>report.after.stock+(row.lot?21*elapsed:0))return false
    if(row.policy==='supply'&&(!row.orders||!row.stock))return false
    if(!canSupply(row)&&(row.visits||row.late||row.lot))return false
    if([row.lot,row.upgrade].some(x=>x!==undefined&&(!Number.isInteger(x)||x<=at||x>g.week)))return false
    last=at
  }
  return (['tide','rail'] as const).every(line=>{
    const at=productInfo[line].week
    const outcome=line==='tide'?g.company.initialEnding:g.isles?.previous
    return !(at<g.week&&outcome&&g.reports.some(r=>r.week===at))||!!getProduct(g,line)
  })
}
