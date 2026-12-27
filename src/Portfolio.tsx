import {FollowBadge} from './FieldBook.tsx'
import { dueWeek, reserved } from './foundry.ts'
import { SampleView } from './Showroom.tsx'
import { packages } from './packageSurface.ts'
import { useLayoutEffect,useRef,useState } from 'react'
import { PriceLab } from './PriceLab.tsx'
import { ArrowUpRight, ChevronRight, ZoomIn, X, CirclePause, CirclePlay, LockKeyhole, RotateCcw } from 'lucide-react'
import { css,useUI } from './ui.tsx'
import { adLevels, catalogue, count, departments, deptIds, freshProject, markets, skus, policies, policyIds, variants, variantIds } from './venture.ts'
import type { Policy, Project, Recipe, Sku, Variant } from './venture.ts'
import { boardQuote, estimatedIndustry, openLock, recipeOf } from './board.ts'
import type { Decision } from './board.ts'
import { goals, projectLimit, projectSeats, seatsTaken, stageOf, workingOn } from './departments.ts'
import { bufferStock, demandFor, planningFee, erosion, marketNote, maxPrice, minPrice, paceLimit, pulse, reactionText, revisionCost, unitCost } from './market.ts'
import { weeksToLaunch } from './projection.ts'
import { change, Chip, colors, DecisionButton, LinkTo, Meter, money, Stepper, tone, useFirm, Value } from './firmUI.tsx'

import {LineExtras} from './CallDesk.tsx'

