import { useState } from 'react'
import {ArrowUpRight, Check, Cpu, PackageOpen, Radio, Wrench, Truck} from 'lucide-react'
import {campaignWeeks, coast, pad, productName, sequel} from './model.ts'
import {remaining} from './enterprise.ts'
import {allVerdicts} from './sequel.ts'
import {canSupply, changePolicy, lifetimeSales, policies, policyForecast, policyName, productInfo, serviceIncome, serviceTotals} from './service.ts'
import type {Product} from './service.ts'
import {invest, investment} from './serviceOrders.ts'
import type {Investment} from './serviceOrders.ts'
import {goal} from './rules.ts'
import {useArt, useGame, useUI} from './ui.tsx'

function ServiceDesk({p}:{p:Product}){
  const g=useGame(),{ask,play,toast}=useUI()
  const line=productInfo[p.line]
  const q=policyForecast(g,p)
  function action(key:Investment){
    const estimate=investment(g,p,key)
    const change=key==='upgrade'
    const label=change?'改版 · '+line.upgrade:'补产 '+estimate.units+' 批'
    const note=change?line.effect+'。托管与维保费每周另加 1 万。':'只用于这款产品的维保和补交。补产后可选择「续交旧单」。'
    return <button key={key} className="product-order" disabled={!!estimate.reason} onClick={()=>{
      ask({title:line.name+' · '+label,body:'使用 1 次公司事务，支付 '+estimate.cost+' 万'+(estimate.use?'，另用 '+estimate.use+' 批旧样':'')+'。'+note,ok:change?'确认改版':'确认补产',run:()=>{
        const n=invest(g,p.line,key)
        if(n===g)return
        play(n);toast(line.name+' · '+(change?'改版已生效':'备件入库'))
      }})
    }}>
      {change?<Cpu/>:<PackageOpen/>}
      <span><b>{label}</b><small>{change?line.effect:'补充旧货，仅用于维保和补交'}</small></span>
      <strong>{estimate.reason||estimate.cost+' 万'}{!estimate.reason&&<ArrowUpRight/>}</strong>
    </button>
  }
  return <>
    <section className="product-receipt">
      <div><small>第 {line.week} 周回信 · {line.place}</small><h3>{p.result}</h3><p>{allVerdicts[p.result]}</p></div>
      <dl>{([['按期交付',p.shipped+' 批'],['后续补交',p.late+' 批'],['旧货库存',p.stock+' 批'],['待续订单',p.orders+' 批'],['现场维保',p.visits+' 次'],['后续收入',p.earned+' 万']] as const).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
    <div className="product-title"><h3>本周安排</h3><small>{line.name} · 周末实收 {q.cash} 万</small></div>
    <div className="product-policies">{policies.map(k=>{
      const option=policyForecast(g,p,k)
      const locked=k==='supply'&&!option.sold||k==='care'&&!canSupply(p)
      const Icon={license:Radio,supply:Truck,care:Wrench}[k]
      return <button key={k} aria-pressed={p.policy===k} disabled={locked} onClick={()=>play(changePolicy(g,p.line,k))}>
        <span><Icon/>{policyName[k]}{p.policy===k&&<Check/>}</span>
        <b>{locked?'暂不可用':'+'+option.cash+' 万'}</b>
        <small>{k==='care'&&!canSupply(p)?'没有在役机组':option.detail}</small>
      </button>
    })}</div>
    <p className="product-caption">随时换方案，周末自动执行。续交按原合同折价现结，缺货或交清后改为托管。现场维保优先使用旧库存，程屿在职可以节省人力。</p>
    <div className="product-title"><h3>工艺与备件</h3><small>每项 1 次事务 · 余 {remaining(g)} 次</small></div>
    <div className="product-orders">{action('upgrade')}{action('lot')}</div>
  </>
}
export function Products(){
  const g=useGame(),pic=useArt(),{open}=useUI()
  const rows=g.products??[]
  const [at,view]=useState(rows.length-1)
  const p=rows[at]
  const t=serviceTotals(g)
  return <div className="product-desk">
    <div className="product-hero">
      <img alt="" src={pic('exhibit')}/>
      <div><small>弦光微电　/　第 {pad(g.week)} 周</small><h3>在制 · {productName(g)}</h3><p>{goal(g)}</p></div>
      <aside><span>累计交付 <b>{lifetimeSales(g)} 批</b></span><span>维保 <b>{t.visits} 次</b></span><span>本周旧单及服务 <b>+{serviceIncome(g)} 万</b></span><button onClick={()=>open('portfolio')} className="array-link"><Cpu/>自主项目<ArrowUpRight/></button><button onClick={()=>open('showroom')} className="array-link"><PackageOpen/>样片展柜<ArrowUpRight/></button><button onClick={()=>open('repair')} className="array-link"><Cpu/>晶圆修复台<ArrowUpRight/></button></aside>
    </div>
    {p?<><nav className="product-lines" aria-label="选择旧型号">{rows.map((r,i)=><button key={r.line} aria-pressed={i===at} onClick={()=>view(i)}>{productInfo[r.line].name}<small>{r.line==='tide'?'良率':'认证'} {r.rate}%</small></button>)}</nav>
      <ServiceDesk p={p}/></>:<div className="product-notes">
        <h3>交货以后，机器还在运转</h3>
        <p>每次验收会留下客户回信。旧型号的库存和未交订单会留在这里，后续回款归公司所有，补交不会改写验收记录。</p>
        <ul>
          <li><strong>第 12 周 · 微澜</strong>积累的低噪前端经验，可以拿来改进后续的晶圆投产量。</li>
          <li><strong>第 22 周 · 回响</strong>把同步采样技术带到海上，多站联测可提取额外录音。</li>
          <li><strong>第 {campaignWeeks} 周 · 候鸟</strong>回看三代产品的成绩，与团队一起决定公司的去向。</li>
        </ul>
        {(coast(g)||sequel(g))&&<p>这份旧存档没有此前的交付报告，保留从本次签约开始的记录。</p>}
      </div>}
  </div>
}
