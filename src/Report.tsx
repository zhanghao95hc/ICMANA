import {RelayReceipt} from './RelayDesk.tsx'
import {ClosetLink} from './ClosetLink.tsx'
import {ReportLead} from './ChipTrace.tsx'
import {NightNotice} from './NightView.tsx'
import { QuayView } from './QuayView.tsx'
import type {Wharf} from './coastalArt.ts'
import {customerVoice} from './customers.ts'
import {noteFor,pageAt} from './daybook.ts'
import {committed,termsFor} from './market.ts'
import {spotTerms} from './spot.ts'
import {shipmentBook} from './delivery.ts'
import type {Close} from './venture.ts'
import { ReportNote } from './Daybook.tsx'
import { SummaryCoach } from './Coach.tsx'
import { TrialReceipt } from './TrialDesk.tsx'
import { compareCash } from './settlement.ts'
import {
  ArrowRight, ChartNoAxesCombined, CheckCheck, ChevronRight, Coins, Cpu, Flag, HandCoins, HeartPulse,
  Layers3, Mail, Menu, PackageCheck, RotateCcw, ScanLine, ShoppingBag, Sparkles, Users
} from 'lucide-react'
import { clientReply, jobs } from './commissions.ts'
import { goal, payroll } from './rules.ts'
import { nextWeek, over } from './engine.ts'
import { certGoal, employed } from './enterprise.ts'
import { companySize } from './departments.ts'
import { catalogue, operated } from './venture.ts'
import { allClips, objective } from './coast.ts'
import { coast, pad, productName, sequel, signed, statLabel, statUnit } from './model.ts'
import type { Game, Report, Stat } from './model.ts'
import { Backdrop, IconButton, useArt, useGame, useUI } from './ui.tsx'

// Preserve the archived text and order. Only amounts with an explicit sign
// are tinted; a positive shipment or order count isn't necessarily revenue.
function moneyLine(detail:string){
  return detail.split(/([+−-]\d+(?:\.\d+)? *(?:万|批|人|%|元)?)/).map((t,i)=>
    i%2?<em key={i} className={t.startsWith('+')?'good':'bad'}>{t}</em>:t)
}

const metricIcons={cash:Coins,morale:HeartPulse,rep:Sparkles,design:Cpu,layout:Layers3,verify:ScanLine,yield:CheckCheck,shipped:PackageCheck,orders:ShoppingBag,stock:PackageCheck}

function Changes({report:r,manufacturing}:{report:Report,manufacturing:boolean}){
  const stages:Stat[]=manufacturing?['yield','shipped','orders']:['design','layout','verify']
  const items:Stat[]=['cash','morale','rep',...stages]
  return <div className="report-metrics">
    {items.map(k=>{
      const Icon=metricIcons[k],was=r.before[k],now=r.after[k],difference=now-was
      const change=difference?signed(difference):'持平'
      return <div key={k}>
        <small><Icon/>{statLabel[k]}<span className={difference>0?'good':difference<0?'bad':'muted'}>{change}</span></small>
        <div><i>{was}</i><ArrowRight/><b>{now}<sub>{statUnit[k]}</sub></b></div>
      </div>
    })}
  </div>
}

function CashTrail({rows}:{rows:Report[]}){
  const {open}=useUI()
  const history=rows.slice(-8)
  const from=history[0]
  const cash=[from.before.cash,...history.map(r=>r.after.cash)]
  const floor=Math.min(...cash),spread=Math.max(...cash)-floor
  const points=cash.map((v,i)=>[4+142*i/history.length,spread?36-(v-floor)/spread*31:21])
  const last=points.at(-1)!
  const line=points.map(p=>p.join(',')).join(' ')
  const title=history.length>1?'近 '+history.length+' 周资金':'本周资金'
  return <button className="cash-trail" aria-label="公司历程" title={title+'（万） '+cash.join(' → ')} onClick={()=>open('chronicle')}>
    <svg viewBox="0 0 150 42" aria-hidden="true">
      <path d="M3 7H148M3 21H148M3 35H148" stroke="currentColor" strokeOpacity=".18" strokeDasharray="2 3"/>
      <polygon points={'4,40 '+line+' 146,40'} fill="currentColor" opacity=".1"/>
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
      {points.map(([x,y],i)=><circle key={i} fill="currentColor" cx={x} cy={y} r="2.4"/>)}
      <circle cx={last[0]} cy={last[1]} fill="#ffe2bd" r="3.8"/>
    </svg>
    <span><small>{title}</small>公司历程<ChevronRight/></span>
  </button>
}

