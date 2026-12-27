import {W,coal,cream,brass,sea,wood,cup,pot,steam,tau} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import {blade} from './floraProps.ts'
import {dot,oval,halo,pen,gradient} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'

export type Animate=(c:Ink,t:number)=>void
function glass(b:Brush,x:number,y:number,w:number,h:number,step:number){
  const {box,shape,frame,spots}=b
  for(let i=x;i<x+w;i+=step){
    frame(i-3,y,6,h,'#31354b','#1c1b34')
    box(i-3,y+1,1,h-1,'#e8ae858c')
    if(i<x+w-18){
      shape('#cdefff11',[i+4,y+1],[i+44,y+1],[i+4,y+h])
      shape('#cdefff0f',[i+48,y+1],[i+55,y+1],[i+4,y+h+1],[i+4,y+h-6])
    }
  }
  frame(x-5,y+h,w+11,8,'#665065','#31344e')
  spots(x,y,w,h,240,['#ffe6a62b','#d8ffff35'])
}
function page(b:Brush,x:number,y:number,tone:string,w=46,h=26){
  const {box,script}=b
  box(x+3,y+3,w,h,'#12091d66')
  box(x,y,w,h,tone);box(x+3,y+3,w*.33,2,'#b26258')
  script(x+3,y+7,w-6,Math.floor((h-8)/3),'#56506397')
}
function deck(b:Brush,x:number,y:number){
  const {box,fade,frame,screw,disc,ring,script}=b
  frame(x,y,133,93,'#1f223a','#783e42')
  fade(x+6,y+3,121,85,'#988392','#55546d','#282941','#131932')
  box(x+5,y+4,123,1,'#ffdab4');box(x+1,y+3,2,83,'#ae5f49')
  for(let i=0;i<2;i++){
    const a=x+35+i*63
    disc(a+1,y+31,26,26,'#24193594')
    ring(a,y+29,24,3,'#cca789')
    disc(a,y+29,23,23,'#211930')
    ring(a,y+29,21,2,'#956e63')
    ring(a,y+29,18,1,'#63435a')
    disc(a,y+29,11,11,'#ac8b82')
    disc(a,y+29,6,6,coal);disc(a,y+29,3,3,'#ddae89')
    frame(a-22,y+56,31,13,'#f5b36f','#29263c')
    for(let j=0;j<9;j++)box(a-18+j*3,y+59,1,j%4===0?3:1,'#723640')
    for(const v of [-23,22])screw(a+v,y+80)
    for(let j=0;j<3;j++){
      disc(a+16,y+60+j*7,3,3,coal)
      disc(a+16,y+59+j*7,2,2,'#a97f76')
    }
    box(a-11,y+73,14,2,'#83829a')
    script(a-9,y+77,22,1,'#ffcf87')
  }
  for(let j=0;j<7;j++){
    box(x+30+j*10,y+81,8,5,'#0b1322');box(x+30+j*10,y+80,8,4,j===0?'#ee6b55':'#ad9089')
  }
}
export function radio(b:Brush,part:number,alt:boolean):Animate{
  const {box,shape,fade,light,lamp,frame,screw,wire,disc,spots,roll,script}=b
  glass(b,28,-2,357,125,89)
  frame(37,-4,340,15,coal,'#2b2b40')
  frame(0,-8,48,170,'#302036','#161931')
  frame(338,-3,92,175,'#36283f','#1f213d')
  for(let j=0;j<2;j++)for(let i=0;i<6;i++){
    const x=j?344+13*i:i*8
    box(x,0,j?11:6,166,i%2?'#281e35':'#32223a')
    box(x,0,1,166,'#9d615245')
  }
  for(let j=0;j<4;j++)box(46,10+j*5,291,3,'#15132999')
  lamp(171,32,.82,'#67424d')
  const off=part===3
  frame(295,15,83,23,off?'#2d2334':'#591d3c','#211d33')
  // Five-segment red "ON AIR" stencil. No reliance on installed fonts.
  const label=['111 1001  000  010 1 110','101 1101  000  101 1 101','101 1011  000  111 1 110','101 1001  000  101 1 101','111 1001  000  101 1 101']
  label.forEach((s,j)=>[...s].forEach((v,i)=>{if(v==='1')box(302+2.85*i,20+j*2.5,3,2.5,off?'#875562':'#ff9474')}))
  if(!off)light(337,28,50,'#fb425347')
  for(let i=0;i<12;i++){
    const h=20+roll(18),x=351+5*i
    box(x,92-h,5,h,['#51394b','#b46253','#968380','#41506f'][i%4])
    box(x,94-h,4,2,'#f7ce9477');box(x,86,4,1,coal)
  }
  frame(339,92,84,6,coal,'#824548')
  frame(324,105,84,52,'#10162e','#80434d')
  for(let a=0;a<2;a++){
    disc(347+a*34,130,14,14,'#33314b');disc(347+a*34,130,6,6,coal)
  }
  spots(329,110,73,42,230,['#ffc68025'])
  box(0,131,W,28,coal)
  wood(b,160,true)
  // Console body, recessed inputs and the diagonal loom behind it.
  for(let j=0;j<4;j++)wire(j%2?coal:'#50374a',2,[74+j*5,144],[134+j*3,171],[198+j*11,149],[223+j*4,168])
  disc(90,165,86,10,'#150c29ae')
  deck(b,17,73)
  pot(b,13,168,12)
  frame(165,104,80,48,'#14192b','#41344b')
  fade(170,109,70,31,'#162639','#1c3d4a')
  for(let i=0;i<=7;i++)box(170+i*10,109,1,31,'#8ae8da1b')
  for(let j=0;j<=3;j++)box(170,109+j*10,70,1,'#8ae8da1b')
  for(let k=0;k<5;k++)box(173+k*9,144,5,2,k===part?sea:'#665776')
  frame(199,151,9,10,coal,'#4f3a50')
  shape(coal,[98,224],[143,158],[311,158],[354,224],[354,231],[98,231])
  shape('#ae5549',[97,222],[142,157],[309,157],[356,222])
  shape(gradient(b.c,157,66,'#54475c','#252542'),[105,223],[146,157],[304,157],[347,223])
  for(let j=0;j<14;j++){
    const top=152+j*11.2,lower=119+j*16.5
    wire('#0c1429',3,[top,178],[lower,212])
    const dy=roll(29),left=top+(lower-top)*dy/34
    box(left-5,177+dy,10,7,coal);box(left-4,177+dy,8,4,j===4?'#ec7962':'#cdb0a0')
    box(left-4,178+dy,8,1,'#fdd5ad')
    disc(top,162,3,3,coal);disc(top,161,2,2,'#98828a')
    box(top-4,168,6,3,[cream,'#ee6f61',sea,'#736681'][j%4])
    box(lower-5,215,11,4,j===part?'#f58e69':'#8a7980')
    screw(top,174,.7)
  }
  // Suspended broadcast microphone and flexible cable.
  wire('#0e1526',6,[384,156],[390,81],[290,55],[283,73])
  wire('#96817e',2,[384,151],[390,81],[290,55],[283,72])
  wire('#0f1626',3,[379,142],[383,84],[288,61])
  wire(coal,2,[283,74],[282,58],[329,96],[370,99],[390,84])
  disc(389,82,7,7,coal);screw(389,82,3)
  frame(271,72,23,45,'#151b32','#836465')
  for(let k=0;k<9;k++)box(273,75+k*3,19,1,'#c8ac99')
  box(274,75,5,26,'#f3ab7448');box(278,107,8,4,brass)
  wire(coal,3,[267,95],[267,114],[278,123],[293,122],[300,113],[300,95])
  disc(265,95,4,4,'#ab7f71');disc(300,95,4,4,'#ab7f71')
  light(260,94,46,'#ff9a5435')
  page(b,33,186,'#e3bc8f',59,29);wire('#43203a',3,[49,219],[94,196]);wire(cream,1,[82,202],[94,196])
  for(let j=0;j<part;j++){
    const x=346+17*(j%3),y=39+17*Math.floor(j/3)
    page(b,x,y,alt?'#f1b583':'#80aea8',15,12)
  }
  cup(b,370,186,alt?'#409497':'#bd584a')
  frame(343,202,56,30,'#231d31','#452d43')
  script(349,207,43,2,'#d68d68')
  for(let j=0;j<5;j++)box(350+j*9,216,7,6,part===4&&j===4?cream:'#bc7064')
  light(144,134,124,'#ff96533a');light(221,138,74,'#79ffe232')
  return (c,t)=>{
    if(!off)halo(c,[330,25],47,'#ff4c3f36')
    for(let i=0;i<2;i++){
      const x=52+i*63
      for(let k=0;k<3;k++){
        const a=(off?1.7:t)*(i?1.3:1.6)+tau*k/3
        pen(c,[[x+Math.cos(a)*9,102+Math.sin(a)*9],[x+Math.cos(a)*23,102+Math.sin(a)*23]],'#c89980',5)
      }
      pen(c,[[x-6,140],[x-7+(off?-4:7*Math.sin(t*4+i)),133]],'#8a2737',1.2)
    }
    const plot:Point[]=[]
    for(let i=0;i<69;i++)plot.push([170+i,124+(off?.12:1)*Math.cos(i*1.65+t*4)*(2+9*Math.sin(.095*i+t*3)**8)])
    pen(c,plot,'#9dffdc',1)
    for(let j=0;j<3;j++)dot(c,251+j*4,151,2,off?-2:-Math.round(7+Math.sin(t*7+j)*5),sea)
    steam(c,370,166,t)
  }
}

