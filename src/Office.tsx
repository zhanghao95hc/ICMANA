import {SeatCounts,RoomNotes} from './StaffEstimate.tsx'
import {lampMemory,lampNames,lampReady,lampStatus,lampTalk} from './lampStories.ts'
import { FeatureHint } from './Coach.tsx'
import {exhibitAt,exhibitInfo,exhibitText,placedCase} from './exhibit.ts'
import {nearTrainees, specialties, trackEffect, trackTitle, trainingDiscount} from './careers.ts'
import {Award, GraduationCap} from 'lucide-react'
import {stateOf} from './workplace.ts'
import { chats, chatStatus, conversations, listen, teamLabel } from './neighbours.ts'
import { buildingGift, condition, currentFloor, desks, furnishings, preferences, rapport, square, storage } from './workplace.ts'
import {useEffect,useState} from 'react'
import {ArrowLeft,ArrowLeftRight,ArrowRight,Building2,Camera,Check,ChevronRight,CircleDollarSign,Clock3,Factory,FlaskConical,History,House,Landmark,LockKeyhole,Mail,MailOpen,MapPin,Megaphone,Mic2,Newspaper,NotebookText,PanelTopOpen,Pin,Presentation,TreePine,UserPlus,Users} from 'lucide-react'
import {styledArt} from './wardrobe.ts'
import {buildings, campaigns, cast, has, isFeatured, leads, people, makeArt, pad, profiles, signed, staffIds} from './model.ts'
import type {Artwork, Building, Campaign, Game, Lead, Staff, Town} from './model.ts'
import {activeRiver, basePay, baseWages, commuteGrant, built, capacity, channels, dueWeek, employed, entRent, expectedIncome, fatigued, followupTone, hired, localSkills, locations, lodgings, onBoard, projection, remaining, senior, staff, stationed, tasks, townArt, townName, wage} from './enterprise.ts'
import {describeDirective, manage, noteKeys, noteLock, officeQuote, unread, viewRoom} from './management.ts'
import type {Directive, LetterKey} from './management.ts'
import {noteTitles} from './officeStories.ts'
import {forecastCash, payroll} from './rules.ts'
import {Backdrop, Face, IconButton, Modal, useGame, useUI} from './ui.tsx'

