import { seatsTaken, selling } from './departments.ts'
import { pct } from './model.ts'
import type { Game } from './model.ts'
import { business, clamp, turn } from './venture.ts'
import type { Capital, Close, Growth, Listing } from './venture.ts'

export const backing = [
  {name:'天使投资',cash:90,share:15,description:'先凑齐流片费和一支小队。'},
  {name:'产业投资',cash:160,share:25,description:'可同时铺开两条线，创始团队持股更少。'}
] as const
export const floats = [10,18,25] as const
export const auditFee = 46
export const ownership = (capital:Capital,offered=capital.listing?.float??0) =>
  Math.round((100-(capital.partner?.share??0))*(100-offered))/100
export function capitalStatus(b:Growth){
  return b.capital.listing?'已上市':b.capital.audit?'筹备上市':b.capital.partner?'已引资':'独立经营'
}
export const lastQuarter = (b:Growth) => b.history.slice(-4)
export function metrics(b:Growth){
  const recent=lastQuarter(b)
  const good=recent.filter(r=>r.net>0&&r.receipts>0).length
  const receipts=recent.reduce((s,r)=>s+r.receipts,0)
  const net=recent.reduce((s,r)=>s+r.net,0)
  return {good,receipts,net,lines:b.projects.filter(selling).length,staff:seatsTaken(b)}
}
export function benchmarks(g:Game,b=business(g)){
  const m=metrics(b)
  return [
    {name:'经营周数',value:turn(g),goal:20,unit:'周'},
    {name:'部门员工',value:m.staff,goal:12,unit:'人'},
    {name:'在售自研产品',value:m.lines,goal:2,unit:'款'},
    {name:'自研累计营收',value:b.receipts,goal:320,unit:'万'},
    {name:'近四周盈利',value:m.good,goal:3,unit:'周'},
    {name:'近四周经营净额',value:m.net,goal:40,unit:'万'}
  ]
}
export function auditWait(g:Game,b=business(g)){
  return b.capital.audit?Math.max(0,b.capital.audit+2-turn(g)):0
}
export function ipoLock(g:Game,b=business(g)){
  if(b.capital.listing)return '公司已经上市'
  const wait=auditWait(g,b)
  if(wait)return '还需结算 '+wait+' 周，等待审计报告'
  const short=benchmarks(g,b).find(t=>t.value<t.goal)
  return short?short.name+'需达 '+short.goal+' '+short.unit:''
}
// Fictional game exchange. Use operating results, never deposits, capital
// contributions, inventory at list price or the cash balance to set valuations.
export function valuation(b:Growth){
  const m=metrics(b)
  return Math.max(180,480+m.lines*72+Math.round(m.receipts*.78)+Math.max(-320,m.net*4))
}
export function offer(b:Growth,share:number) {
  const value=valuation(b)
  const cash=Math.floor(value*share/(100-share))
  const issue=Math.max(1,Math.round((value+cash)/100))
  const target=Math.max(32,Math.round(metrics(b).net*.9))
  return {cash,issue,value,target,own:ownership(b.capital,share)}
}
export function floatShares(b:Growth,share:number,week:number):Listing{
  const terms=offer(b,share)
  return {week,float:share,issue:terms.issue,quote:terms.issue,mood:60,target:terms.target,
    dividends:0,payout:0,reviews:0,wins:0}
}
export function adjustment(b:Growth,week:number,kind:'issue'|'buyback'){
  const l=b.capital.listing!
  const issue=kind==='issue',share=l.float+(issue?4:-4)
  const cash=issue?Math.floor(l.quote*4*.9):Math.ceil(l.quote*4*1.1)
  const earliest=(l.changed??l.week)+4
  const reason=week<earliest?'第 '+earliest+' 周起可操作':
    issue&&l.mood<55?'投资人信心需达 55':share>40?'公众持股上限为 40%':
    share<6?'公众持股至少保留 6%':''
  return {cash,share,own:ownership(b.capital,share),mood:pct(l.mood+(issue?-10:6)),reason}
}
export const reviewIn = (week:number,l:Listing) => 4-(week-l.week)%4
export function investorPreview(b:Growth,closing:Close){
  const listed=b.capital.listing
  if(!listed)return
  // Targets reset on the first week after a review. Only the market
  // valuation below continues to use a rolling four-week window.
  const periodStart=closing.week-((closing.week-listed.week)%4)
  const recent=[...b.history.slice(-3),closing].filter(r=>r.week>=periodStart)
  const net=recent.reduce((s,r)=>s+r.net,0)
  const review=reviewIn(closing.week,listed)===1
  const met=net>=listed.target
  const confidence=(closing.net>0?2:closing.net<0?-7:-3)+(closing.dividend?2:0)-(closing.interest?10:0)
  const mood=pct(listed.mood+confidence+(review?met?14:-20:0))
  const value=valuation({...b,history:[...b.history.slice(-3),closing]})
  const anchor=value/(100-listed.float)*(.70+mood*.005)
  const step=clamp(Math.round(anchor-listed.quote),-Math.ceil(listed.quote*.2),Math.ceil(listed.quote*.2))
  const quote=Math.max(1,listed.quote+step)
  const nextTarget=review?Math.max(32,Math.round(met?Math.max(listed.target*1.06,net*.9):listed.target*.85)):listed.target
  const founderPaid=(listed.founderPaid??0)+Math.round(closing.dividend*ownership(b.capital))/100
  return {review,met,net,next:{...listed,quote,mood,target:nextTarget,dividends:listed.dividends+closing.dividend,
    founderPaid:Math.round(founderPaid*100)/100,
    reviews:listed.reviews+Number(review),wins:listed.wins+Number(review&&met)}}
}
