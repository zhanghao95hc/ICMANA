import {booked,callAt,relayFee} from './relay.ts'
import {WardrobeDoor} from './ClosetLink.tsx'
import {shiftCall} from './switchboard.ts'
import {spotOpportunity} from './spot.ts'
import {dispatchNotice} from './delivery.ts'
import { DeskNote } from './Daybook.tsx'
import { CoachButton, OfficeCoach } from './Coach.tsx'
import { guideFor } from './guidance.ts'
import { shouldTeach } from './tutorialSettings.ts'
import { currentTrial, designs, trialProgress } from './trials.ts'
import { echoAt, pageAt, unavailable } from './daybook.ts'
import { milestoneClock, officeTime } from './officeTime.ts'
import { Sun, Sunset, Moon, CloudRain, Sparkles, CloudFog, CloudSun, PanelsTopLeft, PanelRightClose } from 'lucide-react'
import { lampReady } from './lampStories.ts'
import { dueWeek } from './foundry.ts'
import { CircuitSeal, Miniature, ProjectPin } from './StudioIcons.tsx'
import { seatsTaken } from './departments.ts'
import { officeAction } from './officeActions.ts'
import { frameTarget, reserved } from './dateTime.ts'
import { duetLock } from './duet.ts'
import { nightTaken, upcoming } from './lantern.ts'
import { deadline } from './advisor.ts'
import { BriefButton } from './Brief.tsx'
import { conversations } from './neighbours.ts'
import { useEffect, useMemo, useState } from 'react'
import { PhoneCall,ChartNoAxesCombined, Armchair, Users, CalendarDays, ArrowRightLeft, Scan, Activity, ArrowRight, Building2, Mail, Megaphone, UserPlus, BookOpen, Check, ChevronRight, Coins, Flag, MapPin, Menu, Plus, Settings, Star, X } from 'lucide-react'
import { FloorView } from './FloorView.tsx'
import { currentFloor, furnishings, shape, teamAt } from './workplace.ts'
import { skyNames, officeLight } from './cityscape.ts'
import { viewRoom, unread } from './management.ts'
import { Decorate, Colleague } from './Decorate.tsx'
import type { Pick } from './FloorView.tsx'
import type { Identity, Game } from './model.ts'
import { nextStation } from './coastPlan.ts'
import { allClips, objective } from './coast.ts'
import { leads,cast,coast, contracts, labStats, campaignWeeks, pad, sequel, statLabel, statUnit } from './model.ts'
import { cancel, playWeek, projectAccounts } from './engine.ts'
import { designReady, goal, forecastCash, licenseWindow, preview, researchTargets, scheduleLabel, tapeCost } from './rules.ts'
import { built, capacity, certGoal, deliveryGoal, employed, remaining, tasks, townName } from './enterprise.ts'
import { IconButton, useGame, useUI } from './ui.tsx'
import type { Layer } from './ui.tsx'

