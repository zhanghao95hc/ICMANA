import {useId,useMemo,useRef,useState} from 'react'
import {ArrowRight,ArrowUp,Check,ChevronRight,LineChart,RotateCcw,Scale,SlidersHorizontal} from 'lucide-react'
import {TrackButton,ReviewLink} from './BusinessReview.tsx'
import {LiquidityFloor} from './MarketDecision.tsx'
import {recipeOf} from './board.ts'
import {qualifies} from './foundry.ts'
import {change,Chip,LinkTo,money,Stepper,tone,useFirm,Value} from './firmUI.tsx'
import {maxPrice,minPrice,paceLimit,reactionText} from './market.ts'
import {changes,comparePrices,presetIds,presets,proposal,sameRecipe,scenario,shortfall,trajectory,unreachable} from './outlook.ts'
import type {Outlook,Plan,Preset} from './outlook.ts'
import {adLevels,catalogue,policies,policyIds} from './venture.ts'
import type {Project,Recipe} from './venture.ts'

function Trend({base,trial,cursor,choose,edited}:{base:Outlook,trial:Outlook,cursor:number,choose:(n:number)=>void,edited:boolean}){
  const id=useId()
  const values=[...base.rows,...trial.rows].map(w=>w.r.net)
  const high=Math.max(...values),low=Math.min(...values)
  const mid=(high+low)/2,extent=Math.max(3,(high-low)*.65)
  const x=(i:number)=>12.5+25*i,y=(n:number)=>50-44*(n-mid)/extent
  const path=(data:Outlook)=>data.rows.map(({r},i)=>(i?'L':'M')+x(i)+','+y(r.net)).join(' ')
  const flat=high===low
  return <div className="sim-lines">
    <div className="sim-legend">
      <strong>每周经营净额 <small> / 万</small></strong>
      {edited&&<span>现行</span>}<span>{edited?'试算':'现行方案'}</span>
    </div>
    <div className="sim-graphic">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <defs><linearGradient id={id} x2="0" y2="1">
          <stop offset="0" stopColor="#86ead2" stopOpacity=".34"/>
          <stop offset="1" stopColor="#82e7ca" stopOpacity=".01"/>
        </linearGradient></defs>
        {[16,50,84].map(v=><path key={v} vectorEffect="non-scaling-stroke" stroke="#bcccdf1c" d={'M0 '+v+'H100'}/>)}
        {y(0)>0&&y(0)<100&&<path d={'M0 '+y(0)+'H100'} vectorEffect="non-scaling-stroke" stroke="#ffb19a8a" strokeDasharray="3 5"/>}
        <path fill={'url(#'+id+')'} d={path(trial)+'V100H12.5Z'}/>
        <path d={path(trial)} vectorEffect="non-scaling-stroke" fill="none" stroke="#88e4cb" strokeWidth="2.4" strokeLinejoin="round"/>
        {edited&&<path d={path(base)} vectorEffect="non-scaling-stroke" fill="none" stroke="#ffc195" strokeDasharray="6 5" strokeWidth="2" strokeLinejoin="round"/>}
      </svg>
      <div className="sim-axis" aria-hidden>{flat?<span>{high}</span>:<><span>{high}</span><span>{low}</span></>}</div>
      <div className="sim-points">
        {trial.rows.map(({r},i)=>{
          const current=base.rows[i].r.net
          return <button key={r.week} aria-pressed={cursor===i} aria-label={'查看第 '+r.week+' 周试算'} onClick={()=>choose(i)}>
            <span>
              {edited&&<i style={{top:y(current)+'%'}}/>}
              <i className="sim-mark" style={{top:y(r.net)+'%'}}/>
            </span>
            <small>第 {r.week} 周</small>
            <b>{change(r.net)}</b>
            {edited&&<em>{change(current)}</em>}
          </button>
        })}
      </div>
    </div>
  </div>
}
function Prices({p,plan,net,apply}:{p:Project,plan:Plan,net:number,apply:(v:Recipe)=>void}){
  const {g}=useFirm()
  const list=useMemo(()=>comparePrices(g,p,plan),[g,p,plan])
  const best=Math.max(...list.filter(v=>!v.blocked).map(v=>v.net))
  return <div className="sim-prices">
    <div className="v-title"><strong>{catalogue[p.id].name} · 邻近报价</strong><small>点击带入试算</small></div>
    <p>每个报价都试三种排产，列出其中四周公司净额较高的一种。其他设置保持不变。</p>
    {list.map(({recipe,net:total,blocked})=>
      <button key={recipe.price} className={best===total&&!blocked?'best':''} onClick={()=>apply(recipe)}>
        <b>{recipe.price} 万</b><span>{policies[recipe.policy??'fixed'].name}</span>
        <strong>{blocked?'透支风险':change(total-net)+' 万'}</strong><ChevronRight/>
      </button>)}
    <small>数值为相对当前试算的净额变化，仅比较上下 2 万内的整数价位。</small>
  </div>
}
function Editor({p,plan,net,save}:{p:Project,plan:Plan,net:number,save:(p:Plan)=>void}){
  const {b,select,f}=useFirm()
  const [open,show]=useState(false)
  const r=plan[p.id]??recipeOf(p)
  const spec=catalogue[p.id],live=b.projects.filter(qualifies)
  const rival=f.closing.lines.find(line=>line.id===p.id)?.rival
  function patch(edit:Partial<Recipe>){
    save({...plan,[p.id]:{...r,...edit}})
  }
  return <div className="sim-editor v-block">
    <div className="v-title">
      <h3><SlidersHorizontal/> 调整方案</h3>
      <select aria-label="推演项目" value={p.id} onChange={e=>select(live.find(t=>t.id===e.target.value)!.id)}>
        {live.map(t=><option key={t.id} value={t.id}>{catalogue[t.id].name}{plan[t.id]&&!sameRecipe(plan[t.id]!,t)?' · 已调':''}</option>)}
      </select>
    </div>
    <div className="sim-product">
      <Chip id={p.id}/><div><strong>{spec.name}　{spec.type}</strong>
        <small>现价 {p.price} 万　同行 {rival} 万　库存 {p.stock} 批</small></div>
    </div>
    <div className="sim-tuning" key={p.id}>
      <div><label>每批售价 · 万</label><Stepper label="推演售价" value={r.price} min={minPrice(p)} max={maxPrice(p)} set={price=>patch({price})}/></div>
      <div><label>周产上限 · 批</label><Stepper label="推演上限" value={r.pace} max={paceLimit(p)} set={pace=>patch({pace})}/></div>
    </div>
    <label>排产策略
      <select aria-label="推演排产策略" value={r.policy??'fixed'} onChange={e=>patch({policy:policyIds.find(k=>k===e.target.value)})}>
        {policyIds.map(k=><option key={k} value={k}>{policies[k].name}</option>)}
      </select>
    </label>
    <div className="sim-setting"><span>推广 · 万</span>
      <div className="v-switch">{adLevels.map(ads=><button key={ads} aria-label={'试投 '+ads+' 万'} aria-pressed={r.ads===ads} onClick={()=>patch({ads})}>{ads}</button>)}</div>
    </div>
    <div className="sim-setting"><span>调度优先级</span>
      <div className="v-switch">{([1,2,3] as const).map(priority=><button key={priority} aria-pressed={r.priority===priority} onClick={()=>patch({priority})}>{['低','中','高'][priority-1]}</button>)}</div>
    </div>
    <div className="v-title">
      <button className="v-link" onClick={()=>show(!open)} aria-expanded={open}><Scale/>{open?'收起比价':'比较附近报价'}</button>
      <button className="v-link" onClick={()=>patch(recipeOf(p))} disabled={sameRecipe(p,r)}>还原此款</button>
    </div>
    {open&&<Prices p={p} plan={plan} net={net} apply={recipe=>{patch(recipe);show(false)}}/>}
  </div>
}
function WeeklyPanel({trial,cursor,choose,back}:{trial:Outlook,cursor:number,choose:(n:number)=>void,back:()=>void}){
  const {select,go,b,pick}=useFirm()
  const {r,short,channel,fines,stock}=trial.rows[cursor]
  const focus=r.lines.find(l=>l.id===pick)??r.lines[0]
  const notify=focus&&reactionText(focus.reaction)
  const fee=r.lines.reduce((n,l)=>n+(l.wafer?.fee??0),0)
  const received=r.lines.reduce((n,l)=>n+(l.wafer?.received??0),0)
  return <section className="sim-week v-block" tabIndex={-1} aria-label="试算明细">
    <div className="sim-jump">
      <div className="v-switch">{trial.rows.map(({r},i)=><button key={r.week} aria-pressed={cursor===i} onClick={()=>choose(i)}>第 {r.week} 周</button>)}</div>
      <button className="v-link" onClick={back}><ArrowUp/>返回推演图</button>
    </div>
    <div className="v-title"><h3>第 {r.week} 周 · 试算明细</h3>
      <small>营收 {money(r.receipts)}　直接成本 {money(r.direct)}　固定 {money(r.rent+r.filing+r.wages)}</small>
    </div>
    <div className="v-stats">
      <Value caption="缺货" highlight={short?'v-warn':''}>{short} 批</Value>
      <Value caption="渠道未覆盖" highlight={channel?'v-warn':''}>{channel} 批</Value>
      <Value caption="合约赔付" highlight={fines?'bad':''}>{money(fines)}</Value>
      <Value caption="周末库存">{stock} 批</Value>
      <Value caption="代工费">{money(fee)}</Value>
      <Value caption="拼片到货">{received} 批</Value>
    </div>
    <div className="sim-log">
      <div><span>产品</span><span>询价</span><span>自制</span><span>到货</span><span>售出</span><span>缺货</span><span>渠道缺口</span><span>结存</span><span>毛利</span></div>
      {r.lines.map(l=><button key={l.id} aria-pressed={l.id===focus?.id}
        onClick={()=>select(l.id)}>
        <strong>{catalogue[l.id].name}</strong>
        <span>{l.demand}</span><span>{l.made}</span><span>{l.wafer?.received??0}</span><span>{l.sold}</span>
        <span className={shortfall(l)?'v-warn':''}>{shortfall(l)}</span>
        <span className={unreachable(l)?'v-warn':''}>{unreachable(l)}</span>
        <span>{l.stock}</span><span className={tone(l.receipts-l.cost)}>{change(l.receipts-l.cost)}</span>
      </button>)}
    </div>
    <div className="v-title">
      {focus&&<small>{catalogue[focus.id].name}　{notify||'同行每批 '+focus.rival+' 万'}　信任 {focus.trust}</small>}
      <div className="v-row">
        {focus&&b.projects.some(p=>p.id===focus.id&&qualifies(p))&&<button className="v-link" onClick={()=>{select(focus.id);document.querySelector('.sim-editor')?.scrollIntoView({block:'nearest'})}}>调整{catalogue[focus.id].name}试算<ArrowRight/></button>}
        <button className="v-link" onClick={()=>go('fab',focus?.id)}>试排光罩<ArrowRight/></button>
        <LinkTo page="teams">调整人手</LinkTo>
      </div>
    </div>
  </section>
}