export const companyPages=['office','recruit','media','mail'] as const
export type OfficePage=typeof companyPages[number]
const offices={office:{name:'空间建设',icon:Building2},recruit:{name:'员工招聘',icon:UserPlus},media:{name:'品牌宣发',icon:Megaphone},mail:{name:'员工来信',icon:Mail}}
const roomIcons={annex:PanelTopOpen,garden:TreePine,chamber:FlaskConical,studio:Camera,branch:Landmark,fieldlab:FlaskConical,loft:House,workshop:Factory}
const channelIcons={journal:Newspaper,release:Mic2,fair:Presentation,roadshow:Megaphone}
const roomSummaries={
  annex:'总部扩建 · 新增 2 席',garden:'团队休息 · 每周士气 +5',chamber:'验证、良率与封装认证',studio:'宣发降本 · 开放发布会',
  branch:'新办公室 · 2 席与 1 次事务',fieldlab:'驻场测试 · 每周推进',loft:'异地住宿与调动补贴',workshop:'车间扩建 · 新增 1 席'
}
const senders:Record<LetterKey,Staff>={du:'du',cheng:'cheng',gao:'gao',su:'su',chi:'chi',tao:'tao','chi-field':'chi','tao-field':'tao',pair:'du'}
const envelopes:Record<LetterKey,string>={
  chi:'“先别开箱。雾还在里面。”',tao:'“有个问题想问你。可以开机吗？”',
  du:'“报销单上的票，少填了一张。”',cheng:'“你说，有什么办法能让这碗面凉得慢点？”',
  gao:'“知道我第一次画版图，漏了什么吗？”',su:'“谁吃了茶水间的最后一个饭团？”',
  'chi-field':'“有一粒白色的东西，昨天还不在这儿。”','tao-field':'“明天以后，这扇铁门就关上了。”',pair:'“最后一趟了。这次，我们想一起走。”'
}
const towns:Town[]=['bay','river']
const other=(town:Town):Town=>town==='bay'?'river':'bay'
const count=(g:Game,t:Town)=>stationed(g,t).length+' / '+capacity(g,t)
const full=(g:Game,t:Town)=>stationed(g,t).length>=capacity(g,t)
const staffCover=(s:Staff):Artwork=>`${s}-cover`
const labelOf=(g:Game,d:Directive)=>{
  switch(d.kind){
    case 'build':return d.id==='branch'?'开设栖川分部':d.id==='annex'?'打通隔壁':'建设'+locations[d.id].name
    case 'leave':return d.id==='branch'?'退租分部':d.id==='annex'?'缩回原址':'撤出设施'
    case 'post':return hired(g,d.id)?'调至'+townName[d.town]:(g.company.alumni[d.id]?'返聘':'录用')+profiles[d.id].name
    case 'appoint':return '任命'+trackTitle(d.track)
    case 'release':return '解除合约'
    case 'media':return '投放'+channels[d.id].name
    case 'note':return '拆开来信'
    case 'holiday':return '共度假日'
  }
}
type Book=(d:Directive)=>void
type Switch=(id:OfficePage)=>void
function Overview({done}:{done:()=>void}){
  const g=useGame(),f=forecastCash(g)
  return <div className="scroll finance">
    <div className="account-summary">
      <div><small>本周固定开支</small><b>{payroll(g)} 万</b></div>
      <div><small>预计周末余额</small><b className={f.amount<0?'bad':'good'}>{f.amount} 万</b></div>
    </div>
    <RoomNotes/>
    <dl>
      <div><dt>创始团队与日常开支</dt><dd>−{g.ledger?16:12} 万</dd></div>
      {has(g,'hire')&&<div><dt>原有工程师</dt><dd>−4 万</dd></div>}
      {employed(g).map(id=><div key={id}><dt>{profiles[id].name}　·　{townName[g.company.team[id]!.town]}</dt><dd>−{basePay(g,id)} 万</dd></div>)}
      {commuteGrant(g)>0&&<div><dt>错峰班车 · 通勤补贴</dt><dd className="good">+{commuteGrant(g)} 万</dd></div>}
      {lodgings(g)>0&&<div><dt>异地住宿</dt><dd>−{lodgings(g)} 万</dd></div>}
      {g.company.built.filter(id=>locations[id].rent).map(id=><div key={id}><dt>{locations[id].name}</dt><dd>−{locations[id].rent} 万</dd></div>)}
      {f.venture&&<>
        <div><dt>部门工资与排班</dt><dd>−{f.venture.wages} 万</dd></div>
        <div><dt>园区楼层租金</dt><dd>−{f.venture.rent} 万</dd></div>
        {f.venture.filing>0&&<div><dt>上市披露费</dt><dd>−{f.venture.filing} 万</dd></div>}
        <div><dt>自主项目回款</dt><dd className="good">+{f.venture.receipts} 万</dd></div>
        <div><dt>制造、研发、渠道与赔付等</dt><dd>−{f.venture.direct} 万</dd></div>
        {f.venture.dividend>0&&<div><dt>股东分红</dt><dd>−{f.venture.dividend} 万</dd></div>}
      </>}
      {f.focus!==0&&<div><dt>专员工位产出</dt><dd className={f.focus>0?'good':'bad'}>{signed(f.focus)} 万</dd></div>}
      <div><dt>签约服务费</dt><dd className="good">+{f.income} 万</dd></div>
      <div><dt>按计划出货 {f.ships} 批{g.ledger?' · 含到期尾款':''}</dt><dd className="good">+{f.sales} 万</dd></div>
      {!!f.service&&<div><dt>旧单及售后服务</dt><dd className="good">+{f.service} 万</dd></div>}
      {!!f.fair&&<div><dt>港口灯会合作费</dt><dd className="good">+{f.fair} 万</dd></div>}
      {!!f.observation&&<div><dt>群岛观测服务费</dt><dd className="good">+{f.observation} 万</dd></div>}
    </dl>
    <p>周末余额已计入当前日程、订单、到期宣发与固定开支，未计入待选剧情和流片费。招聘与建设本周生效。</p>
    <button className="soft" onClick={done}>返回办公室</button>
  </div>
}
function Quote({d,book,extra}:{d:Directive,book:Book,extra?:React.ReactNode}){
  const g=useGame()
  const q=officeQuote(g,d)
  const after=q.next-q.current
  return <footer className="business-quote">
    <div className="quote-numbers">
      <div><small>{d.kind==='post'?hired(g,d.id)?'调动费用':'入职费用':d.kind==='leave'?'撤出费用':d.kind==='media'?'本次投放':'一次投入'}</small><b>{q.price} 万</b></div>
      <div><small>支付后余额</small><b className={q.balance<0?'bad':''}>{q.balance} 万</b></div>
      <div><small>每周固定开支</small><b>{q.current} {after!==0&&<>→ <em className={after>0?'accent':'good'}>{q.next}</em> </>}万</b></div>
      <div><small>预计周末余额</small><b className={q.net<0?'bad':'good'}>{q.net} 万</b></div>
    </div>
    <div className="quote-actions">{extra}<button className="primary" onClick={()=>book(d)} disabled={!!q.reason} aria-label={labelOf(g,d)}>{q.reason||labelOf(g,d)}{!q.reason&&<ArrowRight/>}</button></div>
  </footer>
}
function Confirmation({d,accept,no}:{d:Directive,accept:()=>void,no:()=>void}){
  const g=useGame()
  const q=officeQuote(g,d)
  let explanation=''
  if(d.kind==='build')explanation=locations[d.id].desc+' 撤出不退还一次投入。'
  if(d.kind==='post')explanation=localSkills[d.id][d.town]+'。'+(d.town==='river'&&!built(g,'loft')?'周开支含 1 万异地住宿费。':'')+(hired(g,d.id)?'保留经验，本周无法再次调动。':'入职当周开始发薪。')
  if(d.kind==='appoint')explanation=trackEffect(d.id,d.track)+' 当周起基本周薪增加 1 万。每个人只能选一个方向，调动和返聘均保留。'
  if(d.kind==='release')explanation='补付两周基本薪资。即刻腾出工位并停止技能加成，下周可返聘并保留经验。已建立的关系会保留。'
  if(d.kind==='leave')explanation='本周起停止租金与设施效果，初始投入不返还。'+(d.id==='annex'||d.id==='workshop'?'缩小空间会恢复该地推荐布局，另购家具放回仓库。':'')
  if(d.kind==='media'){
    const m=projection(g,d.id,d.face)
    explanation='预计知名度 +'+m.reach+'。第 '+dueWeek(m)+' 周末签约 '+m.leads+' 批、服务费 '+expectedIncome(m).fee+' 万，供货后另外回款。'
  }
  return <Modal dismiss={no} title={labelOf(g,d)} classes="compact business-confirm">
    <div className="scroll">
      <h3>{describeDirective(g,d)}</h3><p>{explanation}</p>
      {d.kind==='post'&&<SeatCounts id={d.id} town={d.town}/>}
      <dl>
        <div><dt>当场支付</dt><dd>{q.price} 万 · 余 {q.balance} 万</dd></div>
        <div><dt>固定支出</dt><dd>{q.current} → {q.next} 万 / 周</dd></div>
        <div><dt>公司事务</dt><dd>占 1 次 · 不占日程</dd></div>
        <div><dt>按当前计划预估</dt><dd className={q.net<0?'bad':'good'}>周末余 {q.net} 万</dd></div>
      </dl>
      <small className={q.net<0?'bad':'muted'}>{q.net<0?'预计有资金缺口，请留意周转风险。':'已计当前日程与预计回款，未计剧情选择和流片费。'}</small>
    </div>
    <div className="end-actions"><button className="soft" onClick={no}>取消</button><button className="primary" disabled={!!q.reason} onClick={accept}><Check/>{q.reason||'确认'+(d.kind==='appoint'?'任命':d.kind==='post'?(hired(g,d.id)?'调动':'录用'):d.kind==='release'?'解约':d.kind==='leave'?'撤出':d.kind==='media'?'投放':'建设')}</button></div>
  </Modal>
}
function TownSwitch({town,choose}:{town:Town,choose:(t:Town)=>void}){
  const g=useGame()
  return <div className="town-pills">{towns.map(t=><button key={t} aria-pressed={town===t} onClick={()=>choose(t)}>{townName[t]}<small>{t==='river'&&!built(g,'branch')?'未开设':count(g,t)+' 席'}</small></button>)}</div>
}

