import {RelayDraft} from './RelayDesk.tsx'
import {useLayoutEffect, useMemo, useRef, useState} from 'react'
import {coachDraftPage,lessonPlan} from './coachPlan.ts'
import { FeatureHint } from './Coach.tsx'
import { Moon, NotebookPen, Trash2, ArrowDown, ArrowLeftRight, ArrowRight, ArrowUp, CalendarDays, Check, ChevronRight, ClipboardList, Coins, Copy, Flag, HeartPulse, MoveRight, Plus, RotateCcw, SlidersHorizontal, Users, X } from 'lucide-react'
import type {Action,Game,Lead} from './model.ts'
import { cast,coast,contracts,effectsText,leads,pad,productName,sequel,signed } from './model.ts'
import { availablePlan, licenseWindow, limited, plannedEffect, preview, reason, scheduleLabel } from './rules.ts'
import { adoptPlan, agendaLock, choices, comparePlan, datesFor, outlook, samePlan, signals, suggest } from './agenda.ts'
import type { Comparison, Priority, Signal } from './agenda.ts'
import { currentTrial, designs, matchesRound, sampleAt, trialProgress } from './trials.ts'
import { remaining } from './enterprise.ts'
import { maxNoteLength, rememberWeek } from './weekNotes.ts'
import { conditions, weather } from './coast.ts'
import { jobs, signedJob, windowAt } from './commissions.ts'
import { ActionArt } from './ActionArt.tsx'
import { TrialDesk } from './TrialDesk.tsx'
import { TrialArt } from './TrialArt.tsx'
import { Face, Modal, useArt, useGame, useUI } from './ui.tsx'

import {NightNotice} from './NightView.tsx'
import {reserved,visited} from './dateTime.ts'
import {BatchPreview,TapeBudget} from './ChipTrace.tsx'
import {ListeningWindow} from './ListeningWindow.tsx'

const nameOf=(plan:Action[])=>plan.map(scheduleLabel).join(' · ')||'尚未安排'
const groupName=(g:Game)=>[g.tapeWeek?'量产':'研发','经营','同行']
const templates:[Priority,string][]=[['goal','赶进度'],['cash','稳现金'],['team','顾团队']]
const marks=['A','B']
type Page='draft'|'trials'|'dates'
type Go=(page:Page)=>void
type Sheet={plan:Action[],label:string}
function initialSheets(g:Game,coach:boolean):Sheet[]{
  if(coach)return [{plan:g.plan,label:'已排日程'},{plan:lessonPlan(g).choice.plan,label:'小芯建议'}]
  const blank={...g,plan:[]}
  return [
    g.plan.length?{plan:g.plan,label:'已排日程'}:{plan:suggest(g,'goal'),label:'进度建议'},
    {plan:suggest(g.plan.length===2?blank:g,'cash'),label:'周转建议'}
  ]
}
function ChartHeader({comparison:c,other,index}:{comparison:Comparison,other:Comparison,index:number}){
  const g=useGame(),photo=useArt()
  const cash=c.closing.cash,delta=cash-other.closing.cash
  const morale=c.closing.morale,spirit=morale-other.closing.morale
  const portrait=coast(g)?'beacon':sequel(g)?'bridge':g.tapeWeek?'chip':'office'
  const change=(d:number)=><small className={d>0?'good':d<0?'bad':''}>{d?signed(d):'相同'}</small>
  return <div className="agenda-result">
    <div className="agenda-window">
      <img src={photo(portrait)} alt=""/>
      <small>{productName(g)}　 /　{c.clock.text}</small>
      <h3>方案 {marks[index]} · 周末预计</h3>
    </div>
    <div className="agenda-values" aria-live="polite">
      <div><span><Coins/>结余</span><strong className={cash<0?'bad':''}>{cash} <em>万</em></strong>{change(delta)}</div>
      <div><span><HeartPulse/>士气</span><strong>{morale}</strong>{change(spirit)}</div>
      <small>差值相对方案 {marks[1-index]}　·　金额单位为万</small>
    </div>
    {c.goals.length>0&&<div className="agenda-readings">
      {c.goals.map(k=><div key={k.name}>
        <span>{k.name} <em>{k.now}<MoveRight/>{k.next}</em><small> / {k.goal}{k.unit}</small></span>
        <div className="agenda-gauge" role="img" aria-label={k.name+'预计 '+k.next+k.unit+'，目标 '+k.goal+k.unit}>
          <i style={{width:Math.min(100,k.next/k.goal*100)+'%'}}/><b style={{width:Math.min(100,k.now/k.goal*100)+'%'}}/>
        </div>
        <small className={k.next>=k.goal?'good':'accent'}>{k.next>=k.goal?<><Check/>达标</>:'差 '+(k.goal-k.next)}</small>
      </div>)}
    </div>}
    {!(c.tape&&g.week>=7)&&<div className="agenda-subtotal">
      {c.tape?<><span>标准流片预留 <b>{c.tape.cost} 万</b></span><span>留款后 <b className={c.tape.balance<0?'bad':''}>{c.tape.balance} 万</b></span></>:
        g.tapeWeek?<><span>本周外售 <b>{c.ships} 批</b></span><span>余货 <b>{c.closing.stock} 批</b></span></>:<span>{licenseWindow(g)?.title} · 第 12 周归档</span>}
    </div>}
  </div>
}

