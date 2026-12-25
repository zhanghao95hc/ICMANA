import {useState} from 'react'
import {ArrowRight,Bookmark,BookmarkCheck,ChartColumn,ChevronLeft} from 'lucide-react'
import {aggregate,horizon,operating} from './benchmark.ts'
import type {Reading} from './benchmark.ts'
import {change,LinkTo,money,tone,useFirm,Value} from './firmUI.tsx'
import {Face} from './ui.tsx'
import {catalogue} from './venture.ts'

export function TrackButton(){
  const {b,week,act,go}=useFirm()
  const mark=b.benchmark
  if(!b.projects.length)return null
  return <button className="v-link" onClick={()=>act({kind:'track'},{
    detail:(mark?'会替换第 '+mark.week+' 周开始的那份对照。':'')+'记下第 '+week+' 至 '+(week+horizon-1)+' 周的现行预测。按已生效的委托和项目方案记录，不包含未应用的试算。不占事务。',
    confirm:mark?'替换对照':'开始记录',then:()=>go('review')
  })}><Bookmark/>{mark?'重新记录现行方案':'记录现行方案'}</button>
}

export function ReviewLink(){
  const {b,go}=useFirm()
  const mark=b.benchmark
  if(!mark)return null
  return <button className="v-link" onClick={()=>go('review')}><BookmarkCheck/>四周复盘 {mark.actual.length} / {horizon}<ArrowRight/></button>
}

function Variance({estimate,actual}:{estimate:Reading,actual:Reading}){
  const sales=actual.receipts-estimate.receipts
  const cost=estimate.direct-actual.direct
  const fixed=estimate.fixed-actual.fixed
  const delta=sales+cost+fixed
  const list=[['销售回款',sales],['直接成本',cost],['固定支出',fixed]] as const
  const max=Math.max(...list.map(x=>Math.abs(x[1])),1)
  return <section className="v-block variance">
    <div className="v-title"><h3>净额差异</h3><strong className={tone(delta)}>{change(delta)} 万</strong></div>
    <div className="v-stats">
      <Value caption="记录时预计">{change(operating(estimate))} 万</Value>
      <Value caption="实际经营净额">{change(operating(actual))} 万</Value>
    </div>
    <div className="variance-bars">
      {list.map(([name,value])=><div key={name}>
        <span>{name}</span>
        <div><i style={{left:(50+Math.min(0,value/max)*50)+'%',width:Math.abs(value/max)*50+'%',background:value<0?'var(--bad)':'var(--mint)'}}/></div>
        <strong className={tone(value)}>{change(value)} 万</strong>
      </div>)}
    </div>
    <small>多卖或省下的开支记为正，三项相加就是净额差异。</small>
  </section>
}
function ReviewNotes({estimate,actual}:{estimate:Reading,actual:Reading}){
  const signals=[
    ['销售营收',estimate.receipts,actual.receipts,'万'],
    ['直接成本',estimate.direct,actual.direct,'万'],
    ['其中代工费',estimate.fab,actual.fab,'万'],
    ['其中赔付',estimate.fines,actual.fines,'万'],
    ['固定支出',estimate.fixed,actual.fixed,'万'],
    ['缺货',estimate.short,actual.short,'批'],
    ['渠道未覆盖',estimate.channel,actual.channel,'批'],
    ['超仓报废',estimate.waste,actual.waste,'批'],
    ['期末库存',estimate.stock,actual.stock,'批']
  ] as const
  return <section className="v-block variance-table">
    <div><strong>明细</strong><small>原预测</small><small>实际</small><small>实际增减</small></div>
    {signals.map(([label,a,b,unit])=><div key={label} className={label.startsWith('其中')?'variance-detail':''}>
      <span>{label}</span><span>{a}</span><strong>{b}</strong><span>{change(b-a)} {unit}</span>
    </div>)}
  </section>
}
function Note({estimate,actual}:{estimate:Reading,actual:Reading}){
  const {g}=useFirm()
  const [who,name,message]=actual.fines>estimate.fines?['xu','许曼宁','客户给了交期，也写了赔付。下次我签字以前，先让制造部在纸上圈出能交货的那几周。'] as const:
    actual.waste>estimate.waste?['xia','夏岚','有几批好好的片子，临到签收却挤不进仓库。下回记得把我们自己生产的也算上。'] as const:
    actual.short>estimate.short?['shen','沈知微','有人要，货却没赶上。先看看投产量有没有碰到上限，再决定要不要借一班代工。'] as const:
    actual.channel>estimate.channel?['xu','许曼宁','经销商接不下的那几批，我单独圈了出来。仓库里再堆一层，也替不了跑市场的人。'] as const:
    actual.stock>estimate.stock?['lin','林听雨','打包的纸箱比预计多了一摞。下周先清库存吧，版图等两天也没关系。'] as const:
    operating(actual)>operating(estimate)?['xu','许曼宁','多出来的钱先放账户上。等我们弄明白这几笔回款是怎么来的，再谈下一间办公室。'] as const:
    operating(actual)<operating(estimate)?['shen','沈知微','账先摊开看。价格、产量、人手，一次只改一项，差别会看得清一点。'] as const:
    ['lin','林听雨',g.partner==='lin'?'两张纸的数字对上了。我留着另一张，背面写了我们下次约会的地址。':'两张纸的数字对上了。我把它们订在一起，下回开会少翻一会儿。'] as const
  return <div className="v-dialogue"><Face id={who}/><p>{name}　「{message}」</p></div>
}

