import type {Animate} from './roomProps.ts'
import type {Brush} from './pixelRoom.ts'
import {sea,cream,coal,tau} from './pixelRoom.ts'
import {halo,oval,pen,random} from './isometric.ts'
import {moonJelly} from './nightScreen.ts'
import {bolt,lettering,memo,pencil,surface,tilt,vanilla} from './macroInk.ts'

// Use the same bells as the wide tank. They drift with the current even in
// close-up. On the fourth night a single phosphorescent grain marks the rail.
function pane(b:Brush,n:number):Animate{
  const {box,disc,wire,light,fade,shape,arc,spots}=b
  const dim=n===3
  fade(0,0,320,180,...dim?['#172650','#091536','#051327']:n===4?['#56e8ca','#1378aa','#161d50']:['#309ec5','#2353a2','#171d48'])
  for(let i=0;i<9;i++){
    const x=5+b.roll(385)
    shape(dim?'#95c9ef0e':'#b0faff1c',[x,0],[x+b.roll(54),0],[x-88,180],[x-111-b.roll(24),180])
  }
  spots(0,0,320,160,3100,['#032d5c39','#bce8ff2e'])
  for(let j=0;j<9;j++){
    const x=b.roll(335),y=10+b.roll(150)
    disc(x,y,7,7,'#a4ebff16')
    arc(x,y,6,6,3.48,5.12,1.2,'#d1f9ff5b')
  }
  if(!dim)light(81,0,120,'#6eeafb8f')
  for(let y=21;y<=152;y+=7)box(21,y,y%5?6:13,1,'#c1fffca8')
  if(n===1){
    box(19,81,276,1,'#e4fffdb2')
    box(19,83,276,1,'#a5f1ff5a')
    for(let x=0;x<24;x++)box(22+x*12,88,6,1,'#e4fffdb2')
    lettering(b,'1 mm',247,72,12,'#dcffff')
  }
  if(n===4){
    shape('#25547880',[108,3],[214,3],[172,61],[109,88],[82,76])
    wire('#f1fbc9',1,[6,106],[172,65],[310,45])
    wire('#9ffdfcc6',2,[5,109],[172,68],[310,47])
    light(151,68,66,'#bdfdffa8')
  }
  for(const x of [-7,301]){
    box(x,0,26,180,coal);box(x+5,0,15,180,'#1e334f');box(x+6,0,2,180,'#6ba6b1')
    for(const y of [23,130])bolt(b,x+12,y,4)
  }
  if(dim){
    for(let j=0;j<97;j++){
      const x=b.roll(298)+10,y=138+b.roll(9)
      disc(x,y,b.roll(9)+1,b.roll(3)+1,['#11142c','#222943','#354062'][j%3])
    }
    for(let j=0;j<4;j++)b.ring(143,137,2+j*3,.7,'#f6db7327')
  }
  fade(0,146,320,34,'#537e92','#2c4060','#151329')
  box(0,148,320,2,'#0b294b');box(0,151,320,1,'#78b0bf')
  for(let j=0;j<5;j++)bolt(b,22+j*69,164)
  return (c,t)=>{
    c.save();c.beginPath();c.rect(19,0,282,146);c.clip()
    const r=random(713)
    for(let j=0;j<36;j++){
      const x=20+281*r(),y=145-((r()*180+t*(3+r()*3))%148)
      oval(c,[x+3*Math.sin(t*.65+j),y],1,1,dim?'#79d6ee35':'#a4f0ffb7')
    }
    c.globalAlpha=dim?.13:.59
    for(let j=0;j<5;j++){
      const x=j%2?48:243
      moonJelly(c,x+9*Math.cos(t*.4+j)+j*5,6+j*27,12+4*Math.sin(j),j+4,t)
    }
    c.globalAlpha=dim?.19:1
    const x=151+7*Math.sin(t*.35),y=n===1?82+4*Math.cos(t):n===0?104:68+6*Math.sin(t*.69)
    if(n===0){c.translate(x,y);c.rotate(Math.PI);moonJelly(c,0,0,49,0,t)}
    else moonJelly(c,x,y,n===2?45:60,n===2?2:5,t)
    c.restore()
    if(dim){
      halo(c,[143,137],26+7*Math.cos(t*2),'#daffa075')
      oval(c,[143,137],2.3,1.5,'#f4ffb1')
    }else if(n===4){
      const u=160+80*Math.sin(t*.81)
      halo(c,[u,u<172?65+(172-u)*.25:65-(u-172)*.145],18,'#f9fff595')
    }
  }
}

