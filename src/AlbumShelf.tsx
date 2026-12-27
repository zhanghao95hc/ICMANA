import {useLayoutEffect,useRef,useState} from 'react'
import {
  ArrowUpRight, Building2, Camera, CircuitBoard, Flower2, Heart, Headphones, KeyRound,
  LampDesk, ListFilter, LockKeyhole, Mail, MapPin, Mic, Moon, Music2, Ship, Shirt, Sparkles, Sun, TrainFront, Waves
} from 'lucide-react'
import {AlbumCloset} from './ClosetLink.tsx'
import {catalogue,isAvailable,styleFor} from './wardrobe.ts'
import {pad} from './model.ts'
import type {Artwork, Moment} from './model.ts'
import {Backdrop, useArt, useUI} from './ui.tsx'

const motif={
  cover:Camera,work:LampDesk,field:Headphones,date:Flower2,crisis:Waves,
  night:Moon,together:Heart,gala:Mic,trip:TrainFront,holiday:Sun,isle:Ship,
  after:Building2,festival:Sparkles,end:Mail,evening:Music2,pair:TrainFront
} satisfies Record<Moment|'evening'|'pair',typeof Camera>

type Photo={art:Artwork,title:string,hint:string}
type Props={pages:Photo[],seen:Artwork[],show:(p:Artwork)=>void,featured?:Artwork,only:boolean,filter:(only:boolean)=>void}

export function AlbumShelf({pages,seen,show,featured,only,filter}:Props){
  const last=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    if(last.current){
      last.current.focus({preventScroll:true})
      last.current.scrollIntoView({block:'nearest'})
    }
  },[featured])
  const [focus,select]=useState<Artwork>()
  const image=useArt(),{library,open}=useUI()
  const {album}=library
  const person=styleFor(pages[0].art)?.p??'du'
  const pick=focus&&seen.includes(focus)?focus:featured&&seen.includes(featured)?featured:seen[0]
  const active=pages.find(entry=>entry.art===pick)
  const current=active?pages.indexOf(active)+1:0

  return <div className="album-shelf">
    {active?<button className="album-feature" onClick={()=>show(active.art)} aria-label={'欣赏'+active.title}>
      <Backdrop art={active.art}/>
      <span className="frame-caption">
        <small>收藏 {pad(current)} {album.frames[active.art]?.length?'　·　可重温对白':''}</small>
        <b>{active.title}<ArrowUpRight/></b>
      </span>
    </button>:<div className="album-feature no-print">
      <Backdrop art="office"/><span className="frame-caption"><small>同事合影</small><b>等你来报到</b></span>
    </div>}
    <div className="album-contact">
      <div className="album-count">
        <span><Camera/>已收藏 <b>{pad(seen.length)}</b> / {pad(pages.length)}</span>
        <i aria-hidden="true"><i style={{width:100*seen.length/pages.length+'%'}}/></i>
        <AlbumCloset p={person==='du'&&album.pinned==='su'?'su':person}/>
        <button aria-pressed={only} onClick={()=>filter(!only)}><ListFilter/>只看已收藏</button>
      </div>
      <div className="scroll photo-grid" key={String(only)}>
        {pages.map(({art,title,hint},i)=>{
          const unlocked=seen.includes(art)
          if(only&&!unlocked)return null
          const item=styleFor(art)
          const owned=item&&isAvailable(library,item.p,item.m)
          const action=owned?'衣橱已有':item?'查看衣装':'尚未解锁'
          const kind=art.split('-')[1] as keyof typeof motif
          const Mark=motif[kind]??MapPin
          return <button key={art} ref={art===featured?last:null} disabled={!unlocked&&!item} className={pick===art?'selected-print':!unlocked&&item?'linked-look':''}
            onPointerEnter={()=>{if(unlocked)select(art)}} onFocus={()=>{if(unlocked)select(art)}} onClick={()=>{
              if(unlocked)show(art)
              else if(item)open('closet',catalogue.indexOf(item))
            }}
            aria-label={unlocked?pad(i+1)+' '+title:pad(i+1)+' 尚未解锁 '+hint+(item?' · '+action:'')}>
            {unlocked?<img src={image(art)} alt={title}/>:<span className="locked">
              <Mark/><small>{hint}</small><LockKeyhole/>
            </span>}
            <span className="photo-name"><em>{pad(i+1)}</em>{unlocked?title:item?<><Shirt/>{action}{!owned&&<b>{item.cost}</b>}</>:'尚未解锁'}</span>
          </button>
        })}
        {only&&!seen.length&&<div className="no-prints"><CircuitBoard/>还没有收藏这组照片
          <button className="soft" onClick={()=>filter(false)}><KeyRound/>查看解锁条件</button>
        </div>}
      </div>
    </div>
  </div>
}
