import type {Action, Game} from './model.ts'
import { campaignWeeks, cast, coast, contracts, has, labStats, leads, people, profiles, sequel, statLabel } from './model.ts'
import { bridgeActions, canSign, estimates, forecastCash, licenseWindow, office, preLab, preview, production, reason, researchTargets, scheduleLabel, tapeCost } from './rules.ts'
import { projectAccounts } from './engine.ts'
import { offerPreview, propose } from './advisor.ts'
import { jobs, signedJob } from './commissions.ts'
import { certGoal, channels, deliveryGoal, dueWeek as signedAt, employed, expectedIncome, remaining, siteCount } from './enterprise.ts'
import { allClips, coastForecast, conditions, objective, station, stationModes, tunedCount, weather } from './coast.ts'
import { nextStation, scenarios } from './coastPlan.ts'
import { trialOptions, trialProgress, sampleAt, currentTrial, designs } from './trials.ts'
import { milestoneClock } from './officeTime.ts'
import { dispatchNotice } from './delivery.ts'
import { industryForecast } from './industry.ts'
import { marketNote, termsFor } from './market.ts'
import { campuses, catalogue, sites } from './venture.ts'
import { maintaining, tools, wearLimit } from './workcell.ts'
import { shiftCall } from './switchboard.ts'
import { reserved, visited } from './dateTime.ts'
import { dueWeek, shuttles } from './foundry.ts'

export const samePlan=(a:Action[],b:Action[])=>a.length===b.length&&a.every((v,i)=>v.id===b[i].id&&v.person===b[i].person)
export function choices(g:Game){
  const center=g.tapeWeek?sequel(g)?bridgeActions:production:preLab
  return [
    center.map(id=>({id} as Action)),office.map(id=>({id} as Action)),
    [...leads.map(person=>({id:'visit',person} as Action)),...(sequel(g)?leads.map(person=>({id:'survey',person} as Action)):g.week<=12?people.map(person=>({id:'explore',person} as Action)):[])]
  ]
}
export function agendaLock(g:Game,plan:Action[]){
  if(g.phase!=='plan')return '只能在办公室安排'
  if(plan.length>2)return '最多两项日程'
  const all=choices(g).flat()
  for(const [i,a] of plan.entries()){
    if(!a||!all.some(k=>k.id===a.id&&k.person===a.person))return '本阶段没有这项安排'
    const why=reason(g,a,plan.slice(0,i))
    if(why)return scheduleLabel(a)+' · '+why
  }
  return ''
}
export function adoptPlan(g:Game,plan:Action[]):Game{
  if(!plan.length||agendaLock(g,plan)||samePlan(g.plan,plan))return g
  return {...g,plan:plan.map(a=>({...a}))}
}

export type Priority='goal'|'cash'|'team'
export function suggest(g:Game,kind:Priority,base:Action[]=g.plan){
  if(kind==='goal'||base.length===2)return propose({...g,plan:base}).plan
  if(kind==='cash'){
    // Compare only legitimate cash-generating sequences. Payment terms
    // and deliveries from the first half can change the value of the second.
    const pool=([...office.filter(k=>['rest','pitch','consult'].includes(k)),...(g.tapeWeek?production:[]),...(sequel(g)?['pilotRun' as const]:[])]).map(id=>({id} as Action))
    const score=(a:Action[])=>{
      const chosen={...g,plan:a}
      return {cash:forecastCash(chosen).amount,morale:preview(chosen).morale}
    }
    let best=propose({...g,plan:base}).plan,high=score(best)
    const consider=(plan:Action[])=>{
      if(plan.length<2){
        for(const a of pool)if(!reason(g,a,plan))consider([...plan,a])
      }else{
        const now=score(plan)
        if(now.cash>high.cash||now.cash===high.cash&&now.morale>high.morale){best=plan;high=now}
      }
    }
    consider(base)
    return best
  }
  const id=currentTrial(g),s=id&&sampleAt(g,id)
  const plan=[...base]
  if(id&&s&&!trialProgress(g,plan)){
    const action=trialOptions(g,id,s.first?1:0).find(a=>!reason(g,a,plan))
    if(action&&action.id!=='visit')plan.push(action)
  }
  // Never book an invitation as a side effect of the automatic adviser.
  if(plan.length<2){
    const pick:Action[]=[{id:'outing'},{id:'rest'}]
    const next=pick.find(a=>!reason(g,a,plan))
    if(next)plan.push(next)
  }
  return propose({...g,plan}).plan
}

