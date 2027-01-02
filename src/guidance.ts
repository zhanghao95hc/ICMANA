import type {Advice} from './coach.ts'
import {currentAdvice} from './coach.ts'
import {coachDraftPage,lessonPlan,planWords} from './coachPlan.ts'
import type {LessonPlan} from './coachPlan.ts'
import {allClips,islands,objective,serviceCost} from './coast.ts'
import {nextStation,scenarios,stationImpact} from './coastPlan.ts'
import {reserved} from './dateTime.ts'
import {remaining} from './enterprise.ts'
import {canContinue} from './industry.ts'
import {shortcut} from './lessons.ts'
import type {Topic} from './lessons.ts'
import {cast,coast,has,leads,people,sequel} from './model.ts'
import type {Game} from './model.ts'
import {licenseWindow,office,plannedEffect,preview,reason,scheduleLabel} from './rules.ts'
import {nightTaken} from './lantern.ts'
import {sailLock} from './voyage.ts'

export type Guide={lead:Advice,side?:Advice,plan?:LessonPlan}
export type Stop={name:string,when:string,note:string}

// These are landmarks, not a scorecard. Reaching a later week does not mean
// the player passed earlier contracts. No simulation or saved flags here.
export function routeFor(g:Game|null){
  const later=g?.growth?.after
  const trial=g&&g.week>=11&&(!g.tapeWeek||g.tapeWeek===13)
  const step=!g?0:later?5:g.phase==='end'?4:coast(g)?3:sequel(g)?2:g.tapeWeek||trial?1:0
  const route:Stop[]=[
    {name:'研发流片',when:'第 1–10 周',note:'先把设计做到 30% 解锁版图。设计、版图、验证都过线，留好流片费，第 8 周末签字。第 9、10 周仍可加急补投。'},
    trial?{name:'设计授权',when:'第 11–12 周',note:licenseWindow(g)?.note??(has(g,'ip')?'第 12 周按授权与三项研发进度归档。':'已错过授权，仍可接手回响项目。')}:
      {name:'微澜交付',when:'至第 12 周',note:'流片后先看良率，再排生产。每周末按在手订单与可用现货中较少的数量出货。验收看累计交付与良率。'},
    {name:'回响认证',when:'第 13–22 周',note:'封装加固或现场标定能提高认证。另排生产和订单补足交付。踏查、校时能帮忙，试装不计入交付。'},
    {name:'群岛过境',when:'第 23–32 周',note:'先用现货和事务在海图建站。排生产前设好留货，库存下周才能建站。站点够了再看收录预估与外售缺口。'},
    {name:'交接',when:'第 32 周末',note:'读完周报，查看结局和经营侧记。正常结业后可继续经营，原来的交付记录与结局会保留。'},
    {name:'自主经营',when:'第 33 周起',note:'不用再排两个半周。选原有业务，查看自研项目与人手，核对预计余额后再推进。四周之约和上市都可跳过。'}
  ]
  if(g?.phase==='end'&&!later&&!canContinue(g))route[4]={name:'停业',when:'第 '+g.week+' 周',note:'本次公司经营已结束。想再试一周，可读停业前的存档，先看预计余额，暂缓开支。'}
  return {route,step}
}

