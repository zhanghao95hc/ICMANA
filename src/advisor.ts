import { projectAccounts } from './engine.ts'
import {cast,coast,contracts,labStats,has,pad,people,sequel,statLabel} from './model.ts'
import type {Action, ActionId, Game} from './model.ts'
import {canSign,clientDemand,designReady,estimates,plannedEffect,forecastCash,goal,licenseWindow,preview,reason,researchTargets,retestLots,scheduleLabel,tapeCost} from './rules.ts'
import {allClips,coastForecast,objective,stationModes,weather} from './coast.ts'
import {nextStation,scenarios} from './coastPlan.ts'
import {certGoal,deliveryGoal} from './enterprise.ts'
import {jobs,requirementsFor,signedJob,windowAt} from './commissions.ts'
import {payment} from './finance.ts'

export function offerPreview(g:Game,choice:0|1,projection=projectAccounts(g)){
  const period=jobs[windowAt(g)]
  const item=period.choices[choice]
  const current=requirementsFor(g,item)
  const goals=requirementsFor(projection,item).map((r,i)=>({...r,now:current[i].value}))
  const pending=goals.filter(r=>!r.ready)
  const missing=pending.map(r=>r.name+' '+(r.target-r.value)+r.unit).join('、')
  return {item,goals,missing,passes:!pending.length,due:g.week===period.end}
}
export function deadline(g:Game){
  const a=signedJob(g)
  if(!a||a.result||jobs[a.period].end!==g.week)return null
  return offerPreview(g,a.choice)
}