function Premises({book,change}:{book:Book,change:Switch}){
  const g=useGame()
  const {play,close,toast}=useUI()
  const [town,setTown]=useState<Town>(g.company.town)
  const [id,choose]=useState<Building>(g.company.town==='river'?'branch':'annex')
  const l=locations[id]
  const owned=built(g,id)
  const gift=buildingGift(id)
  const preview:Directive={kind:owned?'leave':'build',id}
  const space=(t:Town)=>{setTown(t);choose(t==='bay'?'annex':'branch')}
  function enter(key:Building|'office'){
    play(viewRoom(g,key))
    close()
    toast('当前办公地点 · '+(key==='office'?'临津总部':key==='branch'?'栖川分部':locations[key].name))
  }
  return <>
    <Backdrop art={id}/>
    <div className="business-page premises-page">
      <div className="business-list">
        <TownSwitch town={town} choose={space}/>
        <div className="scroll roster-list">
          {buildings.filter(k=>locations[k].town===town).map(k=>{
            const b=locations[k],Icon=roomIcons[k]
            return <button key={k} aria-pressed={k===id} onClick={()=>choose(k)} className="business-row">
              <Icon/><span><strong>{b.name}</strong><small>{roomSummaries[k]}</small></span>
              <em>{built(g,k)?<><Check/>使用中</>:<>{b.cost}<small> 万</small></>}</em>
            </button>
          })}
        </div>
        <div className="business-left-foot"><button onClick={()=>enter('office')}><Pin/>回临津原址</button>
          <button onClick={()=>change('recruit')}>安排人员<ChevronRight/></button></div>
      </div>
      <article className="business-detail" key={id}>
        <div className="detail-eyebrow"><MapPin/>{townName[town]}　/　{owned?'已建成':id==='branch'?'分部选址':'空间预览'}</div>
        <h2>{id==='branch'?'江畔厂房':l.name}</h2>
        {!g.company.built.length&&<FeatureHint id="premises" topic="hire" title="先比较租金" text="扩建会占事务。选一个地点，核对新增工位和每周费用再决定。"/>}
        <p className="detail-narr">{l.flavor}</p>
        <div className="detail-data"><strong>租金 {l.rent} 万 / 周</strong><span>{l.desc}</span></div>
        {gift&&<div className="detail-data"><strong>{currentFloor(g.company,town).owned[gift]?'已获赠':'首次建设赠送'}</strong><span>{furnishings[gift].name} · {furnishings[gift].info.split('。').slice(1).join('。')}</span></div>}
        {owned&&town==='river'&&['workshop','fieldlab'].includes(id)&&!activeRiver(g)&&<small className="accent">暂无驻场员工，设施暂停产出，仍需支付租金。</small>}
      </article>
    </div>
    {owned?<footer className="business-quote">
      <div className="current-contract"><b>租金 {l.rent} 万 / 周</b><small>撤出不返还初始投入 · {officeQuote(g,preview).reason||'本周可撤出，消耗 1 次事务'}</small></div>
      <div className="quote-actions">
        <button className="quiet" disabled={!!officeQuote(g,preview).reason} onClick={()=>book(preview)}>{labelOf(g,preview)}</button>
        <button className="primary" onClick={()=>enter(id)}><Pin/>{townArt(g)===id?'返回该空间':'前往该办公室'}</button>
      </div></footer>:<Quote d={preview} book={book}/>}
  </>
}

