import {useLayoutEffect,useRef,useState} from 'react'
import type {KeyboardEvent} from 'react'
import {ChartColumn,ChartLine,ChevronLeft,ChevronRight} from 'lucide-react'
import type {Close} from './venture.ts'
import {change,money,tone,useFirm} from './firmUI.tsx'

function historyLabel(r:Close,projected:boolean){
  return '第 '+r.week+' 周'+(projected?'预测':'实绩')+'，营收 '+r.receipts+' 万，经营净额 '+r.net+' 万'
}

// Keep the selected ledger on screen while inspecting a neighbouring week.
// Home, End and the arrow keys also work with a single historical record.
export function moveAlong(e:KeyboardEvent<HTMLButtonElement>,index:number,total:number,choose:(index:number)=>void){
  const delta=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:e.key==='Home'?-total:e.key==='End'?total:0
  if(!delta)return
  e.preventDefault()
  const pos=Math.max(0,Math.min(total-1,index+delta))
  const buttons=e.currentTarget.parentElement!.querySelectorAll('button')
  buttons[pos]?.focus({preventScroll:true})
  buttons[pos]?.scrollIntoView({block:'nearest',inline:'nearest'})
  choose(pos)
}

export function Results({rows,at,select}:{rows:Close[],at:number,select:(w:number)=>void}){
  const {editable,week}=useFirm()
  const [hover,point]=useState<number>()
  const [curve,draw]=useState(false)
  const index=rows.findIndex(x=>x.week===at)
  const card=rows.find(r=>r.week===hover)??rows[index]
  const preview=card.week!==at
  // The current and preceding weeks have a plan above the ledger. When it
  // appears or disappears, keep the control used to turn the page in place.
  const chart=useRef<HTMLDivElement>(null)
  const anchor=useRef<{node:HTMLElement,top:number}|null>(null)
  const browse=(i:number,fromPlot=false)=>{
    point(undefined)
    if(!rows[i]||i===index)return
    const node=chart.current?.querySelector<HTMLElement>(fromPlot?'.v-plot':'.v-week-browse')
    if(node)anchor.current={node,top:node.getBoundingClientRect().top}
    select(rows[i].week)
  }
  useLayoutEffect(()=>{
    const saved=anchor.current
    anchor.current=null
    const pane=saved?.node.closest('.v-body')
    if(saved&&pane)pane.scrollTop+=saved.node.getBoundingClientRect().top-saved.top
  },[at])
  const live=(r:Close)=>editable&&r.week===week
  const high=Math.max(1,...rows.flatMap(r=>[r.receipts,r.net])),low=Math.min(0,...rows.map(r=>r.net))
  const span=high-low,base=-low/span*100
  const y=(n:number)=>base+n/span*100
  const lines=curve&&rows.length>1
  const last=rows.length-1
  const dense=week>99&&rows.length>8
  return <div className="v-chart" ref={chart} role="group" aria-label="自研业务周记录">
    <div className="v-chart-meta">
      <span>营收</span><span>净额</span>
      <small>选择周次查账</small>
      <div className="v-switch">
        <button aria-pressed={!lines} aria-label="营收柱状图" title="柱状图" onClick={()=>draw(false)}><ChartColumn/></button>
        <button aria-pressed={lines} aria-label="营收折线图" title={last?'折线图':'两周后可查看走势'} disabled={!last} onClick={()=>draw(true)}><ChartLine/></button>
      </div>
    </div>
    <div className="v-week-browse">
      {last>0&&<button aria-label="上一份周账" title="上一份周账" aria-disabled={index===0} onClick={()=>browse(index-1)}><ChevronLeft/></button>}
      <div className="v-insight" aria-live={preview?'off':'polite'} aria-atomic="true">
        <span>{preview&&<em>预览</em>}第 {card.week} 周 · {live(card)?'预测':'实绩'}</span>
        <strong>营收 {money(card.receipts)}</strong><strong className={tone(card.net)}>净额 {change(card.net)} 万</strong>
      </div>
      {last>0&&<button aria-label="下一份周账" title="下一份周账" aria-disabled={index===last} onClick={()=>browse(index+1)}><ChevronRight/></button>}
    </div>
    <div className={'v-plot'+(lines?' lines':'')} onPointerLeave={()=>point(undefined)} onBlur={()=>point(undefined)}>
      <i style={{bottom:base+'%'}}/>
      {lines&&<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {(['receipts','net'] as const).map(k=><g key={k} stroke={k==='net'?'#8ce2ce':'#a8c9ff'}>
          {rows.slice(1).map((r,i)=>{
            const x=(n:number)=>(n+.5)*100/rows.length
            return <line key={r.week} x1={x(i)} x2={x(i+1)} y1={100-y(rows[i][k])} y2={100-y(r[k])}
              vectorEffect="non-scaling-stroke" strokeDasharray={live(r)?'4 4':undefined} strokeWidth="2.2"/>
          })}
        </g>)}
      </svg>}
      {rows.map((r,i)=>{
        const active=card.week===r.week
        const marked=!dense||i===0||i===last-1||i%Math.ceil(rows.length/(week>=1000?3:6))===0
        return <button key={r.week} aria-label={historyLabel(r,live(r))} aria-pressed={at===r.week} tabIndex={at===r.week?0:-1}
          onPointerMove={e=>{
            // Scrolling or resizing beneath a stationary pointer must never
            // replace the week selected by keyboard or touch.
            if(e.pointerType==='mouse'&&(e.movementX||e.movementY))point(r.week)
          }} onFocus={()=>point(undefined)}
          onClick={()=>browse(i,true)} onKeyDown={e=>moveAlong(e,i,rows.length,j=>browse(j,true))}
          className={(live(r)?'v-future ':'')+(active?'reading':'')}>
          <i style={lines?{bottom:y(r.receipts)+'%'}:{bottom:base+'%',height:r.receipts/span*100+'%'}}/>
          <i style={{bottom:(lines||r.net<0?y(r.net):base)+'%',height:lines?undefined:Math.abs(r.net)/span*100+'%',background:r.net<0?'var(--bad)':undefined}}/>
          <span>{live(r)?'预':marked?r.week:''}</span>
        </button>
      })}
    </div>
  </div>
}
