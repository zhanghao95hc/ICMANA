import {useEffect,useState} from 'react'
import {ArrowLeft,BookOpen,Check,ChevronRight,Heart,MapPin,MoonStar} from 'lucide-react'
import {cast,leads,makeArt,pad,profiles} from './model.ts'
import type {Lead,Frame} from './model.ts'
import {besidePartner,duetLock,duetRecord,meetTonight,personal,progressOf} from './duet.ts'
import {tokens} from './tokens.ts'
import {useArt,useGame,useUI} from './ui.tsx'
import {FurnitureIcon} from './Decorate.tsx'

export function BookReader({p,book,close,first=0}:{p:Lead,book:Frame[][],close:()=>void,first?:number}){
  const [index,go]=useState(first),photo=useArt()
  const project=personal[p],s=project.stages[index]
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.stopImmediatePropagation();close()}
      if(e.key==='ArrowLeft'&&book[index-1]?.length)go(index-1)
      if(e.key==='ArrowRight'&&book[index+1]?.length)go(index+1)
    }
    window.addEventListener('keydown',key,true)
    return()=>window.removeEventListener('keydown',key,true)
  },[book,close,index])
  return <section className="duet-book">
    <header>
      <button className="quiet" onClick={close}><ArrowLeft/>收起手记</button>
      {project.stages.map((n,i)=><button key={n.at} aria-pressed={i===index} disabled={!book[i].length} onClick={()=>go(i)}>第 {i+1} 晚</button>)}
    </header>
    <div className="book-layout" key={index}>
      <div className="book-portrait">
        <img src={photo(makeArt(p,'together'))} alt={cast[p].name}/>
        <span><small>{cast[p].name}　/　{project.name}</small><b>{s.at}</b></span>
      </div>
      <div className="scroll">{book[index].map((f,i)=>
        <p key={i} className={f.who==='me'?'my-line':f.who==='narrator'?'book-note':''}>
          {f.who!=='narrator'&&<b>{f.who==='me'?'我':profiles[f.who].name}</b>}
          {f.text}
        </p>)}</div>
    </div>
  </section>
}
export function DuetMenu(){
  const g=useGame(),image=useArt(),{open,close,play}=useUI()
  const [page,visit]=useState<number>()
  const p=g.partner
  if(!p)return <div className="duet-preview">
    <h3>一件想和你做完的事</h3>
    <p>确定关系并完成第四次私人邀约后，从第 13 周起，用三个晚上一同做一件纪念品。第二晚就能带回办公室。</p>
    <div>{leads.map(id=><article key={id}>
      <img src={image(makeArt(id,'after'))} alt=""/>
      <div><small>{cast[id].name}</small><h3>{personal[id].name}</h3><p>{personal[id].intro}</p></div>
    </article>)}</div>
    <button className="soft" onClick={()=>open('invite')}><Heart/>私人邀约<ChevronRight/></button>
  </div>
  if(page!==undefined)return <BookReader p={p} book={duetRecord(g,p)} close={()=>visit(undefined)} first={page}/>
  const d=personal[p],n=g.duet?.weeks.length??0
  const decisions=progressOf(g,p),ready=!duetLock(g)
  const gift=tokens[p]
  return <div className="duet-menu">
    <div className="duet-photo">
      <img alt="" src={image(makeArt(p,g.meetings[p]>=4?'together':'night'))}/>
      <div>
        <small>和{cast[p].name}的三个晚上</small>
        <h3>{d.name}</h3>
        <p>{d.intro}</p>
      </div>
    </div>
    <section className="duet-detail">
      <div className="kept-object">
        <FurnitureIcon kind={gift.key}/>
        <div><b>{gift.name}</b><p>{n<2?'第二晚送达两城的装修仓库。':besidePartner(g,p)?'已摆在她的工位附近，专注 +9。':'已送达。摆在她的工位三格内，专注 +9。'}{n<3?'摆放会改变第三晚的对话。':''}</p></div>
      </div>
      <div className="our-path">{d.stages.map((part,i)=>
        <button key={part.at} className={i===n?'now':''} onClick={()=>visit(i)} disabled={!decisions[i]}>
          <i>{decisions[i]?<Check/>:pad(i+1)}</i>
          <span><strong>{part.at}</strong><small>{decisions[i]?'第 '+g.duet!.weeks[i]+' 周　·　'+decisions[i]![0]:i===n?duetLock(g)||'今晚有空':'未赴约'}</small></span>
          {decisions[i]?<BookOpen/>:i===n?<MapPin/>:null}
        </button>)}</div>
      <div className="duet-bottom">
        <p>{n===3?'已收进回忆相册的「结局记录 → 私人来信」。':g.week>30+n?'剩下的夜晚不够完成整个计划，依然可以赴约。':'每周一晚，和街角见面、灯会邀约共用。可点已完成的记录重温。'}</p>
        {n<3&&<button className="primary" disabled={!ready} onClick={()=>{
          const next=meetTonight(g)
          if(next!==g){play(next);close()}
        }}><MoonStar/>赴约 · 第 {n+1} 晚</button>}
      </div>
    </section>
  </div>
}