const destinations=[
  {id:'lab',name:'研发中心'},
  {id:'ops',name:'公司经营'},
  {id:'city',name:'城市探索'},
  {id:'invite',name:'私人邀约'},
  {id:'evenings',name:'下班以后'},
  {id:'archive',name:'项目档案'}
] as const
function destination(id:typeof destinations[number]['id'],g:Game):Layer{
  return id==='city'&&coast(g)?'chart':id==='city'&&sequel(g)?'bridge':id
}
export function WeeklySlots({large=false,guide=false}:{large?:boolean,guide?:boolean}){
  const g=useGame()
  const {open,play,toast,layer}=useUI()
  const remain=forecastCash(g).amount
  const trial=currentTrial(g)
  return <div className={'slots'+(large?' expanded':'')}>
    {large?<span>本周日程</span>:<button data-coach-glow={guide||undefined} aria-label="周计划" aria-keyshortcuts="P" className={'agenda-button'+(trial?' paired':'')} onClick={()=>open('agenda')}
      title={'周计划 (P) · 日程对照、结对试作与项目日历'+(trial?' · '+designs[trial].name:'')}>
      <CalendarDays/>周计划{trial&&<i className={trialProgress(g)?'matched':''}/>}
    </button>}
    {[0,1].map(i=>{
      const act=g.plan[i]
      return act?<button aria-label={'取消'+scheduleLabel(act)} className="assigned" onClick={()=>{
        const next=cancel(g,i)
        play(next)
        if(g.plan.length-next.plan.length>1)toast('相关日程的前置条件不再满足，已一并取消')
      }} key={i}>{scheduleLabel(act)}<X/></button>
      :<button key={i} title="选择安排" aria-label={'安排第'+(i+1)+'项日程'} onClick={()=>{if(layer==='schedule')open('lab');else open('schedule')}}><Plus/>{!large&&<span className="slot-empty">{i?'后半周':'前半周'}</span>}</button>
    })}
    {g.plan.length>0&&<small className={'slot-balance '+(remain<0?'bad':'')}><span>预计结余</span> {remain} 万</small>}
  </div>
}
type Measure={label:string,value:number,next:number,total:number,unit:string,limit?:number}
export function ProjectMeters({g,detail=false}:{g:Game,detail?:boolean}){
  const c=contracts[g.route]
  const after=useMemo(()=>projectAccounts(g),[g])
  function readings():Measure[]{
    if(coast(g)){
      const m=objective(g)
      return [
        {label:'监测站点',value:g.isles.stations.length,next:g.isles.stations.length,total:m.sites,limit:m.sites,unit:'座'},
        {label:'有效录音',value:allClips(g),next:allClips(after),total:m.clips,limit:m.clips,unit:'段'},
        {label:'客户外售',value:g.shipped,next:after.shipped,total:m.ship,limit:m.ship,unit:'批'}
      ]
    }
    if(sequel(g)){
      const ship=deliveryGoal(g)
      return [
        {label:'可靠认证',value:g.company.quality,next:after.company.quality,total:100,limit:certGoal(g),unit:'%'},
        {label:'累计交付',value:g.shipped,next:after.shipped,total:ship,limit:ship,unit:'批'},
        {label:'在手订单',value:g.orders,next:after.orders,total:ship,unit:'批'}
      ]
    }
    const pre=!g.tapeWeek
    const stats=pre?labStats:['yield','shipped','orders'] as const
    const names=pre?['电路设计','版图实现','验证覆盖']:['量产良率','累计交付','在手订单']
    const limits=pre?researchTargets(g):[c.yieldGoal,c.goal,c.goal]
    return stats.map((key,i)=>({
      label:names[i],value:g[key],next:after[key],total:pre||!i?100:c.goal,unit:statUnit[key],
      limit:pre||i<2?limits?.[i]:undefined
    }))
  }
  return <div className="meters">{readings().map(({value,next,total,label,limit,unit})=>{
    const width=(n:number)=>Math.min(100,Math.max(0,n*100/Math.max(1,total)))+'%'
    const enough=limit!==undefined&&value>=limit
    const change=next-value
    const hint=label+' '+value+unit+(limit===undefined?'':' · 目标 '+limit+unit)+(change?' · 预计周末 '+next+unit:'')
    return <div key={label} className={'meter'+(enough?' enough':'')} title={hint}>
      <span>{label}</span>
      <div className="track" role="img" aria-label={hint}>
        <i className="forecast" style={{width:width(next)}}/><i style={{width:width(value)}}/>
        {limit!==undefined&&limit<total&&<b className="threshold" style={{left:width(limit)}}/>}
      </div>
      <span className="number">{value}{detail&&limit!==undefined?' / '+limit:''}
        {!detail&&!!change&&<small className={change>0?'project-delta good':'project-delta bad'}>→{next}</small>}{unit}{enough&&<Check/>}</span>
    </div>
  })}</div>
}

