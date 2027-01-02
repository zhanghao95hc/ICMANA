import {useId,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowRight,BookOpen,Check,ChevronRight,CircleHelp,Compass,Factory,House,LineChart,RotateCcw,X} from 'lucide-react'
import {currentAdvice,readingAdvice} from './coach.ts'
import {guideFor,routeFor} from './guidance.ts'
import type {Guide} from './guidance.ts'
import {coachDraftPage,planWords} from './coachPlan.ts'
import {objective} from './coast.ts'
import {remaining} from './enterprise.ts'
import type {Game} from './model.ts'
import type {Advice} from './coach.ts'
import {lessons,lessonLink,shelves,topics} from './lessons.ts'
import type {Topic} from './lessons.ts'
import {shouldTeach,silenceTip,standardTeaching,teachingModes} from './tutorialSettings.ts'
import type {Notice} from './tutorialSettings.ts'
import {coast,pad} from './model.ts'
import {licenseWindow} from './rules.ts'
import {turn} from './venture.ts'
import {Modal,useGame,useUI} from './ui.tsx'
import {XiaoXin} from './XiaoXin.tsx'
import {motionFor} from './mascot.ts'
import {XinStage} from './XinStage.tsx'

export function ChipMark(){return <XiaoXin head/>}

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
function Tip({advice:a,place,guide}:{advice:Advice,guide?:Guide,place:'campus'|'story'|'inline'}){
  const {game,library:{settings},open,setOptions,toast}=useUI()
  const hintId=useId()
  if(!shouldTeach(settings.teaching,a.id,a.notice))return null
  const pose=motionFor(game,a,guide?.plan)
  const detail=()=>open('coach',place==='campus'?undefined:topics.indexOf(a.topic))
  const clock=guide?.plan?.base.clock
  const stage=clock&&!a.step?(clock.left?'第 '+clock.target+' 周':'本周')+clock.label:'AI 小助手'
  const link=a.link
  function dismiss(){
    setOptions({teaching:silenceTip(settings.teaching??standardTeaching,a.id)})
    if(a.id==='firstSlot'||a.id==='hello')toast('已收起这条提示。按 ? 或从菜单打开 AI 小助手')
  }
  return <aside className={'coach-card coach-'+place} aria-label="小芯的教学" data-coach={a.id} data-gesture={pose}>
    <button className="coach-copy" aria-label={'教学详解 · '+a.title} aria-describedby={hintId} title={place==='campus'?'查看目标和日程建议':'查看分步教学'} onClick={detail}>
      <XiaoXin key={a.id+'-'+pose} pose={pose} head={place==='inline'&&game?.phase!=='report'}/>
      <span aria-live="polite" aria-atomic="true">
        <strong><small>{stage}</small>{a.title}{a.step&&<Step n={a.step}/>}
          {guide?.side&&<em className="coach-more">{guide.side.id==='meetingTonight'?'今晚有约':guide.side.notice==='milestones'?'另有提醒':'另有可选'}<ChevronRight/></em>}
        </strong>
        <span id={hintId}>{a.text}</span>
        {place!=='inline'&&<b className="coach-quick">{quickLines[a.id]??(a.advance?'核对后推进本周':a.title)}</b>}
      </span>
    </button>
    {place==='campus'&&<button className="coach-go" onClick={link?()=>open(link.to,link.tab,a.id):detail}
      aria-label={link?'跟着小芯去操作':'查看本步教学'} title={link?'前往'+link.label:'阅读教学'}>
      {link?'带我去':'看路线'}<ChevronRight/>
    </button>}
    <button className="coach-hide" title="收起这条教学" aria-label="收起这条教学" onClick={dismiss}><X/></button>
  </aside>
}
export function OfficeCoach({guide}:{guide:Guide}){
  return <Tip advice={guide.lead} guide={guide} place="campus"/>
}
export function StoryCoach({ready}:{ready:boolean}){
  const g=useGame()
  const t=readingAdvice(g)
  return t&&(ready||!g.script[0]?.options)?<Tip advice={t} place="story"/>:null
}
export function SummaryCoach(){
  const g=useGame()
  const {trial}=useUI()
  return <Tip advice={currentAdvice(g,trial)} place="inline"/>
}
export function FeatureHint({id,topic,title,text,notice='guided'}:{id:string,topic:Topic,title:string,text:string,notice?:Notice}){
  return <Tip place="inline" advice={{id:'page-'+id,topic,title,text,notice}}/>
}

const modeLabels={guided:'跟随教学',milestones:'关键节点',manual:'只手动看'}
const modeNotes={guided:'每周给出下一步。点办公室提示可看路线和试排。',milestones:'只提醒流片、交付等关键节点和资金风险。',manual:'已关闭自动提示，仍可在菜单查看教学。'}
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
function Milestones({game:g}:{game:Game|null}){
  const {route,step}=routeFor(g)
  const [picked,look]=useState<number>()
  const index=picked??step
  const stop=route[index]
  return <section className="coach-line" aria-label="全程路线">
    <div className="coach-stops">
      {route.map((t,i)=><button key={t.name} type="button" aria-current={i===step?'step':undefined}
        aria-pressed={i===index} aria-label={t.name+'，'+t.when} onClick={()=>look(i===picked?undefined:i)}>
        <span className="coach-connector"><i/></span>{t.name}
      </button>)}
    </div>
    <div className="coach-station" aria-live="polite">
      <b>{step===index?'当前':step>index?'回顾':'预告'} · {stop.when}</b>
      <span>{stop.note}</span>
      {step!==index&&<button onClick={()=>look(undefined)}>回到当前</button>}
    </div>
  </section>
}

