import { moveAlong } from './MarketTrend.tsx'
import { useState, useRef } from 'react'
import { ChartNoAxesCombined, ChevronDown } from 'lucide-react'
import type { Game } from './model.ts'
import type { Crew, Project } from './venture.ts'
import { preview } from './rules.ts'
import { priceSheet, reactionText } from './market.ts'
import { change, money, tone, Value } from './firmUI.tsx'

type Props={company:Game,project:Project,power:Crew,pick:(price:number)=>void}
function Compare({company,project,power,pick}:Props){
  const staged=company.phase==='plan'?preview(company):company
  const trials=priceSheet(staged,project,power)
  const current=trials.find(t=>t.record.price===project.price)!
  const [profit,showProfit]=useState(false)
  const [hover,show]=useState<number>()
  const previewed=trials.find(t=>t.record.price===hover)??current
  const amount=(t:typeof current)=>profit?t.margin:t.record.receipts
  const max=Math.max(0,...trials.map(amount)),min=Math.min(0,...trials.map(amount)),span=Math.max(1,max-min)
  const base=-min/span*100
  const {record:r,margin,response}=current
  return <div className="v-column">
    <div className="v-title"><strong>单批报价 · 万元</strong>
      <div className="v-switch"><button aria-pressed={!profit} onClick={()=>showProfit(false)}>销售回款</button><button aria-pressed={profit} onClick={()=>showProfit(true)}>扣除直接成本后</button></div>
    </div>
    <div className="v-insight" aria-live="polite">
      <span>单价 {previewed.record.price} 万 · 售出 {previewed.record.sold} 批</span>
      <strong>回款 {money(previewed.record.receipts)}</strong>
      <strong className={tone(previewed.margin)}>扣成本后 {change(previewed.margin)} 万</strong>
    </div>
    <div className="v-quotes" role="group" aria-label="选择试算的报价" onPointerLeave={()=>show(undefined)} onBlur={()=>show(undefined)}>
      {trials.map((trial,i)=>{
        const {record:x,margin}=trial
        const tip='每批 '+x.price+' 万，售出 '+x.sold+' 批，回款 '+x.receipts+' 万，扣除直接成本 '+margin+' 万'
        const sum=amount(trial)
        return <button key={x.price} aria-label={tip} onClick={()=>{show(undefined);pick(x.price)}} tabIndex={r.price===x.price?0:-1}
          onPointerEnter={()=>show(x.price)} onFocus={()=>show(x.price)}
          onKeyDown={e=>moveAlong(e,i,trials.length,n=>{pick(trials[n].record.price);show(undefined)})}
          aria-pressed={r.price===x.price}>
          <b style={{bottom:base+'%'}}/>
          <i style={{height:Math.max(1,100*Math.abs(sum)/span)+'%',bottom:(sum>=0?base:base+sum/span*100)+'%'}} className={margin<0?'loss':''}/>
          <span>{x.price}</span>
        </button>
      })}
    </div>
    <div className="v-stats v-mini">
      <Value caption="试算售价">{money(r.price)}</Value>
      <Value caption="本周回款">{money(r.receipts)}</Value>
      <Value caption="扣直接成本后" highlight={tone(margin)}>{change(margin)} 万</Value>
      <Value caption="周末信任" highlight={tone(r.trust-project.trust)}>{project.trust} → {r.trust}</Value>
    </div>
    <p>按此报价交货，下周{reactionText(response)||'没有连续两周触发的额外行情'}。{project.supply?'签下的直供合同仍按锁定价结算。':''}</p>
    <small>已按当前排班、产量和推广试算。选择柱子或按左右键试价，红柱表示回款低于直接成本。选好后点「应用方案」生效。</small>
  </div>
}
export function PriceLab(props:Props){
  const [open,show]=useState(false)
  const container=useRef<HTMLDivElement>(null)
  return <div className="v-pricelab" ref={container}>
    <button aria-expanded={open} onClick={()=>{
      show(!open)
      if(!open)requestAnimationFrame(()=>container.current?.nextElementSibling?.scrollIntoView({block:'nearest'}))
    }}><ChartNoAxesCombined/>报价试算<ChevronDown/></button>
    {open&&<Compare {...props}/>}
  </div>
}
