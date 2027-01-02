import type {Game,Staff,Town} from './model.ts'
import {business,campuses,count,sites} from './venture.ts'
import type {Site} from './venture.ts'
import {capacity as dedicated,entRent,salaries,stationed} from './enterprise.ts'
import {capacity,rent,seatsIn,seatsTaken,wageBill} from './departments.ts'
import {shortfall,unreachable} from './benchmark.ts'
import {industryForecast} from './industry.ts'
import {preview} from './rules.ts'
import {staffIncome} from './workplace.ts'

export function workforce(g:Game){
  const b=business(g)
  const forecast=industryForecast(g.phase==='plan'?preview(g):g)
  const totals=forecast.lines.reduce((a,f)=>{
    const l=f.record
    a.deliver+=l.sold
    a.channels+=unreachable(l)
    a.short+=shortfall(l)
    a.fines+=f.deal.fine
    a.stock+=l.stock
    if(l.edition&&l.cap)a.capacity+=f.volume
    if(f.lab.finish)a.launch++
    return a
  },{deliver:0,channels:0,short:0,fines:0,stock:0,capacity:0,launch:0})
  const city=(key:Town)=>({filled:stationed(g,key).length,total:dedicated(g,key)})
  const site=(key:Site)=>({site:key,name:campuses[key].name,filled:count(b.sites[key].crew),total:seatsIn(g,key),rent:b.sites[key].floors*campuses[key].rent})
  const named={bay:city('bay'),river:city('river'),rent:entRent(g),wages:salaries(g),output:staffIncome(g.company)}
  return {named,parks:sites.map(site),taken:seatsTaken(b),seats:capacity(g),rent:rent(b),wages:wageBill(b),
    live:forecast.closing.lines.some(r=>r.edition&&r.cap),net:forecast.closing.net,...totals}
}
type Ledger=ReturnType<typeof workforce>
export function constraint(before:Ledger,after:Ledger){
  if(!after.live)return after.launch?'这周有项目完成验证，下周才开始卖。':'还没有在售产品。先看设计和验证，制造员工暂时没有现货收入。'
  if(after.fines)return '直供仍会赔付 '+after.fines+' 万。核对长单交期、排产上限和制造分工。'
  if(after.short)return '仍缺 '+after.short+' 批可成交的货。先核对制造分工、投产上限与拼片到货。'
  if(after.channels)return '渠道少覆盖 '+after.channels+' 批，当前可接的询价已有货。先看市场部和渠道，单加制造员工无助于本周销量。'
  if(after.stock&&after.deliver<=before.deliver)return '订单已经接完，预计留库 '+after.stock+' 批。多造的货只会留在仓库里。'
  if(after.deliver===before.deliver)return '销量没有增加。看看后续研发或渠道收益能否覆盖固定支出。'
  return '按现在的询价和渠道估算，后续市场仍可能变化。'
}
export function offerSeats(g:Game,id:Staff,town:Town){
  const current=g.company.team[id]?.town
  return (['bay','river'] as const).map(place=>{
    const used=stationed(g,place).length,delta=Number(place===town)-Number(place===current)
    return {place,used,after:used+delta,limit:dedicated(g,place)}
  })
}
export function roomNotes(g:Game){
  const r=g.reports.find(t=>t.week===g.week-1)
  if(!r)return []
  return r.entries.filter(s=>/^(专员工位产出|工位反馈|同事关系|总部添置家具|分部添置家具)/.test(s))
}
