import {GoalReceipt} from './CompanyLetter.tsx'
import {ResponseCard,ExplainClose} from './MarketDecision.tsx'
import {FollowBadge,MailLink} from './FieldBook.tsx'
import {ReviewLink} from './BusinessReview.tsx'
import { LotPrint } from './LotPrint.tsx'
import { dueWeek } from './foundry.ts'
import { selling } from './departments.ts'
import { Results } from './MarketTrend.tsx'
import { stories, markIds } from './highlights.ts'
import { SpotLink, SpotResult } from './SpotDesk.tsx'
import { DispatchLink, Wholesale } from './Wholesale.tsx'
import { useState } from 'react'
import { ArrowRight, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react'
import { shortfall, unreachable } from './outlook.ts'
import { channelsFor, marketReaction, pulse, reactionText, rivalPrice, termsFor } from './market.ts'
import { catalogue, markets, sectors, skus, variants } from './venture.ts'
import type { Close, LineResult, Sector, Sku } from './venture.ts'
import { change, Chip, colors, LinkTo, money, Spark, tone, useFirm, Value } from './firmUI.tsx'

import {DutyAlert,LineExtras} from './CallDesk.tsx'

function IndustryWire({sector,choose}:{sector:Sector,choose:(key:Sector)=>void}){
  const {week,go,editable,b}=useFirm()
  const current=pulse(sector,week),next=pulse(sector,week+1)
  return <div className="v-wire">
    <div className="v-tickers">
      {sectors.map(key=>{
        const today=pulse(key,week),delta=today.index-pulse(key,Math.max(1,week-1)).index
        const curve=Array.from({length:Math.min(week+1,9)},(_,i)=>pulse(key,Math.max(1,week-7)+i).index)
        const Arrow=delta>=0?TrendingUp:TrendingDown
        return <button key={key} aria-pressed={key===sector} onClick={()=>choose(key)}>
          <span><strong>{markets[key].name}</strong><small>{today.title}</small></span>
          <Spark color={colors[key]} values={curve} forecast description={markets[key].name+'含次周预告的行业需求指数'}/>
          <span><strong>{today.index}</strong><small className={tone(delta)}><Arrow/>{change(delta)}</small></span>
        </button>
      })}
    </div>
    <div className="v-survey">
      <span><strong style={{color:colors[sector]}}>{markets[sector].client} · {current.title}</strong>　{current.report}</span>
      <span>下周 {next.title} · 指数 {next.index}</span>
      <div className="v-row">{skus.filter(id=>catalogue[id].sector===sector).map(id=>
        <button key={id} className="v-link" disabled={!editable} onClick={()=>go('projects',id)}>
          {catalogue[id].name}竞品 {rivalPrice({id},week,b)} 万{editable&&<ChevronRight/>}
        </button>)}
      </div>
    </div>
  </div>
}

function breakdown(r:LineResult){
  if(!r.edition)return '还未发售。验证通过后的下一周开始供货。'
  if(!r.cap)return r.stock?'已暂停，库存仍收取仓储费。':'当前没有出货，人员已释放。'
  if(!r.demand)return '没有收到询价，可降低报价。'
  if(r.sold<r.demand){
    const missed=r.demand-r.sold
    if(r.cap===r.sold)return '渠道只接住 '+r.cap+' 批，少卖 '+missed+' 批。增派市场人员或提高单批报价。'
    const outside=unreachable(r)
    return '缺货 '+shortfall(r)+' 批。'+(outside?'另有 '+outside+' 批受渠道限制，补货只能解决前一部分。':'检查投产上限和制造人员，也可临时委托拼片。')
  }
  if(r.stock>r.sold||r.stock>=4){
    return (r.price>r.rival?'比竞品贵 '+(r.price-r.rival)+' 万。':'')+'库存还有 '+r.stock+' 批，下周先减产再看渠道动向。'
  }
  if(r.price>r.rival&&r.sold<catalogue[r.id].volume*.55)return '报价超过竞品，成交量偏低。对比跟价后的预计回款。'
  return r.price<r.rival?'全部询价都已满足，可尝试接近竞品报价。':'供需平稳。留意行业指数，提前确认下周投产上限。'
}
function SalesReceipt({r,previous,at}:{r:LineResult,previous?:LineResult,at:number}){
  const {week,editable}=useFirm()
  if(!r.edition||!r.cap)return null
  const {deal:d,retail,retailCash,needed,spot,spotCash}=channelsFor(r)
  const rows=[
    {name:'零售',qty:retail,cash:retailCash,show:true},
    {name:'长单',qty:d.direct,cash:d.revenue,show:r.supply},
    {name:'自提',qty:d.trial,cash:d.sample?.total??0,show:d.trial},
    {name:'现货',qty:spot,cash:spotCash,show:r.spot}
  ].filter(row=>row.show)
  const signal=marketReaction(r.id,at+1,[{week:at-1,lines:previous?[previous]:[]},{week:at,lines:[r]}])
  const outlook=!needed?'连续记录中断。下次有人询价时重新计算。':
    signal?reactionText(signal):retail===needed?'再满足一周全部零售询价，经销商就会追单。':
    retail*4<needed*3?'再有一周零售满足率低于 75%，经销商会转单。':'零售满足率达到 75%，渠道份额保持。'
  return <section className="channel-receipt" aria-label="回款构成">
    {rows.length>1&&<>
      <div className="payment-bars" aria-hidden="true">
        {rows.map(v=><i key={v.name} data-source={v.name} style={{width:100*v.cash/Math.max(1,r.receipts)+'%'}}/>)}
      </div>
      <ul>{rows.map(v=><li key={v.name}><i data-source={v.name}/>{v.name} {v.qty} 批<b>{money(v.cash)}</b></li>)}</ul>
    </>}
    <div>
      <strong>{needed?'零售 '+retail+' / '+needed+' 批':'无零售询价'}</strong>
      <span className={signal?.flow===-15?'v-warn':signal?.flow===10?'good':''}>
        {signal&&(editable&&at===week?'若按此交付，':'')}{signal&&'第 '+(at+1)+' 周 · '}{outlook}
      </span>
    </div>
  </section>
}
function Shipping({r,previous,at}:{r:LineResult,previous?:LineResult,at:number}){
  const {b,editable,go}=useFirm()
  const spec=catalogue[r.id],old=previous?.receipts
  const active=b.projects.some(p=>p.id===r.id)
  const {deal}=channelsFor(r)
  return <article className="v-shipping">
    <div className="v-title">
      <div className="v-order-name"><Chip id={r.id}/><div><strong>{spec.name} · {spec.type}{r.variant?' · '+variants[r.variant].name:''}</strong>
        <small>售价 {r.price} 万　·　竞品 {r.rival} 万　·　客户信任 {r.trust}</small></div>
      </div>
      <div className="v-amount"><strong>{money(r.receipts)}</strong><small className={tone(r.receipts-(old??r.receipts))}>{old===undefined?'销售回款':'较前周 '+change(r.receipts-old)+' 万'}</small></div>
    </div>
    <div className="v-stats v-mini">
      <Value caption="需求">{r.demand} 批</Value><Value caption="渠道">{r.cap} 批</Value><Value caption="制造">{r.made} 批</Value>
      <Value caption="售出">{r.sold} 批</Value><Value caption="库存">{r.stock} 批</Value><Value caption="直接成本">{money(r.cost)}</Value>
    </div>
    <SalesReceipt r={r} previous={previous} at={at}/>
    <div className="v-title">
      <p>{deal.fine?'优先直供仍缺 '+(deal.quota-deal.direct)+' 批。先增加投产上限和制造人手。':breakdown(r)}</p>
      {editable&&<button className="v-link" onClick={()=>go('projects',r.id)}>{active?'调整项目':'重新立项'}<ArrowRight/></button>}
    </div>
    <FollowBadge id={r.id} at={at}/>
    <SpotResult row={r} at={at}/>
    <LineExtras r={r}/>
    {r.wafer&&<small className={r.wafer.waste?'v-warn':'good'}>晶圆拼片　{r.wafer.fee?'本周代工费 '+money(r.wafer.fee)+'　':''}{r.wafer.received?'签收 '+r.wafer.received+' 批　':''}{r.wafer.waste?'超仓报废 '+r.wafer.waste+' 批':''}</small>}
    {deal.sample&&<small>{deal.sample.client}试单　出厂自提 {deal.trial} 批，回款 {money(deal.sample.total)}，已计入销售。</small>}
    {editable&&active&&!!r.edition&&<div className="v-row"><LinkTo page="outlook" id={r.id}>四周供需推演</LinkTo><LinkTo page="fab" id={r.id}>查看拼片</LinkTo></div>}
    {r.planning&&<small>直接成本已含弹性排产调度费 {money(r.planning)}。</small>}
    {r.reaction&&<small className={r.reaction.flow<0?'v-warn':'good'}>前两周反馈　{reactionText(r.reaction)}</small>}
    {r.supply&&<small className={deal.fine?'bad':'good'}>{termsFor(r.id,r.supply).client} · 已含直供 {deal.direct} / {deal.quota} 批，回款 {deal.revenue} 万，赔付 {deal.fine} 万。</small>}
  </article>
}
function ResultBook({r}:{r:Close}){
  const {b}=useFirm()
  const fab=r.lines.reduce((n,l)=>n+(l.wafer?.fee??0),0)
  const moves=[
    ['销售营收',r.receipts],['生产、调度、仓储、推广、工具与赔付',fab-r.direct],
    ...(fab?[['晶圆拼片代工',-fab]]:[]),
    ['部门薪资与排班',-r.wages],['园区周租',-r.rent],...(r.filing?[['上市披露',-r.filing]]:[]),
    ['经营净额',r.net],['当周一次性投入',-r.investment],['股权融资',r.raised],...(r.dividend?[['对外分红',-r.dividend]]:[]),
    ...(r.week>32?[['原有合同净回款',r.core]]:[]),...(r.interest?[['临时透支费',-r.interest]]:[])
  ] as [string,number][]
  const subtotal=r.net-r.investment+r.raised-r.dividend+r.core-(r.interest??0)
  const balance=b.after&&r.week>32?'本周现金变动':'自主业务现金变动'
  return <dl className="v-book">
    {moves.concat([[balance,subtotal]]).map(([name,x])=>
      <div key={name} className={name==='经营净额'||name===balance?'v-total':''}><dt>{name}</dt><dd className={tone(x)}>{change(x)} 万</dd></div>)}
  </dl>
}
function ProductTrace({items,id}:{items:Close[],id:Sku}){
  const series=items.flatMap(t=>t.lines.filter(r=>r.id===id))
  if(series.length<2)return null
  const spec=catalogue[id]
  return <div className="v-line-history">
    {(['sold','receipts','trust'] as const).map((k,i)=>{
      const label=['成交批次','销售回款','客户信任'][i],values=series.map(row=>row[k])
      return <div key={k}><small>{label}</small>
        <Spark values={values} color={['#b1cbff',colors[spec.sector],'#f7cda7'][i]} description={spec.name+label+'走势，'+values.join('、')}/>
      </div>
    })}
  </div>
}
function WeeklyNotes({r}:{r:Close}){
  const {review,decisions}=r
  const met=review&&review.net>=review.target
  return <>
    {review&&<div className="v-review">
      <strong className={met?'good':'bad'}>第 {review.period} 期股东目标{met?'达成':'未达成'}</strong>
      <span>四周净额 {money(review.net)} / 目标 {money(review.target)}　下期 {money(review.next)}</span>
    </div>}
    {!!decisions?.length&&<details className="v-detail" key={r.week}>
      <summary>本周决策 · {decisions.length} 条</summary>
      {decisions.map((entry,i)=><p key={i}>{entry}</p>)}
    </details>}
  </>
}
export function Orders(){return <Markets direct/>}
export function Markets({direct=false}:{direct?:boolean}){
  const {b,f,editable,week,go,pick,select}=useFirm()
  const [sector,chooseSector]=useState<Sector>(catalogue[pick].sector)
  const [orders,show]=useState(direct)
  const live=orders?b.projects.filter(selling):[]
  const solo=live.length===1?live[0]:undefined
  const rows=editable?[...b.history,f.closing]:b.history
  const [cursor,choose]=useState<number>()
  const visible=rows.find(r=>r.week===cursor)??b.history.at(-1)??rows.at(-1)
  if(!visible)return <p>暂无已结算的经营记录。</p>
  const previous=rows.find(r=>r.week===visible.week-1)
  const now=editable&&visible.week===week
  const achieved=markIds.filter(id=>b.record?.stamps[id]===visible.week)
  const focused=visible.lines.find(r=>r.id===pick)??visible.lines[0]
  const trace=focused&&rows.filter(r=>r.week<=visible.week)
  const focus=(id:Sku)=>{select(id);chooseSector(catalogue[id].sector)}
  return <div className="v-column v-ledger">
    {!orders&&b.after&&<GoalReceipt week={visible.week}/>}
    {!orders&&<IndustryWire sector={sector} choose={chooseSector}/>}
    <div className="v-title">
      {solo?<div className="order-head"><Chip id={solo.id}/><h3>{catalogue[solo.id].name} · 客户长单</h3><small>信任 {solo.trust}</small></div>:
        <h3>{orders?'客户长单':'第 '+visible.week+' 周 · '+(now?'周末预测':'经营实绩')}</h3>}
      {editable&&<div className="v-switch">
        {b.history.length>0&&<button aria-pressed={!orders&&visible===b.history.at(-1)} onClick={()=>{show(false);choose(b.history.at(-1)!.week)}}>上周实绩</button>}
        <button aria-pressed={!orders&&now} onClick={()=>{show(false);choose(week)}}>本周预测</button>
        <button aria-pressed={orders} onClick={()=>show(true)}>客户长单</button>
      </div>}
    </div>
    {!orders&&visible.week>=week-1&&focused&&editable&&<ResponseCard line={focused} week={visible.week}/>}
    {!orders&&<><DutyAlert/><DispatchLink/><SpotLink/></>}
    {orders?<Wholesale/>:<div className="v-split v-sales">
      <div className="v-block">
        <MailLink received={visible.week}/>
        <Results rows={rows} at={visible.week} select={choose}/>
        <ResultBook r={visible}/>
        <ExplainClose r={visible} previous={previous}/>
        <WeeklyNotes r={visible}/>
        {b.benchmark&&visible.week>=b.benchmark.week&&visible.week<b.benchmark.week+4&&<ReviewLink/>}
        {b.lastWafer&&dueWeek(b.lastWafer.order)===visible.week&&<LotPrint receipt={b.lastWafer}/>}
        {achieved.map(id=><button key={id} className="v-link" onClick={()=>go('journal',undefined,id)}>当周短笺 · {stories[id].name}<ArrowRight/></button>)}
      </div>
      <div className="v-block v-fill">
        <div className="v-title"><h3>产品销售</h3>{editable&&<LinkTo page="teams" id={focused?.id}>调整分工</LinkTo>}</div>
        {visible.lines.length>1&&<div className="v-product-filter" role="group" aria-label="按产品查看销售">
          {visible.lines.map(r=>{
            const spec=catalogue[r.id]
            const missing=r.demand-r.sold
            const label=!r.edition?'未发售':!r.cap?'停供':missing?shortfall(r)?'缺货 '+shortfall(r)+' 批':'渠道少 '+missing+' 批':r.stock?'余 '+r.stock+' 批':'已满足'
            return <button key={r.id} aria-pressed={focused===r} onClick={()=>focus(r.id)}>
              <span><i style={{background:colors[spec.sector]}}/>{spec.name}</span>
              <small className={missing?'v-warn':''}>{label}</small>
              <strong>{money(r.receipts)}</strong>
            </button>
          })}
        </div>}
        {focused&&<>
          <Shipping key={focused.id} at={visible.week} r={focused} previous={previous?.lines.find(x=>x.id===focused.id)}/>
          <div className="v-title"><small>扣除直接成本 · 未分摊工资和租金</small><strong className={tone(focused.receipts-focused.cost)}>{change(focused.receipts-focused.cost)} 万</strong></div>
          <ProductTrace id={focused.id} items={trace}/>
        </>}
        {visible.lines.length===0&&<div className="v-empty"><p>这一周没有自主项目在运行。选择行业可查看竞品报价，指数以 100 为常态。</p>
          {editable&&<button className="soft" onClick={()=>go('projects')}>选择自主项目<ArrowRight/></button>}
        </div>}
        {visible.price>0&&<small>收盘价 {visible.price} 元 · 本周分红 {money(visible.dividend)}</small>}
      </div>
    </div>}
    <details className="v-detail"><summary>报价和交付怎样影响之后的市场</summary>
      <p>连续两周低于竞品且有零售成交，下一周同行跟降 1 万。连续两周溢价卖出，足额交货且每周销量达到基础需求的三成，同行上调 1 万。每周重新评估。</p>
      <p>连续两周满足全部零售询价，下一周零售询价增加 10%。连续两周满足率低于 75%，经销商把 15% 的询价转给同行。停供或没有零售询价会打断连续记录。长单、自提与现货单不参与零售满足率计算。</p>
    </details>
    <small>顶部行情以第 {week} 周为准，走势含下一周预告。经营净额只统计自主业务，融资和一次性投入单列。保留最近 12 周实绩。</small>
  </div>
}