function spanner(b:Brush,x:number,y:number,h:number,col:string){
  const {box,arc,ring}=b
  box(x-3,y+1,6,h,'#130f26bb')
  box(x-2,y,4,h,col);box(x-2,y,1,h,'#f6dec384')
  ring(x,y+h,3,2,col)
  arc(x,y-1,4,4,-.7,3.8,2,col);box(x-2,y+4,4,.36*h,'#22243d9c')
}
function rim(b:Brush,x:number,y:number,r:number){
  const {ring,disc,wire,arc}=b
  disc(x,y+r+3,r*1.28,4,'#0e0e26aa')
  for(let i=0;i<28;i++){
    const a=tau*i/28,da=a+(i%2?.75:-.75)
    wire(i%3?'#b0b2bda6':'#ffdab4af',.7,[x+Math.cos(da)*4,y+Math.sin(da)*4],[x+Math.cos(a)*(r-3),y+Math.sin(a)*(r-3)])
  }
  ring(x,y,r,7,'#11162c');ring(x,y,r-3,1.5,'#c2aa9b')
  arc(x,y,r+3,r+3,3.12,5.6,1.1,'#ffc68c')
  for(const a of [.25,3.4])arc(x,y,r-6,r-6,a,a+.29,3,brass)
  disc(x,y,6,6,coal);disc(x,y,3,3,'#aa9292')
}
function roadster(b:Brush,x:number,y:number){
  const {box,wire,disc,arc,shape,ring,light}=b
  const rear:Point=[x,y],front:Point=[x+150,y],crank:Point=[x+69,y+5],seat:Point=[x+49,y-51],head:Point=[x+127,y-62],neck:Point=[x+132,y-46]
  rim(b,...rear,44);rim(b,...front,44)
  const tubes=(color:string,w:number)=>{
    wire(color,w,rear,seat,head,neck,front);wire(color,w,seat,crank,neck)
    wire(color,w,rear,crank);wire(color,w,seat,[x+44,y-68])
  }
  wire(coal,4,head,[x+121,y-78],[x+138,y-82])
  wire('#ffbd76',1.5,head,[x+121,y-78],[x+138,y-82])
  arc(x+136,y-73,11,10,-1.7,1.5,6,coal)
  arc(x+136,y-73,11,10,-1.7,1.5,3,'#945447')
  wire(coal,1.5,[x+143,y-76],[x+152,y-69],[x+148,y-55],neck)
  tubes(coal,7);tubes('#e35a36',4)
  wire('#ffcb73',1.7,[x,y-2],[x+48,y-53],[x+127,y-64])
  wire('#ffb459',1.4,[x+69,y+3],[x+132,y-48],[x+150,y-2])
  wire(cream,3,[x+80,y-55],[x+103,y-58]);wire('#e35944',3,[x+85,y-56],[x+88,y-56])
  for(let j=0;j<3;j++)wire('#ffc568',1.6,[x+97+4*j,y-20-3*j],[x+100+4*j,y-17-3*j])
  shape(coal,[x+27,y-72],[x+55,y-72],[x+65,y-69],[x+65,y-66],[x+41,y-64],[x+27,y-66])
  box(x+28,y-72,25,3,'#ad5c43')
  box(x+28,y-72,21,1,cream)
  ring(...rear,7,2,'#ffcb8c');ring(...crank,11,3,'#cdc1ac')
  for(let j=0;j<2;j++)wire('#211e36',2,[x,y-8+16*j],[x+70,y-7+23*j])
  disc(...crank,8,8,coal);disc(...crank,3,3,'#e8a767')
  wire('#130d21',3,[x+55,y-10],[x+83,y+21])
  box(x+76,y+20,16,5,coal);box(x+80,y+21,7,2,brass)
  box(x+49,y-11,17,4,coal)
  wire(coal,3,[x+68,y+6],[x+53,y+48],[x+48,y+48])
  wire('#aba495',1,[x+68,y+6],[x+53,y+48])
  box(x+128,y-60,11,7,coal);disc(x+139,y-57,3,5,'#ffdd94')
  light(x+142,y-56,18,'#ffb347aa')
  box(x+28,y-40,12,7,'#245c6c');box(x+30,y-39,8,2,sea)
}
export function lake(b:Brush,part:number,alt:boolean):Animate{
  const {box,fade,shape,light,lamp,frame,ring,disc,spots,roll,wire,arc}=b
  fade(0,139,W,45,'#67415b','#4c344f')
  for(let j=0;j<5;j++){
    box(0,118+j*6,W,2,j===0?'#282137':'#312e4a')
  }
  for(let i=0;i<16;i++)box(i*22,118,2,22,coal)
  frame(4,-4,32,198,'#322a43','#482636')
  frame(294,-10,144,198,'#281f37','#181931')
  box(292,0,2,174,'#f8b774')
  for(let j=0;j<5;j++){box(0,j*4,300,4,j===4?'#0c1229':'#29243e');box(0,j*4,300,1,'#67515b')}
  for(let j=0;j<13;j++){
    const x=j*23
    shape(j%2?'#c35d42':'#ffcd85',[x,0],[x+23,0],[x+23,17],[x+18,22],[x+4,22],[x,18])
    box(x+1,2,21,2,'#501d332b')
  }
  for(let j=0;j<3;j++){
    ring(23+j*4,43,31,6,'#0e1527')
    arc(23+j*4,43,34,34,0,1.4,1,'#f99661')
  }
  wire('#352335',2,[51,0],[111,28],[192,40],[267,31],[324,6])
  frame(303,10,106,93,'#694341','#49354a')
  for(let i=0;i<19;i++)for(let j=0;j<16;j++)box(309+i*5,15+j*5,1,1,'#26182b')
  for(let j=0;j<5;j++)spanner(b,314+13*j,25,41-j*5,j===part?cream:'#aba9a8')
  for(let j=0;j<4;j++){
    const x=375+8*j
    box(x,22,2,34-j*2,'#b89c96')
    box(x-2,20,6,16,['#e26845','#242942','#72b7ad','#f2b869'][j]);box(x-1,21,1,12,cream)
  }
  for(let j=0;j<7;j++){
    const x=310+j*14,h=13+roll(10)
    box(x,94-h,11,h,'#303045')
    box(x,96-h,10,h/2,j%2?'#b44939':'#21747c');box(x+2,92-h,6,3,cream)
    box(x+1,99-h,8,3,'#ffd6a5')
  }
  frame(288,94,137,9,'#6f4642','#311e30')
  frame(290,145,139,53,'#211933','#b04a40')
  for(let j=0;j<3;j++){
    frame(297,149+j*15,110,12,'#ad433b','#70293a')
    box(324,152+j*15,56,4,'#272445');box(325,152+j*15,54,1,'#dea482')
  }
  fade(290,104,126,37,'#30243b','#68404a')
  lamp(339,16,.48,'#233952')
  for(let j=0;j<3;j++)spanner(b,352+j*14,115,19,'#d99460')
  wood(b,186,false)
  for(let j=0;j<3;j++){
    const x=9+roll(24),y=165+roll(25)
    pot(b,x,y,11+j*2,j%2===0)
  }
  for(let j=0;j<12;j++){
    const x=45+roll(243)
    shape('#ffc7572d',[x,186],[x+16,186],[x-25,231],[x-36,231])
  }
  light(155,144,98,'#ffbf6c36')
  roadster(b,93,156)
  disc(354,218,62,6,'#150f2c99')
  // Vented helmet, bottles, and a hand-written race number.
  disc(361,195,28,22,coal);disc(361,193,27,21,alt?'#3e9094':'#e36a37')
  arc(361,195,23,18,3.5,5,2,'#ffe18c')
  for(let j=0;j<4;j++)wire(coal,3,[342+j*9,185],[350+j*9,182])
  box(329,197,62,7,coal);box(336,197,52,1,'#f3a463')
  wire(coal,3,[343,202],[357,215],[380,203])
  frame(296,193,31,22,'#f7d59d','#a5593d');ring(310,204,6,2,'#783f42')
  box(391,171,13,37,'#172c47');box(390,181,15,17,'#9f4536')
  box(394,169,7,4,coal);box(392,183,11,3,cream)
  spots(0,187,W,41,55,['#ffe8ab5d','#ff965741'],3)
  return (c,t)=>{
    for(let j=0;j<13;j++){
      const x=j*19+62,y=Math.floor(44-((x-190)**2)/820)
      dot(c,x,y-6,2,4,coal);oval(c,[x+1,y],2,3,j%3?cream:'#fff8df')
      halo(c,[x+1,y],11+Math.sin(t*2+j),j%3?'#ffa437af':'#ffbf4ca1')
    }
    for(let j=0;j<3;j++){
      const x=126+j*62+Math.sin(t*.6+j)*8,y=201+j*6
      dot(c,x,y,18,1,'#f7b2797f')
    }
  }
}

