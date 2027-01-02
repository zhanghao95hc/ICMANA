import { useState } from 'react'
import { BellRing, Check, Landmark } from 'lucide-react'
import { adjustment, auditFee, auditWait, backing, benchmarks, capitalStatus, floats, ipoLock, offer, ownership, reviewIn, valuation } from './capital.ts'
import { filingFee } from './departments.ts'
import { boardQuote } from './board.ts'
import type { Decision } from './board.ts'
import { Face } from './ui.tsx'
import { change, DecisionButton, LinkTo, Meter, money, Panorama, Spark, tone, useFirm, Value } from './firmUI.tsx'

function CapitalRound(){
  const {b,g}=useFirm()
  const partner=b.capital.partner
  if(partner)return <div className="v-block">
    <div className="v-title"><h3>股东名册</h3><small>第 {partner.week} 周引资</small></div>
    <div className="v-stats"><Value caption="创始团队">{ownership(b.capital)}%</Value><Value caption="早期投资方">{partner.share}%</Value><Value caption="融资到账">{money(b.capital.raised)}</Value></div>
    <div className="v-dialogue"><Face id="xu"/><p>许曼宁　「第一笔钱到账那天，我先把工资表打了出来。要是敲钟，我想把那张纸再带上。」</p></div>
    <LinkTo page="sales">查看营收与投入</LinkTo>
  </div>
  return <section className="v-block">
    <div className="v-title"><h3>引入投资人</h3><small>两份报价，最多选择一份</small></div>
    <p>引资使用 1 次事务，款项当即到账。保留全部股份也可以独立经营，满足条件后仍能申请上市。</p>
    {backing.map(item=>{
      const d:Decision={kind:'invest',share:item.share}
      const q=boardQuote(g,d)
      return <div key={item.share} className="v-offer">
        <div><strong>{item.name}　<span className="good">+{money(item.cash)}</span></strong>
          <small>出让 {item.share}% · 创始团队保留 {100-item.share}%</small>
          <p>{item.description}</p>
        </div>
        <DecisionButton d={d} kind="soft" options={{detail:'创始团队持股降至 '+(100-item.share)+'%，本轮另一份报价同时失效。',confirm:'接受投资'}}>接受{item.name}</DecisionButton>
        {q.reason&&<small className="v-warn">{q.reason}</small>}
      </div>
    })}
  </section>
}
function Conditions(){
  const {g,b}=useFirm()
  const items=benchmarks(g),audit=!!b.capital.audit
  const q=boardQuote(g,{kind:'audit'})
  const wait=auditWait(g)
  return <section className="v-block">
    <div className="v-title"><h3>IPO · {audit?'审计进度':'上市条件'}</h3>
      <small>{audit?'第 '+b.capital.audit+' 周申报':items.filter(a=>a.value>=a.goal).length+' / '+items.length+' 已满足'}</small>
    </div>
    <div className="v-targets">
      {items.map(t=><div key={t.name}>
        <span>{t.name}</span><Meter label={t.name} value={t.value} max={t.goal}/>
        <span className={t.value>=t.goal?'good':''}>{t.value} / {t.goal} {t.unit}{t.value>=t.goal?<Check/>:null}</span>
      </div>)}
    </div>
    {audit?<><span className={wait?'v-warn':'good'}>{ipoLock(g)||'通过审计，可以挂牌发行。'}</span>
      <DecisionButton kind="soft" d={{kind:'withdraw'}} options={{detail:'审计费不退回。再次申报需要重新支付并等待两周。',confirm:'确认撤回'}}>撤回申请</DecisionButton>
    </>:<>
      <p>审计需等两次周结算。挂牌时会重新检查上面的条件，可以推迟发行。</p>
      <div className="v-row"><DecisionButton d={{kind:'audit'}} options={{detail:'两周后可选择发行比例，撤回申请不退审计费。',confirm:'提交申请'}}><Landmark/>启动审计 · {money(auditFee)}</DecisionButton>
        <small className="v-warn">{q.reason}</small></div>
    </>}
  </section>
}
function Roadshow(){
  const {g,b}=useFirm()
  const [size,set]=useState<number>(18)
  const terms=offer(b,size),d:Decision={kind:'ipo',share:size}
  const q=boardQuote(g,d)
  return <div className="v-block">
    <div className="v-title"><h3>路演与定价</h3><small>随近四周实绩更新</small></div>
    <p>选择发行后由公众持有的股份比例。发行越多，当期可用资金越多，原股东的比例也会相应减少。</p>
    <div className="v-floats">{floats.map(p=>{
      const item=offer(b,p)
      return <button key={p} aria-pressed={size===p} onClick={()=>set(p)}><strong>发行 {p}%</strong><small>+{money(item.cash)}</small></button>
    })}</div>
    <div className="v-stats">
      <Value caption="发行价">{terms.issue} 元</Value><Value caption="创始团队持股">{terms.own}%</Value><Value caption="首期目标">{terms.target} 万</Value>
    </div>
    <p>挂牌起每周披露费 {filingFee} 万，每四周核对自主业务经营净额。分红可增强信心，也会减少可再投资资金。</p>
    <div className="v-row"><DecisionButton d={d} options={{detail:'发行价 '+terms.issue+' 元。创始团队持股降至 '+terms.own+'%，每周承担 '+filingFee+' 万披露费用。',confirm:'敲钟上市'}}><BellRing/>挂牌发行</DecisionButton>
      <small className="v-warn">{q.reason}</small></div>
  </div>
}
function PublicCompany(){
  const {b,f,act,week}=useFirm()
  const l=b.capital.listing!
  const incoming=f.investor!, remaining=reviewIn(week,l)
  const recent=b.history.filter(r=>r.week>=l.week)
  const last=recent.at(-1)
  const net=incoming.net-f.closing.net
  const quotes=recent.map(r=>r.price)
  const fresh=l.week===week
  const previous=recent.at(-2)?.price??l.issue
  const difference=l.quote-previous
  const early=Math.round((100-l.float-ownership(b.capital))*100)/100
  return <div className="v-split">
    <section className="v-block">
      <div className="v-title"><h3>{fresh?'敲钟的早晨':'弦光微电 · 股价'}</h3><small>发行价 {l.issue} 元</small></div>
      {fresh?<div className="v-dialogue"><Face id="xu"/><p>许曼宁　「再等一下，视频还没接通。临津那边把手机架在咖啡罐上了。好，能看见了。我们一起数，三、二……」</p></div>:
        <div className="v-signal">
          <Value caption={'第 '+last?.week+' 周'} highlight={tone(difference)}>{l.quote} 元</Value>
          <Spark description="上市后股价走势" values={quotes} color="#ffca9d"/>
          <Value caption="本周预测">{incoming.next.quote} 元</Value>
        </div>}
      <div className="v-stats">
        <Value caption="创始团队">{ownership(b.capital)}%</Value><Value caption="早期投资方">{early}%</Value>
        <Value caption="公众股东">{l.float}%</Value>
      </div>
      <div className="v-title"><strong>分红比例</strong><div className="v-switch">
        {([0,15,30] as const).map(rate=><button key={rate} aria-pressed={l.payout===rate} onClick={()=>l.payout!==rate&&act({kind:'payout',rate})}>{rate?rate+'%':'全额留存'}</button>)}
      </div></div>
      <p>按自主业务的正净额分红。累计已分 {money(l.dividends)}，预计本周分 {money(f.closing.dividend)}。分红能提振信心，也会减少现金。</p>
    </section>
    <section className="v-block">
      <div className="v-title"><h3>第 {l.reviews+1} 期股东目标</h3><small>含本周还剩 {remaining} 周</small></div>
      <div className="v-stats"><Value caption="已实现净额">{money(net)}</Value><Value caption="四周目标">{money(l.target)}</Value><Value caption="含本周预测" highlight={tone(incoming.net)}>{money(incoming.net)}</Value></div>
      <Meter label="股东目标" max={l.target} value={net}/>
      <div className="v-title"><small>投资人信心　{l.mood} → {incoming.next.mood}</small><small>已达成 {l.wins} / {l.reviews} 期</small></div>
      <p>{incoming.review?'本周结算时预计'+(incoming.met?'达成':'未达成')+'目标，下期目标为 '+money(incoming.next.target)+'。':
        '本周预计贡献 '+change(f.closing.net)+' 万，'+(incoming.met?'照此可提前达标。':'之后还需 '+money(l.target-incoming.net)+'。')}每周披露费 {filingFee} 万已计入。</p>
      <p>连续盈利和按期兑现目标会提升信心。模拟股价还随近四周的销售和净额变化。</p>
      <LinkTo page="sales">复盘产品表现</LinkTo>
    </section>
  </div>
}
function Equity(){
  const {b,week,g,act}=useFirm(),l=b.capital.listing!
  return <section className="v-block">
    <div className="v-title"><h3>股本调整</h3><small>创始团队累计分红 {money(l.founderPaid??0)}　·　回购支出 {money(l.buybacks??0)}</small></div>
    <div className="v-split">
      {(['issue','buyback'] as const).map(kind=>{
        const q=adjustment(b,week,kind)
        const issue=kind==='issue'
        const title=issue?'增发':'回购'
        const lock=boardQuote(g,{kind}).reason
        const detail='公众持股调整为 '+q.share+'%，创始团队持股 '+q.own+'%，投资人信心变为 '+q.mood+'。四周后可以再次调整。'
        return <div className="v-offer" key={kind}>
          <div><strong>{title} · {issue?'+':'−'}{money(q.cash)}</strong>
            <small>{issue?'公众持股增加 4 个百分点，信心 −10':'公众持股减少 4 个百分点，信心 +6'}</small>
            <p>{lock||'调整后创始团队持股 '+q.own+'%'}</p></div>
          <button className="soft" disabled={!!lock} onClick={()=>act({kind},{detail,confirm:'确认'+title})}>{title}股份</button>
        </div>
      })}
    </div>
    <small>按最近收盘价折算，增发按九折结算，回购溢价一成。公众持股范围 6% 至 40%，每次调整占 1 次事务。</small>
  </section>
}
function FundingOptions(){
  const {b,g}=useFirm()
  const {partner,audit}=b.capital
  const cost=audit?0:auditFee
  const stay=audit?'暂缓挂牌':partner?'维持现有持股':'保持独立'
  const rows=[
    {title:stay,cash:0,own:ownership(b.capital),note:audit?'审计费已付，可继续等待':'保留现有股权，无披露费'},
    ...(!partner&&!audit?backing.map(item=>({title:item.name,cash:item.cash,own:100-item.share,note:'立即到账，消耗 1 次事务'})):[]),
    ...floats.map(share=>{
      const terms=offer(b,share)
      return {title:'发行 '+share+'%',cash:terms.cash-cost,own:terms.own,note:'披露费每周 '+filingFee+' 万，首期目标 '+terms.target+' 万'}
    })
  ]
  return <details className="fund-compare">
    <summary>对照筹资方案 <small>现金变化 · 创始团队持股 · 股东责任</small></summary>
    <div role="table" aria-label="筹资方案试算">
      <div role="row">{['方案','现金变化','持股','后续责任'].map(name=><b role="columnheader" key={name}>{name}</b>)}</div>
      {rows.map(r=><div role="row" key={r.title}>
        <strong role="cell">{r.title}</strong><span role="cell">{change(r.cash)} 万</span><span role="cell">{r.own}%</span><span role="cell">{r.note}</span>
      </div>)}
    </div>
    <p>按今天的估值试算，{audit?'已付审计费不再扣除':'发行净到账已扣除 '+auditFee+' 万审计费，需先审计两周'}。上市后每四周核对自研净额，融资款不算营收。{ipoLock(g,b)?'当前还不能挂牌，'+ipoLock(g,b)+'。':!audit?'已满足申请条件。':''}</p>
  </details>
}
export function Investors(){
  const {b}=useFirm(), listing=b.capital.listing
  return <div className="v-column">
    <Panorama art="bell" variant="v-bell">
      <div className="v-scene-label">弦光微电　 /　{capitalStatus(b)}</div>
      <h3>{listing?'第 '+listing.week+' 周 · 挂牌上市':b.capital.audit?'走进路演厅':'决定公司的下一步'}</h3>
      <div className="v-stats">
        <Value caption={listing?'当前股价':'模拟估值'}>{listing?listing.quote+' 元':money(valuation(b))}</Value>
        <Value caption="累计融资">{money(b.capital.raised)}</Value>
        <Value caption="创始团队持股">{ownership(b.capital)}%</Value>
      </div>
    </Panorama>
    {!listing&&<FundingOptions/>}
    {listing?<><PublicCompany/><Equity/></>:<div className="v-split">{b.capital.audit?<Roadshow/>:<CapitalRound/>}<Conditions/></div>}
    <div className="v-title"><small>上市是可选的长期目标。股权与行情为游戏内的模拟规则，营业收入只计算产品回款。</small>
      <LinkTo page="overview">回总览</LinkTo></div>
  </div>
}
