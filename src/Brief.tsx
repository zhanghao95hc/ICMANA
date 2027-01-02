import { Products } from './Products.tsx'
import {TapeBudget,WorkshopLink} from './ChipTrace.tsx'
import { FeatureHint } from './Coach.tsx'
import { ActionArt } from './ActionArt.tsx'
import { ArrowRight, Cpu, BadgeCheck, CalendarDays, Check, ChevronRight, CircleDot, Coffee, FileSignature, Gift, Heart, Map, ScrollText, Wallet } from 'lucide-react'
import { agreementLock, finishedJobs, jobs, requirementsFor, signAgreement, signedJob, windowAt } from './commissions.ts'
import type { Agreement } from './commissions.ts'
import { trialReply } from './trials.ts'
import { TrialLetter } from './TrialDesk.tsx'
import { projectAccounts } from './engine.ts'
import { deadline, deskAdvice, offerPreview, propose } from './advisor.ts'
import { choosePayment, market, payment } from './finance.ts'
import { coast, has, campaignWeeks, pad, profiles, productName, signed } from './model.ts'
import type { Game, Identity } from './model.ts'
import { remaining, townName } from './enterprise.ts'
import { forecastCash, preview, scheduleLabel } from './rules.ts'
import { furnishings, identities } from './workplace.ts'
import { rewards, thank, wishes, wishState } from './wishes.ts'
import { Face, Modal, useArt, useGame, useUI } from './ui.tsx'
import { FurnitureIcon } from './Decorate.tsx'

export function Difficulty(){
  const {library,setOptions,back}=useUI()
  const art=useArt()
  return <Modal title="新游戏经营难度" scene="office" classes="difficulty-panel">
    <div className="scroll">
      <p>新游戏从临津港起步，难度贯穿 32 周。读档沿用原来的难度。</p>
      {([false,true] as const).map(hard=><button key={String(hard)} aria-pressed={!!library.settings.challenge===hard}
        aria-label={hard?'创业挑战':'标准经营'} onClick={()=>{setOptions({challenge:hard});back()}}>
        <img src={art(hard?'chip':'office')} alt=""/>
        <span><b>{hard?'创业挑战':'标准经营'}{!!library.settings.challenge===hard&&<Check/>}</b>
        <small>{hard?'初始资金 248 万，每周基础开支 16 万。':'初始资金 320 万，每周基础开支 12 万。'}</small>
        <span>{hard?'封测、物流报价每周浮动。等下周收尾款，或用一部分利润换即时回款。':'交货当周收到全部合同款。适合第一次创业，给约会、装修和员工故事多留点余地。'}</span></span>
      </button>)}
      <small>挑战模式增加封测物流成本和账期。两种难度共享相册，剧情和人物都能解锁。</small>
    </div>
  </Modal>
}

function Invoices({ships}:{ships:number}){
  const g=useGame(),{play}=useUI()
  if(!g.ledger)return null
  const price=market(g)
  const bill=payment(g,ships)
  const n=Math.min(3,campaignWeeks-g.week+1)
  return <div className="invoice">
    <h3>创业挑战 · 封测及物流报价</h3>
    <div className="supplier-cycle">{Array.from({length:n},(_,i)=>{
      const q=market(g,g.week+i)
      return <div key={i}><small>{i?'第 '+(g.week+i)+' 周':'本周'} · {q.label}</small><strong>扣 {100-q.margin}%</strong></div>
    })}</div>
    <p>杜若在职、知名度达到 40，各省合同额的 5%。当前已节省 {price.brand+price.buyer}%。</p>
    {g.tapeWeek?<><p>预计外售 {ships} 批，合同额 {bill.gross} 万。扣除封测及物流 {bill.cost} 万，货款净额 <b>{bill.net} 万</b>。</p>
      {bill.closing?<p className="good">第 32 周不贴现，尾款和本周净额一次收清。</p>:<>
        <div className="invoice-actions">
          {(['term','spot'] as const).map(mode=>{
            const q=payment(g,ships,mode)
            return <button key={mode} aria-pressed={g.ledger!.mode===mode} onClick={()=>play(choosePayment(g,mode))}>
              <b>{mode==='term'?'正常账期':'当周贴现'}{g.ledger!.mode===mode&&<Check/>}</b>
              <span>本周收 {q.current} 万</span>
              <small>{mode==='term'?'下周另收 '+q.due+' 万':'贴现费 '+q.discount+' 万'}</small>
            </button>
          })}
        </div>
        <p>正常账期约六成留到下周。贴现费为净额的 16%，向上取整。选择跨周保留，周末前可改。上周尾款另计。</p>
      </>}</>:<p>回片后，可在此选择正常账期或当周贴现。</p>}
  </div>
}