function Talent({id,book}:{id:Staff,book:Book}){
  const g=useGame()
  const s=specialties[id],chosen=g.company.appointments?.[id]
  if(chosen)return <div className="career-detail"><b><Award/>第 {chosen.week} 周任命 · {chosen.track==='mentor'?'团队导师':s.name}</b>
    <p>{trackEffect(id,chosen.track)}</p>
    {chosen.track==='mentor'&&hired(g,id)&&<small>带教范围内　{nearTrainees(g,id).join('、')||'暂无同事，可调整工位'}</small>}</div>
  if(!senior(g,id))return null
  const nearby=nearTrainees(g,id),mood=stateOf(g.company,id)
  return <section className="talent">
    <h3>职业发展 <span>心情 {mood} · {trainingDiscount(g,id)?'已省 8 万':'达到 80 可省 8 万'}</span></h3>
    <p>任选其一，也可维持原职。任命占 1 次事务，周薪 +1 万。</p>
    <div>{(['expert','mentor'] as const).map(track=>{
      const d:Directive={kind:'appoint',id,track},q=officeQuote(g,d)
      return <button key={track} onClick={()=>book(d)} disabled={!!q.reason} aria-label={labelOf(g,d)}>
        <b>{track==='mentor'?<GraduationCap/>:<Award/>}{trackTitle(track)} <em>{q.price} 万</em></b>
        <span>{track==='expert'?s.name+' · ':''}{trackEffect(id,track)}</span>
        <small>{q.reason||(track==='mentor'?'邻座 · '+(nearby.join('、')||'暂无，可调座'):'查看预算与任命条款')}<ChevronRight/></small>
      </button>
    })}</div>
  </section>
}

