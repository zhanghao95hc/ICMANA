import {EmployeeThreads,TimeTogether} from './InvitePlan.tsx'
import {AlbumCloset} from './ClosetLink.tsx'
import {PostLink,Stamp,mailStatus} from './NightView.tsx'
import {actionReadout} from './actionReadout.ts'
import {WorkGauge} from './WorkGauge.tsx'
import {ActionArt} from './ActionArt.tsx'
import {FeatureHint} from './Coach.tsx'
import {guideFor} from './guidance.ts'
import {shouldTeach} from './tutorialSettings.ts'
import {Miniature} from './StudioIcons.tsx'
import {useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Activity, ArrowRight, Check, ChevronRight, CircuitBoard, ClipboardList, Cpu, Crosshair, Flag, Heart, Lightbulb, LockKeyhole, MapPin, NotebookText, RotateCcw, ScanLine, X} from 'lucide-react'
import type {Action, Game, Person, Lead} from './model.ts'
import { allClips, coastForecast, islands, objective, sites, station, tunedCount } from './coast.ts'
import {styledArt,lookOn} from './wardrobe.ts'
import {faceFocus} from './portrait.ts'
import {coast,cast, contracts, effectsText, has, pad, people, campaignWeeks, leads, sequel} from './model.ts'
import {bridgeActions,forecastCash,canMeet, actionTip, encounterName, estimates, firstBonuses, goal, licenseWindow, limited, office, payroll, plannedEffect, preLab, preview, production, visitFee, reason, retestLots, scheduleLabel, scheduleTitles, tapeCost} from './rules.ts'
import {cancel, circuit, schedule} from './engine.ts'
import {cols, dirs, levels, reward, trace} from './circuit.ts'
import {Backdrop, SceneInk, css, Face, IconButton, Modal, useArt, useGame, useUI} from './ui.tsx'
import {ReportLines} from './Report.tsx'
import {ProjectMeters} from './Studio.tsx'
import { briefing, certGoal, deliveryGoal, employed, onBoard, siteCount, townName } from './enterprise.ts'
import { manage, officeQuote } from './management.ts'
import { fieldBook } from './sequel.ts'
import { requirements } from './bench.ts'

