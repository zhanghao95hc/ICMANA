import {RelayLink} from './RelayDesk.tsx'
import {CompanyTargets} from './CompanyLetter.tsx'
import {ClosetLink} from './ClosetLink.tsx'
import {SpotDesk,SpotLink} from './SpotDesk.tsx'
import {dispatchNotice} from './delivery.ts'
import {FieldBook} from './FieldBook.tsx'
import {diagnosis} from './marketChoices.ts'
import {companyLesson} from './coach.ts'
import {FeatureHint} from './Coach.tsx'
import type {Topic} from './lessons.ts'
import { BusinessReview } from './BusinessReview.tsx'
import { FabVisit } from './FabVisit.tsx'
import { Foundry } from './Foundry.tsx'
import { OutlookDesk } from './OutlookDesk.tsx'
import { CompanyJournal, JournalLink } from './CompanyJournal.tsx'
import { Treasury } from './Treasury.tsx'
import { useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowRight, BellRing, Building2, ChartNoAxesCombined, ChevronRight, ClipboardList, Cpu, Landmark, Network, ScanLine, ChartSpline, Save, Wallet } from 'lucide-react'
import { Modal, useGame, useUI } from './ui.tsx'
import { bankAtClose, boardQuote, estimatedIndustry } from './board.ts'
import type { Decision } from './board.ts'
import { boardActions, goals, capacity, companySize, leftToDo, projectLimit, projectSeats, progressOf, seatsTaken, stageOf, workingOn } from './departments.ts'
import { creditBlocked, modes, runCompanyWeek } from './industry.ts'
import { business, canRun, catalogue, funds, markets, turn } from './venture.ts'
import type { Mark } from './highlights.ts'
import type { Sku } from './venture.ts'
import { capitalStatus, ipoLock } from './capital.ts'
import { marketNote } from './market.ts'
import { weeksToLaunch } from './projection.ts'
import { payroll, tapeCost } from './rules.ts'
import { change, Chip, DecisionButton, Firm, LinkTo, Meter, money, Spark, tone, useFirm, Value } from './firmUI.tsx'
import type { Page, RequestOptions, Workpad } from './firmUI.tsx'
import { Campuses, Departments } from './Workforce.tsx'
import {shiftCall} from './switchboard.ts'
import {Equipment,Switchboard,WorkshopDoor} from './Workcell.tsx'
import { Portfolio } from './Portfolio.tsx'
import { DispatchLink } from './Wholesale.tsx'
import { Markets, Orders } from './Markets.tsx'
import { Investors } from './Investors.tsx'

const tabs=[
  ['overview','经营总览',ClipboardList],['campus','园区扩招',Building2],['teams','部门调度',Network],
  ['projects','自主项目',Cpu],['fab','晶圆拼片',ScanLine],['sales','市场反馈',ChartNoAxesCombined],
  ['outlook','四周推演',ChartSpline],['capital','融资上市',Landmark]
] as const
const entryPoints={cell:'cell',phone:'phone',spot:'spot',orders:'orders',foundry:'fab',firm:'overview',staffing:'campus',portfolio:'projects',markets:'sales',capital:'capital'} as const
const pages={cell:Equipment,phone:Switchboard,spot:SpotDesk,orders:Orders,clients:FieldBook,review:BusinessReview,fab:Foundry,outlook:OutlookDesk,overview:Overview,campus:Campuses,teams:Departments,projects:Portfolio,sales:Markets,capital:Investors,journal:CompanyJournal}
const courses:Record<Page,Topic>={cell:'cell',phone:'phone',spot:'spot',orders:'orders',overview:'expand',campus:'expand',teams:'expand',projects:'expand',sales:'market',journal:'market',clients:'market',outlook:'market',review:'market',fab:'foundry',capital:'public'}

