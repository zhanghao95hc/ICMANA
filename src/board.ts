import {shiftCall} from './switchboard.ts'
import {fitLock,installPrice,linked,operations,tools} from './workcell.ts'
import type {Operation,Tool} from './workcell.ts'
import {placementName,spotModes,spotOpportunity} from './spot.ts'
import type {Placement} from './spot.ts'
import {loadsName,offerName,signature,signable} from './delivery.ts'
import type {Bid} from './delivery.ts'
import {followChoices,followLock,followName} from './fieldNotes.ts'
import type {Follow} from './fieldNotes.ts'
import {rememberForecast} from './marketBook.ts'
import {benchmark} from './projection.ts'
import {dueWeek, orderIssue, reserved, reticle, shuttles} from './foundry.ts'
import type { Mask, Shuttle } from './foundry.ts'
import { adjustment, auditFee, backing, floats, floatShares, ipoLock, offer } from './capital.ts'
import { campusLock, floorPrice, headcount, leftToDo, mixCrew, pinned, projectLimit, projectSeats, seatsIn, supervisors } from './departments.ts'
import { creditBlocked, creditLimit, industryForecast, modes } from './industry.ts'
import { maxPrice, minPrice, paceLimit, revisionCost, tenderLock, termsFor } from './market.ts'
import { profiles } from './model.ts'
import type { Game, Staff } from './model.ts'
import { availablePlan, forecastCash, preview } from './rules.ts'
import { adLevels, business, campuses, canRun, catalogue, count, dealKinds, departments, deptIds, emptyCrew, freshProject, funds, newGrowth, policyIds, shifts, sites, turn, variantIds, variants } from './venture.ts'
import type { Crew, Dept, Growth, Project, Recipe, Shift, Site, Sku, Variant } from './venture.ts'

export const teams = {
  small:{name:'起步小队',crew:{rd:2,qa:1,fab:2,sales:1}},
  design:{name:'研发小组',crew:{rd:3,qa:2,fab:0,sales:0}},
  volume:{name:'交付小组',crew:{rd:0,qa:1,fab:4,sales:3}}
} as const
export type Decision =
  | {kind:'answerCall',id:Sku,code:string,week:number,pick?:0|1}
  | {kind:'fit',site:Site,tool:Tool,sku?:Sku}
  | {kind:'dispatch',site:Site,sku?:Sku,mode:Operation}
  | {kind:'book',run:Shuttle,mask:Mask}
  | {kind:'unbook'}
  | {kind:'track'}
  | {kind:'follow',id:Sku,choice:Follow}
  | {kind:'batch',remember?:boolean,track?:boolean,updates:{id:Sku,recipe:Recipe}[]}
  | {kind:'space',site:Site,change:1|-1}
  | {kind:'crew',site:Site,crew:Crew}
  | {kind:'move',source:Site,site:Site,crew:Crew}
  | {kind:'dept',dept:Dept,shift:Shift,lead?:Staff}
  | {kind:'start',id:Sku,withTeam?:boolean}
  | {kind:'allocate',id:Sku,slots?:Crew}
  | {kind:'tune',id:Sku,recipe:Recipe}
  | {kind:'stop'|'resume'|'retire',id:Sku}
  | {kind:'revise',id:Sku,variant?:Variant}
  | ({kind:'supply',id:Sku}&Bid)
  | {kind:'spot',id:Sku,week:number,mode:Placement}
  | {kind:'invest',share:number}
  | {kind:'audit'|'withdraw'}
  | {kind:'ipo',share:number}
  | {kind:'payout',rate:0|15|30}
  | {kind:'issue'|'buyback'|'conserve'|'reorganize'}
  | {kind:'mode',mode:keyof typeof modes}

