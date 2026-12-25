import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, CornerDownRight, MapPin, MessageCircle, NotebookPen } from 'lucide-react'
import { stages } from './breakroom.ts'
import { answerNote, changeText, connectedPage, echoAt, noteFor, noteQuote, pageAt, pageKey, unavailable } from './daybook.ts'
import type { Page } from './daybook.ts'
import { townName } from './enterprise.ts'
import { Memento } from './Memento.tsx'
import { isFeatured, outfitArt, pad, profiles } from './model.ts'
import { css, inkOf, Modal, useArt, useGame, useUI } from './ui.tsx'

export function DeskNote(){
  const g=useGame(),{open}=useUI()
  const page=pageAt(g),echo=echoAt(g)
  const pending=page&&!unavailable(g,page)
  const show=pending?page:echo?.page??page
  if(!g.daybook?.pages.length)return null
  const note=show&&noteFor(show)
  const parting=!echo&&page?.decision?note?.replies[page.decision.option].parting:undefined
  const status=pending?'本周小事':echo?'两周后':page?.decision?'已回应':'工作手记'
  return <button className={'desk-note'+(pending?' fresh':echo?' echo':' filed')}
    aria-label={pending?'本周小事':echo?'收到回音':'工作手记'} title={status+' · '+(note?.title??'工位之间')+' (J)'}
    aria-description={note?[profiles[note.by].name,note.title,parting,pending&&echo?'另有回音':''].filter(Boolean).join(' · '):undefined}
    aria-keyshortcuts="J" onClick={()=>open('daybook',show?.week)}>
    {note?<Memento kind={note.sketch}/>:<BookOpen/>}
    <span><small>{status}{note&&<span> · {profiles[note.by].name}</span>}{pending&&echo&&<i title="另有回音"/>}</small>
      <strong>{parting??note?.title??'工位之间'}</strong></span>
    <ChevronRight/>
  </button>
}

export function ReportNote({week}:{week:number}){
  const g=useGame(),{open}=useUI()
  const p=pageAt(g,week),echo=echoAt(g,week)
  if(!p?.decision&&!echo)return null
  return <div className="jot-recap">
    {p?.decision&&<button onClick={()=>open('daybook',week)} aria-label={'重读第 '+week+' 周小事'}>
      <Memento kind={noteFor(p).sketch}/><span><b>{noteFor(p).title}</b>
      <small>{noteFor(p).replies[p.decision.option].label} · {changeText(p,p.decision.change)}</small></span><ChevronRight/>
    </button>}
    {echo&&<button onClick={()=>open('daybook',echo.page.week)} aria-label={'重读第 '+echo.page.week+' 周的回音'}>
      <MessageCircle/><span><b>收到回音 · {noteFor(echo.page).title}</b><small>{echo.text}</small></span><ChevronRight/>
    </button>}
  </div>
}

