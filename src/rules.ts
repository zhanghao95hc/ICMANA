import {relayFee} from './relay.ts'
import { mainSupport, overhead } from './departments.ts'
import { trialProgress } from './trials.ts'
import { industryForecast } from './industry.ts'
import { fairPlan } from './lantern.ts'
import { serviceIncome, upgraded } from './service.ts'
import { condition, staffIncome } from './workplace.ts'
import { stockForSale, stationBrief, coastForecast } from './coast.ts'
import { coast, campaignWeeks, cast, contracts, has, isFounder, labStats, leads, numeric, pct, sequel, signed, statLabel, statUnit } from './model.ts'
import type { Action, ActionId, Effect, Game, Lead, Stat } from './model.ts'
import { payment } from './finance.ts'
import { built, coreExpenses, expert, certGoal, deliveryGoal, hired, onBoard, rank, senior, activeRiver, posted, workingLine, dueMedia, expectedIncome } from './enterprise.ts'

export const preLab:ActionId[]=['design','layout','verify','review','overtime']
export const production:ActionId[]=['trim','produce','order','screen']
export const office:ActionId[]=['consult','pitch','license','outing','rest']
export const bridgeActions:ActionId[]=['harden','fieldTest','pilotRun','trim','produce','order','screen']
export const scheduleTitles:Record<ActionId,string> = {
  design:'电路设计', layout:'版图实现', verify:'仿真验证',review:'联合评审',overtime:'集中攻关',
  order:'开拓订单',trim:'校准修调',produce:'批量生产',screen:'分档复测',
  consult:'技术外包',hire:'增聘工程师',license:'升级工具',pitch:'客户路演',outing:'全员聚餐',rest:'休整半周',
  visit:'私人邀约',explore:'实地调查',harden:'封装加固',pilotRun:'桥梁试装',survey:'栖川踏查',fieldTest:'现场标定'
}
export const describe:Record<ActionId,string>={
  design:'和沈知微选定模拟前端的偏置点。功耗要低，最轻的一声浪也要听见。',
  layout:'由林听雨做匹配、屏蔽与走线。电路设计达到 30% 后可开始。',
  verify:'夏岚重跑工艺、电压和温度角落。趁现在，找出会让样片失灵的那组条件。',
  review:'四人一起审图，同时推进三项指标。每周一次。',
  overtime:'只补进度最落后的一项。消耗大量士气，适合临近流片时救急。',
  trim:'标定测试阈值，改善后续每批芯片的量产良率。',
  produce:'投入一批晶圆。根据当前良率折算出合格批次，周末按在手订单自动出货。',
  order:'携带样片拜访新客户，追加在手订单。每周一次。',
  screen:'按投产顺序复测边缘样品，筛回可用于低功耗档的产品。每批只能复测一次，良率越高，剩下可复测的越少。',
  consult:'模拟电路短单，回款快但辛苦。近三周重复接单，项目费会打折。',
  hire:'增聘一名工程师。每周固定支出增加 4 万，设计、版图、验证的单项基础进度各提高 9 点，投产时每批多投 8 组。',
  license:'购买一套仿真与抽取工具。每周结束额外推进三项进度各 3 点，回片后每周良率再加 2 点。',
  pitch:'口碑越好，试用费越高。近三周重复路演，试用费和口碑增益会打折。',
  outing:'去港边吃海鲜。全员恢复士气，好感各加 3 点。每周一次。',
  rest:'空出半周，恢复士气。士气低于 40 时研发效率下降，达到 85 时有额外加成。',
  visit:'和她单独相处一段时间。每周可约一次，邀约进度与亲密度影响后续故事。',
  explore:'在实地调查中收集杂音线索。集齐四条即可共同还原原因。',
  harden:'让回响 02 经受冷热冲击。可靠性实验室和池晚晴能缩短认证周期。',
  pilotRun:'用 10 批库存做实桥试装，赚取试装费和追加订单。试装样品不计入批量交付。',
  fieldTest:'携带校准仪上桥。没有分部也可委托当地实验室，有驻场人员能省下差旅费。每周一次。',
  survey:'和同伴在栖川寻找校时线索，回到工作室后可对照两台记录仪。'
}
export function payroll(g:Game){return coreExpenses(g)+(g.growth?overhead(g.growth):0)}
export function tapeCost(g:Game){return contracts[g.route].tapeCost+(g.week>8?22:0)-(g.clues.includes('xia')?10:0)-(hired(g,'du')?8:0)}
export const packageUpgrade=32
export function tapeQuote(g:Game,premium=false){
  const cost=tapeCost(g)+(premium?packageUpgrade:0)
  const balance=g.cash-cost
  const runCost=-(plannedEffect(g,{id:'produce'}).cash??0)
  return {cost,balance,runCost,afterRun:balance-runCost,...estimates(g,premium)}
}
// A side contract in week 6 can secure the same licence as the final offer
// in week 11. Research alone cannot reopen a declined offer in week 12.
export function licenseWindow(g:Game){
  if(g.tapeWeek||g.week<11||g.week>12)return
  if(has(g,'ip'))return {state:'signed',title:'已签设计授权',note:'第 12 周末，设计、版图和验证各需达到 65%。'} as const
  if(g.week===11)return {state:'open',title:'本周可谈技术授权',note:'周末可选择整理测试文档。签约后，三项研发在第 12 周末都要达到 65%。'} as const
  return {state:'closed',title:'授权洽谈已结束',note:'这周整理资料，留足周转资金。公司正常运转就能在第 13 周接新合同。'} as const
}
export function researchTargets(g:Game){
  const offer=licenseWindow(g)
  if(offer?.state==='closed')return
  return offer?[65,65,65]:contracts[g.route].thresholds
}
export function designReady(g:Game){return labStats.every((k,i)=>g[k]>=contracts[g.route].thresholds[i])}
// Derive the tape-out preparation from committed pages. The optional selection
// is only for the preview. Nothing accrues on reload, handover or later runs.
type Preparation={firstYield?:number,firstOrders?:number}
export function firstBonuses(g:Game,selection?:Preparation){
  let gain=selection?.firstYield??0,orders=selection?.firstOrders??0
  for(const p of g.daybook?.pages??[]){
    if(p.stage!=='shuttle'||!p.decision)continue
    gain+=p.decision.change.firstYield??0
    orders+=p.decision.change.firstOrders??0
  }
  return {yield:Math.min(3,gain),orders:Math.min(6,orders)}
}
export function estimates(g:Game,premium=false,selection?:Preparation) {
  const prep=firstBonuses(g,selection)
  return {
    yield:Math.min(99,58+Math.floor((g.design+g.layout+g.verify-220)*.24)+(premium?9:0)+(has(g,'fix')?6:0)+(has(g,'shield')?3:0)+(has(g,'bench')?3:0)+prep.yield),
    orders: contracts[g.route].baseOrders+Math.floor(g.rep*.36)+(has(g,'pilot')?18:0)+g.company.reserved+prep.orders
  }
}
export function canSign(g:Game){return !g.tapeWeek && g.week>=8 && g.week<=10 && designReady(g)&&g.cash>=tapeCost(g)}
export function scheduleLabel(a:Action){
  return a.id==='visit'&&a.person?'约'+cast[a.person].name:a.id==='explore'&&a.person&&isFounder(a.person)?cast[a.person].place:a.id==='survey'&&a.person?'踏查·'+cast[a.person].name:scheduleTitles[a.id]
}
// Clients need time to return with another full-price job. Derive demand
// from completed weeks, including those before either product hand-off.
// No independent cooldown counter to drift on undo, save, or import.
export function clientDemand(g:Game,id:'consult'|'pitch'){
  const recent=g.reports.slice(-3).filter(r=>r.week<g.week&&r.week>=g.week-3&&r.actions.includes(scheduleTitles[id]))
  const count=recent.length
  return {count,rate:[100,64,30,8][count],next:count?recent.at(-1)!.week+4:g.week}
}
export function actionTip(g:Game,id:ActionId){
  if(id!=='consult'&&id!=='pitch')return describe[id]
  const {rate,count,next}=clientDemand(g,id)
  return count?'近三周已接 '+count+' 次，'+(id==='pitch'?'试用费和口碑':'项目费')+' 按 '+rate+'% 计。'+(next<=campaignWeeks?'停接到第 '+next+' 周恢复全额。':'本次经营内无法恢复全额。'):describe[id]
}
export function canMeet(g:Game,p:Lead){
  if(!onBoard(g,p)&&g.partner!==p)return '先在办公室招募'
  const n=g.meetings[p]
  if(n===0) return ''
  if(n===1){
    if(g.week<4)return '第 4 周开放'
    if(g.bond[p]<24)return '需亲密 24'
    return ''
  }
  if(n===2){
    if(g.partner && g.partner!==p)return '已有恋人'
    if(g.week<8)return '第 8 周开放'
    if(g.bond[p]<52)return '需亲密 52'
    return ''
  }
  if(g.partner===p&&!has(g,p+'-after'))return ''
  return g.partner===p?'等待后日谈':'约定做朋友'
}
export function encounterName(g:Game,id:Lead){
  if(g.meetings[id]>=3&&g.partner!==id)return '约定做朋友'
  return cast[id].invite[g.meetings[id]] || (g.partner===id?'恋人之间':'往事留影')
}
function allowed(g:Game,a:Action){
  const k=a.id
  if(['harden','fieldTest','pilotRun','survey'].includes(k)&&!sequel(g))return '仅第 13 至 22 周开放'
  if(k==='survey'&&(!a.person||!onBoard(g,a.person)))return '请选择在职同伴'
  if(k==='survey'&&g.company.heard.includes('trip-'+a.person))return '已完成踏查'
  if(k==='explore'&&g.week>12)return '港口调查已结束'
  if(k==='explore'&&(!a.person||!isFounder(a.person)))return '请选择合伙人'
  if(k==='pilotRun'&&g.stock<10)return '需库存 10 批'
  if(['harden','fieldTest'].includes(k)&&g.company.quality>=100)return '认证已满'
  // Keep 1.0 schedules playable. New players hire specific staff at the office.
  if(preLab.includes(k)&&g.tapeWeek)return '已经流片'
  if(production.includes(k)&&!g.tapeWeek)return '等待回片'
  if(k==='layout' && g.design<30)return '需设计 30%'
  if(labStats.some(x=>x===k&&g[x]>=100))return '已完成'
  if(['review','overtime'].includes(k)&&labStats.every(x=>g[x]>=100))return '已完成'
  if(k==='trim' && g.yield>=99)return '已达良率上限'
  if(k==='screen'&&!retestLots(g).length)return '无待复测样品'
  if((k==='hire'||k==='license')&&has(g,k))return '已配置'
  if((k==='visit'||k==='explore')&&!a.person)return '请选择人物'
  if(k==='visit'&&a.person)return canMeet(g,a.person)
  if(k==='explore'&&a.person&&isFounder(a.person)&&g.clues.includes(a.person))return '已调查'
  return ''
}
export function weakest(g:Game){
  return [...labStats].sort((a,b)=>g[a]-g[b])[0]
}
export function efficiency(g:Game){ return g.morale>=85?1.1:g.morale<20?.62:g.morale<40?.8:1 }
export function retestLots(g:Game){return g.retest??(has(g,'bins')?[12]:[])}
export const waferInput=(g:Game)=>60+mainSupport(g).fab+(upgraded(g,'tide')?6:0)+(has(g,'hire')?8:0)+(hired(g,'gao')?senior(g,'gao')?14:8:0)+(senior(g,'chi')?5:0)+(workingLine(g)?14:0)+(posted(g,'gao','river')?5:0)+(expert(g,'gao')?14:0)
function clampStat(key:Stat,value:number){
  if(key==='cash')return value
  if(key==='yield')return Math.max(0,Math.min(99,value))
  if(key==='orders'||key==='stock'||key==='shipped')return Math.max(0,value)
  return pct(value)
}
// Keep the schedule, weekly ledger and post-action gauges in agreement when
// an improvement reaches a cap. Contract signing has its own cost preview.
export function limited(g:Game,e:Effect):Effect{
  const out={...e}
  for(const k of numeric)if(e[k])out[k]=clampStat(k,g[k]+e[k]!)-g[k]
  if(e.bonds){
    out.bonds={}
    for(const id of leads)if(e.bonds[id])out.bonds[id]=pct(g.bond[id]+e.bonds[id]!)-g.bond[id]
  }
  if(e.outreach)out.outreach=pct(g.company.brand+e.outreach)-g.company.brand
  if(e.qualification)out.qualification=pct(g.company.quality+e.qualification)-g.company.quality
  return out
}
export function lotsReady(g:Game){
  const input=waferInput(g)
  const good=Math.floor(input*g.yield/100)
  return expert(g,'chi')?Math.min(good+6,input):good
}
export const visitFee=4
export function plannedEffect(g:Game,a:Action):Effect{
  const n=(has(g,'hire')?9:0)+(hired(g,'gao')?10:0)
  const rate=efficiency(g)
  const support=mainSupport(g)
  const gain=(base:number,id:Lead)=>Math.round((base+n)*rate)+condition(g.company,id).bonus+(id==='xia'?support.qa:support.rd)
  const review=Math.round(14*rate)+(senior(g,'gao')?6:0)+(posted(g,'gao','bay')?3:0)+(expert(g,'gao')?5:0)
  const allBonds=Object.fromEntries(leads.filter(p=>onBoard(g,p)).map(id=>[id,3]))
  switch(a.id){
    case 'design':return {design:gain(31,'shen'),verify:4,cash:-10,morale:-5,bonds:{shen:6}}
    case 'layout':return {layout:gain(35,'lin'),design:4,cash:-9,morale:-5,bonds:{lin:6}}
    case 'verify':return {verify:gain(33,'xia')+(built(g,'chamber')?9:0)+(hired(g,'chi')?6:0),cash:-8,morale:-4,bonds:{xia:6,...(hired(g,'chi')?{chi:5}:{})}}
    case 'review':return {design:review,layout:review,verify:review,cash:-18,morale:-8,bonds:allBonds}
    case 'overtime':return {[weakest(g)]:Math.round(45*rate),cash:-8,morale:hired(g,'su')?-15:-20}
    case 'trim':return {yield:13+condition(g.company,'shen').bonus+(built(g,'chamber')?4:0)+(hired(g,'chi')?2:0),cash:-11,morale:-4,bonds:{shen:4,xia:4,...(hired(g,'chi')?{chi:4}:{})}}
    case 'produce':return {stock:lotsReady(g),cash:-32+(expert(g,'du')?6:0)+(has(g,'retain-0')?6:0)+(hired(g,'du')?senior(g,'du')?9:5:0)+(workingLine(g)?6:0)+(posted(g,'du','bay')?2:0),morale:-6,bonds:{lin:5},flag:'bins'}
    case 'screen':return {stock:retestLots(g)[0]??0,yield:4,cash:(senior(g,'du')?-5:-8)+(posted(g,'du','river')?3:0),morale:-4,bonds:{xia:5}}
    case 'order':return {orders:32+support.sales+condition(g.company,'xu').bonus+Math.floor(g.rep*.2)+(hired(g,'cheng')?senior(g,'cheng')?14:8:0)+(posted(g,'cheng','bay')?4:0)+(expert(g,'cheng')?12:0),rep:4,cash:-6,bonds:{xu:5}}
    case 'consult':return {cash:Math.floor((56+Math.floor(g.rep/5))*clientDemand(g,'consult').rate/100),morale:senior(g,'su')?-8:-12,bonds:{xu:3}}
    case 'hire':return {cash:-28,morale:9,flag:'hire'}
    case 'license':return {cash:-30,morale:5,flag:'license'}
    case 'pitch':{
      const {rate}=clientDemand(g,'pitch')
      return {cash:Math.floor((16+Math.floor(g.rep*.5))*rate/100)+(senior(g,'tao')?9:0),rep:Math.floor((13+condition(g.company,'xu').bonus)*rate/100),morale:-3,bonds:{xu:7,...(hired(g,'tao')?{tao:5}:{})}}
    }
    case 'outing':return {cash:built(g,'garden')?-6:-11,morale:30,bonds:allBonds}
    case 'rest':return {morale:21}
    case 'visit':return {cash:-visitFee,morale:6,bonds:{[a.person!]:6}}
    case 'explore':return {cash:-5,rep:3,morale:2,bonds:{[a.person!]:9},found:a.person&&isFounder(a.person)?a.person:undefined}
    case 'survey':return {cash:activeRiver(g)?-3:-7,rep:3,morale:3,qualification:6,bonds:{[a.person!]:9}}
    case 'harden':return {cash:-15,morale:-6,qualification:Math.round(19*rate)+support.qa+condition(g.company,'lin').bonus+rank(g,'chi')*5+(posted(g,'chi','bay')?3:0)+(built(g,'chamber')?8:0),bonds:{lin:4,...(hired(g,'chi')?{chi:6}:{})}}
    case 'fieldTest':return {cash:activeRiver(g)?-6:-18,morale:-4,qualification:22+condition(g.company,'xia').bonus+(hired(g,'cheng')?senior(g,'cheng')?10:6:0)+(posted(g,'cheng','river')?4:0),rep:3,bonds:{xia:5,shen:5}}
    case 'pilotRun':return {stock:-10,cash:18,rep:6,orders:21,qualification:posted(g,'chi','river')?17:12,flag:'pilotRun'}
  }
}
export function flag(g:Game,f:string){
  if(!g.flags.includes(f))g.flags.push(f)
}
export function applyEffect(g:Game,e:Effect){
  if(e.route)g.route=e.route
  if(e.flag)flag(g,e.flag)
  if(e.partner)g.partner=e.partner
  if(e.meeting)g.meetings[e.meeting]++
  if(e.found&&!g.clues.includes(e.found))g.clues.push(e.found)
  if(e.qualification)g.company.quality=pct(g.company.quality+e.qualification)
  if(e.outreach)g.company.brand=pct(g.company.brand+e.outreach)
  for(const p of leads){
    if(e.bonds?.[p])g.bond[p]=pct(g.bond[p]+e.bonds[p]!)
  }
  for(const k of numeric)if(e[k])g[k]=clampStat(k,g[k]+e[k]!)
  if(e.tape){
    const premium=e.tape==='premium'
    g.cash-=tapeCost(g)+(premium?packageUpgrade:0)
    Object.assign(g,estimates(g,premium))
    g.company.reserved=0
    g.tapeWeek=g.week
    flag(g,e.tape)
  }
}
export function enact(g:Game,a:Action){
  const effect=limited(g,plannedEffect(g,a))
  if(a.id==='produce'){
    const available=waferInput(g)-effect.stock!
    if(available>0)g.retest=[...retestLots(g),Math.min(12,Math.ceil(available*.65))]
    else delete effect.flag
  }
  if(a.id==='screen')g.retest=retestLots(g).slice(1)
  applyEffect(g,effect)
  if(a.id==='survey'&&a.person)g.company.heard.push('trip-'+a.person)
  if(a.id==='screen'&&!g.retest?.length)g.flags=g.flags.filter(f=>f!=='bins')
  return effect
}
export function preview(g:Game,chosen:Action[]=g.plan){
  const temp:Game={...g,company:{...g.company,heard:[...g.company.heard]},flags:[...g.flags],bond:{...g.bond},meetings:{...g.meetings},clues:[...g.clues]}
  for(const a of chosen)enact(temp,a)
  return temp
}
// Known cash movements only. Choices during the week and tape-out are discretionary.
export function forecastCash(g:Game){
  const staged=preview(g)
  const fixed=payroll(staged)
  const due=dueMedia(g).map(expectedIncome)
  const income=due.reduce((sum,r)=>sum+r.fee,0)
  const orders=staged.orders+due.reduce((sum,r)=>sum+r.orders,0)
  const ships=g.tapeWeek?Math.min(stockForSale(staged),orders):0
  const sales=payment(staged,ships).cash
  const focus=staffIncome(g.company)
  const observation=coast(g)?coastForecast(g).income:0
  const service=serviceIncome(g),fair=fairPlan(g).income
  const venture=staged.growth?industryForecast(staged).closing:undefined
  const receipts=venture?venture.receipts-venture.direct-venture.dividend:0
  const trial=trialProgress(g)?.cash??0
  const relay=relayFee(g)
  return {fixed,income,ships,sales,focus,observation,service,fair,venture,trial,relay,amount:staged.cash+relay+income+sales+focus+observation+service+fair-fixed+receipts+trial}
}
export function reason(g:Game,a:Action,chosen:Action[]=g.plan){
  if(chosen.length>=2)return '本周日程已满'
  if(['review','pitch','outing','consult','visit','order','fieldTest','pilotRun'].includes(a.id)&&chosen.some(v=>v.id===a.id))return '本周已安排'
  const temp=preview(g,chosen)
  const why=allowed(temp,a)
  if(why)return why
  const eff=plannedEffect(temp,a)
  if((eff.cash??0)<0&&temp.cash+(eff.cash??0)<0)return '资金不足'
  return ''
}
// A free puzzle reward can finish a task that was already scheduled.
export function availablePlan(g:Game,candidates:Action[]=g.plan){
  const kept:Action[]=[]
  for(const a of candidates)if(!reason(g,a,kept))kept.push(a)
  return kept
}
export function goal(g:Game){
  if(coast(g))return stationBrief(g)
  if(sequel(g))return '第 22 周末交付 '+deliveryGoal(g)+' 批，认证 '+certGoal(g)+'%'
  if(g.tapeWeek)return '第 12 周末交付 '+contracts[g.route].goal+' 批，良率达 '+contracts[g.route].yieldGoal+'%'
  const upcoming=g.week+(g.phase==='report'?1:0)
  if(upcoming>10)return has(g,'ip')?'已签授权，三项研发需各达 65%':upcoming>11?'流片窗口已关闭，整理设计资料':'错过流片窗口，争取设计授权'
  if(upcoming>8)return '第 10 周最后补投 · 预留 '+tapeCost({...g,week:upcoming})+' 万'
  return '第 8 周末前完成流片'
}
export function deltas(before:Record<Stat,number>,g:Game){
  return numeric.filter(k=>before[k]!==g[k]).map(k=>statLabel[k]+' '+signed(g[k]-before[k])+statUnit[k])
}