function adviceForPlan(g:Game,c:LessonPlan,context:Advice):Advice{
  const {base,choice,next,changesBooked,deadline}=c
  const {clock,tape,closing}=base
  const topic:Topic=coast(g)?'listen':sequel(g)?'certify':g.tapeWeek?'factory':g.week>=9?'backup':g.week>=7?'shuttle':'lab'
  const risk=c.cashRisk||c.saving
  const important=context.notice==='milestones'&&!['rain','lastListen','readyEarly'].includes(context.id)
  const notice=!clock.left||risk||deadline||important?'milestones':'guided'
  const date=clock.left?'第 '+clock.target+' 周'+clock.label:'本周'+clock.label
  const remain=tape?'预留 '+tape.cost+' 万后余 '+tape.balance+' 万':'周末预计余 '+closing.cash+' 万'
  const ids='week'+g.week+'-'
  if(changesBooked){
    const note=deadline?'预计能补齐本周目标':choice.closing.cash<0?'调整后仍差 '+-choice.closing.cash+' 万':'预计周末余 '+choice.closing.cash+' 万'
    return {id:ids+'compare',title:deadline?'还有一套排法能赶上':'先比较周转方案',
      text:'方案 B「'+planWords(choice.plan)+'」，'+note+'。点应用才替换。',topic:'draft',notice:'milestones',link:shortcut(g,'agenda',coachDraftPage)}
  }
  if(!next){
    if(risk)return context
    if(!clock.left&&c.missed){
      const late=clock.target===8?'第 9、10 周还可加急补投。':clock.target===10?'下周可查授权机会。':'可重排，也能按现状结算。'
      return {id:ids+'check',topic,notice,title:date+'仍有缺口',text:'预计'+base.gap+'。'+late,link:shortcut(g,'agenda')}
    }
    const ready=!base.goals.length?'留足周转资金，准备交接':base.ready?'预计本阶段指标已够':'已排两格，预计'+base.gap
    if(tape&&g.week>=8&&base.ready)return context
    if(context.id==='archive'||context.id==='tripReady')return context
    const hint='点「推进本周」。'
    return {id:ids+'advance',title:'两格排好，核对后推进',topic,notice,advance:true,
      text:ready+'。'+remain+'。'+hint}
  }
  const id=next.id
  const label=scheduleLabel(next)
  const inOffice=office.includes(id)
  const link=shortcut(g,inOffice?'ops':'lab')
  const amount=plannedEffect(preview(g),next).cash??0
  const gap=base.goals.find(k=>k.name==='外售')
  const sales=coast(g)?'外售':'交付'
  const due=gap?Math.max(0,gap.goal-gap.next):0
  const phase=g.plan.length?'后半周':'前半周'
  const missing=base.goals.filter(k=>k.next<k.goal).sort((a,b)=>b.goal-b.next-(a.goal-a.next))[0]
  const lack=missing?missing.name+'还差 '+(missing.goal-missing.next)+(missing.unit==='%'?' 点':missing.unit):''
  const when=clock.left?'第 '+clock.target+' 周末':'本周末'
  let why=''
  if(deadline)why='按「'+planWords(choice.plan)+'」的顺序，预计能赶上'+date+'。'
  else if(risk){
    const gap=c.cashRisk?-closing.cash:-tape!.balance
    why=(c.cashRisk?'周末预计透支 ':'流片款还差 ')+gap+' 万。'+(amount>0?'这一格可回款 '+amount+' 万。':'先核对这周的收支。')
  }else if(id==='order')why=sales+'还差 '+due+' 批，预计只剩 '+closing.orders+' 批订单。先接单再看现货。'
  else if(id==='produce'||id==='screen'){
    const site=nextStation(g)
    why=site&&g.week<32&&preview(g).stock<site.parts?'下站要 '+site.parts+' 批现货。周末入库，下周再手动建站。':
      '还差 '+due+' 批'+sales+'，有 '+closing.orders+' 批订单待交。周末有货就会自动发出。'
  }else if(id==='trim')why='先提高良率再投产。同一批晶圆能多出些合格品。'
  else if(id==='harden'||id==='fieldTest')why='第 22 周同时验认证和交付。预计认证还差 '+(base.goals[0].goal-base.goals[0].next)+' 点。'
  else if(id==='rest')why='士气 '+preview(g).morale+'。休整能恢复士气，不花钱。'+(tape?'记得留 '+tape.cost+' 万流片。':'也可换成别的安排。')
  else if(inOffice)why=(base.ready?'预计指标够了。':'')+'这半周可回款 '+amount+' 万。'+(tape&&g.week>=8?'周末留 '+tape.cost+' 万签字。':'也可自由安排。')
  else if(id==='design'&&preview(g).design<30)why='先把电路设计做到 30%，下一格才能选版图实现。'
  else if(id==='review')why='三项都还差进度，联合评审能同时推进。每周一次。'
  else why='按现有日程，'+lack+'。'+when+'前补齐，'+(tape?'预留 '+tape.cost+' 万流片。':'记得核对交付。')
  if(!risk&&context.id==='awaitStock')why='这周已排够建站用的货。先结算入库，下周去海图建站。'
  if(!risk&&(context.id==='readyEarly'||context.id==='lastPrep'&&base.ready))why='三项预计够线，第 8 周才签字。留 '+tape!.cost+' 万，余下时间可自由安排。'
  if(context.id.startsWith('sign')&&base.ready&&tape&&tape.balance>=0)why='周末推进后签字，标准款 '+tape.cost+' 万。投产一次另需 '+tape.runCost+' 万。'
  if(!risk&&context.id==='archive')why='授权已结束。保持资金非负，第 13 周还能接新合同。'
  if(!risk&&(context.id==='license'||context.id==='noTape'))why=licenseWindow(g)?.state==='open'?'周末可选整理测试文档签授权。第 12 周三项各需 65%。':'已签授权，第 12 周三项各需 65%。'+(lack?lack+'。':'预计已够线。')
  return {id:ids+id+g.plan.length,topic:risk?'cash':inOffice&&!tape&&base.ready?'cash':topic,
    title:phase+' · '+label,text:why,action:id,link,notice}
}

