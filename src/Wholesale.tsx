import {useMemo,useState} from 'react'
import {ArrowRight,Box,Check,ChevronRight,Clock3,Handshake,MailOpen,PackageCheck,Truck} from 'lucide-react'
import {selling} from './departments.ts'
import {boardQuote} from './board.ts'
import {dispatchNotice,loadsName,offerName,signature,visitFor} from './delivery.ts'
import type {Bid,Visit} from './delivery.ts'
import {compareSchedules,orderPreview} from './orderPreview.ts'
import type {Dispatch} from './orderPreview.ts'
import {customerVoice} from './customers.ts'
import {QuayView} from './QuayView.tsx'
import {change,Chip,LinkTo,money,tone,useFirm,Value} from './firmUI.tsx'
import {termsFor} from './market.ts'
import {catalogue,dealKinds,loadPlans} from './venture.ts'
import type {LoadPlan,Project,Supply} from './venture.ts'
import {useUI} from './ui.tsx'

const title=(s:Supply)=>s.renewal?offerName[s.renewal.plan]:s.kind==='local'?'本地补货':'集团集采'
const choices=(v?:Visit):Bid[]=>[
  ...(v?.plans.map(plan=>({deal:v.deal.kind,renewal:{source:v.deal.signed,plan}}))??[]),
  ...dealKinds.map(deal=>({deal}))
]
function offerTerms(s:Supply){
  switch(s.renewal?.plan){
    case 'repair':return '量小价低，免信任门槛。每周交齐另加 3 点信任，最高 100。'
    case 'steady':return '按签约价锁三周，周均约为常规单的四分之三。'
    case 'rush':return '两周赶工。比同期常规单每批多收 1 万，缺货赔付也更高。'
    default:return s.kind==='local'?'本地小批补货，两周锁价。':'跨城大批集采，三周锁价。'
  }
}
function ClientLetter({p,deal,v}:{p:Project,deal:Supply,v?:Visit}){
  const {week}=useFirm()
  const {layer}=useUI()
  const t=termsFor(p.id,deal)
  const same=v?.deal.kind===deal.kind
  const voice=customerVoice(p.id,deal.kind,p.supply,v)
  return <div className="order-letter">
    <QuayView site={voice.site} paused={layer==='confirm'||layer==='coach'}/>
    <div>
      <small><MailOpen/>{p.supply?'供货中':same?'老客户回访':'采购询价'}　/　{voice.speaker}</small>
      <h3>{t.client}</h3>
      <p>“{voice.text}”</p>
      {same&&<small className={v.fine?'v-warn':'good'}>上单交付 {v.sent}/{v.owed} 批 · {v.fine?'已赔付 '+money(v.fine):'全部按时交付'} · {week===v.expires?'本周回访截止':'回访至第 '+v.expires+' 周'}</small>}
    </div>
  </div>
}
function Schedule({preview,active}:{preview:Dispatch,active:boolean}){
  const {rows,book}=preview
  const t=book.terms,first=rows[0]
  return <div className="order-sheet">
    <div className="order-rail" role="list" aria-label="逐周直供清单">
      {t.loads.map((quota,i)=>{
        const w=book.deal.signed+i
        const past=book.rows.find(r=>r.week===w),row=past??rows.find(r=>r.week===w)
        if(!row)return null
        return <div role="listitem" key={w} className={(past?'sent ':w===first?.week?'next ':'')+(row.fine?'late':'')}>
          <div>{past?<Check/>:<Truck/>}<b>第 {w} 周</b><small>{past?'实交':'预计'}</small></div>
          <strong>{row.direct} / {quota} 批</strong>
          <span className="order-track"><i style={{width:row.direct/quota*100+'%'}}/></span>
          <small>{row.fine?'赔付 '+money(row.fine):'回款 '+money(row.revenue)}</small>
        </div>
      })}
    </div>
    <div className="order-receipt" aria-live="polite">
      <Value caption="预计直供回款">{money(preview.paid)}</Value>
      <Value caption="预计总赔付" highlight={preview.fines?'bad':''}>{money(preview.fines)}</Value>
      {active?<Value caption="已收直供款" highlight="good">{money(book.revenue)}</Value>:
        <Value caption="较不签单净额" highlight={tone(preview.change)}>{change(preview.change)} 万</Value>}
    </div>
    {first&&<details className="order-detail">
      <summary>本周另售 {first.retail} 批{first.spot?' · 现货单 '+first.spot+' 批':''}{first.trial?' · 试单自提 '+first.trial+' 批':''} · 预计余货 {first.stock} 批</summary>
      <div className="order-grid">
        <div><span>预测</span><span>投产</span><span>自提</span><span>零售</span><span>余货</span><span>{active?'经营净额':'净额变化'}</span></div>
        {rows.map(r=><div key={r.week}><span>{r.week} 周</span><span>{r.made}</span><span>{r.trial}</span><span>{r.retail}</span><span>{r.stock}</span>
          <span className={tone(active?r.net:r.delta)}>{change(active?r.net:r.delta)} 万</span>
        </div>)}
      </div>
      <small>自提、直供、现货单与零售分开统计。直供不占零售渠道。{active?'净额为当周自主业务合计。':'净额变化按同一期间签约与不签约的自主业务差额计算，已扣赔付。'}沿用当前排产和团队，不预判后续操作或剧情。</small>
    </details>}
  </div>
}