export function useReserve(){
  const g=useGame()
  const {play,toast,close}=useUI()
  return (a:Action)=>{
    const why=reason(g,a)
    if(why){toast(why);return}
    const next=schedule(g,a)
    play(next)
    close()
    toast('已安排「'+scheduleLabel(a)+'」'+(next.plan.length===2?'，可推进本周':'，还可安排一项'))
  }
}
function ShortPlan(){
  const g=useGame()
  const {play,toast}=useUI()
  const budget=forecastCash(g).amount
  return <div className="short-plan">
    <div><span>第 {pad(g.week)} 周</span>{[0,1].map(i=>g.plan[i]?
      <button className="planned" aria-label={'撤销'+scheduleLabel(g.plan[i])} key={i} onClick={()=>{
        const next=cancel(g,i)
        play(next)
        if(g.plan.length-next.plan.length>1)toast('已同时撤销依赖这项工作的日程')
      }}>{scheduleLabel(g.plan[i])}<X/></button>:<span className="unused" key={i}>空闲</span>)}</div>
    <small>预计周末结余　<b className={budget<0?'bad':'good'}>{budget} 万</b></small>
  </div>
}
function personState(g:Game,id:Lead){
  if(!onBoard(g,id)&&id!==g.partner)return '尚未入职'
  const why=canMeet(g,id)
  return g.partner===id?'恋人':g.meetings[id]>=3?'好友':why==='已有恋人'?'合伙人':['相识','熟悉','交心'][g.meetings[id]]
}
export function Plans({mode}:{mode:'lab'|'ops'|'schedule'}){
  const g=useGame()
  const {open,close,library:{settings},followTip}=useUI()
  const tip=useMemo(()=>guideFor(g).lead,[g])
  const [group,toggle]=useState(mode==='ops'?'ops':'lab')
  const staged=preview(g)
  const lab=group==='lab'
  const title=g.tapeWeek?'量产中心':'研发中心'
  const items=lab?sequel(g)?bridgeActions:g.tapeWeek?production:preLab:office
  const directed=followTip===tip.id&&mode!=='schedule'
  const glow=(directed||shouldTeach(settings.teaching,tip.id,tip.notice))&&tip.action&&items.includes(tip.action)?tip.action:undefined
  const pane=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if(!directed||!glow)return
    const button=pane.current?.querySelector<HTMLButtonElement>('[data-coach-glow]:not(:disabled)')
    if(!button)return
    button.scrollIntoView({block:'nearest'})
    button.focus({preventScroll:true})
  },[directed,glow])
  const add=useReserve()
  const ready=levels.filter((l,i)=>l.week<=g.week&&!has(g,'board'+i)).length
  const forecasts=useMemo(()=>new Map(items.map(id=>[id,actionReadout(g,id)])),[g,items])
  // Pin only when the player explicitly asks to go to the suggested action.
  // Keep keyboard and visual order identical, including on narrow screens.
  const pinned=directed?glow:undefined
  function actionButton(id:Action['id']){
    const why=reason(g,{id}),quote=forecasts.get(id)
    const e=limited(staged,plannedEffect(staged,{id}))
    const effectText=e.bonds&&people.every(id=>e.bonds?.[id]===3)?[effectsText({...e,bonds:undefined}),'全员亲密+3'].filter(Boolean).join('  ·  '):effectsText(e)
    return <button key={id} aria-label={scheduleTitles[id]} aria-describedby={quote?'quote-'+id:undefined} data-coach-glow={glow===id&&!why||undefined} disabled={!!why} onClick={()=>add({id})}>
      <span className="action-heading"><strong><ActionArt id={id}/>{scheduleTitles[id]}</strong>{why?<small>{why}</small>:<ChevronRight/>}</span>
      <span>{id==='screen'&&retestLots(staged).length?'待复测 '+retestLots(staged).length+' 次。':''}{actionTip(staged,id)}</span><small className="action-effect changes">{effectText?effectText.split('  ·  ').map((fragment,i)=><span key={i} className={fragment.includes('-')?'spend':'earn'}>{fragment}</span>):id==='rest'?'士气已满，保留空闲时间':'进度已达上限'}</small>
      {quote&&<small className="cash-estimate" id={'quote-'+id}>
        <span>周末 <b className={quote.cash<0?'bad':''}>{quote.cash} 万</b></span>
        <span className={quote.tone==='warn'?'bad':quote.tone==='met'?'good':''}>{quote.text}</span>
      </small>}
    </button>
  }
  return <Modal title={mode==='schedule'?'安排日程':lab?title:'公司经营'} wide scene={lab?g.tapeWeek?'prototype':'signal':'roadshow'} classes="plans" aside={lab&&<button className="quiet challenge-btn" onClick={()=>open('board')}><CircuitBoard/>电路挑战{ready>0&&<i/>}</button>}>
    {mode==='schedule'&&<div className="tabs plan-tabs">
      <button aria-pressed={lab} onClick={()=>toggle('lab')}>{title}</button>
      <button aria-pressed={!lab} onClick={()=>toggle('ops')}>公司经营</button>
      <button onClick={()=>open(coast(g)?'chart':sequel(g)?'bridge':'city')}>{coast(g)?'群岛海图':sequel(g)?'栖川踏查':'城市探索'}</button>
      <button onClick={()=>open('invite')}>私人邀约</button></div>}
    <div className="scroll" ref={pane} key={group} data-coach-topic={lab?tip.topic:'cash'}>
      {glow&&<FeatureHint id={tip.id} topic={tip.topic} title={'试试「'+scheduleTitles[glow]+'」'} notice={tip.notice}
        text={glow==='design'?'先看下方的花费和进度，再点卡片排入日程。排好后仍能撤销。':
          glow==='layout'&&g.week===1?'设计已满足 30% 门槛。点这项排入日程，顺序也会影响结果。':tip.text}/>}
      {!glow&&!lab&&g.week<=3&&<FeatureHint id="ops" topic="cash" title="先看回款和士气" text="外包能补现金，连周接单会打折。休整可以恢复士气。"/>}
      <WorkGauge g={g} staged={staged} lab={lab}/>
      {g.plan.length<2&&<p className="cash-note">每项单独试算周末结余，含已排日程，不含剧情、流片和委托验收。</p>}
      <div className="action-list">
        {pinned&&actionButton(pinned)}
        {!lab&&<button className="bench-entry company-entry" onClick={()=>open('office')}>
          <span className="action-heading"><strong><Miniature id="ops"/>办公室经营</strong><ChevronRight/></span>
          <span>扩建临津总部，开设栖川分部。选择员工、驻地和宣发渠道。</span>
          <small className="action-effect">使用公司事务 · 不占本周日程</small>
          <SceneInk scene="badge"/>
        </button>}
        {!lab&&<button className="bench-entry company-entry" onClick={()=>open('firm')}>
          <span className="action-heading"><strong><Miniature id="archive"/>公司管理</strong><ChevronRight/></span>
          <span>扩租楼层、组建部门，立项研发自主芯片。按市场反馈调整报价和产量。</span>
          <small className="action-effect">自主经营 · 股权融资与 IPO</small>
          <SceneInk scene="budget"/>
        </button>}
        {items.filter(id=>id!==pinned).map(actionButton)}
        {lab&&<button className="bench-entry" aria-label="晶圆修复台" onClick={()=>open('repair')}>
          <span className="action-heading"><strong><Cpu/>晶圆修复台</strong><ChevronRight/></span>
          <span>用备用行列修复存储阵列。通过后可自用，或授权换取现金。</span>
          <small className="action-effect">{g.week<3?'第 3 周开放':'修复不占日程'} · 已验收 {Object.values(g.repairs??{}).filter(r=>r?.sealed).length} / 9</small>
        </button>}
        {lab&&sequel(g)&&<button aria-label="校时台" className="bench-entry" onClick={()=>open('clock')}>
          <span className="action-heading"><strong><Activity/>校时台</strong><ChevronRight/></span>
          <span>用同一个参考脉冲校准记录仪，保留桥上真实的传播间隔。</span>
          <small className="action-effect">{has(g,'synced')?'已校准，可查看波形':'不占日程 · 验收款 28 万 · 认证最高 +15%'}</small>
        </button>}
        {lab&&coast(g)&&<button aria-label="群岛海图" className="bench-entry" onClick={()=>open('chart')}>
          <span className="action-heading"><strong><Activity/>群岛海图</strong><ChevronRight/></span>
          <span>架设站点，安排留货和供电。拾音调谐与拜访同伴不占日程。</span>
          <small className="action-effect">{goal(g)}</small>
        </button>}
        {lab&&g.week<=12&&<button aria-label="前端调试" className="bench-entry" onClick={()=>open('bench')}>
          <span className="action-heading"><strong><Activity/>前端调试</strong>{has(g,'bench')?<small className="good">已验收</small>:<ChevronRight/>}</span>
          <span>为{contracts[g.route].customer}调整模拟前端，兼顾功耗、带宽和噪声。可请同伴协助。</span>
          <small className="action-effect">{has(g,'bench')?'查看验收记录':'不占日程　·　验收款 '+requirements[g.route].fee+' 万　·　'+(g.yield===99?'良率已满':'良率 +'+Math.min(3,99-g.yield)+'%')}</small>
        </button>}
      </div>
      {lab&&<small className="muted">实际进度最高 100%，良率上限 99%。电路挑战不占用日程。</small>}
    </div>
    <div className="next-row"><ShortPlan/>{g.plan.length===2&&<button className="primary" onClick={close}>完成</button>}</div>
  </Modal>
}

