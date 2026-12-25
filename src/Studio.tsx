import { snapshot } from './highlights.ts'
import { canContinue, continueCompany } from './industry.ts'
import { seatsTaken } from './departments.ts'
import { operated, turn } from './venture.ts'
import {isToken} from './tokens.ts'
import {duetLock} from './duet.ts'
import { companyResult } from './journey.ts'
import { lifetimeSales, productInfo } from './service.ts'
import { nightTaken, upcoming } from './lantern.ts'
import { deadline } from './advisor.ts'
import { clientReply, finishedJobs, jobs } from './commissions.ts'
import { BriefButton } from './Brief.tsx'
import { conversations } from './neighbours.ts'
import { useEffect, useMemo, useState } from 'react'
import { ChartNoAxesCombined, Armchair, Users, MoonStar, Ticket, ArrowRightLeft, RotateCcw, Scan } from 'lucide-react'
import { FloorView } from './FloorView.tsx'
import { currentFloor, furnishings, shape, teamAt } from './workplace.ts'
import { skyNames, officeLight } from './cityscape.ts'
import { viewRoom } from './management.ts'
import { Decorate, Colleague } from './Decorate.tsx'
import type { Pick } from './FloorView.tsx'
import type { Identity, Town } from './model.ts'
import { Activity, ArrowRight, Building2, Mail, Megaphone, UserPlus, BookOpen, BriefcaseBusiness, Check, ChevronRight, Coins, Cpu, Flag, Folder, Heart, MapPin, Menu, Plus, Settings, Star, X } from 'lucide-react'
import { allClips, coastForecast, objective, tunedCount } from './coast.ts'
import { coast, cast, contracts, epilogueTitle, has, labStats, campaignWeeks, leads, pad, sequel, signed, statLabel, statUnit } from './model.ts'
import { cancel, finaleArt, nextWeek, over, playWeek } from './engine.ts'
import { designReady, goal, forecastCash, payroll, preview, scheduleLabel, tapeCost } from './rules.ts'
import { allVerdicts } from './sequel.ts'
import { briefing, built, capacity, certGoal, deliveryGoal, employed, remaining, siteCount, tasks, townName } from './enterprise.ts'
import { unread } from './management.ts'
import { Backdrop, Face, IconButton, useGame, useUI } from './ui.tsx'
import type { Layer } from './ui.tsx'
import type { Game, Report, Stat } from './model.ts'

