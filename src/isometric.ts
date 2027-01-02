import type { Cell } from './workplace.ts'

export const X=48,Y=24
export type Ink=CanvasRenderingContext2D
export type Point=[number,number]
export type Tone=string|CanvasGradient
export const iso=(x:number,y:number,z=0):Point=>[(x-y)*X,(x+y)*Y-z]
export const project=(at:Cell,z=0)=>iso(at.x,at.y,z)
export function tileAt(x:number,y:number){
  return {x:Math.round((y/Y+x/X)/2)||0,y:Math.round((y/Y-x/X)/2)||0}
}
export function canvas(w:number,h:number){
  const result=document.createElement('canvas')
  result.width=Math.ceil(w);result.height=Math.ceil(h)
  return result
}
// These small, immutable layers are painted once and sampled on every
// frame. Prefer CPU-backed 2D surfaces here to avoid a burst of GPU shader
// setup on first entry. Leave the animated and full-size canvases alone.
export function staticInk(sheet:HTMLCanvasElement){
  return sheet.getContext('2d',{willReadFrequently:true})!
}
export function gradient(ctx:Ink,y:number,height:number,...colors:string[]){
  const fill=ctx.createLinearGradient(0,y,0,y+height)
  colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color))
  return fill
}
export function wash(hex:string,offset:number){
  const v=parseInt(hex.slice(1),16)
  const ch=(n:number)=>Math.min(255,Math.max(0,((v>>n)&255)+offset)).toString(16).padStart(2,'0')
  return '#'+ch(16)+ch(8)+ch(0)
}
export function random(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function path(c:Ink,p:Point[],close=true){
  c.beginPath()
  p.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)))
  if(close)c.closePath()
}
export function poly(c:Ink,p:Point[],fill:Tone,line?:string,weight=1){
  path(c,p);c.fillStyle=fill;c.fill()
  if(line){c.strokeStyle=line;c.lineWidth=weight;c.stroke()}
}
export function pen(c:Ink,p:Point[],color:Tone,width=1){
  path(c,p,false);c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
export function dot(c:Ink,x:number,y:number,w:number,h:number,color:Tone){
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
export function oval(c:Ink,pt:Point,rx:number,ry:number,color:Tone){
  c.beginPath();c.ellipse(...pt,rx,ry,0,0,2*Math.PI);c.fillStyle=color;c.fill()
}
export function halo(c:Ink,pt:Point,r:number,color:string){
  const g=c.createRadialGradient(...pt,0,...pt,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  dot(c,pt[0]-r,pt[1]-r,2*r,2*r,g)
}
export function diamond(c:Ink,{x,y}:Cell,fill:Tone,border?:string,width=1,s=.5,z=0){
  poly(c,[iso(x-s,y-s,z),iso(x+s,y-s,z),iso(x+s,y+s,z),iso(x-s,y+s,z)],fill,border,width)
}
// A local x axis points from the chair to the monitor. Positive world x is
// down-right and positive world y is down-left. Heights are in art pixels.
export function pen3(c:Ink,dir=0,ox=0,oy=0){
  const dx=[1,0,-1,0][dir],dy=[0,1,0,-1][dir]
  const point=(u:number,v:number,z=0)=>iso(ox+u*dx-v*dy,oy+u*dy+v*dx,z)
  const line=(a:[number,number,number],b:[number,number,number],color:string,n=1)=>pen(c,[point(...a),point(...b)],color,n)
  function box(u:number,v:number,w:number,d:number,z:number,h:number,top:string,trim='#302d4280',side?:string,front?:string){
    const x=ox+dx*u-dy*v,y=oy+dx*v+dy*u
    const a=(dx?w:d)/2,b=(dx?d:w)/2
    const n=iso(x-a,y-b,z+h),e=iso(x+a,y-b,z+h),s=iso(x+a,y+b,z+h),l=iso(x-a,y+b,z+h)
    if(h>0){
      const u1=iso(x-a,y+b,z),u2=iso(x+a,y+b,z),u3=iso(x+a,y-b,z)
      poly(c,[u1,l,s,u2],side??wash(top,-29),trim)
      poly(c,[u2,s,e,u3],front??wash(top,-55),trim)
    }
    poly(c,[n,e,s,l],top,trim)
  }
  function face(u:number,v:number,width:number,z:number,h:number,color:string,stroke?:string){
    const l=v-width/2,r=v+width/2
    poly(c,[point(u,l,z),point(u,l,z+h),point(u,r,z+h),point(u,r,z)],color,stroke)
  }
  return {box,point,line,face}
}
