import {tau,coal,cream,brass,sea} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import {bolt,lettering,memo,rosette,surface,tilt,vanilla,umber} from './macroInk.ts'
import type {Animate} from './roomProps.ts'
import {dot,halo} from './isometric.ts'

const casework='#272135',amber='#ffa364',red='#fb795a'
function deckPlate(b:Brush,x:number,y:number,w:number,h:number){
  b.frame(x,y,w,h,'#1c1d31','#b58872')
  b.fade(x+4,y+4,w-8,h-8,'#594054','#372c40','#262035')
  for(const i of [x+9,x+w-9])for(const j of [y+9,y+h-9])bolt(b,i,j,4)
}

function tape(b:Brush,n:number):Animate{
  const {disc,light,wire,arc,frame,box}=b
  surface(b,false)
  deckPlate(b,-16,-29,351,222)
  box(9,1,3,180,coal);box(12,1,1,180,brass)
  for(let j=0;j<12;j++)box(194,6+3*j,106,1,'#17172b')
  const x=96,y=74
  disc(x,y+4,81,81,coal)
  disc(x,y,79,79,'#d2a57b')
  disc(x,y,75,75,casework)
  const end=n===2?39:65
  for(let j=7;j<end;j+=2)b.ring(x,y,j,2,j%4===1?'#3c2933':'#6e4240')
  const band=n===1?'#fff1ca':'#180e1b'
  arc(x,y,end,end,1.65,3.42,4,band)
  arc(x,y,end+1,end+1,4.06,6.15,1.4,'#ea9e6787')
  wire(band,4,[x-end,y],[30,137],[46,155],[226,155],[256,83],[312,54])
  wire('#efc77869',1,[30,137],[46,155],[226,155],[256,83])
  for(let i=0;i<3;i++){
    tilt(b,x,y,45+i*120,()=>{
      b.shape('#d1a487',[-9,6],[-10,-13],[-6,-64],[-15,-75],[15,-75],[6,-64],[10,-13],[9,6])
      box(-6,-64,2,60,cream)
      box(4,-65,2,55,'#4329368a')
      box(-3,-52,5,13,'#a87361')
      box(-3,-53,5,1,'#714442')
    })
  }
  b.ring(x,y,71,4,'#c79b84')
  arc(x,y,74,74,-2.6,-.7,2,cream)
  for(const r of [23,20,14,8,5])disc(x,y,r,r,r===23||r===14?coal:r===5?'#613d47':'#cd9c78')
  bolt(b,x,y)
  for(const [u,v] of [[38,147],[225,147],[258,93]])rosette(b,u,v,9,'#b48c7b')
  frame(106,139,65,31,'#654c59','#d6ae80')
  for(let j=0;j<7;j++)box(112+8*j,143,4,8,'#291d2e')
  box(113,153,51,9,'#0d1122');box(114,154,50,3,band)
  box(126,157,27,3,'#e9c7a1')
  if(n===0){
    tilt(b,164,68,-7,()=>{
      for(let j=0;j<3;j++){
        const start=23-9*j
        memo(b,start,-20+j*17,93,23,['#748d98','#cf7064',vanilla][j])
        b.script(start+7,-16+j*17,58,2,'#443445af')
      }
      lettering(b,'给开吊车的老汪',10,28,12)
      box(74,5,19,12,'#f7e3b586')
    })
  }else if(n===1){
    box(185,43,110,48,'#1b1b2c')
    for(let j=0;j<22;j++)box(191+j*4.5,51,2,j%5?4:9,cream)
    const points:Array<[number,number]>=[]
    for(let j=0;j<96;j++)points.push([191+j,72+Math.sin(j*2.7)*Math.sin(j*.32)*(j<67?1:11)])
    wire(sea,1.6,...points);light(273,71,28,'#55dfcd56')
    tilt(b,188,95,4,()=>{memo(b,0,0,75,19);lettering(b,'白引带',17,10,12)})
  }else if(n===2){
    tilt(b,173,21,8,()=>{
      memo(b,0,0,107,93,'#e6d0b0');b.script(9,11,84,4,'#705448')
      b.script(9,59,80,8,'#705448')
      box(6,30,95,21,casework)
      for(let j=0;j<12;j++)box(8+j*8,32,5,1,'#814951')
      b.script(13,39,69,1,'#e0aa7a')
      b.ring(66,41,16,2,'#e74639')
      wire(red,2,[82,21],[76,29],[73,24])
      box(25,-4,54,13,'#e4b284a7')
    })
  }else if(n===3){
    for(let j=0;j<4;j++){rosette(b,207+j*26,55,11,j===3?red:'#96838a');box(199+j*26,78,14,3,'#1b2038')}
    box(193,106,39,10,casework)
    box(194,107,9,7,amber)
    b.script(209,108,19,2,cream)
    for(let j=0;j<10;j++)box(282,91+j*6,20,3,coal)
  }else{
    tilt(b,189,7,7,()=>{
      for(let j=2;j>=0;j--)memo(b,-j*6,j*9,118,115)
      b.script(13,14,84,4,umber)
      b.script(13,34,72,2,umber)
      // A harbour sketched on the back of the script.
      for(let j=0;j<5;j++)wire('#597787',1,[9,92+j*3],[99-j*8,93+j*3])
      for(const u of [27,75]){
        wire('#415972',2,[u,89],[u+5,53],[u+10,88])
        wire('#415972',1,[u-5,64],[u+5,53],[u+25,64],[u-5,64],[u+23,66],[u+23,75])
      }
      b.shape('#9b685a',[37,82],[75,82],[68,91],[42,89]);box(46,75,18,7,'#4b6871')
      box(4,-5,19,14,red)
    })
  }
  light(90,68,94,'#ff91422c')
  return (c,t)=>{
    const on=n!==3&&Math.cos(t*2)>.48
    const col=on?'#ff9e46':'#a95443'
    dot(c,285,155,11,4,col)
    if(on)halo(c,[291,157],20,'#ff9c3e80')
    const a=4.8+Math.sin(t*.4)*.55
    if(n!==3)halo(c,[96+Math.cos(a)*73,74+Math.sin(a)*73],17,'#ffe3ae90')
  }
}
function faders(b:Brush,n:number):Animate{
  const {box,frame,disc,wire,fade,script,light}=b
  surface(b,false)
  const x=26
  for(let j=0;j<6;j++){
    const u=x+j*47,v=[87,68,93,56,74,94][j],k=n===2&&j===1?36:n===3&&j===2?51:v
    fade(u-20,0,42,180,'#625064','#494051','#161b2d')
    box(u-21,0,1,180,'#ecbc9747');box(u+20,0,1,180,'#100f22')
    box(u-3,31,6,96,coal);box(u,31,1,93,'#00020e')
    rosette(b,u,4,15,j===n?amber:'#876f6e')
    wire(cream,2,[u,3],[u+2-j,15])
    for(let i=0;i<19;i++){
      const w=i%3?4:8
      box(u-9-w,32+i*5,w,1,i===7?sea:'#e3d3b9')
      box(u+8,32+i*5,w,1,'#ae9c99')
    }
    box(u-15,k,30,15,'#11111f82')
    frame(u-13,k-7,26,16,'#b29f8f','#856859')
    if(j===0)for(let i=0;i<55;i++)box(u+b.roll(20)-11,k+b.roll(8)-3,2,1,i%3?brass:cream)
    box(u-12,k-6,24,5,j===n?'#e98048':j===0?'#c77944':'#e8d6ad')
    box(u-12,k+1,24,2,'#572e33')
    frame(u-15,136,30,11,'#3e3142',coal)
    script(u-9,153,19,2,'#af8173')
  }
  if(n===4){
    tilt(b,114,30,-5,()=>{
      frame(0,0,95,107,'#316153','#e69954')
      for(let j=0;j<7;j++){
        const x=j*11+10
        wire('#c79152',1,[x,105],[x,88],[x+8,80],[x+8,67])
        disc(x,91,2,2,vanilla)
      }
      frame(12,13,70,68,'#464a4e',coal);frame(18,17,57,54,'#f3cc5b','#f0a352')
      box(20,20,52,47,'#ffe682')
      b.ring(46,45,14,2,'#8a7730');box(40,27,12,14,'#ffe682');box(45,27,3,19,'#847030')
      light(48,45,70,'#ecfd5a63')
      bolt(b,7,7,4);bolt(b,88,100,4)
    })
  }else if(n===2){
    tilt(b,216,33,13,()=>{
      frame(-17,0,100,76,'#586873','#191d31')
      frame(4,12,56,25,'#e6b85b','#1b2b37')
      script(9,18,45,4,'#613838')
      for(let i=0;i<6;i++)box(8+i*8,47,6,10,vanilla)
      wire(coal,15,[-3,13],[-7,29],[-4,57])
      for(const y of [8,64]){disc(-5,y,12,10,coal);disc(-3,y,9,7,'#955547')}
      light(24,22,40,'#fcca6579')
    })
  }else{
    const msg=['别忘了开','小心爆油','来电','食堂  03'][n]
    tilt(b,n===0?22:107,99,-8,()=>{
      memo(b,0,0,88,35,n===1?'#ff945f':vanilla)
      lettering(b,msg,12,17,15)
      box(8,28,68,1,'#b57256')
      box(-4,-3,21,10,'#efcd83ac')
    })
    if(n===1)for(let j=0;j<2;j++){
      memo(b,59+j*47,20,33,16,j?'#9cf8da':'#ffc45b')
      lettering(b,j?'人声':'油锅',63+j*47,28,11)
    }
  }
  return (c,t)=>{
    for(let j=0;j<6;j++){
      const u=x+j*47
      const level=2+Math.floor((Math.sin(t*4.3+j*.52)+1)*1.97)
      for(let i=0;i<level;i++)dot(c,u-12+i*5,139,4,5,i>3?red:sea)
    }
    if(n===4)halo(c,[166,69],54+6*Math.cos(t*tau*.3),'#fff69c58')
    if(n===2)halo(c,[234,64],34+4*Math.cos(t*5),'#ffc75189')
  }
}
export const airParts=[tape,faders] as const