export function Invites(){
  const g=useGame()
  const add=useReserve()
  const {chosen,select,library,ask,close,open,play}=useUI()
  const image=useArt()
  const [p,pick]=useState<Lead>(chosen)
  const job={kind:'holiday' as const,id:p}
  const vacation=officeQuote(g,job)
  function day(){
    ask({title:'和'+cast[p].name+'共度假日',body:'花费 6 万与 1 次公司事务。士气和亲密各提高 7 点，最高 100。这次出行不占周日程，每位角色可赴约一次。',ok:'一起出发',run:()=>{close();play(manage(g,job))}})
  }
  const info=cast[p]
  const n=g.meetings[p]
  const finished=n>=3&&(g.partner!==p||n>=4)||n===2&&g.partner&&g.partner!==p
  const a:Action={id:'visit',person:p}
  const why=reason(g,a)
  const staged=preview(g)
  const gains=limited(staged,plannedEffect(staged,a))
  const gainHint=[gains.morale?'士气 +'+gains.morale:'',gains.bonds?.[p]?'亲密 +'+gains.bonds[p]:''].filter(Boolean)
  return <Modal title="私人邀约" scene="cinema" classes="invites" wide aside={<small className="muted">友情或恋爱 · 6 人</small>}>
    <div className="scroll" data-coach-topic="moments">
      {Object.values(g.meetings).every(n=>!n)&&<FeatureHint id="visit" topic="moments" title="留一格给她" text="先选同伴，再看邀约条件。日程排满时，也可以去「下班以后」见面。"/>}
      <div className="cast-grid">{leads.map(id=><button key={id} aria-pressed={p===id} aria-label={cast[id].name} aria-description={mailStatus(g,id).label} onClick={()=>{pick(id);select(id)}} style={css({'--tone':cast[id].color})}>
        <img src={image(styledArt(library,id))} alt="" style={{objectPosition:faceFocus(id,lookOn(library,id),library.settings.edition)+'% top'}}/>
        <Stamp id={id}/><span>{cast[id].name}<small>{onBoard(g,id)||g.partner===id?<><Heart/>{g.bond[id]}</>:'待聘'}</small></span></button>)}</div>
      <TimeTogether id={p}/>
      <PostLink id={p}/>
      <div className="character" key={p} style={css({'--tone':info.color})}>
        <div><h3>{info.name}<small>{info.age} 岁　·　{info.role}</small><AlbumCloset p={p}/></h3>
          <p>{info.hobby}</p>
          {n>0&&<small className="token">{info.token}</small>}
        </div>
        <div>
          <h4><Heart/>{personState(g,p)}　·　亲密 {g.bond[p]}</h4>
          <div className="bond"><i style={{width:g.bond[p]+'%'}}/></div>
          <div className="story-progress">{['初次邀约','再次相约','说出心意',n>=3&&g.partner!==p?'朋友':'恋人'].map((s,i)=><span key={s} className={n>i||i===3&&n>=3&&g.partner!==p?'done':''}>{s}</span>)}</div>
          <p>{!onBoard(g,p)&&g.partner!==p?'她正在招聘名册里。入职后可以一起工作、读她的来信，或发出第一次邀约。':n===0?'第一次约会随时可约。一起工作、外出调查也会拉近你们的距离。':n===1?'第 4 周起，亲密达到 24 可以再次邀约。':n===2?g.partner?'已经有了恋人，仍可和她一起工作和调查。':'第 8 周起，亲密达到 52 可以一起决定未来的关系。':g.partner===p?n===3?'你们还有一次恋人邀约。这一天的约定，会在后日谈里兑现。':'下班短讯和两人计划还可以一起回看。经营结算后有后日谈。':'说好了，还要做很久很久的朋友。依然能一起回短讯、逛街角和灯会。'}</p>
        </div>
      </div>
      <EmployeeThreads/>
    </div>
    <div className="next-row">
      <div className="date-name" id="day-invite" aria-live="polite" aria-atomic="true">
        <h3><span>{info.name}</span> · {encounterName(g,p)}</h3>
        <small>{finished?'下班后还能继续见面':!onBoard(g,p)&&g.partner!==p?'入职后可邀约':why?'当前无法邀约':['半周 / '+visitFee+' 万',...gainHint].join(' · ')}</small>
      </div>
      {!onBoard(g,p)&&g.partner!==p?<button className="primary" onClick={()=>{select(p);open('recruit')}}>前往招聘<ChevronRight/></button>:
      <div className="date-actions"><button className="soft" aria-label="共度假日" title={vacation.reason||'6 万 · 一次公司事务'} onClick={day} disabled={!!vacation.reason}>共度假日<small>{vacation.reason||'6 万 · 1 次事务'}</small></button>
      {finished?<button className="primary" onClick={()=>open('post',leads.indexOf(p))}>查看她的短讯<ChevronRight/></button>:<button className="primary" aria-describedby="day-invite" disabled={!!why} onClick={()=>add(a)}>{why||'发出邀约'}{!why&&<Heart/>}</button>}</div>}
    </div>
  </Modal>
}

