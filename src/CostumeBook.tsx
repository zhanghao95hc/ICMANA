import {createPortal} from 'react-dom'
import type {ReactNode} from 'react'
import {useLayoutEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,Clapperboard,Maximize2,X} from 'lucide-react'
import {byNote} from './breakroom.ts'
import {profiles,pad} from './model.ts'
import type {Edition,Identity} from './model.ts'
import {supperPage} from './supper.ts'
import {costumeCast,lookTitle,sampleNote} from './storyLooks.ts'
import type {Part,StoryLook} from './storyLooks.ts'
import {IconButton,useUI} from './ui.tsx'
import {Costume} from './Costume.tsx'

type NotePreview={place:string,title:string}
function setting(id:Identity,part:Part,preview?:NotePreview){
  if(preview)return {place:preview.place,title:preview.title,path:'这套衣装出现在「工位之间」。关闭图集，继续读这一页。'}
  if(id==='du'||id==='cheng'||id==='gao'||id==='su'){
    const n=byNote.get(sampleNote(id,part)!)!
    return {place:n.place,title:n.title,path:'入职后留意「本周小事」，在办公室按 J 可重读手记。'}
  }
  return {place:part?'天台放映':'临街面馆',title:supperPage({id,week:0,part}).title,
    path:part?'吃面两周后可再约恋人、好感达 28 或已私人邀约过的同伴。':'第 3 周起，在「下班以后 → 散场以后」约饭。'}
}

export function SceneCostumeLink({look,note,children}:{look:StoryLook,note?:NotePreview,children?:ReactNode}){
  const [open,show]=useState(false)
  const {library,setOptions}=useUI()
  const title=lookTitle(look.id,look.part,library.settings.edition)
  return <>
    <button className={children?'supper-poster':'jot-costume'} aria-haspopup="dialog" title={title+' · 查看剧情衣装'}
      aria-label={'查看剧情衣装 · '+profiles[look.id].name} onClick={()=>show(true)}>
      {children}<Maximize2 className="costume-more"/>
    </button>
    {open&&<CostumeBook start={look.id} initialPart={look.part} note={note} changeEdition={edition=>setOptions({edition})} close={()=>show(false)}/>}
  </>
}

type Props={start:Identity,note?:NotePreview,initialPart?:Part,changeEdition:(e:Edition)=>void,close:()=>void}
export function CostumeBook({start,note,initialPart,changeEdition,close}:Props){
  const {edition,reduce}=useUI().library.settings
  const [id,select]=useState(start)
  const [part,choose]=useState<Part>(initialPart??0)
  const [zoom,expand]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const index=costumeCast.indexOf(id)
  const entry=(k:Part)=>setting(id,k,id===start&&k===initialPart?note:undefined)
  const scene=entry(part)
  const title=lookTitle(id,part,edition)
  function move(step:number){
    const n=(index*2+part+step+costumeCast.length*2)%(costumeCast.length*2)
    select(costumeCast[Math.floor(n/2)])
    choose(n%2===0?0:1)
  }
  function exit(){if(zoom)expand(false);else close()}
  useLayoutEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  useLayoutEffect(()=>{
    const el=dialog.current!
    el.querySelector<HTMLButtonElement>('.costume-print')?.focus({preventScroll:true})
  },[zoom])
  return createPortal(<dialog className={'costume-book'+(reduce?' reduced':'')} data-zoom={zoom} ref={dialog} aria-label="剧情衣装"
    onCancel={e=>{e.preventDefault();exit()}} onKeyDown={e=>{
      e.stopPropagation()
      if(e.ctrlKey||e.metaKey||e.altKey)return
      if(e.key==='Escape'){if(!e.repeat)exit()}
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight')move(e.key==='ArrowLeft'?-1:1)
      else return
      e.preventDefault()
    }}>
    <div className="costume-view">
      <button className="costume-print" aria-label={zoom?'收起大图':'放大剧情立绘'} aria-expanded={zoom} onClick={()=>expand(!zoom)}>
        <Costume id={id} part={part}/>{!zoom&&<Maximize2/>}
      </button>
      <div className="costume-turn">
        <IconButton label="上一套剧情衣装" onClick={()=>move(-1)}><ChevronLeft/></IconButton>
        <span>{pad(index*2+part+1)}　/　20</span>
        <IconButton label="下一套剧情衣装" onClick={()=>move(1)}><ChevronRight/></IconButton>
      </div>
    </div>
    {!zoom&&<section className="costume-panel scroll">
      <header><h2><Clapperboard/>剧情衣装</h2>
        <div className="closet-mode" role="group" aria-label="剧情衣装版本">
          <button aria-pressed={edition==='family'} onClick={()=>changeEdition('family')}>全年龄版</button>
          <button aria-pressed={edition==='original'} onClick={()=>changeEdition('original')}>原版</button>
        </div>
      </header>
      <div className="costume-name" aria-live="polite">
        <span>{profiles[id].name}　·　{profiles[id].role}</span>
        <h3>{title}</h3>
      </div>
      <div className="costume-cuts" role="group" aria-label="选择剧情">
        {([0,1] as const).map(k=>{
          const s=entry(k)
          return <button key={k} aria-pressed={k===part} onClick={()=>choose(k)}>
            <Costume id={id} part={k} decorative/>
            <span><small>{s.place}</small>{s.title}</span>
          </button>
        })}
      </div>
      <p className="costume-route">{scene.path}</p>
      <nav aria-label="剧情人物">{costumeCast.map(k=><button key={k} aria-pressed={id===k} onClick={()=>select(k)}>
        <Costume id={k} part={part} decorative/>{profiles[k].name}
      </button>)}</nav>
      <p className="costume-hint">免费查看。剧情结束后恢复日常穿搭。</p>
    </section>}
    <IconButton label={zoom?'退出大图':initialPart===undefined?'返回角色衣橱':'关闭剧情衣装'} className="costume-close" onClick={exit}><X/></IconButton>
  </dialog>,document.body)
}