export function OutlookDesk(){
  const {g,b,week,act,pick,pad,stash}=useFirm()
  const desk=useRef<HTMLDivElement>(null)
  const [cursor,choose]=useState(0),[preset,tag]=useState<Preset>()
  const selling=b.projects.filter(qualifies)
  const selected=selling.find(p=>p.id===pick)??selling[0]
  const initial=pad.trial??{}
  const [plan,edit]=useState<Plan>(initial)
  const base=useMemo(()=>trajectory(g),[g])
  const candidate=useMemo(()=>proposal(g,plan),[g,plan])
  const trial=useMemo(()=>candidate.reason?base:trajectory(candidate.next),[candidate,base])
  const updates=changes(g,plan)
  const delta=trial.net-base.net,changed=!!updates.length
  function save(next:Plan,key?:Preset){
    tag(key)
    edit(next)
    stash({trial:next,trigger:undefined})
  }
  function showPoint(i:number){
    choose(i)
    const panel=desk.current?.querySelector<HTMLElement>('.sim-week')
    panel?.focus({preventScroll:true})
    panel?.scrollIntoView({block:'start'})
  }
  function back(){
    const chart=desk.current?.querySelector<HTMLElement>('.sim-results')
    chart?.querySelector<HTMLButtonElement>('.sim-points [aria-pressed=true]')?.focus({preventScroll:true})
    chart?.scrollIntoView({block:'start'})
  }
  function apply(){
    const summary=updates.map(({id})=>catalogue[id].name).join('、')
    act({kind:'batch',updates,remember:true,track:!b.benchmark},{detail:'修改'+summary+'的经营方案，四周自主净额预计变化 '+change(delta)+' 万。'+(b.benchmark?'原复盘记录保持不变。':'同时记下这份预测，供之后四周复盘。')+'方案持续有效，可随时调整。不会推进时间。',confirm:'应用方案',then:()=>save({})})
  }
  const reason=trial.blocked?'第 '+trial.blocked+' 周可能超出透支额度，请先降低支出。':
    preset?presets[preset].detail:changed?'仅在应用后改变经营方案。调整会持续到下次修改。':'可先选一个方案，再对单款产品微调。'
  const when=week<=32&&week+3>32?'跨越结局时，假设继续经营并选择续签维保。':''
  return <div className="sim-desk v-column" ref={desk}>
    <div className="sim-top">
      <div><h3><LineChart/>第 {week} — {week+3} 周</h3>{b.benchmark?<ReviewLink/>:b.projects.length?<TrackButton/>:<small>自主业务 · 含本周</small>}</div>
      {!!selected&&<div className="sim-actions">
        <div className="v-switch">{presetIds.map(key=><button aria-pressed={preset===key} key={key} onClick={()=>save(scenario(g,key),key)}>{presets[key].name}</button>)}</div>
        <button className="v-link" disabled={!Object.keys(plan).length} onClick={()=>save({})}><RotateCcw/>重置</button>
      </div>}
    </div>
    <div className="sim-main">
      <section className="sim-results v-block">
        <div className="sim-metrics">
          <Value caption="四周净额" highlight={tone(trial.net)}>{change(trial.net)} 万</Value>
          <Value caption="比现行" highlight={tone(delta)}>{change(delta)} 万</Value>
          <Value caption="四周营收">{money(trial.receipts)}</Value>
          <Value caption="累计缺货" highlight={trial.short?'v-warn':''}>{trial.short} 批</Value>
          <Value caption="期末库存">{trial.stock} 批</Value>
        </div>
        <LiquidityFloor base={base} trial={trial}/>
        <Trend base={base} trial={trial} cursor={cursor} choose={showPoint} edited={changed}/>
        {selected?<div className="sim-confirm">
          <div><strong>{changed?'调整 '+updates.length+' 款 · 不占事务':'尚未调整'}</strong>
            <small className={trial.blocked?'v-warn':''}>{reason}</small></div>
          <button className="primary" disabled={!changed||!!candidate.reason} onClick={apply}>应用推演方案<Check/></button>
        </div>:<p>产品通过验证并上架后，就能在这里比较不同报价、推广预算和排产策略。</p>}
      </section>
      {selected?<Editor p={selected} plan={plan} net={trial.net} save={save}/>:<section className="v-block sim-start">
        <Chip id={pick} large/>
        <h3>{b.projects.length?'等待产品上架':'先挑一款芯片'}</h3>
        <p>推演会按现有进度计入后续开卖的收入。调整人员后，可以回来看看交货量的变化。</p>
        <div className="v-row"><LinkTo page="projects">自主项目</LinkTo><LinkTo page="teams">部门调度</LinkTo></div>
      </section>}
    </div>
    <small className="sim-method">自研净额含长单、已签拼片和市场反应。维持当前人员和排产，不含原业务、融资和分红。最低余额另计已知现金收支。{when}</small>
    {b.projects.length>0&&<WeeklyPanel trial={trial} cursor={cursor} choose={choose} back={back}/>}
  </div>
}
