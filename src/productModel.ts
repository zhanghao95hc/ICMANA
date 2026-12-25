import {orient,projector} from './chipModel.ts'
import {halo,oval,path,pen,poly,wash} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import type {Sku,Variant} from './venture.ts'
import {packages,surface} from './packageSurface.ts'

function bevel(x:number,y:number,d:number,u=0,v=0):Point[]{
  return [[u-x+d,v-y],[u+x-d,v-y],[u+x,v-y+d],[u+x,v+y-d],
    [u+x-d,v+y],[u-x+d,v+y],[u-x,v+y-d],[u-x,v-y+d]]
}

export type Cut={revision?:number,variant?:Variant}
export function drawProduct(c:Ink,id:Sku,angle:number,tilt:number,lid:number,explode:number,cut:Cut={},mini=false){
  const spec=packages[id]
  const {w,h,cap,corner,face,substrate,accent,metal,pins,shape}=spec
  const {width,height}=c.canvas
  const {to,rise,depth,solid,texture,map,level}=projector(c,angle,tilt)
  const dual=shape==='dual',quad=shape==='quad',grid=shape==='grid'
  const size=grid?15:dual||quad?41:9
  const halfX=w+(dual?0:size),halfY=h+size
  const radius=Math.hypot(halfX,halfY)
  const [ct,st]=[Math.abs(Math.cos(angle)),Math.abs(Math.sin(angle))]
  const rangeX=mini?ct*halfX+st*halfY:radius
  const rangeY=mini?st*halfX+ct*halfY:radius
  const lift=121*explode
  const top=30+spec.rise
  const scale=Math.min(width/(2.14*rangeX),height/(2.12*rangeY*rise+(mini?39:69+lift)*depth))
  c.save()
  c.clearRect(0,0,width,height)
  c.translate(width*.5,height*.51+scale*depth*((top+lift)*.5-2))
  c.scale(scale,scale)
  c.lineJoin='round';c.lineCap='round'
  if(!mini){
    halo(c,[0,-30],radius*1.12,accent+'28')
    for(const r of [radius*.93,radius,radius+14]){
      c.beginPath()
      c.ellipse(0,10,r,r*rise,0,0,2*Math.PI)
      c.strokeStyle=accent+'3a';c.lineWidth=.85;c.stroke()
    }
    for(let i=0;i<64;i++){
      const rad=i*Math.PI/32
      const pt=(r:number):Point=>[r*Math.cos(rad),r*rise*Math.sin(rad)+10]
      pen(c,[pt(radius+2),pt(radius+(i%8?6:12))],accent+'8e',i%8?.8:1.6)
    }
  }
  const contact=wash(metal,-64),glint=wash(metal,44)
  for(let i=0;i<4;i++)poly(c,level(bevel(w+8-i*3,h+8-i*3,corner+4),-9-i),'#02061547')
  const sides=[0,1,2,3].filter(d=>!dual||d%2===0)
    .sort((a,b)=>to(...orient(a,0,1,0))[1]-to(...orient(b,0,1,0))[1])
  function pin(side:number,i:number){
    const long=side%2?h:w,d=side%2?w:h
    const pitch=(long-corner-4)*2/pins
    const center=(i-(pins-1)/2)*pitch
    const b=pitch*(dual?.31:quad?.275:.332)
    const p=(dx:number,offset:number,z:number)=>orient(side,center+dx,d+offset,z)
    const profile=dual||quad?[[0,15],[14,15],[22,2],[39,2]]:[[-1,12],[4,12],[5,1],[9,1]]
    for(let n=1;n<profile.length;n++){
      const [a,z]=profile[n-1],[o,t]=profile[n]
      const path=(dz:number)=>map([p(-b,a,z+dz),p(b,a,z+dz),p(b,o,t+dz),p(-b,o,t+dz)])
      poly(c,path(-3),contact,'#1f1923',.85)
      poly(c,path(0),n===2?contact:metal,wash(contact,-25),.79)
      pen(c,map([p(-b*.73,a,z),p(-b*.73,o,t)]),glint,1.5)
      if(!mini&&n===3)pen(c,map([p(-b,o,t),p(b,o,t)]),glint,1.56)
    }
  }
  if(grid){
    const points:Point[]=[]
    for(let n=0;n<pins;n++)for(let m=0;m<pins;m++){
      if(n>1&&m>1&&n<pins-2&&m<pins-2)continue
      points.push(to(((n/(pins-1))*2-1)*(w-8),(2*m/(pins-1)-1)*(h-8),6))
    }
    for(const spot of points.sort((a,b)=>a[1]-b[1])){
      oval(c,spot,7,7,contact);oval(c,[spot[0]-.9,spot[1]-1],6.3,5,metal)
      oval(c,[spot[0]-2,spot[1]-3],2,2,glint)
    }
  }else for(const d of sides.slice(0,sides.length/2))for(let i=0;i<pins;i++)pin(d,i)
  const bottom=grid?11:1
  const edge=bevel(w,h,corner)
  solid(edge,bottom,18-bottom,substrate,wash(substrate,-39))
  if(!grid)for(const d of sides.slice(sides.length/2))for(let i=0;i<pins;i++)pin(d,i)
  solid(edge,18,2,contact,metal,metal)
  solid(bevel(w-1,h-1,corner),20,5,substrate,wash(substrate,-4))
  const cw=w-cap,ch=h-cap,round=Math.max(4,corner-4)
  for(let a=0;a<4;a++){
    const len=a%2?h:w,v=a%2?w:h
    for(let i=0;i<pins;i++){
      const x=(i-(pins-1)/2)*2*(len-corner-3)/pins
      const p=(dx:number,y:number)=>orient(a,x+dx,v-y,26)
      pen(c,map([p(0,3),p(0,cap/2),p(-2.6,cap/2+3),p(-2.6,cap+3)]),metal+'bb',grid?1.8:2.4)
      if(grid&&cap>15&&i%3!==0){
        const [u,b]=p(0,cap*.52)
        const r=bevel(a%2?5:8,a%2?8:5,1,u,b)
        solid(r,25,5,i%2?'#d6b47a':'#30394b',contact)
        for(const dx of [-6,6])pen(c,map([p(dx,cap*.52-4),p(dx,cap*.52+4)]),'#eff4ed',2.3)
      }
    }
  }
  const die=spec.die*(cut.variant==='compact'?.79:1)
  const z=30+lift
  if(lid<.998){
    solid(bevel(cw-1,ch-1,round),25,3,'#142339',contact,glint)
    poly(c,level(bevel(die+3,die+3,2),28),'#322745',metal,2)
    solid(bevel(die,die,1),z,5,spec.deep,'#344260',accent)
    texture(surface(id,false),die,z+5)
    for(let d=0;d<4;d++){
      if(dual&&d%2)continue
      for(let i=0;i<pins;i++){
        const t=(i-(pins-1)*.5)*2/pins
        const a=t*((d%2?ch:cw)-12),b=(d%2?cw:ch)-6
        const x=t*die*.89,y=die*.9
        const p=to(...orient(d,a,b,29)),q=to(...orient(d,x,y,z+5.42))
        const p1=to(...orient(d,a,b-5,53)),q1=to(...orient(d,x,y+4,z+20))
        oval(c,p,3.9,3.6*rise,metal)
        if(explode<.16){
          c.save();c.globalAlpha=1-explode/.16
          c.beginPath();c.moveTo(...p);c.bezierCurveTo(...p1,...q1,...q)
          c.strokeStyle=contact;c.lineWidth=2.1;c.stroke()
          c.strokeStyle=glint;c.lineWidth=1.26;c.stroke()
          oval(c,q,1.9,1.78,glint);c.restore()
        }
      }
    }
    if(lift>1){
      c.save();c.setLineDash([5,5])
      for(const x of [-die,die])for(const y of [-die,die])pen(c,[to(x,y,28),to(x,y,z)],accent+'8e',1)
      c.restore()
    }
  }
  if(lid>.001){
    c.save();c.globalAlpha=Math.min(1,lid*1.3)
    const base=26+(1-lid)*116
    const edgeShade=wash(face,-26)
    solid(bevel(cw,ch,round),base,spec.rise,edgeShade,edgeShade)
    solid(bevel(cw-1,ch-1,round),base+spec.rise,2,face,metal,metal)
    solid(bevel(cw-3,ch-3,round),base+spec.rise+2,2,face,wash(face,16),wash(face,44))
    const z=base+spec.rise+4
    c.save()
    path(c,level(bevel(cw-4,ch-4,round),z));c.clip()
    texture(surface(id,true,cut.revision,cut.variant),cw-7,z,ch-7)
    c.restore()
    for(let i=0;i<4;i++){
      const lit=to((i%2?1:-1)*(w-corner*.74),(i>1?1:-1)*(h-corner*.74),26)
      oval(c,lit,3.6,3.6*rise,'#283441')
      oval(c,lit,2.36,2.36*rise,i===0?glint:contact)
    }
    if(!mini){
      const v=Math.sin(angle*2.0)*w
      const shine=c.createLinearGradient(-w+v,-66,w+v,47)
      shine.addColorStop(0,'#d7f1ff00');shine.addColorStop(.3,'#d7f1ff00')
      shine.addColorStop(.455,'#f5f8ff2b');shine.addColorStop(.57,'#d7f1ff00')
      poly(c,level(bevel(cw-3,ch-3,round),z+.1),shine)
    }
    c.restore()
  }
  c.restore()
}
