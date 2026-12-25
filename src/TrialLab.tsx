import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Check, CheckCheck, Minus, Plus, RotateCcw } from 'lucide-react'
import type { Lead } from './model.ts'
import { cast } from './model.ts'
import { benches, measureSample } from './sampleCalibration.ts'
import { currentTrial, designs, sampleAt, stampSample, trialLock } from './trials.ts'
import { Face, useGame, useUI } from './ui.tsx'

const line=(values:number[],base:number,scale:number,high:number,step:boolean)=>{
  const x=(i:number)=>Math.round(i*456/(values.length-1))+12
  const y=(v:number)=>Math.round(base-(v-scale)*40/(high-scale))
  return values.map((v,i)=>i?(step?'H'+x(i)+'V'+y(v):'L'+x(i)+' '+y(v)):'M12 '+y(v)).join(' ')
}

function Scope({id,value}:{id:Lead,value:number}){
  const b=benches[id],r=measureSample(id,value)
  const digital=id==='xia'||id==='xu'||id==='tao'
  const floor=id==='chi'?20:0
  const high=Math.max(...r.source,r.limit??0)
  const threshold=r.limit===undefined?null:(id==='lin'?114:53)-(r.limit-floor)*40/(high-floor)
  const color=r.pass?'#93efd8':'#ffd589'
  const top=line(r.source,53,floor,high,digital)
  const bottom=line(r.output,114,0,id==='lin'?high:id==='shen'?3:Math.max(1,...r.output),id!=='lin')
  const grid=useId()
  return <div className="trace-display">
    <div><span>{b.source}</span><span style={{color}}>{b.result}</span></div>
    <svg viewBox="0 0 480 128" aria-hidden>
      <defs><pattern id={grid} width="19" height="10" x="12" y="3" patternUnits="userSpaceOnUse">
        <path d="M0 0H19V10" fill="none" stroke="#6994a8" strokeWidth="1" opacity=".25"/>
      </pattern></defs>
      <rect x="12" y="3" width="456" height="120" fill={'url(#'+grid+')'}/>
      <path stroke="#497183" d="M12 63H468" strokeDasharray="3 3"/>
      {threshold!==null&&<path stroke="#ffa088" strokeWidth="1.8" d={'M12 '+threshold+'H468'} strokeDasharray="5 4"/>}
      <path d={top} stroke="#77ccfb" strokeWidth="2.7"/>
      <path d={bottom} stroke={color} strokeWidth="2.7"/>
    </svg>
    <div className="trace-answer" aria-live="polite" style={{color}}>
      {r.pass&&<Check/>}{r.message}
    </div>
  </div>
}

export function TrialLab({id,back}:{id:Lead,back:()=>void}){
  const g=useGame(),{play,toast}=useUI()
  const b=benches[id],s=sampleAt(g,id)!
  const [value,setValue]=useState(s.proof?.value??b.initial)
  const input=useRef<HTMLInputElement>(null)
  useLayoutEffect(()=>{
    input.current?.focus({preventScroll:true})
    input.current?.closest('.trial-lab')?.scrollIntoView({block:'nearest'})
  },[])
  const allowed=currentTrial(g)===id&&!trialLock(g,id)
  const pass=measureSample(id,value).pass
  const stamp=()=>{
    const next=stampSample(g,id,value)
    if(next!==g){
      play(next)
      toast('已刻上「'+b.name+' '+value+' '+b.unit+'」')
      back()
    }
  }
  return <section className="trial-lab" aria-label={designs[id].name+'试机'}>
    <header><Face id={id}/><b>{designs[id].name} · 试机</b><button onClick={()=>setValue(b.initial)}><RotateCcw/>复位</button></header>
    <p>{b.goal}</p>
    <Scope id={id} value={value}/>
    <div className="bench-label">{b.name}<strong>{value} {b.unit}</strong></div>
    <div className="bench-dial">
      <button aria-label={'调低'+b.name} disabled={value<=b.min} onClick={()=>setValue(value-b.step)}><Minus/></button>
      <input type="range" aria-label={b.name} aria-valuetext={value+' '+b.unit} ref={input} min={b.min} max={b.max} step={b.step} value={value}
        onChange={e=>setValue(e.target.valueAsNumber)}/>
      <button aria-label={'调高'+b.name} disabled={value>=b.max} onClick={()=>setValue(value+b.step)}><Plus/></button>
    </div>
    <p className="bench-reply">{pass?cast[id].name+'　'+b.reply:'可拖动滑杆或按左右键。试机不消耗事务，不影响周进度。'}</p>
    <footer>
      <button className="quiet" onClick={back}>返回小样</button>
      {s.proof?<span className="good"><CheckCheck/>已刻 {s.proof.value} {b.unit}</span>:
        allowed?<button className="primary" disabled={!pass} onClick={stamp}>刻上参数<Check/></button>:
          <small>{s.done?'回放试机':'继续试作后可刻上参数'}</small>}
    </footer>
  </section>
}