export type Reading={name:string,now:number,next:number,goal:number,unit:string}
export function readings(g:Game,close:Game):Reading[]{
  const r=(name:string,now:number,next:number,goal:number,unit:string):Reading=>({name,now,next,goal,unit})
  const c=contracts[g.route]
  if(!g.tapeWeek){
    const target=researchTargets(g)
    return target?labStats.map((k,i)=>r(statLabel[k],g[k],close[k],target[i],'%')):[]
  }
  const delivery=r('外售',g.shipped,close.shipped,coast(g)?objective(g).ship:sequel(g)?deliveryGoal(g):c.goal,'批')
  if(coast(g))return [
    r('站点',g.isles.stations.length,g.isles.stations.length,objective(g).sites,'座'),
    r('录音',allClips(g),allClips(close),objective(g).clips,'段'),delivery]
  return [sequel(g)?r('认证',g.company.quality,close.company.quality,certGoal(g),'%'):r('良率',g.yield,close.yield,c.yieldGoal,'%'),delivery]
}
export function comparePlan(g:Game,plan:Action[]){
  const chosen={...g,plan}
  const closing=projectAccounts(chosen)
  const goals=readings(g,closing),clock=milestoneClock(g)
  const ships=closing.shipped-g.shipped
  const due=signedJob(g)
  const job=due&&!due.result?offerPreview(chosen,due.choice,closing):undefined
  const next=trialProgress(chosen)
  const ready=goals.length>0&&goals.every(k=>k.next>=k.goal)
  const tape=!g.tapeWeek&&g.week<=10?{cost:tapeCost(closing),balance:closing.cash-tapeCost(closing),ready:canSign(closing),...estimates(closing)}:undefined
  const gap=goals.filter(k=>k.next<k.goal).map(k=>k.name+'差 '+(k.goal-k.next)+k.unit).join('，')
  return {plan,closing,goals,ships,clock,job,next,ready,tape,gap}
}
export type Comparison=ReturnType<typeof comparePlan>
type Destination='cell'|'phone'|'orders'|'chart'|'clock'|'bridge'|'city'|'brief'|'markets'|'portfolio'|'foundry'|'trials'|'ops'|'invite'|'lab'|'office'
export type Signal={title:string,info:string,where:Destination,risk:boolean,tab?:number}

export function coastSignal(g:Game,close:Game):Signal|undefined{
  if(!coast(g))return
  const goal=objective(g)
  const missing=goal.sites-g.isles.stations.length
  const report=coastForecast(g)
  const remainingWeeks=33-g.week
  const result=(title:string,info:string,risk:boolean):Signal=>({title,info,where:'chart',risk})
  const future=scenarios(g)
  const site=nextStation(g)
  if(site){
    const {can,name,parts,cash,lock,reserve}=site
    let hint='用 '+parts+' 批现货、'+cash+' 万和 1 次事务建站，当周可收录。'
    if(!can)hint=lock+'。'+(g.week===32?'本周截止，可在菜单重排。':
      g.stock<parts?'生产周末才入库。'+(g.isles.reserve<parts?'先把海图留货调到 '+reserve+' 批。':'留货已足够，安排生产补库存。'):'先留出建站资源。')
    return result(name+' · 还差 '+missing+' 座站',hint,!g.isles.stations.length||missing>=remainingWeeks||future.selected.need>0)
  }
  if(future.selected.need){
    const gain=future.best.clips-future.selected.clips
    const tip=gain?'切到'+stationModes[future.best.mode].name+'档，预计可多录 '+gain+' 段。':'试试调谐、补能或再建站。'
    return result(report.active<g.isles.stations.length?'部分监测站供电不足':'过境前预计还差 '+future.selected.need+' 段','本周预计 '+report.clips+' 段。'+tip,true)
  }
  if(g.isles.reserve&&close.shipped<goal.ship&&close.orders&&close.stock)return result('海图仍留货 '+g.isles.reserve+' 批','有订单在等。若已备齐站点，调低留货线可以多交 '+Math.min(close.stock,close.orders)+' 批。',g.week>=31)
  if(station(g,'tower')&&tunedCount(g)>=3&&!has(g,'oldTape'))return result('灯塔的旧录音','三座监测站已调谐。可以去折青灯塔听一段录音。',false)
}