function vinyl(b:Brush,x:number,y:number,r:number,label:string){
  const {disc,ring,arc}=b
  disc(x,y,r,r,coal)
  for(let i=.38*r;i<r;i+=2)ring(x,y,i,1,i%2?'#2b2a48':'#3e3650')
  for(let i=.44*r;i<r-1;i+=2){
    arc(x,y,i,i,3.3,3.9,1,'#fdb38047')
    arc(x,y,i,i,.4,.8,1,'#e78a8057')
  }
  disc(x,y,r*.35,r*.35,label)
  disc(x,y,1,1,coal)
}
function recordShelf(b:Brush,x:number,y:number,rows:number){
  const {box,frame,roll,light,disc,script}=b
  frame(x,y,117,rows*45+4,'#1d192c','#643742')
  const shades=['#f1b377','#7d4a53','#da6756','#396275','#ea9273','#95474c','#885260','#3c394b']
  for(let j=0;j<rows;j++){
    const a=y+5+j*45,side=(j%2)*67
    for(let i=7;i<108;){
      const w=roll(3)+2,h=roll(10)+28
      const p=x+i
      box(p,a+37-h,w,h,shades[roll(shades.length)])
      box(p,a+39-h,w-1,1,'#ffe2b881');box(p,a+32,w-1,2,'#110e2b7f')
      if(w===4)script(p+1,a+18,3,3,cream)
      i+=w+roll(2)
    }
    frame(x+side+7,a+2,35,34,shades[roll(5)],'#ffe4bc')
    const left=x+side
    if(j%2===0){
      disc(left+23,a+16,9,9,'#ffdb8b')
      box(left+9,a+18,30,13,'#25394d')
      for(let i=0;i<4;i++)box(left+15+i*2,a+18+3*i,14-3*i,1,'#f7aa76')
    }else vinyl(b,left+24,a+19,14,'#f28365')
    box(x+2,a+37,113,4,'#703c43');box(x+3,a+37,111,1,'#e7a374')
    light(x+58,a+4,48,'#ff9d5c3c')
  }
}
function turntable(b:Brush,x:number,y:number){
  const {box,disc,wire,shape,arc,frame,screw}=b
  shape(coal,[x-84,y+16],[x+104,y+16],[x+105,y+34],[x-85,y+34])
  frame(x-82,y+18,184,15,'#a6523b','#63313c')
  shape('#e49b60',[x-70,y-29],[x+86,y-29],[x+105,y+20],[x-85,y+20])
  shape('#583748',[x-66,y-27],[x+84,y-27],[x+99,y+16],[x-80,y+16])
  frame(x+68,y+2,18,10,'#c39167','#402436')
  disc(x,y,64,15,'#20152c');disc(x,y-2,64,15,'#cab29c');disc(x,y-5,64,15,coal)
  for(let i=19;i<62;i+=3){
    arc(x,y-5,i,i*.23,2.5,5,1,'#454057')
    arc(x,y-5,i,i*.23,0,.9,1,'#4f435b')
  }
  disc(x,y-5,18,5,'#df6348');disc(x,y-5,6,2,'#ffcd89')
  box(x,y-10,2,5,'#dee9db')
  disc(x+67,y-17,9,4,coal);disc(x+67,y-23,7,5,'#a68976')
  wire(coal,5,[x+67,y-20],[x+51,y+2],[x+33,y+7])
  wire('#f3cf9d',2,[x+67,y-22],[x+49,y],[x+33,y+5])
  box(x+28,y+4,12,4,coal);box(x+28,y+4,8,2,'#ff9e50')
  screw(x-73,y+11,2);box(x-64,y+9,9,4,brass)
  box(x-69,y+24,37,3,'#682d35')
}

