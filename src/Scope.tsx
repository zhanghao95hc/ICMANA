import {useState} from 'react'
import {Activity, Check, ChevronRight, LockKeyhole, RotateCcw} from 'lucide-react'
import type { ReactNode } from 'react'
import {has} from './model.ts'
import {capture,sample,ticks,timeSpan} from './scope.ts'
import type {TestMode} from './scope.ts'
import {Modal,useGame,useUI} from './ui.tsx'

const left=58
const start=102
const x=(t:number)=>left+t*6
const y=(v:number)=>start-v*66
function Plot({mode,led,at,seek}:{mode:TestMode,led:boolean,at:number,seek:(s:number)=>void}){
  const {points,peak}=capture(mode)
  const current=sample(at,mode)
  const signal=points.map((v,i)=>(i===0?'M':'L')+x(i/12)+' '+y(v.voltage).toFixed(1)).join(' ')
  return <div className="scope-plot">
    <div className="scope-values"><span className="good">模拟前端　{current.voltage.toFixed(2)} mV</span>
      <span className="accent">指示灯　{!led?'未同步':current.led?'亮':'灭'}</span></div>
    <svg viewBox="0 0 658 280" aria-label={'波形对照，前端最大幅值 '+peak.toFixed(2)+' 毫伏'} role="img"
      onPointerDown={e=>{
        const rect=e.currentTarget.getBoundingClientRect()
        seek(Math.max(0,Math.min(timeSpan,Math.round(((e.clientX-rect.left)*658/rect.width-left)/6*4)/4)))
      }}>
      <g stroke="#a5c6ee24" strokeWidth="1">
        {Array.from({length:25},(_,i)=><path key={i} d={'M'+x(i*4)+' 16v230'}/>)}
        {Array.from({length:11},(_,i)=><path key={i} d={'M'+left+' '+(14+22*i)+'h576'}/>)}
      </g>
      <g fill="#afbacf" fontSize="15">
        {[1,0,-1].map(d=><text key={d} x="39" y={y(d)+5} textAnchor="end">{d}</text>)}
        <text x="36" y="236" textAnchor="end">灯</text>
        {Array.from({length:7},(_,i)=><text key={i} x={x(i*16)} y="266" textAnchor="middle">{i*16}s</text>)}
      </g>
      <path d={'M'+left+' '+start+'h576'} stroke="#a2e5db61" fill="none"/>
      <path d={signal} stroke="#97efda" fill="none" strokeWidth="2" strokeLinejoin="round"/>
      {led?<path d={'M'+left+' 230'+ticks.map(t=>' H'+x(t)+' v-39 h6 v39').join('')+' H634'} stroke="#ffba9b" fill="none" strokeWidth="2.2" />:
        <text x="345" y="220" fill="#aeb4c6" fontSize="16" textAnchor="middle">等待会展中心的录像</text>}
      <path d={'M'+x(at)+' 11V244'} stroke="#fff7e5" strokeWidth="1.4" strokeDasharray="5 4"/>
      <circle cx={x(at)} cy={y(current.voltage)} r="4.8" stroke="#0e1426" strokeWidth="2" fill="white"/>
      {led&&<circle cx={x(at)} cy={current.led?191:230} r="4.8" stroke="#0e1426" strokeWidth="2" fill="#ffc190"/>}
    </svg>
    <label><span>游标 {at.toFixed(2)} 秒</span>
      <input type="range" aria-label="波形游标" min={0} max={timeSpan} step={.25} value={at} onChange={e=>seek(+e.target.value)}/>
      <span>峰值 {peak.toFixed(2)} mV</span></label>
  </div>
}
function Toggle({ready,selected,toggle,title,children}:{ready:boolean,selected:boolean,toggle:()=>void,title:string,children:ReactNode}){
  return <button className="scope-toggle" disabled={!ready} aria-pressed={selected} onClick={toggle}>
    <span>{ready?selected?<Check/>:<i/>:<LockKeyhole/>}{title}</span>
    <small>{children}</small></button>
}
export function Scope(){
  const g=useGame()
  const {back}=useUI()
  const [load,setLoad]=useState(false)
  const [separate,setSplit]=useState(false)
  const [light,sync]=useState(g.clues.includes('xu'))
  const [reworked,apply]=useState(false)
  const [at,seek]=useState(ticks[1])
  const shen=g.clues.includes('shen'),xia=g.clues.includes('xia'),xu=g.clues.includes('xu'),lin=g.clues.includes('lin')
  const done=has(g,'fix')||has(g,'detour')
  const label=reworked?'改板记录里，水听器和指示灯都照常工作。灯亮那一秒，尖峰已经消失。':
    separate?'三批样品单独给模拟部分供电后，尖峰全都消失了。':
    light?'把游标移到 16、48 或 80 秒。指示灯亮起来的时候，前端信号有什么变化？':
    load?'水听器已经断开。海浪的起伏没了，三次尖峰还在。':'每过三十二秒，录音里就有一声“哒”。切换已取得的测试记录，比较尖峰的位置。'
  return <Modal title="示波器" scene="signal" classes="scope" wide aside={<small className="muted">旧浮标　/　96 秒采样</small>}>
    <div className="scroll">
      <div className="scope-work">
        <div><Plot led={light} mode={{load,separate,reworked}} at={at} seek={seek}/>
          <p className="hint"><Activity/>{label}</p></div>
        <div className="scope-switches">
          <Toggle title="换成等效负载" ready={shen} selected={load} toggle={()=>setLoad(!load)}>{shen?'七号码头 · '+(load?'已拔掉水听器':'水听器接入'):'前往七号码头采声'}</Toggle>
          <Toggle title="独立供电" ready={xia} selected={separate} toggle={()=>setSplit(!separate)}>{xia?'白礁晶圆厂 · '+(separate?'独立电源':'原机供电'):'前往白礁晶圆厂测试'}</Toggle>
          <Toggle title="同步状态灯录像" ready={xu} selected={light} toggle={()=>sync(!light)}>{xu?'滨海会展中心 · '+(light?'显示第二通道':'录像已隐藏'):'前往滨海会展中心取证'}</Toggle>
          {done&&<Toggle title="对照改板结果" ready selected={reworked} toggle={()=>{apply(!reworked);setSplit(false);setLoad(false)}}>林听雨 · {reworked?'独立回流':'原版样板'}</Toggle>}
        </div>
      </div>
      <div className="copper-notes">
        <h3>板上回流路径</h3>
        {lin?<><svg viewBox="0 0 480 91" role="img" aria-label={separate||reworked?'模拟前端与状态灯分开回流':'模拟前端与状态灯共用一段回流线'}>
          <g strokeWidth="3" fill="none" strokeLinecap="round">
            <path d={'M108 24 H'+(separate||reworked?377:245)} stroke="#90e9da"/>
            <path d={'M108 67 H'+(separate||reworked?377:245)} stroke="#ffc2a6"/>
            {!separate&&!reworked&&<path d="M245 24 V67 M245 45 H377" stroke="#f1dcb5"/>}
          </g>
          <g fill="#ebe9eb" fontSize="16"><text x="12" y="30">模拟前端</text><text x="12" y="73">指示灯</text>
          {separate||reworked?<><text x="391" y="29">模拟端</text><text x="391" y="72">灯电源</text></>:<text x="391" y="51">电源端</text>}</g>
        </svg>
        <p>{separate?'独立电源测试时，两路互相隔开。':reworked?'新的回流线不再共用那一小段铜线。':'榆巷的旧电路板。灯亮的时候，靠近电源的这段细铜线两端也出现了压降。'}</p></>:<p>到榆巷电子铺，和林听雨一起找回旧样板。</p>}
      </div>
    </div>
    <div className="next-row"><button className="quiet" onClick={()=>{setLoad(false);setSplit(false);sync(false);apply(false);seek(48)}}><RotateCcw/>原始记录</button>
      <small className="muted">模拟数据　·　不占用日程</small>
      <button className="soft" onClick={back}>{g.phase==='read'?'返回推理':'返回笔记'}<ChevronRight/></button>
    </div>
  </Modal>
}
