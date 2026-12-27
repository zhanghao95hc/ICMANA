import type {Lead} from './model.ts'
import {leads} from './model.ts'
import {panel,W,H,drawLayer} from './pixelRoom.ts'
import {radio,shop,garden,lake} from './roomProps.ts'
import {aquarium,cinema} from './nightScreen.ts'
import type {Animate} from './roomProps.ts'
import {horizon,weather} from './windowLight.ts'
import type {Skyline} from './windowLight.ts'
import type {Point} from './isometric.ts'
import {dot,random} from './isometric.ts'

export const markers:Record<Lead,[Point,Point]>={
  shen:[[82,90],[226,176]],xia:[[107,138],[345,55]],xu:[[173,145],[277,161]],
  lin:[[105,116],[308,114]],chi:[[149,65],[331,162]],tao:[[94,94],[298,72]]
}
const windows:Partial<Record<Lead,Skyline>>={shen:'radio',xia:'lake',xu:'shop',lin:'garden'}
// The scenic planes are made once, then only the moving parts are redrawn.
// Snapshot exports use the very same clock at a fixed exposure.
export function paintNight(id:Lead,part=0,reply=0):Animate{
  const seed=7200+leads.indexOf(id)*17
  const back=panel(W,H,seed),front=panel(W,H,seed+1),finish=panel()
  const outside=windows[id]
  if(outside)horizon(back,outside,part)
  const motion=({shen:radio,xia:lake,xu:shop,lin:garden,chi:aquarium,tao:cinema})[id](front,part,reply===1)
  const {c,spots,box}=finish
  const g=c.createRadialGradient(W*.5,H*.44,66,W*.5,H*.46,W*.6)
  g.addColorStop(0,'#08072200');g.addColorStop(.67,'#090b2022');g.addColorStop(1,'#07071a8e')
  box(0,0,W,H,g)
  spots(0,0,W,H,7500,['#020b1a0a','#ffe3df0a'])
  return (ink,t)=>{
    drawLayer(ink,back)
    if(outside)weather(ink,outside,t,part)
    drawLayer(ink,front)
    motion(ink,t)
    const r=random(seed)
    for(let i=0;i<46;i++){
      const x=W*r(),y=H*r()
      dot(ink,x+4*Math.sin(y+t*.21),y+4*Math.sin(x+t*.43),1,1,i%3?'#ffedbb72':'#fff7eabb')
    }
    drawLayer(ink,finish)
  }
}