function Recruitment({book,change}:{book:Book,change:Switch}){
  const g=useGame()
  const {chosen,library,recruitDesk}=useUI()
  const initial=(chosen==='chi'||chosen==='tao')&&(!recruitDesk||!hired(g,chosen))?chosen:staffIds.find(s=>!hired(g,s))??'chi'
  const firstCity=(s:Staff):Town=>{
    const p=g.company.team[s]
    if(p)return p.town
    return full(g,g.company.town)&&!full(g,other(g.company.town))?other(g.company.town):g.company.town
  }
  const [id,pick]=useState<Staff>(initial)
  const [town,setTown]=useState<Town>(firstCity(initial))
  const [requested,request]=useState<Partial<Record<Town,number>>>({[g.company.town]:recruitDesk})
  const contract=g.company.team[id],posting=contract?.town
  const who=profiles[id],job=staff[id],pay=basePay(g,id)
  const history=g.company.alumni[id]
  const tenure=contract?.experience??history?.experience??0
  const end:Directive={kind:'release',id}
  const same=posting===town
  const options=town==='river'&&!built(g,'branch')?[]:desks(currentFloor(g.company,town)).filter(p=>!p.owner)
  const dest=options.find(p=>p.id===requested[town])??options[0]
  const assign:Directive={kind:'post',id,town,desk:dest?.id}
  const metrics=same?condition(g.company,id):officeQuote(g,assign).seat
  const to=other(town)
  const away=town==='river'&&!built(g,'loft')
  const switchId=(k:Staff)=>{pick(k);setTown(firstCity(k))}
  const display=isFeatured(id)?styledArt(library,id):staffCover(id)
  return <>
    <Backdrop art={display}/>
    <div className="business-page recruit-page">
      <div className="business-list">
        <div className="business-list-caption"><b>招聘名册</b><span>在职 {employed(g).length} 人　/　周薪</span></div>
        <div className="scroll roster-list">
          {staffIds.map(k=>{
            const f=profiles[k],post=g.company.team[k]
            return <button key={k} aria-pressed={id===k} onClick={()=>switchId(k)} className="business-row" aria-label={'查看'+f.name+'简历'}>
              <Face id={k}/><span><strong>{f.name}{post&&<i>{post.town==='bay'?'临津':'栖川'}</i>}</strong>
                <small>{g.company.appointments?.[k]?trackTitle(g.company.appointments[k].track)+' · ':senior(g,k)?'可任命 · ':''}{f.role}</small></span>
              <em>{basePay(g,k)}<small> 万</small></em>
            </button>
          })}
        </div>
        <div className="business-left-foot"><span>住宿另计 · 最多 6 席</span><button onClick={()=>change('office')}>扩充工位<ChevronRight/></button></div>
      </div>
      <article className="business-detail employee-file" key={id}>
        <div className="detail-eyebrow"><Users/>{contract?townName[contract.town]+'　·　在职 '+tenure+' 周':history?'曾任职 '+tenure+' 周':'候选人'}　/　{who.role}　{who.age} 岁</div>
        <h2>{who.name}<span>{pay} 万 / 周</span></h2>
        {!employed(g).length&&!contract&&<FeatureHint id="recruit" topic="hire" title="招聘可以暂缓" text="选人、驻地和空位，再核对入职费和每周开支。"/>}
        <p className="detail-narr">“{job.quote}”</p>
        {(same||g.company.appointments?.[id])&&<Talent id={id} book={book}/>}
        <div className="detail-data"><strong>{job.skill}</strong>{job.base}</div>
        <div className="detail-data"><strong>{senior(g,id)||tenure>=4?'转正能力':tenure?'再 '+(4-tenure)+' 周转正':'满 4 周转正'}</strong>{job.grown}</div>
        <TownSwitch town={town} choose={setTown}/>
        <p className="local-benefit">{localSkills[id][town]}<br/><small>周支出 {pay+Number(away)} 万{away?'，含 1 万异地住宿':''}　·　{same?'当前驻地':posting?'调动保留经验':'本周开始发薪'}</small></p>
        <SeatCounts id={id} town={town}/>
        {metrics?.seat&&<div className="seat-offer">
          <div role="group" aria-label="指定工位"><b>工位</b>{same?<span>{square(metrics.seat)}</span>:options.map(p=>
            <button key={p.id} aria-label={'选择工位'+square(p)} aria-pressed={dest?.id===p.id} onClick={()=>request({...requested,[town]:p.id})}>{square(p)}</button>
          )}</div>
          <p><span>{preferences[id].name}</span>　舒适 {metrics.comfort}　专注 {metrics.focus}　<span className={metrics.bonus<0?'bad':metrics.bonus>0?'good':''}>产出 {signed(metrics.bonus)} 万 / 周</span></p>
        </div>}
      </article>
    </div>
    {same?<footer className="business-quote">
      <div className="current-contract"><b>{townName[town]}　·　{wage(g,id)} 万 / 周</b>
        <small>{officeQuote(g,end).reason||'解约需补付 '+pay*2+' 万，保留经验与任命'}</small></div>
      <div className="quote-actions">
        <button className="quiet" disabled={!!officeQuote(g,end).reason} onClick={()=>book(end)}>解除合约</button>
        <button className="primary" onClick={()=>setTown(to)}><ArrowLeftRight/>调动预览</button>
      </div>
    </footer>:<Quote d={assign} book={book} extra={contract?<button className="quiet" onClick={()=>setTown(contract.town)}>取消调动</button>:full(g,town)?<button className="quiet" onClick={()=>change('office')}>空间建设</button>:undefined}/>}
  </>
}

