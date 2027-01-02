import {useMemo,useState} from 'react'
import {matchPlan} from './relayPlan.ts'
import {adoptPlan} from './agenda.ts'
import {ArrowRight,Check,ChevronRight,Clock3,FlaskConical,Radio,ReceiptText} from 'lucide-react'
import type {Action,Game} from './model.ts'
import {pad,productName} from './model.ts'
import {remaining} from './enterprise.ts'
import {forecastCash,preLab,production,scheduleLabel,scheduleTitles} from './rules.ts'
import {activeCall,booked,bookRelay,callAt,deal,trackActions,trackTitle} from './relay.ts'
import type {Relay,Terms,Track} from './relay.ts'
import {Modal,useArt,useGame,useUI} from './ui.tsx'

function matchText(g:Game,k:Track){
  return trackActions(k).filter(id=>{
    if(preLab.includes(id)&&g.tapeWeek||production.includes(id)&&!g.tapeWeek)return false
    if(['fieldTest','harden','survey','pilotRun'].includes(id))return g.week>=13&&g.week<=22
    return id!=='explore'||g.week<=12
  }).map(id=>scheduleTitles[id]).join(' / ')
}
export function RelayLink({small=false}:{small?:boolean}){
  const g=useGame(),art=useArt(),{open}=useUI()
  const job=callAt(g),row=booked(g),past=g.relays?.at(-1)
  if(g.growth?.after||!job&&!past)return null
  const live=row&&row.mask===undefined
  const label=live?(row.terms==='rent'?'已借出':'联测中')+' · 预计 '+deal(g,row).fee+' 万':
    row||!job?'查收回信':job.last===g.week?'本周截止':'至第 '+job.last+' 周'
  return <button className={'relay-door'+(small?' short':'')} aria-label="夜班联测" onClick={()=>open('relay')}>
    <img src={art(row&&!live||!job?'firstboat':'relay')} alt=""/>
    <span><b>夜班联测</b><small>{job?.title??'往来回信'}{!small&&job&&!row?' · 借出台位或随日程联测':''}</small></span>
    <em>{label}</em><ChevronRight/>
  </button>
}

export function RelayDraft({plan}:{plan:Action[]}){
  const g=useGame(),row=activeCall(g)
  if(!row)return null
  const {call,loan,fee,hits}=deal(g,row,plan)
  return <details className="relay-draft">
    <summary><FlaskConical/><span><b>{call.title} · {loan?'借出台位':hits+' / 2 项'}</b>
      <small>草稿预计 +{fee} 万 · 已计入结余</small></span><ChevronRight/></summary>
    <p>当前日程预计 +{deal(g,row).fee} 万。{loan?'借出台位的回款固定。':
      '应用草稿后按「'+call.pair.map(t=>trackTitle[t]).join('」与「')+'」结算，每项 '+call.rate+' 万。'}
      要改签，请先保留所需的日程，再回到夜班联测。</p>
  </details>
}

