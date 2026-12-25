import {useLayoutEffect,useRef} from 'react'
import type {MouseEvent,PointerEvent} from 'react'

// The photo is a button as well as a swipe surface. Consume a one-finger
// horizontal pan early, so a browser fling doesn't swallow the next tap.
// Leave pinch zoom, vertical gestures and keyboard clicks alone.
export function usePhotoSwipe(visible:boolean,step:(n:number)=>void,tap:()=>void){
  const ref=useRef<HTMLButtonElement>(null)
  const start=useRef<{x:number,y:number}|null>(null)
  const swiped=useRef(false)
  useLayoutEffect(()=>{
    const el=ref.current
    if(!visible||!el)return
    function pan(e:TouchEvent){
      if(e.touches.length!==1||!start.current||!e.cancelable)return
      const {clientX,clientY}=e.touches[0]
      if(Math.abs(clientX-start.current.x)>Math.max(5,Math.abs(clientY-start.current.y)*1.35))e.preventDefault()
    }
    el.addEventListener('touchmove',pan,{passive:false})
    return ()=>el.removeEventListener('touchmove',pan)
  },[visible])
  return {
    ref,
    onPointerDown(e:PointerEvent<HTMLButtonElement>){
      if(!e.isPrimary){start.current=null;swiped.current=true;return}
      start.current={x:e.clientX,y:e.clientY}
      swiped.current=false
    },
    onPointerUp(e:PointerEvent<HTMLButtonElement>){
      if(!start.current||!e.isPrimary)return
      const dx=e.clientX-start.current.x,dy=e.clientY-start.current.y
      if(Math.abs(dx)>Math.max(42,Math.abs(dy)*1.35)){step(dx<0?1:-1);swiped.current=true}
      start.current=null
    },
    onPointerCancel(){start.current=null},
    onClick(e:MouseEvent<HTMLButtonElement>){if(!e.detail||!swiped.current)tap()}
  }
}