export function signals(g:Game,c:Comparison){
  const result:Signal[]=[]
  const {closing:q,job,tape,next,gap,clock}=c
  function add(title:string,info:string,where:Destination,risk=false,tab?:number){result.push({title,info,where,risk,tab})}
  if(q.cash<0)add('本周资金差 '+(-q.cash)+' 万','先接技术外包，或调整生产计划。委托与剧情仍会改变余额。','brief',true,3)
  if(job?.due&&!job.passes)add('周五验收 · '+job.item.name,'按这份排程仍差'+job.missing+'，达标可另收 '+job.item.pay+' 万。','brief',true,1)
  const sea=coastSignal(g,q)
  if(sea)result.push(sea)
  if(tape){
    if(tape.balance<0)add('标准流片还差 '+(-tape.balance)+' 万','签字要留 '+tape.cost+' 万，委托验收在签字之后。','brief',true,3)
    if(!gap&&g.week<8&&g.clues.length<4)add('杂音调查 · '+g.clues.length+' / 4','研发预计达标。查清三十二秒杂音的来源，能改善首批良率。','city')
    if(tape.ready)add('周五可以签字','预计良率 '+tape.yield+'%，首批 '+tape.orders+' 批。标准工艺后还剩 '+tape.balance+' 万，优化封装另需 32 万。','brief',false,3)
  }
  const offer=licenseWindow(g)
  if(offer&&offer.state!=='signed')add(offer.title,offer.note,offer.state==='closed'?'ops':'lab',offer.state==='open')
  if(sequel(g)&&!has(g,'synced')){
    if(siteCount(g)>=2)add('两处踏查已经完成','现在可以免费校时，验收款 28 万，认证最多增加 15 点。','clock',clock.left<2&&q.company.quality<certGoal(g))
    else if(siteCount(g)<2)add('栖川踏查 · '+siteCount(g)+' / 2','到两处现场后可以校时。踏查占日程，校时不占。','bridge')
  }
  if(clock.left<=1&&gap&&!coast(g))add(clock.left?'下周'+clock.label:'本周'+clock.label,gap+'。按日程顺序计算，未含剧情选择。','lab',true)
  if(next)add(designs[next.id].name+' · '+(next.finish?'周五完成':'周五首测'),cast[next.id].name+'正在和你做这件小样。'+(next.finish?next.path==='keep'?'这件留在办公室。':'交给'+designs[next.id].client+'，预计到账 '+next.cash+' 万。':'第二步从下周开始。'),'trials')
  if(job&&(!job.due||job.passes)){
    const signed=signedJob(g)!
    add('委托 · '+job.item.name,'第 '+jobs[signed.period].end+' 周验收。'+(job.passes?'目前预计达标，验收款 '+job.item.pay+' 万。':'还差'+job.missing+'。'),'brief',false,1)
  }
  if(g.growth){
    const b=g.growth
    const industry=industryForecast(preview(g,c.plan))
    const watch=industry.lines.find(f=>f.deal.fine)||industry.lines.find(f=>f.record.wafer?.waste)||industry.lines.find(f=>f.missed>0||f.lab.finish)
    if(watch){
      const project=b.projects.find(p=>p.id===watch.record.id)!
      add(catalogue[project.id].name+' · '+(watch.deal.fine?'长单缺货':watch.record.wafer?.waste?'仓库不足':watch.lab.finish?'即将投产':'供销缺口'),marketNote(project,watch),watch.deal.fine?'orders':watch.lab.finish?'portfolio':'markets',!!watch.deal.fine||!!watch.record.wafer?.waste)
    }
    const service=industry.lines.map(l=>l.record.cell).find(cell=>cell&&
      (b.rigs?.[cell.site]?.wear??0)+cell.wear>=wearLimit)
    if(service)add(campuses[service.site].name+' · 下周自动保养',
      tools[service.tool].name+'按这份安排会用满 6 格。若下周要交货，可改派或调整排班。','cell')
    const ring=!b.onCall&&shiftCall(g)
    if(ring)add(catalogue[ring.id].name+' · 值班来电',ring.ring.title+'。可比较两种回复，不占公司事务。','phone')
    const next=dispatchNotice(g)?.visits[0]
    if(next&&!watch?.deal.fine)add(catalogue[next.id].name+' · 客户回访',
      (next.visit.fine?'可谈修复单':'可选常备单或加急单')+'，第 '+next.visit.expires+' 周截止。不续单也可继续零售。','orders')
    if(b.wafer)add('拼片 · 第 '+dueWeek(b.wafer)+' 周到货','芯片入库后才出货。仓库容量不足的部分会报废。','foundry')
  }
  if(g.partner&&g.meetings[g.partner]===3&&!has(g,g.partner+'-after')&&!c.plan.some(a=>a.id==='visit'))add(cast[g.partner].name+'的邀约','第四次邀约将影响你们的后日谈。','invite')
  if(!result.length)add('本周还有 '+remaining(g)+' 次公司事务','办公室可招人、扩建或宣发。没有办完的事务不会结转。','office')
  return result.sort((a,b)=>Number(b.risk)-Number(a.risk))
}

