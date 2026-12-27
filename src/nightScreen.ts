import {W,H,coal,sea,cream,brass,wood,cup,tau} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import type {Animate} from './roomProps.ts'
import {dot,oval,pen,poly,halo,random,gradient} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'

export function moonJelly(c:Ink,x:number,y:number,size:number,j:number,t:number){
  const a=t*(1+.25*Math.sin(j))+j*31
  const r=size*(1+.07*Math.sin(a)),h=size*(.74-.09*Math.sin(a))
  const hue=['#76ebff','#a595ff','#f99cee','#86ffff','#88aeff'][j%5]
  c.save()
  c.translate(Math.round(x),Math.round(y))
  c.rotate(Math.sin(t*.51+j*7)*.2+Math.sin(j*2)*.44)
  halo(c,[0,0],r*2.55,hue+'6c')
  if(size>6)for(let i=-4;i<=4;i++){
    const strand:Point[]=[]
    const len=(1.64+Math.cos(i)*.72)*r
    for(let n=0;n<=11;n++){
      const v=n/11
      const dx=r*(i*.18+v*.16*Math.sin(i*.56+v*9-a)+Math.sin(v*8+i+2*t)*.064)
      strand.push([dx,len*v-1])
    }
    pen(c,strand,i%2===0?hue+'d2':'#fff7ff91',1)
    if(Math.abs(i)<3)pen(c,strand,hue+'40',2.6)
  }
  const cap=gradient(c,-h,h+2,hue+'ef','#e2faff4e',hue+'87',hue+'cb')
  c.fillStyle=cap
  c.strokeStyle='#ddeeffa5'
  c.lineWidth=size<8?.6:1
  c.beginPath();c.ellipse(0,0,r,h,0,Math.PI,tau)
  c.bezierCurveTo(r*.6,h*.24,-r*.6,h*.24,-r,0)
  c.fill();c.stroke()
  for(let k=0;k<5;k++){
    const u=Math.cos(Math.PI*k/4)
    c.beginPath()
    c.moveTo(0,-h)
    c.quadraticCurveTo(u*r*.88,-h*.67,u*r*.9,h*.04)
    c.lineWidth=.6;c.strokeStyle='#fffaff73';c.stroke()
  }
  if(size>9)for(let i=0;i<4;i++){
    const dx=(i%2?.14:-.14)*r,dy=(i<2?-.4:-.14)*r
    c.strokeStyle='#fff5fcaf';c.lineWidth=1.15;c.beginPath();c.ellipse(dx,dy,.12*r,.095*r,0,0,tau);c.stroke()
  }
  oval(c,[-.35*r,-.78*h],r*.25,Math.max(1,r*.05),'#f0fbffd7')
  c.restore()
}
function reef(b:Brush,x:number,y:number,h:number,tone:string){
  const {r,wire,disc}=b
  for(let i=0;i<11;i++){
    const x1=x+(r()-.5)*h*1.6,y1=y-h*(r()*.6+.4),end:Point=[x1,y1]
    const a:Point=[x+(x1-x)*.5,y-h*.36]
    wire(tone,4,[x,y],a,end)
    for(const d of [-1,1]){
      wire(tone,2,a,[x1+d*r()*10,y1+6],[x1+d*6,y1-3])
      disc(x1+d*6,y1-3,1.8,1.8,tone)
    }
  }
}
export function aquarium(b:Brush,part:number,alt:boolean):Animate{
  const {box,disc,shape,wire,fade,light,frame,spots,roll,arc,script,ring}=b
  const dim=part===3
  const colors=dim?['#043966','#161b4a','#091933']:part===4?['#0cc8c6','#147bac','#152b5b']:['#2480bc','#124580','#252050']
  fade(0,0,W,H,...colors)
  light(136,-10,176,dim?'#888fff36':'#8fffffd3')
  for(let i=0;i<19;i++){
    const x=roll(325),v=roll(51)
    shape(gradient(b.c,0,173,'#96f8ff3f','#9af7ff00'),[x,0],[x+v,0],[x+v-56,170],[x-68,170])
  }
  spots(0,0,W,H,910,['#c0ffff52','#f6fcff21','#9ae0ffaa'])
  for(let j=0;j<2;j++)for(let i=0;i<7;i++){
    const x=j?roll(72)+238:roll(82),dy=roll(41)+15
    reef(b,x,180,dy,i%2?'#1a5580':'#263061')
  }
  for(let i=0;i<5;i++)reef(b,roll(115)+188,190,20+roll(38),['#1b2e5c','#48569a','#5861b1','#267b9a','#273464'][i])
  for(let i=0;i<3;i++)reef(b,44+roll(40),176,30+roll(40),i?'#493b7a':'#494d8b')
  for(let k=0;k<4;k++){
    const v=k*6
    arc(163,127,201-v,169-v,Math.PI,tau,7,[coal,'#273958','#416585','#7ef9f5'][k])
  }
  frame(-6,-14,43,205,'#254368','#162540')
  frame(292,-4,43,202,'#26395e','#121e39')
  for(const x of [7,297]){
    fade(x,0,23,170,'#2b4978','#1b244b')
    for(let j=0;j<9;j++){
      box(x+4,j*19+1,14,1,'#587099')
      box(x+4,j*19,1,5,'#0d142c');box(x+4,j*19,4,1,sea)
    }
    box(x+22,6,3,151,'#344d78')
    box(x+21,6,1,151,'#72d3ce')
  }
  box(36,66,6,104,'#a4ffff36');box(284,63,4,98,'#a4ffff36')
  box(38,61,1,91,'#bbffefc8')
  frame(23,169,306,18,'#192e52','#0e172b')
  box(32,171,287,2,'#51cbcf')
  box(325,0,91,194,coal)
  for(let j=0;j<10;j++)box(330+j*9,0,2,188,'#484460')
  frame(332,22,78,79,'#091b34','#334367')
  fade(337,28,68,61,'#245275','#0b253d')
  for(let j=0;j<8;j++){
    box(337,29+j*7,68,1,'#89ffdc24')
    box(344+j*7,29,1,55,'#89ffdc24')
  }
  ring(386,46,11,2,'#245984');arc(386,46,11,11,1,5,2,sea)
  script(343,37,21,5,sea)
  for(let j=0;j<5;j++)box(340+j*7,95,4,2,j===part?cream:sea)
  box(392,94,12,2,'#485978')
  frame(337,114,82,53,'#1b1e39','#414869')
  for(let j=0;j<5;j++){
    const x=346+14*j
    box(x,122,6,26,'#6a6e87');box(x-2,139,10,4,brass);box(x,124,1,10,sea)
  }
  for(let i=0;i<4;i++)disc(346+14*i,154,2,2,sea)
  light(374,66,53,'#1bffff1d')
  wood(b,186,false)
  for(let i=0;i<48;i++)box(68+roll(157),187+roll(42),4+roll(38),1,'#6ffde752')
  // Sloping logbook stand, clipped form and inspection torch.
  shape('#1a1832',[252,222],[289,135],[368,135],[383,225])
  shape('#37425c',[236,219],[269,132],[363,132],[347,219])
  shape('#cfcbc8',[242,215],[273,139],[357,139],[343,215])
  box(298,134,40,10,'#152240');box(300,135,36,3,'#8793aa')
  for(let j=0;j<8;j++){
    const x=274-3*j,y=150+8*j
    box(x,y,66,1,'#8496ac');script(x+9,y+2,23+roll(22),1,'#444e73')
    if(j<3+part)wire('#297a7e',1,[x,y+3],[x+3,y+5],[x+6,y+1])
  }
  wire('#112542',4,[315,213],[373,181]);wire(sea,1,[318,211],[355,191])
  if(alt){
    box(30,188,50,25,'#ddd4b9')
    frame(40,191,31,21,'#1f3550','#777b92')
    disc(55,202,8,8,'#8b514c');disc(55,202,6,6,'#ffe1a0')
  }else{
    frame(22,179,32,35,'#143045','#c7aa84');disc(39,196,12,12,'#87bfce')
    ring(39,196,9,1,'#131f38');wire(coal,1,[39,190],[39,196],[47,196])
  }
  cup(b,395,203,'#678ca7');disc(211,209,18,3,'#251f3f78')
  shape('#6ddde293',[197,201],[228,191],[224,203],[205,208])
  wire('#fff5da',1,[197,201],[228,191],[224,203])
  light(140,167,117,'#5490ee67')
  light(48,179,55,'#8affe947')
  return(c,t)=>{
    c.save();c.beginPath();c.rect(40,4,246,164);c.clip()
    const r=random(8273)
    for(let i=0;i<17;i++){
      const [x,y,s]=i===16?[151,68,22]:i===15?[233,97,14]:i===14?[82,99,15]:[50+r()*222,10+r()*133,3+r()*7]
      moonJelly(c,x+8*Math.sin(t*.29+i*2),y+7*Math.sin(t*.48+i*5)+Math.sin(t*1.4+i),s,i+part,t)
    }
    for(let i=0;i<76;i++){
      const x=46+r()*228,y=(170*(1+r())-t*(4+r()*5)%170)%170
      oval(c,[x+Math.sin(y*.1+i)*2,y],i%4?.75:1.5,1,'#c2ffff89')
    }
    c.restore()
    const a:Point[]=[]
    for(let i=0;i<56;i++)a.push([343+i,71+Math.sin((i+t*4)*.21)*3+Math.cos((i+t*4)*.57)*2])
    pen(c,a,sea,1)
    if(dim)halo(c,[38,119],21,'#ffdb7699')
    halo(c,[221,199],14+4*Math.cos(t*2),'#afffff9b')
  }
}

