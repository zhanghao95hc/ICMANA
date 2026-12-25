import {filmFor} from './chipSurface.ts'
import {exhibitInfo} from './exhibit.ts'
import type {Specimen} from './exhibit.ts'
import type {Ink,Point} from './isometric.ts'
import {halo,oval,pen,poly,wash} from './isometric.ts'

type P3=[number,number,number]
const square=(r:number,corner=0):Point[]=>corner?[
  [-r+corner,-r],[r-corner,-r],[r,-r+corner],[r,r-corner],[r-corner,r],[-r+corner,r],[-r,r-corner],[-r,-r+corner]
]:[[-r,-r],[r,-r],[r,r],[-r,r]]
export function orient(d:number,x:number,y:number,z:number):P3{
  return d===0?[x,y,z]:d===1?[-y,x,z]:d===2?[-x,-y,z]:[y,-x,z]
}
export function projector(c:Ink,angle:number,tilt:number){
  const cos=Math.cos(angle),sin=Math.sin(angle),rise=Math.sin(tilt),depth=Math.cos(tilt)
  const to=(x:number,y:number,z=0):Point=>[x*cos-y*sin,(x*sin+y*cos)*rise-z*depth]
  const map=(a:P3[])=>a.map(v=>to(...v))
  const level=(points:Point[],z:number)=>points.map(([x,y])=>to(x,y,z))
  // A single orthographic camera is shared by every vertex, the metal
  // leads, the bond wires and the mask UVs. Keep verticals parallel.
  function solid(shape:Point[],base:number,height:number,skin:string,edge:string,stroke='#0a1723'){
    const a=level(shape,base),b=level(shape,base+height)
    for(let n=0;n<a.length;n++){
      const j=(n+1)%a.length
      if(a[n][0]<=a[j][0])continue
      const dx=b[j][0]-b[n][0],dy=(b[j][1]-b[n][1])/rise
      const light=(dx*.3+dy*.8)/Math.hypot(dx,dy)
      poly(c,[a[n],a[j],b[j],b[n]],wash(edge,Math.round(38*light)),stroke,.85)
    }
    poly(c,b,skin,stroke,.94)
  }
  function texture(img:HTMLCanvasElement,r:number,z:number,h=r){
    c.save()
    c.transform(cos,sin*rise,-sin,cos*rise,0,-z*depth)
    c.drawImage(img,-r,-h,r*2,h*2)
    c.restore()
  }
  return {rise,depth,to,map,level,solid,texture}
}
const tau=Math.PI*2
export function drawModel(c:Ink,k:Specimen,angle:number,tilt:number,lid:number,explode:number){
  const {width:w,height:h}=c.canvas
  const {accent}=exhibitInfo[k]
  const {rise,depth,to,map,level,solid,texture}=projector(c,angle,tilt)
  const air=explode*112
  c.clearRect(0,0,w,h)
  c.save()
  const scale=Math.min(w/535,h/(385+air*.76+Math.max(0,rise-.68)*320))
  c.translate(w/2,h*.514+(16+air*.55)*depth*scale)
  c.scale(scale,scale)
  c.lineJoin='round'
  halo(c,[0,-45],275,accent+'25')
  for(let i=0;i<3;i++){
    const a=216+i*15
    c.beginPath();c.ellipse(0,16*rise,a,rise*a,0,0,tau)
    c.strokeStyle=i===1?accent+'38':'#b4d5fa18';c.lineWidth=.8;c.stroke()
  }
  for(let j=0;j<72;j++){
    const a=Math.cos(j*tau/72),b=Math.sin(j*tau/72)
    const n=j%9===0?219:225
    pen(c,[[a*n,(16+b*n)*rise],[a*232,(16+b*232)*rise]],accent+'68',j%9===0?1.9:.65)
  }
  for(let j=0;j<6;j++)oval(c,[6,20],180-j*6,rise*(180-j*6),'#0109173d')
  const carrier=k==='bird'?'#453863':k==='rail'?'#792f2b':k==='tide'?'#0f5857':'#927754'
  const glaze=k==='bird'?'#806e9f':k==='rail'?'#b56140':k==='tide'?'#1c837f':'#edcf98'
  const pins=k==='bird'?16:k==='tide'?12:10
  const deep='#302841',gold='#f9c06b',glow='#fff4b4',copper='#c4763c'
  const edge=square(132,12)
  const pin=(s:number,i:number)=>{
    const x=(i-(pins-1)*.5)*(224/pins),b=74/pins
    const q=(a:number,v:number,z:number)=>orient(s,x+a,v,z)
    const stations=[[126,14],[150,14],[158,1],[178,1]]
    for(let n=1;n<stations.length;n++){
      const [y,z]=stations[n-1],[y2,z2]=stations[n]
      const trace=(off:number)=>map([q(-b,y,z+off),q(b,y,z+off),q(b,y2,z2+off),q(-b,y2,z2+off)])
      poly(c,trace(-2.6),'#764833','#473247')
      poly(c,trace(0),n===2?copper:gold,'#a76837',.75)
      if(n!==2)pen(c,map([q(-b*.68,y,z+1),q(-b*.68,y2,z2+1)]),glow,1.2)
    }
  }
  const faces=[0,1,2,3].sort((a,b)=>to(...orient(a,0,145,0))[1]-to(...orient(b,0,145,0))[1])
  for(const s of faces.slice(0,2))for(let i=0;i<pins;i++)pin(s,i)
  solid(edge,0,17,glaze,carrier)
  for(const s of faces.slice(2))for(let i=0;i<pins;i++)pin(s,i)
  solid(square(131,12),17,3,carrier,'#db9754','#e8b464')
  const substrate=square(128,11)
  solid(substrate,20,5,glaze,glaze)
  // Gold pads and short tracks buried under the removable top.
  poly(c,level(square(115,9),25),'#142338','#9d896f',1)
  poly(c,level(square(108,7),25),'#0e1b2b','#70a6ab',1.25)
  for(let s=0;s<4;s++)for(let i=0;i<pins;i++){
    const x=(i-(pins-1)*.5)*202/pins
    const q=(a:number,y:number,z=26)=>orient(s,x+a,y,z)
    pen(c,map([q(0,128),q(0,118),q(-3,115),q(-3,99)]),copper,1.8)
    const b=48/pins
    poly(c,map([q(-b,95),q(b,95),q(b,111),q(-b,111)]),gold,'#7f4c31')
    pen(c,map([q(-b*.64,99),q(-b*.64,110)]),glow,1.2)
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    oval(c,to(115*a,115*b,26),5,5*rise,deep)
    oval(c,to(115*a,115*b,26),3.6,3.6*rise,a+b===-2?glow:copper)
  }
  solid(square(84,4),25,3,'#c89961','#946139','#ffdc93')
  poly(c,level(square(80),28),'#533f3a','#f7c47f')
  if(k!=='shell'){
    const r=k==='bird'?77:k==='rail'?66:71,z=29+air
    if(air>1){
      for(const [x,y] of square(r)){
        c.save();c.setLineDash([4,5]);pen(c,[to(x,y,28),to(x,y,z)],accent+'6d',1.2);c.restore()
      }
      poly(c,level(square(r),28),'#231e2dce','#463445')
    }
    solid(square(r),z,6,'#242e57','#253052',accent)
    texture(filmFor(k),r,z+6.1)
    if(explode<.14){
      // Raised wire bonds, two heights to show the loop profile.
      c.save();c.globalAlpha=Math.max(0,1-explode/.14)
      for(const s of faces)for(let i=0;i<pins;i++){
        const x=(i-(pins-1)*.5)
        const p=x*202/pins,contact=Math.round(x*14/pins)*30*r/256
        const a=to(...orient(s,p,101,27)),b=to(...orient(s,contact,r*.894,z+6.8))
        const u=to(...orient(s,p,92,45)),v=to(...orient(s,contact,r,53+i%2*4))
        c.beginPath();c.moveTo(...a);c.bezierCurveTo(...u,...v,...b)
        c.strokeStyle='#975319';c.lineWidth=1.95;c.stroke()
        c.strokeStyle='#ffdf80';c.lineWidth=1.08;c.stroke()
        oval(c,a,1.85,1.5,glow);oval(c,b,1.8,1.42,glow)
      }
      c.restore()
    }
  }else{
    const glint=c.createLinearGradient(-65,-40,60,70)
    glint.addColorStop(0,'#805326');glint.addColorStop(.41,'#f1b970');glint.addColorStop(.65,'#fff4b8');glint.addColorStop(1,'#b7813c')
    poly(c,level(square(76),29),glint)
    poly(c,level(square(62),29),'#bc8a5161','#88542b',1.1)
  }
  if(lid>0){
    c.save()
    c.globalAlpha=Math.min(1,lid*1.5)
    const z=26+135*(1-lid)
    solid(square(124,11),z,29,k==='shell'?'#f2dfb8':'#293747',k==='shell'?'#beaa88':'#1f3443')
    solid(square(122,9),z+29,6,k==='shell'?'#e8d4b1':'#182435','#3d4e58','#927357')
    texture(filmFor(k,true),116,z+35.1)
    c.restore()
  }
  c.restore()
}
