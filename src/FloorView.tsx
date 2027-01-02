import {placeLabel} from './officeLabels.ts'
import type {LabelBox} from './officeLabels.ts'
import {gardenFrame,nextTrim,officeTrim,trimName} from './gardenFrame.ts'
import type {Trim} from './gardenFrame.ts'
import {SeasonMark} from './SeasonArt.tsx'
import {freightBoard,railway} from './railway.ts'
import {openingPrint,wallClock} from './officeFinish.ts'
import { officeSignals, shiftFor, instrument, projectSign, panelAt } from './officeSignals.ts'
import type { Signals } from './officeSignals.ts'
import {indoorWeather,lightBase,nextSky} from './officeWeather.ts'
import {postmark} from './postmark.ts'
import {officeAction} from './officeActions.ts'
import {exhibitAt} from './exhibit.ts'
import {lightCase} from './showcaseArt.ts'
import {windowLights} from './festivalArt.ts'
import {animateKeepsake,objectHeights} from './keepsakeArt.ts'
import {isToken} from './tokens.ts'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Footprints, X, Camera, Image as FrameIcon, CloudFog, CloudSun, Building2, Waves, Sparkles, CloudRain, Crosshair, Minus, Moon, Pause, Play, Plus, Sun, Sunset, Tags } from 'lucide-react'
import { profiles, signed } from './model.ts'
import type { Game, Identity, Lead, Town } from './model.ts'
import { carpet, deskFor, directions, distance, effectRange, entrance, furnishings, inBounds, relations, same, square, tiles } from './workplace.ts'
import type { Piece, Cell, Floor } from './workplace.ts'
import { Workday, conversation, pose, thought } from './walk.ts'
import type { Worker } from './walk.ts'
import { breeze, skyNames, skyline, officeLight, officeTower, towerPlate } from './cityscape.ts'
import { fieldBounds, grid, interior } from './interior.ts'
import { atmosphere,furnished,shadowPlane } from './officeLighting.ts'
import { canvas, diamond, dot, halo, iso, oval, path, pen, pen3, poly, project, tileAt } from './isometric.ts'
import type { Ink,Point } from './isometric.ts'
import { media } from './sound.ts'
import { IconButton, useUI } from './ui.tsx'