// Advisory only. It never spends a management action, signs a deal or changes
// a player's existing schedule. Stage each half-week before choosing the next.
export function deskAdvice(g:Game){
  const staged=preview(g)
  const close=projectAccounts(g)
  const f=forecastCash(g)
  const result:{title:string,note:string,level:'risk'|'ok'|'notice'}[]=[]
  const advice=(title:string,note:string,level:'risk'|'ok'|'notice'='notice')=>result.push({title,note,level})
  if(f.amount<0)advice('周末现金可能不足','当前预计差 '+(-f.amount)+' 万。先接技术外包，或增加本周出货。剧情、签字和委托验收还会影响余额。','risk')
  if(g.ledger&&g.tapeWeek){
    const term=payment(g,f.ships,'term'),spot=payment(g,f.ships,'spot')
    if(term.due>0&&g.ledger.mode==='term'&&f.amount<f.fixed*2)advice('留意回款时间','本周尾款 '+term.due+' 万下周才到。可在收支账本改成贴现，少收 '+spot.discount+' 万，本周多收 '+(spot.current-term.current)+' 万。','risk')
    else if(spot.discount&&g.ledger.mode==='spot'&&f.amount-spot.current+term.current>=f.fixed*2)advice('本周周转充足','收支账本改用正常账期，可以省下 '+spot.discount+' 万贴现费。下周再收 '+term.due+' 万。')
  }
  if(!g.tapeWeek){
    const cost=tapeCost(staged)
    const c=contracts[g.route]
    const progress=labStats.map((key,i)=>({key,short:c.thresholds[i]-close[key]})).sort((a,b)=>b.short-a.short)[0]
    const offer=licenseWindow(g)
    if(offer)advice(offer.title,offer.note)
    else{
      if(!designReady(close)){
        if(staged.design<30&&progress.key==='layout')advice('先做电路设计','版图需要设计达到 30%。'+(g.plan.length===2?'下周先补设计。':'先排电路设计，再看版图是否解锁。')+'日程按顺序生效。')
        else advice('先补'+statLabel[progress.key],'算上周末团队推进，'+statLabel[progress.key]+'还差 '+progress.short+' 点。'+(staged.morale<40?'先休整可以恢复研发效率。':'可以在周计划里比较两种排法。'))
      }else advice(designReady(g)?'三项研发已达标':'预计周末研发达标','预计标准工艺良率 '+estimates(close).yield+'%。流片前可以调查杂音，或去研发中心调试前端。','ok')
      if(f.amount<cost||g.week>=7){
        const ready=canSign(close)
        advice('标准流片预留 '+cost+' 万','扣除固定支出再签字。'+(f.amount<cost?'当前还差 '+(cost-f.amount)+' 万。':ready?'预计基本签字条件齐备。':g.week<8?'第 8 周开放签字。':'仍需补齐研发进度。')+'优化封装另需 32 万。',f.amount<cost?'risk':ready?'ok':'notice')
      }
      if(!has(g,'bench')&&g.week<7)advice('不占日程的研发机会','研发中心的前端调试和电路挑战都可即时验收。先调试，再安排余下工作。')
    }
  }else{
    const target=coast(g)?objective(g).ship:sequel(g)?deliveryGoal(g):contracts[g.route].goal
    const lacking=Math.max(0,target-g.shipped-f.ships)
    if(coast(g)){
      const req=objective(g),obs=coastForecast(g)
      const next=nextStation(g)
      if(next){
        const name=next.name
        const hint=g.stock<next.parts?'先生产，并在海图把留货调到至少 '+next.reserve+' 批。':next.lock?'建站暂不可用。'+next.lock+'。':'点「群岛海图」即可建站，新站本周就能收录。'
        advice('在'+name+(g.isles.stations.length?'增设监测站':'架起第一站'),
          '需要 '+next.parts+' 批现货、'+next.cash+' 万和 1 次事务。'+hint,'risk')
      }
      if(obs.active<g.isles.stations.length)advice('有站点在等待补电','本周有 '+(g.isles.stations.length-obs.active)+' 站电量不足，试试切到节能档，或派补给船。','risk')
      else if(g.week<32&&weather(g.week+1)==='rain')advice('下周有暴雨','轮换监听档位或提前给低电量监测站补能。燕尾港与长风屿还有电力。')
      if(g.isles.reserve>0&&g.week>=31)advice('留货线仍为 '+g.isles.reserve+' 批','海图调至 0 批，才能把库存全部卖给客户。',lacking?'risk':'notice')
      if(allClips(g)+obs.clips<req.clips){
        const {selected,best}=scenarios(g)
        const shift=best.clips>selected.clips?'切至'+stationModes[best.mode].name+'档预计共收 '+best.clips+' 段。':'可调谐、补能或加站。'
        const tip=selected.need?'距目标还差 '+selected.need+' 段。'+shift:'预计达标，记得检查外售和站数。'
        advice('本周预计收录 '+obs.clips+' 段','按当前档位和天气，到过境时预计共收 '+selected.clips+' 段。'+tip,selected.need?'risk':'ok')
      }
    }else if(sequel(g)&&close.company.quality<certGoal(g))advice('还差 '+(certGoal(g)-close.company.quality)+' 点认证','安排封装加固或现场标定。去两处栖川地点踏查，还能免费校时。')
    else if(!sequel(g)&&close.yield<contracts[g.route].yieldGoal)advice('量产前先修调','良率还差 '+(contracts[g.route].yieldGoal-close.yield)+' 点。修调放在生产之前，同一批晶圆能获得更多成品。')
    advice(lacking?'预计还差 '+lacking+' 批外售':'外售任务已覆盖',lacking?(close.orders===0?'订单不够，安排开拓订单，或投放宣发并留意签约周。':'有订单在等，安排批量生产。周末按现货与订单自动交付。'):'可以腾出日程补齐其他目标，或和同伴一起休息。',lacking?'notice':'ok')
  }
  const a=signedJob(g)
  if(a&&!a.result){
    const w=jobs[a.period],d=w.choices[a.choice]
    const {goals,missing,due,passes}=offerPreview(g,a.choice,close)
    const hints={boards:'研发中心的电路挑战不占日程。',synced:'踏查两处后，回工作室提交校时。',releases:'只计算完成签约的投放，至少提前一周宣发。',focus:'在安排工位里查看专注预览。',tape:'调谐三站后到折青灯塔找回旧磁带。'}
    const prompt=d.checks.find(([k],i)=>k in hints&&!goals[i].ready)?.[0]
    const when=due?'本周末验收。':'第 '+pad(w.end)+' 周末验收。'
    const note=passes?(due?'预计通过，另收 '+d.pay+' 万。':'预计本周末达标，保持到验收即可。'):'按已排日程，周末还差'+missing+'。'+(prompt?hints[prompt as keyof typeof hints]:'')
    result.unshift({title:'委托 · '+d.name,note:when+note,level:due&&!passes?'risk':passes?'ok':'notice'})
  }
  if(g.partner&&!has(g,g.partner+'-after')&&g.meetings[g.partner]===3)advice('一场单独的约会',cast[g.partner].name+'还在等你。第四次邀约的决定会影响后续对话。')
  return {tips:result,goal:goal(staged)}
}

