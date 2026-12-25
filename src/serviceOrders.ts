import { built, expert, hired, remaining, workingLine } from './enterprise.ts'
import type { Game } from './model.ts'
import { availablePlan } from './rules.ts'
import { canSupply, getProduct, productInfo } from './service.ts'
import type { Line, Product } from './service.ts'
export type Investment='upgrade'|'lot'
export function investment(g:Game,p:Product,type:Investment){
  const upgrade=type==='upgrade'
  const use=upgrade?Math.min(p.stock,4):0
  const cost=upgrade?38-use*3-(built(g,'chamber')?6:0):14-(hired(g,'du')?3:0)-(expert(g,'du')?4:0)
  const reason=g.phase!=='plan'?'请回到工作室':upgrade&&p.upgrade?'已完成改版':
    !upgrade&&(!canSupply(p)?'旧型号尚未投产':p.lot===g.week?'本周已补货':!p.orders&&p.stock>=12?'备件充足':'')||
    (!remaining(g)?'事务已用完':g.cash<cost?'资金不足':availablePlan({...g,cash:g.cash-cost}).length!==g.plan.length?'为日程预留资金':'')
  return {cost,use,reason,units:workingLine(g)?21:16}
}
export function invest(g:Game,line:Line,type:Investment):Game{
  const row=getProduct(g,line)
  if(!row||!['upgrade','lot'].includes(type))return g
  const q=investment(g,row,type)
  if(q.reason)return g
  const n=structuredClone(g),p=getProduct(n,line)!
  n.company.spent++
  n.cash-=q.cost
  const name=productInfo[line]
  if(type==='upgrade'){
    p.upgrade=n.week
    p.stock-=q.use
    n.entries.push(name.name+' · '+name.upgrade+'改版　−'+q.cost+' 万 · 旧样 −'+q.use+' 批 · '+name.effect)
    if(p.policy==='supply'&&!p.stock)p.policy='license'
  }else{
    p.lot=n.week
    p.stock+=q.units
    n.entries.push(name.name+' · 备件补产　−'+q.cost+' 万 · 旧型号 +'+q.units+' 批')
  }
  return n
}