const actors=new Map<Identity,HTMLImageElement>()
export function loadActor(id:Identity){
  if(!actors.has(id)){
    const im=new Image()
    im.src=media('actors/'+id+'.webp')
    actors.set(id,im)
  }
  return actors.get(id)!
}
type Hit={tilt?:number,note?:number,post?:Lead,brief?:boolean,festival?:boolean,x:number,y:number,w:number,h:number,item?:Piece,person?:Identity}
export type Pick={note?:number,post?:Lead,brief?:boolean,festival?:boolean,cell:Cell,item?:Piece,person?:Identity}
type Props={
  g:Game,room:Floor,edit?:boolean,ghost?:Piece,invalid?:string,
  selected?:number,person?:Identity,names?:boolean,group?:'seats'|'furniture'|'finish',
  onSelect:(target:Pick)=>void,onHover?:(cell:Cell)=>void,onDrag?:(p:Piece)=>void,
  clear?:()=>void,focus?:Cell,hideControls?:boolean,tour?:boolean,closeTour?:()=>void,compact?:boolean
}
type Camera={x:number,y:number,zoom:number}
type Stage={hits:Hit[],ox:number,oy:number,s:number,w:number,h:number,over?:Hit,cell?:Cell,work:Workday,frame:number}
function pointOf(a:Worker):Cell{
  const d=directions[a.desk.dir]
  if(a.seat)return {x:a.pos.x+d.x*.24,y:a.pos.y+d.y*.24}
  return a.pos
}
const silhouettes=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
function silhouette(im:HTMLImageElement){
  const cached=silhouettes.get(im)
  if(cached)return cached
  const sheet=canvas(im.naturalWidth,im.naturalHeight),ctx=sheet.getContext('2d')!
  ctx.drawImage(im,0,0)
  ctx.globalCompositeOperation='source-in'
  dot(ctx,0,0,sheet.width,sheet.height,'#33223e')
  silhouettes.set(im,sheet)
  return sheet
}
function peopleShadows(c:Ink,sim:Workday,town:Town,day:number){
  const {w,h}=sim.size
  c.save()
  path(c,[iso(-.5,-.5),iso(w-.5,-.5),iso(w-.5,h-.5),iso(-.5,h-.5)])
  c.clip()
  for(const worker of sim.staff){
    const at=project(pointOf(worker))
    if(!worker.seat)oval(c,at,17,7,'#4b314058')
    c.save()
    c.translate(...at)
    shadowPlane(c,town,day)
    c.globalAlpha=(worker.seat?.57:1)*[.2,.275,.24,.18,.23][day]
    actor(c,worker,[0,0],sim.time,true)
    c.restore()
  }
  c.restore()
}
function actor(c:Ink,worker:Worker,at:Point,time:number,shade=false){
  const im=loadActor(worker.id)
  if(!im.naturalWidth)return
  const frame=pose(worker),mirror=worker.dir===1||worker.dir===2
  const walking=!!worker.path.length
  const bounce=walking?Math.sin(worker.walk*5.6549)**2*2:worker.seat?Math.round(Math.sin(time*3.6+worker.desk.id)*.6):0
  const side=(worker.id==='gao'||worker.id==='cheng'?89:worker.id==='su'||worker.id==='xia'?80:85)
  c.save()
  c.translate(Math.round(at[0]),Math.round(at[1]-bounce))
  if(mirror)c.scale(-1,1)
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low'
  c.drawImage(shade?silhouette(im):im,frame%3*128,Math.floor(frame/3)*128,128,128,-side/2,-side+2,side,side)
  c.restore()
}
const heightArt:Partial<Record<Piece['kind'],number>>={...objectHeights,nightFrame:94,console:98,waferLamp:92,plant:51,desk:74,flowers:55,citrus:89,shelf:96,board:76,lamp:84,server:93,sofa:47,partition:69,runner:7,rug:7,herbs:78,signal:85,camera:77,oven:83,rocker:57,drafting:74,showcase:93,starfish:91,lighthouse:94,owl:83,greenhouse:92,fountain:63,telescope:83,radio:90}
function thing(c:Ink,p:Piece,t:number,day:number,demo=false){
  const at=p.kind==='desk'?tiles(p)[1]:p
  const v=project(at)
  if(p.kind==='desk'&&!p.owner)furnished(c,'chair',project(p),p.dir,0,day)
  furnished(c,p.kind,v,p.dir,p.tint??0,day)
  if(demo)return
  if(isToken(p.kind))animateKeepsake(c,p.kind,p.dir,v,t)
  if(p.kind==='waferLamp'){
    const x=v[0],y=v[1]-56,s=Math.sin(t*1.7+p.id)
    halo(c,[x,y],32+5*s,'#a8fff047')
    const glint:Point=[x+17*s,y+11*Math.cos(t*1.7+p.id)]
    halo(c,glint,9,'#fcffefc4')
    dot(c,glint[0]-2,glint[1],5,1,'#fffade')
    dot(c,glint[0],glint[1]-2,1,5,'#fffade')
  }
  if(p.kind==='starfish'){
    const x=v[0],y=v[1]-53
    const t0=t*2+p.id
    halo(c,[x,y],27+4*Math.sin(t0),'#ffc04b80')
    pen(c,[[x-2,y],[x+2,y-4],[x+4,y+1],[x+9,y]],'#fff0ad',2)
    for(let i=0;i<3;i++){
      const drift=(t*7+i*9)%27
      const u=x+(p.dir===1||p.dir===2?1:-1)*(22+4*Math.sin(t0+i))
      oval(c,[u,y-drift],1.5,1.5,drift>19?'#ffebae70':'#fff8ad')
    }
  }
  if(p.kind==='lighthouse'){
    const x=v[0],y=v[1]-76,dir=Math.sin(t*1.32)
    const beam=x+dir*90
    poly(c,[[x,y-2],[beam,y-9],[beam,y+9],[x,y+2]],'#ffe98d42')
    halo(c,[x,y],23+Math.cos(t*2.64)*6,'#ffeca3c7')
    dot(c,x-4,y-3,9,5,'#fff2c9')
  }
  if(p.kind==='fountain'){
    const {point}=pen3(c,p.dir,p.x,p.y)
    for(let i=0;i<3;i++){
      const f=(t*1.54+.42*i)%1
      const a=point(.276,.1*(i-1),38-27*f)
      dot(c,a[0],a[1],2,4,'#ffffff')
      if(f<.62)oval(c,point(.276,.1*(i-1),11),1+f*6,1.3,'#efffffba')
    }
  }
  if(p.kind==='owl'&&(t+p.id*.13)%4.3<.2){
    for(const x of [-8,8]){
      oval(c,[v[0]+x,v[1]-66],7,7,'#ffdfa1')
      pen(c,[[v[0]+x-5,v[1]-65],[v[0]+x,v[1]-63],[v[0]+x+5,v[1]-65]],'#283449',2)
    }
  }
  if(p.kind==='server'){
    for(let i=0;i<3;i++)if(Math.sin(t*(3+i)+i)>0)dot(c,v[0]+(p.dir%2?-16:16),v[1]-24-i*12,2,2,'#b7ffd8')
  }
  if(p.kind==='lamp')halo(c,[v[0],v[1]-62],day>=2?64:30,day>=2?'#ffce6073':'#ffbd5835')
  if(p.kind==='desk'&&p.owner){
    const {point}=pen3(c,p.dir,p.x,p.y)
    const d=pen3(c,p.dir,at.x,at.y)
    if(day>=2){
      halo(c,point(.44,0,32),36,'#72faff32')
      if(p.tint===1||p.tint===3)halo(c,d.point(.08,p.dir===0||p.dir===2?-.43:.43,60),36,'#fff18864')
    }
    const x=v[0]+(p.dir===3?7:p.dir===2?-7:1)
    halo(c,[x,v[1]-49],17,'#9cfff529')
    if(t%4<3.5)dot(c,x,v[1]-47,2,2,'#e3f7d9')
  }
}
function labelFont(popup:boolean,sz:number){
  return (popup?500:600)+' '+sz+'px "Microsoft YaHei","PingFang SC",sans-serif'
}
function label(c:Ink,x:number,y:number,name:string,popup:boolean,sz:number,selected=false,change=0){
  c.save()
  c.font=labelFont(popup,sz)
  const w=c.measureText(name).width+sz*1.48,h=Math.ceil(sz*1.93)
  const bx=Math.round(x-w/2),by=Math.round(y-h)
  c.beginPath();c.roundRect(bx,by,w,h,popup?7:12)
  c.fillStyle=popup?'#fff2de':selected?'#f6c59f':change>0?'#104d4aed':change<0?'#813841ed':'#162740ed'
  c.fill();c.strokeStyle=popup?'#6c4c39ab':change>0?'#90f5d2':change<0?'#ffd3ba':'#f9efcf9c';c.lineWidth=1;c.stroke()
  c.beginPath();c.moveTo(x-4,by+h-1);c.lineTo(x,by+h+4);c.lineTo(x+4,by+h-1);c.fill()
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=popup||selected?'#243348':'#ffedd7'
  c.fillText(name,x,by+h/2+.4)
  c.restore()
}
type Bubble={worker:Worker,pos:Point,popup:boolean,active:boolean}
function paintRoom(c:Ink,p:Props,a:Stage,labels:boolean,lights:Signals,moving:boolean){
  const {day}=lights
  const {room:f,g,edit,ghost}=p
  const {work:sim,s}=a
  const t=sim.time,town=g.company.town
  a.hits=[]
  wallClock(c,lights.clock,t)
  if(!edit){
    indoorWeather(c,sim.size.w,sim.size.h,lights.scene,town,t)
    projectSign(c,sim.size.w,lights,t)
    const [x,y]=panelAt(sim.size.w)
    if(!p.tour)a.hits.push({x:x-38,y:y-30,w:76,h:60,tilt:.5,brief:true})
    if(lights.keepsake){
      const {id,option,paired}=lights.keepsake
      const [u,v]=openingPrint(c,id,option,paired,t,!!a.over?.tilt&&!!a.over.note)
      if(!p.tour)a.hits.push({x:u-18,y:v-27,w:36,h:54,tilt:-.5,note:1})
    }
  }
  if(!edit&&(g.lights||g.products)){
    const spots=windowLights(c,g,sim.size,t,day>=2)
    if(!p.tour)for(const [x,y] of spots)a.hits.push({x:x-16,y:y-15,w:32,h:35,festival:true})
  }
  const nearby:Bubble[]=[]
  if(edit)grid(c,f,sim.size,town,ghost?.id)
  const mark=ghost??f.items.find(o=>o.id===p.selected)
  const seat=edit&&p.group==='seats'&&p.person?deskFor(f,p.person):undefined
  const ties=seat&&p.person?relations(g.company,p.person,f):[]
  if(seat&&labels){
    // Keep the three-square conversation radius on the floor, behind the cast.
    for(let x=0;x<sim.size.w;x++)for(let y=0;y<sim.size.h;y++){
      if(distance({x,y},seat)<=3)diamond(c,{x,y},'#88f4dd3f')
    }
    c.save();c.lineCap='round'
    for(const tie of ties){
      const other=deskFor(f,tie.other)
      if(!other||!tie.shift)continue
      const [x1,y1]=project(seat,4),[x2,y2]=project(other,4)
      const connect=()=>{
        c.beginPath();c.moveTo(x1,y1)
        c.quadraticCurveTo((x1+x2)/2,(y1+y2)/2-46,x2,y2)
        c.stroke()
      }
      c.setLineDash([]);c.lineWidth=4;c.strokeStyle='#2131437a';connect()
      c.setLineDash(tie.shift>0?[7,4]:[2,5]);c.lineWidth=2.8
      c.strokeStyle=tie.shift>0?'#85ffde':'#ff938c';connect()
    }
    c.restore()
  }
  if(edit&&mark){
    const range=effectRange[mark.kind]??0
    if(range)for(let x=0;x<sim.size.w;x++)for(let y=0;y<sim.size.h;y++){
      if(tiles(mark).some(d=>Math.abs(x-d.x)+Math.abs(y-d.y)<=range))diamond(c,{x,y},'#83f5da52')
    }
    for(const tile of tiles(mark))diamond(c,tile,p.invalid&&ghost?'#fa524bb0':'#86f7c781',p.invalid&&ghost?'#ff442c':'#fbffed',3,.5)
  }
  if(!p.tour&&a.cell&&inBounds(a.cell,sim.size)&&!ghost&&(edit||!a.over)){
    diamond(c,a.cell,'#fff3ca42','#ffedbd',1.6,.475)
  }
  if(edit){
    const [mx,my]=project(entrance(town))
    pen(c,[[mx-8,my+3],[mx+3,my+4],[mx+2,my-4]],'#ecffe0',3)
  }
  if(!edit)peopleShadows(c,sim,town,day)
  const using=new Set(sim.staff.filter(w=>w.fixture&&!w.path.length).map(w=>w.fixture!.id))
  const layers:{depth:number,paint:()=>void}[]=[]
  const hit=(point:Point,w:number,h:number,b:Partial<Hit>)=>a.hits.push({x:point[0]-w/2,y:point[1]-h,w,h:h+8,...b})
  for(const o of f.items){
    if(carpet(o.kind))continue
    const chair=o.kind==='desk'
    const last=tiles(o).at(-1)!
    const pos=chair?last:o
    const seat=sim.staff.find(w=>w.desk.id===o.id)
    if(seat&&!seat.seat)layers.push({depth:o.x+o.y,paint:()=>furnished(c,'chair',project(o),o.dir,0,day)})
    const depth=chair?pos.x+pos.y+.02:(o.x+o.y+last.x+last.y)/2+.03
    layers.push({depth,paint:()=>{
      const faded=!!(ghost&&o.id===ghost.id)
      if(faded)c.globalAlpha=.3
      const lit=edit&&o.id===p.selected||a.over?.item?.id===o.id
      if(lit){
        c.shadowColor='#ffefbb';c.shadowBlur=9
      }
      thing(c,o,t,day)
      if(!edit)instrument(c,o,project(pos),lights,t,using.has(o.id))
      if(o.kind==='showcase')lightCase(c,project(o),t,exhibitAt(g,g.company.town))
      if(lit)c.shadowBlur=0
      if(faded)c.globalAlpha=1
      for(const tile of tiles(o))hit(project(tile),58,heightArt[o.kind]??68,{item:o})
    }})
  }
  const reaction=moving&&!p.tour&&!edit&&labels?sim.greeting():undefined
  const chat=reaction??(!edit&&!a.over&&!p.person?sim.staff.map(w=>conversation(w,sim.shift)).find(Boolean):undefined)
  for(const w of sim.staff){
    const m=pointOf(w),pos=project(m)
    const active=(!p.tour||labels)&&(a.over?.person===w.id||p.person===w.id)
    const popup=(!p.tour||labels)&&(chat?chat.speaker===w.id:!p.person&&!a.over&&!edit&&Math.floor(t/6)%sim.staff.length===sim.staff.indexOf(w)&&t%6>2.7&&t%6<5.6)
    layers.push({depth:m.x+m.y+.06,paint:()=>{
      if(active){c.shadowColor='#ebfff5';c.shadowBlur=8}
      if(w.seat&&ghost&&ghost.id===w.desk.id)c.globalAlpha=.3
      actor(c,w,pos,t)
      c.globalAlpha=1;c.shadowBlur=0
      const h=w.seat?66:76
      hit(pos,42,h,{person:w.id,item:w.desk})
      if(active||popup||labels)nearby.push({worker:w,pos:[pos[0],pos[1]-h-7],popup,active})
    }})
  }
  layers.sort((u,v)=>u.depth-v.depth)
  for(const draw of layers)draw.paint()
  if(ghost){
    c.globalAlpha=.78
    c.shadowBlur=7;c.shadowColor=p.invalid?'#ff5944':'#84fff5'
    thing(c,ghost,t,day,true)
    if(ghost.kind==='desk'&&ghost.owner){
      const w=sim.staff.find(w=>w.id===ghost.owner)
      if(w){
        const preview={...w,desk:ghost,pos:ghost,dir:ghost.dir,seat:true}
        actor(c,preview,project(pointOf(preview)),t)
        if(ghost.dir<2)thing(c,ghost,t,day,true)
      }
    }
    c.globalAlpha=1;c.shadowBlur=0
  }
  if(!edit)atmosphere(c,town,sim.size.w,sim.size.h,t,day)
  // Keep small labels in screen pixels, independently of map zoom.
  const z=Math.min(32,Math.max(11,(a.w<710?10.5:12)/s))
  const claimed:LabelBox[]=[]
  // A sentence can span several desks. Reserve the actual painted rectangle,
  // including its pointer, before arranging any of the other labels.
  function reserve(x:number,y:number,text:string,bubble:boolean,extra=0,tail=0){
    c.font=labelFont(bubble,z)
    const w=c.measureText(text).width+z*1.48,h=Math.ceil(z*1.93)
    const left=x-w/2-2-extra,right=x+w/2+2+tail
    return {w,h,y:placeLabel(claimed,left,right,y,h)}
  }
  if(a.over?.brief&&!edit&&!p.tour&&!p.person){
    const [x,y]=panelAt(sim.size.w)
    const text='查看本周简报'
    label(c,x,reserve(x,y-38,text,true).y,text,true,z)
  }
  if(a.over?.note&&a.over.tilt&&!edit&&!p.tour&&!p.person){
    const x=a.over.x+a.over.w/2,text='开业留念 · 翻回第一页'
    label(c,x,reserve(x,a.over.y-6,text,true).y,text,true,z)
  }
  if(a.over?.post&&!edit&&!p.tour&&!p.person){
    const x=a.over.x+a.over.w/2,text=a.over.post===lights.shift.meeting?'今晚有约 · 看短讯':'昨晚的回信'
    label(c,x,reserve(x,a.over.y-8,text,true).y,text,true,z)
  }
  const item=a.over?.item
  if(item&&!edit&&!p.tour&&!p.person&&!item.owner&&!a.over?.person){
    const action=officeAction(g,item.kind)
    const text=(item.kind==='desk'?'空工位':furnishings[item.kind].name)+(action?' · '+action[1]:'')
    const p0=project(item.kind==='desk'?tiles(item)[1]:item)
    const box=reserve(p0[0],p0[1]-(heightArt[item.kind]??70)-11,text,true)
    label(c,p0[0],box.y,text,true,z)
  }
  const byPriority=nearby.sort((a,b)=>+b.active-+a.active||+b.popup-+a.popup||b.pos[1]-a.pos[1])
  for(const {pos,worker:w,active,popup} of byPriority){
    const [x,initial]=pos
    let y=initial
    if((active||popup)&&s>.55&&!edit){
      const text=reaction?.speaker===w.id?reaction.text:active?w.activity:chat?.text??thought(w,sim.shift)
      const box=reserve(x,y,text,true)
      label(c,x,box.y,text,true,z)
      hit([x,box.y],box.w,box.h,{person:w.id,item:w.desk})
      y=box.y-box.h-7
    }
    if(!labels&&!active)continue
    if(ghost&&w.desk.id===ghost.id)continue
    const change=ties.find(t=>t.other===w.id)?.shift??0
    const name=profiles[w.id].name+(seat?.owner===w.id?' · '+square(seat):change?' '+signed(change):'')
    const marked=!edit&&!p.tour&&w.id===lights.bell
    const tonight=w.id===lights.shift.meeting
    const post=!edit&&!p.tour&&(tonight?lights.shift.meeting:w.id===lights.shift.morning?lights.shift.morning:undefined)
    const box=reserve(x,y,name,false,marked?z*2:0,post?z*2.2:0)
    label(c,x,box.y,name,false,z,active,change)
    hit([x,box.y],box.w,box.h,{person:w.id,item:w.desk})
    if(post){
      const r=z*.98,mx=x+box.w/2+r+z*.17,my=box.y-box.h/2
      const rim=tonight?'#ffca9b':'#88f1dd',dark='#25344c'
      halo(c,[mx,my],r*(2.2+.1*Math.sin(t*3)),rim+'84')
      oval(c,[mx,my],r+1,r+1,'#17263c')
      oval(c,[mx,my],r,r,a.over?.post===post?'#fff4dc':rim)
      oval(c,[mx,my],r*.88,r*.88,dark)
      oval(c,[mx-r*.05,my],r*.59,r*.59,rim)
      oval(c,[mx+r*.23,my-r*.21],r*.54,r*.54,dark)
      dot(c,mx+r*.39,my-r*.43,z*.17,z*.17,'#ffedc5')
      hit([mx,my+r],2*r+z*.34,2*r+z*.17,{post})
    }
    if(marked){
      const r=z*.92,mx=x-box.w/2-r-z*.17,my=box.y-box.h/2
      halo(c,[mx,my],r*2.1,'#ffb05463')
      oval(c,[mx,my],r+1.25,r+1.25,'#4e3545')
      oval(c,[mx,my],r,r,a.over?.note?'#fff2ab':'#ffc082')
      dot(c,mx-r*.62,my-r*.39,r*1.24,r*.87,'#773e35')
      pen(c,[[mx-r*.54,my-r*.26],[mx,my+r*.11],[mx+r*.54,my-r*.26]],'#fff0ae',z*.13)
      hit([mx,my+r],2*r+z*.27,2*r+z*.14,{note:g.week})
    }
  }
  if(edit&&ghost){
    const [x,y]=project(ghost)
    const name=square(ghost)+' · '+(p.invalid||furnishings[ghost.kind].name)
    label(c,x,y-(heightArt[ghost.kind]??70)-16,name,true,z)
  }
  if(edit&&!ghost&&p.group==='seats'&&labels)for(const o of f.items)if(o.kind==='desk'&&!o.owner){
    const [x,y]=project(o,65)
    const name='空位 '+square(o)
    const box=reserve(x,y,name,true)
    label(c,x,box.y,name,true,z)
    hit([x,box.y],box.w,box.h,{item:o})
  }
}

