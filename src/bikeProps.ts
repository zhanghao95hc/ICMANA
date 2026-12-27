import type {Animate} from './roomProps.ts'
import {brass,cream,coal,tau} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import {halo} from './isometric.ts'
import {bolt,candy,lettering,memo,pencil,rosette,surface,ticks,tilt,vanilla,umber} from './macroInk.ts'

function fish(b:Brush,faded:boolean){
  const tone=faded?'#eea651':'#fe7633'
  b.shape(tone,[-16,1],[-37,-12],[-33,-1],[-38,10])
  b.disc(0,0,24,13,'#94403a')
  b.disc(1,-1,23,12,tone)
  b.arc(14,-1,9,10,1.8,4.45,2,'#ffd278')
  b.disc(14,-3,4,4,cream);b.disc(15,-3,2,3,coal)
  b.wire(cream,2,[-16,-7],[-11,0],[-14,6])
  if(faded)b.spots(-17,-7,20,14,54,['#ffdf9c','#e67e47','#b28276'],2)
  b.shape('#ffaf46',[-3,0],[-12,-4],[-7,4])
  b.wire('#fff5c788',1,[-7,-10],[9,-10])
}
function timepiece(b:Brush){
  const {disc,box,ring,light}=b
  b.wire('#000e19',6,[111,75],[64,117],[40,138],[-2,125])
  tilt(b,155,87,-6,()=>{
    box(-11,-79,22,17,coal);box(-12,-80,24,9,brass)
    disc(0,3,67,67,coal);disc(0,0,65,65,'#f19243')
    ring(0,0,61,2,cream);disc(0,0,57,57,'#1c273d')
    ticks(b,0,0,53,60,'#f7d696')
    box(-42,-20,84,39,'#0a0c18');box(-40,-18,80,35,'#addbad')
    b.c.font='bold 22px Consolas,monospace'
    b.c.fillStyle='#2b4446';b.c.fillText('03:17',-31,6)
    box(-25,21,50,15,'#8ab79f')
    b.c.font='bold 12px Consolas,monospace';b.c.fillStyle='#233e36';b.c.fillText('00:05',-17,32)
    disc(0,-33,4,4,candy)
    light(-10,-26,55,'#ffd56743')
  })
}
function backWheel(b:Brush,n:number):Animate{
  const {wire,disc,box,ring,light}=b
  surface(b,true)
  b.fade(0,116,320,70,'#645053','#533339','#342535')
  for(let j=0;j<100;j++)b.box(b.roll(320),118+b.roll(65),b.roll(45),1,j%2?'#1d162d66':'#edc37c33')
  b.box(0,116,320,3,'#20152b')
  const x=138,y=10,r=137
  disc(x,156,117,10,'#130e248e')
  ring(x,y,r,26,'#131320')
  ring(x,y,r+10,4,'#252036');ring(x,y,r-5,2,'#6d4940');ring(x,y,r-16,4,'#ffcf83')
  for(let i=0;i<56;i++){
    const a=tau*i/56,c=Math.cos(a),s=Math.sin(a)
    wire('#47404a',2,[x+(r+4)*c,y+(r+4)*s],[x+(r+13)*Math.cos(a-.055),y+(r+13)*Math.sin(a-.055)])
  }
  for(let i=0;i<28;i++){
    const a=tau*i/28,s=Math.sin(a),c=Math.cos(a)
    const a2=a+(i%2?1:-1)
    wire(i%2?'#e4c990':'#957b76',1.25,[x+122*c,y+122*s],[x+24*Math.cos(a2),y+24*Math.sin(a2)])
    disc(x+118*c,y+118*s,2,2,'#b2b4a4')
  }
  wire(coal,10,[139,10],[297,32],[315,3])
  wire('#ee7443',6,[139,10],[297,32],[315,3])
  wire('#ffb859',1,[140,8],[297,29],[315,0])
  for(let i=0;i<18;i++){
    const a=tau*i/18
    disc(x+28*Math.cos(a),y+28*Math.sin(a),3,4,'#141526')
  }
  rosette(b,x,y,28,'#98715b');rosette(b,x,y,17,'#eec487');bolt(b,x,y,9)
  if(n===0||n===3){
    const x=n===3?161:115
    box(x-6,61,13,28,'#34313e');box(x-4,62,9,27,brass)
    tilt(b,x,75,n===3?-12:-30,()=>fish(b,n===3))
  }else if(n===1){
    for(let j=0;j<5;j++){
      const x=14+j*21,y=161+(j%2?6:0)
      disc(x,y,5,4,'#dda67999')
      for(let k=0;k<3;k++)disc(x+3+k*3,y+(k-1)*4,2,2,'#dda6799b')
    }
    b.arc(x,y,157,157,.12,1.06,10,'#aab2ad')
    b.arc(x,y,155,155,.12,1.06,2,'#e3fcdd')
    tilt(b,260,107,32,()=>{
      disc(0,0,5,5,'#4a4046')
      for(let k=0;k<3;k++)disc(-2+5*(k-1),-7,2,2,'#625858')
    })
  }else if(n===2){
    rosette(b,149,79,50,'#83aaa5');disc(149,77,43,43,'#ffe7b9')
    ticks(b,149,77,40,40,umber)
    wire(candy,3,[145,88],[166,52]);bolt(b,149,78,6)
    lettering(b,'PSI',139,99,10)
    tilt(b,194,113,-4,()=>{
      for(let i=0;i<4;i++){const x=i*20;wire('#fff4d6',2.4,[x,0],[x+6,7],[x+14,-9])}
    })
  }else timepiece(b)
  light(100,70,110,'#ff913237')
  return (c,t)=>{halo(c,[x+116*Math.cos(.85+t*.13%1.52),y+116*Math.sin(.85+t*.13%1.52)],12,'#fef1b388')}
}
function wrench(b:Brush,x:number,y:number,size:number,color:string){
  const {disc,box}=b
  const h=size+12
  disc(x,y,10,10,coal);box(x-5,y,10,h,coal)
  box(x-4,y,8,h,color);box(x-3,y,2,h,cream)
  disc(x,y,9,9,color);box(x-5,y-10,10,12,'#392c37')
  disc(x,y+h,9,9,coal);disc(x,y+h,8,8,color);disc(x,y+h,4,4,coal)
  box(x+1,y+10,2,h-17,'#745757')
}
function tools(b:Brush,n:number):Animate{
  const {disc,frame,box,wire,script,light}=b
  surface(b,false)
  for(let y=0;y<180;y+=11)for(let x=0;x<322;x+=12){
    box(x,y,3,4,'#ac7453');box(x,y,3,3,coal)
  }
  for(let j=0;j<9;j++){
    const x=27+j*34,y=19+Math.abs(4-j)*4
    b.screw(x,y-4,2)
    wrench(b,x,y,31+Math.abs(4-j)*10,j===4?brass:'#999395')
  }
  if(n===0){
    tilt(b,64,102,-3,()=>{
      frame(3,3,175,87,'#9a402d','#e56c35')
      for(let j=0;j<6;j++)box(7+30*j,6,12,78,brass)
      box(5,11,171,14,'#fa9c4f')
      frame(51,16,77,15,coal,'#a9513a')
      lettering(b,'冰镇汽水',55,49,15,cream)
      box(0,4,180,4,'#ffdd86')
    })
  }else if(n===1){
    for(let i=0;i<6;i++){
      const x=45+i*44,y=74+i%2*36,r=17+i*2
      wire(coal,5,[x+4,38],[x,y])
      rosette(b,x,y,r,i%2?brass:'#74b4b1')
      bolt(b,x,y,4);box(x+r-1,y-5,10,6,coal)
      if(i===5){disc(x,y,r-5,r-5,coal);box(x-6,y-12,10,26,vanilla);box(x-3,y-8,3,17,'#ddbd99')}
    }
  }else if(n===2){
    for(let j=0;j<2;j++)tilt(b,118+j*78,86,j?-10:10,()=>{
      box(-21,-41,42,33,coal);box(-19,-41,38,28,brass)
      frame(-24,-13,48,43,'#c75536',coal)
      for(let k=0;k<4;k++){box(-22+12*k,24,10,31+4*(k%3),coal);box(-20+12*k,27,6,15,brass)}
      box(j?-28:21,-6,10,24,coal)
      b.arc(0,0,14,15,.2,2.8,3,'#632639')
      b.arc(1,0,14,17,.2,2.8,1,'#ffb857');bolt(b,0,-33)
    })
  }else{
    tilt(b,69,29,-5,()=>{
      memo(b,-4,5,182,123,n===3?'#b2d4c1':vanilla)
      if(n===3){
        for(let j=0;j<6;j++)box(4,31+j*17,166,1,'#5e8273')
        for(let j=0;j<5;j++)box(4+j*41,32,1,84,'#5e8273')
        for(let j=0;j<20;j++)script(10+j%4*41,38+17*Math.floor(j/4),27,2,'#445266')
        lettering(b,'值班',6,19,12)
        box(47,66,40,17,'#ff9c37');box(54,66,33,17,'#ecdeb2');script(56,68,30,5,umber)
        pencil(b,80,109,-20)
      }else{
        b.ring(88,65,75,11,'#171622');b.ring(88,65,78,2,'#584750')
        lettering(b,'亚　军',62,32,17)
        b.arc(88,80,35,25,.52,2.63,3,brass)
        b.shape('#de6c41',[77,84],[74,109],[84,103],[90,113],[97,88],[102,103],[106,85])
        rosette(b,88,73,20,'#edb459');lettering(b,'2',83,71,18)
      }
      bolt(b,10,9);bolt(b,158,8)
    })
  }
  light(140,34,100,'#fdaa493d')
  return (c,t)=>halo(c,[176+83*Math.sin(t*.3),27],38,'#ffe5a52e')
}
export const bikeParts=[backWheel,tools] as const
