import {RelayDesk} from './RelayDesk.tsx'
import {changeCue,levels} from './foley.ts'
import {playSound,setFoley} from './officeSound.ts'
import {markRead} from './readMarks.ts'
import {buyDress,creditReceipts,wallet} from './wardrobe.ts'
import type {Dress} from './wardrobe.ts'
import { Daybook } from './Daybook.tsx'
import { Agenda } from './Agenda.tsx'
import { SampleBook } from './TrialDesk.tsx'
import { Corporation } from './Corporation.tsx'
import {Showroom} from './Showroom.tsx'
import {Chronicle} from './Chronicle.tsx'
import {Repair} from './Repair.tsx'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {recentPrints} from './recentArt.ts'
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
import { Harbor } from './Harbor.tsx'
import {prepareTransfer,rememberArea} from './trialMode.ts'
import {track as recordSystem} from './diagnostics.ts'
import {problems} from './vault.ts'
import { exportLibrary,saveTurn } from './storage.ts'
import type { Saved } from './storage.ts'
import { useVault } from './useVault.ts'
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
    case 'harbor':case 'checkIn':return <Harbor checkIn={layer==='checkIn'}/>
    case 'post':return <Postbox/>
    case 'sampleBook':return <SampleBook/>
    case 'daybook':return <Daybook/>
    case 'relay':return <RelayDesk/>
    case 'evenings':return <Evenings/>
    case 'supper':return <Evenings supper/>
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
  const [trial,changeArea]=useState(()=>location.hash==='#trial-12')
  function move(){
    rememberArea(!trial)
    recordSystem('switch','request')
    changeArea(!trial)
  }
  return <Session key={trial?'trial':'full'} trial={trial} move={move}/>
}

