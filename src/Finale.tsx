import {CompanyPortrait} from './CompanyLetter.tsx'
import {PostLink} from './NightView.tsx'
import { noteFor } from './daybook.ts'
import { QuayView } from './QuayView.tsx'
import { serialNames } from './sideStories.ts'
import { CircuitSeal } from './StudioIcons.tsx'
import { SummaryCoach } from './Coach.tsx'
import { trialCount } from './trials.ts'
import { snapshot } from './highlights.ts'
import { canContinue, continueCompany } from './industry.ts'
import { turn } from './venture.ts'
import { companyResult } from './journey.ts'
import { lifetimeSales, productInfo } from './service.ts'
import { finishedJobs } from './commissions.ts'
import { useEffect, useMemo, useState, useRef, useLayoutEffect } from 'react'
import { ChartNoAxesCombined, BookOpen, ChevronRight, Ticket, Scan, Building2, EyeOff, ChevronDown } from 'lucide-react'
import { FloorView } from './FloorView.tsx'
import { currentFloor } from './workplace.ts'
import type { Identity, Town } from './model.ts'
import { allClips, objective, tunedCount } from './coast.ts'
import { coast, cast, contracts, epilogueTitle, has, leads, sequel, signed, people } from './model.ts'
import { finaleArt } from './engine.ts'
import { allVerdicts } from './sequel.ts'
import { briefing, built, certGoal, deliveryGoal, employed, siteCount } from './enterprise.ts'
import { Backdrop, Face, IconButton, useGame, useUI } from './ui.tsx'
import type { Chip } from './exhibit.ts'
import { drawModel } from './chipModel.ts'

function SampleSeal({part}:{part:Chip}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const c=ref.current?.getContext('2d')
    if(c)drawModel(c,part,-.47,.82,0,0)
  },[part])
  return <canvas className="sample-seal" ref={ref} aria-hidden="true" width={240} height={184}/>
}

function ReturnNotes(){
  const g=useGame(),{open}=useUI()
  const pages=g.daybook?.pages
  if(!pages?.length)return null
  const written=pages.filter(p=>p.decision)
  const books=canContinue(g)?written.filter(p=>noteFor(p).serial?.step===3):[]
  return <section className="return-notes" aria-label="归航手记">
    <button onClick={()=>open('daybook',0)} aria-label="重读工作手记"><BookOpen/>工作手记 · 回应 {written.length} / {pages.length}<ChevronRight/></button>
    {books.length>0&&<div>{books.map(p=>{
      const n=noteFor(p),id=n.serial!.person
      return <button key={id} onClick={()=>open('daybook',p.week)} aria-label={'重读尾声 · '+serialNames[id]}>
        <QuayView site={n.view!} shot={n.serial} paused/>
        <span><b>{serialNames[id]}</b><small>{cast[id].name} · 归航三联票</small></span><ChevronRight/>
      </button>
    })}</div>}
  </section>
}

