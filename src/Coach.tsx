import {useId,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowRight,BookOpen,Check,ChevronRight,CircleHelp,Compass,Factory,House,LineChart,RotateCcw,X} from 'lucide-react'
import {currentAdvice,readingAdvice} from './coach.ts'
import {comparePlan} from './agenda.ts'
import {stockForSale} from './coast.ts'
import type {Advice} from './coach.ts'
import {lessons,lessonLink,shelves,topics} from './lessons.ts'
import type {Topic} from './lessons.ts'
import {shouldTeach,silenceTip,standardTeaching,teachingModes} from './tutorialSettings.ts'
import type {Notice} from './tutorialSettings.ts'
import {coast,pad} from './model.ts'
import {licenseWindow} from './rules.ts'
import {turn} from './venture.ts'
import {Modal,useGame,useUI} from './ui.tsx'

export function ChipMark(){
  return <svg className="coach-chip" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" aria-hidden="true">
    <path d="M14 4v5m8-5v5m8-5v5M14 35v5m8-5v5m8-5v5M4 14h5m-5 8h5m-5 8h5m26-16h5m-5 8h5m-5 8h5" strokeWidth="2.6"/>
    <path d="M13 8h18l5 5v18l-5 5H13l-5-5V13Z" fill="#17324a"/>
    <path d="M13 15a2 2 0 0 1 2-2h14l2 2v14l-2 2H15l-2-2Z" fill="#82e0d4" stroke="#c1f9e7"/>
    <path d="M16 26l3.7-9h.4l3.6 9M17 23.5h5.6M27 17v9" strokeWidth="2.1" stroke="#102741"/>
    <circle cx="35" cy="9" r="4.3" fill="#ffc58d" stroke="#183247"/>
  </svg>
}

export function CoachButton(){
  const {open}=useUI()
  return <button className="coach-open" aria-label="AI 小助手" title="AI 小助手 · 现在该做什么？ (?)" aria-keyshortcuts="?" onClick={()=>open('coach')}>
    <ChipMark/><span>小芯</span>
  </button>
}

function Step({n}:{n:number}){
  return <span className="coach-step" aria-label={'第一周第 '+n+' 步，共 4 步'}>
    {[1,2,3,4].map(k=><i key={k} className={k<=n?'on':''}/>)}{n}/4
  </span>
}

const quickLines:Record<string,string>={
  hello:'点画面读下一句',choose:'新手推荐内湾试点',railContract:'先看认证与交付',coastContract:'记得手动建站',
  cashReset:'回菜单检查能否重排',choiceRisk:'有选项可能透支',
  earlyLicense:'比较授权和士气',licenseChoice:'授权与研发都要达标',archive:'留足资金，准备交接',
  tapeSign:'签字后预留生产费',credit:'周转只有一次机会',firstSlot:'先排电路设计',secondSlot:'再排版图实现',
  firstReady:'核对后推进本周',verify:'记得仿真验证',date:'邀约也占一格',evening:'下班不占日程'
}
function Tip({advice:a,place}:{advice:Advice,place:'campus'|'story'|'inline'}){
  const {library:{settings},open,setOptions,toast}=useUI()
  const hintId=useId()
  if(!shouldTeach(settings.teaching,a.id,a.notice))return null
  const detail=()=>open('coach',topics.indexOf(a.topic))
  const link=a.link
  function dismiss(){
    setOptions({teaching:silenceTip(settings.teaching??standardTeaching,a.id)})
    if(a.id==='firstSlot'||a.id==='hello')toast('已收起这条提示。按 ? 或从菜单打开 AI 小助手')
  }
  return <aside className={'coach-card coach-'+place} aria-label="小芯的教学" data-coach={a.id}>
    <button className="coach-copy" aria-label={'教学详解 · '+a.title} aria-describedby={hintId} title="查看分步教学" onClick={detail}>
      <ChipMark/>
      <span aria-live="polite" aria-atomic="true">
        <strong><small>AI 小助手</small>{a.title}{a.step&&<Step n={a.step}/>}</strong>
        <span id={hintId}>{a.text}</span>
        {place!=='inline'&&<b className="coach-quick">{quickLines[a.id]??a.title}</b>}
      </span>
    </button>
    {place==='campus'&&<button className="coach-go" onClick={link?()=>open(link.to,link.tab):detail}
      aria-label={link?'跟着小芯去操作':'查看本步教学'} title={link?'前往'+link.label:'阅读教学'}>
      {link?'带我去':'详解'}<ChevronRight/>
    </button>}
    <button className="coach-hide" title="收起这条教学" aria-label="收起这条教学" onClick={dismiss}><X/></button>
  </aside>
}
export function OfficeCoach({advice}:{advice:Advice}){
  return <Tip advice={advice} place="campus"/>
}
export function StoryCoach({ready}:{ready:boolean}){
  const g=useGame()
  const t=readingAdvice(g)
  return t&&(ready||!g.script[0]?.options)?<Tip advice={t} place="story"/>:null
}
export function SummaryCoach(){
  const g=useGame()
  return <Tip advice={currentAdvice(g)} place="inline"/>
}
export function FeatureHint({id,topic,title,text,notice='guided'}:{id:string,topic:Topic,title:string,text:string,notice?:Notice}){
  return <Tip place="inline" advice={{id:'page-'+id,topic,title,text,notice}}/>
}