const optional=new Set(['date','evening','third','workshop','grow','compare','festival','service','outreach','tune',
  'prepareIpo','ipo','returnBid','onAir','newSerial','firstClose'])
const immediate=new Set(['cashReset','clientDue','orderShort','meetingTonight','clock','trip0','trip1','tripReady',
  'release','reserve','listenMode','shortClips','finalSites','siteLock'])
export function guideFor(g:Game|null,trial=false):Guide{
  const signal=currentAdvice(g,trial)
  if(!g||g.phase!=='plan')return {lead:signal}
  const plan=lessonPlan(g)
  if(g.week===1&&!plan.cashRisk&&(!signal.action||signal.action===plan.next?.id))return {lead:signal,plan}
  const slot=adviceForPlan(g,plan,signal)
  if(g.week===2&&signal.id==='verify'&&plan.next?.id==='verify'&&!plan.cashRisk)return {lead:signal,plan}
  const tonight=reserved(g)
  const meeting:Advice|undefined=tonight&&g.plan.length===2?{
    id:'meetingTonight',topic:'post',title:'今晚约了'+cast[tonight.id].name,
    text:g.week===32?'最后一晚，推进后无法再赴约。':'在「下班短讯」赴约，或免费改期。不占两个半周。',
    notice:'guided',link:shortcut(g,'post',leads.indexOf(tonight.id))}:undefined
  // Do not keep pointing at the map after the requested change has taken
  // effect. A projected shortfall can persist even with every lever exhausted.
  const special=signal.site||signal.mode||signal.reserve!==undefined||immediate.has(signal.id)
  const sea=coast(g)?seaHint(g,signal):signal
  const secondary=meeting??(optional.has(signal.id)?signal:undefined)
  if(signal.id==='cashReset')return {lead:signal,side:meeting,plan}
  if(plan.cashRisk||plan.saving||plan.changesBooked)return {lead:slot,side:secondary,plan}
  if((signal.id==='trip0'||signal.id==='trip1')&&g.week>=20&&!plan.base.ready)return {lead:slot,side:signal,plan}
  if(special&&signal.id!=='meetingTonight'&&!(signal.id==='tripReady'&&!signal.advance)){
    if(signal.id==='finalSites'&&coast(g)){
      // Production cannot restore spent transactions on the last day.
      // Point to a review, not a purchase the player cannot complete.
      const need=objective(g).sites-g.isles.stations.length
      const slots=g.plan.length===2?'核对后可按现状结算。':'先排满两格，尽量补足外售。'
      return {lead:{...sea,title:'本周建不齐所有站点',
        text:'还差 '+need+' 站，只剩 '+remaining(g)+' 次事务。'+slots,
        link:shortcut(g,'agenda',g.plan.length<2?coachDraftPage:undefined)},side:meeting,plan}
    }
    if(signal.id==='siteLock'&&sea.link?.to==='chart'){
      slot.text=sea.text+(slot.advance?'可推进本周。':'')
      return {lead:slot,side:meeting,plan}
    }
    if(signal.id==='shortClips'&&!sea.tune)return {lead:slot,side:sea,plan}
    return {lead:sea,side:meeting,plan}
  }
  if(meeting)return {lead:meeting,plan}
  if(signal.id==='birdDue'&&nextStation(g)){
    slot.text='今天生产的货赶不上建站。'+(slot.advance?'核对后可按现状结算。':slot.text)
    return {lead:slot,side:signal,plan}
  }
  const room=plan.base.closing.cash-(plan.base.tape?.cost??0)
  const coastSafe=coast(g)&&!nextStation(g)&&plan.base.closing.shipped>=objective(g).ship&&!scenarios(g).selected.need
  const free=(plan.base.ready||coastSafe)&&room>=50&&plan.base.clock.left>0
  if(coastSafe&&!plan.base.ready){
    const total=scenarios(g).selected.clips
    slot.text='按当前档位过境预计 '+total+' / '+objective(g).clips+' 段，外售已够。'+(slot.advance?'点「推进本周」。':'这半周可以自由安排。')
  }
  if(!g.plan.length&&free){
    const extra=freeLesson(g)??secondary
    if(extra&&extra.id!=='tune')return {lead:{...extra,notice:'guided',title:'可选 · '+extra.title,
      text:extra.text+'本周仍要排两格。'},plan}
  }
  return {lead:slot,side:secondary??(['rain','lastListen'].includes(signal.id)?sea:undefined),plan}
}