function CompanyHint({page}:{page:Page}){
  const {b,g,week,f}=useFirm()
  const first=b.history.length<3
  const topic=courses[page]
  const last=b.history.at(-1)
  if(page==='overview'&&b.after){
    const a=companyLesson(g)
    return <FeatureHint id={a.id} topic={a.topic} notice={a.notice} title={a.title} text={a.text}/>
  }
  if(page==='overview'&&!b.after&&!b.projects.length&&!seatsTaken(b))return <FeatureHint id="start" topic={topic} title="这是可选的第二条收入来源" text="可先看薄荷小队的报价。立项和普通员工会增加每周开支，主合同仍需排日程。"/>
  if(page==='cell'&&!b.rigs)return <FeatureHint id="cell" topic={topic} title="先看四周净额" text="下周投用，先核对人手。"/>
  if(page==='phone'&&shiftCall(g)&&!b.onCall&&!b.history.some(h=>h.lines.some(r=>r.duty)))
    return <FeatureHint id="phone" topic={topic} title="回话后还能改" text="生效才计费，也能跳过。"/>
  if(page==='campus'&&!seatsTaken(b))return <FeatureHint id="teams" topic={topic} title="先用空位" text="按人数扩招，工位不够再租楼层。"/>
  if((page==='teams'||page==='projects')&&g.phase!=='report'){
    for(const p of b.projects){
      if(p.shelved||p.paused||!workingOn(p))continue
      const lab=f.lines.find(l=>l.record.id===p.id)?.lab
      if(!lab)continue
      const need=goals(p),missing=[]
      if(lab.design<need.design&&lab.design===p.design)missing.push('研发')
      if(lab.test<need.test&&lab.test===p.test&&lab.design>0)missing.push('验证')
      if(missing.length)return <FeatureHint id="teamGap" topic="expand" title={catalogue[p.id].name+' · '+missing.join('和')+'预计停滞'}
        text="先查该项目分到的人手。园区扩招增加人数，部门调度调整分工。若有固定分配，也要看自主项目里的配置。"/>
      if(lab.finish)return <FeatureHint id="readySale" topic="market" title={catalogue[p.id].name+' · 本周预计完成开发'}
        text="下周先看制造和市场人手。到市场反馈对照询价、渠道、库存，再决定排产。"/>
    }
  }
  if(page==='sales'&&last&&g.phase!=='report'&&!(b.after&&b.after.goals?.archive.at(-1)?.start===week-4)){
    const line=last.lines.find(v=>v.edition&&!b.history.slice(0,-1).some(r=>r.lines.some(l=>l.id===v.id&&l.edition)))
    const why=line&&diagnosis(line)
    if(line)return <FeatureHint id={'firstSale-'+line.id} topic="market" title={catalogue[line.id].name+' · 上周售出 '+line.sold+' 批'}
      text={'选「上周实绩」看第 '+last.week+' 周。'+(why?why.title+'。'+why.detail:'再切到本周预测，试算改价或调整产量。')}/>
  }
  if(page==='projects'&&first)return <FeatureHint id="projects" topic={topic} title="先看人手" text="开发要有研发和验证人员。开始销售后，再对照制造产能和市场渠道。"/>
  if(page==='sales'&&last&&g.phase!=='report'&&(first||b.after&&week===34))
    return <FeatureHint id="sales" topic={topic} title={'第 '+last.week+' 周营收 '+last.receipts+' 万，净额 '+last.net+' 万'} text="先找没成交的原因。看询价和渠道，再查可售库存，下一周只改一项试试。"/>
  if(page==='orders'&&week>=4&&b.projects.some(p=>p.edition&&!p.paused&&!p.supply)&&!b.history.some(h=>h.lines.some(r=>r.supply)))
    return <FeatureHint id="shipments" topic={topic} title="先试交期，再签字" text="自提在前，直供在后。比较三种节奏的缺口和净额，没签字就不会占用事务。"/>
  if(page==='fab'&&!b.wafer&&!b.lastWafer)return <FeatureHint id="fab" topic={topic} title="拼片会跨周" text="看报价和到货周，跨周后不能撤回。"/>
  if(page==='outlook'&&!b.benchmark)return <FeatureHint id="outlook" topic={topic} title="先推演，再应用" text="改一项价格或产量，比较四周结果。记录方案后，可以逐周对照实际表现。"/>
  if(page==='capital'&&!b.capital.listing)return <FeatureHint id={b.capital.audit?'audit':'capital'} topic={topic} title="先核对六项上市条件" text={ipoLock(g)||'各项已够线。申请要付审计费，等两次周结算。挂牌前会重新检查。'}/>
  return null
}

