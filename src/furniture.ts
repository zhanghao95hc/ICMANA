import {silicon} from './silicon.ts'
import {frameCase} from './officeScreens.ts'
import {glassCase} from './showcaseArt.ts'
import {keepsakeSprite} from './keepsakeArt.ts'
import {isToken} from './tokens.ts'
import { canvas, staticInk, dot, halo, oval, pen, pen3, poly, random, wash } from './isometric.ts'
import type { Ink, Point } from './isometric.ts'
import type { Kind } from './workplace.ts'

const outline='#352f47',ink='#293148',pale='#fff4db',metal='#a6becc',teal='#3a9e9d',warm='#f48361'
const palette=['#edbf8d','#7fc3de','#ee9a97','#a8c87b','#945952']
const paint=(tint:number,base:string)=>tint?palette[tint]:base
export function leaf(c:Ink,x:number,y:number,d:number,h:number,tone:string){
  const end:Point=[x+d,y-h],u=d>0?1:-1
  const tip:Point=[x+d*.7,y-h*.45-5]
  const lower:Point=[x+d*.45-u*2,y-h*.45+3]
  poly(c,[[x,y],[x+d*.33+u*1,y-h*.5-4],tip,[end[0],end[1]-2],end,[x+d*.71,y-h*.39+1],lower],tone,'#274c5255')
  pen(c,[[x,y],[x+d*.5,y-h*.5-1],end],wash(tone,28),1)
}
export function pot(c:Ink,pt:Point,scale:number,tone:string,tree=false,bloom=false){
  const [x,y]=pt
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale)
  const r=random(tree?5:bloom?15:100)
  oval(c,[0,0],15,6,'#3d2f5455')
  poly(c,[[-15,-21],[15,-21],[11,-1],[5,2],[-6,2],[-11,-1]],tone,outline)
  poly(c,[[5,-21],[15,-21],[11,-1],[5,2],[2,1]],wash(tone,-37))
  dot(c,-10,-16,3,11,wash(tone,21))
  oval(c,[0,-21],16,7,wash(tone,-20))
  oval(c,[0,-23],16,7,wash(tone,19))
  oval(c,[0,-23],13,5,'#795345')
  if(tree){
    pen(c,[[0,-21],[2,-42],[-6,-62]],'#674239',6)
    pen(c,[[0,-21],[2,-42],[-6,-62]],'#b27a45',2)
    pen(c,[[1,-33],[13,-47]],'#77523e',3)
    for(let i=0;i<50;i++){
      const a=i*2.37,b=r()*19,x=Math.cos(a)*b,y=Math.sin(a)*b-58
      oval(c,[x,y],6,6,['#326553','#478958','#76a353','#aac955'][Math.min(3,Math.max(0,Math.floor((Math.abs(y)-38-x*.5)/11)))])
    }
    for(let i=0;i<8;i++){
      const x=r()*37-19,y=r()*25-67
      oval(c,[x,y],4,4,'#d76a29');oval(c,[x-1,y-1],3,3,'#ffad3f');dot(c,x-2,y-3,2,2,'#ffe68c')
    }
  }else{
    for(let i=0;i<18;i++){
      const side=i%2===0?-1:1,n=(18-i)/18
      const h=6+n*(24+r()*16),d=side*(r()*17+6)*(1-.26*n)
      const at:Point=[d*.44,-23-h*.48]
      pen(c,[[0,-23],at],'#33725a',2)
      leaf(c,...at,d*.69,h*.3-6,['#27766b','#3c906a','#548e5c','#76ac51','#9ac854'][Math.floor(r()*5)])
    }
    if(bloom)for(let i=0;i<7;i++){
      const x=r()*33-16,y=r()*14-52
      for(let j=0;j<12;j++)oval(c,[x+r()*10-5,y+r()*9-4],3,3,['#9f65b1','#e27e97','#ffc2d4','#ebbbec'][j%4])
    }
  }
  c.restore()
}
function mug(c:Ink,pt:Point,color:string,s=1){
  c.save();c.translate(...pt);c.scale(s,s)
  oval(c,[5,-5],3.5,4,color);oval(c,[5,-5],1.7,2.6,'#85644f')
  dot(c,-5,-9,10,9,color);oval(c,[0,0],5,2,color)
  dot(c,2,-8,3,9,wash(color,-39))
  oval(c,[0,-9],5,2,wash(color,33));oval(c,[0,-9],3.7,1.5,'#69413b')
  c.restore()
}
function display(c:Ink,dir:number,offset:number,variant=0){
  const {box,face,point,line}=pen3(c,dir)
  const v=offset
  box(.15,v,.2,.26,35,2,'#768594')
  box(.18,v,.06,.07,37,10,metal)
  box(.15,v,.087,.83,42,26,'#657287',outline,'#394458','#30364a')
  if(dir===2||dir===3){
    face(.098,v,.8,43,24,'#182e46')
    face(.09,v,.76,44,22,'#184960')
    face(.088,v-.01,.71,45,20,'#173754')
    const clr=['#80e6d9','#a0d9ff','#ffae77','#d1f597'][variant%4]
    face(.082,v,.72,63,2,clr)
    for(let j=0;j<5;j++)face(.08,v-.26,.11,46+3*j,1,j===2?warm:metal)
    for(let j=0;j<4;j++)line([.08,v-.13,47+j*4],[.08,v+.33,47+j*4],'#335d6c')
    const trace:Point[]=[]
    for(let j=0;j<21;j++)trace.push(point(.077,v-.11+.43*j/20,53+3.7*Math.sin(j*.65)))
    pen(c,trace,clr,1.6)
    dot(c,...point(.075,v+.31,43),2,1,'#4cf6ae')
  }else{
    face(.2,v,.69,45,20,'#3f4b62')
    face(.205,v,.55,59,1,'#192c3d')
    face(.205,v,.55,61,1,'#192c3d')
    face(.208,v,.105,51,5,'#89ded5')
    face(.209,v,.05,52,3,'#36445a')
    line([.2,v,51],[.3,v,36],'#172536',2)
    box(.24,v,.05,.073,36,16,'#7e899d')
  }
}
function desk(c:Ink,dir:number,t:number){
  const {box,point,line}=pen3(c,dir)
  const color=paint(t,'#f1c994')
  // Desk is centred on the monitor tile. Leave room for knees on the chair side.
  box(.14,-.435,.59,.072,1,31,metal)
  box(.14,.435,.59,.072,1,31,'#d3d8da')
  box(.19,0,.079,.86,12,15,'#8b9dab')
  box(.285,.295,.32,.31,1,27,'#dae4e6')
  for(let j=0;j<3;j++){
    box(.275,.295,.344,.312,2+j*8,7,'#d2dcda','#46536a')
    line([dir<2?.45:.1,.151,8+j*8],[dir<2?.45:.1,.422,8+j*8],'#ecf0df')
    box(dir<2?.45:.10,.295,.018,.1,5+j*8,1,'#5c6a79')
  }
  box(-.04,0,.84,1.11,29,4,'#c18762',outline)
  box(-.05,0,.86,1.13,32,3,color,outline)
  line([-.48,-.55,35],[-.48,.55,35],wash(color,20),1.5)
  const drawKeyboard=()=>{
    box(-.257,.019,.159,.425,35,1.5,'#455b6d')
    for(let j=0;j<3;j++)for(let k=0;k<8;k++)box(-.31+j*.05,k*.049-.155,.028,.034,37,.2,j===0&&k===7?warm:'#cce0df','')
    box(-.23,.342,.205,.144,35,.7,'#677988')
    oval(c,point(-.25,.34,38),3.5,2.5,'#f9fafa')
    box(-.11,-.36,.21,.177,35,1,pale)
    line([-.19,-.428,36],[-.09,-.428,36],warm,1.5)
  }
  if(dir<2)drawKeyboard()
  display(c,dir,.05,t)
  if(dir>=2)drawKeyboard()
  const side=dir===0||dir===2?-1:1
  if(t===2||t===3)pot(c,point(.22,-.43*side,36),.33,pale)
  else mug(c,point(.23,-.45*side,35),t?warm:pale,.8)
  if(t===1||t===3){
    box(.305,.49*side,.112,.116,35,2,ink)
    line([.31,.49*side,36],[.31,.49*side,62],ink,2)
    line([.31,.49*side,62],[.08,.43*side,67],ink,2)
    oval(c,point(.08,.43*side,65),6,5,t===1?warm:teal)
    oval(c,point(.08,.43*side,62),6,2,'#ffeeb2')
  }
}
function chair(c:Ink,dir:number){
  const {box,point,line}=pen3(c,dir)
  for(let i=0;i<4;i++){
    const end:[number,number,number]=[i%2?.2:-.2,i>1?.18:-.18,2]
    line([0,0,7],end,ink,3);oval(c,point(...end),3,2,outline)
  }
  box(0,0,.07,.07,4,12,'#777789')
  box(0,0,.47,.45,15,6,'#485575')
  box(-.2,0,.1,.44,19,27,'#55617b')
  const {face}=pen3(c,dir)
  const v=dir<2?-.14:-.26
  face(v,0,.36,24,17,'#2d415b')
  for(let i=0;i<4;i++)face(v,0,.32,26+i*4,1.35,'#516b85')
  box(-.2,0,.13,.41,44,4,'#64788f')
  for(const side of [-.23,.23]){
    line([0,side,21],[0,side,29],ink,2)
    line([-.09,side,29],[.08,side,29],'#455167',3)
  }
}
let lampDisc:HTMLCanvasElement|undefined
function object(c:Ink,k:Kind,dir:number,t:number){
  const {box,point,face,line}=pen3(c,dir)
  const col=(base:string)=>paint(t,base)
  const flip=dir<2?1:-1,front=flip===1
  if(isToken(k))return keepsakeSprite(c,k,dir,col)
  const main=col('#e8bb8c')
  switch(k){
    case 'nightFrame':case 'console':return frameCase(c,k,dir,col)
    case 'waferLamp':{
      const band=col('#479f9e')
      box(0,0,.68,.68,0,7,ink,outline)
      box(0,0,.61,.61,7,4,band)
      box(0,0,.61,.61,11,2,'#cdfff0')
      box(0,0,.61,.61,13,8,'#315372')
      box(0,0,.45,.45,21,4,'#dfb480')
      box(0,0,.24,.24,25,26,band)
      box(.24,0,.035,.21,21,2,'#ffe7be')
      c.save()
      c.translate(0,-56)
      c.rotate(dir%2?-.27:.27)
      halo(c,[0,0],42,'#53dce299')
      oval(c,[0,0],24,30,outline)
      oval(c,[0,0],22,29,'#ffda98')
      oval(c,[0,0],21,28,ink)
      lampDisc??=silicon()
      c.imageSmoothingEnabled=true
      c.imageSmoothingQuality='high'
      c.drawImage(lampDisc,-20,-27,40,54)
      c.beginPath();c.ellipse(0,0,20,27,0,0,Math.PI*2);c.clip()
      for(let n=-22;n<23;n+=6)dot(c,n,-28,1,56,'#15284a98')
      for(let n=-22;n<23;n+=6)dot(c,-21,n,42,1,'#192340a6')
      poly(c,[[-19,-23],[-8,-25],[14,20],[9,24]],'#fff5ee3f')
      c.restore()
      for(const side of [-1,1]){
        const x=side*14
        pen(c,[[side*7,-22],[x,-27],[x,-38]],ink,5)
        pen(c,[[side*7,-22],[x,-27],[x,-38]],'#d2a775',2)
        oval(c,[x,-37],3,2,'#ffe7a4')
      }
      return
    }
    case 'showcase':return glassCase(c,dir,col)
    case 'starfish':{
      const red=col('#dc6246')
      box(0,0,.68,.68,0,6,'#6a4140',outline)
      box(0,0,.55,.55,6,5,'#e9a350',outline)
      box(0,0,.49,.49,11,3,'#3d6268')
      c.save()
      c.scale(dir===1||dir===2?-1:1,1)
      pen(c,[[-15,-13],[-15,-81],[-10,-86],[10,-86]],outline,5)
      pen(c,[[-15,-13],[-15,-81],[-10,-86],[10,-86]],'#d99b4c',2)
      pen(c,[[6,-86],[6,-64]],'#835238',2)
      halo(c,[3,-54],38,'#ffb747bb')
      poly(c,[[14,-56],[25,-69],[30,-71],[27,-56],[32,-46],[20,-47]],red,outline)
      poly(c,[[1,-62],[8,-73],[17,-72],[12,-60]],red,outline)
      oval(c,[1,-54],21,14,'#784137')
      oval(c,[1,-55],20,12,red)
      oval(c,[0,-54],18,9,'#ffd05e')
      for(let x=-6;x<=12;x+=6)pen(c,[[x,-64],[x+3,-55],[x,-45]],red,1.5)
      oval(c,[-11,-55],7,7,'#ffe491')
      oval(c,[-12,-56],4,4,ink)
      dot(c,-14,-58,2,2,pale)
      pen(c,[[4,-42],[4,-29]],'#bc5741',2)
      poly(c,[[4,-34],[9,-25],[4,-21],[-2,-25]],'#ffd065',red)
      c.restore()
      return
    }
    case 'owl':{
      box(0,0,.65,.65,0,5,col('#af6b50'),outline)
      box(0,0,.51,.51,5,23,col('#685074'),outline)
      box(0,0,.6,.6,28,4,'#e6ad6c')
      face(.27*flip,0,.32,11,10,'#eccb78',outline)
      const gold=col('#d98949')
      c.save()
      c.scale(dir===1||dir===3?-1:1,1)
      oval(c,[0,-51],17,22,outline)
      oval(c,[0,-51],15,21,gold)
      oval(c,[0,-50],12,17,'#ffda94')
      for(const side of [-1,1]){
        poly(c,[[side*13,-64],[side*23,-54],[side*21,-39],[side*12,-35]],wash(gold,-34),outline)
        for(let f=0;f<3;f++)pen(c,[[side*15,-54+5*f],[side*20,-50+5*f]],'#f9b970')
        poly(c,[[side*6,-75],[side*17,-83],[side*17,-63]],gold,outline)
        oval(c,[side*6,-34],4,3,'#dc8e46')
      }
      for(let i=0;i<8;i++)dot(c,((i%3)-1)*6-1,-55+Math.floor(i/3)*5,3,2,gold)
      oval(c,[0,-65],19,13,gold)
      for(const q of [-8,8]){
        oval(c,[q,-66],8,8,'#ffdfa1')
        oval(c,[q,-66],6,6,'#16394d')
        dot(c,q-3,-70,4,3,'#fff6da')
      }
      poly(c,[[-3,-61],[2,-61],[0,-55]],'#a45332')
      c.restore();return
    }
    case 'lighthouse':{
      const red=col('#ce513c')
      box(0,0,.69,.69,0,8,'#629396',outline)
      box(0,0,.52,.52,8,7,'#b98559',outline)
      for(let n=0;n<5;n++){
        const w=.36-n*.029
        box(0,0,w,w,15+10*n,10,n%2?red:pale,outline)
        if(n%2===0)face(w*.51*flip,0,.065,17+10*n,6,'#465776')
      }
      box(0,0,.37,.37,65,4,metal,outline)
      box(0,0,.23,.23,69,14,'#ffe098',outline,'#fff1ac','#ffd159')
      for(const a of [-1,1])for(const b of [-1,1])line([a*.12,b*.12,69],[a*.12,b*.12,83],outline,1.5)
      box(0,0,.33,.33,82,4,red,outline)
      box(0,0,.21,.21,86,4,red)
      box(0,0,.06,.06,90,6,outline)
      for(const u of [-.25,.25])box(u,.14,.08,.1,8,5,teal)
      halo(c,[0,-76],22,'#ffd766d6')
      return
    }
    case 'greenhouse':{
      const bronze=col('#af8257')
      for(const u of [-.22,.22])for(const v of [-.32,.32])box(u,v,.07,.07,0,27,bronze)
      box(0,0,.62,.82,24,5,bronze,outline)
      box(0,0,.5,.73,29,6,'#577653')
      for(const r of [-1,1]){
        const p=point(.015,r*.17,34)
        for(let i=0;i<7;i++)leaf(c,p[0],p[1],(i-3)*4,9+Math.sin(i*7)*7+i*1.6,['#90b853','#417359','#c2de78'][i%3])
        oval(c,[p[0]-3,p[1]-17],3,3,r<0?'#ff9552':'#ffeb92')
      }
      for(const u of [-.29,.29]){
        poly(c,[point(u,-.39,29),point(u,.39,29),point(u,.39,60),point(u,-.39,60)],'#90f8de33',bronze,2)
        poly(c,[point(u,-.39,60),point(u,.39,60),point(0,.39,83),point(0,-.39,83)],'#d6ffff55',bronze,2)
        line([u,0,29],[u,0,60],bronze,2)
        line([u,0,60],[0,0,83],bronze,2)
      }
      line([0,-.44,83],[0,.44,83],bronze,3)
      line([.29,-.24,60],[0,-.24,83],'#f7fffa',3)
      return
    }
    case 'drafting':{
      const wood=col('#dda66f')
      for(const v of [-.32,.32]){
        line([-.32,v,0],[.18,v,58],outline,5)
        line([.33,v,0],[-.19,v,34],ink,5)
        line([-.29,v,3],[.29,v,3],metal,3)
      }
      const board=(u:number,v:number,z=0)=>point(u,v,49+u*44+z)
      const sheet=(dx:number,dy:number,z:number)=>[board(-dx,-dy,z),board(-dx,dy,z),board(dx,dy,z),board(dx,-dy,z)]
      poly(c,sheet(.35,.44,0),wood,outline,2)
      poly(c,sheet(.29,.38,1),pale,outline)
      for(let i=-2;i<=2;i++)pen(c,[board(-.24,i*.12,1),board(.23,i*.12,1)],'#6d9caa')
      for(let i=-1;i<=1;i++)pen(c,[board(i*.15,-.35,1),board(i*.15,.3,1)],'#8b9fa2')
      pen(c,[board(-.23,.26,2),board(-.12,.02,2),board(.12,.02,2),board(.12,-.28,2)],'#ba594b',2)
      pen(c,[board(-.32,-.43,2),board(-.32,.43,2)],ink,3)
      return
    }
    case 'radio':{
      const wood=col('#ba7356')
      for(const v of [-.27,.27])for(const u of [-.25,.25])box(u,v,.055,.055,0,33,wood)
      box(0,0,.61,.72,26,6,wood)
      box(0,0,.67,.81,32,4,'#f8ce90')
      box(0,0,.4,.66,36,26,wood,outline)
      face(flip*.21,-.13,.32,39,18,'#754738')
      for(let q=0;q<6;q++)face(flip*.212,-.13,.31,40+q*3,1,'#f1b877')
      face(flip*.21,.17,.21,51,7,'#ffda87')
      for(const v of [.11,.24]){
        oval(c,point(.215*flip,v,44),3,3,outline)
        dot(c,...point(.216*flip,v,45),2,1,metal)
      }
      line([-.08,-.2,62],[-.08,-.37,87],metal,2)
      oval(c,point(-.08,-.37,87),2,2,warm)
      return
    }
    case 'telescope':{
      for(const a of [[.32,.21],[-.35,.2],[0,-.35]]){
        line([a[0],a[1],1],[0,0,52],outline,5)
        line([a[0],a[1],3],[0,0,52],col('#dba875'),3)
      }
      box(0,0,.13,.13,48,12,metal)
      const end=point(.39,0,78),rear=point(-.34,0,52)
      const tube=(x:number,y:number,z:number,tone:string)=>pen(c,[point(x,0,64+x*36),point(y,0,64+y*36)],tone,z)
      tube(-.45,.44,7,outline);tube(-.28,.39,14,outline);tube(-.27,.37,12,col('#fff8dc'))
      tube(.32,.45,17,ink);tube(-.18,-.1,14,teal);tube(.09,.14,14,teal)
      oval(c,end,6,9,outline)
      if(front){oval(c,end,5,7,'#6bcade');dot(c,end[0]-1,end[1]-3,3,3,'#cfffff')}
      oval(c,rear,4,5,'#34485b')
      return
    }
    case 'fountain':{
      box(0,0,.81,.81,0,10,col('#92a9b9'),outline)
      box(0,0,.67,.67,10,1,'#71d5d4',outline)
      for(const v of [-1,1])for(const u of [-1,1])box(.19*u,.19*v,.07,.07,11,1,'#c6ffed')
      box(.09,0,.15,.18,11,30,metal)
      box(.08,0,.45,.45,32,6,col('#cbdae2'))
      box(.08,0,.4,.4,38,1,'#8fe8f8')
      box(.075,0,.06,.06,39,14,teal)
      for(const a of [-1,0,1]){
        pen(c,[point(.08,0,52),point(.08,a*.09,56),point(.08,a*.15,50),point(.08,a*.17,39)],'#bef5ff',2)
        line([.27,a*.1,39],[.28,a*.1,11],'#c6fffbbb',2)
      }
      for(const v of [-.22,.22])box(-.17,v,.08,.07,11,3,'#497157')
      return
    }
    case 'desk':return desk(c,dir,t)
    case 'camera':{
      // Tripod, quick-release plate, lens hood and a hinged preview screen.
      for(const [x,y] of [[-.31,-.23],[.02,.36],[.36,-.18]]){
        line([0,0,47],[x,y,1],ink,4)
        line([x*.46,y*.46,24],[x*.83,y*.83,8],metal,2)
        line([0,0,22],[x*.64,y*.64,17],ink,2)
        oval(c,point(x,y,1),4,2,outline)
      }
      box(0,0,.18,.22,46,9,col(warm),outline)
      box(0,0,.28,.54,54,17,'#424c64',ink)
      box(0,0,.15,.25,71,6,ink,outline)
      box(0,-.18,.075,.12,71,2,warm)
      if(front){
        box(.23,0,.25,.32,56,14,'#27344b',ink)
        const [x,y]=point(.38,0,63)
        oval(c,[x,y],9,12,ink);oval(c,[x,y],7,10,metal)
        oval(c,[x,y],6,9,'#28324f');oval(c,[x,y],4,6,teal)
        oval(c,[x-2,y-3],1.8,2,pale)
      }else{
        face(-.15,.036,.37,56,12,'#1a3047',ink)
        face(-.16,.036,.32,57,10,'#8cd7e6')
        face(-.17,.036,.32,57,4,'#51937d')
        dot(c,...point(-.18,-.18,66),3,3,warm)
      }
      return
    }
    case 'herbs':{
      for(const edge of [-.38,.38]){
        line([.21,edge,0],[-.19,edge,64],'#66484a',4)
        line([-.25,edge,0],[-.17,edge,64],'#895539',4)
      }
      for(let level=0;level<3;level++){
        const z=7+level*21,d=.15-level*.13
        box(d,0,.36,.92,z,4,col('#d89764'),outline)
        for(const v of [-.3,0,.3])pot(c,point(d,v,z+5),level===2?.45:.37,v===0?'#f4dfbe':'#c76c46',false,level===2&&v===.3)
        face(d+flip*.19,0,.88,z,2,'#f2ca9d')
      }
      return
    }
    case 'rocker':{
      for(const edge of [-.29,.29]){
        pen(c,[-.44,-.25,0,.25,.44].map(u=>point(u,edge,u*u*39+2)),'#674443',5)
        for(const d of [-.17,.17])line([d,edge,3],[d,edge,22],'#d6965d',4)
      }
      box(0,0,.72,.7,15,5,main,outline)
      box(.02,0,.64,.67,20,7,col('#e79b74'))
      for(const edge of [-.32,.32]){
        line([.24,edge,19],[.24,edge,32],'#ab6948',3)
        box(-.025,edge,.64,.07,31,3,main)
      }
      for(let i=0;i<6;i++)box(-.255-.026*i,0,.13,.69,25+i*5,5.5,col('#f6bc82'))
      box(-.23,0,.13,.43,27,14,'#a1cfbc',outline)
      box(-.37,0,.16,.76,54,4,main,outline)
      return
    }
    case 'oven':case 'signal':{
      const hot=k==='oven'
      box(0,0,.67,.8,1,25,col(hot?'#6e879b':'#c18a60'),outline)
      for(let i=0;i<2;i++){
        face(flip*.34,0,.73,4+i*10,9,hot?'#768698':'#926553',ink)
        face(flip*.35,0,.16,9+i*10,1.5,pale)
      }
      box(0,0,.76,.9,25,4,metal,ink)
      if(hot){
        box(0,0,.61,.74,29,41,'#d3d8d6',ink)
        face(.315*flip,-.073,.47,34,31,'#456377',ink)
        face(.32*flip,-.073,.39,36,26,'#753f37')
        for(let i=0;i<3;i++){
          face(.326*flip,-.073,.33,39+i*7,3,'#da754d')
          face(.33*flip,-.073,.27,41+i*7,1.5,'#ffdb9a')
        }
        face(.32*flip,.245,.14,53,11,ink)
        face(.33*flip,.245,.1,58,3,'#a1e9c1')
        for(let i=0;i<2;i++)oval(c,point(.34*flip,.245,39+8*i),2.6,3,i===1?warm:teal)
        for(let i=0;i<5;i++)box(-.16+i*.072,0,.026,.52,70,.4,ink,'')
      }else{
        box(0,-.1,.46,.52,29,24,'#597590',ink)
        face(flip*.242,-.1,.47,32,18,'#152d49',ink)
        for(let i=0;i<7;i++)face(flip*.25,-.27+i*.057,.037,34,Math.abs(11*Math.cos(.9*i))+2,i===4?warm:'#75ecd4')
        box(0,.28,.26,.17,29,22,col('#fcbb61'),outline)
        line([0,.27,50],[0,.27,79],ink,2)
        oval(c,point(0,.27,79),3,3,warm)
        pen(c,[point(.19,.27,46),point(.28,.31,35),point(.42,.17,28),point(.39,.05,38)],ink,2)
        box(-.12,-.06,.15,.35,53,3,metal,ink)
      }
      return
    }
    case 'plant':case 'flowers':case 'citrus':return pot(c,[0,0],k==='flowers'?.87:1.04,col(k==='citrus'?'#d97d57':'#f1dfc2'),k==='citrus',k==='flowers')
    case 'lamp':{
      oval(c,[0,-1],14,6,ink);oval(c,[0,-3],12,5,'#857164')
      dot(c,-2,-61,4,60,ink);dot(c,-1,-61,2,59,'#dbbc81')
      halo(c,[0,-58],60,'#ffda6e8a')
      poly(c,[[-10,-74],[10,-74],[17,-53],[0,-50],[-17,-53]],col('#ffb752'),outline)
      poly(c,[[-10,-74],[1,-74],[3,-53],[-17,-53]],'#ffdc8f')
      oval(c,[0,-74],10,3,'#ffe6a5');oval(c,[0,-53],17,5,'#fff5cb')
      return
    }
    case 'rug':case 'runner':{
      const m=k==='rug'?0:.5,w=k==='rug'?.99:1.99
      box(m,0,w,.98,0,.2,col(k==='rug'?'#e89373':'#617c9d'),'#f1e2d5')
      box(m,0,w-.1,.87,.4,0,col(k==='rug'?'#df8262':'#506889'),'#f4d8a480')
      for(let i=0;i<9;i++)for(const e of [-1,1]){
        const x=m+(w/2-.12)*e
        line([x,-.35+.087*i,.6],[x+e*.065,-.35+.087*i,.6],'#f8dd9a',1)
      }
      return
    }
    case 'sofa':{
      const base=col('#6fa5b4'),edge=wash(base,-54)
      for(const d of [-.33,1.33])for(const e of [-.29,.29])box(d,e,.089,.09,0,6,ink)
      box(.5,0,1.9,.86,5,12,wash(base,-18),outline)
      const back=()=>{
        for(let j=0;j<2;j++){
          box(j,-.31,.95,.19,13,28,wash(base,-3),outline)
          box(j,-.233,.84,.17,17,21,wash(base,8))
          line([j-.4,-.232,40],[j+.4,-.232,40],wash(base,35),1.7)
          for(const v of [-.35,-.09,.17]){
            const at=point(j+v+.07,-.14,33)
            oval(c,at,1.65,1.7,edge);dot(c,at[0],at[1]+1,2,1,'#d0f1fdab')
          }
          line([j-.43,-.41,17],[j+.43,-.41,17],edge,1)
        }
      }
      const facing=dir===0||dir===3
      if(facing)back()
      for(let j=0;j<2;j++){
        const u=.08+.84*j
        box(u,.101,.804,.6,15,7,wash(base,19))
        line([u-.38,.405,20],[u+.38,.405,20],wash(base,24))
        line([u-.38,.405,16],[u+.38,.405,16],edge)
      }
      for(const u of [-.37,1.37]){
        box(u,0,.17,.89,13,16,base)
        box(u,0,.18,.89,27,3,wash(base,16))
        line([u,-.39,30],[u,.39,30],wash(base,39),1.5)
      }
      // A small wool blanket folds over the seat and ends in a fringed hem.
      const cloth=(l:number,r:number,tone:string,trim?:string)=>{
        poly(c,[point(l,-.09,22),point(r,-.09,22),point(r+.06,.415,23),point(l+.06,.415,23)],tone,trim)
        poly(c,[point(l+.06,.415,23),point(r+.06,.415,23),point(r+.08,.445,8),point(l+.08,.445,8)],wash(tone,-28),trim)
      }
      cloth(.58,.95,'#f1b473','#985f52')
      for(const x of [.624,.716,.864])cloth(x,x+.04,'#fff0b9')
      for(const v of [.12,.285,.34])line([.63,v,24],[.99,v,24],'#af605c',1.8)
      for(const z of [10,16,19])line([.655,.434,z],[1.018,.434,z],z===10?pale:'#9c4447',1.4)
      for(let i=0;i<6;i++)line([.67+i*.065,.444,8],[.67+i*.065,.445,5+i%2],pale,1.6)
      // Soft outlines and a stitched diamond on each woven cushion.
      const pillow=(u:number,h:number,color:string,pattern:string)=>{
        const p=(x:number,y:number)=>point(u+x,.108-y*.15,22+h*y)
        poly(c,[p(-.19,0),p(-.145,.39),p(-.19,1),p(0,.93),p(.19,1),p(.154,.55),p(.19,0),p(0,.074)],color,'#564252')
        pen(c,[p(-.15,.85),p(0,.87),p(.145,.91)],wash(color,29),1.5)
        pen(c,[p(-.15,.12),p(-.03,.17),p(.15,.1)],wash(color,-37),1.3)
        poly(c,[p(-.085,.54),p(0,.79),p(.085,.54),p(0,.3)],pattern)
        oval(c,p(0,.54),1.4,1.2,color)
      }
      pillow(-.025,20,'#ffd18a','#a85145')
      pillow(1.125,18,'#fff0d9','#508b8d')
      if(!facing)back()
      return
    }
    case 'shelf':{
      const oak=col('#bf875f'),lip=wash(main,-18)
      box(0,0,.49,.94,0,74,oak,outline)
      face(flip*.255,0,.86,5,65,front?'#684353':'#73545a')
      for(const v of [-.47,.47]){
        box(0,v,.54,.058,0,74,oak)
        line([flip*.28,v,3],[flip*.28,v,73],main,2)
      }
      const r=random(94)
      for(let i=0;i<3;i++){
        const z=6+i*21
        box(0,0,.57,1,z-2,2,main)
        line([flip*.30,-.45,z],[flip*.30,.45,z],pale)
        const n=i===2?5:i===1?6:8
        for(let b=0;b<n;b++){
          const v=-.35+b*.097,h=11+r()*7
          const tone=['#e8c89e','#758cb2','#7baea6','#e27659','#f6ddb5','#427587'][Math.floor(r()*6)]
          face(flip*.275,v,.088,z,h,tone,outline)
          face(flip*.28,v,.068,z+3,1.5,'#ede6d4')
          if((i+b)%3===0)face(flip*.28,v,.053,z+h-6,4,pale)
          if((i+b)%3===1)face(flip*.28,v,.073,z+h-3,1,lip)
        }
        if(i===2)for(let j=0;j<3;j++){
          const v=.28-.019*(j%2)
          face(.284*flip,v,.274,z+4*j,3.5,['#ffca81','#8bc4b6','#ee906e'][j],outline)
          face(.291*flip,v,.21,z+4*j+1.3,1.6,pale)
        }
        if(i===1){
          face(.278*flip,.315,.225,z,13,'#b38860',outline)
          face(.283*flip,.315,.13,z+7,5,pale)
          face(.285*flip,.315,.084,z+9,1,ink)
        }
      }
      const sideV=dir===0||dir===3?.467:-.467
      box(0,sideV,.541,.061,0,72,oak,outline)
      for(const u of [-.21,.20])line([u,sideV*1.068,4],[u,sideV*1.068,68],wash(oak,-49))
      for(const z of [10,63])oval(c,point(0,sideV*1.07,z),1.15,1.15,lip)
      box(0,0,.58,1,71,4,main)
      for(let i=0;i<2;i++){
        const v=-.216+i*.034,z=75+i*3
        box(0,v,.33,.277,z,2,pale)
        box(0,v,.344,.288,z+2,1,i?'#597599':'#af6a4e')
      }
      pot(c,point(0,.21,75),.38,'#fff2ee')
      return
    }
    case 'partition':{
      for(const v of [-.35,.35])box(0,v,.47,.05,0,2,metal)
      box(0,0,.078,1,3,54,metal)
      face(flip*.044,0,.935,6,48,col('#588e91'))
      for(let i=0;i<7;i++)face(flip*.05,(i-3)*.118,.013,9,42,'#ffffff30')
      for(const v of [-.15,0,.15])face(flip*.05,v,.115,32+v*19,7,v===0?'#fdcd7c':pale)
      return
    }
    case 'board':{
      for(const v of [-.36,.36]){
        box(0,v,.46,.05,0,2,ink);box(0,v,.04,.04,1,64,metal)
      }
      box(0,0,.079,1,19,43,'#8098ab',outline)
      face(flip*.05,0,.94,22,37,col('#fff8e9'))
      for(let j=0;j<3;j++){
        face(flip*.052,-.30+j*.19,.14,43,10,[warm,teal,'#e5b055'][j])
        for(let n=0;n<3;n++)face(flip*.053,-.30+j*.19,.126,29+n*4,1,'#527a99')
      }
      face(flip*.05,.315,.11,26,27,'#9fceba')
      box(flip*.05,.12,.095,.59,19,2,ink)
      return
    }
    case 'server':{
      box(0,0,.73,.68,0,76,col('#475a71'),outline)
      face(flip*.37,0,.615,3,70,'#1c3040')
      for(let i=0;i<8;i++){
        const z=6+i*8
        face(flip*.38,0,.57,z,6,'#354765')
        for(let j=0;j<4;j++)face(flip*.39,-.195+j*.07,.03,z+1,4,'#132c3f')
        face(flip*.39,.15,.06,z+2,2,i===3?warm:'#5cf9df')
        face(flip*.39,.235,.04,z+2,2,'#ffd378')
      }
      for(let i=0;i<6;i++)box(i*.08-.2,0,.03,.46,76,.2,ink)
      return
    }
    case 'aquarium':{
      box(0,0,.62,.89,0,23,col('#94725c'),outline)
      box(0,0,.69,.97,23,3,ink)
      box(0,0,.65,.93,26,29,'#95e3da',outline,'#53b7bc','#3486a6')
      for(let i=0;i<5;i++){
        const x=i*11-22, y=-34+Math.abs(x)*.4
        leaf(c,x,y,i%2===1?-4:4,17,'#429b87')
        oval(c,[x,y-8-i%3*5],4,2,i%2===1?'#ffc854':pale)
        dot(c,x+7,y-21,1,2,'#efffff')
      }
      box(0,0,.72,1,55,4,ink);box(0,0,.59,.87,59,.3,'#5e96a3')
      return
    }

    case 'water':{
      box(0,0,.45,.53,0,47,col('#dde8eb'),outline)
      face(flip*.234,0,.38,24,18,'#455266')
      face(flip*.24,-.1,.045,35,6,warm);face(flip*.24,.1,.045,35,6,'#6bd5ec')
      box(0,0,.5,.57,46,3,metal)
      dot(c,-11,-68,22,17,'#6db7d1')
      oval(c,[0,-51],11,4,'#609ab9');oval(c,[0,-68],11,5,'#b5e9ff')
      dot(c,-8,-68,3,14,'#ceedfa')
      return
    }
    case 'copier':{
      box(0,0,.69,.72,0,40,col('#e7efe7'),outline)
      for(let j=0;j<3;j++){
        face(flip*.352,0,.62,4+8*j,7,'#93aec3')
        face(flip*.355,0,.2,8+8*j,1,ink)
      }
      box(0,0,.67,.69,40,9,ink)
      box(0,0,.77,.76,49,5,'#f6ecdd')
      box(.275,0,.14,.36,54,1,teal)
      box(-.11,0,.43,.5,54,2,metal);box(-.11,0,.38,.45,56,2,pale)
      return
    }
    case 'coffee':case 'bench':case 'award':case 'vinyl':{
      const lab=k==='bench',z=k==='award'?28:34
      box(0,0,.69,.87,0,z-2,col(lab?'#829cae':'#b87e5b'),outline)
      for(const v of [-.202,.202]){
        face(flip*.349,v,.377,4,z-9,col(lab?'#708391':'#96614d'),outline)
        face(flip*.35,v,.1,z-11,1.6,pale)
      }
      box(0,0,.81,.966,z-3,4,main,outline)
      if(lab){
        box(0,-.134,.52,.64,z+1,28,'#d8d7cf',outline)
        for(let i=0;i<6;i++)box(-.135+.05*i,-.148,.021,.32,z+29,.2,'#778797','')
        for(let i=0;i<5;i++){
          const v=dir===0||dir===3?.189:-.457
          line([-.174,v,44+i*2.5],[.058,v,44+i*2.5],'#596472')
        }
        const side=dir===0||dir===3?.19:-.459
        line([-.137,side,57],[.16,side,57],'#c17a51',2)
        line([.085,side,58],[.2,side,58],pale)
        face(flip*.27,-.18,.42,z+5,20,ink,outline)
        const trace:Point[]=[]
        for(let i=0;i<=16;i++)trace.push(point(flip*.29,-.36+i*.022,z+14+Math.sin(i*.91)*5))
        pen(c,trace,'#75ffe3',1.8)
        for(let j=0;j<3;j++)oval(c,point(flip*.29,.105,z+6+j*7),2,2,j!==2?'#fee393':warm)
        box(0,.34,.45,.195,z+1,14,'#abc4ce',outline)
        face(flip*.24,.34,.19,z+8,6,ink)
        face(flip*.25,.34,.12,z+10,2,'#93ffbd')
        pen(c,[point(flip*.29,.07,z+7),point(flip*.415,.07,z),point(flip*.45,.29,z-4),point(flip*.46,.45,z+2)],warm,1.6)
      }else if(k==='vinyl'){
        box(0,0,.62,.655,z+1,6,'#bd774d',outline)
        box(0,0,.57,.61,z+7,1,ink)
        oval(c,[0,-z-10],15,8,'#121323');oval(c,[0,-z-10],5,3,warm)
        pen(c,[[20,-z-7],[14,-z-18],[6,-z-13]],pale,2)
      }else if(k==='award'){
        box(0,0,.44,.471,z+1,4,ink)
        dot(c,-3,-z-26,6,24,metal)
        const disk=point(0,0,z+29)
        oval(c,disk,18,21,outline);oval(c,disk,17,20,'#e89c4f')
        oval(c,disk,15,18,'#e4bd70')
        c.save();c.beginPath();c.ellipse(...disk,15,18,0,0,Math.PI*2);c.clip()
        for(let d=-3;d<=3;d++){
          dot(c,d*5,-z-50,1,40,'#9b6455')
          dot(c,-18,-z-29+d*5,36,1,'#915547')
        }
        poly(c,[[-18,-z-46],[2,-z-46],[-15,-z-12],[-22,-z-12]],'#ffe39d89')
        c.restore()
      }else{
        // Keep the bean tin, cup and dispenser on the visible counter edge
        // for all four rotations. Drawing a far-side jar last makes it float.
        const near=dir===0||dir===3?1:-1
        const v=(offset:number)=>offset*near
        const bin=point(-flip*.182,v(.312),z+1)
        oval(c,bin,7,3,ink);dot(c,bin[0]-7,bin[1]-13,14,13,'#ad6c40')
        dot(c,bin[0]-4,bin[1]-13,6,13,'#dc9456')
        oval(c,[bin[0],bin[1]-13],7.7,3.7,'#683c3a')
        dot(c,bin[0]-3,bin[1]-15,5,2,main)
        dot(c,bin[0]-5,bin[1]-9,8,5,pale)
        dot(c,bin[0]-3,bin[1]-7,5,1,'#754433')
        box(0,v(-.085),.47,.53,z+1,26,'#343341',outline)
        face(flip*.25,v(-.085),.42,z+5,13,'#172636')
        face(flip*.26,v(-.085),.39,z+19,5,'#df8a53')
        face(flip*.27,v(-.12),.065,z+10,9,metal)
        for(let i=0;i<3;i++)face(flip*.27,v(-.19+.096*i),.055,z+20,2.5,i===1?'#adffe0':pale)
        box(0,v(-.086),.5,.549,z+26,2,'#625766',outline)
        for(let i=0;i<5;i++)box(-.128+i*.062,v(-.123),.022,.29,z+28,.3,'#3c354d','')
        box(flip*.31,v(-.08),.15,.412,z+1,2,'#727882',ink)
        mug(c,point(flip*.308,v(-.11),z+3),pale,.63)
        mug(c,point(flip*.21,v(.33),z+1),teal,.82)
      }
      return
    }
  }
}
// Reuse exact same projections in the catalogue, floor, and temporary preview.
const sprites=new Map<string,HTMLCanvasElement>()
export function sprite(kind:Kind|'chair',dir=0,tint=0){
  const key=[kind,dir,tint].join('-')
  const cached=sprites.get(key)
  if(cached)return cached
  const page=canvas(224,188),c=staticInk(page)
  c.translate(112,116);c.lineJoin='round'
  if(kind==='chair')chair(c,dir)
  else object(c,kind,dir,tint)
  sprites.set(key,page)
  if(sprites.size>180)sprites.delete(sprites.keys().next().value!)
  return page
}
export function drawSprite(c:Ink,k:Kind|'chair',at:Point,dir=0,tint=0){
  c.drawImage(sprite(k,dir,tint),Math.round(at[0])-112,Math.round(at[1])-116)
}

