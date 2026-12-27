import {memo,useMemo,useRef,useState} from 'react'
import {ArrowDown,ArrowRight,Box,Check,ChevronRight,Factory,PhoneCall,Power,SlidersHorizontal,Users,Wrench} from 'lucide-react'
import {useArtClock} from './useArtClock.ts'
import {machineArt} from './workcellArt.ts'
import {W,H} from './pixelRoom.ts'
import {useUI} from './ui.tsx'
import {change,money,tone,useFirm,LinkTo} from './firmUI.tsx'
import {campuses,catalogue,departments,sites} from './venture.ts'
import type {Site,Sku} from './venture.ts'
import {crewRequired,installPrice,linked,maintaining,nativeCell,operations,performance,rigLock,toolKeys,tools,toolSummary,wearLimit} from './workcell.ts'
import type {Operation,Tool} from './workcell.ts'
import {shiftCall} from './switchboard.ts'
import {estimateCell} from './machinePlan.ts'
import {stageOf} from './departments.ts'
import {CallDesk,latestCall} from './CallDesk.tsx'
import {ringOf} from './switchboard.ts'

export const Machine=memo(function Machine({tool,site,live,fast=false,still=false}:{tool:Tool,site:Site,live:boolean,fast?:boolean,still?:boolean}){
  const {library,layer}=useUI()
  const draw=useMemo(()=>machineArt(tool,site,live,fast),[tool,site,live,fast])
  const ref=useArtClock(draw,still||!live||library.settings.reduce||layer==='coach'||layer==='confirm')
  return <canvas ref={ref} width={W} height={H} aria-label={tools[tool].name+'示意图'} role="img"/>
})
export function WorkshopDoor(){
  const {g,b,go,week,f}=useFirm()
  const rig=sites.filter(k=>b.rigs?.[k]),person=shiftCall(g)
  const last=latestCall(b)
  const active=rig.find(site=>f.lines.some(row=>row.record.cell?.site===site))
  const site=active??rig[0]??'bay'
  const tool=b.rigs?.[site]?.tool??'probe'
  const used=f.lines.filter(row=>row.record.cell).length
  const due=rig.filter(k=>maintaining(b.rigs![k]!)).length
  return <div className="cell-doors">
    <button aria-label="封测工坊" onClick={()=>go('cell',b.rigs?.[site]?.sku)}>
      <Machine site={site} tool={tool} live={!!active} still/>
      <span><b>封测工坊</b><small>{rig.length?rig.length+' 台 · 预计开机 '+used+' 台'+(due?' · 保养 '+due+' 台':''):week<3?'第 3 周可购置 · 先看机型':'设备派工 · 比较四周收益'}</small></span>
      <ChevronRight/>
    </button>
    <button className={person?'ringing':''} aria-label="值班来电" onClick={()=>go('phone')}>
      <i><PhoneCall/></i>
      <span><b>值班来电 {person&&<em>{b.onCall?'已回复':'待接听'}</em>}</b>
        <small>{person?catalogue[person.id].name+' · '+person.ring.title:last?'回访 · '+ringOf(last).title:'暂无来电 · 查看值班记录'}</small></span>
      <ChevronRight/>
    </button>
  </div>
}
function Options({site}:{site:Site}){
  const {g,b,act,pick,go,week}=useFirm()
  const controls=useRef<HTMLDivElement>(null)
  const existing=b.rigs?.[site]
  const [tool,choose]=useState<Tool>(existing?.tool??'sort')
  const available=b.projects.filter(p=>!p.shelved&&(!linked(b,p.id)||linked(b,p.id)===site))
  const [sku,set]=useState<Sku|undefined>(existing?existing.sku:available.find(p=>p.id===pick)?.id??available[0]?.id)
  const [mode,run]=useState<Operation>(existing?.mode??'normal')
  const plan=useMemo(()=>estimateCell(g,site,tool,mode,sku),[g,site,tool,mode,sku])
  const {quote,fit,same,diff,hint,path,reason}=plan
  const machine=tools[tool]
  const forecast=fit?'normal':mode
  const effective=forecast==='boost'&&!plan.reason?plan.speed??forecast:forecast
  const power=performance(b,site,tool,effective)
  const staff=machine.staff,crew=b.sites[site].crew[staff]
  const workers=crewRequired(effective)
  const natural=nativeCell(site,tool,b)
  const actual=existing&&!fit
  const project=b.projects.find(p=>p.id===sku)
  const state=path?.[0]
  const work=state?.record
  const ratio=mode==='boost'&&plan.speed==='normal'&&actual?'磨损接近上限，本周改为常规':''
  const locked=reason||(!fit?rigLock(g,quote.next.growth!,site,project):'本周安装，从第 '+(week+1)+' 周开始工作')
  const blocked=!sku?'未派工':!project||project.paused?'项目未运行':crew<workers?'当地需 '+workers+' 名'+departments[staff].name+'员工':''
  const detail=fit?(existing?'旧机折抵 6 万，确认后将换下原设备。':'')+'本周安装，下周投用。'+(blocked?blocked+'。':''):''
  const installed=existing?.born===week
  const status=reason?'暂不可用':fit?'方案预览':installed?'安装中':work?'预计开机':state?.stage??'待机'
  const title=fit?existing?'确认换机':'确认安装':'应用派工'
  function commit(){
    act(plan.action,{detail,confirm:fit?title:undefined,then:()=>run(forecast)})
  }
  return <div className="cell-content">
    <div className="cell-left">
      <div className="cell-models" aria-label="选择机型">{toolKeys.map(k=>
        <button key={k} aria-pressed={k===tool} aria-label={tools[k].name} onClick={()=>choose(k)}>
          <span>{tools[k].name}</span><small>{existing?.tool===k?<><Check/>已安装</>:money(installPrice(b,site,k))}</small>
        </button>)}</div>
      <button className="cell-jump" onClick={()=>{
        controls.current?.focus({preventScroll:true})
        controls.current?.scrollIntoView({block:'start'})
      }}><ArrowDown/>查看派工和费用{diff&&<span className={tone(diff.value)}>四周差额 {change(diff.value)} 万</span>}</button>
      <div className="cell-drawing">
        <Machine tool={tool} site={site} live={fit||!!work} fast={!!work&&work.mode==='boost'}/>
        <div><small>{machine.code}</small><span className={work?'on':''}><Power/>{status}</span></div>
      </div>
      <div className="cell-spec">
        <h4>{machine.name}<small className={natural?'good':''}>{natural?'园区协作 +1':site==='bay'?'当地研发 2 人可协作':'普通配置'}</small></h4>
        <p>{machine.desc}</p>
        <div className="cell-badges">
          <span><Box/>+{power.extra} {machine.unit}{tool==='probe'?' · 省料上限 '+power.saveLimit+' 万':''}</span>
          <span><Power/>开机 {power.energy} 万</span><span><Wrench/>当周磨损 +{power.wear}</span>
        </div>
      </div>
    </div>
    <div className="cell-config" ref={controls} tabIndex={-1}>
      <div className="v-title"><h3>派工与保养</h3><LinkTo page="campus">园区人手</LinkTo></div>
      <div className="cell-crew">
        <Users/><span>当地{departments[staff].name}员工</span>
        <strong className={crew>=workers?'good':'v-warn'}>{crew} 人 · {mode==='care'&&!fit?'本周保养':mode==='sleep'&&!fit?'已待机':'需 '+workers+' 人'}</strong>
      </div>
      <label className="cell-select"><SlidersHorizontal/>设备服务
        <select aria-label="设备服务项目" value={sku??''} onChange={e=>set((e.target.value||undefined) as Sku|undefined)}>
          {!sku&&!available.length&&<option value="">暂时没有可派工的项目</option>}
          {available.map(p=><option key={p.id} value={p.id}>{catalogue[p.id].name}　·　{stageOf(p)}</option>)}
          {(!!sku||!!available.length)&&<option value="">暂不派工</option>}
        </select>
      </label>
      {!fit&&<div className="v-switch cell-modes">{(Object.keys(operations) as Operation[]).map(m=>
        <button key={m} disabled={m==='care'&&!existing?.wear} aria-pressed={m===mode} onClick={()=>run(m)}>{operations[m]}</button>)}</div>}
      <div className="cell-wear"><span>当前磨损</span><div>{Array.from({length:wearLimit},(_,i)=><i key={i} className={i<(existing?.wear??0)?'filled':!fit&&state&&i<state.wear?'due':''}/>)}</div>
        <small>{existing?.wear??0} / {wearLimit}</small></div>
      <p className="cell-note">{locked||ratio||(work?toolSummary(work):blocked||'预计待机。检查项目分工、排产上限和销售需求。')}</p>
      <div className="cell-week">{path?.map(p=><div key={p.week} className={'cell-week-'+p.stage} title={p.record?toolSummary(p.record):p.stage}>
        <small>第 {p.week} 周</small><b>{p.stage}</b>
      </div>)}</div>
      {diff&&<div className="cell-benefit"><div className="v-title"><h4>四周对比</h4><small>{same?'与设备待机相比':'与现有安排相比'}</small></div>
        <div><span>生产 {change(diff.made)} 批</span><span>售出 {change(diff.sold)} 批</span><span>余货 {change(diff.stock)} 批</span></div>
        <div><span>营收 {change(diff.receipts)} 万</span><span>净额 {change(diff.net)} 万</span><span>投资 {fit?quote.cost:0} 万</span></div>
        <div className="cell-total"><span>扣除设备投入</span><strong className={tone(diff.value)}>{change(diff.value)} 万</strong></div>
      </div>}
      {!reason&&<small className="cell-advice">{hint}</small>}
      <div className="cell-actions">
        <button className="soft" onClick={()=>go('projects',sku)}>调整项目</button>
        <button className="primary" disabled={same||!!reason} onClick={commit}>{same?'当前方案':title}{fit&&' · '+money(installPrice(b,site,tool))}{!same&&!reason&&<ArrowRight/>}</button>
      </div>
    </div>
  </div>
}