export function Ending(){
  const g=useGame()
  const {open,begin,home,ask,play,layer}=useUI()
  const [hidden,hide]=useState(false)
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
  useEffect(()=>{
    if(visiting||layer)return
    const key=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
      if(e.code==='KeyH'||hidden&&e.key==='Escape'){
        e.stopImmediatePropagation()
        e.preventDefault()
        hide(!hidden)
      }
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[hidden,visiting,layer])
  if(display&&room)return <section className="screen studio campus touring" aria-label="回访办公室">
    <FloorView room={room} g={display} tour person={follow} clear={()=>track(undefined)} closeTour={finishVisit}
      onSelect={({person,item})=>track(person??item?.owner)}/>
  </section>
  return <section className={'screen ending'+(hidden?' finale-still':'')}>
    <Backdrop art={finaleArt(g)}/>
    {hidden?<button className="advance-area" aria-label="恢复界面" onClick={()=>hide(false)}/>:<>
    <IconButton className="finale-hide" label="隐藏界面" onClick={()=>hide(true)}><EyeOff/></IconButton>
    <div className="ending-text">
      <div className="scroll">
        <small className="finale-kicker"><CircuitSeal/>{coast(g)?'候鸟 03 · '+objective(g).label:sequel(g)?briefing(g):c.name}　/　{g.reports.length} 周历程{g.ledger?'　/　创业挑战':''}</small>
        <h2>{ending.title}</h2>
        <p>{ending.text}</p>
        <SummaryCoach/>
        {!!g.products?.length&&<div className="final-road" aria-label="沿途交付">
          {g.products.map(p=><button key={p.line} onClick={()=>open(p.line==='tide'?'sample-tide':'sample-rail')} aria-label={'展柜 · '+productInfo[p.line].name} title={allVerdicts[p.result]}>
            <SampleSeal part={p.line}/><span><small>{productInfo[p.line].name} · {p.shipped+p.late} 批</small><strong>{p.result}</strong></span>
          </button>)}
          <button aria-label="展柜 · 末批样片" onClick={()=>open(coast(g)?'sample-bird':'sample-rail')} title={allVerdicts[g.ending]}>
            <SampleSeal part={coast(g)?'bird':'rail'}/><span><small>{coast(g)?'候鸟 03':'回响 02'} · {g.shipped} 批</small><strong>{g.ending}</strong></span>
          </button>
        </div>}
        {!!g.dates?.visits.length&&<PostLink>本季留影 {g.dates.visits.length} 晚 · {g.dates.visits.some(v=>v.part===4)?'五晚长信与季末寄语':'重读回信'}</PostLink>}
        {g.trials&&<button className="soft trial-finale" onClick={()=>open('sampleBook')}>试作留档 · 完成 {trialCount(g)} / 6</button>}
        <details className="finale-record">
          <summary>
            {!!g.products?.length&&<span>累计交付 {lifetimeSales(g)} 批</span>}<span>{g.growth?.after?'终局':''}结余 {g.cash} 万</span><span>口碑 {g.rep}</span>
            <b>经营详情<ChevronDown/></b>
          </summary>
          <div className="ending-stats">
            <span>{g.week>12?(built(g,'branch')?'双城运营':'临津总部'):g.tapeWeek?'第 '+g.tapeWeek+' 周流片':'未流片'}</span>
          {coast(g)?<><span>站点 {g.isles.stations.length} / {objective(g).sites}</span><span>录音 {allClips(g)} / {objective(g).clips} 段</span></>:sequel(g)?<span>认证 {g.company.quality}% / {certGoal(g)}%</span>:<span>良率 {g.yield}% / {c.yieldGoal}%</span>}<span>交付 {g.shipped} / {coast(g)?objective(g).ship:sequel(g)?deliveryGoal(g):c.goal} 批</span>
          {!!g.agreements?.length&&<span>委托完成 {finishedJobs(g)} / {g.agreements.length}</span>}<span>在职专员 {employed(g).length} 人</span><span>知名度 {g.company.brand}</span>
        </div>
        {business&&(business.team>0||business.receipts>0)&&<div className="end-venture">
          自主业务　营收 {business.receipts} 万　净额 {signed(business.net)} 万　部门 {business.team} 人　{business.listed?'第 '+business.listed+' 周上市':'非上市'}
        </div>}
        </details>
        <CompanyPortrait/>
        <div className="ending-person">{g.partner?<><Face id={g.partner}/><div><h3>{epilogueTitle(g.partner)}</h3><span>与{cast[g.partner].name}的后日谈　·　亲密 {g.bond[g.partner]}</span></div></>:<><div className="founders">{people.map(p=><Face key={p} id={p}/>)}</div><div><h3>明天见</h3><span>你和四位合伙人留下了共同的回忆。</span></div></>}</div>
        <ReturnNotes/>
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
        <button className={canContinue(g)?'soft':'primary'} onClick={()=>open('album')}>回忆相册</button>
        <button className="soft" onClick={()=>open('save')}>保存结局</button>
        <button className="soft" onClick={begin}>重新开始</button>
        <button className="quiet" onClick={home}>主菜单</button>
      </div>
    </div>
    </>}
  </section>
}
