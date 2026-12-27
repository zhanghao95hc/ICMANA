import {buyDress,creditReceipts,wallet} from './wardrobe.ts'
import type {Dress} from './wardrobe.ts'
import { Daybook } from './Daybook.tsx'
import { Agenda } from './Agenda.tsx'
import { SampleBook } from './TrialDesk.tsx'
import { Corporation } from './Corporation.tsx'
import {Showroom} from './Showroom.tsx'
import {Chronicle} from './Chronicle.tsx'
import {Repair} from './Repair.tsx'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { resume, remember, start } from './engine.ts'
import { Evenings } from './Evenings.tsx'
import { Closet } from './Closet.tsx'
import { Title } from './Title.tsx'
import { Reader, History } from './Reader.tsx'
import { WeekReport } from './Report.tsx'
import { Ending } from './Finale.tsx'
import { Studio } from './Studio.tsx'
import { Confirm, Context, css } from './ui.tsx'
import type { Layer, Request } from './ui.tsx'
import { isLead } from './model.ts'
import type { Game, Options, Featured, Lead } from './model.ts'
import { readStorage, saveTurn, writeStorage } from './storage.ts'
import type { Library, Saved } from './storage.ts'
import { enableAudio, mix } from './sound.ts'
import { AlbumViewer, Guide, Pause, Saves, SettingsPanel } from './Library.tsx'
import { Archive, Circuit, City, Invites, Plans } from './Planning.tsx'
import { Scope } from './Scope.tsx'
import { Office, Deskmates } from './Office.tsx'
import { Bridge, Calibration } from './Bridge.tsx'
import { Brief, Difficulty } from './Brief.tsx'
import { Chart } from './Chart.tsx'
import { Souvenir } from './Souvenir.tsx'
import { Bench } from './Bench.tsx'
import { CoachDesk } from './Coach.tsx'
import { topics } from './lessons.ts'

import {Postbox} from './Postbox.tsx'

