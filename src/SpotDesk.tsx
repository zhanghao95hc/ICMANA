import {ArrowRight,Check,ChevronRight,PackageOpen} from 'lucide-react'
import {useMemo} from 'react'
import {spotModes,placementName,spotOpportunity,spotTerms} from './spot.ts'
import type {Placement} from './spot.ts'
import {catalogue} from './venture.ts'
import type {Sku,LineResult} from './venture.ts'
import {channelsFor} from './market.ts'
import {boardQuote,estimatedIndustry} from './board.ts'
import {QuayView} from './QuayView.tsx'
import {change,Chip,LinkTo,money,tone,useFirm} from './firmUI.tsx'
import {useUI} from './ui.tsx'
import type {Game} from './model.ts'

export function SpotLink(){
  const {g,go,editable,f}=useFirm()
  const offer=editable&&spotOpportunity(g)
  if(!offer)return null
  const {buyer,id,p,qty,rate}=offer
  const chosen=p.spot
  const lots=f.lines.find(l=>l.record.id===id)?.record.spot?.qty??0
  return <button className="order-alert spot-alert" aria-label={chosen?'查看现货单':'本周现货询单'} onClick={()=>go('spot',id)}>
    <PackageOpen/><span>
      <strong>{chosen?'已接现货单':'限本周 · 现货询单'}</strong>
      <small>{buyer.name} · {catalogue[id].name}　{chosen?'预计交 '+lots:'最多 '+qty} 批 · 每批 {rate} 万</small>
    </span><b>{chosen?'看交付':'比方案'}</b><ChevronRight/>
  </button>
}
export function SpotResult({row,at}:{row:LineResult,at:number}){
  const {g,week,editable}=useFirm()
  const sale=row.spot
  if(!sale)return null
  const {buyer}=spotTerms(g,row.id,at)!
  const future=editable&&week===at
  return <div className="spot-result">
    <small>{buyer.name} · {placementName[sale.mode]}　{future?'预计':''}交 {sale.qty} 批，已含回款 {money(sale.qty*sale.rate)}</small>
    {!future&&<p>{sale.qty?'“'+buyer.thanks+'”':'自提和优先供应完成后没有可交的余量。本次未收款，不计赔付。'}</p>}
  </div>
}

// Vary only this priority in all three rows, including flexible production,
// storage, staff assignment, wholesale deadlines and same-week wafer arrivals.
function scenario(g:Game,id:Sku,week:number,mode?:Placement){
  const b=g.growth!
  const copy={...g,growth:{...b,projects:b.projects.map(p=>p.id!==id?p:{...p,spot:mode?{week,mode}:undefined})}}
  const f=estimatedIndustry(copy)
  const r=f.lines.find(l=>l.record.id===id)!.record
  const {deal:{trial,direct},spot:qty,retail:sold}=channelsFor(r)
  return {mode,qty,sold,made:r.made,stock:r.stock,trust:r.trust,net:f.closing.net,direct,trial}
}
type Request=NonNullable<ReturnType<typeof spotOpportunity>>
function SupplyCard({offer}:{offer:Request}){
  const {g,week,go,act}=useFirm()
  const {layer}=useUI()
  const {p,id,buyer,rate,qty}=offer
  const {base,moves}=useMemo(()=>{
    const base=scenario(g,id,week)
    const moves=spotModes.map(mode=>{
      const d={kind:'spot',week,id,mode} as const
      const result=scenario(g,id,week,mode)
      const why=p.spot?'':boardQuote(g,d).reason
      return {...result,mode,why,d,delta:result.net-base.net}
    })
    return {base,moves}
  },[g,id,week,p.spot])
  const chosen=p.spot&&moves.find(v=>v.mode===p.spot!.mode)
  const label=catalogue[id].name
  return <div className="v-column">
    <div className="v-title">
      <div className="order-head"><Chip id={id}/><h3>{label} · 现货询单</h3></div>
      <LinkTo page="sales" id={id}>返回市场反馈</LinkTo>
    </div>
    <div className="order-desk spot-desk">
      <section className="order-side">
        <div className="order-letter">
          <QuayView site={buyer.site} paused={layer==='confirm'||layer==='coach'}/>
          <div><small><PackageOpen/>第 {week} 周 · 本周末提货</small>
            <h3>{buyer.name}</h3>
            <p>“{buyer.wish}”</p>
            <b>最多 {qty} 批　·　每批 {money(rate)}　·　按实交计价</b>
          </div>
        </div>
        <div className="spot-policy">
          <p>先留试单自提与长单，再分配现货和零售。少交不罚，未接自动失效。确认要用 1 次事务。</p>
          <LinkTo page="projects" id={id}>调整排产</LinkTo>
        </div>
      </section>
      <div className="v-block spot-terms">
        <div className="v-title"><h3>本周出货对照</h3><small>批次 · 净额变化（万）</small></div>
        <div className="spot-table">
          <div><span>安排</span><span>制造</span><span>现货单</span><span>零售</span><span>库存</span><span>净额</span></div>
          {[base,...moves].map(row=><div key={row.mode??'pass'} className={chosen&&row.mode===chosen.mode?'agreed':''}>
            <span>{row.mode?placementName[row.mode]:'不接单'}</span><span>{row.made}</span><span>{row.qty}</span>
            <span>{row.sold}</span><span>{row.stock}</span><b className={tone(row.net-base.net)}>{row.mode?change(row.net-base.net):'基准'}</b>
          </div>)}
        </div>
        <small>{base.trial||base.direct?'已预留自提 '+base.trial+' 批，长单预计交 '+base.direct+' 批。':''}净额按同一排产设置与不接单比较，已考虑仓储和制造成本。</small>
        {moves.filter(row=>!chosen||chosen.mode===row.mode).map(row=>{
          const diff=row.sold-base.sold
          const summary='预计交 '+row.qty+' 批，现货回款 '+money(row.qty*rate)+'，较不接单净额 '+change(row.delta)+' 万。'
          return <div className="spot-option" key={row.mode}>
            <div><b>{placementName[row.mode]}{chosen&&<><Check/>已确认</>}</b><p>
              {row.mode==='spare'?'零售后有多少交多少，不额外排产。':'先给买家留货，弹性排产会增加目标量。'}
              {diff<0&&<em>预计少零售 {-diff} 批。</em>}
            </p><small>回款 {money(row.qty*rate)} · 客户信任 {p.trust} → {row.trust}</small>
              {row.why&&<small className="v-warn">{row.why}</small>}
            </div>
            {!chosen&&<button aria-label={placementName[row.mode]} disabled={!!row.why} className="soft"
              onClick={()=>act(row.d,{detail:summary+(diff<0?'零售少 '+(-diff)+' 批。':''),confirm:'确认接现货单'})}>
              {placementName[row.mode]}<ArrowRight/>
            </button>}
          </div>
        })}
        {!chosen?<button className="v-link" onClick={()=>go('sales',id)}>先不接，返回市场反馈</button>:
          <p>已排在本周末交货。若调整库存、长单或产量，实交和回款会一起更新。</p>}
      </div>
    </div>
  </div>
}
export function SpotDesk(){
  const {g}=useFirm()
  const offer=spotOpportunity(g)
  return offer?<SupplyCard offer={offer}/>:<div className="v-block"><h3>这周没有可接的询单</h3>
    <p>有了在售产品，沿岸买家才有机会在后续几周联系你。</p><LinkTo page="sales">返回市场反馈</LinkTo></div>
}
