import {dot,halo,iso,oval,pen,poly,random} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import {fairPlan,soundSide} from './lantern.ts'
import {qualified} from './service.ts'
import {coast} from './model.ts'
import type {Game,Town} from './model.ts'
import {targetMet} from './coast.ts'

// Fixed initial phases make the first frame and a paused office photograph
// as deliberately composed as a moving one. All distances use scenery pixels.
const colors=['#ffac71','#94fee7','#ff9082','#ffe294','#b3d5ff']
const sparks=Array.from({length:52},(_,i)=>({
  a:i*Math.PI*2/52,
  speed:(i%2?.72:1)*(.92+Math.sin(i*3.53)*.08),
  life:1+Math.cos(i*5.76)*.2
}))
function bloom(c:Ink,x:number,y:number,size:number,time:number,tone:string){
  if(time<0){
    const z=y+time*time*size*3
    dot(c,x,z,2,4,tone)
    pen(c,[[x,z+4],[x+2,z+21]],tone+'77')
    return
  }
  if(time>=1.2)return
  const u=1-Math.exp(-3.9*time)
  const fall=time*time*size*.34
  if(time<.55)halo(c,[x,y],size*(.33+u*.69),tone+'52')
  c.save()
  for(const b of sparks){
    if(b.life<time)continue
    const r=u*size*b.speed
    const a=Math.cos(b.a),d=Math.sin(b.a)
    const j=x+a*r,k=y+d*r+fall
    const tail=(1-u*.86)*.32
    c.globalAlpha=Math.min(1,(b.life-time)*2.2)
    pen(c,[[j-a*r*tail,k-d*r*tail-fall*.25],[j,k]],tone+'bb',1.1)
    dot(c,j,k,2,2,b.speed>.78?tone:'#fff2cb')
  }
  c.restore()
}
export function harbourLights(c:Ink,w:number,h:number,t:number,town:Town){
  // The skyline is smaller than the viewport and uses nearest-neighbour
  // upscaling, like the ferry and the commuter train.
  const river=town==='river'
  const r=random(5291)
  const marks=[[.12,.18,.113,.86],[.225,.135,.058,.72],[.835,.13,.094,1.09],[.93,.189,.06,.58],[.42,.12,.078,2.96]]
  for(const [i,[fx,fy,radius,offset]] of marks.entries()){
    const s=t*.42+offset,pass=Math.floor(s/3.4)
    const a=s%3.4-.45
    const x=w*(fx+Math.sin(pass*1.5)*.022),y=h*fy
    const tone=colors[(pass+i+Number(river))%colors.length]
    if(a>=-.45&&a<1.2){
      bloom(c,x,y,h*radius,a,tone)
      for(let j=0;j<20;j++){
        const width=(20-j)*.67
        dot(c,x+Math.sin(j*54+t)*width-w*.01,h*.448+j*2,5+width*1.25,1,tone+'80')
      }
    }
  }
  for(let i=0;i<38;i++){
    const x0=w*r(),phase=r(),size=1+r()*1.2
    const y=h*(.46-((phase+t*.016)%1)*.5),x=x0+Math.sin(phase*31+t*.43)*5
    halo(c,[x,y],size*6,'#ff8d4376')
    dot(c,x-size,y-size,size*2,size*2.55,'#ff9954')
    dot(c,x-size*.7,y-size*.67,size*1.4,size*1.7,'#fff3b1')
  }
  if(!river){
    for(let i=0;i<26;i++){
      const x=(i*w/25+t*(i%2?2:-3)+w)%w
      const y=h*(.464+(i%4)*.032)+Math.sin(t*1.5+i)
      const color=colors[i%3]
      halo(c,[x,y],9,color+'a1')
      dot(c,x-3,y,6,2,color)
      dot(c,x-1,y-3,2,3,'#fff6b7')
      for(let j=1;j<5;j++)dot(c,x-1+Math.sin(i+t+j)*2,y+3+j*2,2+j,1,color+'7c')
    }
  }
}
export function windowLights(c:Ink,g:Game,size:{w:number,h:number},t:number,night:boolean){
  const spots:Point[]=[]
  const f=fairPlan(g)
  const point=(left:boolean,v:number,z:number)=>left?iso(-.46,v-.5,z):iso(v-.5,-.46,z)
  if(g.products?.length){
    // One little metal plaque under the wall sign per actual acceptance.
    const flags=g.products.map(qualified)
    if(g.phase==='end'&&coast(g))flags.push(targetMet(g))
    flags.forEach((ok,i)=>{
      const pos=Math.floor(size.w/2)+(i-(flags.length-1)/2)*.44
      const a=point(false,pos,30)
      const fill=ok?'#ffc667':'#aabdd5'
      const corners=[point(false,pos-.162,23),point(false,pos-.162,37),point(false,pos+.162,37),point(false,pos+.162,23)]
      poly(c,corners,fill,'#26283d')
      for(let k=0;k<=i;k++)dot(c,a[0]-i*2+k*4-1,a[1]-3+k,2,6,'#294257')
    })
  }
  if(!f.open)return spots
  for(const left of [true,false]){
    const length=left?size.h:size.w
    const at=(n:number)=>point(left,n*length,135-8*Math.sin(n*Math.PI*2)**2)
    const cord=Array.from({length:41},(_,i)=>at(i/40))
    pen(c,cord,'#101b37',2.6)
    pen(c,cord,'#daa36f',.75)
    for(let j=1;j<24;j++){
      const [x,y]=at(j/24)
      const shine=night||j%3===0
      const color=j%2?'#ffe397':'#8be8db'
      if(shine)halo(c,[x,y+2],9,color+'80')
      dot(c,x-1.5,y+1,3,3,color)
    }
    for(let slot=0;slot<4;slot++){
      const i=left?3-slot:4+slot
      const id=f.slots[i]
      if(!id)continue
      const lit=f.links[i]||f.links[(i+7)%8]
      const [x,y]=at((slot+.5)/4)
      const glide=Math.sin(t*1.7+i*2.1)*1.8
      const mid:Point=[x+glide,y+18+Math.cos(t*1.33+i)*.8]
      spots.push(mid)
      const aqua=soundSide(id)
      const tone=aqua?'#76f4e4':'#ffb44e',shell=aqua?'#298b91':'#be4743'
      const [u,v]=mid
      pen(c,[[x,y],[u,v+16]],'#573449',2)
      if(lit)halo(c,mid,(night?38:25)+2*Math.sin(t*2+i),tone+(night?'99':'5e'))
      oval(c,mid,9,11,'#322035')
      oval(c,mid,8,10,shell)
      oval(c,mid,6.4,8,lit?tone:shell)
      for(const side of [-1,1])pen(c,[[u+side*2,v-8],[u+side*3,v],[u+side*2,v+8]],shell,1.2)
      if(lit)dot(c,u-1,v-6,2,11,'#fffdd2ed')
      for(const dy of [-11,9])dot(c,u-4,v+dy,8,2,'#ffce7d')
      pen(c,[[u,v+12],[u+glide*1.3,v+19]],shell,2)
      dot(c,u+glide-1.5,v+14,3,3,tone)
    }
  }
  return spots
}
