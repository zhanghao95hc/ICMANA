import {constraint,workforce} from './teamBudget.ts'
import {StaffEstimate} from './StaffEstimate.tsx'
import { useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, Building2, ChevronRight, Plus, UserRoundPlus } from 'lucide-react'
import { css, Face, useUI } from './ui.tsx'
import { profiles } from './model.ts'
import type { Staff } from './model.ts'
import { boardQuote, employmentCost, teams } from './board.ts'
import type { Decision } from './board.ts'
import { campusLock, degree, efficiencyOf, floorPrice, leftToDo, mainSupport, pinned, seatsIn, stageOf, supervisor, supervisors, wageBill, wageCost, staffing } from './departments.ts'
import { byDept, campuses, catalogue, count, departments, deptIds, emptyCrew, shifts, sites } from './venture.ts'
import type { Crew, Dept, Growth, Project, Shift, Site } from './venture.ts'
import { change, CrewStripe, CrewTag, DecisionButton, LinkTo, Meter, money, Stepper, tone, useFirm, Value } from './firmUI.tsx'
import { ParkView } from './ParkView.tsx'
import { calibrationAdvice, qualifies, trialLayout, trimLimit } from './foundry.ts'

function CalibrationPreview({next,actions}:{next:Growth,actions:number}){
  const {b,pad,week}=useFirm()
  const pilot=pad.layout?.mask.pilot
  const run=pad.layout?.run
  const request=useMemo(()=>pilot&&run&&trialLayout(pilot,week,run,0),[pilot,week,run])
  const current=trimLimit(b),future=trimLimit(next)
  const active=pilot&&request&&!b.wafer&&b.projects.some(p=>p.id===pilot&&qualifies(p))
  if(!active&&current===future)return null
  const missing=active?request.extra-future:0
  return <div className="fab-staff" role="status">
    <div><strong>{active?catalogue[pilot].name+'试单':'拼片校准'}</strong>
      <span>校准 {current}{current!==future?' → '+future:''} 次</span>
      {active&&<LinkTo page="fab" id={pilot}>返回拼片</LinkTo>}
    </div>
    <small>{active?missing>0?'还差 '+missing+' 次。'+calibrationAdvice(next,missing):
      (current<request.extra?'调整后':'')+'校准次数足够，回到工作台重排可交齐。':
      b.wafer?'本次签单已锁定，调整只影响下张光罩。':'验证部有 1 人、满 4 人、派驻折青各多 1 次。'}</small>
    {active&&!actions&&<small className="v-warn">{next===b?'本周事务已用完。':'调整会用完本周事务。'}签单还需 1 次事务。</small>}
  </div>
}

