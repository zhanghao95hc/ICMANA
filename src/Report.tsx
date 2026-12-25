import { ReportNote } from './Daybook.tsx'
import {
  ArrowRight, ChartNoAxesCombined, CheckCheck, ChevronRight, Coins, Cpu, Flag, HandCoins, HeartPulse,
  Layers3, Mail, Menu, PackageCheck, RotateCcw, ScanLine, ShoppingBag, Sparkles, Users
} from 'lucide-react'
import { clientReply, jobs } from './commissions.ts'
import { goal, payroll } from './rules.ts'
import { nextWeek, over } from './engine.ts'
import { certGoal, employed } from './enterprise.ts'
import { companySize } from './departments.ts'
import { operated } from './venture.ts'
import { allClips, objective } from './coast.ts'
import { coast, pad, productName, sequel, signed, statLabel, statUnit } from './model.ts'
import type { Report, Stat } from './model.ts'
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
  {job&&item&&<aside className={'customer-note '+job.result}>
    <header><Mail/><b>{item.client}来信</b><span>{job.result==='paid'?'验收通过 · +'+item.pay+' 万':'逾期 · 未回款'}</span></header>
    <p>{clientReply(job)}</p>
  </aside>}
  <ReportNote week={r.week}/>
  <ol className="report-lines">{r.entries.filter(s=>!s.startsWith('工位之间 · ')).map((t,i)=>{
    const [a,...details]=t.split('　')
    const b=details.join('　')
    return <li key={i}><span>{a}</span>{b&&<small>{moneyLine(b)}</small>}</li>
  })}</ol></>
}
export function WeekReport(){
  const g=useGame(),image=useArt()
  const {play,open,rewind}=useUI()
  const r=g.reports.at(-1)!
  const closing=g.growth&&operated(g)
  const art=g.week===12?'firstlight':g.week===22?'crossing':coast(g)?g.week===27||g.week===28?'squall':g.week>=31?'homeward':'beacon':g.tapeWeek===g.week?'chip':sequel(g)?'qichuan':'night'
  return <section className="screen report">
    <Backdrop art={art}/>
    <div className="report-body">
      <div className="report-head">
        <img src={image(art)} className="statement-scene" alt=""/>
        <div className="report-label">
          <small>{g.ledger?'创业挑战':'弦光微电'}　/　第 {pad(g.week)} 周　/　{productName(g)}</small>
          <h2>{over(g)?g.cash<0?'公司停业':'过境之夜':g.week===12?'微澜交卷':g.week===22?'桥上的回信':g.tapeWeek===g.week&&g.week<=10?'微澜，流片成功':'本周结算'}</h2>
        </div>
        <CashTrail rows={g.reports}/>
        <IconButton label="菜单" onClick={()=>open('menu')}><Menu/></IconButton>
      </div>
      <Changes report={r} manufacturing={!!g.tapeWeek}/>
      <div className="scroll">
        <div className="report-business">
          <span><Users/>团队 {companySize(g)} 人（含专员 {employed(g).length} 人）</span>
          <span><HandCoins/>固定支出 {payroll(g)} 万</span><span><Sparkles/>知名度 {g.company.brand}</span>
          {coast(g)?<><span>站点 {g.isles.stations.length}/{objective(g).sites}</span><span>录音 {allClips(g)}/{objective(g).clips} 段</span><span>外售 {g.shipped}/{objective(g).ship} 批</span></>:sequel(g)?<span>认证 {g.company.quality} / {certGoal(g)}%</span>:!!g.company.reserved&&<span>预订 {g.company.reserved} 批</span>}
        </div>
        {closing&&<button className="firm-recap" onClick={()=>open('markets')}>
          <ChartNoAxesCombined/>自主业务 <span>营收 {closing.receipts} 万</span>
          <strong className={closing.net<0?'bad':'good'}>净额 {signed(closing.net)} 万</strong>
          <span>市场反馈<ChevronRight/></span>
        </button>}
        <ReportLines report={r}/>
      </div>
      <div className="next-row"><span><Flag/>{over(g)?'经营和感情的结局即将揭晓':g.week===12?'一封从栖川寄来的信，夹着两张车票。':g.week===22?'江口渡船还有两个空位。':goal(g)}</span>
        {rewind&&<button className="quiet retry-week" onClick={rewind}><RotateCcw/>重排本周</button>}
        <button className="primary" onClick={()=>play(nextWeek(g))}>{over(g)?'查看结局':'进入第 '+(g.week+1)+' 周'}<ChevronRight/></button>
      </div>
    </div>
  </section>
}
