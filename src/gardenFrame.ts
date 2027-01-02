import {canvas,staticInk,dot,gradient,halo,random,wash} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import type {Town} from './model.ts'
import {seasons,isSeason} from './seasons.ts'
import type {Season} from './seasons.ts'
import {lookOn} from './wardrobe.ts'
import type {Library} from './storage.ts'

export type Trim=Season|'none'
export const trimName={spring:'春樱',summer:'夏铃',autumn:'银杏',winter:'冬梅',none:'无饰'}
export const nextTrim=(trim:Trim):Trim=>[...seasons,'none' as const][trim==='none'?0:seasons.indexOf(trim)+1]
export function officeTrim(lib:Library,week:number):Season{
  const look=lib.album.pinned&&lookOn(lib,lib.album.pinned)
  return isSeason(look)?look:seasons[Math.floor((week-1)/8)%4]
}

const colors={
  spring:['#6f435a','#b86370','#ea9296','#ffb3b2','#ffd5c4','#fff2da'],
  summer:['#133347','#145762','#288375','#4da07a','#a9c974','#f5e59a'],
  autumn:['#62304a','#a44241','#d65b27','#f78f2d','#ffbf44','#ffe283'],
  winter:['#3f304b','#923246','#c33344','#ed545c','#ff956c','#ffda9f']
}
const clusters:Point[]=[[2,26],[23,38],[48,28],[67,17],[37,54],[9,74],[85,67],[103,55],[126,50],[103,84],[70,109],[37,106],[24,132],[8,120],[12,148],[52,149],[84,140],[100,128]]

// The twig follows integer steps, preserving a broken rim of warm light at
// every fork. Only two small images are painted when a scene changes.
function branch(s:Season,night:boolean,side:number,seed:number){
  const b=canvas(158,196),c=staticInk(b),r=random(seed)
  const pigment=(hex:string)=>night?wash(hex,-37):hex
  const tone=colors[s].map(pigment)
  const wood=(a:Point,z:Point,n:number)=>{
    const len=Math.max(Math.abs(z[0]-a[0]),Math.abs(z[1]-a[1]))
    for(let i=0;i<=len;i++){
      const k=i/len||0,x=a[0]+k*(z[0]-a[0]),y=a[1]+k*(z[1]-a[1]),w=Math.max(1,Math.ceil(n*(1-k*.45)))
      dot(c,x-w*.5,y-w*.5,w+2,w+2,'#18213a')
      dot(c,x-w*.5,y-w*.5,w,w,pigment('#523544'))
      if(i%11<8)dot(c,x-w*.5,y-w*.5,w,1,pigment(w>=5?'#ba7052':'#84525a'))
      if(s==='winter'&&n>=4&&i%33>9){
        dot(c,x-w*.5,y-w*.5-1,w-1,2,pigment('#99b3d3'))
        dot(c,x-w*.5,y-w*.5-2,w-1,1,pigment('#f8f4e9'))
      }
    }
  }
  function leaf(x:number,y:number,t:number){
    const dir=r()>.5?1:-1,ink=tone[t],shadow=tone[Math.max(0,t-1)]
    const hit=tone[Math.min(5,t+1)]
    if(s==='autumn'){
      for(let j=0;j<4;j++)dot(c,x+j*dir*.4-j,y-j,2*j+1,1,ink)
      dot(c,x-2+dir,y-4,2,1,hit);dot(c,x+1+dir,y-4,2,1,hit)
      dot(c,x,y,1,2,shadow)
    }else if(s==='summer'){
      dot(c,x-2,y,5,2,shadow)
      dot(c,x-3+dir,y-1,6,2,ink);dot(c,x+2*dir-1,y-2,3,1,hit)
      dot(c,x+dir,y,1,1,hit)
    }else{
      dot(c,x-1,y-2,3,6,shadow)
      dot(c,x-3,y-1,6,3,ink);dot(c,x-2,y-3,4,5,ink)
      dot(c,x-2,y-2,2,2,hit);dot(c,x+1,y-3,1,1,hit)
      dot(c,x,y,1,1,t>2?'#ffd077':shadow)
    }
  }
  function bunch(x:number,y:number,h:number){
    const n=s==='winter'?6:s==='summer'?41:27
    for(let j=0;j<n;j++){
      const p=r()*6.283,d=Math.sqrt(r()),dx=d*Math.cos(p),dy=d*Math.sin(p)
      const t=Math.min(5,Math.max(0,Math.round(2+(-dy+.45*dx)*1.6+r()*2+h)))
      leaf(x+dx*15,y+dy*11,t)
    }
  }
  const tips=clusters.map(([x,y])=>[x+Math.round(11*r()-6),y+Math.round(7*r()-4)] as Point)
  tips.forEach(([x,y],i)=>{if(i!==9&&i!==17)bunch(x-5,y+7,-2)})
  const fork:Point=[28,108]
  wood([-7,160],fork,14)
  wood(fork,[38,65],9);wood([38,65],[17,36],5)
  wood([38,65],[46,38],5);wood([46,38],[65,23],3)
  wood(fork,[71,90],9);wood([71,90],[94,60],6)
  wood([94,60],[123,55],3);wood([71,90],[107,84],3)
  wood([7,145],[48,156],8);wood([48,156],[78,150],4)
  for(const [i,[x,y]] of tips.entries()){
    const origin:Point=i<=1?[17,36]:i===2||i===3?[46,38]:i<6?[38,65]:i<9?[94,60]:
      i<11?[71,90]:i<14?fork:i<16?[48,156]:[78,150]
    wood(origin,[x,y],2)
    wood([x,y],[x+9,y-7],1)
    if(i===9&&s==='summer')continue
    bunch(x,y,side?0:-.4)
    if(i%3===0)bunch(x+9,y-7,.2)
    if(s==='winter'&&i%3===2){
      dot(c,x-10,y+1,10,2,pigment('#a1b5cf'));dot(c,x-8,y,7,2,pigment('#f1f4ff'))
    }
  }
  c.globalCompositeOperation='source-atop'
  if(night)dot(c,0,0,b.width,b.height,'#24346040')
  dot(c,0,0,b.width,b.height,gradient(c,0,b.height,'#ffb57a05','#211d2910','#19244279'))
  return b
}