function candidates(g:Game,plan:Action[]){
  const p=preview(g,plan)
  const f=forecastCash({...g,plan})
  const q:(ActionId|Action)[]=[]
  const liquidity:('consult'|'pitch')[]=['consult','pitch']
  const fee=(id:'consult'|'pitch')=>plannedEffect(p,{id}).cash??0
  liquidity.sort((a,b)=>fee(b)-fee(a))
  if(f.amount<15||!g.tapeWeek&&g.week>=6&&g.week<=10&&f.amount<tapeCost(p)+8)q.push(...liquidity)
  const canPitch=clientDemand(g,'pitch').count<2
  if(p.morale<40)q.push('rest')
  const a=signedJob(g)
  let delivery=0
  if(a){
    const w=jobs[a.period],d=w.choices[a.choice]
    for(const [key,target] of d.checks){
      if(key==='shipped'||key==='orders')delivery=Math.max(delivery,target)
      if(key==='visits'&&p.company.heard.length<target){
        const person=people.find(k=>!p.company.heard.includes('trip-'+k))
        if(person)q.push({id:'survey',person})
      }
      if(key==='clues'&&g.week!==1&&p.clues.length<target){
        const person=people.find(k=>!p.clues.includes(k))
        if(person)q.push({id:'explore',person})
      }
      if(key==='morale'&&w.end===g.week&&p.morale<target)q.push('rest')
      if(key==='quality'&&p.company.quality<target)q.push('harden','fieldTest')
      if(key==='yield'&&g.tapeWeek&&p.yield<target)q.push('trim')
      if((key==='design'||key==='verify'||key==='layout')&&!p.tapeWeek&&p[key]<target&&w.end<=g.week+1)q.push(key)
    }
  }
  if(!g.tapeWeek){
    const target=researchTargets(g)
    const deficits=target?labStats.map((k,i)=>({k,d:target[i]-p[k]})).sort((a,b)=>b.d-a.d):[]
    if(g.week===1&&p.design<30)q.push('design')
    if(g.week===1&&p.layout<30)q.push('layout')
    if(!target)q.push(...liquidity)
    if(deficits.length&&deficits.every(t=>t.d>=14))q.push('review')
    for(const {k,d} of deficits)if(d>0)q.push(k)
    if(p.morale<65)q.push('rest')
    if(g.week<=8&&!has(p,'license')&&f.amount>tapeCost(p)+65)q.push('license')
    // Retain enough for the first production run after the foundry invoice.
    if(g.week>=6&&g.week<=10&&f.amount<tapeCost(p)+f.fixed+42)q.push(...liquidity)
    if(canPitch)q.push('pitch')
    else if(p.morale>=65&&clientDemand(g,'consult').count<2)q.push('consult')
    q.push('review')
  }else{
    const shortage=Math.max(delivery,coast(g)?objective(g).ship:sequel(g)?deliveryGoal(g):contracts[g.route].goal)-g.shipped
    const unbuilt=coast(g)&&g.isles.stations.length<objective(g).sites
    const fShort=coast(g)?Math.max(0,Math.min(45,g.isles.reserve)):0
    if(unbuilt&&p.stock<35)q.push('produce')
    if(!sequel(g)&&!coast(g)&&p.yield<contracts[g.route].yieldGoal)q.push('trim')
    if(sequel(g)&&p.company.quality<certGoal(p))q.push('harden','fieldTest')
    if(shortage>0&&p.orders<Math.min(shortage,30))q.push('order')
    if(shortage>0&&p.stock-fShort<Math.min(p.orders,shortage,45))q.push('produce')
    if(p.yield<94)q.push('trim')
    if(p.morale<75)q.push('rest')
    if(retestLots(p).length&&p.orders>p.stock)q.push('screen')
    if(p.stock<fShort+Math.min(40,p.orders)&&p.morale>=60&&f.amount>f.fixed+40)q.push('produce')
    if(canPitch)q.push('pitch')
    q.push('order','produce')
  }
  q.push('rest')
  return q
}
export function propose(g:Game){
  const plan=[...g.plan]
  while(plan.length<2){
    const action=candidates(g,plan).map(v=>typeof v==='string'?{id:v}:v).find(a=>!reason(g,a,plan))
    if(!action)break
    plan.push(action)
  }
  return {plan,added:plan.slice(g.plan.length).map(scheduleLabel),balance:forecastCash({...g,plan}).amount}
}