export function Studio(){
  const g=useGame()
  const {play,open,ask,close,toast,layer,library:{settings},setOptions}=useUI()
  const compact=settings.workspace?settings.workspace==='focus':g.week===1&&!g.growth&&settings.teaching?.mode!=='manual'
  const [editor,setEditor]=useState<'furniture'|'seats'>()
  const [tour,setTour]=useState(false)
  const [person,choose]=useState<Identity>()
  const [item,selectItem]=useState<number>()
  const town=g.company.town
  const deadlineClock=milestoneClock(g)
  const nextSite=useMemo(()=>nextStation(g),[g])
  const guide=useMemo(()=>guideFor(g),[g])
  const tip=guide.lead
  const visitors=useMemo(()=>dispatchNotice(g)?.visits??[],[g])
  const offer=spotOpportunity(g)
  const asking=offer&&!offer.p.spot
  const call=g.growth&&!g.growth.onCall?shiftCall(g):undefined
  const awaiting=!!visitors.length||asking||call
  const relay=callAt(g),accepted=booked(g)
  const family=coast(g)?'bird':sequel(g)?'rail':'tide'
  const guiding=!person&&shouldTeach(settings.teaching,tip.id,tip.notice)
  const focus=guiding?tip.link?.to:undefined
  const daylight=officeLight(g)
  const Weather=[Sun,Sunset,Moon,CloudRain,Sparkles,CloudFog,CloudSun][daylight]
  const stories=conversations(g).length+lampReady(g).length,batch=g.growth?.wafer
  const room=useMemo(()=>currentFloor(g.company),[g.company])
  const size=shape(g.company,town)
  function panorama(value:boolean){
    choose(undefined);selectItem(undefined);setTour(value)
  }
  useEffect(()=>{
    const control=(e:KeyboardEvent)=>{
      if(layer||editor||e.ctrlKey||e.altKey||e.metaKey)return
      if(!tour&&!e.repeat&&e.code==='KeyI'){
        e.preventDefault()
        open('closet')
        return
      }
      if(!tour&&!e.repeat&&(e.code==='KeyP'||e.code==='KeyT')){
        e.preventDefault()
        open('agenda',e.code==='KeyT'?-2:undefined)
        return
      }
      if(!tour&&!e.repeat&&(e.code==='KeyM'||e.code==='KeyV')){
        e.preventDefault()
        open(e.code==='KeyM'?'post':'phone')
        return
      }
      if(!tour&&!e.repeat&&e.key.toLowerCase()==='j'&&g.daybook?.pages.length){
        e.preventDefault()
        const p=pageAt(g)
        const last=pageAt(g,g.week-1)
        open('daybook',p&&!unavailable(g,p)?g.week:last?.field?.answer&&last.decision?last.week:echoAt(g)?.page.week??p?.week)
        return
      }
      if(!tour&&!e.repeat&&/^[1-6]$/.test(e.key)){
        e.preventDefault()
        open(destination(destinations[Number(e.key)-1].id,g))
        return
      }
      if(e.key.toLowerCase()==='h'||(tour&&e.key==='Escape')){
        e.stopImmediatePropagation();e.preventDefault()
        panorama(!tour)
      }
    }
    window.addEventListener('keydown',control,true)
    return ()=>window.removeEventListener('keydown',control,true)
  },[layer,editor,tour,open,g])
  function pick({item,person:id,festival,note,post,brief}:Pick){
    if(post){open('post',leads.indexOf(post));return}
    if(note){open('daybook',note);return}
    if(brief){open('brief');return}
    if(festival){open('lights');return}
    if(tour){choose(id??item?.owner);return}
    selectItem(item?.id)
    if(id||item?.owner){choose(id??item?.owner);return}
    choose(undefined)
    if(!item)return
    const action=officeAction(g,item.kind)
    if(action){open(action[0],item.kind==='desk'?item.id:item.kind==='nightFrame'?frameTarget:undefined);return}
    toast(furnishings[item.kind].name+' · '+furnishings[item.kind].info)
  }
  function switchTown(){
    selectItem(undefined);choose(undefined)
    if(!built(g,'branch'))open('office')
    else play(viewRoom(g,town==='bay'?'branch':'office'))
  }
  if(editor)return <Decorate first={editor} startId={item} person={person} exit={()=>{setEditor(undefined);choose(undefined);selectItem(undefined)}}/>
  const c=contracts[g.route]
  const done=g.plan.length===2
  const staged=preview(g)
  const budget=forecastCash(g).amount
  function run(){
    if(!done){open('schedule');return}
    const submit=()=>{close();play(playWeek(g))}
    const risk=budget<0||(!g.tapeWeek&&g.week>=8&&g.week<=10&&budget<tapeCost(staged))
    const job=deadline(g)
    const promised=reserved(g)
    const warning=[]
    if(promised)warning.push('今晚约了'+cast[promised.id].name+'。'+(g.week===campaignWeeks?'本周之后将不能再赴约。':'直接推进会错过今晚，之后可以重约。'))
    if(risk)warning.push('按当前计划，周末预计剩余 '+budget+' 万，未计剧情选择、流片和委托验收。'+(budget<0?'周末若资金为负，可能触发停业。':'本周流片需 '+tapeCost(staged)+' 万，资金可能不足。'))
    if(job&&!job.passes)warning.push('「'+job.item.name+'」本周末验收。按已排日程，预计还差'+job.missing+'。若逾期，将无法收取 '+job.item.pay+' 万委托款，并损失最多 4 点口碑。')
    const lastCall=coast(g)&&nextSite?.can&&(g.week===23&&g.isles.stations.length===0||g.week===32)
    if(lastCall)warning.push('还差 '+(objective(g).sites-g.isles.stations.length)+' 座监测站。两项日程不会自动建站。现在可用 '+nextSite.parts+' 批现货、'+nextSite.cash+' 万和 1 次事务在'+nextSite.name+'建站。')
    if(warning.length)ask({title:risk?'核对资金':lastCall?'核对群岛任务':job&&!job.passes?'核对委托':'今晚还有约',body:warning.join(' '),ok:'仍然推进',run:submit,
      alternative:lastCall?{label:'前往海图',run:()=>open('chart')}:promised?{label:'查看约定',run:()=>open('post',leads.indexOf(promised.id))}:undefined})
    else submit()
  }
  return <section className={'screen studio campus'+(tour?' touring':'')+(compact?' focused-desk':'')} aria-label="工作室">
    <FloorView key={town} room={room} g={g} person={person} onSelect={pick} tour={tour} compact={compact&&!tour}
      clear={()=>choose(undefined)} closeTour={()=>panorama(false)}/>
    {!tour&&<>
    <header className="hud-top">
      <button className="brand" onClick={()=>open('archive')}><CircuitSeal/>{g.ledger?'创业挑战':'弦光微电'}</button>
      <button className={'week-index'+(g.reminders?.[g.week]?' with-note':'')} title={g.reminders?.[g.week]??'项目日历'} aria-label={'项目日历 · 第 '+g.week+' 周'} onClick={()=>open('agenda',-1)}>第 {pad(g.week)} <span>/ {campaignWeeks}</span> 周
        <span className="week-path" aria-hidden><i style={{width:g.week*100/campaignWeeks+'%'}}/></span>
      </button>
      <button className="resources" onClick={()=>open('archive')} aria-label="查看公司经营数据">
        <span className={g.cash<50?'bad':''}><Coins/><em>资金</em> {g.cash} 万</span>
        <span className={g.morale<40?'bad':''}><Activity/><em>士气</em> {g.morale}</span>
        <span><Star/><em>口碑</em> {g.rep}</span>
      </button>
      <div className="hud-controls">
        <WardrobeDoor/>
        <CoachButton/>
        <BriefButton guide={focus==='brief'}/>
        <button className="panorama-open" title="办公室全景 (H)" aria-label="办公室全景" onClick={()=>panorama(true)}><Scan/><span>全景</span></button>
        {!compact&&<IconButton label="游戏手册" onClick={()=>open('guide')}><BookOpen/></IconButton>}
        {!compact&&<IconButton label="设置" onClick={()=>open('settings')}><Settings/></IconButton>}
        <IconButton label="菜单" onClick={()=>open('menu')}><Menu/></IconButton>
      </div>
    </header>
    <div className="week-rail">
    <button className="summary" data-product={family} onClick={()=>open(coast(g)?'chart':'archive')} aria-label={coast(g)?'候鸟 03 建站与外售目标':sequel(g)?'回响 02 认证与交付目标':'微澜 01 研发与验收目标'}>
      <span className="project-name"><ProjectPin family={family}/><span>{coast(g)?'候鸟':sequel(g)?'回响':'微澜'} <em>{coast(g)?'03':sequel(g)?'02':'01'}</em></span>
        <small className={deadlineClock.left<=1?'near':''}>{deadlineClock.text}</small><ChevronRight/></span>
      <span className="project-type">{coast(g)?'折青群岛 · '+objective(g).label:sequel(g)?g.route==='harbor'?'铁路桥传感 · 试点':'铁路桥传感 · 全线':g.tapeWeek?'回片测试与量产':g.week>10?'设计授权 · 归档':c.feature}</span>
      <ProjectMeters g={g}/>
      <span className={'goal'+(nextSite?' coast-task':'')}><Flag/>{nextSite?(nextSite.can?'可建'+nextSite.name+'站 · '+nextSite.parts+' 批':g.stock<nextSite.parts?'建站需 '+nextSite.parts+' 批 · 先生产':nextSite.lock):goal(staged)}</span>
      {g.tapeWeek>0?<small className="goal-more">{coast(g)?'库存 '+g.stock+' 批 · 留 '+g.isles.reserve+' 批 · '+c.price+' 万/批':(sequel(g)?'良率 '+g.yield+'%　·　':'')+'库存 '+g.stock+' 批　·　每批报价 '+c.price+' 万'}</small>:
        g.week>10?<small className="goal-more">{licenseWindow(g)?.state==='closed'?'第 13 周可接新合同':'设计、版图、验证各达 65%'}</small>:
        (g.week>1||g.plan.length>0)&&<small className="goal-more">{designReady(g)?'研发达标　·　':<>{c.thresholds.map((n,i)=>statLabel[labStats[i]]+' '+n+'%').join('　')}<br/></>}流片款 {tapeCost(staged)} 万</small>}
    </button>
    <DeskNote/>
    </div>
    <div className="location-ribbon">
      <button onClick={switchTown} title={built(g,'branch')?'切换办公地点':'开设栖川分部'}><MapPin/>{townName[town]} <em><Weather/>{skyNames[daylight]} <time>{officeTime(g,daylight).label}</time></em>{built(g,'branch')&&<ArrowRightLeft/>}</button>
      <span>{size.w} × {size.h} 格　·　{teamAt(g.company,town).length} 人</span>
    </div>
    <div className="office-rail">
    <div className="office-dock">
      <button className="office-link" aria-label="办公室" data-coach-glow={focus==='office'||undefined} onClick={()=>open('office')}>
        <Building2/><span>办公室<small>{townName[g.company.town]}　·　专员 {employed(g).length}/{capacity(g,'bay')+capacity(g,'river')}</small></span>
        <span className="desk-points">事务 {remaining(g)}/{tasks(g)}<span>{Array.from({length:tasks(g)},(_,i)=><i className={i<remaining(g)?'on':''} key={i}/>)}</span></span>
        <ChevronRight/>
      </button>
      {!compact&&<><nav aria-label="公司事务"><button onClick={()=>open('recruit')}><UserPlus/>招聘</button>
        <button data-coach-glow={focus==='media'||undefined} onClick={()=>open('media')}><Megaphone/>宣发</button>
        <button onClick={()=>open('mail')}><Mail/>来信{unread(g).length>0&&<b>{unread(g).length}</b>}</button>
      </nav>
      <div className="arrange-actions">
        <button onClick={()=>setEditor('furniture')}><Armchair/>装修布置</button>
        <button onClick={()=>setEditor('seats')}><Users/>安排工位</button>
      </div></>}
      <div className={awaiting?'action-dock':'firm-row'}>
        <button className={'firm-dock'+(batch?' in-transit':'')} data-coach-glow={focus==='firm'||focus==='capital'||undefined} aria-label="公司管理" onClick={()=>open('firm')}>
          <ChartNoAxesCombined/><strong>公司管理</strong>{!awaiting&&<small>{batch?dueWeek(batch)===g.week?'拼片本周到货':'拼片 · 第 '+dueWeek(batch)+' 周到':relay&&!accepted?'夜班联测 · '+(relay.last===g.week?'本周截止':'可接单'):accepted&&accepted.mask===undefined?'联测预计 '+relayFee(g)+' 万':g.growth?seatsTaken(g.growth)+' 人 · '+g.growth.projects.length+' 项目':compact?'用事务扩招立项':'扩招 · 立项 · 上市'}</small>}<ChevronRight/>
        </button>
        {call&&<button className="bid-alert call-alert" aria-label="接听值班来电" aria-keyshortcuts="V"
          title={call.ring.title+' · 值班来电 (V)'} data-coach-glow={focus==='phone'||undefined} onClick={()=>open('phone')}><PhoneCall/><span>来电</span></button>}
        {!!visitors.length&&<button className="bid-alert" aria-label="查看客户回访" title={visitors.length+' 位客户回访 · 最早到第 '+visitors[0].visit.expires+' 周'}
          data-coach-glow={focus==='orders'||undefined} onClick={()=>open('orders')}><i/>回访<b>{visitors.length}</b></button>}
        {asking&&<button className="bid-alert spot-alert" aria-label="查看本周现货询单" title={offer.buyer.name+' · 仅限本周'}
          onClick={()=>open('spot')}><i/>现货<span>询单</span></button>}
      </div>
    <button className="desk-layout" aria-label={compact?'全部功能':'精简工作台'} aria-expanded={!compact}
      title={compact?'展开招聘、宣发、装修与镜头工具':'收起次要操作，快捷键仍可用'}
      onClick={()=>setOptions({workspace:compact?'full':'focus'})}>
      {compact?<PanelsTopLeft/>:<PanelRightClose/>}{compact?'全部功能':'精简工作台'}
    </button>
    </div>
    {stories>0&&<button className="desk-tease" onClick={()=>open('deskmates')}><Users/>同桌故事 · {stories}<ChevronRight/></button>}
    </div>
    {person&&teamAt(g.company,town).includes(person)&&<Colleague person={person} hide={()=>choose(undefined)} seat={()=>setEditor('seats')}/>}
    <WeeklySlots guide={focus==='agenda'}/>
    {guiding&&<OfficeCoach guide={guide}/>}
    <footer className="hud-foot">
      {destinations.map(({id,name},i)=>{
        const label=id==='lab'&&g.tapeWeek?'量产中心':id==='city'&&coast(g)?'群岛海图':id==='city'&&sequel(g)?'栖川踏查':name
        return <button key={id} data-coach-glow={focus===destination(id,g)||id==='city'&&focus==='clock'||undefined} title={label+' ('+(i+1)+')'} aria-keyshortcuts={String(i+1)} className={id==='evenings'&&!nightTaken(g)&&reserved(g)?'night-open tonight':id==='evenings'&&!nightTaken(g)&&(upcoming(g).length||!duetLock(g))?'night-open':''} onClick={()=>open(destination(id,g))}>
          <Miniature id={id}/>{compact?<span className="activity-name">{label}
            <small aria-hidden>{id==='invite'?'半周 · 4 万':id==='evenings'?nightTaken(g)?'今晚已用':reserved(g)?'今晚有约':'另有一晚':id==='archive'?'查进度':id==='ops'?'外包 · 半周':id==='city'&&coast(g)?'建站用事务':'占半周'}</small>
          </span>:label}{id==='evenings'&&reserved(g)&&!compact&&<em aria-hidden>有约</em>}
        </button>
      })}
      <button className={'primary run-week'+(done?' ready':'')} data-coach-glow={guiding&&tip.advance||undefined} title={done?'两项日程已排好':'补齐两项日程后再推进'} onClick={run}>推进本周<ArrowRight/></button>
    </footer>
    </>}
  </section>
}
