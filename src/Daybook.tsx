import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, CornerDownRight, Download, MapPin, MessageCircle, NotebookPen } from 'lucide-react'
import {caseFirst,caseLast,caseLabel,caseResult,letterLeads} from './deskCases.ts'
import {lessons,topics} from './lessons.ts'
import { stages } from './breakroom.ts'
import { answerNote, changeText, connectedPage, echoAt, noteFor, noteLocation, noteQuote, pageAt, pageKey, storyProgress, unavailable } from './daybook.ts'
import type { Page } from './daybook.ts'
import {NightView} from './NightView.tsx'
import {Machine} from './Workcell.tsx'
import { QuayView } from './QuayView.tsx'
import { serialNames } from './sideStories.ts'
import { canContinue } from './industry.ts'
import { seriesOutro } from './series.ts'
import { printJourney, printNote } from './notePrint.ts'
import { Memento } from './Memento.tsx'
import {styledArt,lookOn} from './wardrobe.ts'
import {SceneCostumeLink} from './CostumeBook.tsx'
import {Costume} from './Costume.tsx'
import {noteLook} from './storyLooks.ts'
import {faceFocus} from './portrait.ts'
import { isFeatured, pad, profiles } from './model.ts'
import { css, inkOf, Modal, useArt, useGame, useUI } from './ui.tsx'

export function DeskNote(){
  const g=useGame(),{open}=useUI()
  const page=pageAt(g),echo=echoAt(g),post=pageAt(g,g.week-1)
  const mailed=post?.field?.answer&&post.decision?post:undefined
  const pending=page&&!unavailable(g,page)
  const show=pending?page:mailed??echo?.page??page
  if(!g.daybook?.pages.length)return null
  const note=show&&noteFor(show)
  const thread=note?.serial
  const parting=!mailed&&!echo&&page?.decision?note?.replies[page.decision.option].parting:undefined
  const status=pending?'本周小事':mailed?'收到回信':echo?'两周后':page?.decision?'已回应':'工作手记'
  return <button className={'desk-note'+(thread?' series':'')+(pending?' fresh':echo?' echo':' filed')}
    aria-label={pending?'本周小事':mailed||echo?'收到回音':'工作手记'} title={status+' · '+(note?.title??'工位之间')+' (J)'}
    aria-description={note?[profiles[note.by].name,note.title,parting,pending&&(mailed||echo)?'另有回音':''].filter(Boolean).join(' · '):undefined}
    aria-keyshortcuts="J" onClick={()=>open('daybook',show?.week)}>
    {note?<Memento kind={note.sketch}/>:<BookOpen/>}
    <span><small>{thread&&pending?'连载 '+thread.step+'/3':status}{note&&<span> · {profiles[note.by].name}</span>}{pending&&(mailed||echo)&&<i title="另有回音"/>}</small>
      <strong>{parting??note?.title??'工位之间'}</strong></span>
    {thread?<i className="thread-stops" aria-hidden="true">{[1,2,3].map(n=><i key={n} className={n<thread.step||n===thread.step&&!pending?'past':n===thread.step?'now':''}/>)}</i>:<ChevronRight/>}
  </button>
}

export function ReportNote({week}:{week:number}){
  const g=useGame(),{open}=useUI()
  const p=pageAt(g,week),echo=echoAt(g,week)
  const post=pageAt(g,week-1)
  const mailed=post?.decision&&caseResult(post)
  if(!p?.decision&&!echo&&!mailed)return null
  return <div className="jot-recap">
    {p?.decision&&<button onClick={()=>open('daybook',week)} aria-label={'重读第 '+week+' 周小事'}>
      <Memento kind={noteFor(p).sketch}/><span><b>{noteFor(p).title}</b>
      <small>{noteFor(p).replies[p.decision.option].label} · {changeText(p,p.decision.change)}</small></span><ChevronRight/>
    </button>}
    {post&&mailed&&<button onClick={()=>open('daybook',post.week)} aria-label={'重读第 '+post.week+' 周的回信'}>
      <MessageCircle/><span><b>周一回信 · {noteFor(post).title}</b><small>{mailed.figures}</small></span><ChevronRight/>
    </button>}
    {echo&&<button onClick={()=>open('daybook',echo.page.week)} aria-label={'重读第 '+echo.page.week+' 周的回音'}>
      <MessageCircle/><span><b>收到回音 · {noteFor(echo.page).title}</b><small>{echo.text}</small></span><ChevronRight/>
    </button>}
  </div>
}

