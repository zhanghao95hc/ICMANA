import { useState } from 'react'
import { Check, CircleCheck, CircleDashed, Lightbulb, Pin, RotateCcw, Send, X } from 'lucide-react'
import { acceptBench, adjust, assess, attenuation, baseSetting, capacitors, measure, recommendation, requirements } from './bench.ts'
import type { Reading } from './bench.ts'
import { cast, contracts, has } from './model.ts'
import type { BenchSetting, Person, Route } from './model.ts'
import { Face, Modal, useGame, useUI } from './ui.tsx'

const x=(f:number)=>44+f*26
const y=(v:number)=>25-v*10
const response=(b:number)=>Array.from({length:181},(_,i)=>
  (i?'L':'M')+x(i/10).toFixed(1)+' '+y(attenuation(i/10,b)).toFixed(1)).join(' ')
function Sweep({current,need,refPoint}:{current:Reading,need:number,refPoint?:Reading}){
  const f=current.band
  return <figure className="sweep">
    <figcaption><span>幅频响应</span><span className="good">−3 dB　{f.toFixed(1)} kHz</span></figcaption>
    <svg viewBox="0 0 534 242" role="img" aria-label={'带宽 '+f+' 千赫兹，需达到 '+need+' 千赫兹'}>
      <defs><linearGradient id="benchFill" x2="0" y2="1"><stop stopColor="#8af5cf" stopOpacity=".22"/><stop offset="1" stopColor="#8af5cf" stopOpacity=".015"/></linearGradient></defs>
      <g stroke="#c2cfe423">
        {Array.from({length:19},(_,i)=><path key={i} d={'M'+x(i)+' 17V205'}/>)}
        {Array.from({length:7},(_,i)=><path key={i} d={'M44 '+y(-3*i)+'H512'}/>)}
      </g>
      <path d={response(f)+'V205H44Z'} fill="url(#benchFill)"/>
      <g fill="#b8c4d4" fontSize="14">
        {[0,-3,-6,-9,-12,-15,-18].map(d=><text key={d} x="33" y={y(d)+5} textAnchor="end">{d}</text>)}
        {[0,3,6,9,12,15,18].map(k=><text key={k} x={x(k)} y="227" textAnchor="middle">{k}</text>)}
        <text x="4" y="13" fontSize="12">dB</text>
        <text x="476" y="200" fontSize="12">kHz</text>
      </g>
      {refPoint&&<path d={response(refPoint.band)} stroke="#cad5eaac" strokeWidth="2.2" fill="none" strokeDasharray="6 5"/>}
      <path d={'M'+x(need)+' 17V205'} stroke="#ffbb99" strokeDasharray="3 4" strokeWidth="2"/>
      <path d={'M44 '+y(-3)+'H512'} stroke="#fff6e981" strokeDasharray="6 5" fill="none"/>
      <path d={response(f)} stroke="#9affdb" strokeWidth="2.8" fill="none"/>
      <circle cx={x(f)} cy={y(attenuation(f,f))} r="5" stroke="#112442" strokeWidth="2" fill="#91ffdf"/>
      <text x={x(need)+7} y="15" fontSize="14" fill="#ffcbb1">要求 {need} kHz</text>
    </svg>
    {refPoint&&<div className="ref-line"><span>虚线参照</span><span>{refPoint.power} µW</span>/<span>{refPoint.band.toFixed(1)} kHz</span>/<span>{refPoint.noise.toFixed(1)} µV</span></div>}
  </figure>
}
const labels=[
  ['power','前端功耗','µW','≤'],
  ['band','有效带宽','kHz','≥'],
  ['noise','带内噪声','µV','≤']
] as const
function Gauges({reading,route}:{reading:Reading,route:Route}){
  const status=assess(route,reading)
  return <div className="gauges" aria-live="polite">
    {labels.map(([k,title,unit,sign])=><div key={k} className={status[k]?'in-range':'out-range'}>
      <span>{status[k]?<CircleCheck/>:<CircleDashed/>}{title}</span>
      <strong>{reading[k].toFixed(k==='power'?0:1)} <small>{unit}</small></strong>
      <small>目标 {sign} {requirements[route][k]} {unit}</small>
    </div>)}
  </div>
}
export function Bench(){
  const g=useGame()
  const {play,back,toast}=useUI()
  const [pinned,pin]=useState<BenchSetting>()
  const [guiding,guide]=useState(false)
  const [mentor,ask]=useState<Person>('xu')
  const locked=has(g,'bench')
  const route=g.route
  const s=g.bench??baseSetting
  const r=measure(s)
  const status=assess(route,r)
  const target=requirements[route]
  const customer=contracts[route].customer
  const advise=recommendation(route,s)
  const person=locked?'xu':guiding?advise.id:mentor
  const suggestions:Record<Person,string>={
    xu:route==='harbor'?'港里的师傅说，换趟电池要开两小时的船。前端功耗得压在 128 微瓦以内。':'南屿想听远处的鲸。噪声得压到 10 微伏以内，频带还不能太窄。电源预算我多谈了一点。',
    shen:'偏置电流调大，带宽会变宽，耗电也跟着涨。试试往回收一格，给电池留点余地。',
    lin:'反馈电容加大一档，你看转弯的地方是不是往左走了？带内噪声会变小，可别丢掉右边的信号。',
    xia:'斩波开起来，底噪会低一截。也有代价，再看一眼电池和带宽。'
  }
  function update(patch:Partial<BenchSetting>,who:Person){
    ask(who)
    guide(false)
    play(adjust(g,{...s,...patch}))
  }
  function submit(){
    const next=acceptBench(g)
    if(next===g)return
    play(next)
    pin(undefined)
    toast('验收完成　'+customer+'已支付 '+target.fee+' 万'+(next.plan.length<g.plan.length?'，已撤销多余的修调':''))
  }
  const passed=Number(status.band)+Number(status.power)+Number(status.noise)
  return <Modal title="前端调试" scene="signal" classes="bench" wide aside={<small className="muted">{customer}<span>　/　{locked?'验收记录':'模拟台架'}</span></small>}>
    <div className="scroll">
      <div className="bench-stage">
        <div>
          <Sweep current={r} need={target.band} refPoint={pinned?measure(pinned):undefined}/>
          <Gauges route={route} reading={r}/>
        </div>
        <div className="bench-tools">
          <div>
            <label htmlFor="bias">偏置电流 <b>{s.bias} µA</b></label>
            <input type="range" id="bias" min={20} max={100} step={10} value={s.bias} disabled={locked}
              onChange={e=>update({bias:+e.target.value},'shen')}/>
            <small className="muted">20 µA<span>100 µA</span></small>
          </div>
          <div>
            <span>反馈电容 <b>{s.cap.toFixed(1)} pF</b></span>
            <div className="bench-selector">{capacitors.map(cap=><button key={cap} aria-label={cap.toFixed(1)+' pF'} aria-pressed={s.cap===cap} disabled={locked} onClick={()=>update({cap},'lin')}>{cap.toFixed(1)}</button>)}</div>
          </div>
          <div>
            <span>斩波稳零</span>
            <div className="bench-selector">{[false,true].map((chop,i)=><button key={i} aria-pressed={s.chop===chop} disabled={locked} onClick={()=>update({chop},'xia')}>{chop?'开启':'关闭斩波'}</button>)}</div>
          </div>
          <div className="bench-utils">{locked?<span className="good"><Check/>验收参数已锁定</span>:<>
            <button onClick={()=>pin(pinned?undefined:s)}>{pinned?<X/>:<Pin/>}{pinned?'清除参照':'保留参照'}</button>
            <button onClick={()=>update(baseSetting,'xu')}><RotateCcw/>重置参数</button>
          </>}</div>
        </div>
      </div>
      <div className="bench-mentor">
        <Face id={person}/><div><h3>{cast[person].name}</h3>
          <p>{locked?'验收单我签好了。钱也到了，下楼那杯咖啡，我请。':guiding?advise.text:status.pass?'三项都过线了。这组参数要不要定下来？':suggestions[person]}</p></div>
        {!locked&&!status.pass&&<button className="soft" aria-pressed={guiding} onClick={()=>guide(!guiding)}><Lightbulb/>{guiding?'收起建议':'请教同伴'}</button>}
      </div>
    </div>
    <div className="next-row">
      <small>{locked?'已收款':'验收款'} {target.fee} 万<span>　·　</span><b>{locked?'微澜 01':g.tapeWeek?g.yield===99?'良率已满':'良率 +'+Math.min(3,99-g.yield)+'%':'首批良率 +3%'}</b><span className="muted">　·　模拟参数，不占日程</span></small>
      {locked?<button className="primary" onClick={back}>返回中心</button>:<button className="primary" disabled={!status.pass} onClick={submit}>{status.pass?<><Send/>提交验收</>:'达标 '+passed+' / 3'}</button>}
    </div>
  </Modal>
}