function OfficeWing({id,draft}:{id:Site,draft?:Crew}){
  const {g,b,act}=useFirm()
  const {open}=useUI()
  const spec=campuses[id],park=b.sites[id],seats=seatsIn(g,id)
  const lease:Decision={kind:'space',site:id,change:1}
  const leave:Decision={kind:'space',site:id,change:-1}
  const why=boardQuote(g,lease).reason,exit=boardQuote(g,leave).reason
  const lock=campusLock(g,id)
  return <section className="v-block v-place" tabIndex={-1}>
    <ParkView site={id} park={park} seats={seats} draft={draft}/>
    <div className="v-title"><h3>{spec.place}</h3><strong className="good">{departments[spec.special].name}效率 +24%</strong></div>
    <p>{spec.detail}效率按本地员工占该部门的比例加权。</p>
    <div className="v-stats">
      <Value caption="已用 / 普通工位">{count(park.crew)} / {seats}</Value>
      <Value caption="当前周租">{money(park.floors*spec.rent)}</Value>
      <Value caption="新增一层">{money(floorPrice(b,id))}</Value>
    </div>
    <div className="v-row">
      <button className="soft" title={why} disabled={!!why} onClick={()=>act(lease,{detail:'增加 '+spec.seats+' 个普通工位，每周多付 '+spec.rent+' 万租金。前六层各增加一个项目席位。',confirm:'签订租约'})}><Building2/>{seats?'扩租一层':'租下首层'}</button>
      {park.floors>0&&<button disabled={!!exit} className="quiet" title={exit} onClick={()=>act(leave,{detail:'收回 '+spec.seats+' 个工位，周租减少 '+spec.rent+' 万。已付费用不退还。',confirm:'确认退租'})}>退租一层</button>}
      {id==='river'&&lock.includes('分部')&&<button className="v-link" onClick={()=>open('office')}>开设分部<ChevronRight/></button>}
    </div>
    <small className={why?'v-warn':''}>{why||'每层 +'+spec.seats+' 席，周租 +'+money(spec.rent)}{exit&&park.floors&&!why?'　·　'+exit:''}</small>
  </section>
}
function StaffingDesk({site}:{site:Site}){
  const {g,b,act,f}=useFirm()
  const now=b.sites[site].crew
  const [target,setTarget]=useState(now)
  const [move,setMove]=useState(false)
  const [dest,to]=useState<Site>(sites.find(k=>k!==site&&seatsIn(g,k)>0)??(site==='bay'?'river':'bay'))
  const [transfer,amount]=useState(emptyCrew)
  const seats=seatsIn(g,site)
  const crew=move?transfer:target
  const available=seatsIn(g,dest)-count(b.sites[dest].crew)
  const free=move?available-count(transfer):seats-count(target)
  const d:Decision=move?{kind:'move',source:site,site:dest,crew:transfer}:{kind:'crew',site,crew:target}
  const q=boardQuote(g,d)
  const labor=employmentCost(now,target)
  const delta=deptIds.reduce((s,k)=>s+wageCost(b,k,f.staff.total[k]+target[k]-now[k]).total,0)-wageBill(b)
  const onboarding=!move&&!q.reason?deptIds.flatMap(k=>{
    const t=b.teams[k],after=q.next.growth!.teams[k]
    if(after.xp===t.xp&&after.stress===t.stress)return []
    return [departments[k].name+'技能 '+t.xp+' → '+after.xp+(after.stress!==t.stress?'，疲劳 '+t.stress+' → '+after.stress:'')]
  }).join('。'):''
  function modify(k:Dept,v:number){
    if(move)amount({...transfer,[k]:v})
    else setTarget({...target,[k]:v})
  }
  function submit(){
    const loss=labor.lost?'含解约补偿 '+money(labor.compensation)+'。':''
    const detail=move?'保持部门与薪资，按每人 1 万支付调动费。':'入职即计周薪，本周工资变化 '+change(delta)+' 万。'+loss
    const a=workforce(g),n=workforce(q.next)
    const impact='普通工位 '+a.taken+' → '+n.taken+' / '+n.seats+'，全体部门周薪 '+a.wages+' → '+n.wages+' 万。预计售出 '+a.deliver+' → '+n.deliver+' 批，自研净额 '+a.net+' → '+n.net+' 万。'+constraint(a,n)
    act(d,{detail:detail+impact+(onboarding?onboarding+'。':''),confirm:move?'确认调动':labor.lost?'确认调整':'确认扩招',then:()=>{
      setTarget(q.next.growth!.sites[site].crew)
      amount(emptyCrew())
    }})
  }
  const plan=move?byDept(k=>now[k]-transfer[k]):target
  const preview=deptIds.some(k=>plan[k]!==now[k])&&count(plan)<=seats
  return <>
    <OfficeWing id={site} draft={preview?plan:undefined}/>
    <section className="v-block v-hiring" tabIndex={-1}>
    <div className="v-title"><h3>{campuses[site].name}团队</h3>
      <div className="v-switch">
        <button aria-pressed={!move} onClick={()=>setMove(false)}>批量扩招</button>
        <button aria-pressed={move} onClick={()=>setMove(true)}>跨城调动</button>
      </div>
    </div>
    {move?<div className="v-inline">
      <label>调往<select aria-label="调往园区" value={dest} onChange={e=>to(e.target.value as Site)}>{sites.filter(k=>k!==site).map(k=><option key={k} value={k}>{campuses[k].name} · 空 {seatsIn(g,k)-count(b.sites[k].crew)} 席</option>)}</select></label>
      <small>调动费每人 1 万</small>
    </div>:<div className="v-presets">
      {Object.values(teams).map(t=><button className="soft" key={t.name} disabled={count(t.crew)+count(target)>seats} onClick={()=>setTarget(byDept(k=>target[k]+t.crew[k]))}><Plus/>{t.name} {count(t.crew)}</button>)}
    </div>}
    <div className="v-grid-table v-hire-grid">
      <div className="v-thead"><span>部门</span><span>现有</span><span>招募 / 周薪</span><span>{move?'调动人数':'调整后人数'}</span></div>
      {deptIds.map(k=>{
        const dept=departments[k]
        return <div key={k}><CrewTag k={k}/><span>{now[k]}</span><span>{dept.fee} / {dept.pay} 万</span>
          <Stepper label={dept.name+(move?'调动人数':'人数')} value={crew[k]} set={v=>modify(k,v)} max={move?now[k]:seats}/>
        </div>
      })}
    </div>
    <CalibrationPreview next={q.next.growth??b} actions={leftToDo(q.next)}/>
    <div className="v-hire-price">
      <div className="v-stats">
        <Value caption={move?'调入后余位':'调整后余位'} highlight={free<0?'bad':''}>{free} 席</Value>
        <Value caption="当次支出">{money(move?count(transfer):labor.total)}</Value>
        <Value caption="周薪变化" highlight={tone(move?0:-delta)}>{change(move?0:delta)} 万</Value>
      </div>
      <button className="primary" onClick={submit} disabled={!!q.reason} title={q.reason}>{move?<ArrowLeftRight/>:<UserRoundPlus/>}{move?'执行调动':labor.lost?'调整编制':'批量招聘'}</button>
    </div>
    <div className="v-title">
      <small className={q.reason&&q.reason!=='先调整人数'?'v-warn':''}>{q.reason||'占用 1 次事务'}</small>
      <button className="v-link" onClick={()=>{setTarget(now);amount(emptyCrew())}}>重置人数</button>
      <LinkTo page="teams">分配人手</LinkTo>
    </div>
    <StaffEstimate after={q.next} reason={q.reason}/>
    {onboarding&&<p className="v-staff-note">人员变动　{onboarding}。新员工入职时技能和疲劳为零，部门按人数取平均。</p>}
    <small>{move?'调入园区须有空位，原项目分工保留。':'入职即计薪，缩编时每人补发一周基础工资。'}</small>
    </section>
  </>
}
export function Campuses(){
  const {g,b,pad}=useFirm()
  const [site,choose]=useState<Site>('bay')
  const sections=useRef<HTMLDivElement>(null)
  function jump(name:string){
    const el=sections.current?.querySelector<HTMLElement>(name)
    el?.focus({preventScroll:true})
    el?.scrollIntoView({block:'start'})
  }
  return <div className="v-column v-campus-list">
    <div className="v-sites">{sites.map(k=>{
      const p=b.sites[k],max=seatsIn(g,k),lock=campusLock(g,k)
      return <button key={k} aria-pressed={site===k} onClick={()=>choose(k)}>
        <span><strong>{campuses[k].name}</strong><small>{lock?lock.includes('分部')?'需开分部':lock:max?count(p.crew)+' / '+max+' 席':'可进驻'}</small></span>
        <CrewStripe crew={p.crew} capacity={max}/>
      </button>
    })}</div>
    <div className="park-shortcuts" role="group" aria-label="园区快速定位">
      <button onClick={()=>jump('.v-place')}>楼层租约</button>
      <button onClick={()=>jump('.v-hiring')}>调整人数</button>
      <button onClick={()=>jump('.staff-estimate')}>成本与产能</button>
    </div>
    <div ref={sections} className={'v-split v-staff-split'+(pad.layout?.mask.pilot&&!b.wafer?' for-trial':'')}>
      <StaffingDesk site={site} key={site+':'+b.sites[site].floors+':'+JSON.stringify(b.sites[site].crew)}/>
    </div>
    <small>普通员工按部门统计，与办公室里的合伙人和专员工位分开。临津共享 6 席，打通隔壁再得 4 席。栖川分部和联合中试车间各提供 4 席。</small>
  </div>
}