const destinations=[
  {id:'lab',name:'研发中心',icon:Cpu},
  {id:'ops',name:'公司经营',icon:BriefcaseBusiness},
  {id:'city',name:'城市探索',icon:MapPin},
  {id:'invite',name:'私人邀约',icon:Heart},
  {id:'evenings',name:'下班以后',icon:MoonStar},
  {id:'archive',name:'项目档案',icon:Folder}
] as const
export function WeeklySlots({large=false}:{large?:boolean}){
  const g=useGame()
  const {open,play,toast,layer}=useUI()
  const remain=forecastCash(g).amount
  return <div className={'slots'+(large?' expanded':'')}>
    <span>本周日程</span>
    {[0,1].map(i=>{
      const act=g.plan[i]
      return act?<button aria-label={'取消'+scheduleLabel(act)} className="assigned" onClick={()=>{
        const next=cancel(g,i)
        play(next)
        if(g.plan.length-next.plan.length>1)toast('相关日程的前置条件不再满足，已一并取消')
      }} key={i}>{scheduleLabel(act)}<X/></button>
      :<button key={i} title="选择安排" aria-label={'安排第'+(i+1)+'项日程'} onClick={()=>{if(layer==='schedule')open('lab');else open('schedule')}}><Plus/></button>
    })}
    {g.plan.length>0&&<small className={'slot-balance '+(remain<0?'bad':'')}>预计结余 {remain} 万</small>}
  </div>
}
export function ProjectMeters({g,detail=false}:{g:Game,detail?:boolean}){
  const c=contracts[g.route]
  const after=preview(g)
  if(coast(g)){
    const targets=objective(g)
    const f=coastForecast(g)
    const metrics:[string,number,number,number,string][]=[
      ['监测站点',g.isles.stations.length,0,targets.sites,'座'],
      ['有效录音',allClips(g),f.clips,targets.clips,'段'],
      ['客户外售',g.shipped,forecastCash(g).ships,targets.ship,'批']
    ]
    return <div className="meters">{metrics.map(([label,n,gain,total,unit])=>{
      const width=(v:number)=>Math.min(100,v/total*100)+'%'
      return <div key={label} className={'meter '+(n>=total?'enough':'')}><span>{label}</span>
        <div className="track"><i className="forecast" style={{width:width(n+gain)}}/><i style={{width:width(n)}}/></div>
        <span className="number">{n}{detail?' / '+total:''}{unit}{n>=total&&<Check/>}</span></div>
    })}</div>
  }
  if(sequel(g)){
    const metrics:[string,number,number,number,string][]=[
      ['可靠认证',g.company.quality,after.company.quality,certGoal(g),'%'],
      ['累计交付',g.shipped,after.shipped,deliveryGoal(g),'批'],
      ['在手订单',g.orders,after.orders,deliveryGoal(g),'批']
    ]
    return <div className="meters">
      {metrics.map(([key,num,forecast,target,unit],i)=>{
        const width=(n:number)=>Math.min(n/(i?target:100)*100,100)+'%'
        const enough=i<2&&num>=target
        return <div key={key} className={'meter '+(enough?'enough':'')}>
          <span>{key}</span>
          <div className="track"><i className="forecast" style={{width:width(forecast)}}/><i style={{width:width(num)}}/></div>
          <span className="number">{num}{detail&&i<2?' / '+target:''}{unit}{enough&&<Check/>}</span>
        </div>
      })}
    </div>
  }
  const pre=!g.tapeWeek
  const stats=pre?labStats:['yield','shipped','orders'] as const
  const names=pre?['电路设计','版图实现','验证覆盖']:['量产良率','累计交付','在手订单']
  const limits=pre?c.thresholds:[c.yieldGoal,c.goal,c.goal]
  return <div className="meters">
    {stats.map((key,i)=>{
      const width=(num:number)=>Math.min(num/(pre||!i?100:c.goal)*100,100)+'%'
      const enough=(pre||i<2)&&g[key]>=limits[i]
      return <div key={key} className={'meter '+(enough?'enough':'')}>
        <span>{names[i]}</span>
        <div className="track"><i className="forecast" style={{width:width(after[key])}}/><i style={{width:width(g[key])}}/></div>
        <span className="number">{g[key]}{detail&&(pre||i<2)?' / '+limits[i]:''}{statUnit[key]}{enough&&<Check/>}</span>
      </div>
    })}
  </div>
}
export function Studio(){
  const g=useGame()
  const {play,open,ask,close,toast,layer}=useUI()
  const [editor,setEditor]=useState<'furniture'|'seats'>()
  const [tour,setTour]=useState(false)
  const [person,choose]=useState<Identity>()
  const [item,selectItem]=useState<number>()
  const town=g.company.town
  const stories=conversations(g)
  const room=useMemo(()=>currentFloor(g.company),[g.company])
  const size=shape(g.company,town)
  function panorama(value:boolean){
    choose(undefined);selectItem(undefined);setTour(value)
  }
  useEffect(()=>{
    const control=(e:KeyboardEvent)=>{
      if(layer||editor||e.ctrlKey||e.altKey||e.metaKey)return
      if(e.key.toLowerCase()==='h'||(tour&&e.key==='Escape')){
        e.stopImmediatePropagation();e.preventDefault()
        panorama(!tour)
      }
    }
    window.addEventListener('keydown',control,true)
    return ()=>window.removeEventListener('keydown',control,true)
  },[layer,editor,tour])
  function pick({item,person:id,festival}:Pick){
    if(festival){open('lights');return}
    if(tour){choose(id??item?.owner);return}
    selectItem(item?.id)
    if(id||item?.owner){choose(id??item?.owner);return}
    choose(undefined)
    if(!item)return
    if(item.kind==='showcase'){open('showroom');return}
    if(isToken(item.kind)){open('duet');return}
    if(item.kind==='starfish'||item.kind==='radio'){open('evenings');return}
    if(item.kind==='award'||item.kind==='drafting'){open('repair');return}
    if(item.kind==='owl'){open('brief');return}
    if(item.kind==='lighthouse'&&coast(g)){open('chart');return}
    if(item.kind==='desk'){open('recruit',item.id);return}
    if(item.kind==='bench'||item.kind==='oven'){open('lab');return}
    if(item.kind==='signal'){open(coast(g)?'chart':sequel(g)?'clock':'lab');return}
    if(item.kind==='copier'||item.kind==='camera'){open('media');return}
    if(item.kind==='board'){open('schedule');return}
    if(item.kind==='shelf'){open('archive');return}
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
    const warning=[]
    if(risk)warning.push('按当前计划，周末预计剩余 '+budget+' 万，未计剧情选择、流片和委托验收。'+(budget<0?'周末若资金为负，可能触发停业。':'本周流片需 '+tapeCost(staged)+' 万，资金可能不足。'))
    if(job&&!job.passes)warning.push('「'+job.item.name+'」本周末验收。按已排日程，预计还差'+job.missing+'。若逾期，将无法收取 '+job.item.pay+' 万委托款，并损失最多 4 点口碑。')
    if(warning.length)ask({title:risk?'核对资金':'核对委托',body:warning.join(' '),ok:'仍然推进',run:submit})
    else submit()
  }
  return <section className={'screen studio campus'+(tour?' touring':'')} aria-label="工作室">
    <FloorView key={town} room={room} g={g} person={person} onSelect={pick} tour={tour}
      clear={()=>choose(undefined)} closeTour={()=>panorama(false)}/>
    {!tour&&<>
    <header className="hud-top">
      <button className="brand" onClick={()=>open('archive')}><Cpu/>{g.ledger?'创业挑战':'弦光微电'}</button>
      <div className="week-index">第 {pad(g.week)} <span>/ {campaignWeeks}</span> 周</div>
      <button className="resources" onClick={()=>open('archive')} aria-label="查看公司经营数据">
        <span className={g.cash<50?'bad':''}><Coins/><em>资金</em> {g.cash} 万</span>
        <span className={g.morale<40?'bad':''}><Activity/><em>士气</em> {g.morale}</span>
        <span><Star/><em>口碑</em> {g.rep}</span>
      </button>
      <div className="hud-controls">
        <BriefButton/>
        <button className="panorama-open" title="办公室全景 (H)" aria-label="办公室全景" onClick={()=>panorama(true)}><Scan/><span>全景</span></button>
        <IconButton label="游戏手册" onClick={()=>open('guide')}><BookOpen/></IconButton>
        <IconButton label="设置" onClick={()=>open('settings')}><Settings/></IconButton>
        <IconButton label="菜单" onClick={()=>open('menu')}><Menu/></IconButton>
      </div>
    </header>
    <button className="summary" onClick={()=>open(coast(g)?'chart':'archive')} aria-label={coast(g)?'候鸟 03 建站与外售目标':sequel(g)?'回响 02 认证与交付目标':'微澜 01 研发与验收目标'}>
      <span className="project-name">{coast(g)?'候鸟':sequel(g)?'回响':'微澜'} <em>{coast(g)?'03':sequel(g)?'02':'01'}</em></span>
      <span className="project-type">{coast(g)?'折青群岛 · '+objective(g).label:sequel(g)?g.route==='harbor'?'铁路桥传感 · 试点':'铁路桥传感 · 全线':g.tapeWeek?'回片测试与量产':c.feature}</span>
      <ProjectMeters g={g}/>
      <span className="goal"><Flag/>{goal(staged)}</span>
      {g.tapeWeek>0?<small className="goal-more">{coast(g)?'库存 '+g.stock+' 批 · 留 '+g.isles.reserve+' 批 · '+c.price+' 万/批':(sequel(g)?'良率 '+g.yield+'%　·　':'')+'库存 '+g.stock+' 批　·　每批报价 '+c.price+' 万'}</small>:
        g.week>10?<small className="goal-more">设计、版图、验证各达 65%</small>:
        (g.week>1||g.plan.length>0)&&<small className="goal-more">{designReady(g)?'研发达标　·　':<>{c.thresholds.map((n,i)=>statLabel[labStats[i]]+' '+n+'%').join('　')}<br/></>}流片款 {tapeCost(staged)} 万</small>}
    </button>
    <div className="location-ribbon">
      <button onClick={switchTown} title={built(g,'branch')?'切换办公地点':'开设栖川分部'}><MapPin/>{townName[town]} <em>{skyNames[officeLight(g)]}</em>{built(g,'branch')&&<ArrowRightLeft/>}</button>
      <span>{size.w} × {size.h} 格　·　{teamAt(g.company,town).length} 人</span>
    </div>
    <div className="office-dock">
      <button className="office-link" aria-label="办公室" onClick={()=>open('office')}>
        <Building2/><span>办公室<small>{townName[g.company.town]}　·　专员 {employed(g).length}/{capacity(g,'bay')+capacity(g,'river')}</small></span>
        <span className="desk-points">事务 {remaining(g)}/{tasks(g)}<span>{Array.from({length:tasks(g)},(_,i)=><i className={i<remaining(g)?'on':''} key={i}/>)}</span></span>
        <ChevronRight/>
      </button>
      <nav aria-label="公司事务"><button onClick={()=>open('recruit')}><UserPlus/>招聘</button>
        <button onClick={()=>open('media')}><Megaphone/>宣发</button>
        <button onClick={()=>open('mail')}><Mail/>来信{unread(g).length>0&&<b>{unread(g).length}</b>}</button>
      </nav>
      <div className="arrange-actions">
        <button onClick={()=>setEditor('furniture')}><Armchair/>装修布置</button>
        <button onClick={()=>setEditor('seats')}><Users/>安排工位</button>
      </div>
      <button className="firm-dock" aria-label="公司管理" onClick={()=>open('firm')}>
        <ChartNoAxesCombined/><strong>公司管理</strong><small>{g.growth?seatsTaken(g.growth)+' 人 · '+g.growth.projects.length+' 项目':'扩招 · 立项 · 上市'}</small><ChevronRight/>
      </button>
    </div>
    {stories.length>0&&<button className="desk-tease" onClick={()=>open('deskmates')}><Users/>同桌故事 · {stories.length}<ChevronRight/></button>}
    {person&&teamAt(g.company,town).includes(person)&&<Colleague person={person} hide={()=>choose(undefined)} seat={()=>setEditor('seats')}/>}
    <WeeklySlots/>
    <footer className="hud-foot">
      {destinations.map(({id,name,icon:Icon})=><button key={id} className={id==='evenings'&&!nightTaken(g)&&(upcoming(g).length||!duetLock(g))?'night-open':''} onClick={()=>open(id==='city'&&coast(g)?'chart':id==='city'&&sequel(g)?'bridge':id as Layer)}><Icon/>{id==='lab'&&g.tapeWeek?'量产中心':id==='city'&&coast(g)?'群岛海图':id==='city'&&sequel(g)?'栖川踏查':name}</button>)}
      <button className="primary run-week" onClick={run}>推进本周<ArrowRight/></button>
    </footer>
    </>}
  </section>
}