function SignalLink({item:s,go}:{item:Signal,go:Go}){
  const {open}=useUI()
  const where=s.where
  return <button className={'agenda-signal'+(s.risk?' urgent':'')} onClick={()=>where==='trials'?go('trials'):open(where,s.tab)}>
    <Flag/><span><strong>{s.title}</strong><small>{s.info}</small></span><ChevronRight/>
  </button>
}

function ActionPicker({plan,slot,assign,group,setGroup}:{plan:Action[],slot:number,assign:(a:Action)=>void,group:number,setGroup:(n:number)=>void}){
  const g=useGame()
  const before=plan.slice(0,slot)
  const staged=preview(g,before)
  const trial=currentTrial(g),s=trial&&sampleAt(g,trial)
  return <div className="pick-week">
    <header><b>{slot?'后半周':'前半周'}选项</b>
      {groupName(g).map((k,i)=><button key={k} aria-pressed={i===group} onClick={()=>setGroup(i)}>{k}</button>)}
    </header>
    <div className="agenda-actions">
      {choices(g)[group].map(a=>{
        const list=[...plan]
        list[slot]=a
        const locked=reason(g,a,before)
        const drops=!locked&&slot===0&&!!agendaLock(g,list)
        const effect=limited(staged,plannedEffect(staged,a))
        const tip=effectsText({...effect,bonds:undefined})||'维持当前状态'
        const match=trial&&matchesRound(trial,s?.first?1:0,a)
        const active=plan[slot]&&samePlan([a],[plan[slot]])
        const label=scheduleLabel(a)
        return <button key={a.id+String(a.person)} disabled={!!locked} aria-pressed={!!active}
          onClick={()=>assign(a)} aria-label={'选入'+label} title={locked||effectsText(effect)}>
          {a.person?<Face id={a.person}/>:<ActionArt id={a.id}/>}
          <span><b>{label}{match&&<em>试作</em>}</b>
            <small>{locked||tip.split('  ·  ').map(part=><i key={part}>{part}</i>)}{drops&&<em>将腾空后半周</em>}</small>
          </span>
        </button>
      })}
    </div>
  </div>
}