function Negotiation({p,visit}:{p:Project,visit?:Visit}){
  const {g,week,act,go}=useFirm()
  const [option,set]=useState(0)
  const [loads,choose]=useState<LoadPlan>('even')
  const offers=useMemo(()=>choices(visit),[visit])
  const bid=offers[option]??offers[0]
  const key=bid.renewal?.plan??bid.deal
  const d={kind:'supply',id:p.id,...bid,loads} as const
  const quote=boardQuote(g,d)
  const active=!!p.supply
  const s=p.supply??signature(d,week)
  const estimates=useMemo(()=>p.supply?{current:orderPreview(g,p,p.supply)}:{options:compareSchedules(g,p,bid)},[g,p,bid])
  const snap=estimates.current??estimates.options![loads]
  const {book,threat}=snap
  const t=book.terms
  const risk=threat?'第 '+threat.week+' 周预计缺 '+(threat.quota-threat.direct)+' 批，赔付 '+money(threat.fine)+'。':''
  const summary='第 '+s.signed+' 至 '+t.until+' 周依次交 '+t.loads.join('、')+' 批，每批 '+t.rate+' 万，欠交每批赔 '+t.penalty+' 万。'
  const action=bid.renewal?'签'+title(s):bid.deal==='local'?'签补货单':'签集采单'
  const confirm=()=>act(d,{detail:summary+'预计直供回款 '+money(snap.paid)+'，总赔付 '+money(snap.fines)+'，较不签单净额 '+change(snap.change)+' 万。'+risk+'履约期间不能暂停或结束项目。',confirm:bid.renewal?'确认续约':'确认签单'})
  return <div className="order-desk">
    <div className="order-side">
      <ClientLetter p={p} deal={s} v={visit}/>
      {active?<div className="v-block order-signed">
        <h3><PackageCheck/>{t.until===week?'本周最后一次供货':'第 '+t.until+' 周末到期'}</h3>
        <p>已履约 {book.sent} / {t.total} 批，累计赔付 {money(book.fine)}。{summary}</p>
        <div className="v-row"><LinkTo page="projects" id={p.id}>调整项目</LinkTo><LinkTo page="teams" id={p.id}>增派人手</LinkTo></div>
      </div>:
      <div className="order-bids" role="group" aria-label="选择客户报价">
        {offers.map((offer,i)=>{
          const o=signature(offer,week),t=termsFor(p.id,o)
          return <button key={offer.renewal?.plan??offer.deal} aria-label={title(o)} aria-pressed={key===(offer.renewal?.plan??offer.deal)} onClick={()=>set(i)}>
            {offer.renewal?<MailOpen/>:<Box/>}
            <span><b>{title(o)}</b><small>{t.client}</small></span>
            <span>{t.total} 批 · {t.span} 周<small>{t.rate} 万 / 批</small></span><ChevronRight/>
          </button>
        })}
      </div>}
    </div>
    <section className="v-block order-offer">
      <div className="v-title"><h3>{active?title(s)+' · '+loadsName[s.loads??'even']:'安排交付'}</h3><small>共 {t.total} 批　/　{t.rate} 万 / 批</small></div>
      {!active&&<div className="v-switch order-pace" role="group" aria-label="交付节奏">
        {loadPlans.map(mode=>{
          const opt=estimates.options![mode]
          const delta=change(opt.change)
          const details='较不签单净额 '+delta+' 万，'+(opt.fines?'含赔付 '+money(opt.fines):'预计无赔付')
          return <button key={mode} aria-pressed={mode===loads} onClick={()=>choose(mode)} title={details}
            aria-label={loadsName[mode]} aria-description={details}>
            <b>{loadsName[mode]}</b><small className={tone(opt.change)}>净 {delta} 万{opt.fines>0&&<i/>}</small>
          </button>
        })}
      </div>}
      <p>{offerTerms(s)}{!active&&'每缺 1 批赔 '+t.penalty+' 万。'}
        {estimates.options&&loadPlans.some(k=>estimates.options![k].fines>0)&&<span className="order-risk-key"><i/>含赔付</span>}</p>
      <Schedule preview={snap} active={active}/>
      {risk&&<small className="bad">{risk}先检查制造人手、库存和投产上限。</small>}
      {active?<small>合同结束后，客户会按实际履约情况保留两周续约机会。更换项目、停供或转交业务会影响回访。</small>:
      <>
        <div className="v-row order-sign">
          <button className="primary" disabled={!!quote.reason} onClick={confirm}><Handshake/>{action}</button>
          <small className={quote.reason?'v-warn':''}>{quote.reason||'1 次事务 · 签后锁定'}</small>
          <button className="v-link" onClick={()=>go('projects',p.id)}>调整排产<ArrowRight/></button>
        </div>
      </>}
    </section>
  </div>
}
export function Wholesale(){
  const {b,pick,select,week}=useFirm()
  const ready=b.projects.filter(selling)
  const p=ready.find(p=>p.id===pick)??ready[0]
  if(!p)return <div className="v-block v-empty"><h3>等待首款产品发售</h3><p>第 4 周起，在售产品可以承接客户长单。直供不占用零售渠道，缺货需赔付。</p><LinkTo page="projects">检查研发进展</LinkTo></div>
  const visit=visitFor(b,p,week)
  return <div className="v-column">
    {ready.length>1&&<div className="v-contracts">{ready.map(line=>{
      const v=visitFor(b,line,week)
      return <button key={line.id} aria-pressed={p===line} onClick={()=>select(line.id)}>
        <Chip id={line.id}/><span><strong>{catalogue[line.id].name}</strong>
          <small className={v?'good':''}>{line.supply?'供货中':v?'有回访':'可询价'} · 信任 {line.trust}</small></span>
      </button>
    })}</div>}
    <Negotiation key={[p.id,week,p.supply?.signed,visit?.deal.signed].join('/')} p={p} visit={visit}/>
  </div>
}

