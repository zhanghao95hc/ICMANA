import {canvas,dot,gradient,halo,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink,Point,Tone} from './isometric.ts'

export const W=416,H=234
export const tau=Math.PI*2
export const coal='#10162b'
export const brass='#e69661'
export const cream='#ffe0a2'
export const sea='#7de7dc'
export function panel(width=W,height=H,seed=713){
  const layer=canvas(width,height)
  const c=layer.getContext('2d')!
  const r=random(seed),roll=(n:number)=>Math.floor(r()*n)
  function box(x:number,y:number,w:number,h:number,fill:Tone){dot(c,x,y,w,h,fill)}
  function fade(x:number,y:number,w:number,h:number,...colors:string[]){box(x,y,w,h,gradient(c,y,h,...colors))}
  function disc(x:number,y:number,rx:number,ry:number,fill:Tone){oval(c,[x,y],rx,ry,fill)}
  function light(x:number,y:number,rad:number,col:string){halo(c,[Math.round(x),Math.round(y)],rad,col)}
  function wire(tone:Tone,weight:number,...points:Point[]){pen(c,points,tone,weight)}
  function shape(tone:Tone,...points:Point[]){poly(c,points,tone)}
  function frame(x:number,y:number,w:number,h:number,fill:Tone,rim:string,shine='#ffdeb878'){
    box(x-1,y-1,w+2,h+3,coal)
    box(x,y,w,h,rim);box(x,y,w,1,shine)
    box(x+2,y+2,w-4,h-4,fill)
  }
  function spots(x:number,y:number,w:number,h:number,n:number,colors:string[],size=1){
    for(let i=0;i<n;i++)box(x+roll(w),y+roll(h),1+roll(size),1,colors[roll(colors.length)])
  }
  function screw(x:number,y:number,s=1){
    disc(x,y,s+1,s+1,'#100d2366')
    box(x-s,y-s,s*2,s*2,'#545169');box(x-s,y-s,s*2,1,'#ffcf92af')
  }
  function ring(x:number,y:number,radius:number,weight:number,tone:Tone){
    c.strokeStyle=tone;c.lineWidth=weight;c.beginPath();c.arc(x,y,radius,0,tau);c.stroke()
  }
  function script(x:number,y:number,w:number,rows:number,col:string){
    for(let j=0;j<rows;j++)for(let i=0;i<w-3;){
      const s=Math.min(w-i,1+roll(9))
      box(x+i,y+j*3,s,1,col);i+=s+1+roll(3)
    }
  }
  function arc(x:number,y:number,rx:number,ry:number,start:number,end:number,w:number,tone:Tone){
    c.beginPath();c.ellipse(x,y,rx,ry,0,start,end);c.strokeStyle=tone;c.lineWidth=w;c.stroke()
  }
  function lamp(x:number,y:number,s=1,color='#30405a'){
    const a=x-16*s,d=x+16*s
    box(x-1,0,2,y,coal);box(x-3,y-12*s,6,6*s,'#101729')
    box(x-3,y-9*s,6,1,brass)
    shape(coal,[a-2,y+3],[x-7*s,y-8*s],[x+7*s,y-8*s],[d+2,y+3])
    shape(gradient(c,y-7*s,9*s,wash(color,40),color),[a,y+1],[x-6*s,y-7*s],[x+6*s,y-7*s],[d,y+1])
    box(a,y+1,32*s,2,brass);box(a+3,y+2,32*s-6,2,'#fff6c3')
    disc(x,y+3,s*5,3*s,'#fff7d5')
    shape(gradient(c,y,90*s,'#ffc26a59','#ff945300'),[a,y+3],[d,y+3],[d+58*s,y+106*s],[a-58*s,y+106*s])
    light(x,y+4,50*s,'#ffb4486c');light(x,y+5,16*s,'#fff794b0')
  }
  return {c,layer,r,roll,box,fade,disc,ring,light,wire,shape,arc,frame,screw,spots,script,lamp}
}
export type Brush=ReturnType<typeof panel>
export function drawLayer(c:Ink,p:Brush){
  c.drawImage(p.layer,0,0)
}

