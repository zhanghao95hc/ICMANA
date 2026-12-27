import {deskPayment} from './operatingIncome.ts'
import { deptIds } from './venture.ts'
import { capacityLock } from './departments.ts'
import {exhibitAt,exhibitInfo,placedCase} from './exhibit.ts'
import { appointmentScene, trackTitle, trainingFee } from './careers.ts'
import { condition, currentFloor, desks, square, workplace, reconcileOffice } from './workplace.ts'
import { cast, has, isNewcomer, pct, profiles, sequel } from './model.ts'
import type { Beat, Building, Career, Campaign, Game, Lead, Staff, Town } from './model.ts'
import { activeRiver, basePay, built, senior, campaignLock, constructionLock, expectedIncome, hired, locations, onBoard, placementCost, placementLock, projection, remaining, stationed, townName, channels, dueWeek } from './enterprise.ts'
import { availablePlan, flag, forecastCash, payroll } from './rules.ts'
import { campaignStory, staffStory, dayOff, recruitIntro } from './officeStories.ts'
import { scene } from './scenes.ts'
import { clockOffset, siteCount } from './enterprise.ts'

export type Directive=
  | {kind:'build'|'leave',id:Building}
  | {kind:'post',id:Staff,town:Town,desk?:number}
  | {kind:'release',id:Staff}
  | {kind:'appoint',id:Staff,track:Career}
  | {kind:'media',id:Campaign,face:Lead}
  | {kind:'holiday',id:Lead}
  | {kind:'note',id:Staff|'pair'|'chi-field'|'tao-field'}
export const noteKeys=['chi','tao','du','cheng','gao','su','chi-field','tao-field','pair'] as const
export type LetterKey=typeof noteKeys[number]
function chosenDesk(g:Game,town:Town,desk?:number){
  return desks(currentFloor(g.company,town)).find(p=>!p.owner&&(desk===undefined||p.id===desk))
}

