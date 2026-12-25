import { useState } from 'react'
import { ArrowRight, Handshake } from 'lucide-react'
import { boardQuote, estimatedIndustry } from './board.ts'
import { selling } from './departments.ts'
import { change, Chip, LinkTo, Meter, money, tone, useFirm, Value } from './firmUI.tsx'
import { termsFor } from './market.ts'
import { catalogue, dealKinds } from './venture.ts'
import type { DealKind, Project } from './venture.ts'

function Offer({p,kind}:{p:Project,kind:DealKind}){
  const {g,b,f,week,act,go}=useFirm()
  const d={kind:'supply',id:p.id,deal:kind} as const
  const q=boardQuote(g,d)
  const deal={kind,signed:week}
  const t=termsFor(p.id,deal)
  const draft={...g,growth:{...b,projects:b.projects.map(a=>a===p?{...p,supply:deal}:a)}}
  const sim=estimatedIndustry(draft)
  const projection=sim.lines[b.projects.indexOf(p)]
  const amount=t.quota*t.span*t.rate
  const diff=sim.closing.net-f.closing.net
  const risk=projection.deal.fine
  const warning=risk?'当前产能预计本周赔付 '+money(risk)+'。':''
  return <section className="v-block v-offer-sheet">
    <div className="v-title"><h3>{t.client}</h3><span className="good">{kind==='local'?'本地补货':'集团集采'}</span></div>
    <div className="v-stats">
      <Value caption="每周保底采购">{t.quota} 批</Value>
      <Value caption="锁定单价">{t.rate} 万</Value>
      <Value caption="供货期">{t.span} 周</Value>
      <Value caption="足额回款">{money(amount)}</Value>
    </div>
    <p>从本周起优先交付，每少供 1 批赔 {t.penalty} 万。未交部分当周作废，周末按实际出货结算。</p>
    <div className="v-pitch">
      <div><strong>本周能交 {projection.deal.direct} / {t.quota} 批</strong>
        <p className={risk?'bad':''}>{warning||'履约后预计还可零售 '+(projection.record.sold-projection.deal.direct)+' 批。'}</p></div>
      <Value caption="签单后净额变化" highlight={tone(diff)}>{change(diff)} 万</Value>
    </div>
    <div className="v-row">
      <button className="primary" disabled={!!q.reason} onClick={()=>act(d,{detail:'从本周到第 '+t.until+' 周，每周优先交付 '+t.quota+' 批，每批 '+t.rate+' 万，欠交每批赔付 '+t.penalty+' 万。合同期内不可暂停或结束项目。'+warning,confirm:'确认签单'})}>
        <Handshake/>{kind==='local'?'签补货单':'签集采单'}
      </button>
      <small className={q.reason?'v-warn':''}>{q.reason||'占用 1 次事务'}</small>
    </div>
    <button className="v-link" onClick={()=>go('projects',p.id)}>先调整周投产上限<ArrowRight/></button>
  </section>
}

function Running({p}:{p:Project}){
  const {b,f,week}=useFirm()
  const deal=p.supply!, t=termsFor(p.id,deal), line=f.lines[b.projects.indexOf(p)]
  const weeks=b.history.filter(r=>r.week>=deal.signed).flatMap(r=>r.lines.filter(v=>v.id===p.id&&v.supply?.signed===deal.signed))
  const delivered=weeks.reduce((s,r)=>s+Math.min(t.quota,r.sold),0)
  const total=t.quota*t.span, penalty=(weeks.length*t.quota-delivered)*t.penalty
  return <section className="v-block">
    <div className="v-title"><h3>{t.client} · 供货中</h3><span className="good">{t.until===week?'本周最后一次供货':'至第 '+t.until+' 周'}</span></div>
    <div className="v-stats">
      <Value caption="已履约">{delivered} / {total} 批</Value>
      <Value caption="锁定单价">{t.rate} 万</Value>
      <Value caption="已收货款">{money(delivered*t.rate)}</Value>
      <Value caption="累计赔付">{money(penalty)}</Value>
    </div>
    <Meter value={delivered} max={total} label="长单交付进度"/>
    <p>本周先向客户直送 {line.deal.direct} / {t.quota} 批，剩余现货才进入零售渠道。每批少交赔 {t.penalty} 万，本周预计赔付 {money(line.deal.fine)}。</p>
    <div className="v-row"><LinkTo page="projects" id={p.id}>调整项目</LinkTo><LinkTo page="teams" id={p.id}>增派人手</LinkTo></div>
  </section>
}

export function Wholesale(){
  const {b,pick}=useFirm()
  const ready=b.projects.filter(selling)
  const [selected,select]=useState(pick)
  const p=ready.find(p=>p.id===selected)??ready[0]
  if(!p)return <div className="v-block v-empty"><h3>等待首款产品发售</h3><p>第 4 周起，在售产品可以承接客户长单。直供不占用零售渠道，缺货需赔付。</p><LinkTo page="projects">检查研发进展</LinkTo></div>
  return <div className="v-column">
    <div className="v-contracts">{ready.map(line=><button key={line.id} aria-pressed={p===line} onClick={()=>select(line.id)}>
      <Chip id={line.id}/><span><strong>{catalogue[line.id].name}</strong>
        <small>{line.supply?'供货中':'可询价'} · 信任 {line.trust}</small></span>
    </button>)}</div>
    {p.supply?<Running p={p}/>:<div className="v-split">{dealKinds.map(kind=><Offer key={kind} kind={kind} p={p}/>)}</div>}
    <small>按签约周的行情锁价，直供不占零售渠道。周投产上限保持原值，承接前先确认制造部有足够人手。每款芯片同一时间只能承接一份长单。</small>
  </div>
}