function reel(b:Brush,x:number,y:number,r:number){
  const {disc,ring,arc}=b
  disc(x,y+1,r+2,r+2,'#110e25')
  disc(x,y,r,r,'#50374b');ring(x,y,r-1,2,'#a47362')
  arc(x,y,r,r,-2.1,0,1.5,cream)
  ring(x,y,r-4,1,'#90615c');ring(x,y,6,1,'#e2ab78')
  disc(x,y,3,3,coal);disc(x-1,y-1,1,1,brass)
}
function cinemaSeat(b:Brush,x:number,y:number,s:number){
  const {disc,box,fade,wire}=b
  disc(x,y,20*s,9*s,'#2a1528')
  box(x-20*s,y,40*s,23*s,'#231328')
  disc(x,y,18*s,8*s,'#b24947')
  fade(x-18*s,y,36*s,25*s,'#b14945','#6b2637','#2c152c')
  disc(x,y+1,16*s,7*s,'#832c3d')
  fade(x-16*s,y,32*s,23*s,'#862c3b','#572239','#261027')
  for(let j=0;j<4;j++)wire('#be513c45',1,[x+(j*7-10)*s,y],[x+(j*7-10)*s,y+12*s])
}

export function cinema(b:Brush,part:number,alt:boolean):Animate{
  const {box,fade,shape,wire,disc,light,frame,script,spots,roll,ring,screw}=b
  fade(0,0,W,H,'#130e26','#4e2138','#1f1330')
  // Scalloped burgundy curtains around a warm 4:3 print.
  for(let j=0;j<6;j++){
    disc(12+j*78,-5,64,28,'#a04139')
    disc(11+j*78,-9,64,28,'#651e37')
  }
  for(let i=0;i<27;i++){
    const x=i<13?i*13:366+(i-13)*6
    box(x,0,13,165,'#28132b')
    fade(x,0,8,158,'#431c35','#872e3a','#4a192f')
    box(x,30,2,94,'#ca70542d')
    if(i%4===0)light(x,141,49,'#fd7b402c')
  }
  frame(164,17,205,122,'#120f23','#5d3046')
  fade(174,25,185,103,'#ffe7b0','#ffd596','#d69067')
  for(let j=0;j<6;j++){
    box(174,24+j*19,185,1,'#b75b3c40')
    for(let i=0;i<5;i++)box(172+i*44+(j%2)*22,25+j*19,1,18,'#a36d4a29')
  }
  shape('#9d594553',[174,25],[223,25],[174,92])
  shape('#9d594553',[352,61],[359,57],[359,128],[302,128])
  spots(175,26,183,100,1400,['#763f4221','#fff8c331'])
  if(part===3){
    fade(174,25,185,103,'#141531','#2b293e','#140f23')
    spots(175,26,183,100,114,['#fff0c859'])
  }else if(part===4){
    box(186,31,159,90,'#ffeac04a')
    light(265,82,67,'#fff4b66e')
    wire('#824437',1,[174,37],[263,44],[359,34])
    for(const x of [257,284]){
      box(x,39,4,9,'#85482e');box(x,39,2,7,'#e6ac6e')
    }
  }else{
    wire('#824437',1,[174,37],[263,44],[359,34])
    wire('#864131',2,[265,54],[265,43],[270,43],[270,40],[263,40])
    wire('#a15934',2,[233,63],[265,51],[297,63],[233,63])
    shape('#9558555a',[244,65],[284,61],[310,76],[301,102],[296,91],[293,121],[239,120])
    shape('#255270',[242,57],[260,53],[270,53],[283,56],[306,71],[298,103],[287,100],[284,80],[286,113],[241,112],[244,76],[229,98],[216,93],[224,69])
    shape('#538ba0',[242,57],[257,54],[265,63],[265,111],[242,110],[245,73],[229,94],[220,91],[227,72])
    shape('#39708b',[271,58],[283,56],[301,72],[296,98],[289,96],[281,72],[283,103],[271,93])
    shape('#c9d4bd',[255,54],[266,60],[276,54],[271,65],[266,61],[260,65])
    box(269,68,12,10,'#5b8e9f');box(278,72,2,5,'#29547a')
    for(let j=0;j<4;j++)box(269+j*3,78,1,1,'#e0dbab')
    for(let i=0;i<5;i++)box(264,65+9*i,2,2,i===1?'#fffcca':'#c4b079')
    wire('#9eccc2',1,[242,109],[284,110])
    if(part===2){
      shape('#9e5e48',[174,84],[212,128],[174,128])
      for(let j=0;j<3;j++)box(177,109+j*6,8+j*6,1,'#6a3935')
      shape('#ffedc0',[174,83],[214,128],[205,99])
    }
  }
  for(let j=0;j<4;j++)for(let i=0;i<10;i++){
    const scale=.62+j*.15
    cinemaSeat(b,131+(i+(j%2)*.5)*41*scale,145+j*16,scale)
  }
  for(let i=0;i<10;i++){
    box(392-i*3,132+i*6,8,2,'#fda467')
    light(392-i*3,132+i*6,7,'#f68e5099')
  }
  wood(b,196,false)
  wire('#ab7261',1,[12,67],[94,20],[148,40])
  wire('#412139',2,[31,81],[60,100],[98,98],[139,74])
  frame(20,96,114,81,'#513041','#985045')
  frame(27,104,99,67,'#211e33','#3a2434')
  for(let j=0;j<12;j++)box(33+j*4,112,2,39,'#5f4251')
  frame(83,119,36,29,'#291c2f','#936154')
  for(let j=0;j<2;j++){
    disc(92+16*j,129,6,6,'#775464');screw(92+16*j,129,2)
    box(88+j*17,140,9,3,j===0?'#e3634c':'#8ccab2')
  }
  script(47,159,55,2,'#dc9263')
  box(48,177,58,16,coal);box(27,191,101,9,'#231b31');box(30,190,95,2,'#b7684f')
  frame(125,106,44,30,'#171a30','#6e514e')
  for(let j=0;j<4;j++)box(137+j*6,107,3,27,'#433145')
  box(165,106,4,29,'#f9a15e')
  wire(coal,8,[56,103],[45,56]);wire(coal,8,[114,104],[124,54])
  wire('#ac6953',2,[56,103],[45,56]);wire('#ac6953',2,[114,104],[124,54])
  reel(b,45,62,34);reel(b,119,48,30)
  // A short strip of leader with perforations on the desk.
  wire('#110f23',13,[0,217],[80,226],[164,211],[199,216])
  for(let j=0;j<40;j++){
    const x=j*5,y=x<80?217+x*.112:x<164?226-(x-80)*.18:211+(x-164)*.15
    box(x,y-5,2,1,'#b78169');box(x,y+5,2,1,'#b78169')
    if(j%2===0)box(x,y-3,8,6,'#855242')
  }
  frame(272,197,83,27,'#f0af6e','#914945')
  for(let j=0;j<8;j++)box(336,199+j*3,1,2,'#72333a')
  script(279,204,42,1,'#8e4441')
  script(279,212,48,2,'#90473d')
  ring(345,210,6,1,'#9c4b3c');disc(345,210,3,3,'#a0463c')
  if(alt){
    shape('#f9c795',[358,162],[410,162],[403,215],[365,215])
    for(let j=0;j<4;j++)box(365+11*j,163,6,50,'#b03938')
    for(let k=0;k<60;k++)disc(363+roll(44),157+roll(13),3,3,k%2?cream:'#e4955c')
  }else cup(b,386,205,'#a55350')
  light(242,97,169,part===3?'#ffa8502d':'#ffa8504f')
  const names=part===3?random(883):undefined
  const credits=names?Array.from({length:12},(_,i)=>Array.from({length:i%3===0?5:9},()=>2+Math.floor(names()*5))):[]
  return(c,t)=>{
    for(const [x,y,r] of [[45,62,34],[119,48,30]]){
      for(let k=0;k<6;k++){
        const a=tau*k/6+t*(y===62?.82:1)
        const u=x+Math.cos(a)*r*.57,v=y+Math.sin(a)*r*.57
        oval(c,[u,v+1],r*.218,r*.215,'#aa725b')
        oval(c,[u,v],r*.214,r*.21,'#12152a')
      }
    }
    const beam=c.createLinearGradient(168,0,359,0)
    beam.addColorStop(0,'#fffe94bb');beam.addColorStop(.4,'#ffcb7c3c');beam.addColorStop(1,'#fff0a61f')
    poly(c,[[168,114],[352,25],[352,127],[168,129]],beam)
    halo(c,[169,121],36+1.5*Math.sin(18*t),'#ffca56be')
    oval(c,[169,121],3,12,'#fffde7')
    if(part===3){
      credits.forEach((row,i)=>{
        const y=Math.floor(133-((i*11+t*6)%132))
        if(y<33||y>119)return
        row.forEach((w,j)=>dot(c,266+(j-(row.length-1)*.5)*8,y,w,i%3?2:3,i%3?'#fff1d5':'#ffd485'))
      })
    }else if(part<3){
      halo(c,[265,75],6+4*Math.sin(t*2),'#fffedeed')
      halo(c,[264-40*Math.cos(t*.4),87],18,'#ffde8987')
    }else{
      dot(c,185,31,160,90,'#ffedb5'+Math.round(40*(1+Math.sin(t*.7))).toString(16).padStart(2,'0'))
    }
    if(Math.floor(t*9)%17===0)dot(c,221,25,1,103,'#fffbd956')
    dot(c,174,25,185,103,Math.floor(t*10)%2?'#fff4d310':'#fff4d305')
  }
}
