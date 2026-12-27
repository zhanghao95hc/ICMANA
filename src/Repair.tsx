import {useState} from 'react'
import {ArrowRight, Check, ChevronRight, CircleCheck, CircuitBoard, Coins, Cpu, Lightbulb, LockKeyhole, RotateCcw, ScanLine} from 'lucide-react'
import {Modal, useGame, useUI} from './ui.tsx'
import {currentLines,designs,fixCount,laneName,managed,pending,projects,rowName,sampleHint,samples,address} from './arrayLab.ts'
import type {Axis,Design} from './arrayLab.ts'
import {nextDesign,projectQuote,releaseDesign,repair} from './repair.ts'
import type {Decision,Operation} from './repair.ts'
import {pad,signed} from './model.ts'
import {remaining} from './enterprise.ts'

const lanes=Array.from({length:8},(_,i)=>i)
function Chip({id}:{id:number}){
  const g=useGame(),v=currentLines(g,id)
  return <svg viewBox="0 0 36 36" aria-hidden="true">
    <rect x=".5" y=".5" width="35" height="35" stroke="currentColor" fill="#0f1b2d"/>
    {samples[id].faults.map(at=><rect key={at} x={2+(at%8)*4} y={2+(at>>3)*4} width="3.3" height="3.3"
      fill={v.rows.includes(at>>3)||v.cols.includes(at%8)?'#94f4cd':'#ff9181'}/>)}
  </svg>
}
function Matrix({id}:{id:number}){
  const g=useGame(),{play,toast}=useUI()
  const v=currentLines(g,id),board=samples[id]
  const [tip,suggest]=useState(false)
  const [glow,hover]=useState<{axis:Axis,n:number}>()
  const [pin,inspect]=useState<number>()
  const left=pending(v,id)
  const available=(axis:Axis,n:number)=>v[axis].includes(n)||v[axis].length<board[axis]
  function edit(op:Operation){
    if(typeof op==='object'&&!available(op.axis,op.index)){
      toast('备用'+(op.axis==='rows'?'行':'列')+'已用完，先点亮起的编号撤回')
      return
    }
    const next=repair(g,id,op)
    if(next===g)return
    inspect(undefined)
    suggest(false)
    hover(undefined)
    play(next)
  }
  function lane(axis:Axis,n:number){
    const active=v[axis].includes(n)
    return <button key={axis+n} aria-label={laneName(axis,n)} disabled={v.sealed}
      onPointerEnter={()=>hover({axis,n})} onPointerLeave={()=>hover(undefined)}
      onFocus={()=>hover({axis,n})} onBlur={()=>hover(undefined)}
      className={'bank-lane '+axis+(pin!==undefined&&(axis==='rows'?pin>>3:pin%8)===n?' pinned':'')}
      aria-pressed={active} onClick={()=>edit({axis,index:n})}>
      {axis==='rows'?rowName(n):n+1}
    </button>
  }
  function cell(row:number,col:number){
    const at=row*8+col
    const bad=board.faults.includes(at)
    const onRow=v.rows.includes(row),onCol=v.cols.includes(col)
    const near=glow&&(glow.axis==='rows'?row:col)===glow.n
    const name='bit'+(onRow?' rh':'')+(onCol?' cv':'')+(near?' glow':'')+(bad?' fault':'')+(pin===at?' pick':'')
    if(!bad)return <i key={at} className={name}/>
    return <button key={at} className={name} aria-label={address(at)+(onRow||onCol?' 已覆盖':' 坏点')}
      aria-pressed={pin===at} disabled={v.sealed} onClick={()=>inspect(pin===at?undefined:at)}>
      {onRow||onCol?<Check/>:<i/>}
    </button>
  }
  function swap(axis:Axis,i:number){
    const on=v[axis].includes(i)
    return <button onClick={()=>edit({axis,index:i})} className={'soft '+axis}>{on?'撤回':'替换'} {laneName(axis,i)}</button>
  }
  return <section className={'die-pane'+(v.sealed?' is-fixed':'')}>
    <header><span>备用行 <b>{board.rows-v.rows.length} / {board.rows}</b></span><span>备用列 <b>{board.cols-v.cols.length} / {board.cols}</b></span></header>
    <div className="silicon" role="group" aria-label="存储阵列，点击左侧行号或上方列号替换">
      <div className="rows-of-bits"><ScanLine/>{lanes.map(i=>lane('cols',i))}</div>
      {lanes.map(row=><div key={row} className="rows-of-bits">{lane('rows',row)}{lanes.map(col=>cell(row,col))}</div>)}
    </div>
    <div className="die-controls">
      <output className={!left.length?'good':''} aria-live="polite">{v.sealed?<><CircleCheck/>已提交</>:left.length?'剩 '+left.length+' 处坏点':'已全部覆盖'}</output>
      <div className="meter-track">{board.faults.map((n,i)=><i key={n} className={i<board.faults.length-left.length?'done':''}/>)}</div>
      <button disabled={v.sealed||!v.rows.length&&!v.cols.length} onClick={()=>edit('reset')} aria-label="清空本片"><RotateCcw/>清空</button>
      <button disabled={v.sealed||!left.length} aria-pressed={tip} onClick={()=>{inspect(undefined);suggest(!tip)}}><Lightbulb/>提示</button>
    </div>
    <div className="die-caption" aria-live="polite">
      {v.sealed?<span>坏点已全部修好。可切换样片查看保留的方案。</span>:
        pin!==undefined?<><b>{address(pin)}</b>{swap('rows',pin>>3)}{swap('cols',pin%8)}</>:
        !left.length?<button className="primary" onClick={()=>edit('submit')}><Check/>提交这块样片</button>:
        tip?<span><Lightbulb/>{sampleHint(v,id)}</span>:<span>点行号或列号替换整条线。再点一次撤回，也可直接选红色坏点。</span>}
    </div>
  </section>
}
function Program({p}:{p:Design}){
  const g=useGame(),d=designs[p],{ask,play,close}=useUI()
  const solved=fixCount(g,p),owned=managed(g,p)
  const [selected,select]=useState(()=>[0,1,2].find(i=>!currentLines(g,p*3+i).sealed)??2)
  const id=p*3+selected
  function option(choice:Decision){
    const self=choice==='retain',label=self?'自研投用':'授权转让'
    const {cash,reason}=projectQuote(g,p,choice)
    const detail=self?d.effect:d.client+'一次性付款，自用效果不再生效。'
    const title=label+' · '+d.name
    return <button disabled={!!reason} onClick={()=>ask({title,ok:'确认'+label,body:'使用 1 次公司事务，'+(self?'投入 '+d.cost:'收取 '+d.fee)+' 万。'+detail+'只能选一个方案。',run:()=>{
      const n=releaseDesign(g,p,choice)
      if(n!==g){close();play(n)}
    }})}>
      <strong>{self?<Cpu/>:<Coins/>}{label}<span>{signed(cash)} 万</span></strong>
      <small>{solved===3&&reason?reason:detail}</small>
    </button>
  }
  if(g.week<d.open)return <div className="bank-locked"><LockKeyhole/><h3>第 {d.open} 周 · {d.name}</h3><p>{d.intro}</p></div>
  return <div className="die-lab">
    <div className="die-intro"><small>{d.client}　/　{d.part}</small><h3>{d.name}<span>SRAM</span></h3><p>{d.intro}</p></div>
    <nav className="sample-picks" aria-label="选择样片">{[0,1,2].map(i=>{
      const key=p*3+i,fixed=currentLines(g,key).sealed
      return <button key={i} aria-pressed={selected===i} aria-label={'样片 '+(i+1)} onClick={()=>select(i)}>
        <Chip id={key}/><span>样片 {pad(i+1)}<small className={fixed?'good':''}>{fixed?<><Check/>通过</>:samples[key].faults.length+' 处坏点'}</small></span>
      </button>
    })}</nav>
    <Matrix id={id} key={id}/>
    <aside className="die-policy">
      <div className="die-progress"><CircuitBoard/>样片验收 {solved} / 3<small>事务余 {remaining(g)} 次</small></div>
      {solved<3&&currentLines(g,id).sealed?<button className="primary next-chip" onClick={()=>select([0,1,2].find(i=>!currentLines(g,p*3+i).sealed)!)}>下一块样片<ChevronRight/></button>:
      <p>{owned?'该型号已结项，可以随时查看修复图。':solved===3?'修复完成。选择一项去向，消耗 1 次公司事务。':'覆盖全部坏点才能提交。修复不占日程或事务，三块样片验收后可选一项去向。'}</p>}
      {owned?<div className="die-signature"><CircleCheck/><div><h3>{owned==='retain'?'已投用':'已授权'}</h3><p>{owned==='retain'?d.effect:d.client+'已收到图纸，授权费 '+d.fee+' 万已入账。'}</p></div></div>:
      <div className="die-decisions">{option('retain')}{option('license')}</div>}
    </aside>
  </div>
}
export function Repair(){
  const g=useGame(),{back}=useUI()
  const [p,pick]=useState<Design>(()=>nextDesign(g))
  return <Modal wide scene="chip" classes="repair-panel" title="晶圆修复台" aside={<small>第 {pad(g.week)} 周　·　{g.cash} 万</small>}>
    <nav className="tabs">{projects.map(k=>{
      const d=designs[k],state=managed(g,k)
      return <button key={k} aria-pressed={p===k} onClick={()=>pick(k)}>{d.name}
        <small>{g.week<d.open?'第 '+d.open+' 周':state?state==='retain'?'已投用':'已授权':fixCount(g,k)+' / 3'}</small>
      </button>
    })}</nav>
    <div className="scroll" key={p}><Program p={p}/></div>
    <div className="next-row"><small>替换方案随进度保存</small><button className="quiet" onClick={back}>返回<ArrowRight/></button></div>
  </Modal>
}
