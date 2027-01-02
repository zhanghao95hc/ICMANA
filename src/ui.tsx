import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Gauge, Maximize, Minimize, Music, Music3, Volume1, Volume2, VolumeX, X } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import type {Landscape,Still} from './cityRoll.ts'
import {focalHeight} from './cityRoll.ts'
import {avatarFrame,portraitX} from './portrait.ts'
import type {DressArt} from './wardrobe.ts'
import {lookOn,styledArt} from './wardrobe.ts'
import type { Game, Moment, Options, Lead, Identity, Featured, Speaker } from './model.ts'
import { featured, profiles, cast, isLead, isFeatured } from './model.ts'
import type { Library, Saved } from './storage.ts'
import { image,proof } from './sound.ts'

export type Layer='supper'|'relay'|'harbor'|'checkIn'|'cell'|'phone'|'post'|'coach'|'spot'|'orders'|'capital'|'agenda'|'sampleBook'|'daybook'|'foundry'|'firm'|'staffing'|'portfolio'|'markets'|'showroom'|'showroom-bay'|'showroom-river'|'sample-tide'|'sample-rail'|'sample-bird'|'chronicle'|'lights'|'duet'|'repair'|'evenings'|'ticket'|'difficulty'|'brief'|'chart'|'deskmates'|'office'|'recruit'|'media'|'mail'|'closet'|'bridge'|'clock'|'save'|'load'|'album'|'settings'|'guide'|'edition'|'menu'|'history'|'archive'|'notes'|'scope'|'lab'|'ops'|'city'|'invite'|'schedule'|'board'|'bench'|'confirm'
export type Request={title:string,body:ReactNode,ok:string,run:()=>void,backup?:()=>void,backupLabel?:string,alternative?:{label:string,run:()=>void}}
export type UI={
  game:Game|null
  trial:boolean
  switchMode:()=>void
  transfer:()=>void
  library:Library
  layer?:Layer
  blocked:string
  storage:Pick<ReturnType<typeof import('./useVault.ts').useVault>,'status'|'review'|'reload'|'waiting'> & {rescue?:(import('./vault.ts').Rescue & {raw:string})}
  open:(l:Layer,target?:number,lesson?:string)=>void
  followTip?:string
  closetTarget?:number
  purchase:(p:Featured,m:import('./wardrobe.ts').Dress)=>Promise<boolean>
  wardrobeGain?:number
  wardrobeRefund?:number
  postTarget?:number
  staffLetter?:number
  noteWeek?:number
  agendaPage?:number
  sampleWeek?:number
  recruitDesk?:number
  back:()=>void
  close:()=>void
  begin:()=>void
  play:(g:Game,loaded?:Saved,readLine?:boolean)=>Promise<boolean>
  rewind?:()=>void
  briefTab:number
  chooseBrief:(v:number)=>void
  setOptions:(o:Partial<Options>)=>void
  update:(l:Library,kind?:import('./vault.ts').SaveKind)=>Promise<boolean>
  home:()=>void
  toast:(text:string)=>void
  ask:(r:Request)=>void
  request?:Request
  chosen:Lead
  select:(p:Featured)=>void
}
export const Context=createContext<UI|null>(null)
export function useUI(){return useContext(Context)!}
export function useGame(){return useUI().game!}
export const cycles=(p:Featured,n:number)=>featured[(featured.indexOf(p)+n+featured.length)%featured.length]
export const css=(v:Record<string,string|number>)=>v as CSSProperties
// Horizontal subject coordinates in each 16:9 negative. Leave room for a held
// prop (headphones, belay clip or lantern) where it's part of the conversation.
const subjects:Record<Lead,Partial<Record<Moment,number>>>={
  shen:{after:59,festival:63,cover:64,work:64,field:59,date:56,crisis:54,night:55,together:60,end:62,gala:64,trip:66,holiday:64},
  xia:{after:63,festival:68,cover:68,work:58,field:63,date:66,crisis:65,night:64,together:56,end:58,gala:65,trip:65,holiday:64},
  xu:{after:63,festival:64,cover:68,work:72,field:63,date:58,crisis:61,night:61,together:58,end:68,gala:65,trip:66,holiday:62},
  lin:{after:60,festival:61,cover:68,work:65,field:61,date:62,crisis:66,night:63,together:62,end:64,gala:64,trip:66,holiday:65},
  chi:{after:65,festival:63,cover:65,work:61,field:65,trip:66,gala:65},
  tao:{after:57,festival:62,cover:66,work:68,field:64,trip:66,gala:65}
}
export function useArt(){
  const {edition}=useUI().library.settings
  return useCallback((id:string)=>image(id,edition),[edition])
}
type BackdropProps={art:DressArt|Still,className?:string,focus?:number}
export function Backdrop(props:BackdropProps){
  return <Picture key={useUI().library.settings.edition} {...props}/>
}
function Picture({art,className='',focus}:BackdropProps){
  const image=useArt(),edition=useUI().library.settings.edition
  const [shown,show]=useState(art)
  const [last,setLast]=useState<DressArt|Still>()
  useEffect(()=>{
    if(shown===art)return
    let live=true
    const img=new Image()
    img.src=image(art)
    const done=()=>{if(live){setLast(shown);show(art)}}
    img.decode().then(done,done)
    return ()=>{live=false}
  },[art,shown,image])
  useEffect(()=>{
    const t=window.setTimeout(()=>setLast(undefined),550)
    return ()=>clearTimeout(t)
  },[shown])
  function pos(key:DressArt|Still){
    const [who,shot]=key.split('-') as [Lead,Moment]
    const center=shot&&isFeatured(who)?portraitX(who,shot,edition):who in profiles?profiles[who].focus:54
    const prop=subjects[who]?.[shot]??center
    const x=focus??center+Math.max(-2,Math.min(2,(prop-center)*.45))
    return css({'--focus':x+'%','--shift':(50-x)*16/9+'cqh'})
  }
  return <div className={'backdrop '+className} aria-hidden="true">
    {last&&<img className="past" key={last} src={image(last)} alt="" style={pos(last)}/>}
    <img key={shown} alt="" className={last?'arriving':''} src={image(shown)} fetchPriority="high" style={pos(shown)}/>
  </div>
}
export function IconButton({label,onClick,children,active=false,className='',disabled=false}:{label:string,onClick:()=>void,children:ReactNode,active?:boolean,className?:string,disabled?:boolean}){
  return <button type="button" className={'icon-button '+(active?'active ':'')+className} onClick={onClick} disabled={disabled} title={label} aria-label={label}>{children}</button>
}
export function Tools(){
  const {library:{settings:o},setOptions,toast,open}=useUI()
  const [vol,setVol]=useState(false)
  const [max,full]=useState(!!document.fullscreenElement)
  const root=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const upd=()=>full(!!document.fullscreenElement)
    const out=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setVol(false)}
    document.addEventListener('fullscreenchange',upd)
    document.addEventListener('pointerdown',out)
    return ()=>{document.removeEventListener('fullscreenchange',upd);document.removeEventListener('pointerdown',out)}
  },[])
  async function toggle(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen()
      else throw Error()
    }catch{toast('当前窗口不支持全屏，可以在浏览器中按 F11')}
  }
  const off=o.muted
  return <div className="title-tools" ref={root}>
    <button className={'mode-switch'+(o.challenge?' hard':'')} title="新游戏经营难度" onClick={()=>open('difficulty')}><Gauge/>{o.challenge?'创业挑战':'标准经营'}</button>
    <IconButton label={off?'解除静音':'全部静音'} onClick={()=>setOptions({muted:!off})} active={!off}>{off?<Music3/>:<Music/>}</IconButton>
    <IconButton label="调节音量" onClick={()=>setVol(!vol)} active={vol}>{off?<VolumeX/>:o.music<26?<Volume1/>:<Volume2/>}</IconButton>
    <IconButton label={max?'退出全屏':'全屏显示'} onClick={toggle}>{max?<Minimize/>:<Maximize/>}</IconButton>
    {vol&&<div className="volume-pop"><label>配乐 <input type="range" value={o.music} onChange={e=>setOptions({music:+e.target.value,muted:false})} aria-label="配乐音量"/>{o.music}%</label></div>}
  </div>
}
// Decorative photos stay outside the document flow. The title and its
// interactive controls retain the same space even before an image decodes.
export function SceneInk({scene}:{scene:Landscape}){
  const image=useArt()
  return <span aria-hidden="true" className="scene-ink" data-scene={scene}>
    <img key={scene} src={image(scene)} alt="" decoding="async" style={{objectPosition:'66% '+focalHeight(scene)}}/>
  </span>
}
export function Modal({title,children,scene,wide=false,classes='',aside,dismiss}:{title:string,scene?:Landscape,children:ReactNode,wide?:boolean,classes?:string,aside?:ReactNode,dismiss?:()=>void}){
  const ui=useUI()
  const back=dismiss??ui.back
  const ref=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{ref.current?.focus({preventScroll:true})},[])
  function trapTab(e:React.KeyboardEvent<HTMLDivElement>){
    if(e.key!=='Tab'||e.defaultPrevented)return
    const list=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button,a[href],input,textarea,select,summary,[tabindex]'))
      .filter(k=>k.tabIndex>=0&&!k.matches(':disabled')&&!k.closest('[inert]')&&k.getClientRects().length)
    if(!list.length){e.preventDefault();return}
    if(e.shiftKey&&(e.target===list[0]||e.target===e.currentTarget)){
      e.preventDefault();list.at(-1)!.focus()
    }else if(!e.shiftKey&&e.target===list.at(-1)){
      e.preventDefault();list[0].focus()
    }
  }
  return <div className="veil" onMouseDown={e=>{if(e.target===e.currentTarget)back()}}>
    <div role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} onKeyDown={trapTab} className={'panel '+(wide?'wide ':'')+classes} data-scene={scene}>
      <div className="panel-top">{scene&&<SceneInk scene={scene}/>}<h2>{title}</h2>{aside}<IconButton label="关闭" onClick={back}><X/></IconButton></div>
      {children}
    </div>
  </div>
}
export function inkOf(p:Speaker){
  if(isFeatured(p)&&isLead(p))return cast[p].color
  return {du:'#c0d6ff',su:'#ffbca8',gao:'#ffdaaa',cheng:'#b1e2ef',me:'#a7e8d9',narrator:'#ffdec4'}[p]
}