export function ReportLines({report:r}:{report:Report}){
  const g=useGame()
  const job=g.agreements?.find(a=>a.result&&jobs[a.period].end===r.week)
  const item=job&&jobs[job.period].choices[job.choice]
  return <>
  <Receipt report={r} key={r.week}/>
  <TrialReceipt week={r.week}/>
  <RelayReceipt week={r.week}/>
  {job&&item&&<aside className={'customer-note '+job.result}>
    <header><Mail/><b>{item.client}来信</b><span>{job.result==='paid'?'验收通过 · +'+item.pay+' 万':'逾期 · 未回款'}</span></header>
    <p>{clientReply(job)}</p>
  </aside>}
  <ReportNote week={r.week}/>
  <ol className="report-lines">{r.entries.filter(s=>!s.startsWith('工位之间 · ')&&!s.startsWith('夜班联测 · ')).map((t,i)=>{
    const [a,...details]=t.split('　')
    const b=details.join('　')
    return <li key={i}><span>{a}</span>{b&&<small>{moneyLine(b)}</small>}</li>
  })}</ol></>
}
function Receipt({report:r}:{report:Report}){
  const audit=compareCash(r)
  const b=r.budget
  if(!audit||!b)return null
  const rows=[
    {label:'周初至推进前的收支',amount:audit.prepared},
    {label:'日程预计净额',amount:b.scheduled},
    {label:'自动结算预计净额',amount:audit.operating}
  ]
  const value=(n:number)=><b className={n<0?'bad':n>0?'good':''}>{signed(n)} 万</b>
  return <details className="cash-receipt">
    <summary>
      <span><Coins/>预计 {b.balance} 万<ArrowRight/>实结 {r.after.cash} 万</span>
      <span>{audit.diff?value(audit.diff):<b className="good">与预计一致</b>}
        <span>核账</span><ChevronRight/></span>
    </summary>
    <div className="receipt-body">
      <section>
        <div><strong>周初余额</strong><b>{r.before.cash} 万</b></div>
        {rows.map(l=><div key={l.label}><span>{l.label}</span>{value(l.amount)}</div>)}
        <div><strong>推进时预计</strong><b>{b.balance} 万</b></div>
      </section>
      <section>
        <div><strong>推进后的变化</strong>{value(audit.diff)}</div>
        {audit.changes.length?audit.changes.map((l,i)=><div key={i}><span>{l.label}</span>{value(l.amount)}</div>):<p>本周没有额外收支。</p>}
        <div><strong>周末实结</strong><b>{r.after.cash} 万</b></div>
      </section>
    </div>
  </details>
}
function waterfront(g:Game,closing?:Close):Wharf|undefined{
  if(over(g)||g.week===12||g.week===22||g.week===g.tapeWeek)return
  const spot=closing?.lines.find(l=>l.spot?.qty)
  if(spot)return spotTerms(g,spot.id,g.week)?.buyer.site
  const supply=closing?.lines.find(l=>l.supply)
  if(supply)return customerVoice(supply.id,supply.supply!.kind).site
  const p=pageAt(g)
  if(p&&noteFor(p).view)return noteFor(p).view
  if(coast(g))return [27,28].includes(g.week)?undefined:'islets'
  if(sequel(g))return g.week%3===1?'evening':'crossing'
  return g.tapeWeek?'works':g.week%3===2?'rooftop':g.week%3===0?'evening':'harbour'
}

// The income bridge uses only the posted row, even after a change of plan.
// Shipment, pickup and wholesale amounts are components of that same revenue.
function BusinessResult({closing:r}:{closing:Close}){
  const {open}=useUI(),g=useGame()
  const fixed=r.wages+r.rent+r.filing
  const split=[r.direct,fixed,Math.max(0,r.net)]
  const scale=Math.max(1,r.receipts,r.direct+fixed)
  const miss=r.lines.find(l=>l.supply&&committed(l).fine)
  const last=r.lines.find(l=>l.supply&&termsFor(l.id,l.supply).until===r.week)
  const spot=r.lines.find(l=>l.spot)
  const news=()=>{
    if(last&&g.growth&&(!over(g)||g.week===32&&g.cash>=0)){
      const book=shipmentBook(g.growth,last.id,last.supply!)
      if(book.complete)return book.terms.client+' · 已交 '+book.sent+'/'+book.owed+' 批，'+
        (book.fine?'可谈修复单':'可谈常备或加急单')+'，第 '+(r.week+2)+' 周截止。'
    }
    if(miss){
      const d=committed(miss)
      return catalogue[miss.id].name+'长单缺 '+(d.quota-d.direct)+' 批，赔付 '+d.fine+' 万已计入直接成本。'
    }
    if(spot){
      const s=spot.spot!,who=spotTerms(g,spot.id,r.week)!.buyer.name
      return who+(s.qty?'收了 '+s.qty+' 批，到市场反馈读回信。':'本次无货可提，不收赔付。')
    }
    return ''
  }
  const hint=news()
  return <button className="firm-recap report-firm" onClick={()=>open('markets')}>
    <span className="bridge-totals">
      <span><ChartNoAxesCombined/>自主业务</span>
      <span>营收 <b>{r.receipts} 万</b></span>
      <span>直接成本 <b>{r.direct} 万</b></span>
      <span>工资与固定费用 <b>{fixed} 万</b></span>
      <span>净额 <strong className={r.net<0?'bad':'good'}>{signed(r.net)} 万</strong></span>
    </span>
    <i className="bridge-strip" aria-hidden="true">{split.map((v,i)=><i key={i} style={{width:100*v/scale+'%'}}/>)}</i>
    {hint&&<small>{hint}</small>}
    <span className="bridge-link">市场反馈<ChevronRight/></span>
  </button>
}


