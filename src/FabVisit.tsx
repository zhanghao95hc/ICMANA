import {useArtClock} from './useArtClock.ts'
import {useCallback,useLayoutEffect,useMemo,useRef,useState} from 'react'
import type {ReactNode} from 'react'
import {ArrowRight,Expand,Lightbulb,Pause,Play,ScanLine,X} from 'lucide-react'
import {cleanHeight,cleanRoom,cleanWidth} from './fabArt.ts'
import {drawRoom} from './fabMotion.ts'
import {dueWeek,receiptTotals,reticle,shuttles} from './foundry.ts'
import type {WaferOrder} from './foundry.ts'
import {useFirm} from './firmUI.tsx'
import {useUI} from './ui.tsx'

// The untinted demonstration has a fixed mask. Its three painted layers
// are read-only. Never share a player's wafer or the animation clock.
let demoLayers:ReturnType<typeof cleanRoom>|undefined
function sceneFor(order:WaferOrder|undefined,gold:boolean){
  if(order||gold)return cleanRoom(order,gold)
  return demoLayers??=cleanRoom()
}
export function LiveRoom({order,gold,still}:{order?:WaferOrder,gold:boolean,still:boolean}){
  const art=useMemo(()=>sceneFor(order,gold),[order,gold])
  const frame=useArtClock(useCallback((c,t)=>drawRoom(c,art,t,gold),[art,gold]),still)
  return <canvas width={cleanWidth} height={cleanHeight} role="img" ref={frame} aria-label="晶圆检测车间，左边的机械臂在片盒旁传送晶圆，扫描头在转台上方检测，右侧屏幕显示光罩布局"/>
}
const stations=['整线','机械臂','检测台','光罩屏']
function Tour({order,close,link}:{order?:WaferOrder,close:()=>void,link:boolean}){
  const {library:{settings}}=useUI(),{b,go,week}=useFirm()
  const [still,pause]=useState(settings.reduce),[gold,tint]=useState(order?.run==='rush')
  const [station,view]=useState(0)
  const dlg=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const el=dlg.current!
    el.showModal()
    return ()=>el.close()
  },[])
  const q=order&&reticle(order)
  const current=order&&order===b.wafer
  const lot=current?'在途 · 第 '+q!.due+' 周入库':q?'上次签收 · 第 '+q.due+' 周':'示范版图'
  const notes=[
    current?'第 '+order.week+' 周委托'+shuttles[order.run].name+'档，'+(week===q!.due?'将在本周结算时入库。':'距交付还有 '+(q!.due-week)+' 周。'):
      b.lastWafer?'上次委托共签收 '+receiptTotals(b.lastWafer).received+' 批。屏幕显示当时使用的光罩。':'还没有委托记录。当前展示的是样片，正式下单后这里会换成你的排版。',
    '机械臂从片盒取出晶圆，送往下一道工序。代工不占用本公司的制造人手，能帮忙补上短期缺口。',
    q?'检测光束扫过晶圆。当前批次因弱点损失 '+q.loss+' 批，有 '+q.good+' 批合格品。':'红色弱点会影响合格批次。排版时可以绕开它们，或者让验证部做局部校准。',
    q?'这张光罩拼入 '+q.lines.length+' 款产品，占 '+q.area+' 格。开版和代工费用合计 '+q.fee+' 万。':'右侧显示光罩的缩略图。不同型号能用同一张光罩，共同分摊开版费。'
  ]
  return <dialog className="clean-tour" ref={dlg} aria-label="代工车间" onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation()}}
    onClose={close} onClick={e=>{
      if(e.target!==e.currentTarget)return
      const r=e.currentTarget.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.current?.close()
    }}>
    <div className="clean-top">
      <h3>代工车间</h3><small>{lot}</small>
      <button aria-label="切换车间灯光" aria-pressed={gold} onClick={()=>tint(!gold)}><Lightbulb/><span>{gold?'琥珀灯':'白光灯'}</span></button>
      <button aria-label={still?'播放产线动画':'暂停产线动画'} onClick={()=>pause(!still)}>{still?<Play/>:<Pause/>}</button>
      <button aria-label="关闭车间" onClick={()=>dlg.current?.close()}><X/></button>
    </div>
    <div className={'clean-viewport focus-'+station}><LiveRoom order={order} gold={gold} still={still}/></div>
    <div className="clean-nav">
      <div className="v-switch">{stations.map((name,i)=><button key={name} aria-pressed={station===i} onClick={()=>view(i)}>{name}</button>)}</div>
      {link&&<button className="v-link" onClick={()=>go('fab')}>{current?'查委托单':'试排光罩'}<ArrowRight/></button>}
    </div>
    <p>{notes[station]}</p>
  </dialog>
}
export function FabVisit({children}:{children?:ReactNode}){
  const {b,go,week}=useFirm()
  const {library:{settings}}=useUI()
  const [open,show]=useState(false)
  const order=b.wafer??b.lastWafer?.order
  const progress=b.wafer?dueWeek(b.wafer)===week?'拼片本周签收':'第 '+dueWeek(b.wafer)+' 周签收':'晶圆拼片'
  const visit=<button className="tour-link" aria-label="参观代工车间" onClick={()=>show(true)}><Expand/>参观产线</button>
  const viewer=open&&<Tour order={order} close={()=>show(false)} link={!!children}/>
  if(!children)return <>{visit}{viewer}</>
  return <section className="clean-banner">
    <button className="clean-image" aria-label="放大车间实景" onClick={()=>show(true)}>
      <LiveRoom order={order} gold={order?.run==='rush'} still={open||settings.reduce}/>
    </button>
    <div className="clean-copy">{children}</div>
    <div className="clean-actions">{visit}<button aria-label={'前往拼片工作台 · '+progress} onClick={()=>go('fab')}><ScanLine/>{progress}<ArrowRight/></button></div>
    {viewer}
  </section>
}