function Workcell(){
  const {b,pick}=useFirm()
  const [site,at]=useState<Site>(linked(b,pick)??sites.find(s=>b.rigs?.[s])??'bay')
  return <>
    <div className="cell-sites">{sites.map(k=>{
      const rig=b.rigs?.[k]
      return <button key={k} aria-pressed={k===site} aria-label={campuses[k].place} onClick={()=>at(k)}>
        <span>{campuses[k].name}</span>
        <small>{rig?tools[rig.tool].name:'未安装'}{rig?.sku?' · '+catalogue[rig.sku].name:''}</small>
      </button>
    })}</div>
    <Options key={site} site={site}/>
    <details className="cell-info"><summary>查看派工和费用规则</summary>
      <p>一城一机，一款芯片最多占用一台。安装或换机占一次公司事务，换机抵 6 万。只要设备已安装，随时可免费改派。退租后没人值守就会待机，重新进驻可以继续使用。</p>
      <p>设备由现有团队兼管。园区要有对应部门员工，项目也要分到该部门人手。投产后分选机和编带机才工作。栖川分选、折青探针、南屿编带有优势，临津至少两名研发人员可支援各类设备。</p>
      <p>没有实际增产、增加门店销量、节省材料或推进验证时，不收运行费，也不磨损。门店多售可能挤占「只交余货」的现货单，合计销量以四周对比为准。双班要两名当地员工，磨损 5 格会自动降为常规。满 6 格后下周自动保养。主动保养会停一周，之后恢复常规。人工待机不会降低磨损。</p>
      <p>四周预测保留当前人员、派工、报价、已签约定和已选来电，不预支未来事件与宣传变化。经营净额含工资、租金和运行费，不含主线开销、设备投入、分红与透支费。</p>
    </details>
  </>
}
function FloorConsole({phone=false}:{phone?:boolean}){
  const {go,g}=useFirm()
  return <div className="v-column cell-console">
    <div className="v-title">
      <div className="v-switch">
        <button aria-pressed={!phone} onClick={()=>go('cell')}><Factory/>封测工坊</button>
        <button aria-label="值班来电" aria-pressed={phone} onClick={()=>go('phone')}><PhoneCall/>值班来电{shiftCall(g)&&' · 1'}</button>
      </div>
      <LinkTo page="overview">回到总览</LinkTo>
    </div>
    {phone?<CallDesk/>:<Workcell/>}
  </div>
}
export function Equipment(){return <FloorConsole/>}
export function Switchboard(){return <FloorConsole phone/>}