function Upcoming({go}:{go:Go}){
  const g=useGame(),photo=useArt()
  const now=g.week
  const [focus,focusOn]=useState(now)
  const {play,toast}=useUI()
  const [drafts,edit]=useState<Record<number,string>>({})
  const datePane=useRef<HTMLDivElement>(null)
  const note=g.reminders?.[focus]??''
  const text=drafts[focus]??note
  const dates=useMemo(()=>datesFor(g),[g])
  function save(text:string){
    const next=rememberWeek(g,focus,text)
    if(next===g)return
    play(next)
    edit(old=>({...old,[focus]:text.trim()}))
    toast('第 '+focus+' 周提醒已'+(text.trim()?'保存':'清除'))
  }
  const reveal=useRef(false)
  useLayoutEffect(()=>{
    if(reveal.current)datePane.current?.scrollIntoView({block:'nearest'})
    reveal.current=false
  },[focus])
  function pick(n:number){
    if(n===focus){datePane.current?.scrollIntoView({block:'nearest'});return}
    reveal.current=true
    focusOn(n)
  }
  const c=useMemo(()=>comparePlan(g,g.plan),[g])
  const notices=useMemo(()=>signals(g,c),[g,c])
  const job=signedJob(g)
  const period=windowAt(g)
  const offer=licenseWindow(g)
  const steps:[number,string,string][]=[
    [1,'弦光开业','电路设计达到 30% 后，才可以排版图。先后次序很重要。'],
    [8,'标准流片','微澜 01 · '+contracts[g.route].thresholds.join(' / ')+'%，先扣固定开支再签字。'],
    [10,'末班补投','第 9、10 周允许补投，加急费 22 万。错过后仍可争取技术授权。'],
    offer?[12,'设计归档',offer.title+'。'+offer.note]:[12,'港口交付','量产良率 '+contracts[g.route].yieldGoal+'%，累计出货 '+contracts[g.route].goal+' 批。手上的余货会随产品交接。'],
    [13,'栖川来信','可靠性与外售分开验收。可在两处踏查后校时。'],
    [22,'桥检验收','完成桥梁认证与交付。机构、团队和未收货款会保留。'],
    [23,'群岛联测','开始时有 24 批现货。在海图花现货和事务建站，留意每周天气变化。'],
    [32,'候鸟过境','核对站数、录音和外售批次。收清尾款后，可保留结局继续经营。']
  ]
  const shown=steps.find(([n])=>n===focus)??steps.find(([n])=>n>focus)!
  const report=g.reports.find(r=>r.week===focus)
  const p=jobs.find(j=>j.start===focus)
  const desc=focus<=12?'微澜 01':focus<=22?'回响 02':'候鸟 03'
  return <div className="week-calendar">
    <section>
      <div className="agenda-window">
        <img src={photo(focus<=12?'city':focus<=22?'train':'shoals')} alt=""/>
        <small>第 {pad(focus)} 周　 /　{desc}{focus>=23?'　·　'+conditions[weather(focus)].label:''}</small>
        <h3>{shown[0]!==focus?'第 '+shown[0]+' 周 · ':''}{shown[1]}</h3>
        <p>{shown[2]}</p>
      </div>
      <div className="date-grid" aria-label="32 周项目日历">
        {Array.from({length:32},(_,i)=>{
          const n=i+1
          const event=steps.find(([w])=>w===n)
          const due=dates.some(d=>d.week===n)||g.reminders?.[n]
          const met=visited(g,n),night=met??reserved(g,n)
          const description=night?cast[night.id].name+(met?' · 有留影':n<now?' · 可重新约':' · 晚上有约'):''
          const title=[g.reminders?.[n],event?.[1],description].filter(Boolean).join(' ／ ')||'第 '+n+' 周'
          return <button key={n} className={(event?'date-marker ':'')+(n<now?'past':'')} aria-current={n===now?'date':undefined}
            aria-pressed={focus===n} aria-label={'日历第 '+n+' 周'} title={title} aria-description={description||undefined} onClick={()=>pick(n)}>
            {pad(n)}{due&&<i/>}{night&&<Moon className={'date-moon'+(met?' saved':n<now?' missed':'')} aria-hidden/>}
          </button>
        })}
      </div>
      <div className="date-guide"><span>暖色 · 里程碑</span><span>圆点 · 待办与提醒</span>
        {g.dates&&(g.dates.visits.length>0||g.dates.open.some(d=>d.booked))&&<span><Moon/>短讯</span>}
        <button onClick={()=>pick(now)}>回到本周</button></div>
      <div className="date-note" aria-live="polite" ref={datePane}>
        <h4>第 {pad(focus)} 周　{focus===now?'本周':report?'已结算':'预告'}</h4>
        {report?<p>{report.actions.join(' ／ ')}，周末结余 {report.after.cash} 万。</p>:
          focus===now?<p>{nameOf(g.plan)}。本周还可以办 {remaining(g)} 次事务。</p>:
          <p>{p?'新一轮委托开放，至第 '+p.end+' 周。':'本周仍在'+desc+'项目中。'}</p>}
        {focus>=23&&<p>{conditions[weather(focus)].desc}。</p>}
        {dates.filter(d=>d.week===focus).map(d=><p key={d.summary}>{d.summary} · {d.detail}</p>)}
        <NightNotice week={focus}/>
        {report&&note&&<p>当周提醒 · {note}</p>}
        {focus>=now&&<form className="week-note" onSubmit={e=>{e.preventDefault();save(text)}}>
          <label><NotebookPen/><input aria-label={'第 '+focus+' 周提醒'} maxLength={maxNoteLength} placeholder={'给第 '+focus+' 周留个提醒'}
            value={text} onChange={e=>edit({...drafts,[focus]:e.currentTarget.value})}/></label>
          {note&&<button type="button" onClick={()=>save('')} aria-label="清除提醒"><Trash2/></button>}
          <button type="submit" disabled={!text.trim()||note===text.trim()}>{note&&text.trim()===note?'已记下':'记下'}</button>
        </form>}
      </div>
    </section>
    <aside>
      <h3><ClipboardList/>本周跟进 <small>按已生效日程</small></h3>
      {notices.map(s=><SignalLink key={s.title} item={s} go={go}/>)}
      {!job&&<SignalLink go={go} item={{where:'brief',tab:1,title:'可选一份限时委托',info:'第 '+jobs[period].end+' 周末验收。签约需要一次公司事务。',risk:false}}/>}
      <div className="agenda-horizon">
        <h3><CalendarDays/>近期安排 <small>点选周次查看详情</small></h3>
        {outlook(g,dates).map(row=>{
          const label=steps.find(([w])=>w===row.week)?.[1]
          const info=[label,...row.facts].filter(Boolean).join(' · ')
          return <button key={row.week} aria-label={'查看第 '+row.week+' 周安排'} aria-pressed={row.week===focus} onClick={()=>pick(row.week)}>
            <b>第 {pad(row.week)} 周</b><span>{info||(row.week===now?nameOf(g.plan):'可添加提醒')}</span><ChevronRight/>
          </button>
        })}
      </div>
      <button className="soft" onClick={()=>go('draft')}>回到日程对照<ArrowRight/></button>
    </aside>
  </div>
}