function MediaDesk({book,history}:{book:Book,history:()=>void}){
  const g=useGame()
  const {chosen,open}=useUI()
  const [k,select]=useState<Campaign>(built(g,'studio')?'release':'journal')
  const [face,appoint]=useState<Lead>(onBoard(g,chosen)?chosen:'shen')
  const m=projection(g,k,face)
  const plan:Directive={kind:'media',id:k,face}
  const stageArt:Record<Campaign,Artwork|'roadshow'>={journal:built(g,'studio')?'studio':'night',release:'premiere',fair:'city',roadshow:'roadshow'}
  const featured=k==='release'&&built(g,'studio')
  const c=g.company
  return <>
    <Backdrop art={featured?makeArt(face,'gala'):stageArt[k]}/>
    <div className="business-page media-page">
      <div className="business-list">
        <div className="business-list-caption"><b>{followupTone(g)}</b><span>知名度　{c.brand} / 100</span></div>
        <div className="scroll roster-list">
          {campaigns.map(id=>{
            const item=channels[id],Icon=channelIcons[id],forecast=projection(g,id,face)
            return <button key={id} aria-pressed={k===id} onClick={()=>select(id)} className="business-row"><Icon/>
              <span><strong>{item.name}</strong><small>{item.delay} 周后签约 · 意向 {forecast.leads} 批</small></span>
              <em>{forecast.cost}<small> 万</small></em></button>
          })}
        </div>
        <div className="business-left-foot"><span>待签 {c.media.filter(v=>v.orders===undefined).length} 笔</span><button onClick={history}><History/>投放记录</button></div>
      </div>
      <article className="business-detail pitch-file" key={k}>
        <div className="detail-eyebrow"><MapPin/>{m.city==='river'?'栖川':'临津'}　/　每周一场　·　第 {dueWeek(m)} 周末签约</div>
        <h2>{channels[k].name}</h2>
        {!c.media.length&&<FeatureHint id="media" topic="media" title="投放后等签约" text="先付投放费，签约周才有回款和订单。一次投放占一次公司事务。"/>}
        <p className="detail-narr">{channels[k].detail}</p>
        <div className="campaign-facts">
          <span>知名度 <b>+{m.reach}</b></span><span>{g.tapeWeek?'新订单':'预订量'} <b>{m.leads} 批</b></span><span>服务费 <b>+{expectedIncome(m).fee} 万</b></span>
        </div>
        <button className="pitch-exhibit" aria-label="查看样片展柜" onClick={()=>open(m.city==='bay'?'showroom-bay':'showroom-river')}>
          <span>样片展柜　{placedCase(g,m.city)?exhibitInfo[exhibitAt(g,m.city)].name:'未摆放'}</span>
          <small>{placedCase(g,m.city)?exhibitText(g,exhibitAt(g,m.city)):'可陈列在'+townName[m.city]+'，增加投放收益'}</small><ChevronRight/>
        </button>
        <p className="pitch-message">{fatigued(g,k)?'连续使用同一渠道，常规知名度和意向分别降低 45% 和约 28%。展品与首席另计。':'口碑、品牌知名度、主讲人亲密度与团队共同影响签约量。'}</p>
        <div className="spokesperson">{leads.filter(p=>onBoard(g,p)).map(p=><button key={p} aria-label={'主讲人'+cast[p].name} aria-pressed={p===face} onClick={()=>appoint(p)}><Face id={p}/></button>)}
          <small>主讲　{cast[face].name}<br/>亲密 {g.bond[face]} {g.bond[face]<100&&'→ '+Math.min(100,g.bond[face]+4)}</small>
        </div>
      </article>
    </div>
    <Quote d={plan} book={book}/>
  </>
}
function MediaHistory(){
  const g=useGame()
  const media=g.company.media
  return <div className="scroll media-history">
    <div className="hint">流片前签约的订单会暂存，流片时加入首单。服务费在签约周到账，货款按交付批次另算。</div>
    {!media.length&&<p>尚未投放。每周最多选择一个渠道。</p>}
    {[...media].reverse().map(m=><article key={m.week}>
      <strong>第 {m.week} 周 · {channels[m.kind].name}</strong><small>{m.city==='bay'?'临津':'栖川'} · {cast[m.face].name}　支出 {m.cost} 万　知名度 +{m.reach}</small>
      <p className={m.orders===undefined?'accent':'good'}>第 {dueWeek(m)} 周末{m.orders===undefined?'待签约':'已签约'} {m.leads} 批　·　服务费 {expectedIncome(m).fee} 万</p>
    </article>)}
  </div>
}

