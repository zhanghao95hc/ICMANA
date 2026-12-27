import {NightView} from './NightView.tsx'
import {Machine} from './Workcell.tsx'
import {reserved} from './dateTime.ts'
import {Memento} from './Memento.tsx'
import {turn} from './venture.ts'
import {useEffect,useState} from 'react'
import {ChevronLeft, ChevronRight, FolderClosed, Image as Picture, Play, RotateCcw, Settings, Shirt} from 'lucide-react'
import { outfitArt, featured, leads, profiles, productName, pad } from './model.ts'
import { Backdrop, CastStrip, css, cycles, IconButton, inkOf, Tools, useArt, useUI } from './ui.tsx'

function EveningLight(){
  return <div className="evening-light" aria-hidden="true">
    {Array.from({length:18},(_,i)=><i key={i} style={{
      left:((i*17)%47)+1+'%',top:(37*i)%86+10+'%',width:(i%5===0?7:2+i%3)+'px',
      animationDuration:(12+i%7)+'s',animationDelay:-(3+i*2.6)+'s'
    }}/>)}
  </div>
}

export function Title(){
  const {library:{auto,album,settings},select,open,begin,play,layer}=useUI()
  const image=useArt()
  const chosen=album.pinned??'shen'
  const night=auto?.game.phase==='plan'?reserved(auto.game):undefined
  const selected=leads.find(id=>id===chosen)
  const look=album.wardrobe?.[chosen]??'cover'
  const [cursor,setCursor]=useState(0)
  const menu=[
    ...(auto?[{name:'继续游戏',Icon:RotateCcw,run:()=>play(auto.game,auto)}]:[]),
    {name:'开始游戏',Icon:Play,run:begin},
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
    const preload=window.setTimeout(()=>featured.forEach(p=>{const img=new Image();img.src=image(outfitArt(p,album.wardrobe?.[p]??'cover'))}),500)
    return()=>clearTimeout(preload)
  },[image,album.wardrobe])
  return <section className="screen title-screen" aria-label="主菜单">
    <Backdrop art={outfitArt(chosen,look)} className="cover-picture"/>
    <div className="title-shade"/>
    {!layer&&!settings.reduce&&<EveningLight/>}
    <div className="title-logo"><h1 className="sr">心动阈值 · SILICON HEARTS</h1><img alt="" src={image('title')} fetchPriority="high"/></div>
    <Tools/>
    <nav className={'main-nav '+(auto?'returning':'')} aria-label="主菜单选项">
      {menu.map(({name,Icon,run},i)=><button aria-label={name} key={name} className={cursor===i?'lit':''} onFocus={()=>setCursor(i)} onMouseEnter={()=>setCursor(i)} onClick={run}>
        <span className="menu-point"/><span className="menu-ray" aria-hidden="true"/><Icon/><span>{name}</span>{name==='继续游戏'&&auto&&<small className="resume-caption">{night?profiles[night.id].name+'有约':auto.game.growth?.after?'长期经营':auto.game.phase==='end'&&auto.game.week===32?'终点':productName(auto.game)} · 第 {pad(turn(auto.game))} 周</small>}
      </button>)}
    </nav>
    <button className="edition-link" onClick={()=>open('edition')} aria-label="等你下班 · 3.11.0 新玩法">
      {selected?<NightView id={selected} part={0} still={!!layer} ambient/>:
        <Machine tool={chosen==='du'?'sort':'tape'} site="bay" live still={!!layer}/>}
      <Memento kind="tape"/>
      <span>等你下班</span><small>3.11.0</small><ChevronRight/>
    </button>
    <div className="person-select" style={css({'--tone':inkOf(chosen)})}>
      <div className="cover-detail">
        <div className="who" key={chosen} aria-live="polite"><strong>{profiles[chosen].name}</strong><span>{profiles[chosen].role}</span></div>
        <button className="closet-open" aria-label="角色衣橱" onClick={()=>open('closet')}><Shirt/>衣橱<i/>{settings.edition==='family'?'全年龄版':'原版'}</button>
      </div>
      <div className="cover-strip">
        <IconButton label="上一位角色" onClick={()=>select(cycles(chosen,-1))}><ChevronLeft/></IconButton>
        <CastStrip p={chosen} change={select}/>
        <IconButton label="下一位角色" onClick={()=>select(cycles(chosen,1))}><ChevronRight/></IconButton>
      </div>
    </div>
  </section>
}