export function cup(b:Brush,x:number,y:number,color:string){
  const {box,disc,arc,fade}=b
  disc(x+4,y+1,17,3,'#140d2388')
  arc(x+8,y-8,6,5,-2,2,3,color)
  fade(x-9,y-16,18,15,wash(color,30),color,wash(color,-30))
  box(x-8,y-11,2,7,'#ffe5bf83');box(x+5,y-13,3,11,'#30193555')
  disc(x,y-16,9,2,'#ffdec4');disc(x,y-16,7,1.25,'#593442')
  box(x-7,y-2,14,2,wash(color,-28))
}
export function steam(c:Ink,x:number,y:number,t:number){
  for(let j=0;j<2;j++)for(let i=0;i<14;i++){
    const dy=(i+(t*8+j*8))%16
    dot(c,x+j*5+Math.sin(.4*dy-.8*t+j)*2,y-dy,2,1,'rgba(255,223,186,'+(.36-.022*dy)+')')
  }
}
export function wood(b:Brush,y:number,warm=true){
  const {box,fade,spots,roll}=b
  const strips=warm?['#7f4941','#d58453','#965047','#42233a']:['#35395a','#67516a','#3e3c58','#1c1f39']
  fade(0,y,W,H-y,...strips)
  for(let k=0;k<120;k++)box(roll(W),y+roll(H-y),roll(53)+2,1,k%2?'#ffe6b319':'#140b231f')
  spots(0,y,W,H-y,1020,['#ffda7b14','#17122b22'],2)
  box(0,y-3,W,3,coal);box(0,y,W,1,'#ffe59e88')
  for(let i=1;i<6;i++){
    const top=y+i*i*4
    if(top>=H)break
    box(0,top,W,1,'#1d122a86');box(0,top+1,W,1,'#ffc78747')
    const x=roll(340)+20
    box(x,top+1,1,8*i+4,'#1d122a86')
  }
}
// Long pointed leaves, always lit from the glass side.
export function sprig(b:Brush,x:number,y:number,size:number,bright=false,n=14){
  const {wire,shape,r}=b
  const colors=bright?['#28656b','#4c9c77','#74c581','#a2cf78','#ddd972']:['#101e35','#183548','#215663','#407971','#649470']
  for(let i=0;i<n;i++){
    const a=-1.27+2.54*r(),s=size*(.45+r()*.72)
    const dx=s*Math.sin(a),dy=-s*Math.cos(a),m=x+.5*dx,l=y+.58*dy-Math.abs(dx)/4
    const w=Math.max(2,s*.12)
    const tip:Point=[x+dx,y+dy]
    const t=Math.floor(r()*4)
    wire(colors[1],1,[x,y],[m,l],tip)
    shape(colors[t],[x,y],[m+w*dy/s,l-w*dx/s],tip,[m,l])
    shape(colors[t+1],[x,y],[m,l],tip,[m-w*dy/s,l+w*dx/s])
    if(i%2===0)wire('#fdffbd41',1,[m,l],tip)
  }
}
export function pot(b:Brush,x:number,y:number,s:number,bright=false,clay='#985245'){
  const {disc,shape,box}=b
  disc(x,y+1,1.5*s,.24*s,'#0c0f2677')
  sprig(b,x,y-s,s*2.5,bright)
  shape(clay,[x-s,y-s],[x+s,y-s],[x+.7*s,y],[x-.7*s,y])
  shape('#301c3966',[x,y-s],[x+s,y-s],[x+.7*s,y],[x-.2*s,y])
  box(x-s-1,y-s,2*s+2,3,wash(clay,35));box(x-s,y-s,2*s,1,'#ffdd9dba')
}
