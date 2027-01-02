import {useId,useState} from 'react'
import {ChevronLeft, ChevronRight, Clock3, MoveHorizontal} from 'lucide-react'
import {coast, outfitArt, pad, profiles, signed, staffIds} from './model.ts'
import type {Artwork,Game,Report} from './model.ts'
import {Modal, useArt, useGame} from './ui.tsx'
import {ReportLines} from './Report.tsx'
import {productInfo,weekShipments} from './service.ts'
import {companyResult} from './journey.ts'
import {trackTitle,specialties} from './careers.ts'
import {personal} from './duet.ts'
import {Costume} from './Costume.tsx'
import {supperPage} from './supper.ts'
import {deal} from './relay.ts'

const metrics=[
  {title:'账面资金',unit:'万',value:(r:Report)=>r.after.cash},
  {title:'周净变化',unit:'万',value:(r:Report)=>r.after.cash-r.before.cash},
  {title:'当周交付',unit:'批',value:weekShipments},
  {title:'士气',unit:'',value:(r:Report)=>r.after.morale},
  {title:'口碑',unit:'',value:(r:Report)=>r.after.rep}
]

function caption(g:Game,r:Report):[Artwork,string]{
  const {week:w}=r
  const product=g.products?.find(p=>productInfo[p.line].week===w)
  if(w===g.week&&g.phase==='end'&&g.ending)return [coast(g)?'homeward':'night',companyResult(g).title]
  if(product)return [w===12?'firstlight':'train',product.result]
  if(w===1)return ['office','海边的第一间办公室']
  if(w===13)return ['bridge','绿壳录音机里的火车']
  if(w===23)return ['crossing','一张裹在糖纸里的卡']
  if(g.tapeWeek===w)return ['chip','微澜的第一颗样片']
  const date=g.suppers?.find(e=>e.week===w)
  if(date)return [date.part?'rooftop':'noodles',profiles[date.id].name+' · '+supperPage(date).title]
  const night=g.evenings?.find(e=>e.week===w)
  if(night)return [outfitArt(night.id,night.kind),profiles[night.id].name+' · '+(night.kind==='after'?'下班以后':'港口灯会')]
  if(g.duet?.weeks.includes(w))return [outfitArt(g.duet.id,'together'),personal[g.duet.id].name]
  const staff=staffIds.find(id=>g.company.appointments?.[id]?.week===w)
  if(staff){
    const path=g.company.appointments![staff]!.track
    return [`${staff}-cover`,profiles[staff].name+' · '+(path==='mentor'?trackTitle(path):specialties[staff].name)]
  }
  const relay=g.relays?.find(r=>r.week===w)
  if(relay)return ['relay','夜班联测 · '+deal(g,relay).call.title]
  if(w<=12)return [w<8?'city':'chip','临津港 · 微澜 01']
  if(w<=22)return [w<18?'bridge':'train','栖川桥 · 回响 02']
  return [w<27?'marsh':w===27?'squall':'beacon','折青群岛 · 候鸟 03']
}