export function BusinessReview(){
  const {b,editable,go}=useFirm()
  const [chosen,pick]=useState(-1)
  const mark=b.benchmark
  if(!mark)return null
  const n=mark.actual.length
  const index=chosen<n?chosen:-1
  const expected=index===-1?aggregate(mark.expected.slice(0,n)):mark.expected[index]
  const actual=index===-1?aggregate(mark.actual):mark.actual[index]
  const scope=index===-1?'已结算 '+n+' 周合计':'第 '+(index+mark.week)+' 周'
  return <div className="v-column sim-review">
    <div className="v-title"><button className="v-link" onClick={()=>go(editable?'outlook':'sales')}><ChevronLeft/>{editable?'返回推演':'返回市场反馈'}</button>
      <h3>四周复盘 · 第 {mark.week} — {mark.week+3} 周</h3>
      {editable?<TrackButton/>:<small>已签账，当前只读</small>}
    </div>
    <div className="bench-strip">
      <button aria-pressed={index===-1} onClick={()=>pick(-1)}><ChartColumn/><span>累计对照</span><b>{n} / {horizon}</b></button>
      {mark.expected.map((row,i)=>{
        const r=mark.actual[i]
        return <button key={i} aria-pressed={index===i} disabled={!r} onClick={()=>pick(i)}>
          <strong>第 {mark.week+i} 周</strong>
          <small>预计 {change(operating(row))} 万</small>
          {r?<b className={tone(operating(r)-operating(row))}>实际 {change(operating(r))} 万</b>:<small>待结算</small>}
        </button>
      })}
    </div>
    <div className="v-title">
      <strong>{scope}</strong>
      <small>记录时在研或在售 · {mark.products.map(id=>catalogue[id].name).join('、')||'暂无'}　/　原预计四周净额 {money(operating(aggregate(mark.expected)))}</small>
    </div>
    {n>0?<div className="v-split">
      <div className="v-column">
        <Variance estimate={expected} actual={actual}/>
        <Note estimate={expected} actual={actual}/>
      </div>
      <ReviewNotes estimate={expected} actual={actual}/>
    </div>:<div className="v-dialogue"><Face id="lin"/><p>林听雨　「记下来了。这四周你照常经营，每个周末我把实际数字写在旁边。第一栏先空着，等你回来。」</p></div>}
    <div className="v-title">
      <small>范围为全部自主业务。后续改价、扩招、立项或下单均不会改写原预测。对照只保留一份，手动替换前一直有效。</small>
      {editable&&<div className="v-row"><LinkTo page="sales">交易明细</LinkTo><LinkTo page="outlook">试算新方案</LinkTo></div>}
    </div>
  </div>
}