export function shop(b:Brush,part:number,alt:boolean):Animate{
  const {box,fade,frame,disc,ring,light,lamp,wire,script,arc,shape}=b
  glass(b,161,-1,237,125,79)
  for(let j=0;j<14;j++){
    box(158,j*3,249,2,'#44243c97')
    box(158,j*3,249,1,'#bd73645c')
  }
  box(0,123,W,58,'#2b1d35')
  for(let j=0;j<14;j++)frame(152+18*j,136,16,32,'#583240','#38253c')
  frame(-2,-3,172,172,'#39233d','#723e46')
  recordShelf(b,-7,-5,4)
  frame(113,-4,56,180,'#1c172e','#a0664c')
  for(let j=0;j<3;j++){
    vinyl(b,142,25+j*52,23,[brass,'#c55652',sea][j])
    box(131,49+52*j,22,2,'#eeaa76')
  }
  lamp(205,46,1.26,'#b54f3b')
  lamp(363,39,.8,'#3c6570')
  box(168,124,231,4,'#593342');box(168,124,227,1,'#ffb76f')
  light(212,111,80,'#ffb3665f')
  frame(112,112,119,51,'#392d43','#925747')
  fade(117,115,109,42,'#c08265','#67434e')
  frame(119,118,104,17,'#132637','#4e3442')
  for(let i=0;i<42;i++)box(123+i*2.3,121,1,i%4?2:6,'#f7b87e')
  box(188,120,1,12,'#ff886a')
  script(129,129,49,1,'#9de2c9b0')
  for(let j=0;j<7;j++){
    const x=129+j*14
    disc(x,147,6,6,coal);disc(x,145,5,5,j%3?'#bc8b70':'#eee0be')
    box(x,141,1,4,coal)
  }
  for(let j=0;j<2;j++){
    const x=j?321:35
    frame(x,82,55,96,'#16172b','#82474b')
    for(let i=0;i<2;i++){
      const y=103+i*42,r=i?20:12
      ring(x+27,y,r+1,3,'#e3a86d');ring(x+27,y,r-2,3,'#654654')
      disc(x+27,y,r-6,r-6,'#2f263b');disc(x+27,y,6,6,coal)
      arc(x+27,y,6,6,3,5,.8,brass)
    }
  }
  // Four wooden chair rails, including the free chair with its hand-lettered tag.
  wire('#2e162a',6,[272,167],[262,104],[305,104],[297,166])
  for(let j=0;j<4;j++)wire('#934744',3,[268+10*j,104],[275+6*j,155])
  box(258,99,52,9,'#5a2a33');box(260,99,48,2,'#c47a54')
  wire(cream,1,[289,103],[294,114],[302,102])
  page(b,286,114,'#ffc981',18,14)
  pot(b,389,165,16,true);pot(b,17,156,13)
  wood(b,159,true)
  turntable(b,146,172)
  page(b,284,189,'#cc8c62',96,44)
  page(b,278,185,'#f4cf8c',83,41)
  wire(coal,2,[318,221],[363,197]);wire(cream,1,[354,201],[363,197])
  light(195,121,94,'#ffb25263')
  disc(278,173,19,4,'#391d34');disc(277,171,18,4,'#fae1b6')
  disc(277,171,16,3,'#bc6951')
  cup(b,277,171,'#ffc184')
  if(part===1){
    for(let i=0;i<5;i++)wire(i%2?'#afb85b':'#97d083',2,[274+i*2,155],[269+i*7,135],[270+i*9,128])
  }else if(part>=3)cup(b,318,171,'#92cbb3')
  frame(20,192,54,34,alt?'#2e5a66':'#cd6352','#ecbc80')
  vinyl(b,44,209,15,cream)
  shape('#19152c',[76,213],[112,209],[133,221],[113,226],[76,224])
  script(87,216,26,2,cream)
  light(87,171,105,'#e55d3337')
  return (c,t)=>{
    const a=t*tau*5/9
    dot(c,146+Math.cos(a)*12,167+Math.sin(a)*3,3,1,cream)
    for(let i=0;i<8;i++)dot(c,195+i*3,131,2,-(1+Math.round(Math.abs(Math.sin(i*.7+t*2)*5))),i%3?sea:brass)
    if(part!==1)steam(c,277,151,t)
    if(part>=3)steam(c,318,151,t+1)
    halo(c,[361,71],42,'#ffac6745')
  }
}

