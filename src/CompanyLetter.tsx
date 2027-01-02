import {ChevronDown,MailOpen} from 'lucide-react'
import {closingStory} from './companyPortrait.ts'
import {achieved,challengeTitle,chooseTarget,letter,offers,requirement,statusLine} from './mandates.ts'
import type {Challenge} from './mandates.ts'
import {markIds,stories} from './highlights.ts'
import {catalogue} from './venture.ts'
import {useGame,useUI} from './ui.tsx'
import {useFirm} from './firmUI.tsx'

export function CompanyPortrait(){
  const page=closingStory(useGame())
  if(!page)return null
  const {summary:s,record:p}=page
  return <details className="finale-record company-portrait">
    <summary><span>经营侧记 · {page.title}</span><b>第 32 周留档<ChevronDown/></b></summary>
    <div>
      <strong>{page.chapter}</strong>
      <p>{page.verdict}三款合同芯片剩余 {page.lost} 批。两款旧型号现场维保 {page.care.visits} 次，后续累计回款 <span style={{whiteSpace:"nowrap"}}>{page.care.earned} 万。</span></p>
      {s&&p&&<>
        <p>自研部门 {s.team} 人，进驻 {p.cities} 座城市。创始团队持股 {p.share}%。{s.listed?'第 '+s.listed+' 周上市后，股东考核达成 '+p.wins+' / '+p.reviews+' 次，累计分红 '+p.dividends+' 万。':''}
          {p.focus&&<>营收最高的{catalogue[p.focus.id].name}累计卖出 {p.focus.lots} 批，收回 {p.focus.income} 万，仍有 {p.focus.stock} 批待售。</>}</p>
        {p.largest&&<p>这段账期里，单周最高的{p.largest.id?'产品成本':'投入'}在第 {p.largest.week} 周。{p.largest.id?catalogue[p.largest.id].name+'的直接成本':'那一周的一次性投入合计'} {p.largest.cost} 万。</p>}
        {!!p.to&&<small>第 {p.from} 至 {p.to} 周　工资、园区租金与披露费共 {p.payroll} 万。{p.quota?'长单按期交付 '+p.direct+' / '+p.quota+' 批，赔付 '+p.fine+' 万。':'没有到期的长单批次。'}</small>}
      </>}
      {s&&!p&&<small>这份旧档只记录了交接时的自营总账。后来的经营变动不会补入。</small>}
    </div>
  </details>
}

function Letter({t}:{t:Challenge}){
  return <div className="mandate-reply">
    <strong>第 {t.start+3} 周回信 · {challengeTitle(t)} · {achieved(t)?'达成':'未达成'}</strong>
    <p>{letter(t)}</p>
    <span>{statusLine(t)}。部门 {t.team} → {t.crew} 人，四周工资 {t.pay} 万。{t.leader?'销量最多的是'+catalogue[t.leader].name+'。':'四周没有自研出货。'}</span>
  </div>
}
export function GoalReceipt({week}:{week:number}){
  const {b,go}=useFirm()
  const t=b.after?.goals?.archive.find(row=>row.start+3===week)
  if(!t)return null
  return <div className="v-block mandates mandate-fresh">
    <MailOpen/><Letter t={t}/><button onClick={()=>go('overview')}>去总览续选</button>
  </div>
}
export function CompanyTargets(){
  const {g,b,week,go}=useFirm()
  const {play,ask}=useUI()
  if(!b.after)return null
  const stamps=b.record?.stamps
  const last=stamps&&markIds.filter(id=>stamps[id]).sort((a,z)=>stamps[z]!-stamps[a]!)[0]
  const book=b.after.goals
  const active=book?.active
  const history=book?.archive??[]
  const skip=()=>{
    const run=()=>{play(chooseTarget(g,'skip'))}
    if(active?.elapsed)ask({title:'放下这次约定？',body:'本轮进度会清空，已经发生的经营结果和收到的回信会保留。随时可以重新选。',ok:'放下约定',run})
    else run()
  }
  return <section className="v-block mandates">
    <div className="v-title">
      <h3>{active?'第 '+active.start+' 至 '+(active.start+3)+' 周 · '+challengeTitle(active):'四周之约'}</h3>
      {book?.quiet?<button onClick={()=>play(chooseTarget(g,'resume'))}>重新选目标</button>:
        <button onClick={skip}>{active?'放下约定':'暂不设目标'}</button>}
    </div>
    {!book?.quiet&&last&&<button className="mandate-history" onClick={()=>go('journal',undefined,last)}>最近的大事记 · 第 {stamps[last]} 周　{stories[last].name}　→</button>}
    {active?<div className="mandate-watch">
      <p>{requirement(active)}{active.loss?' 已移交本轮业务。':''}</p>
      <span>已结 {active.elapsed} / 4 周　{statusLine(active)}。第 {active.start+3} 周结束时收到回信。</span>
    </div>:!book?.quiet&&<>
      <small>自选一件事，结算第 {week+3} 周后看回信。选定或放下都不花钱、不占事务、不影响结局。</small>
      <div className="mandate-choices">{offers(b).map(t=><button key={challengeTitle(t)} onClick={()=>play(chooseTarget(g,t.kind,t.sku))}>
        <strong>{challengeTitle(t)}</strong><span>{requirement(t)}</span>
      </button>)}</div>
    </>}
    {!!history.length&&<details>
      <summary>最近的回信 · {history.length} / 4</summary>
      {[...history].reverse().map(t=><Letter t={t} key={t.start}/>)}
    </details>}
  </section>
}