const modeLabels={guided:'跟随教学',milestones:'关键节点',manual:'只手动看'}
const modeNotes={guided:'开局逐步教，遇到新玩法时继续提示。',milestones:'只提醒流片、交付等关键节点和资金风险。',manual:'已关闭自动提示，仍可在菜单查看教学。'}
export function CoachSettings({compact=false}:{compact?:boolean}){
  const {library:{settings},setOptions,toast}=useUI()
  const prefs=settings.teaching??standardTeaching
  const reset=()=>{
    setOptions({teaching:standardTeaching})
    toast('已恢复跟随教学，按当前进度提示')
  }
  return <section className={'coach-setting'+(compact?' mini':'')} aria-label="教学偏好">
    <div><b>{compact?'自动提示':'AI 小助手'}</b>
      <div className="coach-modes" role="group" aria-label="教学方式">
        {teachingModes.map(mode=><button key={mode} aria-pressed={mode===prefs.mode} onClick={()=>setOptions({teaching:{...prefs,mode}})}>{modeLabels[mode]}</button>)}
      </div>
    </div>
    <div><small>{modeNotes[prefs.mode]}</small>
      <button className="coach-reset" title="清除已收起的提示，恢复跟随教学" onClick={reset}><RotateCcw/>恢复教学</button>
    </div>
  </section>
}

const shelfIcons=[Compass,Factory,House,LineChart]
function GoalCheck(){
  const g=useGame()
  const {goals,clock,tape,closing}=useMemo(()=>comparePlan(g,g.plan),[g])
  const left=closing.orders
  const stock=stockForSale(closing)
  const salesGoal=goals.find(k=>k.name==='外售')
  const why=tape?'预留流片款 '+tape.cost+' 万后，'+(tape.balance<0?'还差 '+(-tape.balance):'可用 '+tape.balance)+' 万':
    !g.tapeWeek?licenseWindow(g)?.title:
    salesGoal&&salesGoal.next<salesGoal.goal?(
      !left?'订单不够，试试开拓订单':
      !stock&&coast(closing)&&closing.stock>0?'现货已留给建站，检查留货量':
      '待交订单 '+left+' 批，可补生产'):'交付数量够了'
  return <section className="coach-goals" aria-label="当前合同预估">
    <div><b>第 {clock.target} 周{clock.label}</b>
      <span>按已排 {g.plan.length} 格估算</span><span className={closing.cash<0?'shortfall':''}>周末余 {closing.cash} 万</span></div>
    {goals.length>0&&<div>{goals.map(v=><span key={v.name} className={v.next>=v.goal?'met':''}>
      {v.name==='外售'&&!coast(g)?'交付':v.name} <b>{v.next} / {v.goal}{v.unit}</b>
      {v.next>=v.goal?<Check/>:<small>差 {v.goal-v.next}{v.unit==='%'?' 点':v.unit}</small>}
    </span>)}</div>}
    <small><span className={tape&&tape.balance<0?'shortfall':''}>{why}。</span>周末结余未计剧情、{tape?'流片和':''}委托验收。</small>
  </section>
}