export function Agenda(){
  const g=useGame(),{agendaPage:entry,play,toast,close,ask,chosen}=useUI()
  const [person,choose]=useState<Lead>(()=>entry!==undefined&&entry>=0?leads[entry]:currentTrial(g)??chosen)
  const panel=useRef<HTMLDivElement>(null)
  const summary=useRef<HTMLElement>(null)
  const [viewing,showSummary]=useState(false)
  function jump(){
    if(!panel.current||!summary.current)return
    if(viewing)panel.current.scrollTop=0
    else summary.current.scrollIntoView({block:'start'})
  }
  function reportPosition(){
    const zone=panel.current,target=summary.current
    if(!zone||!target)return
    const nearEnd=zone.scrollHeight-zone.clientHeight-zone.scrollTop<3
    const atEnd=zone.scrollTop>0&&(nearEnd||target.getBoundingClientRect().top-zone.getBoundingClientRect().top<zone.clientHeight*.4)
    if(viewing!==atEnd)showSummary(atEnd)
  }
  const coach=entry===coachDraftPage
  const [page,show]=useState<Page>(entry===-1?'dates':entry===undefined||coach?'draft':'trials')
  function go(next:Page){
    if(next!==page){showSummary(false);show(next)}
    else if(panel.current)panel.current.scrollTop=0
    if(next==='trials'&&trials)choose(trials)
  }
  const [sheets,setSheets]=useState(()=>initialSheets(g,coach))
  const [index,pick]=useState(coach?1:0)
  const [slot,focus]=useState(!coach&&g.plan.length===1?1:0)
  const [group,setGroup]=useState(0)
  const [notice,tell]=useState('')
  // A component can stay mounted behind a link to the map or books.
  // Recheck both plans against the new game before rendering projections.
  const safe=useMemo(()=>sheets.map(s=>agendaLock(g,s.plan)?availablePlan(g,s.plan):s.plan),[g,sheets])
  const trials=currentTrial(g)
  const plan=safe[index]
  const lock=agendaLock(g,sheets[index].plan)
  const c1=useMemo(()=>comparePlan(g,safe[0]),[g,safe[0]])
  const c2=useMemo(()=>comparePlan(g,safe[1]),[g,safe[1]])
  const c=index?c2:c1,other=index?c1:c2
  const matters=useMemo(()=>signals(g,c),[g,c])
  const active=slot>plan.length?0:slot
  const reversed=plan.slice().reverse()
  const reverseWhy=plan.length===2?agendaLock(g,reversed):'先填满两格'
  const didChange=!samePlan(g.plan,plan)
  function edit(list:Action[],label='自行安排',note=''){
    setSheets(old=>old.map((s,i)=>i===index?{plan:list,label}:s))
    tell(note)
  }
  function quick(id:Priority,caption:string){
    const base=g.plan.length===1?g.plan:[]
    const next=suggest(g,id,base)
    edit(next,caption,(base.length?'已保留原来的前半周。':'')+(id==='team'&&trials&&!trialProgress(g,next)?'还没有排入试作所需日程。':'只修改了草稿。'))
    focus(0)
  }
  function remove(i:number){
    const next=availablePlan(g,plan.filter((_,j)=>i!==j))
    edit(next,'自行安排',plan.length-next.length>1?'后半周依赖这项安排，已从草稿中一并移除。':'')
    focus(next.length)
  }
  function apply(){
    const next=adoptPlan(g,plan)
    if(next===g||lock)return
    const commit=()=>{play(next);close();toast('已排好'+nameOf(plan)+'，尚未推进本周')}
    if(g.plan.some((a,i)=>!plan[i]||!samePlan([a],[plan[i]])))ask({title:'替换本周日程',body:'把「'+nameOf(g.plan)+'」改为「'+nameOf(plan)+'」。已办的事务和夜晚安排保持不变。',ok:'确认替换',run:commit})
    else commit()
  }
  function draftForTrial(){
    go('draft')
    if(!trials)return
    const t=sampleAt(g,trials)!
    if(trialProgress(g,plan)){tell('当前方案已包含试作日程。');return}
    const next=suggest(g,'team',g.plan.length===1?g.plan:[])
    const target=next.findIndex(a=>matchesRound(trials,t.first?1:0,a))
    if(target<0){tell('请手动挑选标有「试作」的安排。');return}
    const existing=safe.findIndex(p=>trialProgress(g,p))
    const slot=existing>=0?existing:1
    function accept(){
      pick(slot)
      const used=existing>=0?safe[slot]:next
      if(existing<0)setSheets(old=>[old[0],{plan:next,label:'结对建议'}])
      tell('方案 '+marks[slot]+' 已包含试作日程，应用后再推进本周。')
      const i=used.findIndex(a=>matchesRound(trials!,t.first?1:0,a))
      focus(i)
      setGroup(Math.max(0,choices(g).findIndex(list=>list.some(a=>samePlan([a],[used[i]])))))
    }
    if(existing<0&&['自行安排','交换顺序','来自 A'].includes(sheets[1].label)){
      ask({title:'把结对建议放进 B',body:'将用「'+nameOf(next)+'」替换 B 草稿「'+nameOf(safe[1])+'」。应用前不会改动本周日程。',ok:'替换草稿',run:accept})
    }else accept()
  }
  return <Modal classes="week-desk" title="周计划" wide aside={<small>第 {pad(g.week)} 周　/　{productName(g)}</small>}>
    <nav className="week-tabs" aria-label="计划工作台">
      <button aria-pressed={page==='draft'} onClick={()=>go('draft')}><SlidersHorizontal/>日程对照</button>
      <button aria-pressed={page==='trials'} onClick={()=>go('trials')}><Users/>结对试作{trials&&<i/>}</button>
      <button aria-pressed={page==='dates'} onClick={()=>go('dates')}><CalendarDays/>项目日历</button>
    </nav>
    <div className="scroll desk-scroll" ref={panel} key={page} data-coach-topic={page==='trials'?'trial':'draft'} onScroll={page==='draft'?reportPosition:undefined}>
      {page==='draft'&&coach&&sheets[1].label==='小芯建议'&&<FeatureHint id="draftB" topic="draft" title="对照已排日程与建议" text="A 保留你打开时的日程，B 是小芯的试排。先看周末余额和交付，确认应用后才会改日程。"/>}
      {page==='draft'&&!coach&&g.week<=2&&<FeatureHint id="compare" topic="draft" title="在这里放心试排" text="点前半周或后半周，换一项看预估。只有应用方案才会更改正式日程。"/>}
      {page==='trials'&&!g.trials&&g.week<32&&<FeatureHint id="trials" topic="trial" title="选一位试作搭档" text="开工占 1 次事务。把两步要求的行动分两周排入日程，试机可以跳过。"/>}
      {page==='trials'?<TrialDesk id={person} pick={choose} toDraft={draftForTrial}/>:
        page==='dates'?<Upcoming go={go}/>:<div className="draft-columns">
          <div className="draft-side">
            <div className="draft-sheets">
              {sheets.map((s,i)=><button key={i} aria-label={'编辑方案 '+marks[i]} aria-pressed={index===i} onClick={()=>{
                pick(i);focus(safe[i].length===1?1:0);tell('')
              }}>
                <i>{marks[i]}</i><span><b>{s.label}</b><small>{nameOf(safe[i])}</small></span>
                <strong>{(i?c2:c1).closing.cash}<small>万</small></strong>
              </button>)}
            </div>
            <div className="draft-toolbar">
              <span>改排</span>
              {templates.map(([kind,name])=><button key={kind} onClick={()=>quick(kind,name)}>{name}</button>)}
              <button title="复制到另一份草稿" aria-label="复制到另一份草稿" onClick={()=>{
                setSheets(old=>old.map((s,i)=>i!==index?{plan,label:'来自 '+marks[index]}:s));tell('已复制到 '+marks[1-index]+'，可以换序对比。')
              }}><Copy/></button>
              <button title="恢复已生效日程" aria-label="恢复已生效日程" onClick={()=>{edit(g.plan,'已排日程');focus(g.plan.length===1?1:0)}}><RotateCcw/></button>
            </div>
            <div className="draft-order">
              {[0,1].map(i=><div key={i} className={active===i?'chosen':''}>
                <button className="shift-pick" aria-pressed={active===i} disabled={i>plan.length} aria-label={i?'编辑后半周':'编辑前半周'} onClick={()=>{focus(i);tell('')}}>
                  {plan[i]?<ActionArt id={plan[i].id}/>:<Plus/>}
                  <span><small>{i?'后半周':'前半周'}</small><b>{plan[i]?scheduleLabel(plan[i]):'未安排'}</b></span>
                </button>
                {plan[i]&&<button aria-label={i?'移除后半周':'移除前半周'} onClick={()=>remove(i)}><X/></button>}
              </div>)}
              <button className="draft-flip" title={reverseWhy||'交换前后半周'} aria-label="交换前后半周" data-blocked={!!reverseWhy} onClick={()=>{
                if(reverseWhy){tell('不能交换 · '+reverseWhy);return}
                edit(reversed,'交换顺序','已交换顺序，周末预估已更新。')
              }}><ArrowLeftRight/></button>
            </div>
            <p className="draft-note" role="status">{lock?'条件变化 · '+lock+'。请重新选择草稿。':notice||'点选半周，再从下方换入行动。只有应用后才会更改日程。'}</p>
            <ActionPicker plan={plan} slot={active} group={group} setGroup={setGroup} assign={a=>{
              const next=plan.slice();next[active]=a
              const valid=availablePlan(g,next)
              if(!valid[active]||agendaLock(g,valid))return
              edit(valid,'自行安排',next.length!==valid.length?'后半周需要先完成原安排，已为你腾空。':'');focus(active?0:1)
            }}/>
          </div>
          <aside className="draft-summary" ref={summary}>
            <ChartHeader comparison={c} other={other} index={index}/>
            <RelayDraft plan={c.plan}/>
            {coast(g)&&<ListeningWindow draft game={{...g,plan:c.plan}}/>}
            <BatchPreview trial={c}/>
            {c.tape&&g.week>=7&&<TapeBudget closing={c.closing}/>}
            {matters.slice(0,2).map(s=><SignalLink key={s.title} item={s} go={go}/>)}
            {!matters.slice(0,2).some(x=>x.where==='trials')&&<button className="draft-trial" onClick={()=>go('trials')}>
              <TrialArt person={trials??'shen'}/><span><b>{trials?designs[trials].name:'和同事做一件小样'}</b><small>{trials?cast[trials].name+' · 看看需要哪项日程':'两周试作 · 六份提案'}</small></span><ChevronRight/>
            </button>}
            <p className="mobile-agenda-note">预估包含周末自动结算，未计剧情选择、流片和委托验收。退出周计划后只保留已应用的日程。</p>
          </aside>
        </div>}
    </div>
    {page==='draft'&&<footer className="agenda-bottom">
      <span>含自动结算，未计剧情选择、流片和委托验收。<small>草稿只在本次周计划内保留。</small></span>
      <button className="agenda-jump" onClick={jump} aria-label={viewing?'回到编辑':'查看周末预估'}>
        <b className={c.closing.cash<0?'bad':'good'}>{c.closing.cash} 万</b>
        {viewing?<>编辑<ArrowUp/></>:<>预估<ArrowDown/></>}
      </button>
      <button className="primary" onClick={apply} disabled={!plan.length||!!lock||!didChange}>
        {plan.length&& !didChange?'当前日程':('应用方案 '+marks[index])}<ArrowRight/>
      </button>
    </footer>}
  </Modal>
}