const tabs=['本周建议','限时委托','工位心愿','收支账本','产品线']
export function BriefButton({guide=false}:{guide?:boolean}){
  const g=useGame(),{open}=useUI()
  const signed=signedJob(g)
  const pulse=!!g.reminders?.[g.week]||!!trialReply(g)||!signed&&g.week===jobs[windowAt(g)]?.start||signed&&jobs[signed.period].end===g.week||identities.some(id=>wishState(g,id).claimable)
  return <button data-coach-glow={guide||undefined} className={'brief-open'+(pulse?' updated':'')} aria-label="经营简报" title="经营简报 · 委托与心愿" onClick={()=>open('brief')}><ScrollText/><span>简报</span></button>
}

function Advice({tab}:{tab:(i:number)=>void}){
  const g=useGame()
  const {open,play,close,toast}=useUI()
  const info=deskAdvice(g),suggest=propose(g),contract=signedJob(g)
  const period=jobs[windowAt(g)]
  const count=identities.filter(id=>wishState(g,id).claimable).length
  const photo=useArt()
  return <div className="desk-advice">
    <div>
      <div className="brief-cover">
        <img alt="" src={photo(coast(g)?'beacon':g.week>=13?'bridge':g.tapeWeek?'chip':'office')}/>
        <div><small>第 {pad(g.week)} 周　/　{productName(g)}</small><h3>{info.goal}</h3></div>
      </div>
      {g.reminders?.[g.week]&&<button className="my-reminder" onClick={()=>open('agenda',-1)}><CalendarDays/><b>本周提醒</b><span>{g.reminders[g.week]}</span><ChevronRight/></button>}
      <ul>{info.tips.map(t=><li className={t.level} key={t.title}><CircleDot/><div><h4>{t.title}</h4><p>{t.note}</p></div></li>)}</ul>
      <TrialLetter/>
    </div>
    <aside>
      <div className="schedule-helper">
        <h3><CalendarDays/>日程建议</h3>
        <div>{suggest.plan.map((a,i)=><div key={i}><em>{i+1}</em><ActionArt id={a.id}/><b>{scheduleLabel(a)}</b><small>{i<g.plan.length?'已安排':'建议'}</small></div>)}</div>
        <p>按此排程，预计周末结余 <b className={suggest.balance<0?'bad':'good'}>{suggest.balance} 万</b>。不含剧情、流片与委托验收。</p>
        {suggest.added.length?<button className="primary" onClick={()=>{
          play({...g,plan:suggest.plan});close();toast('已填入'+suggest.added.join('、')+'，点击日程可撤销')
        }}>填入空闲日程<ArrowRight/></button>:<button className="soft" onClick={()=>open('schedule')}>查看本周安排</button>}
      </div>
      <div className="brief-links">
        <button onClick={()=>open('agenda')}><CalendarDays/>周计划<small>日程对照 · 结对试作</small><ChevronRight/></button>
        {coast(g)&&<button onClick={()=>open('chart')}><Map/>群岛海图<small>选址与留货</small><ChevronRight/></button>}
        <button onClick={()=>tab(1)}><FileSignature/>限时委托<small>{contract?'第 '+period.end+' 周验收':'本期可选 1 份'}</small><ChevronRight/></button>
        <button onClick={()=>tab(2)}><Heart/>工位心愿<small>{count?count+' 份回礼':'查看同事需要'}</small><ChevronRight/></button>
        <button onClick={()=>tab(4)}><Cpu/>产品线<small>{g.products?.length?g.products.length+' 款可管理':'查看交付计划'}</small><ChevronRight/></button>
        <button onClick={()=>tab(3)}><Wallet/>本周收支<small>固定支出 {forecastCash(g).fixed} 万</small><ChevronRight/></button>
      </div>
    </aside>
  </div>
}
function JobCard({period,choice,record,projected}:{period:number,choice:0|1,record?:Agreement,projected:Game}){
  const g=useGame(),{ask,play,toast}=useUI()
  const image=useArt()
  const w=jobs[period],item=w.choices[choice]
  const locked=agreementLock(g,period,choice)
  const {goals,due,passes,missing}=offerPreview(g,choice,projected)
  function sign(){
    ask({title:'签下「'+item.name+'」',body:'使用 1 次公司事务，支付 '+item.cost+' 万准备费。签约后剩 '+(g.cash-item.cost)+' 万。本期将不能再选另一份。第 '+w.end+' 周末达标到账 '+item.pay+' 万，逾期没有回款，口碑最多损失 4 点。',ok:'确认签约',run:()=>{
      const next=signAgreement(g,period,choice)
      play(next);toast('委托已签，验收条件记在简报里')
    }})
  }
  return <article className="job-card">
    <div className="brief-cover">
      <img alt="" src={image(item.art)}/><div><small>{item.client}</small><h3>{item.name}</h3></div>
    </div>
    <div className="contract-details">
      <p>{item.text}</p>
      <div className="request-list">
        {goals.map(r=><div className="request-row" key={r.name}>
          <span>{r.name}</span><b className={r.ready?'good':''}>{r.now!==r.value&&<em>{r.now} → </em>}{r.value} / {r.target} {r.unit}</b>{r.ready?<Check/>:<CircleDot/>}
          <span className="request-track" aria-hidden="true">
            <i style={{width:Math.min(100,r.value*100/r.target)+'%'}}/>
            <i style={{width:Math.min(100,Math.min(r.value,r.now)*100/r.target)+'%'}}/>
          </span>
        </div>)}
      </div>
      <div className="job-pay"><span>{record?'已付':'准备费'} {item.cost} 万</span><b>到账 {item.pay} 万 · 口碑 +{item.rep}</b></div>
      {record?<small className={'signed-on'+(due&&!passes?' deadline-warning':'')}><BadgeCheck/>第 {record.week} 周签订 · {due?passes?'本周预计通过':'本周预计还差'+missing:'第 '+w.end+' 周末验收'}</small>:
        <button className="primary" disabled={!!locked} onClick={sign}><FileSignature/>{locked||'签约 · '+item.name}</button>}
    </div>
  </article>
}
function Opportunities(){
  const g=useGame(),i=windowAt(g),w=jobs[i],a=signedJob(g)
  const projected=projectAccounts(g)
  const old=(g.agreements??[]).filter(c=>!!c.result)
  return <div className="client-jobs">
    <div className="job-season">
      <h3>第 {pad(w.start)} — {pad(w.end)} 周</h3>
      <span>本周还可办 {remaining(g)} 件事务</span>
    </div>
    <p className="job-terms">本期可签一份，也可以跳过。签约占 1 次事务。第 {w.end} 周末按当时数值验收，达标付全款，逾期口碑 −4。准备费不退。</p>
    <div className="request-legend"><span>当前 → 本周末预计 / 验收目标</span><span>含已排日程与周末结算，未计剧情和签字流片。</span></div>
    <div className={'job-postings'+(a?' appointed':'')}>
      {a?<JobCard projected={projected} period={i} choice={a.choice} record={a}/>:([0,1] as const).map(k=><JobCard projected={projected} key={k} period={i} choice={k}/>)}
    </div>
    {old.length>0&&<div className="contract-past"><h3>往期回执 · 完成 {finishedJobs(g)} 份</h3>
      {[...old].reverse().map(row=>{
        const window=jobs[row.period],d=window.choices[row.choice]
        return <div key={row.period}><span>第 {pad(window.end)} 周</span><b>{d.name}</b>
          <small>{requirementsFor(g,d,row).map(r=>r.name+' '+r.value+'/'+r.target).join(' · ')}</small>
          <span className={row.result==='paid'?'good':'bad'}>{row.result==='paid'?'已收 '+d.pay+' 万':'逾期'}</span>
        </div>
      })}
    </div>}
  </div>
}
function WishRow({id}:{id:Identity}){
  const g=useGame()
  const {play,close,open}=useUI()
  const state=wishState(g,id)
  const claim=()=>{close();play(thank(g,id))}
  return <article className={state.streak===2?'full':''}>
    <header><Face id={id}/><div><b>{profiles[id].name}</b><small>{state.town?townName[state.town]:'等待返聘'}</small></div>
      {state.claimed?<span className="good"><Check/>已回礼</span>:state.claimable?<button className="primary" onClick={claim}><Gift/>收取回礼</button>:
        <span className={state.ready?'good':''}>{state.streak} / 2 周</span>}
    </header>
    <p>{wishes[id].request}</p>
    <div className="wish-require">{state.requirements.map(r=><span key={r.kind} className={r.ready?'good':''}>{r.ready?<Check/>:<CircleDot/>}{r.title}</span>)}</div>
    {state.streak<2?<small>{state.ready?'保持到周末，可累计一周。':'在「安排工位」中选我，试摆心愿。'}</small>:
      state.claimed?<small className="good">已收到{profiles[id].name}的谢意</small>:!state.town?<button className="quiet" onClick={()=>open('recruit')}>查看招聘</button>:<small>见面时心情 +10，另有两种选择。</small>}
  </article>
}
function WishBook(){
  const g=useGame()
  const {open}=useUI()
  const active=identities.filter(id=>wishState(g,id).town||g.wishes?.[id]===2)
  return <div>
    <div className="collection">{rewards(g).map(r=>{
      const owned=has(g,'collection-'+r.kind)
      return <div key={r.kind}>
        <FurnitureIcon kind={r.kind}/>
        <div><b>{furnishings[r.kind].name}</b><small>{r.title} {Math.min(r.progress,r.goal)}/{r.goal}</small>
          <small className={owned?'good':'muted'}>{owned?'两地已获赠':r.progress>=r.goal?'周末入库':'等待解锁'}</small></div>
      </div>
    })}</div>
    <p className="job-terms">让两件家具都覆盖同事的座椅，连续保持两个周末。中断会重新计时，已完成的心愿会保留。收藏品在周末送达「装修布置 → 仓库」。</p>
    <div className="wish-grid">{active.map(id=><WishRow key={id} id={id}/>)}</div>
    {active.length<10&&<button className="quiet muted" onClick={()=>open('recruit')}><Coffee/>招聘新同事，了解他们的心愿<ChevronRight/></button>}
  </div>
}