function bloom(b:Brush,x:number,y:number,r:number,pink:boolean){
  const {disc,light}=b
  for(let j=0;j<6;j++){
    const a=tau*j/6
    disc(x+r*Math.cos(a),y+r*Math.sin(a),r*.8,r*.9,pink?'#ef8f88':'#fff1bf')
  }
  disc(x,y,r,r,'#f1a844')
  light(x,y,6,'#ffda5a65')
}
function fern(b:Brush,x:number,y:number,w:number,h:number,tone:string){
  const {wire,shape}=b
  let last:Point=[x,y]
  for(let i=1;i<=15;i++){
    const t=i/15,a=x+t*w,d=y-Math.sin(2*t)*h+Math.abs(w)*t*.4
    wire('#8fa775',1,last,[a,d]);last=[a,d]
    const size=(1.15-t)*h*.37
    for(const j of [-1,1]){
      const s=j*size
      shape(j<0?tone:'#52886f',[a,d],[a+s*.67,d-size*.53],[a+s,d-size*1.1],[a+.38*s,d-size*.56])
    }
  }
}
export function garden(b:Brush,part:number,alt:boolean):Animate{
  const {box,wire,shape,roll,spots,light,disc,arc,frame,lamp,script}=b
  for(let j=0;j<5;j++){
    arc(215,136-j*9,199-j*28,161-j*17,3.1,6.31,5,'#163346')
    arc(217,136-j*9,199-j*28,161-j*17,3.1,6.31,1,'#9cbaaa')
  }
  for(let i=0;i<7;i++){
    const x=9+66*i
    wire('#193444',4,[213,80],[x,-35])
    wire('#759799',1,[214,80],[x+2,-35])
  }
  box(0,74,W,10,'#20374a');box(0,77,W,2,'#9bb49b')
  glass(b,0,81,W,69,52)
  for(let j=0;j<50;j++){
    const x=roll(W),y=145
    fern(b,x,y,-30+roll(60),10+roll(49),j%2?'#388175':'#226366')
  }
  for(let i=0;i<4;i++){
    const x=[28,138,332,390][i],y=27+roll(23)
    wire('#15283a',1,[x-10,0],[x-14,y],[x+13,y],[x+9,0])
    pot(b,x,y+8,12,i%2===0)
    for(let j=0;j<6;j++){
      const l=x-12+roll(26)
      for(let q=0;q<5+roll(6);q++)disc(l+2*Math.sin(q),y+q*4,3,4,['#193a47','#167064','#4c9966','#87ba6e'][roll(4)])
    }
  }
  box(0,154,W,80,'#324445')
  for(let i=0;i<9;i++)wire('#9d805972',1,[176+i*7,150],[-78+i*72,234])
  lamp(213,28,.94,'#22615a')
  light(224,66,123,'#fafebd77')
  for(let j=0;j<3;j++){
    const x=[65,99,10][j]
    fern(b,x,173,-20+roll(43),50+roll(50),'#7f9451')
  }
  for(let j=0;j<2;j++){
    const x=7+j*143
    frame(x,50,7,147,'#7b5145','#282941')
    for(let i=0;i<7;i++)box(x+3,59+i*19,1,2,cream)
  }
  for(let j=0;j<2;j++){
    const y=103+j*53
    frame(0,y,167,8,'#9e5b41','#393441')
    for(let k=0;k<4;k++){
      const x=23+k*36
      if((j===1&&k===3)||(j===0&&k===0))continue
      pot(b,x,y-1,9+roll(4),true,j%2?'#cd7444':'#966059')
      if(k%2===0){
        for(let i=0;i<3;i++)bloom(b,x-12+roll(24),y-31-roll(14),2+roll(2),i%2===0)
      }
      box(x+5,y-14,7,8,'#ebd299')
    }
  }
  // The last clay pot starts empty. Its tiny leaves break the soil in night five.
  shape('#a54f39',[110,141],[146,141],[142,155],[114,155])
  box(109,138,38,4,'#e38857');disc(128,138,17,2,'#533345')
  box(122,143,12,8,'#ffcb88');script(124,144,7,2,'#983f3b')
  if(part===4){
    wire('#bde85f',1,[128,138],[127,125])
    disc(123,128,4,2,'#d5ed67');disc(132,124,5,2,'#bcdf76');light(128,129,13,'#fcff6b7d')
  }
  for(const x of [305,386]){
    wire('#482e35',9,[x+(x===305?29:-29),59],[x,197])
    wire('#d99862',2,[x+(x===305?26:-32),59],[x-2,196])
  }
  frame(271,66,113,90,'#d5a878','#7a4b3b')
  box(277,71,101,79,'#f6dca6');box(319,62,16,12,coal);box(322,63,10,4,'#969180')
  if(part<2){
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const x=283+23*i,y=77+33*j
      frame(x,y,18,24,'#f9dc9f','#be7954')
      if(i+j<4)pot(b,x+9,y+20,4,false)
    }
  }else{
    for(let j=0;j<31;j++)box(280+roll(83),83+roll(51),4+roll(13),3+roll(5),j%2?'#afd18b':'#dc9672')
    wire('#649ba0',5,[278,114],[296,106],[314,109],[331,124],[350,117],[377,110])
    wire('#41816c',1,[278,99],[338,80],[351,124],[368,133],[376,131])
    wire('#bd4b40',2,[280,131],[299,120],[311,91],[326,92],[349,99],[365,90],[375,101])
    script(282,76,16,1,'#824855');script(345,140,24,2,'#824855')
    for(let j=0;j<5;j++)bloom(b,[299,311,327,349,365][j],[120,91,92,99,90][j],2,true)
  }
  frame(265,154,122,7,'#ab6641','#453139')
  for(let i=0;i<19;i++)fern(b,411,160,-roll(47),20+roll(50),'#334e51')
  for(let i=0;i<3;i++)pot(b,175+i*38,156,11,i%2===0)
  wood(b,181,true)
  for(let i=0;i<7;i++)blade(b,-4+roll(36),245,12+roll(11),53+roll(43),-20+16*i,i===4)
  for(let i=0;i<15;i++)bloom(b,roll(71),160+roll(60),2+roll(3),i%3===0)
  page(b,177,193,'#f9c988',88,36)
  wire('#8d2833',3,[224,223],[274,189])
  if(alt)wire('#f7e0ad',2,[224,220],[248,204])
  frame(283,184,13,29,'#ac6949','#5d4341')
  cup(b,321,202,'#568377')
  pot(b,126,204,15,true)
  for(let i=0;i<9;i++)bloom(b,124+roll(41)-21,161+roll(15),2,i%2===0)
  for(let j=0;j<8;j++)blade(b,399+roll(27),248,11+roll(12),56+roll(60),13-14*j,j===2||j===6)
  spots(0,0,W,124,220,['#fffef39f','#b6f1ed4f'])
  return (c,t)=>{
    for(let j=0;j<14;j++){
      const x=105+(j*74%184)+Math.cos(j+t)*11,y=107+(j*43%95)-Math.sin(t*.7+j)*6
      halo(c,[x,y],7,'#ffff797b')
      if(Math.sin(t*2+j*.8)>-.6)dot(c,x,y,1,2,'#fff99c')
    }
    steam(c,321,182,t)
  }
}