function Popup({layer}:{layer:Layer}){
  switch(layer){
    case 'post':return <Postbox/>
    case 'sampleBook':return <SampleBook/>
    case 'daybook':return <Daybook/>
    case 'evenings':return <Evenings/>
    case 'showroom':return <Showroom/>
    case 'showroom-bay':return <Showroom start="bay"/>
    case 'showroom-river':return <Showroom start="river"/>
    case 'sample-tide':return <Showroom part="tide"/>
    case 'sample-rail':return <Showroom part="rail"/>
    case 'sample-bird':return <Showroom part="bird"/>
    case 'chronicle':return <Chronicle/>
    case 'ticket':return <Souvenir/>
    case 'difficulty':return <Difficulty/>
    case 'cell':case 'phone':case 'foundry':case 'firm':case 'staffing':case 'portfolio':case 'markets':case 'orders':case 'spot':case 'capital':return <Corporation entry={layer}/>
    case 'brief':return <Brief/>
    case 'lights':return <Evenings map/>
    case 'duet':return <Evenings duet/>
    case 'repair':return <Repair/>
    case 'chart':return <Chart/>
    case 'deskmates':return <Deskmates/>
    case 'office':case 'recruit':case 'media':case 'mail':return <Office page={layer}/>
    case 'closet':return <Closet/>
    case 'confirm':return <Confirm/>
    case 'history':return <History/>
    case 'album':return <AlbumViewer/>
    case 'guide':return <Guide/>
    case 'edition':return <Guide edition/>
    case 'settings':return <SettingsPanel/>
    case 'menu':return <Pause/>
    case 'save':case 'load':return <Saves mode={layer}/>
    case 'lab':case 'ops':case 'schedule':return <Plans mode={layer}/>
    case 'archive':case 'notes':return <Archive notes={layer==='notes'}/>
    case 'scope':return <Scope/>
    case 'board':return <Circuit/>
    case 'bench':return <Bench/>
    case 'bridge':return <Bridge/>
    case 'clock':return <Calibration/>
    case 'city':return <City/>
    case 'invite':return <Invites/>
  }
}
export function App(){
  const [initial]=useState(readStorage)
  const [library,setLibrary]=useState(initial.library)
  const [blocked,setBlocked]=useState(initial.error)
  const [game,setGame]=useState<Game|null>(null)
  const pinned=library.album.pinned??'shen'
  // Browsing invitations or selecting a recruitment candidate must not
  // replace the portrait the player explicitly put on the title screen.
  const [contact,setContact]=useState<Lead>()
  const chosen=contact??(isLead(pinned)?pinned:'shen')
  const [stack,stackTo]=useState<Layer[]>([])
  const triggers=useRef(new Map<Layer,HTMLElement>())
  const previousStack=useRef<Layer[]>([])
  const [closetTarget,showOutfit]=useState<number>()
  const [wardrobeGain,setGain]=useState<number>()
  const [postTarget,showPost]=useState<number>()
  const [noteWeek,showNote]=useState<number>()
  const [agendaPage,showAgenda]=useState<number>()
  const [sampleWeek,showSample]=useState<number>()
  const [recruitDesk,preselectDesk]=useState<number>()
  const [briefTab,chooseBrief]=useState(0)
  const [coach,teach]=useState<{subject?:number,nested:boolean}>({nested:false})
  const [request,setRequest]=useState<Request>()
  const [message,send]=useState('')
  const msgTimer=useRef<number>(0)
  const activeLibrary=useRef(library)
  const layer=stack.at(-1)
  // Leave the underlying selection and scroll position mounted while
  // confirming a purchase. Hiding it also keeps tab navigation in the prompt.
  // Help can also sit over the daybook. Keep both the open page and the
  // panel below it mounted, including any unconfirmed choice or filters.
  const help=layer==='coach'
  const front=help?stack.at(-2):layer
  const floating=front==='closet'||front==='confirm'||front==='daybook'||front==='sampleBook'||front?.startsWith('showroom')
  const panel=floating?stack.at(help?-3:-2):front
  const covered=help||floating
  const {settings}=library
  const track=game?.phase==='plan'||game?.phase==='report'?'studio':'tide'
  useLayoutEffect(()=>{
    const previous=previousStack.current
    previousStack.current=stack
    if(previous.length>stack.length){
      const trigger=triggers.current.get(previous[stack.length])
      if(trigger?.isConnected&&trigger.getClientRects().length&&!trigger.closest('[inert]')){
        trigger.focus({preventScroll:true})
      }
      if(layer&&(!document.activeElement||document.activeElement===document.body||document.activeElement.closest('[inert]'))){
        const panel=Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).find(el=>!el.closest('[inert]'))
        panel?.focus({preventScroll:true})
      }
    }
    for(const l of triggers.current.keys())if(!stack.includes(l))triggers.current.delete(l)
  },[stack,layer])
  function open(l:Layer,target?:number){
    const trigger=document.activeElement
    if(!stack.includes(l)&&trigger instanceof HTMLElement&&trigger!==document.body)triggers.current.set(l,trigger)
    if(l==='closet')showOutfit(target)
    if(l==='post')showPost(target)
    if(l==='agenda')showAgenda(target)
    if(l==='coach'){
      const current=document.querySelector<HTMLElement>('[data-coach-topic]:not([inert] *)')?.dataset.coachTopic
      // The furniture editor lives inside the stage, not in the layer stack.
      // Never send a player out of a draft to an unrelated spending screen.
      const nested=!!document.querySelector('.stage .decorate,.stage .touring')||
        stack.some(page=>!['menu','settings','guide','edition'].includes(page))
      teach({subject:target??topics.findIndex(t=>t===current),nested})
    }
    if(l==='sampleBook')showSample(target)
    if(l==='daybook')showNote(target)
    if(l==='recruit')preselectDesk(target)
    if(l==='brief'&&(!stack.includes('brief')||target!==undefined))chooseBrief(target??0)
    stackTo(prev=>{
      if(prev.at(-1)===l)return prev
      if((l==='save'||l==='load')&&(prev.at(-1)==='save'||prev.at(-1)==='load'))return [...prev.slice(0,-1),l]
      // A link to the ledger from a draft entered via the brief should
      // return to that same draft, even when the brief is already below it.
      if(l==='brief'&&prev.at(-1)==='agenda')return [...prev,l]
      if(prev.includes(l))return prev.slice(0,prev.lastIndexOf(l)+1)
      return [...prev,l]
    })
  }
  const back=()=>stackTo(prev=>prev.slice(0,-1))
  const close=()=>stackTo([])
  function toast(text:string){
    clearTimeout(msgTimer.current)
    send(text)
    msgTimer.current=window.setTimeout(()=>send(''),2650)
  }
  function dismissToast(){
    clearTimeout(msgTimer.current)
    send('')
  }
  function ask(q:Request){setRequest(q);open('confirm')}
  function update(next:Library,force=false){
    activeLibrary.current=next
    setLibrary(next)
    if(blocked&&!force)return
    if(!writeStorage(next))setBlocked('自动保存失败，请在存档页导出备份。')
    else if(force)setBlocked('')
  }
  function purchase(p:Featured,m:Dress){
    const current=activeLibrary.current
    const next=buyDress(current,p,m)
    if(next===current){toast('衣装状态已变更，请重新查看余额。');return false}
    // Avoid spending the player's balance in memory when the write failed.
    if(blocked||!writeStorage(next)){toast('暂时无法保存，未扣衣橱金。请先导出备份并检查存储空间。');return false}
    activeLibrary.current=next
    setLibrary(next)
    return true
  }
  function play(next:Game,loaded?:Saved){
    if(next===game)return
    // Older versions stopped on a product result. Open the next working week once.
    next=resume(next)
    let album=activeLibrary.current.album
    // Skips can pass several frames including the only view of a new CG.
    const first=game&&next.history.length>game.history.length?game.history.length+1:next.history.length
    for(let n=first;n<next.history.length;n++){
      album=remember(album,{...next,history:next.history.slice(0,n),phase:'read'})
    }
    album=remember(album,next)
    const prior=activeLibrary.current.auto
    const previous=loaded??(prior?.game===game&&game?.phase!=='end'?prior:null)
    const auto=saveTurn(next,previous)
    // Starting over must never reuse the previous company's first Monday.
    if(!loaded&&next.week===1&&next.phase==='read'&&next.history.length===1)delete auto.weekStart
    const previousFunds=wallet(activeLibrary.current)
    const credited=creditReceipts({...activeLibrary.current,auto,album},next)
    const funds=wallet(credited)
    if(!loaded&&funds.refunds>previousFunds.refunds)toast('剧情解锁 · 返还 '+(funds.refunds-previousFunds.refunds)+' 衣橱金')
    const closing=next.phase==='report'||(next.growth?.after?.week??0)>(game?.growth?.after?.week??0)
    setGain(!loaded&&closing?funds.earned-previousFunds.earned:undefined)
    update(credited)
    setGame(next)
    if(loaded&&next.growth?.after)stackTo(['firm'])
  }
  const checkpoint=library.auto?.weekStart
  const rewind=game&&checkpoint&&game.week===checkpoint.week&&(game.phase==='report'||game.phase==='plan')&&game!==checkpoint?
    ()=>ask({title:'重排第 '+checkpoint.week+' 周',body:'回到本周最初的办公室。本周的短讯回复和预约、小事回应、招聘、装修、签约、调谐、试作、日程和剧情选择都会撤销。周初的小事不变。保留照片、手动存档和衣橱，重复回款不再发放衣橱金。',ok:'回到周初',run:()=>{
      close();play(checkpoint);toast('已回到第 '+checkpoint.week+' 周周初')
    }}):undefined
  function select(p:Featured){
    if(game){if(isLead(p))setContact(p);return}
    const l=activeLibrary.current
    if(l.album.pinned!==p)update({...l,album:{...l.album,pinned:p}})
  }
  function setOptions(ch:Partial<Options>){
    const last=activeLibrary.current
    update({...last,settings:{...last.settings,...ch}})
  }
  function home(){close();setContact(undefined);setGame(null)}
  function begin(){
    const run=()=>{
      close()
      const prefs=activeLibrary.current.settings.teaching
      if(prefs?.dismissed.length)setOptions({teaching:{...prefs,dismissed:[]}})
      play(start(settings.challenge))
    }
    if(library.auto)ask({title:'开启新故事',body:'新游戏会替换当前自动存档。保留手动存档、照片和衣橱。',ok:'开始游戏',run})
    else run()
  }
  useEffect(()=>{mix(track,settings)},[settings,track])
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      enableAudio()
      if((e.key==='?'||e.key==='？')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&!e.isComposing&&!e.defaultPrevented&&
        !(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'))){
        if(layer==='coach'){back();return}
        // Keep a local quote, invoice or tuning dialog in charge of its own keys.
        if(document.querySelector('.business-screen[inert],.chart-layer[inert]'))return
        if(!layer||['agenda','lab','schedule','ops','firm','markets','orders','spot','cell','phone','daybook','capital','portfolio','staffing','foundry',
          'menu','guide','settings','brief','evenings','post','lights','invite','office','recruit','media','mail','bridge','clock','chart'].includes(layer)){
          open('coach')
          return
        }
      }
      if(e.key==='Escape'){
        if(layer)back()
        else if(game)open('menu')
      }
    }
    window.addEventListener('keydown',onKey)
    return()=>window.removeEventListener('keydown',onKey)
  },[game,layer])
  return <Context.Provider value={{game,library,layer,blocked,open,rewind,closetTarget,purchase,wardrobeGain,postTarget,noteWeek,agendaPage,sampleWeek,briefTab,chooseBrief,recruitDesk:layer==='recruit'?recruitDesk:undefined,back,close,begin,play,setOptions,update,home,toast,ask,request,chosen,select}}>
    <main data-edition={settings.edition} className={'game '+(settings.reduce?'reduced':'')} onPointerDownCapture={()=>{enableAudio();dismissToast()}} onKeyDownCapture={dismissToast} style={css({'--text':settings.size})}>
      <div className="stage" inert={!!layer}>
        {!game?<Title/>:game.phase==='read'?<Reader/>:game.phase==='plan'?<Studio/>:game.phase==='report'?<WeekReport/>:<Ending/>}
      </div>
      {stack.includes('agenda')&&game?.phase==='plan'&&<div style={{display:layer==='agenda'?'contents':'none'}} inert={layer!=='agenda'}><Agenda/></div>}
      {panel&&panel!=='agenda'&&<div style={{display:covered?'none':'contents'}} inert={covered}><Popup key={panel} layer={panel}/></div>}
      {floating&&front&&<div style={{display:help?'none':'contents'}} inert={help}><Popup key={front} layer={front}/></div>}
      {help&&<CoachDesk {...coach}/>}
      {message?<div className="toast" role="status">{message}</div>:blocked&&!layer?<div className="toast" role="alert">{blocked}</div>:null}
    </main>
  </Context.Provider>
}
