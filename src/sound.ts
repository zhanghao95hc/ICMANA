import {unlockFoley} from './officeSound.ts'
import {artKey} from './portrait.ts'
import type { Options, Edition } from './model.ts'

export function media(path:string):string {
  return (window as Window & {siliconMedia?:Record<string,string>}).siliconMedia?.[path] ?? './'+path
}
export const image=(id:string,edition:Edition)=>media('art/'+artKey(id,edition)+'.webp')
export const proof=(id:string,edition:Edition)=>media('proofs/'+artKey(id,edition)+'.webp')
type Track='studio'|'tide'
let opened=false,pageAway=false
let current:Track='tide'
let preference:Options
const tracks:Partial<Record<Track,HTMLAudioElement>>={}
let ramp=0
function refresh(){
  if(!opened||!preference)return
  const target=preference.muted||pageAway||document.hidden?0:preference.music/100
  if(target>0){
    let next=tracks[current]
    if(!next){
      next=new Audio(media('sound/'+current+'.mp3'))
      next.loop=true
      next.volume=0
      tracks[current]=next
    }
    if(next.paused)next.play().catch(()=>{opened=false})
  }
  cancelAnimationFrame(ramp)
  const time=performance.now()
  const items=Object.entries(tracks).map(([name,a])=>({a,initial:a.volume,to:name===current?target:0}))
  function tick(now:number){
    const f=!target?1:Math.min(1,Math.max(0,(now-time)/640))
    for(const {a,initial,to} of items){
      a.volume=initial*(1-f)+to*f
      if(f===1&&!to&&!a.paused)a.pause()
    }
    if(f<1)ramp=requestAnimationFrame(tick)
  }
  tick(time)
}
export function mix(track:Track,options:Options){
  current=track
  preference=options
  refresh()
}
export function enableAudio(){
  unlockFoley()
  if(opened)return
  opened=true
  refresh()
}
document.addEventListener('visibilitychange',refresh)
window.addEventListener('pagehide',()=>{pageAway=true;refresh()})
window.addEventListener('pageshow',()=>{pageAway=false;refresh()})
