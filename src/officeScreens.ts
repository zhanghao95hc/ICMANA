import {canvas,dot,halo,oval,pen,pen3,poly} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import {W,H} from './pixelRoom.ts'
import {paintNight} from './afterLight.ts'
import {machineArt} from './workcellArt.ts'
import type {Visit} from './dateTime.ts'
import type {Tool} from './workcell.ts'
import type {Site} from './venture.ts'

type Furniture='nightFrame'|'console'
type Production={site:Site,tool:Tool,call:boolean,active:boolean}
const ink='#152337',paper='#ffedc1',gold='#ffad61',mint='#79f7e7'
const prints=new Map<string,HTMLCanvasElement>()
function panel(v?:Visit,rig?:Production){
  const key=rig?rig.tool+rig.site:v?[v.id,v.part,v.reply].join('/'):'default'
  const cached=prints.get(key)
  if(cached)return cached
  const full=canvas(W,H),print=canvas(80,45)
  const paint=rig?machineArt(rig.tool,rig.site,true,false):paintNight(v?.id??'shen',v?.part,v?.reply)
  paint(full.getContext('2d')!,4.12)
  const c=print.getContext('2d')!
  c.imageSmoothingQuality='high'
  c.drawImage(full,0,0,80,45)
  if(prints.size>=12)prints.delete(prints.keys().next().value!)
  prints.set(key,print)
  return print
}

// Both faces are lit. Project the photo onto the same screen plane as the
// brass frame, including after a quarter-turn or a change of paint.
function screen(c:Ink,k:Furniture,d:number,v?:Visit,rig?:Production){
  const {point}=pen3(c,d),art=k==='nightFrame'
  const slope=d%2?.5:-.5
  const [x,y]=point(d<2?.102:-.102,0,art?56:62)
  c.save()
  c.transform(1,slope,0,1,Math.round(x),Math.round(y))
  const h=art?30:23,w=40
  dot(c,-w/2-1,-h/2-2,w+2,h+4,ink)
  const photo=panel(v,art?undefined:rig??{site:'bay',tool:'probe',active:false,call:false})
  c.imageSmoothingEnabled=true
  c.drawImage(photo,0,0,80,45,-w/2,-h/2,w,h)
  for(let i=2;i<h;i+=3)dot(c,-w/2,i-h/2,w,1,'#0d1d393d')
  poly(c,[[-19,-h/2],[-7,-h/2],[5,h/2],[-1,h/2]],'#fff3c11c')
  if(art){
    pen(c,[[-20,15],[-20,-16],[20,-16]],'#fff2c897')
    dot(c,-19,19,19,1,paper)
    for(let j=0;j<5;j++)dot(c,4+j*3,18,2,2,j<=(v?.part??0)?gold:'#6a5760')
  }else{
    dot(c,-20,14,30,3,'#23485c')
    for(let j=0;j<5;j++)dot(c,-19+j*6,15,4,1,j<4?mint:gold)
  }
  c.restore()
}
export function frameCase(c:Ink,k:Furniture,d:number,col:(base:string)=>string){
  const {box,face,point,line}=pen3(c,d)
  const side=d<2?1:-1,wood=col('#ce835e')
  if(k==='nightFrame'){
    for(const v of [-.32,.32]){
      box(0,v,.5,.11,0,3,ink)
      box(0,v,.44,.09,3,3,'#e7b97c')
      box(0,v,.1,.1,6,39,wood)
    }
    box(0,0,.23,.8,16,5,'#9d573e')
    face(side*.119,0,.56,18,1.7,gold)
    box(0,0,.18,.98,29,52,wood,ink)
    face(side*.094,0,.9,32,45,'#754439',ink)
    box(0,0,.23,1,81,3,'#efb584',ink)
    box(0,0,.16,.94,84,1,paper)
    for(const v of [-.44,.44])for(const h of [31,77])face(side*.101,v,.046,h,1.9,paper)
    line([side*.116,-.41,78],[side*.116,.41,78],gold,1.8)
  }else{
    const tone=col('#248d9a'),s=side
    box(0,0,.58,.79,0,5,ink)
    box(0,0,.52,.73,5,22,tone,ink)
    face(s*.268,-.07,.42,9,13,ink)
    for(let j=0;j<3;j++)face(s*.272,-.07,.36,11+j*4,1.2,'#538398')
    box(0,0,.54,.74,27,2,mint)
    box(0,0,.18,.46,29,21,'#37445d')
    box(0,0,.19,.96,42,38,tone,ink)
    face(s*.1,0,.9,43,35,ink)
    box(0,0,.218,.96,80,2,'#9ac4c5')
    box(s*.275,0,.37,.77,32,6,tone,ink)
    box(s*.266,-.13,.235,.38,38,1,ink)
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(s*(.19+i*.074),-.26+j*.091,.058,.068,39,1,j===3?mint:'#a7b8c8')
    const path:Point[]=[point(s*.27,.135,41),point(s*.24,.165,43),point(s*.24,.333,43),point(s*.27,.372,41)]
    pen(c,path,ink,7);pen(c,path,gold,4)
    for(const pt of [path[0],path[3]]){oval(c,pt,4,3,ink);oval(c,[pt[0],pt[1]-1],3,2.5,gold)}
    box(0,.3,.133,.16,82,2,ink)
    box(0,.3,.1,.1,84,6,'#56dac9')
  }
  screen(c,k,d)
}

export function glowScreen(c:Ink,k:Furniture,d:number,t:number,v?:Visit,rig?:Production){
  screen(c,k,d,v,rig)
  const {point}=pen3(c,d)
  if(k==='nightFrame'){
    halo(c,[0,-58],52,'#ffc58350')
    for(let i=0;i<4;i++){
      const h=23+(t*8+i*16)%64,x=Math.sin(t*.93+i*11)*22,y=-h
      const size=1.5+.6*Math.sin(t*2+i)
      halo(c,[x,y],7,'#ffa0447b')
      dot(c,x,y,size,size,paper)
    }
  }else{
    const p=point(0,.3,89)
    const light=rig?.call?gold:rig?.active?mint:'#5e8995'
    oval(c,p,3.5,3.6,light)
    if(rig?.call||rig?.active){
      halo(c,p,(rig?.call?26:13)+4*Math.cos(t*5),light+'cd')
      dot(c,p[0]-1,p[1]-1,3,3,paper)
    }
    if(rig?.call){
      for(let i=0;i<2;i++){
        c.beginPath();c.arc(...p,7+i*4+Math.sin(t*5),-1.28,-.08)
        c.strokeStyle=paper;c.lineWidth=1.5;c.stroke()
      }
    }
  }
}