const points:Record<Person,[number,number]>={xu:[21,36],xia:[84,34],shen:[19,69],lin:[73,75]}
const places:Record<Person,string>={
  shen:'一段有杂音的旧录音。她约你带上耳机，在下一艘渡船靠岸前做个试验。',
  xia:'白礁送来了三批样品。去厂里换一台电源试试，顺便谈谈流片费用。',
  xu:'会展中心保留了一段旧浮标的工作录像，开馆前她能借到放映室。',
  lin:'河边的老店收了一批旧电路板。听雨的红铅笔已经削好了。'
}
export function City(){
  const g=useGame()
  const {back,open,followTip}=useUI()
  const staged=preview(g)
  const [p,pick]=useState<Person>(people.find(id=>!staged.clues.includes(id))||people[0])
  const c=cast[p]
  const add=useReserve()
  const a:Action={id:'explore',person:p}
  const why=g.clues.includes(p)?'调查完成':staged.clues.includes(p)?'已安排':reason(g,a)
  return <div className="fullscreen-layer city" role="dialog" aria-label="城市探索">
    <div className="city-map">
      <Backdrop art="city"/>
      <div className="city-shade"/>
      {people.map(id=>{
        const visited=g.clues.includes(id)
        const queued=!visited&&staged.clues.includes(id)
        return <button key={id} onClick={()=>pick(id)} className={'landmark '+(visited?'visited':'')} aria-pressed={p===id}
          style={{left:points[id][0]+'%',top:points[id][1]+'%'}}>
          {visited?<Check/>:queued?<ClipboardList/>:<MapPin/>}{cast[id].place}<i/>
        </button>
      })}
    </div>
    <header className="city-header"><div><small>临津　/　实地调查</small><h2>三十二秒</h2></div>
      <button className="quiet" onClick={()=>open('notes')}><NotebookText/>线索 {g.clues.length} / 4</button>
      <IconButton label="返回工作室" onClick={back}><X/></IconButton></header>
    <div className="location-info" key={p}>
      <Face id={p}/>
      <div className="location-hint">
        <h3>{c.place}<small>{c.name}</small></h3>
        <p>{g.clues.includes(p)?c.clue:places[p]}</p>
      </div>
      <div><small>{g.clues.includes(p)?'已记录线索':'5 万　·　亲密 +9　·　口碑 +3'}</small>
        <button className="primary" data-coach-glow={followTip==='fieldTrip'&&!why||undefined} disabled={!!why} onClick={()=>add(a)}>{why||'安排调查'}{!why&&<ArrowRight/>}</button></div>
    </div>
  </div>
}

