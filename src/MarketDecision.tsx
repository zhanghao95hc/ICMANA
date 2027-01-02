import {useMemo} from 'react'
import {ArrowRight,ChevronDown,ClipboardCheck,SlidersHorizontal} from 'lucide-react'
import {catalogue,policies} from './venture.ts'
import type {Close,LineResult} from './venture.ts'
import type {Outlook} from './projection.ts'
import {change,money,tone,useFirm} from './firmUI.tsx'
import {useUI} from './ui.tsx'
import {receipt,reconcile} from './marketBook.ts'
import {compareResponse,liquidity} from './marketChoices.ts'

export function ExplainClose({r,previous}:{r:Close,previous?:Close}){
  const {b}=useFirm()
  const saved=b.estimates?.find(row=>row.week===r.week)
  const base=saved??(previous&&receipt(previous))
  if(!base)return null
  const {rows,main,previous:prior,delta}=reconcile(base,r)
  return <details className="net-explanation">
    <summary><ClipboardCheck/><span>自研净额比{saved?'当时推演':'上周'} <b className={tone(delta)}>{change(delta)} 万</b>
      <small>{main?'最大一项 · '+main.label+' '+change(main.amount)+' 万':'各项均相同'}</small></span><ChevronDown/></summary>
    <p>{saved?'留档预估':'上周净额'} {money(prior)} → 本期 {money(r.net)}。正值让净额提高，负值让净额降低。</p>
    {rows.map(x=><div key={x.label}><span>{x.label}</span><b className={tone(x.amount)}>{change(x.amount)} 万</b></div>)}
    <p>先按新价格重算原销量，再看询价与未交数量。长单、试单和现货单单列。未含原业务、融资、一次性投入和分红。</p>
  </details>
}

export function ResponseCard({line,week}:{line:LineResult,week:number}){
  const {g,b,go,stash,pad}=useFirm()
  const {ask}=useUI()
  const pick=useMemo(()=>compareResponse(g,line),[g,line])
  if(!pick)return null
  const {current,currentFloor,problem,base,recipe,alt,floor,detail}=pick
  const project=b.projects.find(p=>p.id===line.id)!
  const label=policies[base.policy??'fixed'].name
  const launch=()=>{
    stash({trial:{[line.id]:recipe},trigger:{title:problem.title,id:line.id,week}})
    go('outlook',line.id)
  }
  const prepare=()=>Object.keys(pad.trial??{}).length?ask({title:'替换推演草稿',body:'当前有尚未应用的草稿。改为只试算'+catalogue[line.id].name+'的调整？实际经营方案保持不变。',ok:'换成这份草稿',run:launch}):launch()
  return <section className="response-card" aria-label="经营调整建议">
    <div><SlidersHorizontal/><strong>{problem.title}</strong><small>{catalogue[line.id].name} · 第 {week} 周</small></div>
    <p>{problem.detail}</p>
    <div className="response-table">
      <div><small>未来四周</small><b>自研净额</b><b>最低余额</b><b>期末库存</b></div>
      {[{data:current,cash:currentFloor},{data:alt,cash:floor}].map(({data,cash},i)=>{
        return <div key={i}><span>{i?'试算':'现行'}</span><b className={tone(data.net)}>{change(data.net)} 万</b><b className={cash.minimum<0?'bad':''}>{money(cash.minimum)}</b><b>{data.stock} 批</b></div>
      })}
    </div>
    <p>目前{label}，上限 {project.pace} 批。仅改本款，比较全公司结果。直供赔付 {current.fines} → {alt.fines} 万。</p>
    <small>{!floor.live&&'首周含已排日程，后续主线只扣固定开支。'}{alt.blocked?'注意透支风险。':alt.net<current.net?'可能牺牲净额，先权衡交货和库存。':'试算不会扣款。'}</small>
    <button onClick={prepare} aria-label={'试算调整'+catalogue[line.id].name}>试算 · {detail}<ArrowRight/></button>
  </section>
}

export function LiquidityFloor({base,trial}:{base:Outlook,trial:Outlook}){
  const {g,pad}=useFirm()
  const actual=useMemo(()=>liquidity(g,base),[g,base])
  const candidate=useMemo(()=>liquidity(g,trial),[g,trial])
  const short=candidate.rows.find(row=>row.week<=32&&row.balance<0)
  const crossing=!candidate.live&&candidate.rows.some(row=>row.week>32)
  return <div className="four-cash">
    {pad.trigger&&<b>{catalogue[pad.trigger.id].name} · 第 {pad.trigger.week} 周{pad.trigger.title}</b>}
    <span>最低周末余额 {money(actual.minimum)} → <b className={candidate.minimum<0?'bad':'good'}>{money(candidate.minimum)}</b>（第 {candidate.at} 周）</span>
    <span>直供赔付 {base.fines} → {trial.fines} 万</span>
    <small>{short&&<strong className="bad">第 {short.week} 周预计资金不足，需补足周转才能继续。 </strong>}{actual.live?'余额含原业务、透支费和分红。':'首周含已排日程，之后主线只扣固定开支。未计流片、委托和剧情。'}{crossing&&'第 33 周起假设能续签维保。'}</small>
  </div>
}
