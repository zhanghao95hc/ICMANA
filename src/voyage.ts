import {deskPayment} from './operatingIncome.ts'
import { coast, cast, has, pct } from './model.ts'
import type { Game } from './model.ts'
import { onBoard, remaining } from './enterprise.ts'
import { capacity, islands, linked, modes, receive, serviceCost, sites, station, stationCost, tunedCount } from './coast.ts'
import type { Dial, Mode, Site } from './coast.ts'
import { availablePlan, flag } from './rules.ts'
import { deskScene } from './management.ts'
import { shoreDay, tapeScene } from './shoreStory.ts'

export type IslandOrder=
  | {kind:'mode',value:Mode}
  | {kind:'reserve',value:number}
  | {kind:'erect'|'story',id:Site}
  | {kind:'tune',id:Site,dial:Dial}
  | {kind:'service'|'mystery'}

export function sailLock(g:Game,a:IslandOrder){
  if(!coast(g)||g.phase!=='plan')return '请返回工作室'
  if('id' in a&&!sites.includes(a.id))return '找不到站点'
  const c=g.isles
  let price=0,parts=0
  switch(a.kind){
    case 'mode':return !modes.includes(a.value)||c.mode===a.value?'当前档位':''
    case 'reserve':return ![0,15,30,45].includes(a.value)||c.reserve===a.value?'当前留货量':''
    case 'erect':{
      const k=a.id
      if(station(g,k))return '已建成'
      if(!linked(g,k))return '先建'+islands[k].from.map(d=>islands[d].name).join('或')
      const cost=stationCost(g,k)
      price=cost.cash
      parts=cost.parts
      break
    }
    case 'story':{
      if(!station(g,a.id))return '先建成本站'
      if(has(g,'island-'+a.id))return '已收录到相册'
      const p=islands[a.id].lead
      if(!onBoard(g,p)&&g.partner!==p)return '先招募'+cast[p].name
      return ''
    }
    case 'tune':{
      const s=station(g,a.id)
      if(!s)return '先建成本站'
      if(s.tuned)return '已调谐'
      return receive(a.id,g.route,a.dial).reason
    }
    case 'service':
      if(!c.stations.length)return '先建成一座站'
      if(c.service===g.week)return '本周已补能'
      if(c.stations.every(s=>s.power===capacity))return '各站已满电'
      price=serviceCost(g)
      break
    case 'mystery':
      if(has(g,'oldTape'))return '已找回旧磁带'
      if(!station(g,'tower'))return '先建折青灯塔站'
      if(tunedCount(g)<3)return '需任意三站调谐'
      return ''
    default:return '无效操作'
  }
  if(!remaining(g))return '本周事务已满'
  if(parts>g.stock)return '还缺 '+(parts-g.stock)+' 批库存'
  if(price>g.cash)return '还缺 '+(price-g.cash)+' 万资金'
  if(availablePlan({...g,cash:g.cash-price,stock:g.stock-parts}).length!==g.plan.length)return '请先调整冲突日程'
  return ''
}
export function sail(g:Game,a:IslandOrder):Game{
  if(!coast(g)||sailLock(g,a))return g
  const n=structuredClone(g)
  const log=n.isles
  switch(a.kind){
    case 'mode':log.mode=a.value;break
    case 'reserve':log.reserve=a.value;break
    case 'erect':{
      const k=a.id,cost=stationCost(n,k)
      n.company.spent++
      n.cash-=cost.cash
      n.stock-=cost.parts
      log.stations.push({site:k,week:n.week,power:capacity,recorded:0,tuned:false})
      n.entries.push('架设'+islands[k].name+'站　使用 '+cost.parts+' 批芯片 · 支出 '+cost.cash+' 万')
      break
    }
    case 'tune':{
      station(n,a.id)!.tuned=true
      n.cash+=6
      deskPayment(n,6)
      n.rep=pct(n.rep+2)
      n.entries.push(islands[a.id].name+'调谐　服务费 +6 万 · 每周收录 +'+(a.id==='arch'?3:1)+' 段')
      break
    }
    case 'story':
      flag(n,'island-'+a.id)
      return deskScene(n,shoreDay(n,a.id))
    case 'service':{
      log.service=g.week
      n.company.spent++
      n.cash-=serviceCost(g)
      for(const s of log.stations)s.power=capacity
      n.entries.push('补给船　各站充至满电 · 支出 '+serviceCost(g)+' 万')
      break
    }
    case 'mystery':
      flag(n,'oldTape')
      return deskScene(n,tapeScene())
  }
  return n
}
