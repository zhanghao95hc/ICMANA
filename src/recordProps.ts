import type {Animate} from './roomProps.ts'
import {coal,cream,brass,sea} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import {bolt,lettering,memo,pencil,rosette,surface,ticket,tilt,vanilla,umber} from './macroInk.ts'
import {halo,pen} from './isometric.ts'

function record(b:Brush,n:number):Animate{
  const {box,disc,ring,arc,wire,frame,light,script}=b
  surface(b,true)
  tilt(b,105,82,-7,()=>{
    frame(-101,-107,229,220,'#ab6442','#633746')
    frame(-95,-101,216,208,'#663738','#dd9355')
    for(let i=0;i<50;i++)box(-92,b.roll(194)-90,191,1,i%2?'#ffc38739':'#16162c40')
    rosette(b,105,69,12,'#af6e58');disc(107,69,4,4,sea)
  })
  const x=109,y=81
  disc(x,y+4,94,94,coal);disc(x,y+2,91,91,brass);disc(x,y-1,90,90,coal)
  for(let j=33;j<89;j+=2){
    ring(x,y,j,1,'#352c43')
    arc(x,y,j,j,4.32,5.12,1,'#e19d7666')
    arc(x,y,j,j,1.14,1.95,1,'#b0f9fa41')
    arc(x,y,j,j,2.6,2.81,1,'#fff8db27')
  }
  for(const r of [42,69,81])ring(x,y,r,1,'#080c20')
  disc(x,y,31,31,n===2?'#40adac':'#ce513f')
  ring(x,y,26,1,'#edbe87')
  script(x-12,y+11,28,2,'#ffe3ab')
  if(n===0)tilt(b,x,y,14,()=>{
    memo(b,-26,-21,54,44,'#ffdc54');b.script(-16,-13,32,2,umber)
  })
  bolt(b,x,y,5)
  // Counterweight, cartridge and cue lever.
  rosette(b,211,30,21,'#e1ba8e')
  rosette(b,210,31,14,'#654e53')
  const tip=n===0?185:162
  wire(coal,8,[222,-2],[211,29],[206,83],[tip,111])
  wire('#d1bf9e',5,[222,-2],[211,29],[206,83],[tip,111])
  wire('#fff0bc',1.5,[220,-1],[209,32],[204,81],[tip,110])
  tilt(b,tip,111,37,()=>{frame(-6,-8,14,26,coal,'#aa7360');box(-5,13,12,5,brass)})
  if(n===1||n===2||n===4){
    tilt(b,117,31,9,()=>{
      memo(b,9,-20,162,176,n===1?'#efe3c9':'#e9a471')
      if(n===2){
        lettering(b,'攒够啦',102,2,13)
        box(99,12,52,1,umber)
        b.script(97,20,66,7,umber)
      }
      const tone=n===4?vanilla:n===2?'#28828a':'#9b4145'
      memo(b,-14,23,170,144,tone)
      if(n===1){
        for(let i=0;i<7;i++){box(-1,50+i*9,112,1,'#ffdb8d8c');script(1,46+i*9,71,1,vanilla)}
        wire(cream,2,[77,76],[99,88],[118,53])
        lettering(b,'2 min',84,102,11,cream)
        pencil(b,109,88,-80,'#e7b35e',111)
      }else if(n===2){
        disc(67,76,41,41,'#ee9f6e')
        b.shape('#1f4a61',[0,89],[38,53],[69,80],[86,63],[154,116],[-3,116])
        for(let j=0;j<4;j++)box(5,93+4*j,139-j*11,2,'#f5e59c87')
      }else{
        box(-6,26,2,122,'#c99e7d');box(-1,26,1,116,'#bd917351')
        b.wire('#cf9f65',2,[97,108],[121,108],[121,89])
      }
    })
  }else if(n===3){
    b.shape('#c2edff22',[12,14],[209,2],[282,149],[31,166])
    b.wire('#e6f3ed94',2,[11,14],[31,166],[282,149])
    b.shape('#fffac230',[61,13],[119,11],[207,152],[185,153])
    for(let j=0;j<28;j++)disc(150+b.roll(31),77+b.roll(24),b.r(),1,cream)
  }
  light(116,10,130,'#ff91423b')
  return (c,t)=>{
    const a=n===0?4.6:t*1.64
    const r=n===1||n===2||n===4?51:65
    const u=r*Math.cos(a),v=r*Math.sin(a)
    if(x+u<130||n===0||n===3){
      pen(c,[[x+u,y+v],[x+u-2*Math.sin(a),y+v+2*Math.cos(a)]],'#fff3b77a',2)
      halo(c,[x+u,y+v],9,'#f2edd76b')
    }
  }
}
function mug(b:Brush,x:number,y:number,tone:string,flip=1,empty=false){
  const {disc,ring,arc,box}=b
  disc(x+6,y+13,48,44,'#31142574')
  disc(x,y+3,49,46,'#573242');disc(x,y,49,45,'#ffdda8');disc(x,y,45,41,tone)
  arc(x,y,43,40,.15,2.64,2,vanilla)
  ring(x,y,33,2,umber)
  box(flip===1?x+21:x-52,y-9,31,18,'#774947');box(flip===1?x+22:x-51,y-8,30,12,cream)
  box(flip===1?x+26:x-44,y-5,18,6,tone)
  disc(x,y,33,33,coal);disc(x,y-2,32,32,vanilla)
  disc(x,y-2,29,29,empty?'#edc392':'#452336')
  if(empty){
    disc(x+1,y+3,23,23,'#e0ad75')
    tilt(b,x-2,y,22,()=>{
      box(-7,-7,19,21,'#af714a')
      box(-9,-10,18,19,'#fff6d2');b.spots(-9,-9,17,16,34,['#d9b679','#faecb4'])
      box(-10,-10,21,2,'#fffeea')
    })
  }else{
    disc(x,y+2,26,25,'#844437')
    disc(x,y+1,24,24,'#5a2a36')
    arc(x,y,23,22,3.52,4.73,2,'#ffc695')
    for(let j=0;j<15;j++){
      const a=-1+j*.09
      disc(x+Math.cos(a)*22,y+Math.sin(a)*22,b.r()*1.7,b.r()+.4,'#ffe298a7')
    }
  }
}
function table(b:Brush,n:number):Animate{
  const {box,wire,light,script}=b
  surface(b,true)
  b.shape('#ffd88a57',[107,0],[295,0],[227,180],[18,180])
  b.shape('#3d2b455c',[155,0],[164,0],[83,180],[71,180])
  b.shape('#3d2b455c',[0,68],[320,86],[320,95],[0,77])
  tilt(b,-6,61,-17,()=>{
    memo(b,0,0,105,134);script(6,14,94,10,'#95553b');script(6,55,81,15,'#95553b')
    pencil(b,18,102,-46,'#923a38',114)
  })
  if(n===2){
    tilt(b,114,39,-11,()=>{
      ticket(b,0,0,180,114,'#d1dfcf')
      box(12,22,116,5,'#2c606d');box(21,35,99,1,'#2c606d')
      script(14,41,110,3,'#567d81')
      script(15,69,100,9,'#567d81')
      lettering(b,'往返',119,23,12)
      lettering(b,'无座',123,81,14)
    })
  }
  if(n===3){
    mug(b,117,87,'#a3d5c2')
    mug(b,221,87,'#e7986b',-1)
  }else if(n===4){
    mug(b,233,42,'#899c9e',-1)
    mug(b,235,143,'#968dbe',1)
    mug(b,115,93,'#eccc83',-1)
  }else{
    mug(b,158,88,n===2?'#8bb395':'#fdcb90',1,n===0)
    if(n===1){
      for(let i=-3;i<=3;i++){
        const dx=159+i*20+14
        wire('#293635',5,[161,88],[165+i*7,63],[dx,23+i*6])
        wire(i%2?'#62aa71':'#a3c16a',4,[158,88],[162+i*7,62],[dx,21+i*6])
        wire(cream,4,[158,88],[161+i*4,74])
      }
    }
  }
  if(n!==2)tilt(b,279,107,-8,()=>{
    b.disc(3,5,13,18,'#411c35b1');b.disc(0,1,12,17,'#9c5652');b.disc(0,0,10,15,'#ddb079')
    wire('#4a2540',8,[0,13],[0,77]);wire('#d3a076',5,[0,12],[0,70])
    wire(cream,2,[-6,-7],[-8,3],[-5,9])
  })
  light(192,50,93,'#ffc85e42')
  return (c,t)=>{
    if(n!==3&&n!==4)return
    for(let j=0;j<2;j++){
      c.save();c.globalAlpha=.27
      c.beginPath();c.lineWidth=2;c.strokeStyle=vanilla
      const dx=(n===3?117:115)+12*j
      c.moveTo(dx,80)
      c.bezierCurveTo(dx+Math.sin(t)*13,61,dx+4-Math.cos(t*2+j)*12,52,dx+7,35+Math.sin(t+j)*5)
      c.stroke();c.restore()
    }
  }
}
export const recordParts=[record,table] as const