export function CastStrip({p,change,closet=false}:{p:Featured,change:(p:Featured)=>void,closet?:boolean}){
  return <nav className={closet?'look-cast':'cover-cast'} aria-label={closet?'选择试装角色':'选择主菜单人物'}>
    {featured.map(id=><button key={id} aria-label={(closet?'':'切换至')+profiles[id].name} title={profiles[id].name}
      aria-pressed={p===id} onClick={()=>change(id)} style={css({'--tone':inkOf(id)})}><Face id={id}/></button>)}
  </nav>
}
export function Confirm(){
  const {request:q,back}=useUI()
  if(!q)return null
  return <Modal title={q.title} classes="compact confirm"><p className="explain scroll" tabIndex={0}>{q.body}</p>
    {q.backup&&<button className="quiet confirm-backup" onClick={q.backup}>{q.backupLabel??'先导出当前记录'}</button>}
    <div className="end-actions">
    <button className="soft" onClick={()=>{back();q.alternative?.run()}}>{q.alternative?.label??'取消'}</button><button className="primary" onClick={()=>{back();q.run()}}><Check/>{q.ok}</button>
  </div></Modal>
}
export function Face({id}:{id:Identity}){
  const {library}=useUI(),edition=library.settings.edition
  const src=isFeatured(id)?proof(styledArt(library,id),edition):image(id+'-cover',edition)
  const frame=avatarFrame(id,isFeatured(id)?lookOn(library,id):'cover',edition)
  return <div className="face" aria-hidden="true" style={css({'--fx':frame.position+'%','--fy':frame.top+'%','--fz':frame.height+'%'})}><img key={src} src={src} alt=""/></div>
}
