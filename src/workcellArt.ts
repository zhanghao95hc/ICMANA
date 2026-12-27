import {panel,W,H,tau,coal,cream,sea,drawLayer} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import type {Ink,Point} from './isometric.ts'
import {dot,gradient,halo,pen,random} from './isometric.ts'
import type {Tool} from './workcell.ts'
import type {Site} from './venture.ts'

const steel='#63738a',shadow='#111c32',gold='#fdb05d',teal='#168c94'
const colors={bay:'#81eff3',river:'#ffad6a',reef:'#afa5ff',island:'#86e7c1'}
function cleanRoom(b:Brush,site:Site,tool:Tool){
  const tint=colors[site]
  const {c,box,shape,fade,wire,frame,light,spots,roll,script,screw}=b
  fade(0,0,W,H,'#102238','#436782','#182c48','#0b1628')
  for(let j=0;j<13;j++){
    const x=j*35
    shape(j%2?'#131f34':'#1b2d48',[x-12,0],[x+33,0],[253+(x-212)*.5,56],[240+(x-204)*.5,56])
    wire('#39526a',2,[x,0],[235+(x-190)*.45,57])
    if(j%3===1){
      shape('#dce8d9',[x-7,0],[x+7,0],[231+(x-183)*.54,52],[222+(x-190)*.54,52])
      light(x,10,48,tint+'80')
    }
  }
  for(let k=0;k<3;k++){
    const y=13+k*9
    box(0,y,W,7,coal);box(0,y+1,W,3,k===1?'#725449':'#455469');box(0,y+1,W,1,'#b5d6d6')
    for(let j=0;j<8;j++)box(j*51+17,y-1,4,9,steel)
  }
  for(let i=0;i<13;i++){
    const x=i*34-8
    frame(x,43,33,93,'#435b71','#26314b')
    fade(x+4,48,25,53,'#3e677e','#709197','#244260')
    spots(x+5,63,21,36,26,['#35516b8c','#08375193','#dad6b586'],4)
    box(x+3,108,27,3,'#15223c')
    for(let j=0;j<5;j++)box(x+6,115+j*3,21,1,'#172c42')
  }
  for(let x=5;x<W;x+=133){
    frame(x,9,9,140,'#406175','#293e57');box(x+3,14,2,98,'#6987a4');box(x+7,48,1,50,'#bddeea')
    box(x+10,49,21,3,tint)
  }
  fade(0,136,W,102,'#31516b','#102843','#204260')
  for(let j=0;j<15;j++)wire('#12223c',2,[96+j*17,136],[-230+j*67,H])
  for(let j=0;j<5;j++)box(0,137+j*j*6,W,1,'#bdeed027')
  // Inset power cabinet and push buttons.
  for(const x of [8,353]){
    frame(x,66,52,149,'#52647a','#111e33')
    fade(x+3,71,46,138,'#62768d','#3c5069','#152d46')
    frame(x+5,75,42,40,'#142438','#263345')
    for(let i=0;i<8;i++){
      box(x+11+i*4,85,1,24,'#486183')
      box(x+11+i*4,107,2,-roll(18)-3,tint)
    }
    script(x+12,80,24,1,tint)
    frame(x+6,123,40,18,coal,steel)
    for(let j=0;j<4;j++){
      b.disc(x+12+9*j,132,3,3,j%2?teal:'#fa8e63')
      box(x+11+9*j,131,2,1,cream)
    }
    for(let j=0;j<8;j++)box(x+10,156+j*3,30,1,coal)
    screw(x+9,190);screw(x+41,190)
  }
  if(tool!=='tape'){
    frame(63,15,285,143,'#1a344b','#142037')
    fade(68,20,275,130,'#35566b','#102b43','#103350')
    for(let x=70;x<344;x+=8)box(x,44,2,104,'#0d1a331e')
    for(let i=0;i<2;i++)frame(66+i*272,20,8,172,'#576982','#283a55')
    for(let i=0;i<5;i++)box(90,65+i*6,236,3,i%2?'#233850':'#365470')
    frame(72,19,264,23,'#42566e','#172438')
    box(86,26,240,5,'#c5eff6');box(86,32,240,1,tint)
    light(208,35,145,tint+'59')
    shape(gradient(c,32,120,tint+'31',tint+'00'),[86,32],[324,32],[343,142],[68,142])
  }
  box(0,214,W,20,'#0f1a32');box(0,215,W,2,'#52667c')
  for(let j=0;j<29;j++){
    const x=14*j
    shape('#aa6b42',[x,219],[x+6,219],[x-1,227],[x-7,227])
  }
}
function clip(n:number,lo:number,hi:number){return Math.max(lo,Math.min(hi,n))}
function ic(c:Ink,x:number,y:number,size=1){
  dot(c,x-12*size,y-7*size,25*size,17*size,'#081520')
  for(let i=0;i<6;i++){
    dot(c,x+(-9+4*i)*size,y-9*size,2*size,22*size,'#d69755')
    dot(c,x+(-9+4*i)*size,y+9*size,2*size,2*size,'#ffe188')
  }
  dot(c,x-12*size,y-7*size,25*size,16*size,'#202039')
  dot(c,x-11*size,y-7*size,24*size,1,'#747880')
  dot(c,x-7*size,y-5*size,15*size,9*size,'#695f63')
  dot(c,x-6*size,y-4*size,13*size,7*size,'#273957')
  dot(c,x-5*size,y-3*size,5*size,4*size,'#58a4a8')
  dot(c,x+2*size,y-3*size,4*size,4*size,'#7686ad')
  dot(c,x-10*size,y+5*size,2,2,cream)
}
function rail(b:Brush,x:number,y:number,w:number){
  const {frame,box,screw}=b
  frame(x,y,w,13,'#718296','#1d2d45')
  box(x+5,y+4,w-10,2,'#d3e2dd');box(x+5,y+9,w-10,2,'#32384e')
  for(let j=0;j<w-6;j+=16)screw(x+4+j,y+7)
}
function bins(b:Brush){
  const {frame,box,disc,light,c}=b
  rail(b,57,52,302)
  frame(68,47,19,23,'#627d94',shadow);b.screw(78,57,3)
  for(let i=0;i<2;i++){
    const x=63+i*185
    frame(x,120,105,86,'#10293f','#55718a')
    for(let j=0;j<3;j++)for(let k=0;k<3;k++){
      const a=x+8+j*31,y=127+k*24
      frame(a,y,28,22,'#1d3e4c',i?'#348a84':'#b67848')
      if(!(j===1&&k===1)&&(i===0||j+k<3))ic(c,a+14,y+9,.76)
    }
    box(x+4,115,96,3,i?sea:gold);light(x+50,116,57,i?'#12eeb541':'#ffb9574b')
  }
  frame(172,135,71,57,'#154350','#58617b')
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const x=179+i*32,y=142+j*23
    box(x,y,26,17,'#132038')
    for(let l=0;l<5;l++)box(x+5*l+2,y+2,2,12,'#ac815c')
  }
  disc(208,162,17,16,shadow);b.ring(208,162,14,2,'#3b636a')
  b.ring(208,162,9,1,teal);disc(208,162,5,5,coal)
}
function pickPlace(c:Ink,t:number){
  const progress=(t%5.4)/5.4
  const travel=(v:number)=>.5-.5*Math.cos(Math.PI*clip(v,0,1))
  const x=progress<.47?116+91*travel((progress-.136)*4.3):progress<.81?
    207+94*travel((progress-.5)*5.8):301-185*travel((progress-.81)/.19)
  const down=[.072,.436,.74].reduce((s,k)=>Math.abs(progress-k)<.064?s+39*(1+Math.cos((progress-k)*Math.PI/.064))*.5:s,0)
  // The feed tray advances only after a deposit. Keep both centre
  // sockets empty while this particular piece is on the vacuum head.
  const eject=travel((progress-.837)*10)
  if(progress<=.072||progress>.84)ic(c,116,160,progress<.5?.76:.76*eject)
  if(progress>=.74&&progress<.937)ic(c,301,160,.76*(1-eject))
  flexCable(c,78,57,x,69)
  dot(c,206,158,3,7,progress>.36&&progress<.51?cream:teal)
  dot(c,x-24,43,48,45,coal)
  dot(c,x-21,44,42,38,'#8aa2b1')
  dot(c,x-19,50,38,22,'#235269')
  for(let i=0;i<5;i++)dot(c,x-14,53+i*4,28,2,shadow)
  dot(c,x-15,78,31,7,'#385971')
  dot(c,x-13,84,26,16+down,'#53637b')
  for(let i=0;i<4;i++)dot(c,x-11,87+i*3,22,1,'#172c49')
  dot(c,x-17,95+down,34,16,coal)
  dot(c,x-15,94+down,30,12,gold)
  dot(c,x-5,101+down,10,17,shadow)
  dot(c,x-2,101+down,3,15,'#b0c8ce')
  if(progress>.072&&progress<.74)ic(c,x,121+down,.76)
  if(progress>=.38&&progress<=.49)halo(c,[207,155],44,'#69fff596')
  dot(c,x-10,97+down,5,4,'#ffed86')
  halo(c,[x,110+down],24,'#ffcf5652')
}

