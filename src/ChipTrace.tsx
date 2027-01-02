import {ArrowRight,CircuitBoard,Cpu,RadioTower} from 'lucide-react'
import type {Game,Report} from './model.ts'
import {contracts,has,labStats,signed,statLabel} from './model.ts'
import type {Comparison} from './agenda.ts'
import {mainChange,scheduledLots} from './settlement.ts'
import {designs,fixCount,managed,available,projects} from './arrayLab.ts'
import {levels,reward} from './circuit.ts'
import {estimates,packageUpgrade,preview,tapeQuote} from './rules.ts'
import {remaining} from './enterprise.ts'
import {useGame,useUI} from './ui.tsx'

function LotLine({input,rate,good}:{input:number,rate:number,good:number}){
  const base=Math.floor(input*rate/100)
  return <span className="lot-line">
    <span className="yield-gauge" aria-hidden><i style={{width:good*100/input+'%'}}/></span>
    <span>投入 {input} 组 × {rate}% {good!==base&&<small>· 调整 {signed(good-base)} 批 </small>}</span>
    <ArrowRight/><strong>{good} 批合格</strong>
  </span>
}
export function BatchPreview({trial:c}:{trial:Comparison}){
  const g=useGame()
  const lots=scheduledLots(g,c.plan)
  if(!lots.length)return null
  const switchable=c.plan.some(a=>a.id==='trim')
  return <div className="chip-trace" aria-label="试排产量">
    <b><Cpu/>按投产时的良率</b>
    {lots.map((l,i)=><LotLine key={i} {...l}/>)}
    <p>预计外售 {c.ships} 批，周末留 {c.closing.stock} 批。{c.closing.stock&&!c.closing.orders?'订单已满足，多生产的先入库。':switchable?'交换前后半周，比较合格批次。':'之后修调不会改变这批货。'}</p>
  </div>
}

export function ReportLead({r}:{r:Report}){
  const change=mainChange(r)
  const b=r.budget
  const handoff=r.week===22?'桥检累计交付 '+r.after.shipped+' 批。下周接手海岛监测，先去海图。建站要留 1 次事务、现货和建站费。':
    r.week===12?'首款交付 '+r.after.shipped+' 批。下周接手桥检，先看认证和交付两项目标，旧产品还要安排售后。':''
  if(!change&&!b?.lots?.length&&!handoff)return null
  return <div className="report-lead">
    {change&&<p><strong>较预估 {signed(change.diff)} 万</strong><span>影响最大　{change.label}　<b className={change.amount<0?'bad':'good'}>{signed(change.amount)} 万</b></span></p>}
    {b?.lots?.length?<div className="actual-lots">
      {b.lots.map((l,i)=><LotLine key={i} {...l}/>)}
      <span>含原库存，外售 {b.shipped} 批 · 留库 {r.after.stock} 批{b.lots.some(l=>l.rate!==r.after.yield)&&' · 后续良率变化只影响下一批'}</span>
    </div>:null}
    {handoff&&<p><RadioTower/>{handoff}</p>}
  </div>
}

export function TapeBudget({closing}:{closing:Game}){
  const normal=tapeQuote(closing),best=tapeQuote(closing,true)
  return <div className="tape-estimate">
    <strong>流片准备 · 预计签字前 {closing.cash} 万</strong>
    {[normal,best].map((p,i)=><div key={i}>
      <span>{i?'优化封装':'标准工艺'} · {p.yield}%</span>
      <span>付 {p.cost} 万</span>
      <b className={p.balance<0?'bad':p.afterRun<0?'accent':'good'}>{p.balance<0?'缺 '+-p.balance:'余 '+p.balance} 万</b>
    </div>)}
    <small>优化多付 {packageUpgrade} 万。按现有团队，下次投产另需 {normal.runCost} 万。未计剧情与委托验收。</small>
  </div>
}

export function WorkshopLink({closing}:{closing:Game}){
  const g=useGame()
  const {open}=useUI()
  if(g.phase!=='plan')return null
  const quote=tapeQuote(closing)
  const cashRisk=quote.balance<0&&!g.tapeWeek&&g.week<=10||closing.cash<quote.runCost
  const sample=projects.find(id=>available(g,id*3)&&!managed(g,id))
  const board=levels.findIndex((l,i)=>{
    if(g.week<l.week||has(g,'board'+i))return false
    const effect=reward(i,!!g.tapeWeek)
    return g.tapeWeek?closing.yield<99:!!(!g.tapeWeek&&g.week<=10&&labStats.some((k,j)=>effect[k]&&closing[k]<contracts[g.route].thresholds[j]))
  })
  const show=(to:'bench'|'board'|'repair',title:string,details:string)=>
    <button className="lab-shortcut" onClick={()=>open(to)}><CircuitBoard/><span><b>{title}</b>{details}</span><ArrowRight/></button>
  if(cashRisk&&sample!==undefined&&remaining(g)>0){
    const d=designs[sample]
    return show('repair',d.name+' · 修复进度 '+fixCount(g,sample)+'/3','修好三片再花 1 事务。授权收 '+d.fee+' 万，自研花 '+d.cost+' 万，'+d.effect)
  }
  if(!has(g,'bench')&&(g.tapeWeek?closing.yield:estimates(preview(g)).yield)<99&&!!(g.tapeWeek||g.week<=10)&&g.week>=3)
    return show('bench','前端调试 · 可选','平衡噪声、功耗与带宽。验收有回款，'+(g.tapeWeek?'当前':'首批')+'良率最多提高 3 个百分点。')
  if(board<0)return null
  const e=reward(board,!!g.tapeWeek)
  const items=labStats.filter(k=>e[k]).map(k=>statLabel[k]+' +'+e[k])
  return show('board','接通信号 · '+levels[board].name,(e.yield?'良率最多 +'+e.yield:items.join('、'))+'。不占日程，只结算一次。')
}
