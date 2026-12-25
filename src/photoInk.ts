// Postcards are drawn in a fixed 480 × 270 picture plane. All angles and
// lighting live in the scene, so the same artwork also prints at 3× size.
import {dot,gradient,halo,oval,pen,poly,random} from './isometric.ts'
import type {Ink,Point,Tone} from './isometric.ts'

export const width=480,height=270
export function atelier(c:Ink,seed:number){
  const rng=random(seed)
  const box=(x:number,y:number,w:number,h:number,color:Tone,r=0,outline?:Tone,weight=1)=>{
    if(r===0&&!outline){dot(c,x,y,w,h,color);return}
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
    if(outline){c.strokeStyle=outline;c.lineWidth=weight;c.stroke()}
  }
  const glow=(x:number,y:number,r:number,color:string)=>halo(c,[x,y],r,color)
  const light=(x:number,y:number,r:number,color:string)=>{
    glow(x,y,r,color+'99')
    box(x-1,y-1,3,2,color,1)
    box(x,y-1,1,1,'#fffbee')
  }
  const ellipse=(x:number,y:number,w:number,h:number,tone:Tone)=>oval(c,[x,y],w,h,tone)
  const g=(y:number,h:number,...inks:string[])=>gradient(c,y,h,...inks)
  const side=(x:number,w:number,...inks:string[])=>{
    const value=c.createLinearGradient(x,0,x+w,0)
    inks.forEach((ink,i)=>value.addColorStop(i/(inks.length-1),ink))
    return value
  }
  const line=(points:Point[],tone:Tone,weight=1)=>pen(c,points,tone,weight)
  const area=(points:Point[],tone:Tone,edge?:string,weight=1)=>poly(c,points,tone,edge,weight)
  const frame=(x:number,y:number,angle:number,draw:()=>void,scale=1,sy=scale)=>{
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,sy)
    draw();c.restore()
  }
  const ring=(x:number,y:number,r:number,color:Tone,weight=1,start=0,end=Math.PI*2)=>{
    c.beginPath();c.arc(x,y,r,start,end);c.lineWidth=weight;c.strokeStyle=color;c.stroke()
  }
  const label=(text:string,x:number,y:number,px:number,color:string,align:CanvasTextAlign='center')=>{
    c.fillStyle=color;c.font='bold '+px+'px monospace';c.textAlign=align;c.fillText(text,x,y)
  }
  const screw=(x:number,y:number,r=3)=>{
    ellipse(x,y+1,r+1,r+1,'#0e1627')
    ellipse(x,y,r,r,g(y-r,r*2,'#ffe8b1','#7996a4','#3b4256'))
    line([[x+r*.68,y-r*.62],[x-r*.68,y+r*.62]],'#222e41',1.35)
  }
  const skylines=(ground:number,range:number,ink:string,lamp:string)=>{
    for(let x=-14;x<width;){
      const h=5+Math.floor(rng()*range),w=10+Math.floor(rng()*24)
      box(x,ground-h,w,h,ink)
      box(x+3,ground-h-3,w-8,5,ink)
      if(rng()>.46){
        box(x+5,ground-h-12,1,10,ink)
        box(x+5,ground-h-12,1,1,lamp)
      }
      for(let y=ground-h+2;y<ground-2;y+=5)for(let j=x+3;j<x+w-2;j+=5){
        const t=rng()
        if(t<.51)box(j,y,2,2,t<.1?lamp:'#ceeaff36')
      }
      x+=w+Math.floor(rng()*4)
    }
  }
  const noise=(n:number)=>{
    for(let i=0;i<n;i++){
      const x=rng()*width,y=rng()*height
      box(x,y,1,1,i%2===0?'#ffffce26':'#130b2826')
    }
  }
  return {c,rng,g,side,box,ellipse,glow,light,area,line,ring,frame,screw,label,skylines,noise}
}
export type Art=ReturnType<typeof atelier>