export function noteLock(g:Game,id:LetterKey){
  const c=g.company
  if(c.mail.includes(id))return '已读'
  if(id==='pair'){
    if(!hired(g,'du')||!hired(g,'cheng'))return '同时聘请杜若和程屿'
    if(!c.mail.includes('du')||!c.mail.includes('cheng'))return '先读两人的来信'
    if(c.connection<6)return '默契 '+c.connection+' / 6 · 近邻 +3，同城 +2，异地 +1'
    return ''
  }
  const field=id==='chi-field'||id==='tao-field'
  const s=field?id==='chi-field'?'chi':'tao':id
  const post=c.team[s]
  if(!post)return '等待'+profiles[s].name+'入职'
  if(field&&!c.mail.includes(s))return '先读入职来信'
  const need=field?3:isNewcomer(s)?1:2
  return post.experience<need?'在职满 '+need+' 周开放':''
}
export const unread=(g:Game)=>noteKeys.filter(k=>!noteLock(g,k))
export function holidayLock(g:Game,p:Lead){
  if(has(g,'holiday-'+p))return '已赴约'
  if(!onBoard(g,p)&&g.partner!==p)return '请先招募'+cast[p].name
  if(g.week<5)return '第 5 周开放'
  if(!g.meetings[p])return '先完成第一次私人邀约'
  if(has(g,'weekend-'+g.week))return '本周已度假'
  return ''
}
export function describeDirective(g:Game,d:Directive){
  switch(d.kind){
    case 'build':return '建设'+locations[d.id].name
    case 'leave':return d.id==='branch'?'退租栖川分部':'撤出'+locations[d.id].name
    case 'post':{
      const seat=chosenDesk(g,d.town,d.desk)
      return (hired(g,d.id)?'调动':'录用')+profiles[d.id].name+'至'+townName[d.town]+(seat?' · '+square(seat):'')
    }
    case 'appoint':return '任命'+profiles[d.id].name+'为'+trackTitle(d.track)
    case 'release':return '与'+profiles[d.id].name+'解除合约'
    case 'media':return channels[d.id].name+' · '+cast[d.face].name
    case 'holiday':return '与'+cast[d.id].name+'共度假日'
    case 'note':return '阅读来信'
  }
}
export function costOf(g:Game,d:Directive){
  switch(d.kind){
    case 'build':return locations[d.id].cost
    case 'post':return placementCost(g,d.id)
    case 'appoint':return trainingFee(g,d.id,d.track)
    case 'release':return basePay(g,d.id)*2
    case 'media':return projection(g,d.id,d.face).cost
    case 'holiday':return 6
    default:return 0
  }
}
function exitReason(g:Game,id:Building){
  const seats=capacityLock(g,id)
  if(seats)return seats
  if(!built(g,id))return '尚未建成'
  if(id==='branch'){
    if(activeRiver(g))return '先调离栖川员工'
    if(g.company.built.some(b=>locations[b].town==='river'&&b!==id))return '先撤出配套设施'
    if(g.company.spent>=2+Number(has(g,'retain-1')))return '本周事务已满'
  }
  if(id==='workshop'&&stationed(g,'river').length>2)return '先腾出车间工位'
  if(id==='annex'){
    if(built(g,'chamber'))return '先撤出可靠性实验室'
    if(stationed(g,'bay').length>1)return '先腾出隔壁工位'
  }
  return ''
}
function requirements(g:Game,d:Directive){
  if(g.phase!=='plan')return '请返回工作室'
  switch(d.kind){
    case 'build':return constructionLock(g,d.id)
    case 'leave':return exitReason(g,d.id)
    case 'post':return placementLock(g,d.id,d.town)||(!chosenDesk(g,d.town,d.desk)?'请选择空工位':'')
    case 'appoint':
      if(!hired(g,d.id))return '尚未录用'
      if(!senior(g,d.id)||g.week<5)return '满四周转正后开放'
      if(g.company.appointments?.[d.id])return '已选职业方向'
      if(d.track!=='expert'&&d.track!=='mentor')return '未知方向'
      return ''
    case 'release':
      if(!hired(g,d.id))return '尚未录用'
      if(g.company.team[d.id]!.joined===g.week)return '入职次周可解约'
      return ''
    case 'media':return campaignLock(g,d.id,d.face)
    case 'holiday':return holidayLock(g,d.id)
    case 'note':return noteLock(g,d.id)
  }
}
function book(g:Game,d:Directive){
  g.company.workplace=workplace(g.company)
  apply(g,d)
  reconcileOffice(g.company)
}
function apply(g:Game,d:Directive){
  const c=g.company
  const cost=costOf(g,d)
  const label=describeDirective(g,d)
  if(d.kind!=='note'){
    c.spent++
    g.cash-=cost
    g.entries.push(label+'　'+(cost?'支出 '+cost+' 万':'无现金支出'))
  }
  switch(d.kind){
    case 'build':
      c.built.push(d.id)
      c.town=locations[d.id].town
      c.view=d.id
      return
    case 'leave':
      c.built=c.built.filter(id=>id!==d.id)
      if(d.id==='branch')c.town='bay'
      if(c.view===d.id)delete c.view
      return
    case 'post':{
      const old=c.team[d.id]
      const target=chosenDesk(g,d.town,d.desk)
      if(target)target.owner=d.id
      c.team[d.id]=old?{...old,town:d.town,moved:g.week}:{joined:g.week,experience:c.alumni[d.id]?.experience??0,town:d.town}
      delete c.alumni[d.id]
      if(c.town!==d.town)delete c.view
      c.town=d.town
      return
    }
    case 'appoint':{
      c.appointments??={}
      c.appointments[d.id]={track:d.track,week:g.week}
      return
    }
    case 'release':
      c.alumni[d.id]={experience:c.team[d.id]!.experience,left:g.week}
      delete c.team[d.id]
      if(g.trials?.active===d.id){
        delete g.trials.active
        g.entries.push('结对试作暂搁 · 重新录用后可免费继续')
      }
      if(g.growth)for(const k of deptIds)if(g.growth.teams[k].lead===d.id)delete g.growth.teams[k].lead
      return
    case 'media':{
      const m=projection(g,d.id,d.face)
      if(placedCase(g,m.city))g.entries.push('到访看样　'+townName[m.city]+' · '+exhibitInfo[exhibitAt(g,m.city)].name+' · 已计入投放报价')
      c.media.push(m)
      c.brand+=m.reach
      g.bond[d.face]=pct(g.bond[d.face]+4)
      const r=expectedIncome(m)
      g.entries.push('品牌露出　知名度 +'+m.reach+' · 第 '+dueWeek(m)+' 周签 '+r.orders+' 批 · 服务费 '+r.fee+' 万')
      if(d.id==='release')flag(g,'launch-'+d.face)
      return
    }
    case 'note':c.mail.push(d.id);return
    case 'holiday':
      flag(g,'holiday-'+d.id)
      flag(g,'weekend-'+g.week)
      g.morale=pct(g.morale+7)
      g.bond[d.id]=pct(g.bond[d.id]+7)
  }
}