// A drag chain bows beneath the rail as the carriage travels. Draw the
// end sockets on the two fixed bodies so the cable never floats in midair.
function flexCable(c:Ink,left:number,top:number,x:number,y:number){
  const points:Point[]=[]
  for(let j=0;j<=16;j++){
    const f=j/16
    points.push([Math.round(left+(x-left)*f),Math.round(top+(y-top)*f+Math.sin(f*Math.PI)*(34-(x-left)*.095))])
  }
  pen(c,points,coal,6)
  pen(c,points,'#526279',2)
  for(let j=2;j<15;j+=2)dot(c,points[j][0]-1,points[j][1]-2,2,4,'#292d44')
  dot(c,left-4,top-4,9,9,shadow);dot(c,left-2,top-2,5,5,steel)
  dot(c,left-1,top-1,3,2,teal)
}
function wafer(b:Brush){
  const {c,box,frame,disc,arc,shape,roll,light}=b
  rail(b,50,42,308)
  for(const x of [87,301]){
    frame(x,58,21,116,'#6f8092','#263751')
    for(let j=0;j<10;j++)box(x+3,61+j*9,11,2,'#30394d')
  }
  frame(64,164,289,39,'#263756','#4e6682')
  for(let j=0;j<3;j++){
    disc(207,159-j*6,123-j*4,48,'#16203b')
    disc(207,157-j*6,122-j*4,46,'#577792')
  }
  disc(207,146,106,41,'#d08975')
  const palette=['#7188e2','#9d70ce','#d379a3','#c77973','#6995be','#629bd0','#68c4cd','#4989ab','#cea478','#7bd9be']
  c.save();c.beginPath();c.ellipse(207,145,103,40,0,0,tau);c.clip()
  box(100,104,214,82,'#223867')
  for(let i=0;i<19;i++)for(let j=0;j<15;j++){
    const x=103+i*11,y=104+j*5.8
    const hue=palette[(Math.floor((i+j)*.5)+roll(2))%10]
    box(x,y,10,5,hue);box(x+1,y+1,5,3,'#3023555c');box(x+7,y+1,2,2,'#fff8b870')
  }
  for(let k=0;k<3;k++){
    const x=125+k*70
    shape('#fffbee27',[x,104],[x+22,104],[x+48,189],[x+21,189])
    shape('#ffd3f221',[x+26,104],[x+31,104],[x+61,189],[x+55,189])
  }
  c.restore()
  arc(207,145,105,41,.04,2.9,1,'#d8ffff')
  for(let j=0;j<12;j++){
    const x=175+j*6
    box(x,195,4,3,j<=8?sea:'#43536e')
  }
  light(151,136,124,'#93effa2d')
  frame(87,38,21,20,steel,coal);b.screw(97,48,4)
}
function testHead(c:Ink,t:number){
  const a=t*1.35
  const shuttle=a%1,step=Math.floor(a)%18+.5-.5*Math.cos(Math.PI*clip(shuttle*3,0,1))
  const x=145+14*(9-Math.abs(9-step))
  const y=6*(.5-.5*Math.cos(Math.PI*clip((shuttle-.42)*9,0,1)))*(shuttle<.8?1:1-clip((shuttle-.8)*5,0,1))
  flexCable(c,97,48,x-13,65+y)
  for(const v of [-1,1]){
    pen(c,[[x+v*12,50],[x+v*37,61],[x+v*39,80],[x+v*15,94]],'#111d31',7)
    pen(c,[[x+v*12,48],[x+v*37,60],[x+v*39,78],[x+v*15,93]],v===1?teal:'#f5a65f',3)
  }
  for(let j=0;j<4;j++){
    const w=36-j*7
    dot(c,x-w,41+j*18+y,w*2,21,coal)
    dot(c,x-w+3,43+j*18+y,w*2-6,16,j%2?steel:'#c4d0d4')
    dot(c,x-w+5,47+j*18+y,w*2-10,3,'#364560')
    dot(c,x+5,50+j*18+y,3,6,'#dde4df')
  }
  dot(c,x-9,111+y,18,16,shadow)
  dot(c,x-8,119+y,16,3,gold)
  for(let i=-2;i<=2;i++)pen(c,[[x+i*4,126+y],[x+i*2,139+y]],cream,1)
  const check=shuttle>.48&&shuttle<.8
  dot(c,x-6,146,12,2,check?'#fff1b3':sea)
  halo(c,[x,143],check?34:20,check?'#fffd90be':'#93fff5a1')
}
function spools(b:Brush){
  const {box,frame,fade,disc,arc,ring,screw}=b
  frame(68,12,280,165,'#23465e','#142436')
  for(const x of [133,281]){
    const color=x<200?gold:sea
    box(x-14,75,28,80,coal)
    disc(x,84,62,62,coal);disc(x,84,60,60,'#4c6577')
    ring(x,84,60,2,'#9aafbf')
    disc(x,84,54,54,coal)
    for(let j=18;j<54;j+=4)ring(x,84,j,2,'#3c4a5e')
    arc(x,84,56,56,-2.7,-.6,2,color)
    ring(x,84,17,5,'#a9b7bc')
    disc(x,84,9,9,steel);screw(x,84,4)
    box(x-10,136,29,22,'#112139')
    disc(x,140,8,8,'#d3b790');disc(x,140,5,5,'#171934')
  }
  frame(54,151,308,56,'#26334d','#566480')
  fade(58,158,300,42,steel,'#4d506a','#232b3d')
  box(0,164,W,29,coal);box(0,164,W,2,'#cc9564');box(0,192,W,1,'#b1d4ca')
  rail(b,22,196,370)
  frame(184,58,46,101,'#42506b','#1f2e43')
  for(let j=0;j<7;j++)box(189,69+6*j,36,3,coal)
  frame(173,107,69,40,'#446681','#212239')
  frame(179,114,55,26,'#0e152c',gold)
  box(184,121,38,2,sea);box(184,127,27,2,sea);box(184,133,42,2,'#6d7c95')
}
function advanceTape(c:Ink,t:number){
  const h=t*1.4,at=h%1
  const n=Math.floor(h)+.5-.5*Math.cos(Math.PI*clip(at*2,0,1))
  for(const x of [133,281]){
    const accent=x<160?'#ac775c':'#437e8d'
    for(let k=0;k<5;k++){
      const a=(n*(x===133?1:-1)*.42+k*tau/5)
      const from:Point=[x+Math.cos(a)*15,84+Math.sin(a)*15],to:Point=[x+Math.cos(a)*55,84+Math.sin(a)*55]
      pen(c,[from,to],accent,6)
      pen(c,[from,to],'#ffffff54',1)
    }
  }
  for(let i=-7;i<7;i++){
    const x=207+i*36+36*(n%1)
    dot(c,x-16,167,32,22,'#38546a')
    dot(c,x-14,170,28,17,'#10172b')
    ic(c,x,177,.74)
    if(x>213)dot(c,x-13,171,26,15,'#51eac051')
    for(let j=0;j<4;j++)dot(c,x-15+j*9,190,3,1,cream)
  }
  if(at>.52){
    const y=167+(at-.52)*45
    dot(c,191,y,32,2,'#d8ffe7');halo(c,[207,y],27,'#5cffac98')
  }
}
export function machineArt(tool:Tool,site:Site,live:boolean,fast:boolean){
  const b=panel(),{c,box,light,spots}=b
  cleanRoom(b,site,tool)
  if(tool==='sort')bins(b)
  else if(tool==='probe')wafer(b)
  else spools(b)
  spots(0,0,W,H,1800,['#040b1e0e','#ffe7d810'])
  light(0,74,87,colors[site]+'38');light(366,22,103,'#ff945431')
  const vignette=c.createRadialGradient(208,115,70,208,105,265)
  vignette.addColorStop(0,'#060d2400')
  vignette.addColorStop(1,'#04102dbf')
  box(0,0,W,H,vignette)
  const animate={sort:pickPlace,tape:advanceTape,probe:testHead}[tool]
  return (ink:Ink,time:number)=>{
    const t=live?(fast?1.45:1)*time:3.51
    drawLayer(ink,b)
    animate(ink,t)
    for(let j=0;j<2;j++){
      const x=35+345*j
      const r=random(Math.floor(t*.9)+j)
      dot(ink,x-16,84,32,25,'#142438')
      for(let i=0;i<6;i++)dot(ink,x-14+i*5,107,3,-(4+Math.round(r()*13)),colors[site])
      if(live)halo(ink,[x,91],35,colors[site]+'45')
    }
    if(!live)dot(ink,0,0,W,H,'#12213a1c')
  }
}
