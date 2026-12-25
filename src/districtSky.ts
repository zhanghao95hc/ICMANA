import {breeze,skyline} from './cityscape.ts'
import {canvas,dot,gradient,halo,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import type {Site} from './venture.ts'

export const cityWidth=640,cityHeight=336
const w=cityWidth,h=cityHeight

function coast(c:Ink,site:'island'|'reef',night:boolean){
  const bay=site==='island'
  const sky=night?['#0c2043','#365990','#c77681']:bay?['#80558e','#f5877c','#ffd590']:['#286591','#7fd1d8','#ffeecc']
  const sea=night?['#436896','#183a60','#09172b']:bay?['#bf8394','#376383','#0c283f']:['#529da4','#278292','#103c5e']
  const at=153,x=bay?493:149,y=bay?91:70
  const r=random(bay?412:177)
  dot(c,0,0,w,at,gradient(c,0,at,...sky))
  if(night)for(let i=0;i<110;i++){
    dot(c,w*r(),r()*130,r()*1.6+.4,1,'#ffe9d2b7')
  }
  halo(c,[x,y],102,night?'#81baff94':'#ffd975d9')
  oval(c,[x,y],22,22,night?'#efefff':'#fffbd1')
  if(night)oval(c,[x+7,y-6],19,19,'#345482')
  for(let i=0;i<29;i++){
    const u=r()*w,v=r()*92+21
    for(let j=0;j<7;j++)dot(c,u+r()*58,v+r()*8,8+r()*48,1+r()*3,night?'#dfb9cc22':'#fffae858')
  }
  dot(c,0,at,w,h-at,gradient(c,at,h-at,...sea))
  for(let i=0;i<1500;i++){
    const off=r()*w,frac=r()
    const near=Math.abs(off-x)<14+frac*57
    dot(c,off,at+frac*frac*169,r()*(4+18*frac),1,near?'#ffdf99a3':i%2?'#effffb5c':'#14376129')
  }
  for(let j=0;j<2;j++){
    let n=0
    for(let i=0;i<w;i+=2){
      n=n*.8+(r()-.5)*3.8
      const top=Math.max(0,n+23*Math.cos(i/48+j*2)+15*Math.sin(i/19)+17-j*7)
      dot(c,i,at-top,2,top,night?j?'#333e65':'#4e5781':j?'#447489':'#748995')
      if(i%10===0&&top>1)dot(c,i,at-3,4,2,'#ffdda1a3')
    }
  }
  if(bay){
    for(let i=0;i<22;i++){
      const x=i*32-7,y=45+r()*58
      const height=152-y
      const tone=night?'#20375f':'#7f6988'
      dot(c,x,y,25,height,tone)
      dot(c,x+18,y,7,height,night?'#12294a':'#565781')
      dot(c,x,y,25,2,'#edc9ad')
      if(i%4===1){
        dot(c,x+7,y-10,9,10,tone)
        dot(c,x+9,y-33,1,30,tone)
        dot(c,x+9,y-33,2,2,'#ff9382')
        dot(c,x+1,y,1,height,'#9ae7da')
      }
      for(let z=0;z<height-4;z+=5){
        if(i%2)dot(c,x+1,y+2+z,21,1,night?'#a9e4ff69':'#ffdc9c75')
        else for(let a=0;a<4;a++)dot(c,x+3+a*5,y+4+z,3,3,r()>.6?'#ffe6acac':'#bacdff32')
      }
      for(let z=0;z<19;z++)dot(c,x+7*r(),155+z*3,r()*18,1,z%2?'#ffe29e71':'#caffff4b')
    }
    for(let i=0;i<2;i++){
      const x=i===0?552:73
      const low=182+8*i
      poly(c,[[x-34,low-7],[x+27,low-7],[x+17,low],[x-28,low]],'#fff4df','#243553')
      poly(c,[[x-28,low-10],[x+8,low-13],[x+22,low-8],[x-22,low-8]],'#2c4661','#fdf0bc')
      dot(c,x,low-70,1,61,'#fff3d2')
      poly(c,[[x-2,low-67],[x-2,low-16],[x-21,low-16]],night?'#acc7d9':'#fff7dd')
      poly(c,[[x+3,low-52],[x+3,low-16],[x+18,low-16]],'#edb383')
    }
  }else{
    // Offshore monitoring buoys and the windswept western headland.
    for(const x of [17,63,154,458,607]){
      dot(c,x,140,2,14,'#2b4658')
      dot(c,x-4,150,10,4,'#fb9d5e')
      dot(c,x-1,141,3,2,'#ffffcc')
      for(let i=0;i<4;i++)dot(c,x-3+r()*8,156+i*2,6,1,'#ffe5aa77')
    }
    for(const x of [72,123,517,580]){
      const tall=x===123||x===517?68:43
      poly(c,[[x-2,154],[x,154-tall],[x+2,154]],'#e6eede','#7697a8')
      dot(c,x-2,148,4,6,'#e69d72')
      dot(c,x-2,153,5,2,'#334962')
    }
  }
}

export function districtSky(site:Site,night:boolean){
  if(site==='river'||site==='bay')return skyline(w,h,site,night?2:site==='bay'?0:1)
  const layer=canvas(w,h)
  coast(layer.getContext('2d')!,site,night)
  return layer
}

export function districtMotion(c:Ink,site:Site,night:boolean,t:number){
  if(site==='river'||site==='bay'){
    breeze(c,w,h,t,site,night?2:site==='bay'?0:1)
    return
  }
  if(site==='reef')for(const x of [72,123,517,580]){
    const tall=x===123||x===517?68:43,y=154-tall
    c.save()
    c.translate(x,y)
    c.rotate(t*.74+x)
    for(let i=0;i<3;i++){
      c.rotate(Math.PI*2/3)
      poly(c,[[0,0],[3,-10],[0,-tall*.42],[-2,-10]],night?'#abc2da':'#fff6e6','#6c8f9e',.72)
      dot(c,-1,-tall*.42+2,2,3,'#f89e7d')
    }
    oval(c,[0,0],3,3,'#ffca98')
    c.restore()
  }
  for(let i=0;i<24;i++){
    const x=(53+i*97)%w,y=168+(i*29)%58
    dot(c,x,y,3+Math.sin(t*3+i)*3,1,'#fff8bf9a')
  }
  for(let j=0;j<4;j++){
    const x=(t*14+153+j*31)%(w+60)-20
    const y=36+j%3*7+7*Math.sin(t+j)
    const wave=4*Math.sin(t*5+j)
    pen(c,[[x-4,y-1+wave],[x,y],[x+5,y-1+wave]],night?'#ffffff98':'#26465a',1.1)
  }
}

export function tree(c:Ink,p:Point,night:boolean,site:Site,n:number){
  const [x,y]=p
  const dark=night?'#143548':'#1d5352'
  oval(c,p,13,5,'#081a4366')
  if(site==='island'){
    const q=n%2?-1:1
    pen(c,[[x,y],[x-2*q,y-18],[x+5*q,y-38]],'#382436',4)
    pen(c,[[x+1,y],[x-1*q,y-18],[x+6*q,y-38]],'#c08b5b',1.6)
    for(let j=0;j<8;j++){
      const a=5*q,s=j%2?1:-1,b=s*(14+j%3*3)
      const h=5*Math.sin(j*1.7)
      poly(c,[[x+a,y-38],[x+a+s*8,y-41-h],[x+a+b,y-37-h],[x+a+b*1.1,y-29-h],[x+a+b*.55,y-36-h]],j%3?dark:night?'#427869':'#69b274',dark)
      pen(c,[[x+a,y-38],[x+a+b*.48,y-38-h],[x+a+b*.88,y-35-h]],'#a6db813f')
    }
    return
  }
  dot(c,x-2,y-17,4,17,'#352f41')
  dot(c,x-1,y-17,1,15,'#be9c6a')
  const tint=site==='river'?night?'#885469':'#d3824b':night?'#447c7b':site==='reef'?'#6b9c6f':'#549458'
  const r=random(72+n)
  const ht=17+r()*7
  for(let j=0;j<18;j++){
    const ix=x-11+r()*19,iy=y-ht+r()*9-j*.55
    const color=wash(tint,Math.floor((j-9)*3))
    oval(c,[ix,iy+2],5.5,5.8,dark)
    oval(c,[ix,iy],5,5,color)
    dot(c,ix-2,iy-5,4,2,wash(color,33))
    if(j%3===0)dot(c,ix,iy-3,2,2,wash(color,60))
    dot(c,ix-4,iy-2,4,2,wash(color,15))
  }
}
