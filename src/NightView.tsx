import {memo,useMemo} from 'react'
import type {ReactNode} from 'react'
import {ChevronRight,Clock3,MoonStar,Mail,MessageCircle,Send} from 'lucide-react'
import {cast,leads,pad} from './model.ts'
import type {Game,Lead} from './model.ts'
import {useGame,useUI,css} from './ui.tsx'
import {W,H} from './pixelRoom.ts'
import {paintNight} from './afterLight.ts'
import {lastLetter} from './postscript.ts'
import {letters,morningAfter} from './letters.ts'
import {inbox,nextLetter} from './dates.ts'
import {nightTarget,reserved,visited} from './dateTime.ts'
import {useArtClock} from './useArtClock.ts'

export const NightView=memo(function NightView({id,part,reply=0,still=false,ambient=false}:{id:Lead,part:number,reply?:number,still?:boolean,ambient?:boolean}){
  const {library,layer}=useUI()
  const draw=useMemo(()=>paintNight(id,part,reply),[id,part,reply])
  const ref=useArtClock(draw,still||library.settings.reduce||(!ambient&&layer!=='post'))
  return <canvas className="after-picture" width={W} height={H} ref={ref} aria-label={letters[id].place} role="img"/>
})

export function mailStatus(g:Game,id:Lead){
  const {open,part,locked,last}=nextLetter(g,id)
  const hold=open?.booked
  const due=hold===g.week
  const missed=hold!==undefined&&hold<g.week
  const echo=!!last&&last.week+1===g.week&&!open
  const label=g.phase==='end'?part===5?'季末寄语':last?'回看 '+part+' 晚':'暂无记录':
    due?'今晚有约':missed?'可重新约':hold?'约在第 '+hold+' 周':open?'待定时间':echo?(part===5?'收到长信':'收到回信'):
    !locked?'新短讯':last?.week===g.week?'今晚见过':part===5?'五晚长信':locked
  const show=!!last&&(g.phase==='end'||!!locked&&!open)
  const headline=show?last.part:Math.min(part,4)
  const story=letters[id].nights[headline]
  const preview=g.phase==='end'?story.title:
    due?story.title+' · 今晚可以赴约，临时有事也能改期':
    missed?'上次没赶上，约个新时间吧。':open?story.texts[open.reply][1]:
    show&&last.week===g.week?story.answers[last.answer][1]:
    show?morningAfter(last):locked||story.sms
  return {label,preview,part:headline,newMail:!!(!locked&&!open||echo||due)&&g.phase!=='end'}
}

export function PostLink({id,small=false,children}:{id?:Lead,small?:boolean,children?:ReactNode}){
  const g=useGame(),{open}=useUI()
  const lead=id??(g.phase==='end'?lastLetter(g)?.id:reserved(g)?.id)??inbox(g)[0]
  const state=mailStatus(g,lead)
  return <button className={'post-link'+(small?' mini':'')} onClick={()=>open('post',leads.indexOf(lead))} aria-label="下班短讯" style={css({'--tone':cast[lead].color})}>
    {!small&&<NightView id={lead} part={state.part} still/>}
    <span className="post-link-copy"><b>{state.newMail?<Mail/>:<MessageCircle/>}下班短讯
      {!id&&<strong>{cast[lead].name}</strong>}<em>{state.label}</em></b>
      {!small&&<span>{children??state.preview}</span>}
    </span>
    {!small&&<small><MoonStar/>{g.phase==='end'?'本季留影':g.phase==='report'?'查看回信':'免费 · 每周共用一晚'}</small>}<ChevronRight/>
  </button>
}

export function NightNotice({week,cta='查看约定'}:{week?:number,cta?:string}){
  const g=useGame(),{open}=useUI()
  const today=week??g.week
  const kept=visited(g,today)
  if(kept){
    const {id,part,reply}=kept
    return <button className="post-notice night-kept" onClick={()=>open('post',nightTarget(today))} style={css({'--tone':cast[id].color})}>
      <NightView id={id} part={part} reply={reply} still/>
      <span>{cast[id].name} · {letters[id].nights[part].title}</span>
      <b>看留影</b><ChevronRight/></button>
  }
  const d=reserved(g,today)
  if(!d)return null
  const missed=today<g.week
  return <button className="post-notice" onClick={()=>open('post',leads.indexOf(d.id))}>
    <Clock3/><span>第 {pad(today)} 周 · {cast[d.id].name}{missed?'那晚没见到你':'约你去'+letters[d.id].place.split(' · ').at(-1)}</span>
    <b>{missed?'重新约':cta}</b><ChevronRight/></button>
}

export function Stamp({id}:{id:Lead}){
  const g=useGame()
  const {newMail,label}=mailStatus(g,id)
  return newMail?<i className="cast-post" title={label} aria-hidden><Send/><em>{label}</em></i>:null
}
