import {useEffect,useState} from 'react'
import {FolderClosed,Image as Picture, Play, RotateCcw, Settings, TrainFront, Waves, Shirt} from 'lucide-react'
import { makeArt, leads } from './model.ts'
import { Backdrop, cycles, PersonSelect, Tools, useArt, useUI } from './ui.tsx'

export function Title(){
  const {library:{auto,album,settings},chosen,select,open,begin,beginSequel,beginCoast,play,layer}=useUI()
  const image=useArt()
  const look=album.wardrobe?.[chosen]??'cover'
  const [cursor,setCursor]=useState(0)
  const menu=[
    ...(auto?[{name:'继续游戏',Icon:RotateCcw,run:()=>play(auto.game,auto)}]:[]),
    {name:'开始游戏',Icon:Play,run:begin},
    {name:'双城来信',Icon:TrainFront,run:()=>beginSequel()},
    {name:'候鸟归航',Icon:Waves,run:()=>beginCoast()},
    {name:'读取存档',Icon:FolderClosed,run:()=>open('load')},
    {name:'回忆相册',Icon:Picture,run:()=>open('album')},
    {name:'游戏设置',Icon:Settings,run:()=>open('settings')}
  ]
  useEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(layer||e.target instanceof HTMLInputElement||e.altKey||e.ctrlKey||e.metaKey)return
      if(e.key==='ArrowRight'||e.key==='ArrowLeft')select(cycles(chosen,e.key==='ArrowRight'?1:-1))
      else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        const index=(cursor+(e.key==='ArrowUp'?-1:1)+menu.length)%menu.length
        setCursor(index)
        document.querySelectorAll<HTMLButtonElement>('.main-nav button')[index]?.focus({preventScroll:true})
      }else if(e.key==='Enter'&&!(e.target instanceof HTMLButtonElement))menu[cursor]?.run()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown',handle)
    return()=>window.removeEventListener('keydown',handle)
  })
  useEffect(()=>{
    const preload=window.setTimeout(()=>leads.forEach(p=>{const img=new Image();img.src=image(makeArt(p,album.wardrobe?.[p]??'cover'))}),500)
    return()=>clearTimeout(preload)
  },[image,album.wardrobe])
  return <section className="screen title-screen" aria-label="主菜单">
    <Backdrop art={makeArt(chosen,look)} className="cover-picture"/>
    <div className="title-shade"/>
    <div className="title-logo"><h1 className="sr">心动阈值 · SILICON HEARTS</h1><img alt="" src={image('title')} fetchPriority="high"/></div>
    <Tools/>
    <nav className={'main-nav '+(menu.length>6?'returning':'')} aria-label="主菜单选项">
      {menu.map(({name,Icon,run},i)=><button aria-label={name} key={name} className={cursor===i?'lit':''} onFocus={()=>setCursor(i)} onMouseEnter={()=>setCursor(i)} onClick={run}>
        <span className="menu-point"/><Icon/><span>{name}</span>{name==='双城来信'&&<small className="chapter-badge">Ⅱ</small>}{name==='候鸟归航'&&<small className="chapter-badge new-voyage">Ⅲ</small>}
      </button>)}
    </nav>
    <button className="closet-open" aria-label="角色衣橱" onClick={()=>open('closet')}><Shirt/>衣橱<i/>{settings.edition==='family'?'全年龄版':'原版'}</button>
    <PersonSelect p={chosen} change={select}/>
  </section>
}
