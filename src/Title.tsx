import {EditionPrints} from './ClosetLink.tsx'
import {editionName,version} from './release.ts'
import {collection,dressName,lookOn,styledArt,wallet} from './wardrobe.ts'
import {balanceText,Locket,SeasonLight,SeasonMark} from './SeasonArt.tsx'
import {isSeason,seasonsOf} from './seasons.ts'
import {reserved} from './dateTime.ts'
import {turn} from './venture.ts'
import {useEffect,useState} from 'react'
import {ChevronLeft, ChevronRight, FolderClosed, Image as Picture, Play, RotateCcw, Settings, Ship, Shirt} from 'lucide-react'
import { profiles, productName, pad } from './model.ts'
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
  const {library,select,open,trial,begin,play,layer}=useUI()
  const {auto,album,settings}=library
  const image=useArt()
  const chosen=album.pinned??'shen'
  const night=auto?.game.phase==='plan'?reserved(auto.game):undefined
  const shot=auto?.game.script[0]?.art
  const storyTitle=shot==='noodles'?'临街面馆':shot==='rooftop'?'天台放映':undefined
  const look=lookOn(library,chosen)
  const {balance}=wallet(library)
  const {count,total}=collection(library)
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
    if(layer)return
    const preload=window.setTimeout(()=>[-1,1].forEach(n=>{
      const img=new Image()
      img.src=image(styledArt(library,cycles(chosen,n)))
    }),520)
    return()=>clearTimeout(preload)
  },[image,chosen,layer,library])
  return <section className="screen title-screen" data-look={look} aria-label="主菜单">
    <Backdrop art={styledArt(library,chosen)} className="cover-picture"/>
    <div className="title-shade"/>
    {!layer&&!settings.reduce&&(isSeason(look)?<SeasonLight look={look}/>:<EveningLight/>)}
    <div className="title-logo"><h1 className="sr">心动阈值 · SILICON HEARTS</h1><img alt="" src={image('title')} fetchPriority="high"/></div>
    <Tools/>
    <nav className={'main-nav '+(auto?'returning':'')} aria-label="主菜单选项">
      {menu.map(({name,Icon,run},i)=><button aria-label={name} key={name} className={cursor===i?'lit':''} onFocus={()=>setCursor(i)} onMouseEnter={()=>setCursor(i)} onClick={run}>
        <span className="menu-point"/><span className="menu-ray" aria-hidden="true"/><Icon/><span>{name}</span>{name==='继续游戏'&&auto&&<small className="resume-caption">{storyTitle??(night?profiles[night.id].name+'有约':auto.game.growth?.after?'长期经营':auto.game.phase==='end'&&auto.game.week===32?'终点':productName(auto.game))} · 第 {pad(turn(auto.game))} 周</small>}
      </button>)}
    </nav>
    <div className="edition-actions">
    <button className="edition-link" onClick={()=>open('edition')} aria-label={'新版指南 · '+editionName+' '+version}>
      <EditionPrints p={chosen}/>
      <SeasonMark season={isSeason(look)?look:'spring'}/>
      <span>新版指南</span><small>{version}</small><ChevronRight/>
    </button>
    <button className="port-link" onClick={()=>open(trial?'checkIn':'harbor')} aria-label={trial?'试玩区 · 返回完整模式':'试玩与旧档迁移'}>
      <Ship/><span>{trial?'试玩区 · 返回':'试玩与迁移'}</span><ChevronRight/>
    </button>
    </div>
    <div className="person-select" style={css({'--tone':inkOf(chosen)})}>
      <div className="cover-outfit" key={chosen+look}>
        {isSeason(look)?<><SeasonMark season={look}/>{seasonsOf[chosen][look].place}<i/></>:null}
        <span>{dressName(chosen,look)}</span><small>{count} / {total}</small>
      </div>
      <div className="cover-detail">
        <div className="who" key={chosen} aria-live="polite"><strong>{profiles[chosen].name}</strong><span>{profiles[chosen].role}</span></div>
        <button className="closet-open" aria-label="角色衣橱" onClick={()=>open('closet')}><Shirt/><strong>角色</strong>衣橱<i/>{settings.edition==='family'?'全年龄版':'原版'}{balance>0&&<span><Locket/>{balanceText(balance)}</span>}</button>
      </div>
      <div className="cover-strip">
        <IconButton label="上一位角色" onClick={()=>select(cycles(chosen,-1))}><ChevronLeft/></IconButton>
        <CastStrip p={chosen} change={select}/>
        <IconButton label="下一位角色" onClick={()=>select(cycles(chosen,1))}><ChevronRight/></IconButton>
      </div>
    </div>
  </section>
}