function FirstRun(){
  const {g,b,go}=useFirm()
  const quick:Decision={kind:'start',id:'mint',withTeam:true}
  const quote=boardQuote(g,quick)
  return <div className="v-split v-intro">
    <section className="v-block">
      <div className="v-title"><h3>第一款自研芯片</h3><LinkTo page="projects">挑选其他项目</LinkTo></div>
      <div className="v-first"><Chip id="mint" large/><div><small>消费电子　 /　 M12</small><h4>薄荷 · 耳机触控</h4><p>{catalogue.mint.brief}</p></div></div>
      <p>把临津的 6 个普通工位坐满。研发 2 人、验证 1 人、制造 2 人、市场 1 人。按常规排班预计两周后开卖。</p>
      <div className="v-stats">
        <Value caption="立项与招聘">31 万</Value><Value caption="新增周薪">9 万</Value><Value caption="公司事务">2 次</Value>
      </div>
      <div className="v-row">
        <DecisionButton d={quick} options={{detail:'利用已有工位组建部门，设计和验证并行推进。开发时每个有进展的周末收 1 万工具费。',confirm:'立项并扩招',then:()=>go('projects','mint')}}>
          启动薄荷小队<ArrowRight/>
        </DecisionButton>
        <small>{quote.reason||'不占用两项日程'}</small>
      </div>
    </section>
    <div className="v-block">
      <h3>自己安排进度</h3>
      {([
        ['campus',Building2,'先扩招','给现有合同配人，或扩建普通工位。'],
        ['projects',Cpu,'先看项目','选芯片、定售价，产品通过验证后自动上市销售。'],
        ['sales',ChartNoAxesCombined,'先看行情','观察四个行业的竞价和下周采购风向。'],
        ['capital',Landmark,'了解股权融资',b.capital.partner?'查看持股与上市进度。':'可选引资，保留独资也能完成故事。']
      ] as const).map(([tab,Icon,name,hint])=><button className="v-go" key={tab} onClick={()=>go(tab)}><Icon/><span><strong>{name}</strong><small>{hint}</small></span><ChevronRight/></button>)}
    </div>
  </div>
}
function Overview(){
  const {g,b,f,go,week,act}=useFirm()
  const last=b.history.at(-1)
  const busy=b.projects.length>0||seatsTaken(b)>0
  const eta=weeksToLaunch(g)
  const signals=f.lines.map((line,i)=>b.projects[i].shelved?-2:b.projects[i].paused?-1:
    (line.deal.fine?10000:0)+line.missed*line.record.price+line.record.stock+Math.max(0,-line.margin))
  const pos=Math.max(0,signals.indexOf(Math.max(...signals)))
  const watch=b.projects[pos], alert=watch&&marketNote(watch,f.lines[pos])
  const due=b.capital.listing?null:ipoLock(g)
  const series=b.history.map(r=>r.net)
  return <div className="v-column">
    <FabVisit>
      <div className="v-title"><div className="v-scene-label">弦光微电　 /　{capitalStatus(b)}</div><JournalLink/></div>
      <h3>{b.after?'第 '+week+' 周 · 长期经营':busy?'自主业务':'从一间办公室开始'}</h3>
      <div className="v-stats">
        <Value caption="在职团队">{companySize(g)} 人</Value>
        <Value caption="普通工位">{seatsTaken(b)} / {capacity(g)}</Value>
        <Value caption="项目席位">{projectSeats(b)} / {projectLimit(b)}</Value>
        <Value caption="本周预计营收">{money(f.closing.receipts)}</Value>
        <Value caption="预计经营净额" highlight={tone(f.closing.net)}>{change(f.closing.net)} 万</Value>
      </div>
    </FabVisit>
    {b.after&&<ClosetLink company/>}
    {b.after&&<div className="v-after v-block">
      <div><h3>合伙人本周安排</h3><small>合同回款 {f.core.income} 万，原团队及设施 {f.core.costs} 万。</small></div>
      <div className="v-switch">
        {(Object.keys(modes) as (keyof typeof modes)[]).map(id=><button key={id} aria-pressed={b.after?.mode===id} onClick={()=>b.after?.mode!==id&&goMode(id)}>
          {modes[id].name}
        </button>)}
      </div>
      <small>{modes[b.after.mode].summary}</small>
    </div>}
    {b.after&&<CompanyTargets/>}
    <WorkshopDoor/>
    {!b.after&&<RelayLink/>}
    {busy&&<><DispatchLink/><SpotLink/></>}
    {(busy||b.after)&&<Treasury/>}
    {!busy?<FirstRun/>:<div className="v-split">
      <section className="v-block">
        <div className="v-title"><h3>项目进度</h3><LinkTo page="projects">新增或调整</LinkTo></div>
        {!b.projects.length&&<p>部门正支援现有业务。为新项目立项后，团队会按进度自动调度。</p>}
        <div className={'v-projects'+(b.projects.length>4?' many':'')}>
        {b.projects.map((p,i)=>{
          const r=f.lines[i].record,lab=workingOn(p),status=p.paused?'人员已释放':lab?eta[p.id]?'预计 '+eta[p.id]+' 周后投产':'检查研发与验证人手':'预计卖出 '+r.sold+' / '+r.demand+' 批'
          return <button className="v-project-row" key={p.id} onClick={()=>go('projects',p.id)}>
            <Chip id={p.id}/><span><strong>{catalogue[p.id].name} <small>{stageOf(p)}</small></strong>
              <small>{status}</small>
              <Meter label={catalogue[p.id].name+'进度'} max={lab?100:r.demand||1} value={lab?progressOf(p):r.sold}/>
            </span><em>{lab?progressOf(p)+'%':money(r.receipts)}</em><ChevronRight/>
          </button>
        })}</div>
        <div className="v-row v-crew-links"><LinkTo page="campus">扩建与招聘</LinkTo><LinkTo page="teams" id={watch?.id}>分配人手</LinkTo><LinkTo page="outlook" id={watch?.id}>推演四周</LinkTo></div>
      </section>
      <section className="v-block">
        <div className="v-title"><h3>经营净额</h3><LinkTo page="sales" id={watch?.id}>市场反馈</LinkTo></div>
        <div className="v-signal"><Value caption={last?'第 '+last.week+' 周实绩':'等待结算'} highlight={tone(last?.net??0)}>{last?change(last.net)+' 万':'—'}</Value>
          <Spark description="近十二周经营净额" values={series} color="#95dace"/>
          <Value caption="累计营收">{money(b.receipts)}</Value></div>
        {watch&&<button className="v-advice" onClick={()=>go('projects',watch.id)}><BellRing/><span><strong>{catalogue[watch.id].name} · {markets[catalogue[watch.id].sector].name}</strong><small>{alert}</small></span><ChevronRight/></button>}
        <button className="v-go" onClick={()=>go('capital')}><Landmark/><span><strong>{capitalStatus(b)}</strong><small>{b.capital.listing?'股价 '+b.capital.listing.quote+' 元 · 查看股东目标':due||(!b.capital.audit?'可启动 IPO 审计':'已通过审计，选择发行比例')}</small></span><ChevronRight/></button>
      </section>
    </div>}
  </div>
  function goMode(id:keyof typeof modes){act({kind:'mode',mode:id})}
}
// Keep the payroll quote and wafer controls above the fold. Narrow layouts
// need the hint in the scrolling body instead of the fixed company header.
const ledgerWidth='(min-width:911px)'
function watchLedger(change:()=>void){
  const media=window.matchMedia(ledgerWidth)
  media.addEventListener('change',change)
  return ()=>media.removeEventListener('change',change)
}
const wideLedger=()=>window.matchMedia(ledgerWidth).matches