export type CalendarEvent={week:number,summary:string,detail:string}
export function datesFor(g:Game){
  const entries:CalendarEvent[]=[]
  function add(week:number,summary:string,detail:string){
    if(week<=campaignWeeks)entries.push({week,summary,detail})
  }
  for(const a of g.agreements??[]){
    const j=jobs[a.period],item=j.choices[a.choice]
    const state=a.result==='paid'?'已收 '+item.pay+' 万':a.result?'未通过':'达标可收 '+item.pay+' 万'
    add(j.end,'委托验收',item.name+' · '+state)
  }
  for(const media of g.company.media){
    const name=channels[media.kind].name
    const {fee,orders}=expectedIncome(media)
    add(signedAt(media),name+'签约','服务费 '+fee+' 万 · 意向 '+orders+' 批')
  }
  if(g.ledger?.due)add(g.week,'上周尾款','本周收回 '+g.ledger.due+' 万')
  for(const id of employed(g)){
    const record=g.company.team[id]!
    const w=g.week+4-record.experience
    if(!g.company.appointments?.[id]&&record.experience<4)add(w,profiles[id].name+'可转正','若持续在职，可在招聘名册选择职业方向')
  }
  for(const site of sites){
    const rig=g.growth?.rigs?.[site]
    if(!rig)continue
    const label=campuses[site].name+tools[rig.tool].name
    if(rig.born===g.week)add(g.week+1,label+'投用','记得派工，核对园区人手与项目分工')
    else if(maintaining(rig))add(g.week,label+'保养',rig.mode==='care'?'已安排主动保养，完成后恢复常规班':'磨损已满，本周自动停机')
  }
  const wafer=g.growth?.wafer
  if(wafer)add(dueWeek(wafer),'拼片到货',shuttles[wafer.run].name+'批次 · 入库前确认仓库余量')
  for(const {id,visit} of dispatchNotice(g)?.visits??[]){
    add(visit.expires,catalogue[id].name+'回访截止',visit.terms.client+' · '+(visit.fine?'可谈修复单':'可选常备单或加急单')+'，可跳过')
  }
  for(const project of g.growth?.projects??[]){
    if(!project.supply)continue
    const t=termsFor(project.id,project.supply)
    for(let w=g.week;w<=Math.min(t.until,campaignWeeks);w++){
      add(w,catalogue[project.id].name+'长单',t.client+' · 应交 '+t.loads[w-project.supply.signed]+' 批'+(w===t.until?'，本周为末次':''))
    }
  }
  return entries
}

// Near-term highlights are guarantees or calendar dates. No speculative sales,
// staffing changes or random story choices are made for a future week.
export function outlook(g:Game,rows=datesFor(g)){
  const upcoming=[]
  for(let week=g.week;week<=Math.min(g.week+3,campaignWeeks);week++){
    const facts=rows.filter(d=>d.week===week).map(d=>d.summary)
    const opening=jobs.find(j=>j.start===week)
    if(opening&&!g.agreements?.some(a=>jobs[a.period].start===week))facts.push('委托开放')
    if(week>=23)facts.push(conditions[weather(week)].label)
    const met=visited(g,week),night=reserved(g,week)
    if(met)facts.unshift('已赴约 · '+cast[met.id].name)
    else if(night)facts.unshift('约了'+cast[night.id].name)
    if(g.reminders?.[week])facts.unshift(g.reminders[week])
    upcoming.push({week,facts})
  }
  return upcoming
}