function CashGraph({g,balance}:{g:Game,balance:number}){
  const records=g.reports.slice(-8)
  const values=[...(records.length?records.map(r=>r.after.cash):[g.before.cash]),balance]
  const hi=Math.max(...values,0)+10,lo=Math.min(...values,0)-10
  const x=(i:number)=>42+i*566/(values.length-1)
  const y=(n:number)=>132-(n-lo)/(hi-lo)*108
  const line=values.map((n,i)=>x(i)+','+y(n)).join(' ')
  return <svg className="financial-chart" viewBox="0 0 650 163" role="img" aria-label="近八周现金余额及周末预估">
    <defs><linearGradient id="flow-area" x2="0" y2="1"><stop stopColor="#71e7c4" stopOpacity=".27"/><stop offset="1" stopColor="#71e7c4" stopOpacity="0"/></linearGradient></defs>
    <path d={'M42 138 L'+line+' L608 138Z'} fill="url(#flow-area)"/>
    <path d={'M19 '+y(0)+'H632'} stroke="#ffbb9066" strokeDasharray="3 6"/>
    <polyline points={line.slice(0,line.lastIndexOf(' '))} stroke="#89e0c8" strokeWidth="2.5" fill="none"/>
    <polyline points={line.split(' ').slice(-2).join(' ')} stroke="#ffc592" strokeDasharray="6 6" strokeWidth="2.5" fill="none"/>
    {values.map((n,i)=>{
      const last=i===values.length-1
      return <g key={i} textAnchor="middle" fill={last?'#ffd19f':'#b4e8e0'} fontSize="14">
        <circle cx={x(i)} cy={y(n)} r="4"/><text x={x(i)} y={y(n)-11}>{n}</text>
        <text x={x(i)} y="154" fontSize="13">{last?'本周预计':records.length?'第'+records[i].week+'周':'期初'}</text>
      </g>
    })}
  </svg>
}
function Books(){
  const g=useGame()
  const f=forecastCash(g)
  const staged=preview(g)
  const job=deadline(g)
  const paid=payment(g,f.ships)
  const figures=[
    ['本周期初',g.before.cash],['本周已收支',g.cash-g.before.cash-(f.venture?.raised??0)+(f.venture?.investment??0)],
    ...(f.trial?[['结对试作交付',f.trial]]:[]),
    ...(f.relay?[['夜班联测',f.relay]]:[]),
    ...(f.venture?.raised?[['融资到账',f.venture.raised]]:[]),...(f.venture?.investment?[['自主业务投入',-f.venture.investment]]:[]),['已排日程',staged.cash-g.cash],
    ['宣发到期服务费',f.income],['专员工位产出',f.focus],...(g.ledger?[['上周尾款',paid.carried],['本周外售实收',paid.current]]:[['外售 '+f.ships+' 批',f.sales]]),
    ...(g.lights?[['港口灯会合作费',f.fair]]:[]),...(g.products?.length?[['旧产品服务净额',f.service]]:[]),...(coast(g)?[['岛上观测服务费',f.observation]]:[]),...(f.venture?[['自研芯片销售',f.venture.receipts],['制造、推广与赔付等',-f.venture.direct],...(f.venture.dividend?[['股东分红',-f.venture.dividend]]:[])]:[]),['固定支出',-f.fixed]
  ] as [string,number][]
  return <><Invoices ships={f.ships}/><div className="cash-ledger">
    <section>
      <h3>现金余额 <small>万元</small></h3>
      <CashGraph g={g} balance={f.amount}/>
      <div className="financial-roll">
        <span>周末结余 <b className={f.amount<0?'bad':'good'}>{f.amount} 万</b></span>
        <span>预测净变动 <b>{signed(f.amount-g.before.cash)} 万</b></span>
      </div>
      <p>虚线为已排日程的预测值，不包括剧情选择、签字流片和委托验收。客户到账金额按实际订单和可售库存计算。</p>
      {job&&<p className={'forecast-receipt '+(job.passes?'good':'deadline-warning')}>「{job.item.name}」{job.passes?'预计通过。若验收达标，另收 '+job.item.pay+' 万，结余将为 '+(f.amount+job.item.pay)+' 万。':'预计还差'+job.missing+'。若未达标，无法收到 '+job.item.pay+' 万委托款。'}</p>}
    </section>
    <dl>{figures.map(([k,v],i)=><div key={k}><dt>{k}</dt><dd className={i===0||v===0?'':v<0?'bad':'good'}>{i===0?v:signed(v)} 万</dd></div>)}<div><dt>预计余额</dt><dd>{f.amount} 万</dd></div></dl>
  </div></>
}
export function Brief(){
  const {open,briefTab:tab,chooseBrief:select}=useUI()
  const g=useGame()
  return <Modal wide title="经营简报" scene="budget" classes="brief-panel" aside={<small>第 {pad(g.week)} 周</small>}>
    <div className="tabs">{tabs.map((t,i)=><button key={i} aria-pressed={tab===i} onClick={()=>select(i)}>{t}</button>)}</div>
    <div className="scroll" key={tab} data-coach-topic={['draft','jobs','room','cash','service'][tab]}>
      {tab===0&&g.week<=2&&<FeatureHint id="brief" topic="draft" title="先看缺口" text="往下看日程建议。点「填入空闲日程」只补空格，已有安排会保留。"/>}
      {tab===1&&!g.agreements?.length&&<FeatureHint id="jobs" topic="jobs" title="签约前先看验收周" text="每期最多一份。先对照要求和周末预估，再决定要不要付准备费。"/>}
      {tab===3&&g.ledger&&g.tapeWeek>0&&g.week<32&&<FeatureHint id="term" topic="cash" title="发货和回款有时差" text="正常账期约六成净额下周到账。当周贴现可早收钱，会扣贴现费。"/>}
      {tab===4&&!!g.products?.length&&<FeatureHint id="service" topic="service" title="交付后还能经营" text="旧型号独立核算。换维护方式前先看回款，补产只能给旧型号使用。"/>}
      {tab===3&&!g.tapeWeek&&g.week>=7&&g.week<=10&&<TapeBudget closing={projectAccounts(g)}/>}
      {tab===0?<Advice tab={select}/>:tab===1?<Opportunities/>:tab===2?<WishBook/>:tab===3?<Books/>:<Products/>}
      {tab===0&&<WorkshopLink closing={projectAccounts(g)}/>}
    </div>
    <div className="next-row"><small>{g.plan.length?g.plan.map(scheduleLabel).join(' · '):'本周日程尚空'}</small>
      <button className="soft" onClick={()=>open('schedule')}>安排日程<ChevronRight/></button></div>
  </Modal>
}
