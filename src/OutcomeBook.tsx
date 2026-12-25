import {BookReader} from './DuetMenu.tsx'
import {personal} from './duet.ts'
import { futures } from './journey.ts'
import { useState } from 'react'
import { BadgeCheck, BookOpen, Check, ChevronDown, Lightbulb, LockKeyhole, Mail, MapPin } from 'lucide-react'
import { cast, epilogueTitle, leads, pad } from './model.ts'
import type { Lead } from './model.ts'
import { keepsakes, promiseName } from './keepsake.ts'
import { allVerdicts } from './sequel.ts'
import { milestones, progress, volumes } from './endings.ts'
import { Face, useArt, useUI } from './ui.tsx'

type Props={page:number,select:(i:number)=>void,open:(p:Lead,n?:0|1)=>void}
export function OutcomeBook({page,select,open}:Props){
  const {library:{album:{outcomes,books}}}=useUI()
  const [book,display]=useState<Lead>()
  const [all,show]=useState(false)
  const [clues,set]=useState<string[]>([])
  const art=useArt()
  const {counts}=progress(outcomes)
  const section=volumes[page]
  const unlocked=(name:string)=>outcomes.includes(name)
  function toggle(name:string){
    set(clues.includes(name)?clues.filter(n=>n!==name):[...clues,name])
  }
  if(book&&books?.[book])return <BookReader p={book} book={books[book]} close={()=>display(undefined)}/>
  const complete=counts[page]===milestones[page].length
  return <>
    <nav aria-label="结局分类" className="volume-tabs">
      {volumes.map((v,i)=><button key={v.title} aria-pressed={i===page} onClick={()=>select(i)}>
        <b>{v.title}</b><small>{counts[i]} / {milestones[i].length}</small>
      </button>)}
    </nav>
    <div className="scroll book-page" key={page}>
      <div className="volume-cover">
        <img src={art(section.art)} alt=""/>
        <div>
          <small><MapPin/>{section.place}　·　{section.span}</small>
          <h3>{section.title}</h3>
        </div>
        <div className="volume-stamps" role="img" aria-label={'已收集 '+counts[page]+' 项'}>
          {milestones[page].map(key=><i key={key} className={unlocked(key)?'stamped':''}/>)}
        </div>
      </div>
      <div className="volume-actions">
        <p>{complete?'这一页的记录已经集齐。':page===3?'确定关系后通关可拆信。与恋人在岛上见面，靠岸前的回答决定明信片。':page===4?'完成调查或安排好两张车票，通关时收录。':page===5?'最后一周回看三代产品、员工和港口的故事。点选空白条目查看提示。':'每次验收后记下一封回信。点选空白条目查看提示。'}</p>
        {!complete&&page!==3&&<button className="quiet" onClick={()=>{show(!all);set([])}} aria-pressed={all}>
          <Lightbulb/>{all?'收起线索':'全部线索'}
        </button>}
      </div>
      {page===3?<div className="letters-shelf">
        {leads.map(p=>{
          const title=epilogueTitle(p),ready=unlocked(title)
          return <article key={p}>
            <header><Face id={p}/><div><h3>{cast[p].name}</h3><small>{keepsakes[p].location}</small></div></header>
            <button disabled={!ready} onClick={()=>open(p)}>
              {ready?<Mail/>:<LockKeyhole/>}<span>信纸</span>{ready?title:'后日谈待解锁'}
            </button>
            {([0,1] as const).map(n=>{
              const name=promiseName(p,n),available=ready&&unlocked(name)
              return <button key={n} disabled={!available} onClick={()=>open(p,n)}>
                {available?<BookOpen/>:<LockKeyhole/>}<span>明信片 {n+1}</span>{available?name:'等待寄出'}
              </button>
            })}
            <button disabled={!books?.[p]} onClick={()=>display(p)}>
              {books?.[p]?<BookOpen/>:<LockKeyhole/>}<span>两人计划</span>{personal[p].name}
            </button>
          </article>
        })}
      </div>:<div className="trails">
        {section.rows.map((t,i)=>{
          const seen=unlocked(t.name)
          const revealed=all||clues.includes(t.name)
          return seen?<article key={t.name} className="achieved">
            <small><Check/>{pad(i+1)}　{t.badge}</small>
            <h3>{t.name}</h3><p>{allVerdicts[t.name]??futures.find(x=>x.title===t.name)?.text??t.hint}</p>
            <BadgeCheck className="trail-stamp"/>
          </article>:<button className="undiscovered" key={t.name}
            aria-expanded={revealed} aria-label={t.badge+'解锁线索'} onClick={()=>{
              if(all){show(false);set(section.rows.filter(v=>v.name!==t.name).map(v=>v.name))}
              else toggle(t.name)
            }}>
            <small><LockKeyhole/>{pad(i+1)}　{t.badge}<ChevronDown/></small>
            {revealed?<p>{t.hint}</p>:<span>查看线索</span>}
          </button>
        })}
      </div>}
    </div>
  </>
}