function PageBody({page,turn}:{page:Page,turn:(w:number)=>void}){
  const {library,play,back,toast}=useUI(),g=useGame(),image=useArt()
  const [choice,select]=useState<0|1>()
  const note=noteFor(page),id=note.by,author=profiles[id]
  const look=isFeatured(id)?outfitArt(id,library.album.wardrobe?.[id]):id+'-cover'
  const status=unavailable(g,page),d=page.decision
  const answer=d&&note.replies[d.option]
  const echo=echoAt(g,page.week+2)
  const incoming=page.week===g.week&&echoAt(g)
  const related=connectedPage(g,page)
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
    if(status)return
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
  },[status])
  function respond(){
    if(!q||q.reason)return
    const next=answerNote(g,pageKey(g,page),q.n)
    if(next===g){toast('本周情况有变化，请重新查看');select(undefined);return}
    play(next)
  }
  return <div className="jot-open" style={css({'--note-ink':inkOf(id)})}>
    <div className="jot-portrait">
      <img src={image(look)} alt={author.name} style={css({'--jot-focus':author.focus+'%'})} key={image(look)}/>
      <span className="jot-pin"><MapPin/>{townName[page.town]} · {note.place}</span>
      <div><small>{author.role}</small><h3>{author.name}</h3></div>
    </div>
    <div className="jot-content">
      <div className="scroll" ref={scroll}>
        <div className="jot-leaf">
          <div className="jot-date"><span>第 {pad(page.week)} 周</span> {stages[page.stage]}</div>
          <h3>{note.title}</h3><Memento kind={note.sketch}/>
          {related&&<button className="jot-thread" onClick={()=>turn(related.week)}>
            {note.follows?<ArrowLeft/>:<CornerDownRight/>}{note.follows?'翻回':'后续在'}第 {pad(related.week)} 周 · {noteFor(related).title}
          </button>}
          <p>{note.setup}</p>
          <blockquote><b>{author.name}</b>{note.line}</blockquote>
        </div>
        {d&&answer?<section className="jot-answer" tabIndex={-1} ref={reply} aria-live="polite">
          <b><Check/>{answer.label}</b><small>{changeText(page,d.change)}</small>
          <p>{answer.answer}</p>
          <div className="jot-coda"><MessageCircle/>{author.name}　{answer.parting}</div>
          {(d.change.firstYield||d.change.firstOrders)&&<div className="jot-kept"><Check/>{g.tapeWeek&&g.tapeWeek<=10?'已计入第 '+g.tapeWeek+' 周流片':g.week>10||g.week===10&&g.phase==='report'?'流片窗口已关闭，这笔准备未生效':'已计入项目档案预测，第 10 周末前签字生效'}</div>}
          {page.week===1&&!echo&&<div className="jot-kept"><MapPin/>开业留念已挂在临津总部门边</div>}
          {echo&&<div className="jot-echo">
            <b><CornerDownRight/>第 {pad(page.week+2)} 周 · 回音</b>
            <p>{echo.text}</p>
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
        {incoming&&<button className="jot-follow" onClick={()=>turn(incoming.page.week)}><MessageCircle/>
          「{noteFor(incoming.page).title}」有了回音 <ChevronRight/></button>}
      </div>
      <footer>
        {status?<><span>{d?'回应已记入当周流水':'只读记录'}</span>
          <button className="soft" onClick={back}>合上手记<Check/></button></>:<>
          <div aria-live="polite">{q?<><strong>{q.cost?'支付 '+q.cost+' 万':q.change.cash?'入账 '+q.change.cash+' 万':'无需花费'}</strong>
            <small>账上 {g.cash}{q.cash!==g.cash?' → '+q.cash:''} 万 · 预计周末 {q.balance} 万</small></>:<>
            {further?<button className="jot-jump" onClick={()=>choices.current?.scrollIntoView({block:'end'})}>
              查看两种回应<ArrowDown/></button>:<strong>不占日程、事务或夜晚</strong>}<small>本周可回应，略过无损失</small></>}</div>
          <button className="quiet" onClick={back}>稍后</button>
          <button className="primary" disabled={!q||!!q.reason} onClick={respond}>确认回应<ArrowRight/></button>
        </>}
      </footer>
    </div>
  </div>
}

export function Daybook(){
  const g=useGame(),{noteWeek}=useUI()
  const pages=g.daybook?.pages??[]
  const [week,select]=useState(noteWeek??g.week)
  const [browsing,browse]=useState(!pageAt(g,week))
  const index=pages.findIndex(p=>p.week===week)
  const page=pages[index]
  function turn(w:number){select(w);browse(false)}
  return <Modal title="工位之间" classes="daybook" aside={<>
    {(!browsing||page)&&<button className="jot-index" onClick={()=>browse(!browsing)}>
      {browsing?<><ArrowLeft/>返回本页</>:<><BookOpen/>全部手记</>}
    </button>}
    {!browsing&&<>
      <button className="jot-step" aria-label="上一篇小事" disabled={index<=0} onClick={()=>turn(pages[index-1].week)}><ChevronLeft/></button>
      <small>{index+1} / {pages.length}</small>
      <button className="jot-step" aria-label="下一篇小事" disabled={index+1>=pages.length} onClick={()=>turn(pages[index+1].week)}><ChevronRight/></button>
    </>}
  </>}>
    {browsing||!page?<div className="scroll jot-record">
      <h3><NotebookPen/>手记共 {pages.length} 页　·　回应过 {pages.filter(p=>p.decision).length} 次</h3>
      <div>{pages.slice().reverse().map(p=>{
        const n=noteFor(p)
        return <button key={p.week} onClick={()=>turn(p.week)} aria-current={p.week===week}>
          <Memento kind={n.sketch}/><span><small>第 {pad(p.week)} 周 · {profiles[n.by].name}</small>
          <strong>{n.title}</strong></span>
          <em>{echoAt(g,p.week+2)?'有回音':unavailable(g,p)||'待回应'}</em><ChevronRight/>
        </button>
      })}</div>
    </div>:<PageBody page={page} turn={turn} key={page.week}/>}
  </Modal>
}