export function officeQuote(g:Game,d:Directive){
  const price=costOf(g,d)
  const current=payroll(g)
  const after={...g,growth:g.growth?structuredClone(g.growth):undefined,flags:[...g.flags],company:structuredClone(g.company),entries:[...g.entries],bond:{...g.bond}}
  const lock=requirements(g,d)
  // A quote remains useful even when cash, desk space or action points are short.
  if(!lock||d.kind==='post'&&g.company.team[d.id]?.town!==d.town||d.kind==='build'&&!built(g,d.id))book(after,d)
  let reason=lock
  if(!reason&&d.kind!=='note'&&remaining(g)<=0)reason='本周事务已满'
  if(!reason&&price>g.cash)reason='资金不足'
  if(!reason&&d.kind!=='note'&&availablePlan(after).length!==g.plan.length)reason='请先调整冲突日程'
  const forecast=forecastCash(after)
  const seat=d.kind==='post'&&!lock?condition(after.company,d.id):undefined
  return {price,current,next:payroll(after),balance:g.cash-price,net:forecast.amount,forecast,reason,seat}
}
export function deskScene(g:Game,beats:Beat[]){
  if(beats.length){
    g.phase='read'
    g.queue=[{kind:'desk'}]
    g.script=beats
    const {art,who,text,place}=beats[0]
    g.history.push({art,who,text,place})
  }
  return g
}
export function manage(g:Game,d:Directive):Game{
  if(officeQuote(g,d).reason)return g
  const out=structuredClone(g)
  book(out,d)
  if(d.kind==='post'&&!hired(g,d.id)&&!g.company.alumni[d.id])return deskScene(out,recruitIntro(d.id,d.town))
  if(d.kind==='appoint')return deskScene(out,appointmentScene(out,d.id,d.track))
  if(d.kind==='media')return deskScene(out,campaignStory(g,d.id,d.face))
  if(d.kind==='note')return deskScene(out,staffStory(out,d.id))
  if(d.kind==='holiday')return deskScene(out,dayOff(g,d.id))
  if(d.kind==='build'&&d.id==='branch'&&!has(g,'firstBranch')){
    flag(out,'firstBranch')
    return deskScene(out,scene('branch','xu',{place:'栖川 · 江畔厂房',lines:[
      '看，窗子挺大。咱们签的这两间，楼下原来是个修钟铺。那只橘子树是师傅留下的。',
      ['narrator','合同压在一只没拆封的箱子上。许曼宁掏出两串钥匙，轻轻碰了碰。'],
      '每周多四万房租，多两张工位。你来选谁过来驻场。眼下这间屋子，就我们俩。'
    ],ask:'钥匙我留一串，另一串呢？',answers:[
      ['做一份给车间的老师傅。周五办开放日。',{outreach:6,flag:'openFriday'},'行。我先问问他，都想带谁过来。最好有人会养橘子。'],
      ['交给团队，轮流来挑自己的座位。',{morale:10,flag:'windowDesk'},'你信不信，第一个来的就会把靠窗那张贴满便利贴？']
    ]}))
  }
  return out
}
export function viewRoom(g:Game,id:Building|'office'){
  if(g.phase!=='plan'||(id!=='office'&&!built(g,id)))return g
  return {...g,company:{...g.company,town:id==='office'?'bay' as const:locations[id].town,view:id}}
}
export function shiftClock(g:Game,ms:number){
  if(!sequel(g)||g.phase!=='plan'||has(g,'synced')||!Number.isInteger(ms)||ms%2!==0||Math.abs(ms)>24)return g
  return {...g,company:{...g.company,clock:ms}}
}
export function solveClock(g:Game){
  if(!sequel(g)||g.phase!=='plan'||siteCount(g)<2||has(g,'synced')||g.company.clock!==-clockOffset(g))return g
  const out=structuredClone(g)
  flag(out,'synced')
  const d=Math.min(100-out.company.quality,15)
  out.company.quality+=d
  out.cash+=28
  deskPayment(out,28)
  out.entries.push('校时验收　资金 +28 万 · 认证 +'+d+'%')
  out.plan=availablePlan(out)
  return deskScene(out,scene('bridge','shen',{place:'栖川 · 旧铁路桥',lines:[
    '你看。橘色那条线挪到这里，校准脉冲一对齐，车轮的两个峰就分开了。',
    '先经过西端，再经过东端。两个探头相隔二十厘米，这八毫秒，咱们得给它留着。',
    ['xia','两台记录仪现在用同一根线对表。换电池再测，结果也没跑。'],
    ['narrator','我把“同时受力”四个字从报告上划掉。窗外，清晨的第二班车安静地开上了桥。']
  ]}))
}