export function ReportLines({report:r}:{report:Report}){
  const g=useGame()
  const job=g.agreements?.find(a=>a.result&&jobs[a.period].end===r.week)
  const item=job&&jobs[job.period].choices[job.choice]
  return <>
  {job&&item&&<aside className={'customer-note '+job.result}>
    <header><Mail/><b>{item.client}来信</b><span>{job.result==='paid'?'验收通过 · +'+item.pay+' 万':'逾期 · 未回款'}</span></header>
    <p>{clientReply(job)}</p>
  </aside>}
  <ol className="report-lines">{r.entries.map((t,i)=>{
    const [a,...details]=t.split('　')
    const b=details.join('　')
    return <li key={i}><span>{a}</span>{b&&<small>{b}</small>}</li>
  })}</ol></>
}
export function WeekReport(){
  const g=useGame()
  const {play,open,rewind}=useUI()
  const r=g.reports.at(-1)!
  const closing=g.growth&&operated(g)
  const stats:Stat[]=g.tapeWeek?['yield','shipped','orders']:['design','layout','verify']
  return <section className="screen report">
    <Backdrop art={g.week===12?'firstlight':g.week===22?'crossing':coast(g)?g.week===27||g.week===28?'squall':g.week>=31?'homeward':'beacon':g.tapeWeek===g.week?'chip':sequel(g)?'qichuan':'night'}/>
    <div className="report-body">
      <div className="report-head"><div><small>{g.ledger?'创业挑战':'弦光微电'}　/　第 {pad(g.week)} 周</small><h2>{over(g)?g.cash<0?'公司停业':'过境之夜':g.week===12?'微澜交卷':g.week===22?'桥上的回信':g.tapeWeek===g.week&&g.week<=10?'微澜，流片成功':'本周结算'}</h2></div>
        <IconButton label="菜单" onClick={()=>open('menu')}><Menu/></IconButton></div>
      <div className="report-metrics">
        {(['cash','morale','rep',...stats] as Stat[]).map(k=>{
          const d=g[k]-r.before[k]
          return <div key={k}><small>{statLabel[k]}</small><b>{g[k]}{statUnit[k]}</b>
            <span className={d>0?'good':d<0?'bad':'muted'}>{d?signed(d):'—'}</span></div>
        })}
      </div>
      <div className="scroll"><div className="report-business">
        <span>专员 {employed(g).length} 人</span><span>固定支出 {payroll(g)} 万</span><span>知名度 {g.company.brand}</span>
        {coast(g)?<><span>站点 {g.isles.stations.length}/{objective(g).sites}</span><span>录音 {allClips(g)}/{objective(g).clips} 段</span><span>外售 {g.shipped}/{objective(g).ship} 批</span></>:sequel(g)?<span>认证 {g.company.quality} / {certGoal(g)}%</span>:!!g.company.reserved&&<span>预订 {g.company.reserved} 批</span>}
      </div>{closing&&<button className="firm-recap" onClick={()=>open('markets')}>
        <ChartNoAxesCombined/>自主业务 <span>营收 {closing.receipts} 万</span>
        <strong className={closing.net<0?'bad':'good'}>净额 {signed(closing.net)} 万</strong>
        <span>市场反馈</span><ChevronRight/>
      </button>}<ReportLines report={r}/></div>
      <div className="next-row"><span>{over(g)?'经营和感情的结局即将揭晓':g.week===12?'一封从栖川寄来的信，夹着两张车票。':g.week===22?'江口渡船还有两个空位。':goal(g)}</span>
        {rewind&&<button className="quiet retry-week" onClick={rewind}><RotateCcw/>重排本周</button>}
        <button className="primary" onClick={()=>play(nextWeek(g))}>{over(g)?'查看结局':'进入第 '+(g.week+1)+' 周'}<ChevronRight/></button>
      </div>
    </div>
  </section>
}
export function Ending(){
  const g=useGame()
  const {open,begin,home,ask,play}=useUI()
  function resumeOffice(){
    if(g.growth?.after){open('firm');return}
    ask({title:'把公司继续开下去',body:'第 32 周的结局和纪念票会原样保留。接下来从第 33 周开始，带着现有资金、团队和项目按周经营。原有合同交给专员维护，每周可办 4 次公司事务。',ok:'进入第 33 周',run:()=>{play(continueCompany(g));open('firm')}})
  }
  const ending=companyResult(g)
  const business=g.growth?.after?g.growth.after.delivery:g.growth&&snapshot(g.growth)
  const c=contracts[g.route]
  const [visiting,visit]=useState<Town>()
  const [follow,track]=useState<Identity>()
  const display=useMemo(()=>visiting?{...g,company:{...g.company,town:visiting}}:undefined,[g,visiting])
  const room=useMemo(()=>display&&currentFloor(display.company),[display])
  function finishVisit(){visit(undefined);track(undefined)}
  useEffect(()=>{
    if(!visiting)return
    function key(e:KeyboardEvent){
      if(e.key==='Escape'||e.key.toLowerCase()==='h'){
        e.stopImmediatePropagation();e.preventDefault();finishVisit()
      }
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[visiting])
  if(display&&room)return <section className="screen studio campus touring" aria-label="回访办公室">
    <FloorView room={room} g={display} tour person={follow} clear={()=>track(undefined)} closeTour={finishVisit}
      onSelect={({person,item})=>track(person??item?.owner)}/>
  </section>
  return <section className="screen ending">
    <Backdrop art={finaleArt(g)}/>
    <div className="ending-text">
      <div className="scroll">
        <small>{coast(g)?'候鸟 03 · '+objective(g).label:sequel(g)?briefing(g):c.name}　/　{g.reports.length} 周历程{g.ledger?'　/　创业挑战':''}</small>
        <h2>{ending.title}</h2>
        <p>{ending.text}</p>
        {!!g.products?.length&&<div className="final-road" aria-label="沿途交付">
          {g.products.map(p=><button key={p.line} onClick={()=>open(p.line==='tide'?'sample-tide':'sample-rail')} aria-label={'展柜 · '+productInfo[p.line].name} title={allVerdicts[p.result]}><small>{productInfo[p.line].name} · {p.shipped+p.late} 批</small><strong>{p.result}</strong></button>)}
          <button aria-label="展柜 · 末批样片" onClick={()=>open(coast(g)?'sample-bird':'sample-rail')} title={allVerdicts[g.ending]}><small>{coast(g)?'候鸟 03':'回响 02'} · {g.shipped} 批</small><strong>{g.ending}</strong></button>
        </div>}
        <div className="ending-stats">
          {!!g.products?.length&&<span>累计交付 {lifetimeSales(g)} 批</span>}<span>{g.growth?.after?'终局':''}结余 {g.cash} 万</span><span>口碑 {g.rep}</span><span>{g.week>12?(built(g,'branch')?'双城运营':'临津总部'):g.tapeWeek?'第 '+g.tapeWeek+' 周流片':'未流片'}</span>
          {coast(g)?<><span>站点 {g.isles.stations.length} / {objective(g).sites}</span><span>录音 {allClips(g)} / {objective(g).clips} 段</span></>:sequel(g)?<span>认证 {g.company.quality}% / {certGoal(g)}%</span>:<span>良率 {g.yield}% / {c.yieldGoal}%</span>}<span>交付 {g.shipped} / {coast(g)?objective(g).ship:sequel(g)?deliveryGoal(g):c.goal} 批</span>
          {!!g.agreements?.length&&<span>委托完成 {finishedJobs(g)} / {g.agreements.length}</span>}<span>在职专员 {employed(g).length} 人</span><span>知名度 {g.company.brand}</span>
        </div>
        {business&&(business.team>0||business.receipts>0)&&<div className="end-venture">
          自主业务　营收 {business.receipts} 万　净额 {signed(business.net)} 万　部门 {business.team} 人　{business.listed?'第 '+business.listed+' 周上市':'非上市'}
        </div>}
        <div className="ending-person">{g.partner?<><Face id={g.partner}/><div><h3>{epilogueTitle(g.partner)}</h3><span>与{cast[g.partner].name}的后日谈　·　亲密 {g.bond[g.partner]}</span></div></>:<div><h3>明天见</h3><span>你和四位合伙人留下了共同的回忆。</span></div>}</div>
        <small className="muted">{coast(g)?'调谐 '+tunedCount(g)+' / 6'+(has(g,'oldTape')?' · 找回旧磁带':''):sequel(g)?has(g,'synced')?'已解开八毫秒之谜':'栖川踏查 '+siteCount(g)+' / 6':has(g,'fix')?'已解开三十二秒的谜团':'调查线索 '+g.clues.length+' / 4'}　·　接通电路 {g.flags.filter(f=>f.startsWith('board')).length} / 3　·　邀约 {leads.reduce((n,p)=>n+g.meetings[p],0)} 次</small>
      </div>
      <div className="revisit-office">
          {canContinue(g)&&<button className="quiet continue-firm" onClick={resumeOffice}><Building2/>继续经营{g.growth?.after?' · 第 '+turn(g)+' 周':''}</button>}
          {!!g.reports.length&&<button className="quiet" onClick={()=>open('chronicle')}><ChartNoAxesCombined/>公司历程</button>}
          <button className="quiet make-ticket" onClick={()=>open('ticket')}><Ticket/>通关纪念票</button>
          <button className="quiet" onClick={()=>visit('bay')}><Scan/>回访临津总部</button>
          {built(g,'branch')&&<button className="quiet" onClick={()=>visit('river')}><Scan/>回访栖川分部</button>}
      </div>
      <div className="end-actions">
        <button className="primary" onClick={()=>open('album')}>回忆相册</button>
        <button className="soft" onClick={()=>open('save')}>保存结局</button>
        <button className="soft" onClick={begin}>重新开始</button>
        <button className="quiet" onClick={home}>主菜单</button>
      </div>
    </div>
  </section>
}