// A glass clapper suspended under the last branch. Its paper tail takes
// a little longer to swing back than the bead. The room clock drives both.
function windBell(c:Ink,t:number,night:boolean){
  const f=t*1.9+.31*Math.sin(t*.64)
  const x=99+Math.sin(f)*1.9,y=111
  dot(c,99,82,1,11,'#61403b')
  dot(c,x,93,1,17,'#ffeca3')
  dot(c,x-3,y-9,7,3,'#e7a957')
  dot(c,x-5,y-7,11,3,'#adffe584');dot(c,x-7,y-5,15,8,'#4bbdbeaa')
  dot(c,x-8,y+2,17,2,'#327781');dot(c,x-8,y+2,17,1,'#b5ffef')
  dot(c,x-5,y-4,2,4,'#fff9cf');dot(c,x-3,y-5,2,1,'#fff9cf')
  dot(c,x+3,y-3,2,2,'#77ffdd');dot(c,x+4,y,2,1,'#ebffde')
  dot(c,x,y,1,9,'#bf7b41')
  dot(c,x-1,y+5,3,3,'#f4d186')
  for(let i=0;i<18;i++){
    const v=x-3+i*.35*Math.sin(f-i*.024-.32),p=y+9+i
    dot(c,v,p,7,1,i===17?'#ba5e4c':i<8?'#ffebb9':'#ffb481')
    if(i>=3&&i<11)dot(c,v+3,p,1,1,i%4===0?'#ffce77':'#c06159')
  }
  if(night)halo(c,[x,y],20,'#8dfff936')
}

export function gardenFrame(s:Trim,w:number,h:number,town:Town,night:boolean,tour:boolean){
  if(s==='none')return
  const seed=town==='bay'?3197:1418
  const main=branch(s,night,1,seed),second=branch(s,night,0,seed+12)
  const u=Math.min(w/840,h/410),river=town==='river',tint=colors[s]
  // A tall layout puts the diamond across both banks. Move the flowering
  // branches above the glass edge rather than hiding them behind the desks.
  const narrow=Math.min(1,Math.max(0,(1.75-w/h)/.7))
  // The tall spray follows the river bank. The other branch sits farther
  // down the frame so both the sun and the working harbour stay visible.
  return (c:Ink,t:number)=>{
    for(let side=0;side<2;side++){
      const full=side===Number(river),k=u*(full?.94:.77)
      const shift=tour?(full?.23:.27):(full?.08:.2)
      const offset=((full?.407:.502)-narrow*shift)*h
      c.save()
      c.translate(side?w:0,Math.floor(offset))
      c.scale(side?-k:k,k)
      const sway=Math.round(Math.sin(t*1.6+side)*.83)
      c.translate(0,sway)
      c.drawImage(full?main:second,0,0)
      if(full&&s==='summer')windBell(c,t,night)
      for(let i=0;i<11;i++){
        const rate=i*7.971+side*5
        if(s==='summer'){
          const x=77+Math.sin(rate+t*.52)*68,y=94+Math.cos(rate*7+t*.45)*85
          c.globalAlpha=.3+.24*(1+Math.sin(rate+t*2))
          if(night)halo(c,[x,y],8,'#ffee6a87')
          dot(c,x,y,night?3:2,2,night?'#ffe17d':'#ffffd7')
        }else{
          const f=(t*(.073+.035*(i%4))+i*.217)%1
          const x=22+(i*33)%106+f*64+9*Math.sin(t*1.7+rate)
          const y=26+(i*31)%91+f*142
          c.globalAlpha=Math.min(1,f*8,(1-f)*5)*(night?.67:.92)
          dot(c,x,y,1+Math.abs(Math.cos(rate+t*3))*3,2,tint[4])
          dot(c,x+1,y-1,2,1,tint[5])
        }
      }
      c.restore()
    }
  }
}
