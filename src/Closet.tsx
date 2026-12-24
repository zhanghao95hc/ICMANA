import {useEffect,useState} from 'react'
import {Check,ChevronLeft,ChevronRight,LockKeyhole,Shirt,X} from 'lucide-react'
import {cast, makeArt, moments} from './model.ts'
import type {Lead, Moment} from './model.ts'
import {Backdrop, cycles, IconButton, useArt, useUI} from './ui.tsx'
import {albumHints,unlockHint} from './Library.tsx'

export function Closet(){
  const {chosen,library,back,setOptions,update,toast}=useUI()
  const {album,settings}=library
  const image=useArt()
  const [p,set]=useState(chosen)
  const [m,preview]=useState<Moment>(album.wardrobe?.[chosen]??'cover')
  const [all,expand]=useState(false)
  useEffect(()=>{
    if(!all)return
    const escape=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.stopImmediatePropagation();expand(false)}
    }
    window.addEventListener('keydown',escape,true)
    return ()=>window.removeEventListener('keydown',escape,true)
  },[all])
  const cycle=(q:Lead)=>{set(q);preview(album.wardrobe?.[q]??'cover')}
  function apply(){
    update({...library,album:{...album,pinned:p,wardrobe:{...album.wardrobe,[p]:m}}})
    back()
    toast('已设置 '+cast[p].name+' · '+cast[p].cuts[moments.indexOf(m)])
  }
  return <section className="fullscreen-layer closet" role="dialog" aria-modal="true" aria-label="角色衣橱">
    <Backdrop art={makeArt(p,m)}/>
    <div className="outfit-selector">
      <div className="closet-heading"><Shirt/>角色衣橱
        <div className="tabs" role="group" aria-label="人物美术">
          <button aria-pressed={settings.edition==='family'} onClick={()=>setOptions({edition:'family'})}>全年龄版</button>
          <button aria-pressed={settings.edition==='original'} onClick={()=>setOptions({edition:'original'})}>原版</button>
        </div>
      </div>
      <div className="outfit-who">
        <IconButton label="上一位角色" onClick={()=>cycle(cycles(p,-1))}><ChevronLeft/></IconButton>
        <h2>{cast[p].name}</h2>
        <IconButton label="下一位角色" onClick={()=>cycle(cycles(p,1))}><ChevronRight/></IconButton>
      </div>
      <div className="scroll outfit-tiles" key={p}>
        {(['cover','gala',...moments.filter(s=>s!=='cover'&&s!=='gala')] as Moment[]).map(s=>{
          const id=makeArt(p,s)
          const visible=s==='gala'||album.unlocked.includes(id)
          const label=s==='gala'?'发布会':s==='holiday'?'假日':s==='trip'?'出差':s==='cover'?'日常':albumHints[s]
          return <button key={s} disabled={!visible} aria-pressed={m===s} onClick={()=>preview(s)}>
            {visible?<><img src={image(id)} alt=""/><span>{label}</span>{s===(album.wardrobe?.[p]??'cover')&&<Check/>}</>:<><LockKeyhole/><small>{unlockHint(p,s)}</small></>}
          </button>
        })}
      </div>
      <div className="outfit-set"><span>{cast[p].cuts[moments.indexOf(m)]}</span><button className="primary" onClick={apply}>设为主视觉</button></div>
      <small>日常、发布会可直接试穿。其余造型随故事解锁。</small>
    </div>
    <IconButton label="关闭" onClick={back} className="closet-close"><X/></IconButton>
    <button className="soft closet-view" onClick={()=>expand(true)}>看原图</button>
    {all&&<button className="closet-full" onClick={()=>expand(false)} aria-label="返回衣橱"><img src={image(makeArt(p,m))} alt=""/></button>}
  </section>
}