function Inspection({id,project,close}:{id:Sku,project?:Project,close:()=>void}){
  const s=packages[id],sku=catalogue[id]
  const sample=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const view=sample.current!.querySelector<HTMLElement>('.sample-view')!
    const pane=view.closest<HTMLElement>('.v-body')
    if(!pane)return
    // A short landscape display can otherwise hide the bottom controls behind
    // the finance strip. Keep the description scrollable below the model.
    const reveal=()=>{
      const box=pane.getBoundingClientRect(),area=view.getBoundingClientRect()
      if(area.top<box.top||area.bottom>box.bottom)pane.scrollTop+=area.top-box.top-3
    }
    const resize=new ResizeObserver(reveal)
    resize.observe(pane)
    return ()=>resize.disconnect()
  },[])
  return <div ref={sample} className="part-inspect" style={css({'--sample':s.accent})}>
    <SampleView model={id} revision={project?.edition} variant={project?.variant}/>
    <div className="part-story">
      <small>{project?.edition?'产品样片 · V'+project.edition:'封装概念图'}</small>
      <h3>{sku.name} · {sku.type}</h3>
      <p>{s.placement}</p>
      <dl><div><dt>封装</dt><dd>{s.glance}</dd></div><div><dt>顶标</dt><dd>{s.mark}</dd></div></dl>
      <small>拖动或按方向键旋转，Home 复位。</small>
      <button className="soft" onClick={close}><X/>收起样片</button>
    </div>
  </div>
}
function NewProject({id}:{id:Sku}){
  const [inspect,show]=useState(false)
  const {g,b,week,act,go}=useFirm()
  const spec=catalogue[id], sector=spec.sector
  const p=freshProject(id,week),signal=pulse(sector,week),preview=demandFor(g,p)
  const d:Decision={kind:'start',id}
  const q=boardQuote(g,d)
  const noTeam=seatsTaken(b)===0
  const eta=q.reason?undefined:weeksToLaunch(q.next)[id]
  const suggestion=noTeam?'公司尚未扩招，立项后需分配研发和验证人员。':eta?'按当前排班，约 '+eta+' 周完成研发验证。':'当前人手有限，请检查部门分工。'
  return <div className="v-column">
    {inspect?<Inspection id={id} close={()=>show(false)}/>:<div className="v-scene part-sample" style={css({'--sample':packages[id].accent})}>
      <div className="part-copy">
        <div className="v-scene-label">{markets[sector].name}　/　{spec.code}</div>
        <h3>{spec.name} · {spec.type}</h3><p>{spec.brief}</p>
      </div>
      <button className="part-zoom" aria-label="查看样片" onClick={()=>show(true)}>
        <Chip id={id} large/><span><ZoomIn/>查看样片</span>
      </button>
    </div>}
    <section className="v-block">
      <div className="v-title"><h3>立项评估</h3><LinkTo page="sales" id={id}>查看市场</LinkTo></div>
      <div className="v-stats">
        <Value caption="立项投入">{spec.fee} 万</Value>
        <Value caption="设计 / 验证">{spec.design} / {spec.test} 点</Value>
        <Value caption="建议售价">{spec.price} 万 / 批</Value>
        <Value caption="生产成本">{spec.cost} 万 / 批</Value>
      </div>
      <div className="v-pitch">
        <div><strong style={{color:colors[sector]}}>{markets[sector].name} · {signal.title}</strong><p>{signal.report}</p></div>
        <Value caption="竞品报价">{preview.rival} 万</Value><Value caption="按当前行情询价">{preview.demand} 批</Value>
      </div>
      <p>{suggestion}开发有进展时每周扣 {Math.ceil(spec.fee/15)} 万工具费。验证通过的下一周开始销售，默认周投产上限 {spec.pace} 批。</p>
      <div className="v-row">
        <button className="primary" disabled={!!q.reason} onClick={()=>act(d,{detail:suggestion,confirm:'确认立项'})}>立项 · {spec.name}</button>
        <small className={q.reason?'v-warn':''}>{q.reason||'使用 1 次事务'}</small>
        {noTeam&&!q.reason&&<LinkTo page="campus">先招聘</LinkTo>}
        {q.reason.includes('扩租')&&<LinkTo page="campus">扩租</LinkTo>}
      </div>
      {noTeam&&!q.reason&&!boardQuote(g,{...d,withTeam:true}).reason&&<button className="v-link" onClick={()=>act({...d,withTeam:true},{
        detail:'同时在临津扩招研发 2 人、验证 1 人、制造 2 人、市场 1 人，常规周薪合计 9 万。',confirm:'立项并扩招',then:()=>go('projects',id)
      })}>立项并配齐六人小队 · {spec.fee+17} 万<ArrowUpRight/></button>}
    </section>
  </div>
}
function RevisionOptions({p,pick,select}:{p:Project,pick:Variant,select:(k:Variant)=>void}){
  return <details className="v-paths">
    <summary>选择改版路线<span>{variants[pick].name} · 下一版单批成本 {money(unitCost({...p,edition:p.edition+1,variant:pick}))}</span></summary>
    <div>{variantIds.map(path=>{
      const spec=variants[path]
      const need=goals({...p,revising:true,target:path})
      return <button key={path} aria-pressed={path===pick} onClick={()=>select(path)}>
        <span className="v-title"><strong>{spec.name}</strong><small>投入 {money(revisionCost(p,path))}</small></span>
        <small>设计 {need.design}　验证 {need.test}　·　成本 {unitCost({...p,variant:path,edition:p.edition+1})} 万 / 批</small>
        <span>{spec.detail}</span>
      </button>
    })}</div>
    <small>各路线都享受第二版基础成本降低 1 万的效果。选择后点上方「改版」立项，同一时间只保留当前版本的路线效果。</small>
  </details>
}
function ProjectBanner({p}:{p:Project}){
  const {g,b,f,act}=useFirm()
  const spec=catalogue[p.id],target=goals(p), row=f.staff.assignments[p.id]!
  const current=f.lines[b.projects.indexOf(p)]
  const [inspect,show]=useState(false)
  const [pick,select]=useState<Variant>(p.variant??'standard')
  const canRevise=p.edition>0&&!p.revising&&!p.paused
  const specNext=variants[pick],cost=unitCost({...p,variant:pick,edition:p.edition+1})
  const eta=weeksToLaunch(g)[p.id]
  const status=stageOf(p),pause=p.paused
  const flip:Decision={kind:pause?'resume':'stop',id:p.id}
  const why=boardQuote(g,flip).reason
  return <section className="v-block v-active">
    <div className="v-title part-heading">
      <button className="part-icon" aria-label={inspect?'隐藏样片':'查看样片'} aria-expanded={inspect} onClick={()=>show(!inspect)}>
        <Chip id={p.id}/><ZoomIn/>
      </button>
      <div><small>{spec.code}　/　{markets[spec.sector].name}　/　{status}</small><h3>{spec.name} · {spec.type} {p.edition?'V'+p.edition:''}{p.variant?' · '+variants[p.variant].name:''}</h3></div>
      <div className="v-row">
        <button className="soft" disabled={!!why} title={why} onClick={()=>act(flip,pause?{}:{detail:'团队将回到自动调度，现货继续收取仓储费，原有进度保留。',confirm:'暂停项目'})}>
          {pause?<CirclePlay/>:<CirclePause/>}{p.shelved?'启封项目':pause?'恢复项目':'暂停项目'}
        </button>
        {canRevise&&<DecisionButton kind="soft" d={{kind:'revise',id:p.id,variant:pick}} options={{
          detail:'选择'+specNext.name+'，下一版单批成本 '+money(cost)+'。'+specNext.detail+'旧版继续供货。验证通过后重置产品年龄、提高信任，前四版逐步增加需求。',confirm:'启动改版'
        }}>改版 {money(revisionCost(p,pick))}</DecisionButton>}
      </div>
    </div>
    {inspect&&<Inspection id={p.id} project={p} close={()=>show(false)}/>}
    {canRevise&&<RevisionOptions p={p} pick={pick} select={select}/>}
    {p.revising&&<small>下一版 · {variants[p.target??'standard'].name}　验证通过后替换当前路线。</small>}
    {workingOn(p)?<div className="v-lab-row">
      {(['design','test'] as const).map((k,i)=><div key={k}>
        <div className="v-title"><span>{i?'验证':'设计'} {p[k]} / {target[k]}</span><small className="good">本周 +{current.lab[k]-p[k]}</small></div>
        <Meter label={i?'样片验证':'设计进度'} value={p[k]} max={target[k]} color={i?'#c6b3fb':'#92d8ff'}/>
      </div>)}
      <strong>{p.paused?'暂停中':eta?'约 '+eta+' 周完成':'等待人手'}</strong>
    </div>:<div className="v-stats v-mini">
      <Value caption="本版已售">{p.age} 周</Value>
      <Value caption="客户信任">{p.trust} / 100</Value>
      <Value caption="累计售出">{p.sold} 批</Value>
      <Value caption="累计营收">{money(p.receipts)}</Value>
      <Value caption="直接投入">{money(p.outlay)}</Value>
    </div>}
    <div className="v-team-line"><span>{p.slots?'固定':'自动'} · {count(row)} 人</span>{deptIds.map(k=><span key={k} style={{color:departments[k].color}}>{departments[k].name} {row[k]}</span>)}<LinkTo page="teams" id={p.id}>调度</LinkTo></div>
    {p.shelved&&<p>{why||'项目封存中，启封后占用一个项目席位。恢复前记得补充人手。'}</p>}
    {reserved(b,p.id)&&<div className="v-title"><small className="good">拼片第 {dueWeek(b.wafer!)} 周交付，签收前无法暂停或结项。</small><LinkTo page="fab" id={p.id}>查看委托</LinkTo></div>}
    {p.supply&&<small className={current.deal.fine?'v-warn':'good'}>长单优先发货 {current.deal.direct} / {current.deal.quota} 批，至第 {current.deal.until} 周。合同期内不可暂停或结束项目。</small>}
    {erosion(p)>0&&<small className="v-warn">本版已过首发期，需求系数降低 {erosion(p)} 个百分点。可通过改版恢复。</small>}
  </section>
}
function Settings({p}:{p:Project}){
  const {g,b,f,act,go,pad,stash}=useFirm()
  const [r,edit]=useState<Recipe>(()=>recipeOf(p))
  const i=b.projects.indexOf(p), current=f.lines[i]
  const d:Decision={kind:'tune',recipe:r,id:p.id}
  const q=boardQuote(g,d)
  const draft=q.reason?f:estimatedIndustry(q.next)
  const trial=draft.lines[i]
  const line=trial.record, today=current.record, sale=p.edition>0&&!p.paused
  const follow=()=>edit({...r,price:today.rival})
  const match=()=>edit({...r,pace:Math.min(paceLimit(p),Math.max(0,Math.min(line.demand,line.cap)-p.stock-(line.wafer?.received??0)))})
  const gain=draft.closing.net-f.closing.net
  const changeRecipe=(part:Partial<Recipe>)=>edit({...r,...part})
  const info=marketNote({...p,...r},trial)
  const policy=r.policy??'fixed'
  return <section className="v-block v-adjust">
    <FollowBadge id={p.id}/>
    <div className="v-title"><h3>{sale?'本周经营方案':'预设发售方案'}</h3><LinkTo page="sales" id={p.id}>市场反馈</LinkTo></div>
    <div className="v-settings">
      <div><label>售价 · 万 / 批</label><Stepper label="每批售价" min={minPrice(p)} max={maxPrice(p)} value={r.price} set={price=>changeRecipe({price})}/>
        <button className="v-link" onClick={follow}>跟随竞品 {today.rival} 万</button></div>
      <div><label>周投产上限 · 批</label><Stepper label="周投产上限" value={r.pace} max={paceLimit(p)} set={pace=>changeRecipe({pace})}/>
        {sale?<button className="v-link" onClick={match}>按需求扣除库存</button>:<small>设为 0 仅清仓</small>}</div>
      <div><label>每周推广 · 万</label><div className="v-switch">
        {adLevels.map(ads=><button key={ads} aria-label={'推广 '+ads+' 万'} aria-pressed={r.ads===ads} onClick={()=>changeRecipe({ads})}>{ads}</button>)}
      </div><small>开售后扣费</small></div>
      <div><label>分配优先级</label><div className="v-switch">
        {([1,2,3] as const).map(v=><button key={v} aria-pressed={r.priority===v} onClick={()=>changeRecipe({priority:v})}>{['低','中','高'][v-1]}</button>)}
      </div><small>{p.slots?'固定小组不受影响':'自动调度生效'}</small></div>
    </div>
    <div className="v-policy">
      <label>排产策略<select aria-label="排产策略" value={policy} onChange={e=>changeRecipe({policy:e.target.value as Policy})}>
        {policyIds.map(id=><option key={id} value={id}>{policies[id].name}</option>)}
      </select></label>
      <small>{policies[policy].hint}{policy==='buffer'?'目标余货 '+bufferStock(p)+' 批。':''}
        {policy!=='fixed'?'实际开工的周另收调度费 '+planningFee(p)+' 万，投产仍受上限约束。':''}</small>
    </div>
    <div className="v-preview">
      {sale&&<div className="v-stats v-mini">
        <Value caption="需求">{line.demand} 批</Value>
        <Value caption="实际投产">{line.made} 批</Value>
        <Value caption="预计售出">{line.sold} 批</Value>
        <Value caption="周末库存">{p.stock} → {line.stock}</Value>
        <Value caption="预计回款">{money(line.receipts)}</Value>
      </div>}
      {line.wafer&&<small className={line.wafer.waste?'bad':'good'}>拼片签收 {line.wafer.received} 批{trial.sample?'，含客户自提 '+trial.sample.qty+' 批':''}{line.wafer.waste?'，超仓报废 '+line.wafer.waste+' 批':''}。代工费 {money(line.wafer.fee)} 已计入本周成本。</small>}
      {line.reaction&&<small className="v-warn">前两周反馈　{reactionText(line.reaction)}</small>}
      <p>{info}</p>
      <LineExtras r={line}/>
      <small>{sale?'成本 '+unitCost(p)+' 万 / 批　·　产能 '+trial.volume+' 批　·　渠道 '+line.cap+' 批　·　':''}项目本周直接成本 {money(line.cost)}{trial.planning?'，含调度费 '+money(trial.planning):''}</small>
    </div>
    {sale&&<div className="v-row">
      <LinkTo page="fab" id={p.id}>晶圆拼片</LinkTo>
      <button className="v-link" onClick={()=>{stash({trial:{...pad.trial,[p.id]:r}});go('outlook',p.id)}}>带入四周推演<ArrowUpRight/></button>
    </div>}
    {sale&&<PriceLab company={q.next} project={{...p,...r}} power={draft.staff.power(draft.staff.assignments[p.id]!)} pick={price=>changeRecipe({price})}/>}
    <div className="v-row">
      <button className="primary" disabled={!!q.reason} onClick={()=>act(d)}>应用方案</button>
      <button className="v-link" onClick={()=>edit(recipeOf(p))}><RotateCcw/>还原</button>
      {q.reason&&q.reason!=='方案没有变化'?<small className="v-warn">{q.reason}</small>:
        <small>自主业务净额 {f.closing.net} → {draft.closing.net} 万 <strong className={tone(gain)}>（{change(gain)}）</strong></small>}
    </div>
  </section>
}
function ActiveProject({p}:{p:Project}){
  const {act,b}=useFirm()
  const {toast}=useUI()
  return <div className="v-column">
    <ProjectBanner p={p} key={p.edition}/>
    {!p.shelved&&<div className="v-title cell-portfolio"><small>设备可帮助验证、分选和门店交付。</small><LinkTo page="cell" id={p.id}>封测设备</LinkTo></div>}
    {!p.shelved&&<Settings p={p} key={JSON.stringify(recipeOf(p))}/>}
    <div className="v-title">
      <small>投产按实际制造量付费，包含未卖出的批次。每 8 批余货收 1 万仓储费，不足 8 批按 1 万计。</small>
      <button className="v-link bad" disabled={!!p.supply||reserved(b,p.id)} onClick={()=>act({kind:'retire',id:p.id},{confirm:'结束项目',detail:'永久清空这款产品的进度和库存，释放项目席位及所有团队。重新立项需要从头研发。',then:()=>toast('项目已结束，保留此前经营记录')})}>结束项目</button>
    </div>
  </div>
}
export function Portfolio(){
  const {b,g,pick,select,week}=useFirm()
  const shelf=useRef<HTMLDivElement>(null)
  const active=b.projects.find(p=>p.id===pick)
  useLayoutEffect(()=>{
    const list=shelf.current!,button=list.querySelector<HTMLElement>('[aria-pressed=true]')!
    const pane=list.closest<HTMLElement>('.v-body')
    if(pane)pane.scrollTop=0
    const reveal=()=>{
      const box=list.getBoundingClientRect(),r=button.getBoundingClientRect()
      if(r.left<box.left||r.right>box.right)list.scrollLeft+=r.left-box.left-(list.clientWidth-r.width)/2
      if(r.top<box.top||r.bottom>box.bottom)list.scrollTop+=r.top-box.top-(list.clientHeight-r.height)/2
    }
    const resize=new ResizeObserver(reveal)
    resize.observe(list);reveal()
    return ()=>resize.disconnect()
  },[pick])
  const menu=[...b.projects.map(p=>p.id),...skus.filter(id=>!b.projects.some(p=>p.id===id))]
  return <div className="v-portfolio">
    <div className="v-library" ref={shelf}>
      <div className="v-title"><h3>项目席位</h3><span>{projectSeats(b)} / {projectLimit(b)}</span></div>
      {menu.map(id=>{
        const p=b.projects.find(item=>item.id===id)
        const spec=catalogue[id],locked=spec.week>week
        const reason=p?'':openLock(g,id)
        return <button key={id} aria-pressed={pick===id} onClick={()=>select(id)} title={reason}>
          <Chip id={id}/><span><strong>{spec.name} <em>{p?stageOf(p):locked?'第 '+spec.week+' 周':spec.fee+' 万'}</em></strong>
            <small>{spec.type}</small></span>{locked?<LockKeyhole/>:<ChevronRight/>}
        </button>
      })}
    </div>
    {active?<ActiveProject key={pick} p={active}/>:<NewProject id={pick} key={pick}/>}
  </div>
}
