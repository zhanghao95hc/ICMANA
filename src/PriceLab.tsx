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
  const max=Math.max(1,...trials.map(t=>t.record.receipts))
  const {record:r,margin,response}=current
  return <div className="v-column">
    <div className="v-title"><strong>单批报价 · 万元</strong><small>柱高为销售回款，选中后试用报价</small></div>
    <div className="v-quotes" role="group" aria-label="选择试算的报价">
      {trials.map(({record:x,margin})=>{
        const tip='每批 '+x.price+' 万，售出 '+x.sold+' 批，回款 '+x.receipts+' 万，扣除直接成本 '+margin+' 万'
        return <button key={x.price} aria-label={tip} title={tip} onClick={()=>pick(x.price)}
          aria-pressed={r.price===x.price}>
          <i style={{height:Math.max(1,100*x.receipts/max)+'%'}} className={margin<0?'loss':''}/>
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
    <small>已按当前排班、产量和推广试算。红柱表示回款低于直接成本。选好后点「应用方案」生效。</small>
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