export function Corporation({entry}:{entry:keyof typeof entryPoints}){
  const g=useGame(), {ask,play,toast,open,back}=useUI()
  const b=useMemo(()=>business(g),[g])
  const week=turn(g),editable=canRun(g)
  const [page,show]=useState<Page>(entryPoints[entry])
  const wide=useSyncExternalStore(watchLedger,wideLedger)
  const topHint=wide&&(page==='campus'||page==='fab'||page==='cell'||page==='phone')
  const f=useMemo(()=>estimatedIndustry(g),[g])
  const [pick,select]=useState<Sku>(()=>{
    const first=b.projects[0]?.id??'mint'
    if(entry!=='orders')return first
    const notice=dispatchNotice(g)
    return f.lines.find(l=>l.deal.fine)?.record.id??notice?.visits[0]?.id??notice?.soon[0]?.id??first
  })
  const body=useRef<HTMLDivElement>(null)
  const forecast=useMemo(()=>bankAtClose(g),[g])
  const cost=payroll(g)
  const [mark,setMark]=useState<Mark>()
  const [notes,setNotes]=useState<Workpad>({week})
  const pad=notes.week===week?notes:{week}
  const stash=(part:Partial<Workpad>)=>setNotes(last=>({...(last.week===week?last:{week}),...part}))
  function go(tab:Page,id?:Sku,stamp?:Mark){
    setMark(stamp)
    show(tab)
    if(id)select(id)
    if(body.current)body.current.scrollTop=0
    if(tab==='teams'&&id)requestAnimationFrame(()=>body.current?.querySelector('.v-dispatch-area')?.scrollIntoView({block:'start'}))
  }
  function act(d:Decision,options:RequestOptions={}){
    const q=boardQuote(g,d)
    if(q.reason){toast(q.reason);return}
    const net=bankAtClose(q.next)
    function run(){
      play(q.next)
      if(d.kind!=='ipo')toast(q.title)
      options.then?.()
    }
    if(!q.points&&!options.confirm&&net>=0){run();return}
    const payment=q.cost?'一次支出 '+money(q.cost)+'。':q.raised?'融资到账 '+money(q.raised)+'，不计入产品营收。':''
    const point=q.points<0?'归还一次公司事务。':q.points?'用掉 '+q.points+' 次公司事务。':''
    const caution=net<0?' 预计余额为负，请尽快调整。':''
    ask({title:q.title,body:(options.detail??'')+payment+point+'调整后可用 '+money(q.amount)+'，每周固定支出 '+money(payroll(q.next))+'，预计周末余额 '+money(net)+'。'+caution,ok:options.confirm??'确认执行',run})
  }
  const frozen=creditBlocked(g,f)
  function endWeek(){
    if(frozen){go('overview');return}
    const result=runCompanyWeek(g)
    const r=f.closing
    ask({title:'结算第 '+week+' 周',body:'自主业务营收 '+money(r.receipts)+'，扣除各项成本后净额 '+change(r.net)+' 万。原有业务净回款 '+money(f.core.net)+'，分红 '+money(r.dividend)+(r.interest?'，透支费 '+money(r.interest):'')+'。周末余额 '+money(forecast)+'。'+(forecast<0?'余额为负，仍需偿付工资与租金，可缩编或退租。':''),ok:'结算并看反馈',run:()=>{
      play(result)
      go('sales')
    }})
  }
  const Section=pages[page]
  const reminder=!editable?'已结算 · 下周可调整方案':forecast<0?'资金不足，先降低开支或融资':b.after?'本周原有业务净回款 +'+money(f.core.net):
    !g.tapeWeek&&g.week<=10?'流片需预留 '+money(tapeCost(g))+'，未计入预测':'余额含已排日程和自主业务，不含剧情选择'
  return <Firm.Provider value={{g,b,f,editable,week,pick,go,select,act,mark,pad,stash}}>
    <Modal title="公司管理" scene="campus" classes="v-firm" wide aside={<>
      {topHint&&<CompanyHint page={page}/>}
      <div className="v-bar">
        <span>第 {week} 周</span><span><Wallet/>{money(funds(g))}</span>
        {editable&&<span>事务 {leftToDo(g)} / {boardActions(g)}</span>}
        {b.after&&<button onClick={()=>open('save')}><Save/>存档</button>}
      </div>
    </>}>
      {editable&&<nav className="v-nav" aria-label="管理页面">{tabs.map(([id,label,Icon])=>
        <button key={id} aria-pressed={page===id||id==='overview'&&(page==='cell'||page==='phone')||id==='outlook'&&page==='review'||id==='sales'&&(page==='clients'||page==='orders'||page==='spot')} onClick={()=>go(id)}><Icon/>{label}</button>)}</nav>}
      {/* Week settlement runs while its confirmation hides this scroller.
          A fresh week must start at its receipt, even if the previous week
          was scrolled far down to a chart. Preserve the pane within a week. */}
      <div key={week} ref={body} className="scroll v-body" data-coach-topic={page==='overview'&&b.after?b.after.goals?.active?'promise':'future':courses[page]}>{!topHint&&<CompanyHint page={page}/>}<Section/></div>
      <div className="v-bottom">
        <div><span>每周固定 {money(cost)}</span><small>{reminder}</small></div>
        {editable&&<Value caption="预计周末余额" highlight={forecast<0?'bad':'good'}>{money(forecast)}</Value>}
        {b.after?<button className="primary" onClick={endWeek}>{frozen?'处理透支':'推进第 '+week+' 周'}<ArrowRight/></button>:
          <button className="soft" onClick={back}>{editable?'完成管理':'返回周报'}<ChevronRight/></button>}
      </div>
    </Modal>
  </Firm.Provider>
}