export function DispatchLink(){
  const {g,b,f,go,editable,week}=useFirm()
  if(!editable)return null
  const notice=dispatchNotice(g)
  if(!notice)return null
  const risk=f.lines.find(l=>l.deal.fine)
  const v=notice.visits[0],soon=notice.soon[0]
  const id=risk?.record.id??v?.id??soon?.id
  if(!id)return null
  const p=b.projects.find(p=>p.id===id)!
  const t=termsFor(id,p.supply??v.visit.deal)
  const offer=!p.supply
  const status=risk?'直供预计缺 '+(risk.deal.quota-risk.deal.direct)+' 批 · 赔付 '+money(risk.deal.fine):
    offer?(v.visit.fine?'可谈修复单':'常备单与加急单可选')+' · '+(week===v.visit.expires?'本周截止':'第 '+v.visit.expires+' 周截止'):
    '第 '+week+' 周应交 '+t.loads[week-p.supply!.signed]+' 批 · 第 '+t.until+' 周到期'
  return <button className={'order-alert'+(risk?' risky':'')} onClick={()=>go('orders',id)}>
    {risk?<Clock3/>:offer?<MailOpen/>:<Truck/>}<span><strong>{catalogue[id].name} · {t.client}{offer?'来信':''}</strong>
      <small>{status}</small></span><b>{offer?'查看回访':'查看排期'}</b><ChevronRight/>
  </button>
}
