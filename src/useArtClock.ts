import {useLayoutEffect,useRef} from 'react'
import type {Ink} from './isometric.ts'

// Keep the frame across light switches and pauses. Offscreen canvases and
// hidden pages use no timer and resume without skipping the missed frames.
export function useArtClock(draw:(c:Ink,seconds:number)=>void,still:boolean){
  const frame=useRef<HTMLCanvasElement>(null)
  const clock=useRef(4.12)
  useLayoutEffect(()=>{
    const el=frame.current!,c=el.getContext('2d')!
    draw(c,clock.current)
    if(still)return
    let timer=0,visible=false,last=0
    const tick=()=>{
      const time=performance.now()
      clock.current+=Math.min(.1,(time-last)/1000)
      last=time
      draw(c,clock.current)
    }
    function sync(){
      window.clearInterval(timer)
      if(!visible||document.hidden)return
      last=performance.now()
      timer=window.setInterval(tick,50)
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
    observer.observe(el)
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      observer.disconnect()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange',sync)
    }
  },[draw,still])
  return frame
}