// Once the current target is covered, offer a change of pace. Show a
// feature only while the player still has the time and the means to try it.
function freeLesson(g:Game):Advice|undefined{
  const lesson=(id:string,title:string,text:string,topic:Topic,to:NonNullable<Advice['link']>['to']):Advice=>
    ({id,title,text,topic,notice:'guided',link:shortcut(g,to)})
  if(g.week===6&&people.some(person=>!reason(g,{id:'explore',person})))
    return lesson('fieldTrip','找杂音线索','研发预计过线，流片还要等。选一处没去过的地点调查，占半周。','puzzles','city')
  if((g.week===11||g.week===19)&&leads.some(person=>!reason(g,{id:'visit',person})))
    return lesson('timeTogether'+g.week,'约同伴出门','交付预计达标。私人邀约占半周，想留日程也可晚上见。','moments','invite')
  if(g.week===25&&coast(g)&&g.isles.stations.length&&g.isles.stations.every(s=>!s.tuned)){
    const site=g.isles.stations[0].site
    return {...lesson('learnTune','试试拾音调谐','收录预计够线。选「'+islands[site].name+'」调谐，不占日程。','listen','chart'),tune:site}
  }
  if(g.week===29&&!nightTaken(g)&&!reserved(g))
    return lesson('lastLetters','读下班短讯','过境在即，想赴约可看同伴来信。晚间活动每周一次。','post','post')
}

function seaHint(g:Game,signal:Advice):Advice{
  if(!coast(g))return signal
  const station=nextStation(g)
  if(signal.site){
    const after=stationImpact(g,signal.site)
    if(after&&after.cash<0)return {...signal,site:undefined,title:'建站可能透支',text:'建成后周末预计差 '+-after.cash+' 万。先用周计划比较「稳现金」，再回海图。',link:shortcut(g,'agenda')}
  }
  if(signal.id==='siteLock'&&station){
    if(g.stock<station.parts)return {...signal,notice:'milestones',text:'还缺 '+(station.parts-g.stock)+' 批建站现货。先留货，核对生产费和下周能用的库存。'}
    if(!remaining(g))return {...signal,text:'本周事务已用完。保留至少 '+station.parts+' 批，结算后再建'+station.name+'站。'}
    if(station.cash>g.cash)return {...signal,notice:'milestones',text:'现款还差 '+(station.cash-g.cash)+' 万。排外包后要等结算，下周再建。'}
    return {...signal,text:station.lock+'。日程占用了建站资源，先在周计划核对支出和用货。',link:shortcut(g,'agenda')}
  }
  if(signal.id==='rain'||signal.id==='shortClips'||signal.id==='lastListen'){
    const forecast=scenarios(g).selected
    if(forecast.need>0){
      const radio=g.isles.stations.find(s=>!s.tuned)
      if(radio)return {...signal,title:'过境预计差 '+forecast.need+' 段',text:'海图选「'+islands[radio.site].name+'」→「拾音调谐」。提升后再看过境预估。',tune:radio.site}
      if(!sailLock(g,{kind:'service'}))return {...signal,text:'预计还差 '+forecast.need+' 段。检查停采站，全站补能需 '+serviceCost(g)+' 万和 1 次事务。'}
    }else return {...signal,notice:'guided',title:'过境录音预计够线',text:'已录 '+allClips(g)+' 段，按当前档位过境预计 '+forecast.clips+' / '+objective(g).clips+' 段。无需为了录音额外花钱。'}
  }
  return signal
}