type ReadingPoint='建议'|'目录'|'步骤'
export function CoachDesk({subject,nested}:{subject?:number,nested:boolean}){
  const {game:g,back,close,open}=useUI()
  const advice=useMemo(()=>currentAdvice(g),[g])
  const target=topics[subject??-1]
  const [view,show]=useState<{topic:Topic,at:ReadingPoint}>(()=>({topic:target??advice.topic,at:target?'步骤':'建议'}))
  const {topic}=view
  const body=useRef<HTMLDivElement>(null)
  const shelf=useRef<HTMLDivElement>(null)
  const article=useRef<HTMLElement>(null)
  function choose(topic:Topic,at:ReadingPoint='步骤'){show({topic,at})}
  // Move only the help panel, never the page or the draft underneath it.
  // Choosing the same topic again should also reveal its steps.
  useLayoutEffect(()=>{
    const root=body.current
    if(!root||root.scrollHeight<=root.clientHeight+1)return
    const anchor=view.at==='目录'?shelf.current:view.at==='步骤'?article.current:null
    root.scrollTop=anchor?root.scrollTop+anchor.getBoundingClientRect().top-root.getBoundingClientRect().top-8:0
  },[view])
  const lesson=lessons[topic]
  const today=topic===advice.topic
  const next=topics[topics.indexOf(topic)+1]
  const link=!nested?(today?advice.link:lessonLink(g,topic)):undefined
  const label=g?'第 '+pad(turn(g))+' 周':'欢迎来到临津'
  return <Modal title="AI 小助手" scene="badge" classes="coach-desk" wide aside={<>
    <small>小芯　/　{label}</small>
    <div className="coach-skip" role="group" aria-label="教学页跳转">
      <button onClick={()=>choose(advice.topic,'建议')}>建议</button>
      <button onClick={()=>choose(topic,'目录')}>目录</button>
      <button onClick={()=>choose(topic)}>步骤</button>
    </div>
  </>}>
    <div className="coach-body scroll" ref={body}>
      <button className="coach-now" aria-label="回到当前建议" onClick={()=>choose(advice.topic)}>
        <ChipMark/>
        <span><small>现在做什么　/　{advice.title}</small>
          <strong>{advice.text}</strong></span>
        {advice.step&&<Step n={advice.step}/>}<ChevronRight/>
      </button>
      {g?.phase==='plan'&&<GoalCheck/>}
      <div className="coach-shelves" ref={shelf} role="group" aria-label="教学分类">
        {shelves.map((s,i)=>{
          const Icon=shelfIcons[i]
          return <button key={s} aria-pressed={s===lesson.group} onClick={()=>choose(topics.find(k=>lessons[k].group===s)!,'目录')}><Icon/>{s}</button>
        })}
      </div>
      <div className="coach-book">
        <nav aria-label="教学目录">
          {topics.filter(t=>lessons[t].group===lesson.group).map(t=><button key={t} aria-label={lessons[t].name} aria-current={t===advice.topic?'step':undefined} aria-pressed={topic===t} onClick={()=>choose(t)}>
            <span>{lessons[t].name}</span>{t===advice.topic?<b>当前</b>:<ChevronRight/>}
          </button>)}
        </nav>
        <article key={topic} ref={article} aria-live="polite">
          <h3><CircleHelp/>{lesson.question}</h3>
          <ol>{lesson.steps.map((step,i)=><li key={i}><b>{pad(i+1)}</b><span>{step}</span></li>)}</ol>
          <div className="coach-links">
            {next&&<button className="coach-next" onClick={()=>choose(next)}>下一课<ChevronRight/></button>}
            {link?<button className="primary" onClick={()=>{close();open(link.to,link.tab)}}>前往{link.label}<ArrowRight/></button>:
              <button className="soft" onClick={back}><Check/>{nested?'返回当前操作':g?'回到游戏':'回到主菜单'}</button>}
          </div>
        </article>
      </div>
      <CoachSettings compact/>
    </div>
    <footer className="coach-foot"><small>本机离线教学 · 只给建议，操作由你决定。</small>
      {!nested&&<button className="quiet" onClick={()=>{close();open('guide')}}><BookOpen/>查手册</button>}
    </footer>
  </Modal>
}
