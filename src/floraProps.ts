import {brass,coal,cream} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import {dot,halo} from './isometric.ts'
import type {Animate} from './roomProps.ts'
import {bolt,lettering,memo,pencil,surface,tilt,umber,vanilla} from './macroInk.ts'

export function blade(b:Brush,x:number,y:number,w:number,h:number,angle:number,pale=false){
  tilt(b,x,y,angle,()=>{
    const {shape,wire,box}=b
    shape(pale?'#6f9846':'#1c6251',[0,0],[-w,-h*.44],[-w*.78,-h*.73],[-w*.42,-h*.93],[2,-h],[w,-h*.61],[w*.83,-h*.33])
    shape(pale?'#c6d568':'#75ac5d',[0,0],[-w,-h*.44],[-w*.76,-h*.76],[1,-h],[1,-h*.56])
    shape('#ccf0796e',[0,0],[1,-h*.54],[w*.92,-h*.54])
    for(let k=0;k<3;k++){
      const base=-h*(.23+.14*k)
      wire('#dbf78466',1,[0,base],[w*.69,base-h*.14]);wire('#20483969',1,[-1,base],[-w*.7,base-h*.15])
    }
    wire('#f1ec9cab',1.2,[0,0],[0,-h*.46],[1,-h*.92]);box(-1,-h+1,4,2,'#fbffbc92')
  })
}
function planter(b:Brush,x:number,y:number,s=1,empty=false,lean=0){
  tilt(b,x,y,0,()=>{
    b.c.scale(s,s)
    const {disc,box,shape,wire}=b
    disc(0,0,35,7,'#30193499')
    shape('#7e373b',[-28,-39],[27,-39],[19,0],[-20,0])
    shape('#ce6541',[-28,-36],[7,-35],[5,0],[-19,0])
    shape('#f9985a',[-23,-29],[-14,-29],[-12,0],[-17,0])
    box(-30,-43,60,12,'#9a4542');box(-30,-43,38,10,'#dc7d4f')
    disc(0,-43,30,7,'#f59c63');disc(0,-43,26,5,'#4f2d38')
    for(let j=0;j<20;j++)box(b.roll(44)-22,-47+b.roll(7),1+b.roll(3),1,j%2?'#99554a':'#b88c52')
    if(empty)return
    wire('#628448',3,[0,-43],[lean*.68,-75],[lean,-100])
    for(let j=0;j<5;j++){
      const side=j%2?-1:1
      blade(b,Math.floor(lean*(j+2)/7),-56-j*9,10,27+j*.42,lean*.8+side*(65-j*7),j===4||j===1)
    }
  })
}
function blossom(b:Brush,x:number,y:number,scale=1){
  tilt(b,x,y,12,()=>{
    b.c.scale(scale,scale)
    for(let j=0;j<7;j++){
      const a=Math.PI*2*j/7
      b.disc(9*Math.sin(a)+1,8*Math.cos(a)+1,7,7,'#a4735166')
      b.disc(9*Math.sin(a),8*Math.cos(a),6,6,j%2?'#fff8cc':'#ffebbe')
      b.box(8*Math.sin(a)-2,8*Math.cos(a)-2,4,1,'#fffffb')
    }
    b.disc(0,0,4,4,brass);b.disc(-1,-1,2,2,cream)
  })
}
function seedlings(b:Brush,n:number):Animate{
  const {box,fade,disc,wire,light}=b
  surface(b,false,true)
  fade(0,0,320,122,'#182f3b','#507866','#2a4b43')
  for(let j=0;j<90;j++)disc(b.roll(320),b.roll(108),b.roll(18),b.roll(11),j%2?'#9dcc6244':'#20323d4e')
  for(const x of [47,93,211,257]){
    box(x,0,4,122,'#183236');box(x,0,1,115,'#e2d9a57c')
  }
  for(let j=0;j<6;j++)blade(b,32+51*j,111,13+b.roll(10),54+b.roll(55),b.roll(75)-35)
  b.shape('#ffcb7244',[121,0],[190,0],[111,122],[26,122])
  light(100,18,90,'#ffd87e9f')
  fade(0,123,320,57,'#734439','#ca7958','#723539')
  for(let j=0;j<140;j++)box(b.roll(320),123+b.roll(58),b.roll(48),1,j%2?'#ffbe7a30':'#3e263d44')
  box(0,156,320,3,'#32182a');box(0,159,320,2,'#edad69')
  if(n===0){
    for(let j=0;j<7;j++)planter(b,21+j*45,145+(j%2)*5,.67,false,16)
    disc(24,114,4,2,coal)
  }else if(n===1){
    for(const x of [25,82,222,293])planter(b,x,142,.93,false,x%2?-8:12)
    disc(155,140,34,7,'#7e463c');disc(155,140,31,5,'#c8895b')
    blade(b,157,139,11,25,-44,true);blade(b,156,139,8,18,44)
  }else if(n===2){
    planter(b,109,153,1.12,true)
    for(const [x,y,h] of [[110,62,45],[85,81,14],[132,66,23]]){
      disc(x,y,16,h,'#174b43');disc(x-4,y,9,h,'#61a65e');disc(x-9,y,3,h-5,'#b5cb65')
      for(let j=0;j<17;j++){const u=x+b.roll(25)-13,v=y+b.roll(h*1.5)-h*.75;wire(cream,1,[u,v],[u+3,v-3])}
    }
    blossom(b,119,29,.59)
    tilt(b,151,58,-7,()=>{
      box(34,10,6,92,'#503238');box(35,10,1,92,brass)
      memo(b,-8,0,105,56)
      lettering(b,'小心，有刺',4,15,14);lettering(b,'照样喜欢',22,39,13,'#277758')
    })
  }else if(n===3){
    planter(b,95,149,1,false,-4);planter(b,204,150,1.31,true)
    disc(203,92,11,5,'#734036')
    wire(coal,2,[187,93],[198,91],[203,94],[212,91],[221,95])
  }else{
    planter(b,154,202,1.35,true)
    wire('#315c3b',6,[154,143],[158,106],[151,76])
    wire('#b1db64',2,[154,142],[157,116],[151,75])
    blade(b,154,86,25,67,-49,true);blade(b,155,85,24,62,52)
    disc(171,62,8,9,'#10344273');disc(169,60,8,8,'#94e7da')
    disc(170,57,6,4,'#325b63');disc(168,57,3,2,'#effff1')
    wire(cream,1,[164,62],[170,57],[175,62])
    light(168,57,23,'#ecffb376')
  }
  for(let j=0;j<6;j++){
    const left=j%2===0
    blade(b,left?-6:325,192,11+b.roll(13),40+b.roll(48),(left?1:-1)*(j*12))
  }
  light(138,127,92,'#ffd86631')
  return (c,t)=>{
    for(let i=0;i<8;i++){
      const x=23+i*42+8*Math.sin(t*.4+i),y=54+Math.sin(t*.45+i*8)*29
      halo(c,[x,y],10,'#ffd55868')
      dot(c,x,y,1.5,1.4,vanilla)
    }
    if(n===4)halo(c,[168,57],7+3*Math.sin(t*2),'#e6fff9f4')
  }
}
function sketch(b:Brush,n:number):Animate{
  const {wire,box,light,disc,script}=b
  surface(b,true)
  tilt(b,47,19,-4,()=>{
    memo(b,0,0,232,156,vanilla);memo(b,4,5,234,153,'#f6deae')
    if(n<2){
      lettering(b,'失物启事',83,24,16,'#633741')
      box(21,37,195,1,umber)
      for(let j=0;j<8;j++){
        const x=33+j%4*45,y=46+41*Math.floor(j/4)
        b.c.strokeStyle='#874e40';b.c.strokeRect(x,y,33,33)
        if(j<7){
          for(let i=-1;i<=1;i++)blade(b,x+14,y+18,4,13,i*45)
          b.shape('#be6e47',[x+8,y+16],[x+22,y+16],[x+19,y+26],[x+11,y+26])
        }else if(n===0)b.ring(x+18,y+19,1.7,1,umber)
        else{
          for(const u of [11,20])disc(x+u,y+13,3,9,'#459961')
          disc(x+16,y+20,8,6,'#489571')
        }
      }
      script(25,131,118,3,umber)
    }else{
      for(let j=0;j<42;j++){
        const x=b.roll(190)+20,y=15+b.roll(120)
        box(x,y,5+b.roll(11),6+b.roll(4),j%2?'#cd8d6a87':'#bbca8687')
      }
      wire('#70a497',7,[12,65],[57,56],[124,106],[197,87],[230,72])
      const xs=[26,58,110,155,204]
      const p=xs.map((x,j)=>[x,[101,27,49,43,67][j]] as [number,number])
      wire('#bc5539',3,...p)
      for(const [x,y] of p){disc(x,y,6,6,'#bf503c');disc(x,y,4,4,cream)}
      script(24,121,66,4,umber)
      if(n===2){disc(143,99,10,8,coal);blade(b,142,100,9,59,-23,true)}
      if(n===3){
        wire('#517039',2,[129,124],[134,92],[166,72]);blade(b,150,83,5,21,-30)
        blossom(b,167,70,1.25);box(123,106,20,7,'#f2c485b0')
      }
      if(n===4){
        lettering(b,'林听雨  绘',141,114,14)
        lettering(b,'夏',197,132,12,'#528032')
      }
    }
    box(85,-5,62,17,'#4d4d54');box(93,-4,46,4,'#ba9780');bolt(b,115,6,4)
  })
  pencil(b,139,136,-26,'#783333',155)
  if(n===4)pencil(b,91,163,-33,'#529246',70)
  for(let i=0;i<4;i++)blade(b,8,0,8,54+b.roll(31),121+i*18,i%2===0)
  light(74,18,99,'#ffd18d45')
  return (c,t)=>halo(c,[119+9*Math.sin(t*.8),18],13,'#fff1b053')
}
export const floraParts=[seedlings,sketch] as const