type Progress=NonNullable<ReturnType<typeof storyProgress>>
function SerialStrip({story,turn}:{story:Progress,turn:(w:number)=>void}){
  const {part,pages}=story
  const previous=pages[part.step-2]
  const d=previous?.decision
  return <section className="story-strip">
    <nav aria-label="人物连载">
      <b>{serialNames[part.person]}</b>
      {story.weeks.map((week,i)=>{
        const p=pages[i],here=part.step===i+1
        const label='第 '+(i+1)+' 话'+(p?' · '+noteFor(p).title:'')
        return p&&!here?<button key={week} onClick={()=>turn(week)} title={label} aria-label={label}>{i+1}</button>:
          <span key={week} aria-label={label} aria-current={here?'step':undefined}>{i+1}</span>
      })}
    </nav>
    {previous&&d&&<button className="previous-choice" onClick={()=>turn(previous.week)}>
      <ArrowLeft/>上回 · {noteFor(previous).replies[d.option].label}
    </button>}
  </section>
}

function PageBody({page,turn}:{page:Page,turn:(w:number)=>void}){
  const {library,play,back,toast,layer,open}=useUI(),g=useGame(),image=useArt()
  const [choice,select]=useState<0|1>()
  const note=noteFor(page),id=note.by,author=profiles[id]
  const illustrated=note.view||note.room||note.tool
  const costume=noteLook(note)
  const look=isFeatured(id)?styledArt(library,id):id+'-cover'
  const status=unavailable(g,page),d=page.decision
  const answer=d&&note.replies[d.option]
  const echo=echoAt(g,page.week+2)
  const incoming=page.week===g.week&&echoAt(g)
  const post=page.week===g.week?pageAt(g,g.week-1):undefined
  const mail=caseResult(page)
  const related=connectedPage(g,page)
  const story=storyProgress(g,page)
  const offers=status?[]:([0,1] as const).map(n=>({n,...note.replies[n],...noteQuote(g,page,n)}))
  const q=choice!==undefined?offers[choice]:undefined
  const scroll=useRef<HTMLDivElement>(null)
  const choices=useRef<HTMLDivElement>(null)
  const [further,setFurther]=useState(false)
  useLayoutEffect(()=>{
    const box=scroll.current,actions=choices.current
    if(!box||!actions)return
    const measure=()=>setFurther(actions.getBoundingClientRect().bottom>box.getBoundingClientRect().bottom+3)
    const observer=new ResizeObserver(measure)
    observer.observe(box);observer.observe(actions)
    if(actions.previousElementSibling)observer.observe(actions.previousElementSibling)
    box.addEventListener('scroll',measure)
    measure()
    return ()=>{observer.disconnect();box.removeEventListener('scroll',measure)}
  },[status])
  const reply=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    if(scroll.current)scroll.current.scrollTop=0
    if(d&&reply.current){
      reply.current.focus({preventScroll:true})
      reply.current.scrollIntoView({block:'nearest'})
    }
  },[page.week,d])
  useEffect(()=>{
    if(status||layer!=='daybook')return
    function preview(e:KeyboardEvent){
      if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!/^([12])$/.test(e.key))return
      const n=e.key==='1'?0:1
      const button=scroll.current?.querySelectorAll<HTMLButtonElement>('.jot-offers button')[n]
      if(!button||button.disabled)return
      e.preventDefault()
      select(n)
      button.focus({preventScroll:true})
      button.scrollIntoView({block:'nearest'})
    }
    window.addEventListener('keydown',preview)
    return ()=>window.removeEventListener('keydown',preview)
  },[status,layer])
  function respond(){
    if(!q||q.reason)return
    const next=answerNote(g,pageKey(g,page),q.n)
    if(next===g){toast('本周情况有变化，请重新查看');select(undefined);return}
    play(next)
  }
  const last=story?.part.step===3&&canContinue(g)?seriesOutro(g,story.part.person):undefined
  function saveCard(journey=false){
    const card=journey&&last&&story?printJourney(story.pages,last.text):printNote(page)
    const name=journey&&story?serialNames[story.part.person]+'-归航三联票':'第'+pad(page.week)+'周-'+note.title
    card?.toBlob(blob=>{
      if(!blob){toast('图片保存失败，请重试');return}
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download='心动阈值-'+author.name+'-'+name+'.png'
      link.click()
      window.setTimeout(()=>URL.revokeObjectURL(link.href),15000)
    },'image/png')
  }
  return <div className="jot-open" data-coach-topic="serial" style={css({'--note-ink':inkOf(id)})}>
    <div className="jot-portrait">
      {costume?<Costume {...costume}/>:<img src={image(look)} alt={author.name} style={css({'--jot-focus':(isFeatured(id)?faceFocus(id,lookOn(library,id),library.settings.edition):author.focus)+'%'})} key={image(look)}/>}
      <span className="jot-pin"><MapPin/>{noteLocation(page)}</span>
      <div><small>{author.role}</small><h3>{author.name}</h3></div>
      {costume&&<SceneCostumeLink look={costume} note={note}/>}
    </div>
    <div className={'jot-content'+(illustrated?' illustrated':'')}>
      <div className="scroll" ref={scroll}>
        {illustrated&&<div className="jot-postcard">
          {note.view?<QuayView site={note.view} shot={note.serial} paused={layer!=='daybook'}/>:
            note.room?<NightView id={note.room} part={0} still/>:
              <Machine tool={note.tool!} site="bay" live={layer==='daybook'}/>}
          {story&&<SerialStrip story={story} turn={turn}/>}
        </div>}
        <div className="jot-leaf">
          <div className="jot-date"><span>第 {pad(page.week)} 周</span> {stages[page.stage]}{story&&<b>连载 {story.part.step}/3</b>}</div>
          <h3>{note.title}</h3><Memento kind={note.sketch}/>
          {related&&<button className="jot-thread" onClick={()=>turn(related.week)}>
            {note.follows?<ArrowLeft/>:<CornerDownRight/>}{note.follows?'翻回':'后续在'}第 {pad(related.week)} 周 · {noteFor(related).title}
          </button>}
          {page.field&&<div className="jot-fact">
            <b>{caseLabel(page.field)}</b>
            {page.week===g.week&&g.phase==='plan'&&<span>回应免费，排产保持不变。下周收到实绩，隔周看回音。</span>}
            {g.phase==='plan'&&page.week===g.week&&<button onClick={()=>open('markets')}>查看市场与排产<ChevronRight/></button>}
          </div>}
          <p>{note.setup}</p>
          <blockquote><b>{author.name}</b>{note.line}</blockquote>
        </div>
        {d&&answer?<section className="jot-answer" tabIndex={-1} ref={reply} aria-live="polite">
          <b><Check/>{answer.label}</b><small>{changeText(page,d.change)}</small>
          <p>{answer.answer}</p>
          <div className="jot-coda"><MessageCircle/>{author.name}　{answer.parting}</div>
          {(d.change.firstYield||d.change.firstOrders)&&<div className="jot-kept"><Check/>{g.tapeWeek&&g.tapeWeek<=10?'已计入第 '+g.tapeWeek+' 周流片':g.week>10||g.week===10&&g.phase==='report'?'流片窗口已关闭，这笔准备未生效':'已计入项目档案预测，第 10 周末前签字生效'}</div>}
          {story&&!last&&<div className="jot-kept"><BookOpen/>{story.hint}</div>}
          {page.week===1&&!echo&&<div className="jot-kept"><MapPin/>开业留念已挂在临津总部门边</div>}
          {mail&&<div className="jot-echo case-mail">
            <b><CornerDownRight/>第 {pad(page.week+1)} 周 · 周一回信</b><small>{mail.figures}</small><p>{mail.line}</p>
          </div>}
          {echo&&<div className="jot-echo">
            <b><CornerDownRight/>第 {pad(page.week+2)} 周 · 回音</b>
            <p>{echo.text}</p>
          </div>}
          {last&&<div className="jot-farewell">
            <strong>{last.place}</strong><p>{last.text}</p>
            <button onClick={()=>saveCard(true)}><Download/>保存归航三联票</button>
          </div>}
        </section>:status?<p className="jot-past">{status}。没有扣款或占用日程。</p>:
        <div className="jot-offers" ref={choices} role="group" aria-label="选择回应">
          {offers.map(o=><button key={o.n} aria-pressed={choice===o.n} disabled={!!o.reason}
            aria-label={o.label} aria-keyshortcuts={String(o.n+1)} aria-describedby={'terms-'+o.n} onClick={()=>select(o.n)}>
            <i>{choice===o.n?<Check/>:o.n+1}</i>
            <span>{o.label}<small id={'terms-'+o.n} className={o.reason?'bad':''}>
              {o.reason||changeText(page,o.change)}
              {o.first&&!o.reason&&<span className="jot-first">预计标准流片 · 良率 {o.first.yield}% · 订单 {o.first.orders} 批</span>}
            </small></span>
          </button>)}
        </div>}
        {!d&&mail&&<p className="jot-past">{mail.figures} {mail.line}</p>}
        {post?.field?.answer&&post.decision&&<button className="jot-follow" onClick={()=>turn(post.week)}><MessageCircle/>
          「{noteFor(post).title}」收到周一回信 <ChevronRight/></button>}
        {incoming&&<button className="jot-follow" onClick={()=>turn(incoming.page.week)}><MessageCircle/>
          「{noteFor(incoming.page).title}」有了回音 <ChevronRight/></button>}
      </div>
      <footer>
        {status?<>{d?<button className="save-note" onClick={()=>saveCard()} title="保存这页的风景与回应为图片"><Download/>保存明信片</button>:<span>只读记录</span>}
          <button className="soft" onClick={back}>合上手记<Check/></button></>:<>
          <div aria-live="polite">{q?<><strong>{q.cost?'支付 '+q.cost+' 万':q.change.cash?'入账 '+q.change.cash+' 万':'无需花费'}</strong>
            <small>账上 {g.cash}{q.cash!==g.cash?' → '+q.cash:''} 万 · 预计周末 {q.balance} 万</small></>:<>
            {further?<button className="jot-jump" onClick={()=>choices.current?.scrollIntoView({block:'end'})}>
              查看两种回应<ArrowDown/></button>:<strong>不占日程、事务或夜晚</strong>}<small>{story?'本周略过，故事将停在这里':'本周可回应，略过无损失'}</small></>}</div>
          <button className="quiet" onClick={back}>稍后</button>
          <button className="primary" disabled={!q||!!q.reason} onClick={respond}>确认回应<ArrowRight/></button>
        </>}
      </footer>
    </div>
  </div>
}