export function WeekReport(){
  const g=useGame(),image=useArt()
  const {play,open,rewind,layer,trial}=useUI()
  const completedTrial=trial&&g.week===12&&!over(g)
  const r=g.reports.at(-1)!
  const closing=g.growth&&operated(g)
  const scene=waterfront(g,closing)
  const art=g.week===12?'firstlight':g.week===22?'crossing':coast(g)?g.week===27||g.week===28?'squall':g.week>=31?'homeward':'beacon':g.tapeWeek===g.week?'chip':g.relays?.some(x=>x.week===g.week)?'firstboat':sequel(g)?'qichuan':'night'
  return <section className="screen report">
    <Backdrop art={art}/>
    <div className="report-body">
      <div className="report-head">
        {scene?<div className="report-panorama"><QuayView site={scene} paused={!!layer}/></div>:
          <img src={image(art)} className="statement-scene" alt=""/>}
        <div className="report-label">
          <small>{trial?'试玩 · ':''}{g.ledger?'创业挑战':'弦光微电'}　/　第 {pad(g.week)} 周　/　{productName(g)}</small>
          <h2>{over(g)?g.cash<0?'公司停业':'过境之夜':g.week===12?'微澜交卷':g.week===22?'桥上的回信':g.tapeWeek===g.week&&g.week<=10?'微澜，流片成功':'本周结算'}</h2>
        </div>
        <CashTrail rows={g.reports}/>
        <IconButton label="菜单" onClick={()=>open('menu')}><Menu/></IconButton>
      </div>
      <Changes report={r} manufacturing={!!g.tapeWeek}/>
      <div className="scroll">
        <ReportLead r={r}/>
        <SummaryCoach/>
        <ClosetLink/>
        <div className="report-business">
          <span><Users/>团队 {companySize(g)} 人（含专员 {employed(g).length} 人）</span>
          <span><HandCoins/>固定支出 {payroll(g)} 万</span><span><Sparkles/>知名度 {g.company.brand}</span>
          {coast(g)?<><span>站点 {g.isles.stations.length}/{objective(g).sites}</span><span>录音 {allClips(g)}/{objective(g).clips} 段</span><span>外售 {g.shipped}/{objective(g).ship} 批</span></>:sequel(g)?<span>认证 {g.company.quality} / {certGoal(g)}%</span>:!!g.company.reserved&&<span>预订 {g.company.reserved} 批</span>}
        </div>
        {!over(g)&&<NightNotice week={g.week+1} cta="下周有约"/>}
        {!over(g)&&g.reminders?.[g.week+1]&&<div className="my-reminder"><Flag/><b>下周提醒</b><span>{g.reminders[g.week+1]}</span></div>}
        {closing&&<BusinessResult closing={closing}/>}
        <ReportLines report={r}/>
      </div>
      <div className="next-row"><span><Flag/>{over(g)?'经营和感情的结局即将揭晓':g.week===12?'一封从栖川寄来的信，夹着两张车票。':g.week===22?'江口渡船还有两个空位。':goal(g)}</span>
        {rewind&&<button className="quiet retry-week" onClick={rewind}><RotateCcw/>重排本周</button>}
        <button className="primary" onClick={()=>completedTrial?open('checkIn'):play(nextWeek(g))}>{completedTrial?'试玩小结':over(g)?'查看结局':'进入第 '+(g.week+1)+' 周'}<ChevronRight/></button>
      </div>
    </div>
  </section>
}