const archiveTabs=['合同与进度','人物关系','调查笔记','经营周报']
export function Archive({notes=false}:{notes?:boolean}){
  const g=useGame()
  const {open,chooseBrief}=useUI()
  const c=contracts[g.route]
  const [tab,select]=useState(notes?2:0)
  const offer=licenseWindow(g)
  const quote=preview(g)
  const forecast=estimates(quote),prep=firstBonuses(g)
  return <Modal title="项目档案" scene="chip" classes="archive" wide aside={<small className="muted">第 {pad(g.week)} / {campaignWeeks} 周</small>}>
    <div className="tabs">{archiveTabs.map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>select(i)}>{i===2&&coast(g)?'观测手记':t}{i===2&&<small> {coast(g)?tunedCount(g)+'/6':sequel(g)?siteCount(g)+'/6':g.clues.length+'/4'}</small>}</button>)}</div>
    <div className="scroll" key={tab}>
      {tab===0?<div className="dossier">
        {coast(g)?<section><h3>候鸟 03 · {objective(g).label}</h3>
          <p>折青群岛　/　{has(g,'oldTape')?'找回旧磁带':'从燕尾港开始，至少调谐三站后回灯塔'}</p>
          <ProjectMeters g={g} detail/>
          <small className="accent"><Flag/>{goal(g)}</small>
          <p>现货 {g.stock} 批，留货线 {g.isles.reserve} 批，预计周末外售 {forecastCash(g).ships} 批。每批报价 {c.price} 万。</p>
          <p>已收录 {allClips(g)} 段{g.isles.joint?'（其中联合分析 '+g.isles.joint+' 段）':''}，本周预计新增 {coastForecast(g).clips} 段，服务费 {coastForecast(g).income} 万。</p>
          <button className="soft" onClick={()=>open('chart')}><MapPin/>群岛海图</button>
        </section>:sequel(g)?<section><h3>{briefing(g)}</h3>
          <p>栖川铁路桥　/　{has(g,'synced')?'记录仪已同步':'踏查两处后，打开校时台'}</p>
          <ProjectMeters g={g} detail/>
          <small className="accent"><Flag/>{goal(quote)}</small>
          <p>第 22 周末验收。需累计交付 {deliveryGoal(g)} 批，认证达到 {certGoal(g)}%。每批报价 {c.price} 万。</p>
          <p>良率 {g.yield}%，库存 {g.stock} 批。试装需 10 批库存，不计入交付量。</p>
          <button className="soft" onClick={()=>open('clock')}><Activity/>校时台</button>
        </section>:<section><h3>微澜 01　·　{c.name}</h3>
          <p>{c.customer}　/　{c.feature}　·　{has(g,'bench')?'前端已验收':'可在'+(g.tapeWeek?'量产':'研发')+'中心调试前端'}</p>
          <ProjectMeters g={g} detail/>
          <small className="accent"><Flag/>{goal(quote)}</small>
          {offer?<p>{offer.note}</p>:<>
            <p>第 12 周末验收，需累计交付 {c.goal} 批，良率 {c.yieldGoal}%。每批报价 {c.price} 万。</p>
            <p>{g.tapeWeek?'第 '+g.tapeWeek+' 周完成流片，'+(has(g,'premium')?'已优化封装。':'使用标准工艺。')+'当前有 '+g.stock+' 批库存。':'标准流片 '+tapeCost(quote)+' 万，封装优化另加 32 万。第 9、10 周补投加急费 22 万。'}</p>
          </>}
          {!g.tapeWeek&&g.week<=10&&<p>按当前排程预测，标准工艺首批良率约 {forecast.yield}%，意向订单 {forecast.orders} 批。实际按签字时数据计算。</p>}
          {g.week<=10&&!g.tapeWeek&&(prep.yield>0||prep.orders>0)&&<small className="accent">已含工位准备{prep.yield>0&&' · 良率 +'+prep.yield+'%'}{prep.orders>0&&' · 订单 +'+prep.orders+' 批'}</small>}
        </section>}
        <section><h3>经营记录</h3>
          <dl>{[
            ['账面资金',g.cash+' 万'],['每周固定支出',payroll(g)+' 万'],
            ['本周预估结余',forecastCash(g).amount+' 万'],['士气与口碑',g.morale+' / '+g.rep],
            ['在职专员',employed(g).length+' 人'],['办公地点',townName[g.company.town]],['品牌知名度',g.company.brand+' / 100'],['仿真工具',has(g,'license')?'已升级':'基础版'],
            ['周转金',has(g,'credit')?'已使用':'可用一次'],['接通电路',levels.filter((_,i)=>has(g,'board'+i)).length+' / 3']
          ].map(([t,v])=><div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>
          {g.ledger&&<p>创业挑战 · 上周尾款 {g.ledger.due} 万。点顶部简报，在收支账本调整收款方式。</p>}
          <small className="muted">结余已计固定支出、到期签约和交付回款，未计剧情与流片费。</small>
          <button className="soft product-link" onClick={()=>{open('brief');chooseBrief(4)}}><Cpu/>{g.products?.length?'管理产品线':'产品交付计划'}<ChevronRight/></button></section>
        </div>:tab===1?<div className="people-record">{leads.map(id=><article key={id}>
          <Face id={id}/><div><h3>{cast[id].name}<small>{cast[id].role}</small></h3>
            <p>{personState(g,id)}　·　亲密 {g.bond[id]}　·　{g.meetings[id]} 次邀约</p>
            <small>{g.meetings[id]?cast[id].token:cast[id].hobby}</small></div>
        </article>)}</div>:tab===2&&coast(g)?<div className="case-notes">
          <div className="hint">{has(g,'oldTape')?'四点十七分的广播来自一盘旧磁带。':'调好任意三座站，在折青灯塔追查同一声咳嗽。'}</div>
          <button className="soft" onClick={()=>open('chart')}><MapPin/>打开群岛海图</button>
          {sites.map(k=>{const s=station(g,k),v=islands[k];return <article key={k}>{s?.tuned?<Check/>:<MapPin/>}<div>
            <h3>{v.name} · {s?.tuned?v.voice:cast[v.lead].name}</h3>
            <p>{s?.tuned?v.after:s?'已建成，等待拾音调谐。':v.brief}</p>
          </div></article>})}
        </div>:tab===2&&sequel(g)?<div className="case-notes">
          <div className="hint">{has(g,'synced')?'同步后车轮峰相差八毫秒，与实测车速吻合。':'选择至少两个地点踏查。车轮峰和校准脉冲，应该对齐哪一种？'}</div>
          <button className="soft" onClick={()=>open('clock')}><ScanLine/>打开校时台</button>
          {leads.map(p=>{const seen=g.company.heard.includes('trip-'+p);return <article key={p}>{seen?<Check/>:<MapPin/>}<div><h3>{fieldBook[p].place}</h3><p>{seen?fieldBook[p].clue:'等待与'+cast[p].name+'一起踏查'}</p></div></article>})}
        </div>:tab===2?<div className="case-notes">
          <div className="hint">{has(g,'fix')?'已解开疑案。把状态灯和前置放大器的回流路径分开，海湾重归安静。':has(g,'detour')?'复盘已结束。团队改掉了共用回流线，杂音消失了。':'老浮标每隔三十二秒响一次。收齐四处证据后，一起去白虹桥还原现场。'}</div>
          <button className="soft" onClick={()=>open('scope')}><ScanLine/>打开示波器</button>
          {people.map(id=><article key={id}>{g.clues.includes(id)?<Check/>:<MapPin/>}<div><h3>{cast[id].place}</h3><p>{g.clues.includes(id)?cast[id].clue:'等待与'+cast[id].name+'一起调查'}</p></div></article>)}
        </div>:<div className="archive-weeks">{g.reports.length>0&&<button className="past-weeks soft" onClick={()=>open('chronicle')}><Activity/>公司历程 · 查看 {g.reports.length} 周曲线<ChevronRight/></button>}{g.reports.length?[...g.reports].reverse().map((r,i)=><details key={r.week} open={!i}>
          <summary>第 {pad(r.week)} 周　·　{r.actions.join(' / ')}<small>余额 {r.after.cash} 万</small></summary>
          <ReportLines report={r}/></details>):<p>本周尚未结束。每周推进后，可以回看这里的经营流水。</p>}</div>}
    </div>
    <div className="next-row"><button className="quiet" onClick={()=>open('guide')}><NotebookText/>游戏手册</button>
      <button className="soft" onClick={()=>open(tab===1?'invite':tab===2?coast(g)?'chart':sequel(g)?'bridge':'city':'history')}>{['阅读记录','私人邀约',coast(g)?'群岛海图':sequel(g)?'栖川踏查':'城市探索','阅读记录'][tab]}<ChevronRight/></button></div>
  </Modal>
}

const pointsSVG=['50 0','100 50','50 100','0 50']
const sides=['上','右','下','左']
export function Circuit(){
  const g=useGame()
  const {play,toast,back}=useUI()
  const first=levels.findIndex((l,i)=>l.week<=g.week&&!has(g,'board'+i))
  const [idx,select]=useState(first<0?0:first)
  const level=levels[idx]
  const masks=g.turns[idx]
  const state=trace(masks)
  const paid=has(g,'board'+idx)
  const bonus=effectsText(limited(g,reward(idx,!!g.tapeWeek)))||'进度已达上限'
  function turn(action:number|'hint'|'reset'){
    const next=circuit(g,idx,action)
    play(next)
    if(has(next,'board'+idx))toast(next.plan.length<g.plan.length?'接通成功！已取消完成的研发项目':'接通成功　'+bonus)
  }
  return <Modal title="电路挑战" scene="signal" classes="puzzle" wide aside={<small className="good">不占用日程</small>}>
    <div className="tabs">{levels.map((l,i)=><button key={i} aria-pressed={idx===i} disabled={l.week>g.week} onClick={()=>select(i)}>
      {l.week>g.week?<><LockKeyhole/>第 {l.week} 周</>:<>{has(g,'board'+i)&&<Check/>}{l.name}</>}</button>)}</div>
    <div className="scroll puzzle-main">
      <div className="grid-wrap">
        <span className="input-led">IN</span><span className={'output-led '+(paid?'lit':'')}>OUT</span>
        <div className="wire-grid">
          {masks.map((m,i)=><button key={i} className={'wire '+(state.visit.has(i)?'live ':'')+(!m?'dead':'')} disabled={!m||paid}
            aria-label={'第 '+(Math.floor(i/cols)+1)+' 行 '+(i%cols+1)+' 列 '+(m?dirs.map((d,k)=>m&d?sides[k]:'').join(''):'空白')} onClick={()=>turn(i)}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path d={dirs.map((d,k)=>m&d?'M 50 50 L '+pointsSVG[k]:'').join(' ')} fill="none" stroke="currentColor" strokeWidth={9}/>
              {!!m&&<circle cx="50" cy="50" r={9} fill="#101d32" stroke="currentColor" strokeWidth="5"/>}
            </svg>
          </button>)}
        </div>
      </div>
      <div className="circuit-text">
        <h3>{paid?<><Check/>信号已接通</>:<><ScanLine/>{level.name}</>}</h3>
        <p>{paid?'这条通路已经通过测试，奖励记入当周经营流水。':'点击任意线段顺时针旋转 90°。让信号从左上角的 IN 流到右下角的 OUT。接上电源的线会亮起。'}</p>
        <div className="hint">{paid?'已领取首次通关奖励':'首次接通　'+bonus}</div>
        {!paid?<div className="btns"><button className="soft" onClick={()=>turn('reset')}><RotateCcw/>重置</button>
          <button className="primary" onClick={()=>turn('hint')}><Lightbulb/>校正一格</button></div>:
          <button className="primary" onClick={back}><Crosshair/>返回日程</button>}
      </div>
    </div>
  </Modal>
}
