import { Activity, ArrowLeft, ArrowRight, Check, CircleHelp, ClipboardList, LockKeyhole, MapPin, Minus, NotebookText, Plus, RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { guideFor } from './guidance.ts'
import { shouldTeach } from './tutorialSettings.ts'
import { cast, has, leads, signed } from './model.ts'
import type { Action, Lead } from './model.ts'
import { activeRiver, clockOffset, onBoard, siteCount } from './enterprise.ts'
import { fieldBook } from './sequel.ts'
import { preview, reason } from './rules.ts'
import { shiftClock, solveClock } from './management.ts'
import { Backdrop, Face, IconButton, Modal, useGame, useUI } from './ui.tsx'
import { useReserve } from './Planning.tsx'

export function Bridge(){
  const g=useGame(),{open,back,select,library:{settings},followTip}=useUI(),add=useReserve()
  const tip=useMemo(()=>guideFor(g).lead,[g])
  const focus=followTip===tip.id||shouldTeach(settings.teaching,tip.id,tip.notice)?tip.link?.to:undefined
  const seen=(id:Lead)=>g.company.heard.includes('trip-'+id)
  const after=preview(g)
  const booked=(id:Lead)=>!seen(id)&&after.company.heard.includes('trip-'+id)
  const [id,choose]=useState<Lead>(leads.find(p=>!seen(p)&&!booked(p)&&onBoard(g,p))??'shen')
  const route=fieldBook[id]
  const a:Action={id:'survey',person:id}
  const why=seen(id)?'已记录':booked(id)?'已安排':reason(g,a)
  return <section className="screen bridge-map" role="dialog" aria-label="栖川踏查" data-coach-topic="bridge">
    <Backdrop art="bridge"/>
    <header className="bridge-top">
      <IconButton label="返回工作室" onClick={back}><ArrowLeft/></IconButton><div><small>栖川　/　现场踏查</small><h2>八毫秒</h2></div>
      <button className="soft" onClick={()=>open('notes')}><NotebookText/>笔记 {siteCount(g)} / 6</button>
      <button className="primary" data-coach-glow={focus==='clock'||undefined} onClick={()=>open('clock')}><Activity/>校时台</button>
    </header>
    <div className="bridge-picks">{leads.map((p,i)=>{
      const Icon=!onBoard(g,p)&&!seen(p)?LockKeyhole:seen(p)?Check:booked(p)?ClipboardList:MapPin
      return <button key={p} aria-label={fieldBook[p].place} aria-pressed={p===id} onClick={()=>choose(p)}>
        <Face id={p}/><span><small>0{i+1}　{cast[p].name}</small>{fieldBook[p].place}</span><Icon/>
      </button>
    })}</div>
    <div className="bridge-preview" key={id}>
      <small>{cast[id].name}　/　{seen(id)?'调查完成':'现场邀约'}</small>
      <h2>{route.place}</h2><p>{seen(id)?route.clue:'“'+route.intro+'”'}</p>
      <div><small>{seen(id)?'资料已存入踏查笔记':(activeRiver(g)?3:7)+' 万 · 认证最高 +6% · 亲密 +9'}</small>
        {onBoard(g,id)||seen(id)?<button className="primary" data-coach-glow={focus==='bridge'&&!why||undefined} disabled={!!why} onClick={()=>add(a)}>{why||'安排踏查'}{!why&&<ArrowRight/>}</button>:<button className="soft" onClick={()=>{select(id);open('recruit')}}>前往招聘</button>}
      </div>
    </div>
  </section>
}
const origin=322,unit=6
function pulse(base:number,correction:number){
  const a=origin+correction*unit
  const peak=a+(base===98?48:56)*unit
  return 'M 14 '+base+' H '+a+' v -43 h 33 v 43 H '+(peak-38)+' l 16 -2 12 -9 10 -40 9 55 8 -14 13 10 H 949'
}
export function Calibration(){
  const g=useGame(),{open,play,close,toast,library:{settings}}=useUI()
  const [hint,help]=useState(false)
  const synced=has(g,'synced')
  const shift=g.company.clock
  const delta=shift+clockOffset(g)
  const ready=siteCount(g)>=2
  const guide=ready&&!synced&&shouldTeach(settings.teaching,'clock','milestones')
  const west=origin+48*unit,east=origin+(56+delta)*unit
  function set(n:number){play(shiftClock(g,n))}
  function submit(){
    if(delta!==0){help(true);toast('两台记录仪的校准脉冲仍相差 '+Math.abs(delta)+' 毫秒');return}
    const next=solveClock(g)
    if(next!==g){close();play(next)}
  }
  return <Modal title="桥梁校时台" scene="bridge" classes="clock" wide aside={<button className="quiet" onClick={()=>open('notes')}><NotebookText/>笔记 {siteCount(g)} / 6</button>}>
    <div className="scroll">
      <div className="hint" data-coach-topic="bridge">同一信号源同时发出两个方脉冲。试车从西向东，时速 90 公里。两个探头相距 20 厘米。请平移东端的读数，校正记录仪的时钟。</div>
      <figure className="wave-chart">
        <svg viewBox="0 0 964 244" role="img" aria-label={'西端校准时间为零，东端校准时间 '+signed(delta)+' 毫秒，车轮经过相隔 '+signed(8+delta)+' 毫秒'}>
          <defs><pattern id="clock-screen" width="24" height="24" patternUnits="userSpaceOnUse" x={origin%24} y="2"><path d="M0 24V0H24" stroke="#273b5a" strokeWidth="1" fill="none"/></pattern></defs>
          <rect width="964" height="244" fill="url(#clock-screen)"/>
          <g fill="none" strokeWidth="3.3" strokeLinejoin="round"><path d={pulse(98,0)} stroke="#82e6d9"/><path d={pulse(201,delta)} stroke="#ffb182"/></g>
          <g strokeDasharray="6 5" strokeWidth="1.8" opacity=".92"><path d={'M'+origin+' 32V220 M'+west+' 32V220'} stroke="#b6faed"/><path d={'M'+(origin+delta*unit)+' 32V220 M'+east+' 32V220'} stroke="#ffac82"/></g>
          <g fontSize="19" fontFamily="var(--sans)" fill="#d8deeb"><text x="20" y="47" fill="#82e6d9">西端</text><text x="20" y="151" fill="#ffb182">东端</text><text x={origin} y="24" textAnchor="middle">校准信号</text><text x={west} y="24" textAnchor="middle">车轮峰</text></g>
          {[-40,-20,0,20,40,60,80,100].map(x=><text fill="#a7bdd3" key={x} x={origin+x*unit} y="237" textAnchor="middle" fontSize="17">{x}</text>)}
          <text x="934" y="237" fill="#a7bdd3" fontSize="17">ms</text>
        </svg>
        <figcaption><span>校准脉冲差 <b>{signed(delta)} ms</b></span><span>车轮峰差 <b>{signed(8+delta)} ms</b></span></figcaption>
      </figure>
      <div className="tuner"><span>东端校时 <b>{signed(shift)} ms</b></span>
        <IconButton label="提前两毫秒" onClick={()=>set(shift-2)} disabled={synced||shift<=-24}><Minus/></IconButton>
        <input type="range" value={shift} min={-24} max={24} step="2" onChange={e=>set(+e.target.value)} aria-label="东端时钟修正" disabled={synced}/>
        <IconButton label="推迟两毫秒" onClick={()=>set(shift+2)} disabled={synced||shift>=24}><Plus/></IconButton>
        <IconButton label="重置时钟" onClick={()=>set(0)} disabled={synced}><RotateCcw/></IconButton>
      </div>
      <p className="clock-note">{synced?'校时报告已通过。东端晚 8 毫秒，和车轮经过两只探头的实际间隔一致。':hint?'时速 90 公里等于每秒 25 米。车轮走完 0.2 米需要 8 毫秒。先让两条方波的上升沿重合，再核对右边的车轮峰。':'每小格 4 毫秒。正值把东端波形向右移动，负值向左。试调和提交不占日程。'}</p>
    </div>
    <div className="next-row">
      <button className="quiet" onClick={()=>help(!hint)}><CircleHelp/>{hint?'收起提示':'查看提示'}</button>
      <small className="muted">{synced?'已收款':ready?'28 万 · 认证最高 +15%':'踏查两处后可提交'}</small>
      {!ready?<button className="primary" onClick={()=>open('bridge')}>去踏查</button>:<button className="primary" data-coach-glow={guide&&delta===0||undefined} disabled={synced} onClick={submit}>{synced?'已通过':'提交校时'}<Check/></button>}
    </div>
  </Modal>
}