function Session({trial,move}:{trial:boolean,move:()=>void}){
  const {activeLibrary,library,entry,blocked,update,status,review,reload,waiting,strictWrite}=useVault(toast,trial)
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
  const [wardrobeRefund,setRefund]=useState(0)
  const [wardrobeGain,setGain]=useState<number>()
  const [postTarget,showPost]=useState<number>()
  const [staffLetter,readLetter]=useState<number>()
  const [noteWeek,showNote]=useState<number>()
  const [agendaPage,showAgenda]=useState<number>()
  const [followTip,showTarget]=useState<string>()
  const [sampleWeek,showSample]=useState<number>()
  const [recruitDesk,preselectDesk]=useState<number>()
  const [briefTab,chooseBrief]=useState(0)
  const [coach,teach]=useState<{subject?:number,nested:boolean}>({nested:false})
  const [request,setRequest]=useState<Request>()
  const [message,send]=useState('')
  const msgTimer=useRef<number>(0)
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
  const holdPrint=useMemo(()=>recentPrints(),[settings.edition])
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
  function open(l:Layer,target?:number,lesson?:string){
    if(l==='lab'||l==='ops'||l==='schedule'||l==='chart'||l==='bridge'||l==='city')showTarget(lesson)
    const trigger=document.activeElement
    if(!stack.includes(l)&&trigger instanceof HTMLElement&&trigger!==document.body)triggers.current.set(l,trigger)
    if((l==='mail'||l==='post')&&layer!==l)playSound('post')
    if(l==='closet')showOutfit(target)
    if(l==='post')showPost(target)
    if(l==='mail'||l==='recruit'||l==='office'||l==='media')readLetter(l==='mail'?target:undefined)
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
  function back(){
    if(entry.strict&&(layer==='save'||layer==='load')){toast(problems.busy);return}
    stackTo(prev=>prev.slice(0,-1))
  }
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
  useEffect(()=>()=>clearTimeout(msgTimer.current),[])
  function switchMode(){
    if(entry.strict||entry.vault.pending){toast(problems.busy);return}
    if(entry.dirty){
      ask({title:'本页还有未写入的进度',body:'切换存档区会放弃本页尚未写入的进度。可以先导出，或者取消后去存档页重试。',backup:()=>exportLibrary(activeLibrary.current),ok:'放弃更改并切换',run:move})
    }else move()
  }
  function transfer(){
    if(!trial||!game||game.week!==12||game.phase!=='report')return
    if(entry.strict||entry.vault.pending){toast(problems.busy);return}
    if(entry.dirty||blocked){toast('请先导出试玩备份，或检查存档后再继续。');return}
    const sample=activeLibrary.current
    const copy=prepareTransfer(sample)
    if(!copy){
      ask({title:'已保护完整模式的记录',body:'完整存档区已有内容，或暂时无法验证。没有写入任何数据。可以导出试玩备份，切回完整模式后另外备份原公司。手动导入会整份替换，不能合并。',ok:'导出试玩备份',run:()=>exportLibrary(activeLibrary.current)})
      return
    }
    ask({title:'带上这家公司？',body:'将试玩档、衣橱和相册复制到空白的完整存档区。试玩原件会保留。完整模式如有设置，沿用原来的设置。回到完整模式点「继续游戏」，再从周报进入第 13 周。',ok:'确认接续试玩',backup:()=>exportLibrary(activeLibrary.current),run:async()=>{
      if(entry.strict||entry.dirty||entry.vault.pending){toast(problems.busy);return}
      if(activeLibrary.current!==sample){toast('试玩记录刚刚变动，请重新确认。');return}
      const result=await strictWrite('正在接续试玩，请先别刷新',()=>copy(entry.vault))
      recordSystem('import',result)
      if(result==='saved')move()
      else if(result==='unverified')toast('试玩原件保留。请切回完整模式核对是否已接续。')
      else toast('未切换到完整模式。'+problems[result])
    }})
  }
  async function purchase(p:Featured,m:Dress){
    const current=activeLibrary.current
    const next=buyDress(current,p,m)
    if(next===current){toast('衣装状态已变更，请重新查看余额。');return false}
    return update(next,'purchase')
  }
  async function play(next:Game,loaded?:Saved,readLine=false){
    if(entry.strict)return false
    if(next===game){if(loaded)close();return true}
    // Older versions stopped on a product result. Open the next working week once.
    next=resume(next)
    if(trial&&next.week>12){
      toast('试玩到第 12 周，请切回完整模式继续。')
      return false
    }
    let album=activeLibrary.current.album
    // Skips can pass several frames including the only view of a new CG.
    const first=!loaded&&game&&next.history.length>game.history.length?game.history.length+1:next.history.length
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
    const marked=readLine&&game&&!loaded?markRead(activeLibrary.current.read,game):undefined
    const credited=creditReceipts({...activeLibrary.current,...(marked?{read:marked}:{}),auto,album},next)
    const funds=wallet(credited)
    if(!loaded&&funds.refunds>previousFunds.refunds)toast('剧情解锁 · 返还 '+(funds.refunds-previousFunds.refunds)+' 衣橱金')
    const closing=next.phase==='report'||(next.growth?.after?.week??0)>(game?.growth?.after?.week??0)
    if(loaded&&loaded!==prior){
      if(!await update(credited,'load'))return false
    }else if(!loaded||loaded.game!==next||credited.album!==activeLibrary.current.album){
      void update(credited,'auto')
    }
    const refund=Math.max(0,funds.refunds-previousFunds.refunds)
    setRefund(n=>loaded||!game?0:(next.week!==game.week||next.history.length===1||next.growth?.after?0:n)+refund)
    setGain(!loaded&&closing?funds.earned-previousFunds.earned:undefined)
    if(loaded)close()
    const cue=!loaded&&changeCue(game,next)
    if(cue)playSound(cue)
    setGame(next)
    if(loaded&&next.growth?.after)stackTo(['firm'])
    return true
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
    update({...last,settings:{...last.settings,...(ch.music!==undefined?levels(last.settings):{}),...ch}})
  }
  function home(){setRefund(0);close();setContact(undefined);setGame(null)}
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
  const atDesk=game?.phase==='plan'||!!game?.growth?.after&&layer==='firm'
  useEffect(()=>{mix(track,settings)},[settings,track])
  useEffect(()=>{setFoley(settings,atDesk)},[settings,atDesk])
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      enableAudio()
      if((e.key==='?'||e.key==='？')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&!e.isComposing&&!e.defaultPrevented&&
        !(e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable=true]'))){
        if(layer==='coach'){back();return}
        // Keep a local quote, invoice or tuning dialog in charge of its own keys.
        if(document.querySelector('.business-screen[inert],.chart-layer[inert]'))return
        if(!layer||['agenda','lab','schedule','ops','firm','markets','orders','spot','cell','phone','daybook','capital','portfolio','staffing','foundry',
          'menu','guide','settings','brief','evenings','supper','post','lights','invite','office','recruit','media','mail','bridge','clock','chart'].includes(layer)){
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
  return <Context.Provider value={{game,library,layer,blocked,trial,switchMode,transfer,storage:{status,review,reload,waiting,rescue:entry.rescue},open,rewind,closetTarget,purchase,wardrobeGain,wardrobeRefund,postTarget,staffLetter,noteWeek,agendaPage,followTip,sampleWeek,briefTab,chooseBrief,recruitDesk:layer==='recruit'?recruitDesk:undefined,back,close,begin,play,setOptions,update,home,toast,ask,request,chosen,select}}>
    <main onLoadCapture={({target})=>{
      if(target instanceof HTMLImageElement)holdPrint(target)
    }} data-trial={trial||undefined} data-edition={settings.edition} data-large={settings.businessSize===1.15||undefined} className={'game '+(settings.reduce?'reduced':'')} onPointerDownCapture={()=>{enableAudio();dismissToast()}} onKeyDownCapture={dismissToast} style={css({'--text':settings.size})}>
      <div className="stage" inert={!!layer}>
        {!game?<Title/>:game.phase==='read'?<Reader/>:game.phase==='plan'?<Studio/>:game.phase==='report'?<WeekReport/>:<Ending/>}
      </div>
      {stack.includes('agenda')&&game?.phase==='plan'&&<div style={{display:layer==='agenda'?'contents':'none'}} inert={layer!=='agenda'}><Agenda/></div>}
      {panel&&panel!=='agenda'&&<div style={{display:covered?'none':'contents'}} inert={covered}><Popup key={panel} layer={panel}/></div>}
      {floating&&front&&<div style={{display:help?'none':'contents'}} inert={help}><Popup key={front} layer={front}/></div>}
      {help&&<CoachDesk {...coach}/>}
      {(waiting||message)&&<div className="toast" role="status" data-writing={!!waiting||undefined}>{waiting||message}</div>}
      {blocked&&!layer&&<button className="save-warning" onClick={()=>open('load')}>
        <span role="alert">{blocked}{status.dirty&&' 进度仅在此窗口。'}</span><strong>检查存档 ›</strong>
      </button>}
    </main>
  </Context.Provider>
}