function GoalCheck({guide,nested}:{guide:Guide,nested:boolean}){
  const g=useGame()
  const {open,close}=useUI()
  const {base,choice,changesBooked,missed}=guide.plan!
  const {goals,clock,tape,closing}=base
  const other=guide.side
  const planned=choice.plan
  const draft=changesBooked||g.plan.length<2
  const income=choice.tape?.balance??choice.closing.cash
  const difference=income-(tape?.balance??closing.cash)
  const forecast=choice.goals.filter((k,i)=>k.next!==goals[i].next&&goals[i].next<k.goal)
  const key=forecast.map(k=>(k.name==='外售'&&!coast(g)?'交付':k.name)+' '+k.next+k.unit).join(' · ')
  const gap=coast(g)&&g.isles.stations.length<objective(g).sites
  const notice=tape?'预留标准流片费 '+tape.cost+' 万后余 '+tape.balance+' 万':gap?'试算未包含待建站点，需到海图手动建站':
    !g.tapeWeek?licenseWindow(g)?.title:base.ships?'含周末预计发货 '+base.ships+' 批':'本周预计发货 0 批'
  return <section className="coach-goals" aria-label="当前合同预估">
    <div><b>第 {clock.target} 周{clock.label}</b>
      <span>已排 {g.plan.length}/2 · 事务剩 {remaining(g)} 次</span><span className={closing.cash<0?'shortfall':''}>周末余 {closing.cash} 万</span></div>
    {goals.length>0&&<div>{goals.map(v=><span key={v.name} className={v.next>=v.goal?'met':''}>
      {v.name==='外售'&&!coast(g)?'交付':v.name} <b>{v.next} / {v.goal}{v.unit}</b>
      {v.next>=v.goal?<Check/>:<small>差 {v.goal-v.next}{v.unit==='%'?' 点':v.unit}</small>}
    </span>)}</div>}
    <small><span className={tape&&tape.balance<0?'shortfall':''}>{notice}。</span>按已排日程估算，未计剧情和委托验收。</small>
    {draft&&<section className="coach-trace" aria-label="本周试排">
      <div><b>{changesBooked?'调整建议':'日程建议'}</b><strong>{planWords(planned)}</strong>
      {!nested&&<button onClick={()=>{close();open('agenda',coachDraftPage)}}>对比方案 B<ChevronRight/></button>}</div>
      <small>{changesBooked?'含替换已排项':g.plan.length?'保留已排项':'试排后'} · {key&&key+' · '}{tape?'留款后':'周末余'} <b className={income<0?'shortfall':''}>{income} 万</b>
      {difference!==0&&'（'+(difference>0?'+':'')+difference+'）'}{missed?' · 仍有缺口':''}</small>
    </section>}
    {other&&<section className="coach-extra"><span><b>{other.id==='meetingTonight'?'约定':other.notice==='milestones'?'提醒':'可选'} · {other.title}</b>　{other.text}</span>
      {!nested&&other.link&&<button onClick={()=>{close();open(other.link!.to,other.link!.tab)}}>{other.link.label}<ChevronRight/></button>}
    </section>}
  </section>
}
type ReadingPoint='建议'|'目录'|'步骤'
export function CoachDesk({subject,nested}:{subject?:number,nested:boolean}){
  const {game:g,back,close,open,trial}=useUI()
  const guide=useMemo(()=>guideFor(g,trial),[g,trial])
  const advice=guide.lead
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
  const go=advice.link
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
      <div className="coach-lead">
        <XinStage key={advice.id} pose={motionFor(g,advice,guide.plan)}/>
        <button className="coach-now" aria-label="查看本步详解" onClick={()=>choose(advice.topic)}>
          <span><small>现在做什么　/　{advice.title}</small>
            <strong>{advice.text}</strong></span>
          {advice.step&&<Step n={advice.step}/>}<ChevronRight/>
        </button>
        {!nested&&go&&<button className="coach-go" onClick={()=>{close();open(go.to,go.tab,advice.id)}}>去{go.label}<ArrowRight/></button>}
        {!nested&&!go&&g&&<button className="coach-go" onClick={close}>{g.phase==='plan'?'返回办公室':'返回当前画面'}<ChevronRight/></button>}
      </div>
      {g?.phase==='plan'&&<GoalCheck guide={guide} nested={nested}/>}
      <Milestones game={g}/>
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
            {link?<button className="primary" onClick={()=>{close();open(link.to,link.tab,today?advice.id:undefined)}}>前往{link.label}<ArrowRight/></button>:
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
