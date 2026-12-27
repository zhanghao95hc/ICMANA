import {W,H,cream,sea,coal} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import {dot,pen,halo,random,gradient} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'

export type Skyline='radio'|'lake'|'shop'|'garden'
const skies=[
 ['#2f517b','#a66887','#fc8872','#ffd78f','#332f56','#503961','#90516b'],
 ['#133659','#285682','#828cb8','#efb1a7','#1b2a49','#303d62','#545780'],
 ['#152144','#393268','#935b90','#f89d86','#211c45','#3f3159','#74477a'],
 ['#0f384b','#416a84','#80a4a5','#c4bf94','#15354d','#345462','#527884'],
 ['#302e62','#805884','#ed8672','#ffcd8d','#322a4a','#4b3a60','#9c5970']
]
function cranes(b:Brush,x:number,y:number,s:number,ink:string){
  const {box,wire}=b
  box(x-7*s,y-6,14*s,5,ink)
  for(const d of [-1,1]){
    wire(ink,2*s,[x+d*12*s,y],[x+d*5*s,y-21*s],[x+d*3*s,y-31*s])
    wire(ink,1,[x+d*12*s,y-3],[x-d*5*s,y-17*s])
    box(x+d*12*s-3,y-3,6,3,ink)
  }
  box(x-18*s,y-32*s,53*s,3*s,ink)
  box(x-14*s,y-36*s,9*s,5*s,ink)
  for(const z of [9,17,32])wire(ink,1,[x-14*s,y-32*s],[x,y-48*s],[x+z*s,y-32*s])
  box(x,y-47*s,2,16*s,ink);box(x,y-48*s,2,1,'#ff7d71')
  box(x+22*s,y-30*s,1,11*s,ink);box(x+20*s,y-19*s,5,2,ink)
  box(x+1,y-30*s,6*s,6*s,ink);box(x+3,y-29*s,4,2,cream)
}
function suspension(b:Brush,ink:string,bottom:number){
  const {box,wire,light}=b
  for(const d of [0,4]){
    const y=bottom-54
    for(let x=-72+d;x<480;x+=171){
      box(x-2,y,4,63,ink);box(x-2,y+2,1,57,'#f7c3ac88')
      box(x-2,y-1,3,1,'#ffc877')
      for(let i=0;i<171;i++){
        const a=y+Math.sin(i/171*Math.PI)*39
        box(x+i,a,1,1,ink)
        if(i%10===0)box(x+i,a,1,bottom-a,ink)
      }
    }
  }
  box(0,bottom-2,W,6,ink);box(0,bottom-3,W,1,'#ffdaad')
  for(let x=2;x<W;x+=17){
    wire(ink,1,[x,bottom],[x,bottom-10],[x+3,bottom-10])
    box(x+2,bottom-10,3,1,'#fff7d0');light(x+3,bottom-10,7,'#ffba5e75')
  }
}
export function horizon(b:Brush,view:Skyline,part:number){
  const {c,r,roll,fade,box,light,disc,spots,wire,shape}=b
  const n=({radio:1,lake:0,shop:2,garden:3} as const)[view]
  const color=skies[(n+part)%5],sunX=[233,165,282,132,234][part]
  const y=view==='lake'?105:91
  const [zenith,west,east,gold,dark,mid,far]=color
  fade(0,0,W,y+1,zenith,west,east,gold)
  const bright=(part+n)%5===0||(part+n)%5===4
  const sunY=bright?56:32
  light(sunX,sunY,81,'#ffad5e9b')
  disc(sunX,sunY,bright?13:9,bright?13:9,bright?'#fff6bc':'#fff1d1')
  if(!bright)spots(0,0,W,35,93,['#fff3e7ce','#ebf8ff70'])
  light(sunX,sunY,26,'#ffffb371')
  for(let j=0;j<29;j++){
    const x=roll(W),a=8+roll(54),length=13+roll(67)
    for(let k=0;k<8;k++)box(x+roll(length)-20,a+roll(6),roll(length)+6,1,j%2?'#ffc3b332':'#efd5dd22')
    box(x-26,a+6,length,1,'#ffeac752')
  }
  for(let k=0;k<2;k++){
    let ridge=0
    for(let x=0;x<W;x++){
      ridge=ridge*.89+(r()-.5)*4
      const h=8+(Math.sin((x-36)/48+k)+1)*(k?7:14)+ridge+Math.cos(x/17)*6
      box(x,y-h,1,h+1,k?mid:far)
    }
  }
  for(let i=0;i<3;i++){
    const ink=[mid,dark,'#19243e'][i]
    for(let x=-4;x<W;){
      const w=roll(14)+6
      if(view==='lake'&&x>55&&x<331){x+=w;continue}
      const h=roll(24-i*6)+4+(view==='shop'?roll(39):0)
      box(x,y-h,w,h,ink);box(x+1,y-h-2,w*.5,2,ink)
      if(roll(5)===0){
        box(x+2,y-h-7,1,6,ink);box(x+2,y-h-7,1,1,'#ff9e7a')
      }
      for(let wx=x+1;wx<x+w-1;wx+=4)for(let a=y-h+2;a<y-1;a+=4){
        if(r()>.48)box(wx,a,1+roll(3),1,['#adf2ea88','#975e76',cream,'#ffb468','#ffffff30'][roll(5)])
      }
      x+=w+roll(6)
    }
    if(view==='lake')break
  }
  if(view==='lake')suspension(b,dark,y-7)
  if(view==='radio')for(let a=0;a<3;a++)cranes(b,89+a*88,y,[.88,.56,1][a],coal)
  fade(0,y,W,H-y,mid,dark,'#111d36')
  box(0,y,W,1,'#f4ccc0ae')
  for(let i=0;i<120;i++){
    const x=roll(W),len=6+roll(45),v=roll(3)?east:sea
    for(let h=0;h<len;h+=1+roll(3))box(x+roll(h/6+2)-h/12,y+h,1+roll(3+h/6),1,v+'47')
  }
  spots(0,y,W,54,480,['#381c4b52','#fff5bb42'],6)
  for(let i=0;i<120;i++)box(sunX+roll(48)-22,y+roll(48),1+roll(9),1,'#ffd58440')
  if(view==='shop'){
    for(let x=0;x<W;x+=57){
      box(x,63,52,98,mid);box(x+1,61,55,3,dark);box(x+5,66,42,2,'#f2bb8080')
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        const z=x+6+i*10,q=72+j*17
        box(z,q,7,11,dark);if(roll(2))fade(z,q+1,6,9,'#ffce8d','#af5871')
      }
      box(x+11,118,40,34,coal);box(x+13,121,36,28,'#93c9ca')
      for(let k=0;k<5;k++)box(x+11+k*8,113,8,7,k%2?'#d17f6a':'#ffe8aa')
    }
    for(let j=0;j<3;j++){
      const a:Point[]=[]
      for(let x=0;x<=W;x+=8)a.push([x,32+Math.sin(x/63)*22+j*3])
      wire(coal,1,...a)
    }
  }
  if(view==='garden'){
    shape(dark,[0,145],[0,82],[95,58],[148,90],[260,65],[W,84],[W,144])
    light(258,25,92,'#dcffff39')
  }
  c.fillStyle=gradient(c,0,H,'#13244c00','#19234c35')
  c.fillRect(0,0,W,H)
}
export function weather(c:Ink,view:Skyline,t:number,part:number){
  const r=random(389)
  if(view==='lake'||view==='radio'){
    const y=view==='lake'?106:92
    for(let i=0;i<58;i++){
      const x=r()*W,a=y+r()*34
      const w=2+Math.sin(t*1.9+x)*4
      dot(c,x+2*Math.sin(t+a),a,w,1,i%2?'#ffdea5a1':'#bdf7ed79')
    }
    if(view==='lake'){
      for(const dir of [1,-1])for(let i=0;i<6;i++){
        const x=dir===1?(i*79+t*15)%450-20:435-(i*72+t*19)%450
        dot(c,x,dir===1?96:94,2+2*(i%2),2,dir===1?cream:'#ec7167')
      }
    }else{
      const x=(t*6+172)%462-26,y=108-part*2
      dot(c,x,y-7,16,6,'#ebe1b0');dot(c,x+4,y-10,6,4,'#cdb186')
      dot(c,x-5,y-3,27,3,'#592d44');dot(c,x+2,y-6,12,2,coal)
      dot(c,x-3,y-5,2,1,'#ffe79c');dot(c,x-26,y,45,1,'#eeeecc83')
      halo(c,[x-2,y-4],10,'#ffd7588d')
    }
  }
  if([1,3].includes(part)||view==='garden'||view==='shop'){
    for(let i=0;i<75;i++){
      const x=r()*460,a=(t*(42+r()*50)+r()*200)%200-20
      pen(c,[[x-a*.15,a],[x-a*.15-1,a+3+r()*7]],'#ffe9ec51')
      if(i%3===0)dot(c,x,(r()*240+t*(1+r()))%240,1,3,'#d8f7ff72')
    }
  }
}