function Reply({row}:{row:Relay}){
  const g=useGame(),art=useArt(),{call,loan,fee,text,hits}=deal(g,row)
  return <article className="relay-reply">
    <img alt="" src={art('firstboat')}/>
    <div><small>第 {pad(row.week)} 周　/　{loan?'借出台位':'联测 '+hits+' 项'}　·　实收 {fee} 万</small>
      <h4>{call.client} · {call.title}</h4><p>{text}</p>
      {row.mask===3&&row.week<31&&<small>下期联测每项加 1 万</small>}
    </div>
  </article>
}
export function RelayReceipt({week}:{week:number}){
  const row=useGame().relays?.find(r=>r.week===week&&r.mask!==undefined)
  return row?<Reply row={row}/>:null
}
export function RelayDesk(){
  const g=useGame(),image=useArt(),{open,play,toast}=useUI()
  const job=callAt(g),row=activeCall(g),previous=booked(g)
  const mail=g.relays?.filter(r=>r.mask!==undefined).reverse()??[]
  const live=job&&(!previous||previous.mask===undefined)&&g.phase==='plan'&&!g.growth?.after
  const [archive,show]=useState(!live)
  const [terms,pick]=useState<Terms>(row?.terms??(live&&deal(g,{week:g.week,terms:'joint'}).hits?'joint':'rent'))
  const [filled,notice]=useState(false)
  const alternative=useMemo(()=>live&&terms==='joint'&&!archive?matchPlan(g):undefined,[g,live,terms,archive])
  function fill(){
    if(!alternative)return
    const next=adoptPlan(g,alternative.plan)
    if(next===g)return
    play(next)
    notice(true)
  }
  const offer:Relay={week:g.week,terms}
  const sample=live?deal(g,offer):undefined
  const cash=forecastCash(g)
  const out=!row&&!remaining(g)
  const unchanged=row?.terms===terms
  function take(mode:Terms|'cancel'){
    if(!live)return
    const result=bookRelay(g,job.key,mode)
    if(result===g)return
    play(result)
    notice(false)
    toast(mode==='cancel'?'已撤回，退还 1 次事务':(row?'已改签':'已接单')+' · 周末按实际日程结算')
  }
  return <Modal title="夜班联测" wide classes="relay-panel" aside={<small>{productName(g)}　·　剩余事务 {remaining(g)}</small>}>
    <nav className="tabs" aria-label="夜班联测分类">
      {live&&<button aria-pressed={!archive} onClick={()=>show(false)}>本期委托</button>}
      <button aria-pressed={archive} onClick={()=>show(true)}>往来回信　{mail.length}</button>
    </nav>
    <div className="scroll relay-scroll" key={String(archive)} data-coach-topic="draft">
    {archive||!live||!sample?<div className="relay-mail">
      {mail.length?mail.map(m=><Reply key={m.week} row={m}/>):<p>还没有回信。承接委托后，周报会带回客户的消息。</p>}
    </div>:<>
      <header className="relay-hero">
        <img src={image('relay')} alt=""/>
        <div><small><Radio/> {job.client}　/　第 {job.first}–{job.last} 周</small>
        <h3>{job.title}</h3><p>{job.need}</p></div>
      </header>
      <div className="relay-body">
        <section>
          <h4><Clock3/>本周日程 <button onClick={()=>open('agenda')}>去排日程<ArrowRight/></button></h4>
          <div className="relay-plan">{[0,1].map(i=><span key={i}>{i?'后':'前'}半周　<b>{g.plan[i]?scheduleLabel(g.plan[i]):'待安排'}</b></span>)}</div>
          {filled&&<p className="relay-plan-note" role="status">{row?.terms==='joint'?'日程已补齐，周末按实际安排结算。':
            row?'日程已补齐，仍按借出台位结算。':'日程已补齐。确认接单后才会计入回款。'}</p>}
          {job.pair.map((k,i)=>{
            const hit=!!(sample.mask&(1<<i))
            return <div key={k} className={'relay-track'+(hit?' hit':'')}>
              <i>{hit?<Check/>:i+1}</i><div><strong>{trackTitle[k]} · {hit?'已匹配':'任选一项'}</strong>
              <p>{matchText(g,k)}</p></div></div>
          })}
          {alternative&&<div className="relay-try">
            <span><b>{alternative.plan.map(scheduleLabel).join(' → ')}</b>
              <small>若签联测，周末预计结余 {alternative.cash} 万</small></span>
            <button onClick={fill} className="soft">只补日程</button>
          </div>}
          <small>每个半周最多匹配一项。{job.first<31?'两项都完成，下一期联测每项多收 1 万。':'本期为最后一期委托。'}</small>
        </section>
        <section>
          <h4><ReceiptText/>合作方式 <em>{row?'已签 · '+(row.terms==='rent'?'借出台位':'联合测试'):'尚未签约'}</em></h4>
          {(['rent','joint'] as const).map(t=><button className="relay-offer" key={t} aria-pressed={t===terms} onClick={()=>pick(t)}>
            <span><strong>{t==='rent'?'借出台位':'联合测试'}</strong>
            <small>{t==='rent'?'固定回款，日程自由安排':'每项 '+job.rate+' 万'+(job.streak?'（含连单奖励）':'')+'，未匹配不收款'}</small></span>
            <b>{t==='rent'?job.rent:sample.hits*job.rate} 万</b>
          </button>)}
          <p className="relay-cost" aria-live="polite">按所选方式，预计周末结余 <strong>{cash.amount-cash.relay+sample.fee} 万</strong></p>
          {terms==='joint'&&!sample.hits&&<small className="relay-alert">目前没有匹配项。先调整日程，或借出台位收取 {job.rent} 万。</small>}
          <small>每期接一次，签约当周结算。占 1 次事务，不占夜晚。推进前可免费改签或撤回。</small>
        </section>
      </div>
    </>}
    </div>
    {!archive&&live&&sample&&<footer className="relay-footer">
      {row?<button className="quiet" onClick={()=>take('cancel')}>撤回 · 退 1 次事务</button>:<small><b>{terms==='rent'?'借出台位':'联合测试'} · {out?'事务已用完':'1 次事务'}</b>
        {job.last===g.week?'本周截止':'也可下周再接'}</small>}
      <button className="primary" disabled={out||unchanged} onClick={()=>take(terms)}>{unchanged?'已签约':row?'确认改签':'确认接单'}{row?' · '+(terms==='rent'?'借出':'联测'):''} · 预计 {sample.fee} 万</button>
    </footer>}
  </Modal>
}