function Postbox({book}:{book:Book}){
  const g=useGame()
  const {open,staffLetter}=useUI()
  const available=unread(g),stories=conversations(g).length+lampReady(g).length
  const [k,read]=useState<LetterKey>((staffLetter!==undefined?noteKeys[staffLetter]:undefined)??available[0]??noteKeys.find(id=>hired(g,senders[id]))??'chi')
  const c=g.company
  const id=senders[k],pair=k==='pair'
  const why=noteLock(g,k)
  const sender=pair?'杜若与程屿':profiles[id].name
  const readBefore=c.mail.includes(k)
  return <>
    <Backdrop art={pair?'train':staffCover(id)}/>
    <div className="business-page mail-page">
      <div className="business-list">
        <div className="business-list-caption"><b>员工来信</b><span>{available.length} 封未读</span></div>
        <div className="scroll roster-list">
          {[...noteKeys].sort((a,b)=>Number(!available.includes(a))-Number(!available.includes(b))).map(v=>{
            const arrived=available.includes(v),seen=c.mail.includes(v)
            const Icon=arrived?Mail:seen?MailOpen:LockKeyhole
            return <button className={'business-row '+(arrived?'mail-arrived':'')} key={v} aria-pressed={k===v} onClick={()=>read(v)}><Icon/>
              <span><strong>{noteTitles[v]}</strong><small>{v==='pair'?'杜若与程屿':profiles[senders[v]].name} · {seen?'已读':arrived?'未读':'未送达'}</small></span>
              <ChevronRight/>
            </button>
          })}
        </div>
        <div className="business-left-foot"><span>已读 {c.mail.length} / {noteKeys.length}</span><button onClick={()=>open('deskmates')}>同桌故事 {stories?stories+' 段':''}<ChevronRight/></button></div>
      </div>
      <article className="business-detail post-file" key={k}>
        <div className="detail-eyebrow"><Mail/>{sender}　/　{readBefore?'已拆阅':why?'尚未寄出':'新来信'}</div>
        <h2>{noteTitles[k]}</h2>
        <p className="detail-narr">{readBefore&&pair?has(g,'carriage')?'两张票并在一起，明天可以晚一点起。':'两人交换了旧车票，约好明年再来。':envelopes[k]}</p>
        {pair&&<div className="detail-data"><strong>默契 {Math.min(c.connection,6)} / 6</strong>两人同时在职，相距三格内且无遮挡每周 +3，同城 +2，异地 +1。</div>}
        {why&&!readBefore&&<div className="detail-data"><strong>送达条件</strong>{why}</div>}
      </article>
    </div>
    <footer className="business-quote">
      <div className="current-contract"><b>阅读不占事务或日程</b><small>你的回信会影响他们的故事。</small></div>
      <div className="quote-actions">
        {readBefore?<button className="soft" onClick={()=>open('history')}><NotebookText/>查阅阅读记录</button>:<button className="primary" disabled={!!why} onClick={()=>book({kind:'note',id:k})}><MailOpen/>{why?'等待来信':'拆开来信'}</button>}
      </div>
    </footer>
  </>
}


