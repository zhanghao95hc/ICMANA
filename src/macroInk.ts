import {panel,tau,coal} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import type {Point} from './isometric.ts'
import {wash} from './isometric.ts'

export const closeW=320,closeH=180
export const vanilla='#ffe7b0',candy='#f5725e',umber='#733d39',petrol='#163545',algae='#98ffe2'
export function lettering(b:Brush,msg:string,x:number,y:number,size=13,col=umber,align:CanvasTextAlign='left'){
  const {c}=b
  c.save()
  c.font='700 '+size+'px Silicon,"Microsoft YaHei",sans-serif'
  c.fillStyle=col;c.textAlign=align;c.textBaseline='middle'
  c.fillText(msg,x,y)
  c.restore()
}
export function tilt(b:Brush,x:number,y:number,degrees:number,make:()=>void){
  b.c.save();b.c.translate(x,y);b.c.rotate(degrees*Math.PI/180)
  make()
  b.c.restore()
}
export function memo(b:Brush,x:number,y:number,w:number,h:number,col=vanilla){
  b.box(x+3,y+4,w,h,'#160d2778')
  b.fade(x,y,w,h,wash(col,12),col,wash(col,-22))
  b.spots(x,y,w,h,Math.floor(w*h*.038),['#763d3427','#fff5de3b'])
  b.box(x,y,w,1,'#fffbc3bc')
  b.box(x,y+h-1,w,1,'#b8795385')
}
export function pencil(b:Brush,x:number,y:number,angle:number,col=candy,size=96){
  tilt(b,x,y,angle,()=>{
    b.box(9,6,size-5,7,'#25172d69')
    b.shape('#ffcf9a',[0,4],[13,0],[13,8])
    b.wire(coal,1.7,[1,4],[6,4])
    b.fade(12,0,size-14,8,wash(col,44),col,wash(col,-63))
    b.box(12,2,size-22,1,'#fff3c171')
    b.box(size-9,0,5,8,'#cd9e62');b.box(size-7,0,1,8,vanilla)
  })
}
export function tooth(b:Brush,x:number,y:number,r:number,legs:number,tone:string,n=0){
  const p:Point[]=[]
  for(let j=0;j<legs*2;j++){
    const l=j%2?r*.46:r,a=j*Math.PI/legs+n
    p.push([x+Math.sin(a)*l,y-Math.cos(a)*l])
  }
  b.shape(tone,...p)
}
export function rosette(b:Brush,x:number,y:number,r:number,tone:string){
  b.disc(x+3,y+5,r,r,'#171124a5')
  b.disc(x,y,r,r,coal)
  b.disc(x,y-1,r-2,r-2,tone)
  b.arc(x,y-1,r-3,r-3,-2.8,-.22,1.5,vanilla)
  b.disc(x,y,r*.63,r*.63,wash(tone,-40));b.disc(x,y-2,r*.54,r*.51,tone)
}
export function bolt(b:Brush,x:number,y:number,r=5){
  rosette(b,x,y,r,'#b39d89')
  b.wire('#633c36',1.2,[x-2,y+1],[x+2,y-2])
}
export function ticket(b:Brush,x:number,y:number,w:number,h:number,col:string){
  memo(b,x,y,w,h,col)
  b.box(x+4,y+4,w-8,2,umber)
  for(let i=3;i<h;i+=5)b.box(x+w-22,y+i,1,2,'#722e39')
  b.script(x+w-17,y+12,12,Math.floor((h-19)/3),umber)
  for(const n of [0,h])b.disc(x+w-22,y+n,3,4,coal)
}
export function surface(b:Brush,grain:boolean,cold=false){
  const a=cold?'#4b8094':grain?'#ad6c4f':'#584152'
  b.fade(0,0,closeW,closeH,cold?'#173454':'#432834',a,cold?'#172342':grain?'#663837':'#251832')
  if(grain){
    for(let j=0;j<520;j++){
      b.box(b.roll(350)-40,b.roll(180),8+b.roll(97),1,j%2?'#ffc38319':'#1d142028')
    }
    for(const y of [28,77,133]){
      b.box(0,y,320,2,'#150d238e');b.box(0,y+2,320,1,'#ffc68a6b')
      for(const x of [11,304])b.screw(x,y-9,2)
    }
  }else{
    for(let j=0;j<9;j++)b.box(21+41*j,0,1,180,'#0b162842')
  }
  b.spots(0,0,320,180,5600,['#fff0bf18','#0c102031'],2)
}
export function makeMacro(seed:number){return panel(closeW,closeH,seed*103+2897)}
export function finishMacro(b:Brush,cold:boolean){
  const {box,spots,c}=b
  b.light(cold?178:98,7,168,cold?'#6acbff31':'#ffc05729')
  const g=c.createRadialGradient(160,86,36,161,86,189)
  g.addColorStop(0,'#07072400');g.addColorStop(.65,'#0e0c2d15');g.addColorStop(1,'#070722b5')
  box(0,0,320,180,g);spots(0,0,320,180,3300,['#ffffef12','#1e102215'])
}
export function ticks(b:Brush,x:number,y:number,r:number,n:number,ink=vanilla){
  for(let i=0;i<n;i++){
    const a=i*tau/n,c=Math.cos(a),s=Math.sin(a),d=i%5?3:7
    b.wire(ink,i%5?1:2,[x+c*r,y+s*r],[x+c*(r-d),y+s*(r-d)])
  }
}
