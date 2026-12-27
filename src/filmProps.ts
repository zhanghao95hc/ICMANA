import {dot,gradient,halo,oval,pen} from './isometric.ts'
import type {Animate} from './roomProps.ts'
import {brass,coal,cream,sea,tau} from './pixelRoom.ts'
import type {Brush} from './pixelRoom.ts'
import {bolt,lettering,memo,rosette,surface,tilt,tooth,umber,vanilla} from './macroInk.ts'

const iron='#495269',film='#351d2b',enamel='#166277'
function reel(b:Brush,x:number,y:number,r:number){
  const {disc,arc,ring}=b
  disc(x+7,y+6,r+4,r+4,'#0c091fb8')
  disc(x,y,r,r,coal)
  disc(x,y,r-3,r-3,gradient(b.c,y-r,r*2,'#ffe3ab','#9f6958','#714b4e','#dd8c53'))
  ring(x,y,r-8,2,'#87574a')
  arc(x,y,r-3,r-3,-2.78,-.3,1.6,'#fff6c4')
  for(let i=0;i<7;i++){
    const a=i*tau/7+.2,h=x+r*.65*Math.cos(a),k=y+r*.65*Math.sin(a)
    disc(h,k+2,r*.197,r*.197,brass);disc(h,k,r*.197,r*.197,film)
    for(let j=-3;j<3;j++)arc(x,y,r*.65+j*2,r*.65+j*2,a-.21,a+.21,1,'#8f495463')
  }
  rosette(b,x,y,r*.31,'#545363')
  bolt(b,x,y,7)
}
function gate(b:Brush,star:boolean){
  const {box,disc,fade,light,spots,wire}=b
  surface(b,false)
  tilt(b,155,88,star?9:-11,()=>{
    fade(-195,-61,390,135,coal,iron,coal)
    box(-195,-50,390,116,'#18112a')
    for(let i=-2;i<3;i++){
      const x=i*118
      fade(x-56,-41,110,88,star?'#ffb256':'#dc855e',star?'#ffe5a4':'#ffe7ae','#db733b')
      spots(x-56,-41,110,88,900,['#9b4f3721','#fff9a325'])
      if(star){
        if(i===0){
          tooth(b,x,2,36,5,'#bd4c35',.09)
          tooth(b,x+1,3,29,5,'#ffdf81',.09)
          wire(umber,1,[x-36,1],[x+33,-12],[x-17,31],[x-4,-37],[x+24,27],[x-36,1])
        }else lettering(b,i===-1?'03':'01',x,4,51,film,'center')
      }else{
        b.ring(x,3,35,2,umber)
        b.ring(x,3,31,1,umber)
        wire('#9f5d4d',1,[x-55,3],[x+53,3])
        box(x,-41,1,88,'#98553b')
        lettering(b,String(4-i),x,6,42,film,'center')
        b.shape('#fdffec75',[x,3],[x+27,-41],[x+54,-41],[x+54,-13])
      }
    }
    for(let i=-9;i<=8;i++)for(const y of [-54,51]){
      box(i*23-6,y,11,8,brass);box(i*23-6,y+1,11,6,'#fffac7')
    }
    for(const y of [-98,68]){
      fade(-210,y,420,31,'#ba8c5f',iron,coal)
      box(-210,y+1,420,2,'#fed282')
      for(const x of [-105,-42,42,105])bolt(b,x,y+13)
      for(let i=-7;i<8;i++)box(i*25,y<0?-68:59,9,9,iron)
    }
  })
  light(150,90,81,'#ffb3405c');disc(245,131,5,5,'#ffdc9138')
}
function projector(b:Brush,n:number):Animate{
  const {box,fade,wire,disc,frame,light}=b
  if(n===1||n===4){
    gate(b,n===4)
    return (c,t)=>{
      const x=150+53*Math.sin(t*1.4)
      halo(c,[x,72],54,'#ffef9c5d')
      dot(c,Math.round(x),48,1,74,'#fff6c242')
    }
  }
  surface(b,true)
  reel(b,24,9,69);reel(b,149,8,63)
  frame(27,49,305,166,'#1b3f51',brass)
  frame(35,58,275,133,enamel,coal)
  for(let i=0;i<10;i++)box(54+10*i,81,5,51,'#151d32')
  for(const x of [45,300])for(const y of [69,167])bolt(b,x,y)
  b.spots(39,61,260,108,1900,['#fffac819','#0d103226'])
  box(52,152,123,12,coal)
  for(let i=0;i<11;i++)box(57+11*i,156,4,4,i<6?brass:iron)
  if(n===0){
    rosette(b,235,116,46,iron)
    rosette(b,235,116,27,'#cf4e36')
    tilt(b,48,53,-7,()=>{
      memo(b,0,0,163,99)
      for(let i=0;i<9;i++)disc(i*18+9,0,3,4,iron)
      box(48,-9,64,25,'#d29a5db3')
      lettering(b,'放完一卷，',16,39,16)
      lettering(b,'确认真的停了。',24,65,16)
      wire('#c35043',2,[59,79],[128,76])
    })
  }else if(n===2){
    for(let i=0;i<3;i++){
      const x=87+i*74
      rosette(b,x,107,34,i===1?'#d7453e':iron)
      const d=i===1?-1:1
      for(let j=0;j<2;j++){
        const h=x+d*(12*j-11)
        b.shape(cream,[h,93],[h+12*d,104],[h,114])
      }
    }
    tilt(b,156,94,8,()=>{
      fade(-45,-14,90,68,coal,iron,coal)
      box(-47,-15,94,7,'#ba7053');box(-47,-15,94,1,'#ffcb8c')
      wire(coal,8,[-34,-7],[-39,-31],[-20,-53],[20,-53],[39,-31],[34,-7])
      wire('#dcc6ac',5,[-34,-7],[-39,-31],[-20,-53],[20,-53],[39,-31],[34,-7])
      wire('#fff4c7',2,[-35,-8],[-40,-32],[-21,-54],[20,-54])
      wire('#c4af9f',3,[-39,-8],[-31,26],[31,26],[39,-8])
    })
  }else{
    tilt(b,154,97,6,()=>{
      fade(-136,-54,263,114,coal,iron,coal)
      for(const x of [-122,-29,92])fade(x,-59,18,124,'#845048','#ffcf88','#845048',film)
      for(let i=0;i<21;i++)fade(-6+i*5,-54,3,114,'#1b213a','#7c8393','#303347',coal)
      fade(-102,-54,72,114,iron,'#9694a0',iron,coal)
      for(const y of [-22,14])wire('#fff4d1',4,[-96,y],[-36,y-2])
      b.shape(cream,[-28,10],[-16,4],[-16,16])
      for(let i=0;i<15;i++)box(-47,i*7-44,8,1,coal)
      disc(123,3,26,56,coal);disc(126,3,20,48,'#38849a')
      disc(129,3,16,43,'#192b48');disc(130,-18,7,18,sea)
      light(130,-18,38,'#96ffea66')
    })
  }
  light(34,27,79,'#ffa05054')
  return (c,t)=>halo(c,n===3?[285,92]:[85,54],43+16*Math.cos(2*t),'#ffc8794f')
}
function screen(b:Brush,n:number):Animate{
  const {box,shape,wire,disc,spots,fade,light}=b
  fade(0,0,320,180,'#ba705c','#d69f72','#784343')
  for(let j=0;j<5;j++){
    box(0,j*42+1,320,2,'#65374059')
    for(let i=0;i<6;i++)box(i*72-j%2*36,j*42+1,1,42,'#57354956')
  }
  spots(0,0,320,180,1600,['#7842362b','#ffdda02d'],3)
  if(n<2){
    const x=n===0?151:57,y=n===0?89:115
    tilt(b,x,y,-5,()=>{
      fade(-230,-141,570,286,'#1d4056','#6098a7','#24577e')
      for(let i=0;i<16;i++){
        const x=b.roll(365)-124
        shape(i%2?'#ffebaa13':'#080a2f26',[x,-114],[x+13,142],[x+33,142])
      }
      box(-17,-119,36,263,'#174368')
      box(-13,-119,28,263,'#5e93ad')
      for(let i=0;i<4;i++){
        const h=i*65-65
        disc(3,h+4,13,11,'#1425498b')
        disc(1,h,12,11,i===1?'#ffba74':iron)
        disc(0,h-1,10,10,i===1?'#fff2ad':'#d2d7b3')
        disc(1,h-1,8,8,i===1?'#cc8654':'#7097a3')
        for(const v of [-2,2])for(const u of [-2,2])disc(u,v+h-1,1.4,1.5,coal)
      }
      const seam=n===1?'#92bac2':'#306a94'
      shape(seam,[62,-38],[187,-38],[187,52],[132,66],[62,55])
      if(n===1){
        disc(153,4,6,30,'#4743718a')
        for(let j=0;j<15;j++)disc(148+b.roll(16),21+b.roll(15),b.roll(5)+1,b.roll(6)+1,'#22368298')
        wire('#eedeba',2,[67,-41],[63,-32],[66,-25],[61,-18])
        tilt(b,45,-75,9,()=>lettering(b,'辛',0,0,15,'#374a66'))
      }else{
        box(58,-43,135,23,'#85c3bd');box(58,-43,135,3,'#35527e')
      }
      for(let i=-119;i<125;i+=6){
        box(-10,i,1,3,'#ffefb6');box(11,i,1,3,'#ffefb6')
        if(i>=-38&&i<54)for(const xx of [61,65,184,188])box(xx,i,1,3,vanilla)
        if(i>0&&i<121)box(64+i,54+Math.round(Math.min(i,120-i)*.2),3,1,vanilla)
      }
      spots(-165,-141,520,274,6100,['#000f2d24','#fffcc822'],2)
    })
    shape('#ffda7163',[0,87],[320,20],[320,52],[0,130])
  }else if(n===2){
    for(let i=0;i<5;i++){
      const y=152-i*27
      wire(umber,2,[156+i*2,y],[222-i*2,y-1])
      lettering(b,String(104+i*8),221,y,11,umber)
    }
    shape(cream,[0,0],[320,0],[320,16],[217,34],[183,72],[152,133],[89,168],[0,174])
    shape('#b98e65',[90,168],[183,72],[152,133])
    shape('#fff2c7',[0,0],[236,0],[112,133],[0,156])
    shape('#e1b583',[0,19],[175,0],[59,85],[0,92])
    wire('#a5785c',1,[1,166],[80,160],[145,127],[177,69],[213,28],[320,9])
    light(129,125,89,'#ffd2828f')
  }else if(n===3){
    fade(0,0,320,180,'#15152a','#3e3541','#1a172b')
    for(const y of [22,154]){box(58,y,203,1,'#e9b78567');tooth(b,160,y,7,4,brass)}
    lettering(b,'特别鸣谢',160,48,18,cream,'center')
    lettering(b,'辛师傅和他的工服',160,80,15,vanilla,'center')
    lettering(b,'陶映',101,117,13,vanilla)
    box(137,130,87,1,cream)
    box(48,3,1,141,'#ffec9a30')
  }else{
    box(34,19,252,137,'#ffe99989')
    box(35,20,250,134,'#fff7c24d')
    light(159,86,112,'#fffac77f')
    wire('#482c34',2,[-6,29],[87,45],[189,46],[320,25])
    for(const x of [85,181]){box(x,32,7,21,umber);box(x,32,4,18,cream)}
    for(let i=0;i<27;i++)disc(b.roll(89),47+b.roll(165),b.roll(24),b.roll(24),'#45293720')
  }
  for(let j=0;j<90;j++)box(0,j*2,320,1,'#2818300c')
  spots(0,0,320,180,3900,['#fffada39','#26163323'])
  return (c,t)=>{
    if(n<2){
      const x=n===0?151:209,y=n===0?89:125,l=6+6*Math.cos(t*4)
      halo(c,[x,y],l*4+4,'#fff79abf')
      pen(c,[[x-l,y],[x+l,y]],'#fffadd',1.3)
      pen(c,[[x,y-l-.8],[x,y+l+.8]],'#fffadd',1)
    }else halo(c,[134,93],105+11*Math.sin(t*5),'#fff4a620')
    for(let i=0;i<8;i++)oval(c,[(i*36+Math.floor(t*3)+20)%310,(45*i+203-Math.floor(t*9))%160+9],1,1,'#fffcd797')
  }
}
export const filmParts=[projector,screen] as const