export function Office({page}:{page:OfficePage}){
  const g=useGame()
  const {play,back,close,toast,open}=useUI()
  const [tab,change]=useState(page)
  const [pending,confirm]=useState<Directive>()
  const [sheet,show]=useState<'finance'|'history'>()
  const available=unread(g)
  const nested=!!(pending||sheet)
  function dismiss(){show(undefined);confirm(undefined)}
  function commit(d:Directive){
    const next=manage(g,d)
    if(next===g){toast(officeQuote(g,d).reason||'当前无法执行');return}
    dismiss();play(next)
    if(next.phase==='read')close()
    else {
      if(d.kind==='build'){
        if(d.id==='annex'||d.id==='workshop'){close();toast('办公室已扩建，可安排新工位');return}
        const gift=buildingGift(d.id)
        const message=gift&&!currentFloor(g.company,locations[d.id].town).owned[gift]?' · '+furnishings[gift].name+(storage(currentFloor(next.company),gift)>0?'已放入仓库':'已摆放到办公室'):''
        toast(locations[d.id].name+'已投入使用'+message)
      }else toast(describeDirective(g,d)+' · 已完成')
    }
  }
  function book(d:Directive){
    if(d.kind==='note')commit(d)
    else confirm(d)
  }
  useEffect(()=>{
    if(!nested)return
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopImmediatePropagation();dismiss()}}
    window.addEventListener('keydown',escape,true)
    return ()=>window.removeEventListener('keydown',escape,true)
  },[nested])
  return <>
    <section className="screen business-screen" aria-label="公司事务" data-coach-topic={tab==='media'?'media':tab==='mail'?'moments':'hire'} inert={nested}>
      <header className="business-bar">
        <IconButton label="返回工作室" onClick={back}><ArrowLeft/></IconButton>
        <div className="business-week">第 {pad(g.week)} 周</div>
        <nav>{companyPages.map(id=>{
          const {name,icon:Icon}=offices[id]
          return <button key={id} aria-pressed={tab===id} onClick={()=>change(id)}><Icon/>{name}{id==='mail'&&available.length>0&&<i>{available.length}</i>}</button>
        })}</nav>
        <button className="desk-finance" aria-label="收支明细" onClick={()=>show('finance')}>
          <CircleDollarSign/><span>{g.cash} 万 <small>固定 {payroll(g)} 万 / 周</small></span><ChevronRight/>
        </button>
        <div className="desk-weekly"><Clock3/>事务 {remaining(g)} / {tasks(g)}</div>
      </header>
      {tab==='office'?<Premises book={book} change={change}/>:tab==='recruit'?<Recruitment book={book} change={change}/>:tab==='media'?<MediaDesk book={book} history={()=>show('history')}/>:<Postbox book={book}/>}
      <div className="company-hint"><button className="bulk-join" onClick={()=>open('staffing')}><UserPlus/>批量扩招与园区扩建<ChevronRight/></button><span>公司事务与日程分开计算。</span>
        <button onClick={()=>show('finance')}>专员薪资 {baseWages(g)}　·　新租金 {entRent(g)}　·　住宿 {lodgings(g)} 万 / 周 <ChevronRight/></button></div>
    </section>
    {pending&&<Confirmation d={pending} no={dismiss} accept={()=>commit(pending)}/>}
    {sheet&&<Modal title={sheet==='finance'?'收支明细':'投放记录'} dismiss={dismiss} scene="budget" classes="business-accounts">
      {sheet==='finance'?<Overview done={dismiss}/>:<MediaHistory/>}
    </Modal>}
  </>
}


export function Deskmates(){
  const g=useGame(),{play,close}=useUI()
  const ids=chats.map((_,i)=>i).sort((a,b)=>Number(!!chatStatus(g,a))-Number(!!chatStatus(g,b)))
  const collected=has(g,'collection-waferLamp')
  return <Modal title="同桌故事" wide scene="badge" classes="deskmates" aside={<small className="muted">已读 {ids.filter(i=>chatStatus(g,i)==='已听过').length+people.filter(p=>lampMemory(g,p)).length} / {chats.length+(collected?4:0)}</small>}>
    <div className="scroll">
      {collected&&<section className="lamp-stories">
        <h3>灯下小事</h3>
        <p className="hint">把仓库里的晶圆留影灯摆到合伙人的座椅三格内，就能听她讲一件小事。每人一次，不占日程或事务。</p>
        <div className="neighbour-table">{people.map(id=>{
          const why=lampStatus(g,id)
          return <button key={id} disabled={!!why} onClick={()=>{play(lampTalk(g,id));close()}}>
            <Face id={id}/>
            <span><strong>{lampNames[id]}</strong><small>{profiles[id].name}　{lampMemory(g,id)}</small></span>
            <small>{why||'听她讲'}</small>
          </button>
        })}</div>
      </section>}
      <p className="hint">安排两人同城，相距三格以内。关系达到 33 后，可以听见他们的对话。阅读不占事务，选择只结算一次。</p>
      <div className="neighbour-table">{ids.map(i=>{
        const pair=chats[i],why=chatStatus(g,i)
        return <button key={i} disabled={!!why} onClick={()=>{play(listen(g,i));close()}}>
          <span><strong>{pair.title}</strong><small>{teamLabel(i)}　·　关系 {rapport(g.company,pair.a,pair.b)}</small></span>
          <small>{why||'听一听'}</small>
        </button>
      })}</div>
    </div>
    <div className="next-row"><button className="soft" onClick={close}>回办公室安排工位<ChevronRight/></button></div>
  </Modal>
}