const names=Object.keys(shifts) as Shift[]
function ShiftCard({k}:{k:Dept}){
  const {g,b,act}=useFirm()
  const t=b.teams[k], info=efficiencyOf(g,k),chief=supervisor(g,k)
  const award=wageCost(b,k),rank=degree(t.xp)
  const changeLead=(id:string)=>act({kind:'dept',dept:k,lead:id?id as Staff:undefined,shift:t.shift})
  return <section className="v-block v-shift" style={css({'--team':departments[k].color})}>
    <div className="v-title"><h3><CrewTag k={k}/></h3><span>{info.n} 人</span><strong title="部门效率" className={info.rate>=100?'good':'v-warn'}>{info.rate}%</strong></div>
    <div className="v-leader">
      <Face id={chief}/>
      <label>负责人
        <select aria-label={departments[k].name+'负责人'} value={t.lead??''} onChange={e=>changeLead(e.target.value)}>
          <option value="">{profiles[departments[k].founder].name} · 合伙人</option>
          {supervisors(g,k).map(id=>{
            const other=deptIds.find(key=>key!==k&&b.teams[key].lead===id)
            return <option key={id} disabled={!!other} value={id}>{profiles[id].name} · {other?'已带队':id==='su'?'减压':'提效'}</option>
          })}
        </select>
      </label>
    </div>
    <div className="v-switch v-roster">{names.map(shift=><button key={shift} aria-label={departments[k].name+shifts[shift].name}
      aria-pressed={t.shift===shift} onClick={()=>t.shift!==shift&&act({kind:'dept',dept:k,lead:t.lead,shift})}>{shifts[shift].name}</button>)}</div>
    <div className="v-slim"><span>疲劳</span><Meter label="部门疲劳" value={t.stress} color={t.stress>=50?'#ff9d83':'#ffcb98'}/><span>{t.stress} → {info.nextStress}</span></div>
    <div className="v-slim"><span>技能 {rank} 级</span><Meter label="部门技能" value={t.xp} max={32}/><span>{t.xp} / 32</span></div>
    <small>周薪 {award.total} 万{award.extra?'（含额外 '+award.extra+' 万）':''} · 驻地 +{info.local}%{info.guide?' · 带队 +'+info.guide+'%':''}</small>
  </section>
}
function Assign({p}:{p:Project}){
  const {g,b,f,act}=useFirm()
  const base=f.staff.assignments[p.id]!
  const [row,set]=useState(base)
  const reserve=pinned(b,p.id)
  const d:Decision={kind:'allocate',id:p.id,slots:row}
  const q=boardQuote(g,d)
  const rowTotal=count(row)
  const draft=staffing(q.next)
  const free=mainSupport(q.next)
  const summary=deptIds.filter(k=>free[k]>0).map(k=>departments[k].contract+' +'+free[k]).join('，')
  return <div className="v-assign">
    <div className="v-grid-table v-team-grid">
      <div className="v-thead"><span>部门</span><span>总人数</span><span>已锁给其他项目</span><span>本项目人数</span><span>{b.after?'空闲人数':'剩余支援'}</span></div>
      {deptIds.map(k=><div key={k}>
        <CrewTag k={k}/><span>{f.staff.total[k]}</span><span>{reserve[k]}</span>
        <Stepper label={departments[k].name+'分配人数'} value={row[k]} set={v=>set({...row,[k]:v})} max={f.staff.total[k]-reserve[k]}/>
        <span>{draft.free[k]}</span>
      </div>)}
    </div>
    <div className="v-row">
      <button className="primary" title={q.reason} disabled={!!q.reason} onClick={()=>act(d)}>固定分配 {rowTotal} 人</button>
      <DecisionButton kind="soft" d={{kind:'allocate',id:p.id}}>恢复自动</DecisionButton>
      <button className="v-link" onClick={()=>set(base)}>重置</button>
    </div>
    <p>{b.after?'自动调度随产品阶段变化。固定分配后请在投产时手动补足制造和市场人手。':
      summary?'未分配人手将支援主合同。'+summary+'。':'剩余人员按项目阶段和优先级自动调度，自动调度后有空闲的员工才支援主合同。'}</p>
  </div>
}
export function Departments(){
  const {g,b,f,pick,select}=useFirm()
  const dispatch=useRef<HTMLDivElement>(null)
  const active=b.projects.filter(p=>!p.paused)
  const selected=active.find(p=>p.id===pick)??active[0]
  const remaining=mainSupport(g)
  return <div className="v-column">
    <div className="v-title"><h3>部门排班</h3><div className="v-row">
      {active.length>0&&<button className="v-link" onClick={()=>dispatch.current?.scrollIntoView({block:'start'})}>项目分工<ChevronRight/></button>}
      <LinkTo page="campus">招募普通员工</LinkTo>
    </div></div>
    <div className="v-four">{deptIds.map(k=><ShiftCard key={k} k={k}/>)}</div>
    <details className="v-detail"><summary>排班持续生效　·　冲刺换产能，培训升技能，轮休降疲劳</summary>
      <p>冲刺产出 148%，额外支付 55% 工资，疲劳 +24。轮休产出 45%，疲劳 −36。培训产出 68%，额外支付 30% 工资，技能 +5。新员工会摊薄部门技能和疲劳，跨城调动保留原水平。常规排班疲劳 −6。每 8 点技能升一级，效率提升 8%。疲劳超过 25 后会拖慢进度。</p>
      <p>可在办公室招聘专员后委派带队。高谨负责研发、池晚晴负责验证、杜若负责制造、陶映或程屿负责市场，效率 +14%，转正后 +22%。苏棠可带任一部门，每周额外消除 14 点疲劳。一位专员限带一个部门。</p>
    </details>
    <div className="v-block v-dispatch-area" ref={dispatch}>
      <div className="v-title"><h3>项目分工</h3>{selected&&<LinkTo page="projects" id={selected.id}>调整项目</LinkTo>}</div>
      {!selected?<div className="v-column"><p>当前没有运行中的自主项目。</p>
        {!b.after&&<p>{deptIds.map(k=>departments[k].contract+' +'+remaining[k]).join('　·　')}</p>}
        <LinkTo page="projects">选择项目</LinkTo>
      </div>:<div className={'v-dispatch'+(active.length>4?' many':'')}>
        <div className="v-team-list">{active.map(p=><button key={p.id} aria-pressed={p===selected} onClick={()=>select(p.id)}>
          <span><strong>{catalogue[p.id].name} · {stageOf(p)}</strong><small>{p.slots?'固定分配':'自动调度'}　{count(f.staff.assignments[p.id]!)} 人</small></span><ChevronRight/>
        </button>)}</div>
        <Assign key={selected.id+JSON.stringify(selected.slots)+JSON.stringify(f.staff.assignments[selected.id])} p={selected}/>
      </div>}
    </div>
  </div>
}