function LetterLeads(){
  const g=useGame(),{open}=useUI()
  const hints=letterLeads(g)
  return <section className="mail-leads" aria-label="经营来信线索">
    {hints.leads.map(({by,topic,line})=><article key={by}>
      <Memento kind={by==='xu'?'notes':'wafer'}/>
      <div><h4>{profiles[by].name}<small>{by==='xu'?'交货日历':'实验室留样'}</small></h4>
        <p>{line}</p>
        <button className="quiet" onClick={()=>open('coach',topics.indexOf(topic))}><BookOpen/>问小芯 · {lessons[topic].name}<ChevronRight/></button>
      </div>
    </article>)}
    <p>{hints.leads.length?'第 '+caseFirst+' 至 '+caseLast+' 周的周一可能来信。连载和主线交接优先，略过不影响通关。':
      hints.open?'两封信都已收录。':'这段时间的信件已归档，后续经营不再新增。'}
      {!!g.daybook?.pages.some(p=>p.field)&&' 当周回应后，下周看回信，再过一周看回音。'}</p>
  </section>
}

export function Daybook(){
  const g=useGame(),{noteWeek}=useUI()
  const pages=g.daybook?.pages??[]
  const [week,select]=useState(noteWeek??g.week)
  const [browsing,browse]=useState(!pageAt(g,week))
  const [filter,filterBy]=useState('all')
  const letters=pages.filter(p=>p.field)
  const serialized=pages.filter(p=>noteFor(p).serial)
  const list=filter==='all'?pages:filter==='series'?serialized:filter==='case'?letters:filter==='echo'?
    pages.filter(p=>echoAt(g,p.week+2)):pages.filter(p=>noteFor(p).by===filter)
  const index=pages.findIndex(p=>p.week===week)
  const page=pages[index]
  function turn(w:number){select(w);browse(false)}
  return <Modal title="工位之间" scene="badge" classes="daybook" aside={<>
    {(!browsing||page)&&<button className="jot-index" onClick={()=>browse(!browsing)}>
      {browsing?<><ArrowLeft/>返回本页</>:<><BookOpen/>全部手记</>}
    </button>}
    {!browsing&&<>
      <button className="jot-step" aria-label="上一篇小事" disabled={index<=0} onClick={()=>turn(pages[index-1].week)}><ChevronLeft/></button>
      <small>{index+1} / {pages.length}</small>
      <button className="jot-step" aria-label="下一篇小事" disabled={index+1>=pages.length} onClick={()=>turn(pages[index+1].week)}><ChevronRight/></button>
    </>}
  </>}>
    {browsing||!page?<div className="jot-shelf" data-coach-topic="serial">
      <div className="shelf-tools" role="group" aria-label="筛选手记">
        <button aria-pressed={filter==='all'} onClick={()=>filterBy('all')}>全部</button>
        {serialized.length>0&&<button aria-pressed={filter==='series'} onClick={()=>filterBy('series')}>人物连载</button>}
        {pages.some(p=>echoAt(g,p.week+2))&&<button aria-pressed={filter==='echo'} onClick={()=>filterBy('echo')}>回音</button>}
        <button aria-pressed={filter==='case'} onClick={()=>filterBy('case')}>经营来信</button>
        <select aria-label="按人物查找手记" value={['all','echo','series','case'].includes(filter)?'all':filter}
          onChange={e=>filterBy(e.target.value)}>
          <option value="all">所有人</option>
          {[...new Set(pages.map(p=>noteFor(p).by))].map(id=><option value={id} key={id}>{profiles[id].name}</option>)}
        </select>
      </div>
      <div className="scroll jot-record" key={filter}>
      {filter==='case'?<h3><NotebookPen/>经营来信　·　已收到 {letters.length} 封</h3>:<h3><NotebookPen/>{filter==='all'?'手记共 '+pages.length+' 页':'已筛选 '+list.length+' / '+pages.length+' 页'}　·　回应过 {list.filter(p=>p.decision).length} 次</h3>}
      <div>{list.slice().reverse().map(p=>{
        const n=noteFor(p)
        return <button key={p.week} onClick={()=>turn(p.week)} aria-current={p.week===week}>
          <Memento kind={n.sketch}/><span><small>第 {pad(p.week)} 周 · {profiles[n.by].name}</small>
          {n.serial&&<small className="shelf-series">{serialNames[n.serial.person]} · {n.serial.step}/3</small>}
          <strong>{n.title}</strong></span>
          <em>{echoAt(g,p.week+2)?'有回音':p.decision&&p.field?.answer?'有回信':unavailable(g,p)||'待回应'}</em><ChevronRight/>
        </button>
      })}</div>
      {filter==='case'&&<LetterLeads/>}
      </div>
    </div>:<PageBody page={page} turn={turn} key={page.week}/>}
  </Modal>
}