const validCrew=(a:Crew)=>deptIds.every(k=>Number.isSafeInteger(a[k])&&a[k]>=0&&a[k]<=1200000)
const sameCrew=(a:Crew,c:Crew)=>deptIds.every(k=>a[k]===c[k])
export const recipeOf=({price,pace,ads,priority,policy='fixed'}:Recipe):Recipe=>({price,pace,ads,priority,policy})
export function validRecipe(p:Project,r:Recipe){
  return (r.policy===undefined||policyIds.includes(r.policy))&&Number.isInteger(r.price)&&r.price>=minPrice(p)&&r.price<=maxPrice(p)&&
    Number.isInteger(r.pace)&&r.pace>=0&&r.pace<=paceLimit(p)&&adLevels.some(n=>n===r.ads)&&[1,2,3].includes(r.priority)
}
export function employmentCost(now:Crew,next:Crew){
  let fee=0,compensation=0,added=0,lost=0
  for(const k of deptIds){
    const n=next[k]-now[k]
    if(n>0){fee+=n*departments[k].fee;added+=n}
    if(n<0){compensation+=-n*departments[k].pay;lost-=n}
  }
  return {fee,compensation,added,lost,total:fee+compensation}
}
function checkCapacity(g:Game,b:Growth,k:Site){
  const taken=count(b.sites[k].crew),capacity=seatsIn(g,k,b)
  if(taken>capacity)return '还缺 '+(taken-capacity)+' 个普通工位'
  const total=headcount(b), fixed=pinned(b)
  for(const d of deptIds)if(fixed[d]>total[d])return '先解除'+departments[d].name+'部的固定分配'
  return ''
}
export function openLock(g:Game,id:Sku,b=business(g)){
  if(b.projects.some(p=>p.id===id))return '该项目已经立项'
  if(catalogue[id].week>turn(g))return '第 '+catalogue[id].week+' 周开放'
  if(projectSeats(b)>=projectLimit(b))return '项目席位已满，扩租一层或结项后再试'
  return ''
}
type Bill = {title:string,points:number,cost:number,raised:number}
function draft(g:Game,b:Growth,d:Decision,bill:Bill):string {
  const p='id' in d?b.projects.find(item=>item.id===d.id):undefined
  if('id' in d&&d.kind!=='start'&&!p)return '找不到这个项目'
  switch(d.kind){
    case 'answerCall':{
      const call=shiftCall(g,b)
      if(!call||call.week!==d.week||call.id!==d.id||call.ring.code!==d.code)return '这通来电已经结束'
      if(d.pick!==undefined&&d.pick!==0&&d.pick!==1)return '请选择回复'
      if(b.onCall?.pick===d.pick)return d.pick===undefined?'没有待撤回的回复':'已选中这项安排'
      bill.points=0
      bill.title=d.pick===undefined?'撤回值班安排':call.ring.picks[d.pick][1]
      if(d.pick===undefined)delete b.onCall
      else b.onCall={code:d.code,week:d.week,id:d.id,pick:d.pick}
      return ''
    }
    case 'fit':
    case 'dispatch':{
      if(!sites.includes(d.site))return '园区不存在'
      const rig=b.rigs?.[d.site]
      const name=campuses[d.site].name
      if(d.sku!==undefined){
        const line=b.projects.find(item=>item.id===d.sku)
        if(!line||line.shelved)return '项目未立项或已封存'
        const other=linked(b,d.sku)
        if(other&&other!==d.site)return '请先在'+campuses[other].name+'解除该项目的派工'
      }
      if(d.kind==='fit'){
        const why=fitLock(g,d.site,d.tool,b)
        if(why)return why
        bill.cost=installPrice(b,d.site,d.tool)
        bill.title=name+(rig?'换装':'安装')+tools[d.tool].name+(d.sku?' · '+catalogue[d.sku].name:'')+' · 下周投用'
        const cells=b.rigs??={}
        cells[d.site]={tool:d.tool,mode:'normal',born:turn(g),wear:0,...(d.sku?{sku:d.sku}:{})}
        return ''
      }
      if(!rig||typeof d.mode!=='string'||!Object.hasOwn(operations,d.mode))return '请选择已安装的设备与工作方式'
      if(rig.mode===d.mode&&rig.sku===d.sku)return '已按此方案派工'
      if(d.mode==='care'&&!rig.wear)return '无需保养'
      bill.title=name+tools[rig.tool].name+' · '+(d.sku?catalogue[d.sku].name:'解除派工')+' · '+operations[d.mode]
      bill.points=0
      rig.mode=d.mode
      if(d.sku)rig.sku=d.sku
      else delete rig.sku
      return ''
    }
    case 'book':{
      if(b.wafer)return '上一张光罩尚在生产'
      if(!d.mask||!Array.isArray(d.mask.tiles)||!Array.isArray(d.mask.trim))return '光罩排版无效'
      const order={week:turn(g),run:d.run,tiles:d.mask.tiles,trim:d.mask.trim,...(d.mask.pilot!==undefined?{pilot:d.mask.pilot}:{})}
      const why=orderIssue(order,b)
      if(why)return why
      const q=reticle(order)
      if(!q.good)return '没有可交付的合格批次，请调整排版'
      if(funds(g)<q.fee)return '代工需可用资金 '+q.fee+' 万'
      bill.title='委托拼片 · '+shuttles[d.run].name+'档'
      b.wafer=structuredClone(order)
      return ''
    }
    case 'unbook':{
      if(!b.wafer||b.wafer.week!==turn(g)||!(b.after?.spent??g.company.spent))return '只能在下单当周撤回'
      bill.points=-1
      bill.title='撤回拼片 · 归还一次事务'
      delete b.wafer
      return ''
    }
    case 'follow':{
      if(!followChoices.includes(d.choice))return '回访方式无效'
      const lock=followLock(b,d.id,turn(g))
      if(lock)return lock
      b.fieldNotes![d.id]!.plan={kind:d.choice,week:turn(g)}
      bill.title=catalogue[d.id].name+'回访 · '+followName[d.choice]
      return ''
    }
    case 'track':
      bill.points=0
      bill.title=b.benchmark?'更新四周对照':'记录四周预测'
      return b.projects.length?'':'先成立一个自主项目'
    case 'batch':{
      bill.points=0
      bill.title='应用多项目方案'
      if(!Array.isArray(d.updates)||!d.updates.length||d.updates.length>b.projects.length)return '先调整本周方案'
      const updated=new Set<Sku>()
      let changed=false
      for(const item of d.updates){
        const project=b.projects.find(p=>p.id===item?.id)
        if(!project||!project.edition||project.paused||updated.has(project.id))return '请选择不同的在售项目'
        if(!item.recipe||!validRecipe(project,item.recipe))return '方案超出项目的可选范围'
        const next=recipeOf(item.recipe)
        changed ||= JSON.stringify(recipeOf(project))!==JSON.stringify(next)
        Object.assign(project,next)
        updated.add(project.id)
      }
      return changed?'':'方案没有变化'
    }
    case 'space':{
      const park=b.sites[d.site], lease=d.change===1
      bill.title=(lease?park.floors?'扩租':'进驻':'退租')+campuses[d.site].place+' · 一层'
      const block=campusLock(g,d.site)
      if(block)return block
      if(lease&&park.floors>=100000)return '已达园区用地上限'
      if(!lease&&!park.floors)return '没有可退楼层'
      bill.cost=lease?floorPrice(b,d.site):0
      park.floors+=d.change
      if(projectSeats(b)>projectLimit(b))return '退租后研发空间不足，请先结项'
      return checkCapacity(g,b,d.site)
    }
    case 'crew':{
      const row=b.sites[d.site]
      if(!validCrew(d.crew))return '人数应为非负整数'
      const block=campusLock(g,d.site)
      if(block)return block
      if(sameCrew(row.crew,d.crew))return '先调整人数'
      const cost=employmentCost(row.crew,d.crew)
      bill.cost=cost.total
      bill.title=campuses[d.site].name+' · '+[cost.added?'扩招 '+cost.added+' 人':'',cost.lost?'解约 '+cost.lost+' 人':''].filter(Boolean).join('，')
      const before=headcount(b)
      row.crew={...d.crew}
      mixCrew(b,before)
      return checkCapacity(g,b,d.site)
    }
    case 'move':{
      const block=campusLock(g,d.site)
      if(block)return block
      if(!validCrew(d.crew)||!count(d.crew))return '请选择要调动的人员'
      if(d.source===d.site)return '请选择另一个园区'
      const src=b.sites[d.source].crew,dst=b.sites[d.site].crew
      if(deptIds.some(k=>src[k]<d.crew[k]))return '调出人数超过现有人员'
      for(const k of deptIds){src[k]-=d.crew[k];dst[k]+=d.crew[k]}
      bill.title=campuses[d.source].name+'调往'+campuses[d.site].name+' · '+count(d.crew)+' 人'
      bill.cost=count(d.crew)
      return checkCapacity(g,b,d.site)
    }
    case 'dept':{
      bill.points=0
      const k=d.dept,t=b.teams[k]
      if(!Object.hasOwn(shifts,d.shift))return '排班无效'
      if(d.lead&&!supervisors(g,k).includes(d.lead))return '这位专员目前无法带队'
      if(d.lead&&deptIds.some(other=>other!==k&&b.teams[other].lead===d.lead))return '这位专员正负责其他部门'
      if(d.lead===t.lead&&d.shift===t.shift)return '排班和负责人未调整'
      t.shift=d.shift
      if(d.lead)t.lead=d.lead
      else delete t.lead
      bill.title=departments[k].name+'部 · '+profiles[d.lead??departments[k].founder].name+'带队 · '+shifts[d.shift].name
      return ''
    }
    case 'start':{
      const why=openLock(g,d.id,b)
      if(why)return why
      const spec=catalogue[d.id]
      bill.title='立项 · '+spec.name
      bill.cost=spec.fee
      if(d.withTeam){
        if(count(headcount(b)))return '已有部门员工，请直接立项或单独扩招'
        const crew=teams.small.crew
        bill.cost+=employmentCost(b.sites.bay.crew,crew).total
        bill.points++
        bill.title+='，临津扩招 6 人'
        b.sites.bay.crew={...crew}
        mixCrew(b,emptyCrew())
        const block=checkCapacity(g,b,'bay')
        if(block)return block
      }
      b.projects.push(freshProject(d.id,turn(g)))
      return ''
    }
    case 'allocate':{
      bill.points=0
      if(p!.paused)return '恢复项目后再分配'
      const c=d.slots
      if(c){
        if(!validCrew(c))return '人数应为非负整数'
        const total=headcount(b), reserved=pinned(b,d.id)
        for(const k of deptIds)if(c[k]+reserved[k]>total[k])return departments[k].name+'仅余 '+(total[k]-reserved[k])+' 人可分配'
        if(p!.slots&&sameCrew(p!.slots,c))return '分配没有变化'
        p!.slots={...c}
      }else{
        if(!p!.slots)return '项目正在自动调度'
        delete p!.slots
      }
      bill.title=c?'固定 '+count(c)+' 人给'+catalogue[d.id].name:catalogue[d.id].name+'恢复自动调度'
      return ''
    }
    case 'tune':{
      if(p!.shelved)return '先启封项目'
      bill.points=0
      if(!validRecipe(p!,d.recipe))return '报价、投产量或预算不在可选范围'
      const next=recipeOf(d.recipe)
      if(JSON.stringify(recipeOf(p!))===JSON.stringify(next))return '方案没有变化'
      Object.assign(p!,next)
      bill.title=catalogue[d.id].name+' · 每批 '+next.price+' 万 · 周投产上限 '+next.pace+' 批'
      return ''
    }
    case 'spot':{
      const offer=spotOpportunity(g,b)
      if(!offer||d.week!==turn(g)||d.id!==offer.id||!spotModes.includes(d.mode))return '询单已过期或产品不匹配'
      if(p!.spot)return '本周现货单已确认'
      p!.spot={week:d.week,mode:d.mode}
      const outcome=estimatedIndustry({...g,growth:b}).lines.find(x=>x.record.id===d.id)?.record.spot
      if(!outcome?.qty)return d.mode==='spare'?'本周预计没有余货':'自提与长单之后没有可交库存'
      bill.title='现货单 · '+offer.buyer.name+' · '+catalogue[offer.id].name+' · '+placementName[d.mode]
      return ''
    }
    case 'supply':{
      if(!dealKinds.includes(d.deal))return '不支持的长单'
      if(!p)return '仅在售产品能接单'
      const issue=signable(b,p,turn(g),d)
      if(issue)return issue
      const why=tenderLock(g,d.id,d.deal,b,d.renewal?.plan==='repair')
      if(why)return why
      p!.supply=signature(d,turn(g))
      const terms=termsFor(d.id,p!.supply)
      bill.title=(d.renewal?'续签':'签下')+terms.client+' · '+catalogue[d.id].name+
        (d.renewal?' · '+offerName[d.renewal.plan]:'')+(p!.supply.loads?' · '+loadsName[p!.supply.loads]:'')
      return ''
    }
    case 'stop':
    case 'resume':{
      bill.points=0
      if(p!.supply)return '请先履行完长单'
      if(p!.spot)return '请等本周现货单结算'
      if(reserved(b,d.id))return '请先等待第 '+dueWeek(b.wafer!)+' 周拼片到货，或撤回本周订单'
      const pause=d.kind==='stop'
      if(p!.paused===pause)return pause?'项目已暂停':'项目正在运行'
      if(!pause&&p!.shelved){
        if(projectSeats(b)>=projectLimit(b))return '项目席位已满，扩租后可启封'
        delete p!.shelved
      }
      p!.paused=pause
      if(pause)delete p!.slots
      bill.title=(pause?'暂停':'恢复')+catalogue[d.id].name
      return ''
    }
    case 'retire':
      if(reserved(b,d.id))return '拼片到货前不能结束项目'
      if(p!.supply)return '请先履行完长单'
      if(p!.spot)return '请等本周现货单结算'
      if(b.onCall?.id===d.id)delete b.onCall
      for(const rig of Object.values(b.rigs??{}))if(rig.sku===d.id)delete rig.sku
      b.projects=b.projects.filter(line=>line.id!==d.id)
      bill.title='结束'+catalogue[d.id].name+' · 报废余货 '+p!.stock+' 批'
      return ''
    case 'revise':
      if(p!.paused||!p!.edition||p!.revising)return '仅在售且未改版的产品可立项改版'
      if(d.variant!==undefined&&!variantIds.includes(d.variant))return '请选择改版路线'
      p!.target=d.variant??p!.variant??'standard'
      bill.cost=revisionCost(p!,p!.target)
      p!.design=0
      p!.test=0
      p!.revising=true
      p!.outlay+=bill.cost
      bill.title=catalogue[d.id].name+' · 启动第 '+(p!.edition+1)+' 版 · '+variants[p!.target].name
      return ''
    case 'invest':{
      if(b.capital.partner||b.capital.audit||b.capital.listing)return '本轮引资已结束'
      const deal=backing.find(t=>t.share===d.share)
      if(!deal)return '没有这份报价'
      bill.raised=deal.cash
      b.capital.partner={week:turn(g),share:d.share}
      bill.title=deal.name+' · 出让 '+d.share+'%'
      return ''
    }
    case 'audit':{
      if(b.capital.audit)return '已经递交申请'
      const why=ipoLock(g,b)
      if(why)return why
      b.capital.audit=turn(g)
      bill.cost=auditFee
      bill.title='启动 IPO 审计'
      return ''
    }
    case 'withdraw':
      if(!b.capital.audit||b.capital.listing)return '当前没有可撤回的申请'
      delete b.capital.audit
      bill.title='撤回上市申请'
      bill.points=0
      return ''
    case 'ipo':{
      if(!b.capital.audit)return '请先启动审计'
      const why=ipoLock(g,b)
      if(why)return why
      if(!floats.some(n=>n===d.share))return '不支持这个发行比例'
      bill.raised=offer(b,d.share).cash
      b.capital.listing=floatShares(b,d.share,turn(g))
      delete b.capital.audit
      bill.title='挂牌上市 · 发行 '+d.share+'%'
      return ''
    }
    case 'reorganize':{
      if(!b.after||!creditBlocked(g)&&b.after.cash>=0)return '仅限长期经营的透支危机'
      if(b.after.reorganized===turn(g))return '本周已经重整'
      if(b.wafer?.week===turn(g))return '请先撤回本周拼片订单'
      if(b.wafer){delete b.wafer;b.after.notes.push('在途拼片随业务移交，已付费用不退')}
      // An external operator assumes leases and outstanding delivery
      // obligations in return for the inventory and staff transfer. No new
      // money is credited and no revenue is booked. Keep every design.
      bill.points=0
      bill.title='移交业务并封存项目'
      b.after.mode='service'
      b.after.reorganized=turn(g)
      b.after.notes.push('业务重整 · 移交租约、团队、长单和库存，项目封存')
      delete b.onCall
      if(b.rigs){delete b.rigs;b.after.notes.push('封测设备随园区一并移交')}
      for(const id of sites)b.sites[id]={floors:0,crew:emptyCrew()}
      for(const id of deptIds){
        b.teams[id].shift='normal'
        b.teams[id].stress=0
        b.teams[id].xp=0
      }
      for(const item of b.projects){
        item.paused=true
        item.shelved=true
        item.stock=0
        item.ads=0
        item.trust=Math.max(12,item.trust-15)
        delete item.slots
        delete item.supply
        delete item.spot
      }
      if(b.capital.listing){
        b.capital.listing.payout=0
        b.capital.listing.mood=Math.max(0,b.capital.listing.mood-30)
      }
      return ''
    }
    case 'conserve':{
      bill.points=0
      bill.title='应用现金保全方案'
      if(!g.growth)return '当前没有自主业务支出'
      const base=bankAtClose(g)
      if(b.capital.listing)b.capital.listing.payout=0
      // Do not strand a signed delivery by blindly disabling a shift.
      // Only include a cut that increases this week's available cash.
      const candidate={...g,growth:b}
      let best=bankAtClose(candidate)
      if(b.after&&b.after.mode!=='service'){
        const old=b.after.mode
        b.after.mode='service'
        const value=bankAtClose(candidate)
        if(value<=best)b.after.mode=old
        else best=value
      }
      for(const k of deptIds){
        const t=b.teams[k],old=t.shift
        if(old!=='sprint'&&old!=='learn')continue
        t.shift='normal'
        const value=bankAtClose(candidate)
        if(value<=best)t.shift=old
        else best=value
      }
      for(const [i,item] of b.projects.entries()){
        if(item.paused||!item.edition)continue
        const budget=item.ads
        if(budget){
          item.ads=0
          const value=bankAtClose(candidate)
          if(value<=best)item.ads=budget
          else best=value
        }
        const r=estimatedIndustry(candidate).lines[i].record
        if(r.stock>0&&r.made>0){
          const limit=item.pace
          item.pace=Math.max(0,r.made-r.stock)
          const value=bankAtClose(candidate)
          if(value<=best)item.pace=limit
          else best=value
        }
      }
      return best>base?'':'当前没有可增加余额的减支项'
    }
    case 'issue':
    case 'buyback':{
      const l=b.capital.listing
      if(!l)return '上市后开放股本调整'
      const a=adjustment(b,turn(g),d.kind)
      if(a.reason)return a.reason
      if(d.kind==='issue')bill.raised=a.cash
      else {bill.cost=a.cash;l.buybacks=(l.buybacks??0)+a.cash}
      l.float=a.share
      l.mood=a.mood
      l.changed=turn(g)
      bill.title=d.kind==='issue'?'增发 · 公众持股上升至 '+a.share+'%':'回购 · 公众持股降至 '+a.share+'%'
      return ''
    }
    case 'payout':
      if(!b.capital.listing)return '上市后开放分红'
      if(![0,15,30].includes(d.rate))return '分红比例无效'
      if(b.capital.listing.payout===d.rate)return '已经采用这个比例'
      b.capital.listing.payout=d.rate
      bill.points=0
      bill.title=d.rate?'分配经营净额的 '+d.rate+'%':'保留全部收益'
      return ''
    case 'mode':
      if(!b.after||!Object.hasOwn(modes,d.mode))return '长期经营后可选'
      if(b.after.mode===d.mode)return '已选择该工作'
      b.after.mode=d.mode
      bill.points=0
      bill.title=modes[d.mode].name
      return ''
  }
}
export const estimatedIndustry=(g:Game)=>industryForecast(g.phase==='plan'?preview(g):g)
export const bankAtClose=(g:Game)=>g.growth?.after?funds(g)+industryForecast(g).change:g.phase==='plan'?forecastCash(g).amount:g.cash
export function boardQuote(g:Game,d:Decision){
  const b=g.growth?structuredClone(g.growth):newGrowth()
  const bill:Bill={title:'公司决策',cost:0,points:1,raised:0}
  const problem=draft(g,b,d,bill)
  const out:Game={...g,growth:b,company:{...g.company},entries:[...g.entries]}
  const change=bill.raised-bill.cost
  const amount=funds(g)+change
  const downsize=d.kind==='crew'&&deptIds.every(k=>d.crew[k]<=business(g).sites[d.site].crew[k])
  if(b.after){b.after.cash=amount;b.after.spent+=bill.points}
  else {out.cash=amount;out.company.spent+=bill.points}
  b.raised+=bill.raised
  b.capital.raised+=bill.raised
  b.investment+=bill.cost
  const reason=!canRun(g)?'结算中，只可查阅':problem?problem:
    bill.points>leftToDo(g)?'本周还需 '+(bill.points-leftToDo(g))+' 次事务':
    d.kind==='answerCall'&&d.pick!==undefined&&b.after&&creditBlocked(out)&&bankAtClose(out)<bankAtClose(g)?'值班方案将超出透支额度':
    (d.kind==='fit'||d.kind==='dispatch')&&b.after&&creditBlocked(out)&&bankAtClose(out)<bankAtClose(g)?'设备方案将超出透支额度，请降低负荷':
    d.kind==='book'&&b.after&&creditBlocked(out)?'代工费用将超出透支额度':
    d.kind==='spot'&&b.after&&creditBlocked(out)?'预计余额会超出透支额度，请先调整排产':
    d.kind==='supply'&&b.after&&creditBlocked(out)?'签单后会超出透支额度，请先安排交付能力或改善现金流':
    b.after&&downsize&&bill.cost>0&&amount< -creditLimit?'补偿后超出透支额度，请分批缩编':
    bill.cost>0&&amount<0&&!(b.after&&downsize)?'资金不足，还差 '+(-amount)+' 万':
    !b.after&&availablePlan(out).length!==g.plan.length?'与已排日程冲突，请先调整日程':''
  if(!reason&&(d.kind==='track'||d.kind==='batch'&&d.track))b.benchmark=benchmark(out)
  if(!reason&&(d.kind==='track'||d.kind==='batch'&&(d.remember||d.track))){
    const forecast=industryForecast(out.phase==='plan'?preview(out):out)
    rememberForecast(b,forecast.closing)
  }
  if(!reason&&d.kind!=='book'&&(bill.points>0||d.kind==='withdraw')){
    const notes=b.after?.notes??out.entries
    notes.push(bill.title+(change?'　'+(change>0?'融资 +':'支出 −')+Math.abs(change)+' 万':''))
  }
  return {...bill,reason,amount,next:reason?g:out}
}
export const decide = (g:Game,d:Decision) => boardQuote(g,d).next
