import {footprint} from './companyPortrait.ts'
import {recordTarget} from './mandates.ts'
import {continuedFees} from './operatingIncome.ts'
import {ringOf,shiftResult} from './switchboard.ts'
import {finishWork} from './workcell.ts'
import {placementName,spotTerms} from './spot.ts'
import {shipmentBook} from './delivery.ts'
import { collectNote, replies } from './fieldNotes.ts'
import { recordActual } from './benchmark.ts'
import { dueWeek, reticle, shuttles } from './foundry.ts'
import type { Receipt } from './foundry.ts'
import { recordHighlights, snapshot } from './highlights.ts'
import { coreExpenses } from './enterprise.ts'
import { investorPreview } from './capital.ts'
import { disclosures, efficiencyOf, rent, staffing, wageBill } from './departments.ts'
import { forecastLine } from './market.ts'
import { signed, has, campaignWeeks } from './model.ts'
import type { Game } from './model.ts'
import { business, catalogue, deptIds, newGrowth, turn, weeksKept } from './venture.ts'
import type { Close } from './venture.ts'

export const modes = {
  service:{name:'续签维保',income:20,summary:'接外包和维护单，增加 20 万回款。'},
  research:{name:'联合实验室',income:0,summary:'合伙人带教，研发、验证效率各加 25%。'},
  road:{name:'巡回推介',income:0,summary:'每款在售芯片多覆盖 3 批渠道。'}
} as const
export function legacy(g:Game,b=business(g)){
  const costs=coreExpenses(g)
  if(!b.after)return {income:0,costs,net:0}
  // The now mature contract lines fund their legacy offices and named staff.
  // Only the surplus is available for the new venture.
  const service=(g.products??[]).reduce((n,p)=>n+(p.shipped?2:0)+(p.upgrade?2:0),0)
  const net=service+Math.floor(g.rep/25)+modes[b.after.mode].income
  return {income:costs+net,costs,net}
}
export function industryForecast(g:Game,b=business(g)){
  const staff=staffing(g,b)
  const core=legacy(g,b)
  const lines=b.projects.map(p=>forecastLine(g,p,staff.power(staff.assignments[p.id]!),b))
  const receipts=lines.reduce((s,r)=>s+r.record.receipts,0)
  const direct=lines.reduce((s,r)=>s+r.record.cost,0)
  const wages=wageBill(b), leases=rent(b), filing=disclosures(b)
  const net=receipts-direct-wages-leases-filing
  // A temporary deficit is serviced separately from operations. Stop
  // distributions and keep a route back via maintenance.
  const interest=b.after&&b.after.cash<0?Math.min(8,Math.ceil(-b.after.cash*.04)):0
  const dividend=interest?0:Math.floor(Math.max(0,net)*(b.capital.listing?.payout??0)/100)
  const closing:Close={week:turn(g),receipts,direct,wages,rent:leases,filing,net,investment:b.investment,
    raised:b.raised,dividend,core:core.net,price:0,...(interest?{interest}:{}),lines:lines.map(f=>f.record)}
  const investor=investorPreview(b,closing)
  if(b.after?.notes.length)closing.decisions=[...b.after.notes]
  if(investor){
    closing.price=investor.next.quote
    if(investor.review)closing.review={period:investor.next.reviews,target:b.capital.listing!.target,net:investor.net,next:investor.next.target}
  }
  return {closing,staff,lines,investor,core,change:net-dividend+core.net-interest}
}
export type Industry = ReturnType<typeof industryForecast>
export function settleIndustry(g:Game){
  const b=g.growth
  if(!b||b.history.at(-1)?.week===turn(g))return
  const result=industryForecast(g,b)
  const {closing:r,change,lines,investor}=result
  const entries=b.after?.notes??g.entries
  if(b.after){
    b.after.cash+=change
    b.after.corePaid=continuedFees(b)+r.core
  }else g.cash+=change
  for(const k of deptIds){
    const team=b.teams[k]
    const {nextXp,nextStress}=efficiencyOf(g,k,b)
    team.xp=nextXp
    team.stress=nextStress
  }
  b.history=[...b.history.slice(1-weeksKept),r]
  b.receipts+=r.receipts
  b.net+=r.net
  b.raised=0
  b.investment=0
  finishWork(b,r.lines,r.week,entries)
  if(b.onCall){
    const d=r.lines.find(l=>l.duty)?.duty
    if(d)entries.push('值班来电 · '+ringOf(d).title+'　'+ringOf(d).picks[d.pick][1]+' · '+shiftResult(d))
    delete b.onCall
  }
  b.projects=lines.map(line=>line.next)
  const order=b.wafer
  if(order){
    const batch=reticle(order)
    if(order.week===r.week)entries.push('晶圆拼片　'+shuttles[order.run].name+'档 · 第 '+batch.due+' 周到货 · 代工费 −'+batch.fee+' 万（已计入直接成本）')
    if(dueWeek(order)===r.week){
      const receipt:Receipt={order,waste:{}}
      const notes=[]
      for(const {record:line} of lines){
        const item=line.wafer
        if(!item)continue
        if(item.waste)receipt.waste[line.id]=item.waste
        notes.push(catalogue[line.id].name+' '+item.received+' 批'+(item.waste?'，超仓报废 '+item.waste+' 批':''))
      }
      entries.push('拼片签收　'+notes.join(' · '))
      const id=order.pilot
      if(id&&collectNote(b,id,order.week,r.week))entries.push('试用回信　'+catalogue[id].name+'「'+replies[id].title+'」已收到，可在市场反馈查看')
      b.lastWafer=receipt
      delete b.wafer
    }
  }
  if(r.receipts||r.direct||r.wages||r.rent||r.filing){
    entries.push('自主业务　营收 '+r.receipts+' · 直接成本 '+r.direct+' · 部门工资 '+r.wages+' · 楼租 '+r.rent+(r.filing?' · 披露 '+r.filing:'')+'　净额 '+signed(r.net)+' 万')
  }
  for(const f of lines){
    const row=f.record,name=catalogue[row.id].name
    if(row.spot){
      const v=spotTerms(g,row.id,r.week)!
      entries.push(v.buyer.name+' 现货单　'+placementName[row.spot.mode]+' · '+name+' '+row.spot.qty+' 批 · 回款 '+row.spot.qty*row.spot.rate+' 万（已计入销售营收）')
    }
    if(f.sample)entries.push(f.sample.client+' 试单　出厂自提'+name+' '+f.sample.qty+' 批 · 回款 '+f.sample.total+' 万（已计入销售营收）')
    if(f.deal.quota)entries.push(name+' 长单　交付 '+f.deal.direct+' / '+f.deal.quota+' 批 · 回款 '+f.deal.revenue+' 万'+(f.deal.fine?' · 赔付 −'+f.deal.fine+' 万':'')+(f.deal.until===r.week?' · 合同到期':''))
    if(row.supply&&f.deal.until===r.week){
      const book=shipmentBook(b,row.id,row.supply)
      if(book.complete&&!b.after)entries.push(book.terms.client+' · '+name+'累计直供 '+book.sent+'/'+book.terms.total+' 批，回款 '+book.revenue+
        ' 万'+(book.fine?'，赔付 '+book.fine+' 万。可谈修复单。':'，全部按期交付。可谈常备或加急单。')+'第 '+(r.week+2)+' 周结束前去客户长单查看。')
    }
    if(f.lab.finish)entries.push(name+' 第 '+f.next.edition+' 版通过验证，下周起按新版本供货')
    if(row.edition&&(row.sold||row.demand||row.stock))entries.push(name+'　售出 '+row.sold+' / '+row.demand+' 批 · 余货 '+row.stock+' · 回款 '+row.receipts+' 万'+(f.missed?' · '+(f.cap===row.sold?'渠道不足':'供不应求'):''))
  }
  if(investor){
    b.capital.listing=investor.next
    entries.push('收盘 '+r.price+' 元 · 投资人信心 '+investor.next.mood+(r.dividend?' · 分红 −'+r.dividend+' 万':'')+(investor.review?' · 四周目标'+(investor.met?'达成':'落空'):''))
  }
  if(b.benchmark)recordActual(b.benchmark,r)
  recordHighlights(b,r)
  if(b.after?.goals?.active)recordTarget(b,r)
  return result
}
export function canContinue(g:Game){
  return g.phase==='end'&&g.week===campaignWeeks&&!has(g,'closed')&&g.cash>=0
}
// Ending tickets, the 32 story snapshots and the original balance are a
// historical record. Continued operations have a separate live balance.
export function continueCompany(g:Game):Game{
  if(!canContinue(g)||g.growth?.after)return g
  const growth=g.growth?structuredClone(g.growth):newGrowth()
  growth.after={footprint:footprint(growth),delivery:snapshot(growth),week:g.week+1,cash:g.cash,spent:0,mode:'service',notes:[]}
  return {...g,growth}
}
export const creditLimit=240
export function creditBlocked(g:Game,projection=industryForecast(g)){
  const a=g.growth?.after
  if(!a)return false
  return a.cash+projection.change < -creditLimit&&projection.change<=0
}
export function runCompanyWeek(g:Game):Game{
  if(!g.growth?.after||!canContinue(g)||creditBlocked(g))return g
  const next={...g,growth:structuredClone(g.growth)}
  const a=next.growth.after!
  settleIndustry(next)
  a.week++
  a.spent=0
  a.notes=[]
  return next
}