export function Chronicle(){
  const g=useGame(),photo=useArt(),rows=g.reports
  const [at,select]=useState(Math.max(rows.length-1,0)),[k,metric]=useState(0)
  const uid=useId()
  const r=rows[at]
  if(!r)return <Modal title="公司历程"><p>第一份周报会在本周末送来。</p></Modal>
  const m=metrics[k],values=rows.map(m.value),first=rows[0],last=rows.at(-1)!
  const hi=Math.max(...values),lo=Math.min(...values)
  const bottom=Math.min(lo,0),top=Math.max(hi,k>2?100:0,bottom+1)
  const x=(i:number)=>rows.length===1?350:22+656*i/(rows.length-1)
  const y=(v:number)=>149-(v-bottom)/(top-bottom)*125
  const line=values.map((v,i)=>x(i)+','+y(v)).join(' ')
  const [pic,headline]=caption(g,r)
  const look=(pic==='noodles'||pic==='rooftop')&&g.suppers?.find(v=>v.week===r.week)
  const label='第 '+pad(r.week)+' 周'
  const sum=values[at]+' '+m.unit
  const marked=(w:number)=>[1,8,12,13,22,23,32].includes(w)
  const delta=r.after.cash-r.before.cash
  return <Modal title="公司历程" wide scene="archive" classes="chronicle" aside={<small>第 {pad(first.week)} 至 {pad(last.week)} 周 · {rows.length} 份周报</small>}>
    <div className="scroll">
      <div className="chronicle-top">
        <section className="chronicle-plot">
          <nav aria-label="经营指标">{metrics.map((a,i)=><button key={a.title} onClick={()=>metric(i)} aria-pressed={i===k}>{a.title}</button>)}</nav>
          <div className="chronicle-heading"><span>{label} · {m.title} <b>{sum}</b></span><small><MoveHorizontal/>拖动或按方向键</small></div>
          <div className="chronicle-chart">
            <svg viewBox="0 0 700 178" preserveAspectRatio="none" role="img" aria-label={m.title+'历程 · 最低 '+lo+'，最高 '+hi}>
              <defs><linearGradient id={uid} x2="0" y2="1"><stop stopColor="#69dfd4" stopOpacity=".36"/><stop offset="1" stopColor="#69dfd4" stopOpacity="0"/></linearGradient></defs>
              {[24,65,107,149].map(h=><path key={h} d={`M8 ${h}H692`} stroke="#afc4eb22"/>)}
              {rows.length>1&&<polygon points={x(0)+',149 '+line+' '+x(rows.length-1)+',149'} fill={'url(#'+uid+')'}/>}
              {bottom<0&&<path d={`M8 ${y(0)}H692`} stroke="#f2ae8f99" strokeDasharray="4 6"/>}
              <polyline points={line} fill="none" stroke="#86e3d3" strokeWidth="2.4" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
              {values.map((v,i)=><g key={i} fill={i===at?'#ffd5ad':marked(rows[i].week)?'#ffbe98':'#89dacd'}>
                {i===at&&<><path d={`M${x(i)} 4V154`} stroke="#f5c499" strokeDasharray="5 4"/><circle cx={x(i)} cy={y(v)} r="13" fillOpacity=".25"/></>}
                <circle cx={x(i)} cy={y(v)} r={i===at?6:marked(rows[i].week)?4:2.7}/>
              </g>)}
            </svg>
            <input type="range" aria-label="选择周报" aria-valuetext={label+' · '+sum} min={0} max={rows.length-1} value={at} step={1} disabled={rows.length===1} onChange={e=>select(e.currentTarget.valueAsNumber)}/>
            <span className="chronicle-ticks">{rows.map((a,i)=>(i===0||i===rows.length-1||i%4===0&&i<rows.length-2)&&<small key={a.week} style={{left:x(i)/7+'%'}}>{pad(a.week)}</small>)}</span>
          </div>
          <div className="chronicle-peaks">
            <button onClick={()=>select(values.indexOf(lo))}>最低 {lo} {m.unit} · 第 {rows[values.indexOf(lo)].week} 周</button>
            <button onClick={()=>select(values.indexOf(hi))}>最高 {hi} {m.unit} · 第 {rows[values.indexOf(hi)].week} 周</button>
          </div>
        </section>
        <aside className="chronicle-frame">
          {look?<Costume id={look.id} part={look.part} decorative/>:<img src={photo(pic)} alt="" key={pic}/>}
          <div><small>{label}</small><h3>{headline}</h3>
            <p>期初 {r.before.cash} 万　→　周末 {r.after.cash} 万</p>
          </div>
        </aside>
      </div>
      <nav className="chronicle-turn" aria-label="经营周报导航">
        <button disabled={!at} aria-label="上一周" onClick={()=>select(at-1)}><ChevronLeft/></button>
        <div className="chronicle-jumps">{rows.map((a,i)=>marked(a.week)&&<button key={a.week} aria-label={'查看第 '+a.week+' 周'} aria-pressed={i===at} onClick={()=>select(i)}>{pad(a.week)}</button>)}</div>
        <button disabled={at===rows.length-1} aria-label="下一周" onClick={()=>select(at+1)}><ChevronRight/></button>
      </nav>
      <section className="chronicle-week">
        <header aria-live="polite"><Clock3/>{label}<span>{r.actions.join('　/　')||'自由安排'}</span><b className={delta<0?'bad':'good'}>{signed(delta)} 万</b></header>
        <ReportLines report={r}/>
      </section>
    </div>
    <p className="chronicle-hint">{k===2?'新单 '+(weekShipments(r)-(r.oldOrdersFilled??0))+' 批，旧单补交 '+(r.oldOrdersFilled??0)+' 批。累计交付 '+values.slice(0,at+1).reduce((s,n)=>s+n,0)+' 批。建站用料不计入交付。':'曲线取自已结算周报。选中任意一周，查看行动、签约和收支明细。'}</p>
  </Modal>
}