function record(b:Brush,n:number):Animate{
  const {box,wire,frame,light,script,disc,arc}=b
  surface(b,true,true)
  for(let j=0;j<55;j++)box(0,b.roll(180),b.roll(320),1,'#70e1f22e')
  tilt(b,60,2,6,()=>{
    frame(-8,0,209,191,'#274660','#142341')
    memo(b,-1,8,189,182,'#c1cfcc');memo(b,2,5,191,188,'#d2dfd3')
    lettering(b,'观察记录',17,22,12,'#265171')
    box(15,34,165,2,'#478788')
    for(let j=0;j<5;j++){
      const y=39+j*21
      box(14,y+16,166,1,'#537d897c')
      script(20,y+4,23,2,'#405f72');script(55,y+5,31,2,'#405f72')
      if(j<3)wire('#367872',1.6,[147,y+6],[150,y+9],[157,y+2])
    }
    for(const x of [12,48,94,178])box(x,35,1,105,'#50899e9e')
    frame(72,-6,52,20,'#627b85','#132742')
    box(77,-4,42,3,'#b6ccc2');box(77,9,42,1,vanilla)
    if(n===0){
      lettering(b,'记录员',17,46,10);lettering(b,'见证人',55,46,10)
      b.shape('#c9665b',[110,113],[114,103],[127,94],[140,92],[151,102],[155,112])
      arc(132,113,23,20,Math.PI,tau,2,'#632f3b')
      wire(coal,1.6,[133,96],[132,125],[127,132],[122,128])
      arc(132,113,9,20,Math.PI,tau,1.4,cream)
    }else if(n===1){
      tilt(b,51,39,-14,()=>{
        memo(b,-6,8,128,81,'#eedb95')
        lettering(b,'姜茶',5,22,13)
        lettering(b,'三片姜，糖随手',6,42,12)
        lettering(b,'水到线下',6,62,12)
        for(let i=0;i<3;i++){disc(85+i*8,72,7,11,'#975c47');disc(85+i*8,70,6,11,'#f5c761')}
        box(31,4,36,11,'#e8a667a8')
      })
    }else if(n===2){
      lettering(b,'确认缺失',67,88,14)
      wire('#205080',2,[63,95],[132,82])
      lettering(b,'找到的地方',100,108,14,'#205080')
    }else if(n===3){
      for(let i=0;i<11;i++){
        const x=53+9*i,y=92+4*Math.sin(i*9)
        wire('#9faaa2',2,[x,y],[x+3,y+5],[x+11,y-7])
        wire('#f4ffe2',1,[x+1,y],[x+4,y+5],[x+12,y-7])
      }
    }else{
      lettering(b,'同意放行',109,87,12,'#265069')
      lettering(b,'也同意下班',106,108,12,'#265069')
      b.ring(156,119,21,1.6,'#bc4e4995');b.ring(156,119,17,.85,'#bc4e4995')
    }
  })
  pencil(b,197,151,-31,'#1d6d92',121)
  for(let i=0;i<5;i++)disc(276+b.roll(26),68+b.roll(16),2,2,'#9adff7a3')
  disc(12,118,31,38,coal);disc(9,116,30,31,'#b3e6dc');disc(9,116,27,27,'#7c453a');disc(11,114,23,22,'#ac6b41')
  for(let j=0;j<3;j++)disc(8+j*8,116+j*3,6,9,'#e0a14d')
  light(60,38,98,'#8dfff546')
  return (c,t)=>{
    for(let j=0;j<3;j++)pen(c,[[13+j*5,101],[11+Math.cos(t*1.5+j)*6+j*6,85],[10+j*5,68],[10+j*5+5*Math.sin(t*1.6+j),54]],cream+'66',1.4)
    halo(c,[124+34*Math.cos(t*.42),80],65,sea+'2b')
  }
}
export const glassParts=[pane,record] as const
