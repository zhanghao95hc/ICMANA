import {useId,useLayoutEffect,useRef,useState} from 'react'
import {ChevronDown,RotateCcw} from 'lucide-react'
import {motionIds,motions} from './mascot.ts'
import type {Motion} from './mascot.ts'
import {XiaoXin} from './XiaoXin.tsx'

// Local to the help layer. A preview does not change the actual advice,
// trigger a game event or write the player's preferences.
export function XinStage({pose}:{pose:Motion}){
  const id=useId()
  const [sample,select]=useState<{pose:Motion,take:number}>()
  const pane=useRef<HTMLElement>(null)
  const open=!!sample
  useLayoutEffect(()=>{
    // Bring the controls into reach on a short display, once per opening.
    // Picking another gesture should never move the player's scroll position.
    if(open)pane.current?.scrollIntoView({block:'nearest'})
  },[open])
  const play=(next:Motion)=>select(s=>({pose:next,take:(s?.take??0)+1}))
  return <>
    <button className="xin-toggle" aria-expanded={open} aria-controls={open?id:undefined} title="小芯的动作"
      aria-label={sample?'收起小芯的动作':'查看小芯的动作'} onClick={()=>sample?select(undefined):play(pose)}>
      <XiaoXin pose={pose}/>
      <span>{sample?'收起':'看动作'}<ChevronDown/></span>
    </button>
    {sample&&<section ref={pane} className="xin-stage" aria-label="小芯的动作" id={id}>
      <div className="xin-theatre">
        <div className="xin-pad" aria-hidden="true"/>
        <XiaoXin key={sample.take} pose={sample.pose}/>
      </div>
      <div className="xin-studio">
        <div className="xin-title">
          <h3>小芯的动作</h3>
          <button onClick={()=>play(sample.pose)}><RotateCcw/>重播</button>
        </div>
        <p aria-live="polite" aria-atomic="true">{motions[sample.pose][1]}</p>
        <div className="xin-poses" role="group" aria-label="选择动作">
          {motionIds.map(m=><button key={m} aria-pressed={m===sample.pose} onClick={()=>play(m)}>{motions[m][0]}</button>)}
        </div>
      </div>
    </section>}
  </>
}