export function FloorView(props:Props){
  const {g,room,edit=false,tour=false}=props
  const {library,layer,toast}=useUI()
  const {settings}=library
  const [trimPreview,previewTrim]=useState<Trim>()
  const trim=edit?'none':tour&&trimPreview?trimPreview:officeTrim(library,g.week)
  const root=useRef<HTMLCanvasElement>(null)
  const activity=useRef<HTMLSpanElement>(null)
  const live=useRef(props)
  const [labels,toggleLabels]=useState(props.names??true)
  const [tools,setTools]=useState(false)
  const [hovering,setHovering]=useState(false)
  const showing=!props.compact||tools||hovering
  const [paused,pause]=useState(settings.reduce)
  const moving=!paused&&!edit&&!layer
  const [scenery,setScenery]=useState(false)
  const [card,setCard]=useState(false)
  const windowOnly=tour&&scenery
  const withStamp=tour&&card
  const control=useRef({labels,moving,windowOnly,withStamp})
  const local=useRef<Stage|null>(null)
  const cam=useRef<Camera>({x:0,y:0,zoom:1})
  const [scale,setScale]=useState(1)
  const town=g.company.town
  const boundaries=useMemo(()=>fieldBounds(g.company,town),[g.company,town])
  const [previewLight,setLight]=useState<number>()
  const scene=tour&&previewLight!==undefined?previewLight:officeLight(g)
  const day=lightBase(scene)
  const Light=[Sun,Sunset,Moon,CloudRain,Sparkles,CloudFog,CloudSun][scene]
  const lights=useMemo(()=>officeSignals(g,scene),[g,scene])
  const signals=useRef(lights)
  // Commands copy the save tree even when no desk or prop has moved. Only a
  // new floor plan, location, or new week needs fresh paths and starting poses.
  const layout=useMemo(()=>JSON.stringify([boundaries.width,boundaries.height,room]),[boundaries,room])
  const sim=useMemo(()=>new Workday(g.company,town,room,shiftFor(g,officeLight(g))),[layout,town,g.week])
  const inside=useMemo(()=>interior(g.company,town,room,day),[g.company,town,room,day])
  const dirty=useRef(true)
  useLayoutEffect(()=>{
    signals.current=lights;sim.update(g.company,lights.shift)
    live.current=props;control.current={labels,moving,windowOnly,withStamp};dirty.current=true
  })
  function zoom(next:number,px?:number,py?:number){
    const a=local.current,m=cam.current
    const z=Math.round(Math.min(3.3,Math.max(.65,next))*100)/100
    const factor=z/m.zoom
    const dx=px===undefined||!a?0:px-a.w/2,dy=py===undefined||!a?0:py-a.h/2
    Object.assign(m,{zoom:z,x:dx+(m.x-dx)*factor,y:dy+(m.y-dy)*factor})
    dirty.current=true
    setScale(z)
  }
  function home(){
    cam.current={zoom:1,x:0,y:0}
    dirty.current=true;setScale(1)
  }
  useEffect(()=>{home();setLight(undefined);setScenery(false);setCard(false);previewTrim(undefined)},[town,edit,tour])
  useEffect(()=>{
    if(!tour||!props.person||!local.current)return
    const a=local.current
    zoom(Math.max(cam.current.zoom,Math.min(3.3,1.75*cam.current.zoom/a.s)))
  },[props.person,tour])
  useEffect(()=>{pause(settings.reduce)},[settings.reduce])
  useLayoutEffect(()=>{
    const el=root.current!
    const ctx=el.getContext('2d',{alpha:false})!
    const a:Stage={ox:0,oy:0,s:1,h:1,w:1,hits:[],work:sim,frame:0}
    local.current=a
    let prev=performance.now(),last=0,loop=0
    const leased=officeTower(g,town,day)
    let sky:HTMLCanvasElement
    let rail:ReturnType<typeof railway>
    let garden:ReturnType<typeof gardenFrame>
    let dpi=1
    let plate:HTMLCanvasElement|undefined,plateScene=false
    const b=boundaries
    const campus=!edit&&!tour?el.closest('.campus'):null
    const heads=campus?.querySelectorAll<HTMLElement>('.week-rail,.office-dock,.desk-tease')
    const feet=campus?.querySelector<HTMLElement>('.floor-tools')
    let portrait=false,topInset=0,bottomInset=0
    function size(){
      const w=el.clientWidth,h=el.clientHeight
      if(!w||!h)return
      // Measure the space between the real HUD rails once on resize. The
      // summary can change height after a reply or when a goal wraps.
      const small=!!campus&&matchMedia('(max-aspect-ratio:11/10)').matches
      if(small||portrait){
        portrait=small
        const rect=el.getBoundingClientRect()
        topInset=0
        heads?.forEach(e=>{topInset=Math.max(topInset,e.getBoundingClientRect().bottom-rect.top)})
        bottomInset=feet?rect.bottom-feet.getBoundingClientRect().top:0
        dirty.current=true
      }
      const density=Math.min(window.devicePixelRatio||1,2)
      // ResizeObserver also fires once after observing a new scene. Assigning
      // the same width again would clear the frame we just drew before paint.
      if(a.w===w&&a.h===h&&density===dpi)return
      a.w=w;a.h=h;plate=undefined
      dpi=density
      if(el.width!==Math.round(w*dpi))el.width=Math.round(w*dpi)
      if(el.height!==Math.round(h*dpi))el.height=Math.round(h*dpi)
      const k=Math.min(1,Math.max(.47,820/w))
      sky=skyline(Math.round(w*k),Math.round(h*k),town,scene)
      garden=gardenFrame(trim,sky.width,sky.height,town,day>=2,tour)
      rail=railway(sky.width,sky.height,town,scene,freightBoard(g))
      dirty.current=true
      draw(performance.now())
    }
    function draw(now:number){
      const m=cam.current,{w,h}=a
      const dt=Math.min(.08,Math.max(0,(now-prev)/1000))
      prev=now
      if(!sky||document.hidden)return
      const play=control.current.moving
      if(play)sim.tick(dt)
      if(!dirty.current&&(!play||now-last<1000/36))return
      last=now;dirty.current=false
      const compact=w<710||w<h*1.21
      const spaceTop=edit||tour?10:portrait?Math.min(topInset-2,h*.405):compact?Math.min(82,h*.17):Math.min(30,h*.08)
      const spaceBottom=edit||tour?10:portrait?Math.min(bottomInset+2,h*.24):compact?Math.min(62,h*.16):Math.min(40,h*.08)
      const scale=Math.min((w-(compact?9:32))/b.width,(h-spaceTop-spaceBottom)/b.height)
      a.s=scale*m.zoom
      const limitX=Math.max(w*.33,(b.width*a.s-w)*.5+w*.34)
      const limitY=Math.max(h*.33,(b.height*a.s-h)*.5+h*.34)
      const tracked=tour&&sim.staff.find(worker=>worker.id===live.current.person)
      if(tracked){
        if(activity.current&&activity.current.textContent!==tracked.activity)activity.current.textContent=tracked.activity
        const [x,y]=project(pointOf(tracked),27)
        const alpha=play&&!settings.reduce?1-Math.exp(-Math.max(dt,(now-last)/1000)*8):1
        m.x+=(((b.left+b.right)*.5-x)*a.s-m.x)*alpha
        m.y+=(((b.top+b.bottom)*.5-y)*a.s-m.y)*alpha
      }
      m.x=Math.min(limitX,Math.max(-limitX,m.x))
      m.y=Math.min(limitY,Math.max(-limitY,m.y))
      const ox=a.ox=Math.round((w-(b.left+b.right)*a.s)/2+m.x)
      const oy=a.oy=Math.round((h+spaceTop-spaceBottom-(b.top+b.bottom)*a.s)/2+m.y)
      ctx.setTransform(dpi,0,0,dpi,0,0)
      ctx.imageSmoothingEnabled=false
      ctx.drawImage(sky,0,0,w,h)
      ctx.save();ctx.scale(w/sky.width,h/sky.height)
      breeze(ctx,sky.width,sky.height,sim.time,town,scene,rail)
      garden?.(ctx,sim.time)
      if(leased)towerPlate(ctx,leased,sky.width,sky.height,town)
      ctx.restore()
      const mode=control.current
      if(!mode.windowOnly){
        ctx.save();ctx.translate(ox,oy);ctx.scale(a.s,a.s)
        ctx.imageSmoothingEnabled=a.s<1
        ctx.drawImage(inside,b.left-55,b.top-40)
        paintRoom(ctx,live.current,a,mode.labels,signals.current,mode.moving)
        ctx.restore()
      }else{a.hits=[];a.over=undefined}
      if(mode.withStamp){
        if(!plate||plateScene!==mode.windowOnly){
          plateScene=mode.windowOnly
          plate=postmark(w,h,dpi,town,scene,live.current.g.week,plateScene)
        }
        ctx.drawImage(plate,0,0,w,h)
      }
      a.frame++
    }
    function tick(now:number){loop=requestAnimationFrame(tick);draw(now)}
    const observer=new ResizeObserver(size)
    heads?.forEach(e=>observer.observe(e))
    if(feet)observer.observe(feet)
    observer.observe(el);size();loop=requestAnimationFrame(tick)
    // A reduced-motion room can remain still for the entire week.
    // Render again when its last portrait sheet has decoded.
    void Promise.allSettled(sim.staff.map(w=>loadActor(w.id).decode())).then(()=>{
      if(local.current===a)dirty.current=true
    })
    return()=>{observer.disconnect();cancelAnimationFrame(loop)}
  },[sim,boundaries,town,inside,day,scene,trim,edit,tour,settings.reduce,g.growth])
  useEffect(()=>{
    if(!props.focus||!local.current)return
    const a=local.current,m=cam.current,b=boundaries
    const [x,y]=project(props.focus)
    const s=a.s/m.zoom*Math.max(1.25,m.zoom)
    zoom(Math.max(1.25,m.zoom))
    m.x=((b.left+b.right)*.5-x)*s
    m.y=((b.top+b.bottom)*.5-y+40)*s
    dirty.current=true
  },[props.focus,boundaries])
  useEffect(()=>{
    const el=root.current!
    function locate(e:MouseEvent|PointerEvent){
      const r=el.getBoundingClientRect()
      return {x:e.clientX-r.left,y:e.clientY-r.top}
    }
    const fingers=new Map<number,Cell>()
    let touch:{start:Cell,last:Cell,target:Pick,moved:boolean,drag:boolean,grab?:Cell}|undefined
    let spread=0
    function pinch(){
      const [a,b]=[...fingers.values()]
      return Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))
    }
    function target(pt:Cell){
      const a=local.current!,p=live.current
      const x=(pt.x-a.ox)/a.s,y=(pt.y-a.oy)/a.s
      const cell=tileAt(x,y)
      let hit:Hit|undefined
      for(let i=a.hits.length-1;i>=0;i--){
        const h=a.hits[i]
        if(x<h.x||x>=h.x+h.w)continue
        const top=h.y+(h.tilt??0)*(x-h.x-h.w/2)
        if(y>=top&&y<top+h.h){hit=h;break}
      }
      const piece=p.room.items.find(o=>!carpet(o.kind)&&tiles(o).some(v=>same(cell,v)))??p.room.items.find(o=>tiles(o).some(v=>same(cell,v)))
      const item=hit?.item??piece
      a.over=hit;a.cell=cell
      el.style.cursor=p.ghost?'crosshair':hit||piece?'pointer':'grab'
      dirty.current=true
      return {cell,item,person:hit?.person,festival:hit?.festival,note:hit?.note,post:hit?.post,brief:hit?.brief}
    }
    function down(e:PointerEvent){
      if(e.button>1||control.current.windowOnly)return
      el.setPointerCapture(e.pointerId)
      const v=locate(e)
      fingers.set(e.pointerId,v)
      if(fingers.size>1){spread=pinch();touch=undefined;return}
      touch={start:v,last:v,target:target(v),moved:false,drag:false}
    }
    function move(e:PointerEvent){
      if(control.current.windowOnly)return
      const v=locate(e),p=live.current
      if(fingers.has(e.pointerId))fingers.set(e.pointerId,v)
      if(fingers.size>1){
        const delta=pinch()
        zoom(cam.current.zoom*delta/spread);spread=delta;return
      }
      const t=touch
      if(t){
        if(!t.moved&&Math.hypot(v.x-t.start.x,v.y-t.start.y)>5){
          t.moved=true
          if(p.tour&&p.person)p.clear?.()
          const obj=t.target.item
          if(p.edit&&p.group==='furniture'&&obj&&!p.ghost&&p.onDrag){
            t.drag=true
            t.grab={x:obj.x-t.target.cell.x,y:obj.y-t.target.cell.y}
            p.onDrag(obj)
          }
        }
        if(t.moved&&!t.drag&&!p.ghost){
          cam.current.x+=v.x-t.last.x;cam.current.y+=v.y-t.last.y
          t.last=v;dirty.current=true;el.style.cursor='grabbing';return
        }
      }
      const point=target(v)
      if((p.ghost||t?.drag)&&p.onHover)p.onHover(t?.grab?{x:point.cell.x+t.grab.x,y:point.cell.y+t.grab.y}:point.cell)
    }
    function up(e:PointerEvent){
      fingers.delete(e.pointerId)
      if(!touch||fingers.size)return
      const t=touch;touch=undefined
      if(t.moved&&!t.drag&&!live.current.ghost)return
      const point=target(locate(e))
      if(t.grab)point.cell={x:point.cell.x+t.grab.x,y:point.cell.y+t.grab.y}
      const locked=!t.moved&&!live.current.edit&&(t.target.note||t.target.person)
      live.current.onSelect(locked?t.target:point)
    }
    function leave(){
      const a=local.current
      if(a){a.over=undefined;a.cell=undefined;dirty.current=true}
    }
    function cancel(e:PointerEvent){fingers.delete(e.pointerId);touch=undefined;leave()}
    function wheel(e:WheelEvent){
      if(control.current.windowOnly)return
      e.preventDefault()
      const pt=locate(e)
      zoom(cam.current.zoom*Math.exp(-Math.sign(e.deltaY)*.123),pt.x,pt.y)
    }
    el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move)
    el.addEventListener('pointerup',up);el.addEventListener('pointerleave',leave)
    el.addEventListener('pointercancel',cancel);el.addEventListener('wheel',wheel,{passive:false})
    return()=>{
      el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move)
      el.removeEventListener('pointerup',up);el.removeEventListener('pointerleave',leave)
      el.removeEventListener('pointercancel',cancel);el.removeEventListener('wheel',wheel)
    }
  },[])
  function follow(step:number){
    const list=sim.staff
    if(!list.length)return
    const index=list.findIndex(w=>w.id===props.person)
    const w=list[index<0?0:(index+step+list.length)%list.length]
    props.onSelect({person:w.id,cell:w.current})
  }
  function capture(){
    const canvas=root.current
    if(!canvas)return
    canvas.toBlob(blob=>{
      if(!blob){toast('照片保存失败，请重试');return}
      const link=document.createElement('a')
      link.download='心动阈值-'+(town==='bay'?'临津':'栖川')+'-第'+g.week+'周-'+skyNames[scene]+(windowOnly?'-窗外':'')+(withStamp?'-明信片':'')+'.png'
      link.href=URL.createObjectURL(blob)
      link.click();window.setTimeout(()=>URL.revokeObjectURL(link.href),5000)
      toast('办公室照片已生成')
    },'image/png')
  }
  return <div data-trim={trimName[trim]} data-sky={skyNames[scene]} data-project={lights.project} className={'floor-viewport'+(windowOnly?' scenery':'')+(withStamp?' postcard':'')}>
    <canvas ref={root} aria-label={(town==='bay'?'临津总部':'栖川分部')+(edit?'装修平面':'办公室实景')} onContextMenu={e=>{e.preventDefault();props.clear?.()}}/>
    {tour&&<div className="panorama-tools">
      <button onClick={props.closeTour}><ArrowLeft/>{g.phase==='end'?'返回结局':'返回经营'}</button>
      <button onClick={()=>setLight(nextSky(scene,!!g.lights))} aria-label="切换光照" title="切换光照，不消耗时间"><Light/>{skyNames[scene]}</button>
      <button className="trim-preview" aria-label="切换窗饰" title={'窗饰预览 · '+trimName[trim]+'，退出全景后恢复'} onClick={()=>previewTrim(nextTrim(trim))}>
        {trim==='none'?<X/>:<SeasonMark season={trim}/>}{trimName[trim]}
      </button>
      <button aria-pressed={windowOnly} aria-label={windowOnly?'回到室内':'只看窗外'} onClick={()=>{props.clear?.();setScenery(!scenery)}} title={windowOnly?'回到室内':'只看窗外的城市'}>{windowOnly?<Building2/>:<Waves/>}{windowOnly?'室内':'窗外'}</button>
      <button aria-pressed={withStamp} aria-label="明信片" onClick={()=>setCard(!card)} title="添加留念边框与城市邮戳"><FrameIcon/>明信片</button>
      <button onClick={capture} title="保存当前画面为 PNG"><Camera/>拍照</button>
    </div>}
    {tour&&!windowOnly&&!withStamp&&!!sim.staff.length&&<div className="panorama-hint">
      {props.person?<>
        {sim.staff.length>1&&<button aria-label="跟随上一位" onClick={()=>follow(-1)}><ChevronLeft/></button>}
        <div className="following"><b>{profiles[props.person].name}</b><span ref={activity}/></div>
        {sim.staff.length>1&&<button aria-label="跟随下一位" onClick={()=>follow(1)}><ChevronRight/></button>}
        <button aria-label="停止跟随" onClick={()=>{props.clear?.();home()}}><X/></button>
      </>:<>
        <button onClick={()=>follow(1)}><Footprints/>跟随员工</button>
        <span>点选同事，或拖动画面自由查看</span>
      </>}
    </div>}
    {!props.hideControls&&<div className="floor-tools"
      onPointerEnter={e=>{if(props.compact&&e.pointerType==='mouse')setHovering(true)}}
      onPointerLeave={()=>setHovering(false)}
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setTools(false)}}>
      {props.compact&&<button className="camera-button" aria-expanded={showing} aria-label="镜头工具" title="镜头工具"
        onClick={()=>{setTools(!tools);setHovering(false)}}><Camera/><span>镜头</span></button>}
      {showing&&<>
      {!edit&&<IconButton label={paused?'员工继续活动':'暂停员工活动'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</IconButton>}
      {!windowOnly&&<><IconButton label={labels?'隐藏姓名':'显示姓名'} active={labels} onClick={()=>toggleLabels(!labels)}><Tags/></IconButton>
      <IconButton label="缩小办公室" disabled={scale<=.65} onClick={()=>zoom(scale/1.18)}><Minus/></IconButton>
      <IconButton label="重置视角" onClick={()=>{if(tour)props.clear?.();home()}}><Crosshair/></IconButton>
      <IconButton label="放大办公室" disabled={scale>=3.3} onClick={()=>zoom(scale*1.18)}><Plus/></IconButton></>}
      </>}
    </div>}
  </div>
}

