import { dot, gradient, halo, iso, oval, pen, pen3, poly, random } from './isometric.ts'
import type { Ink, Point } from './isometric.ts'
import type { Town } from './model.ts'
import { entrance } from './workplace.ts'
import { leaf } from './furniture.ts'

const dark='#283649',copper='#c98853',cream='#ffedbf',lamp='#ffca77'
const at=(left:boolean,u:number,z:number)=>left?iso(-.5,u-.5,z):iso(u-.5,-.5,z)

// All the small fittings use the plane of the glass or doorway. These live
// above the skirting, outside the placing and path-finding grids.
function frame(c:Ink,left:boolean,u:number,z:number){
  c.save()
  c.translate(...at(left,u,z))
  c.transform(1,left?-.5:.5,0,1,0,0)
}

function wallPrint(c:Ink,town:Town,n:number,night:boolean){
  frame(c,true,n+1.66,71)
  const bay=town==='bay'
  dot(c,-17,-24,36,54,'#13263d70')
  dot(c,-17,-27,34,52,dark)
  dot(c,-16,-26,32,50,cream)
  dot(c,-13,-23,26,39,gradient(c,-23,39,bay?'#32577e':'#60476b',bay?'#8ec4c9':'#e29582','#ffcf8d'))
  oval(c,[6,-12],5,5,'#ffdfa0')
  for(let i=0;i<4;i++)dot(c,-11+i*2,-13+i*3,10-i,1,'#fff8e7a1')
  dot(c,-13,4,26,12,'#476e85')
  if(bay){
    poly(c,[[-13,9],[0,4],[3,11],[13,13],[13,16],[-13,16]],'#2c435d')
    poly(c,[[-8,7],[-6,-9],[-3,-9],[-1,7]],'#fce2b4')
    dot(c,-7,-1,5,4,'#d4634d')
    dot(c,-8,-8,7,2,'#b04f44')
    dot(c,-7,-11,5,3,cream)
    dot(c,-8,-12,7,1,dark)
  }else{
    poly(c,[[-13,8],[-5,2],[2,-6],[13,9]],'#596081')
    for(let i=0;i<3;i++){
      dot(c,-12+i*9,7,7,2,cream)
      dot(c,-12+i*9,10,2,6,dark)
    }
  }
  for(let i=0;i<5;i++)dot(c,(i*5)%11-1,5+i*2,3,1,'#ffdea9')
  dot(c,-8,19,12,1,copper);dot(c,6,19,2,1,copper)
  if(night)dot(c,-13,-23,26,39,'#352e5929')
  c.restore()
}


// The print beside the front door in Linjin becomes a shadow box. Its
// contents come entirely from the saved choice. No furniture slot is used.
export function openingPrint(c:Ink,id:string,option:0|1,paired:boolean,t:number,hover:boolean){
  const u=entrance('bay').y+1.66
  frame(c,true,u,71)
  dot(c,-17,-27,34,52,hover?'#fff4bd':'#593f45')
  dot(c,-16,-26,32,50,'#efb879')
  dot(c,-14,-24,28,46,cream)
  dot(c,-12,-22,24,35,gradient(c,-22,35,'#1e3951','#4d8287'))
  const red='#dc6446',blue='#82e0fd'
  const sheet=(w:number,n:number,accent:string)=>{
    dot(c,-w,-13,w*2,n,cream)
    dot(c,-w,-13,w*2,4,accent)
    for(let y=-6;y+14<n;y+=4)dot(c,3-w,y,w*2-6,1,dark)
  }
  if(id==='first-key'&&!option){
    oval(c,[-3,-9],6,6,lamp);oval(c,[-3,-9],3,3,dark)
    dot(c,-4,-6,3,14,lamp);dot(c,0,5,3,3,lamp);dot(c,0,1,2,1,lamp)
    pen(c,[[-3,-12],[-2,-19],[4,-19],[6,-4]],blue,2)
    if(paired)pen(c,[[2,-18],[4,-15],[4,-7],[7,-3]],cream,1.3)
  }else if(id==='radio'){
    dot(c,-11,-13,22,17,dark)
    dot(c,-10,-12,20,15,option?'#ffe8b7':'#fda87f')
    dot(c,-9,-7,18,8,dark)
    for(const x of [-5,5]){
      oval(c,[x,-3],3,3,cream)
      oval(c,[x,-3],1,1,copper)
    }
    dot(c,-8,-10,option?8:14,1,dark)
    dot(c,-5,1,10,2,copper)
    if(paired)pen(c,[[-9,8],[-5,8],[-3,5],[0,11],[3,6],[5,8],[9,8]],blue,1)
  }else if(id==='soda'&&option){
    dot(c,-3,-16,6,8,blue)
    dot(c,-4,-9,8,3,blue)
    dot(c,-5,-6,10,15,'#67cfbf')
    dot(c,-5,-4,10,8,red);dot(c,-3,-2,6,2,cream)
    dot(c,-4,-17,8,3,lamp)
    dot(c,-3,-11,2,16,'#ffffee86')
    if(paired)for(const z of [-12,-6,1])oval(c,[8,z],1.3,1.3,'#eefaff')
  }else if(id==='logo'&&!option){
    oval(c,[0,-5],9,9,copper);oval(c,[0,-5],7,7,lamp);oval(c,[0,-5],5,5,cream)
    dot(c,-3,-8,6,6,dark)
    pen(c,[[5,8],[8,-7]],'#ffeee6',2)
    dot(c,5,6,2,3,dark)
    if(paired)dot(c,-7,5,4,4,'#18384a')
  }else{
    const card=id==='logo'
    sheet(card?10:8,card?14:21,id==='soda'?red:'#e79163')
    if(card){
      for(let j=0;j<5;j++)dot(c,-8+j*4,-3,1,3,dark)
      if(paired)pen(c,[[-9,4],[0,9],[8,4]],cream,2)
    }else{
      for(let i=0;i<3;i++)dot(c,-6,-6+i*4,3,2,red)
      if(paired)oval(c,[6,6],3,3,red)
    }
  }
  dot(c,-9,16,11,2,dark);dot(c,4,16,5,2,copper)
  const shine=hover?1:Math.sin(t*1.11)
  if(shine>.81){
    c.globalAlpha=(shine-.81)*5
    dot(c,9,-25,1,7,'#ffffdf');dot(c,6,-22,7,1,'#ffffdf')
    halo(c,[9,-22],9,'#fff6c19a')
  }
  c.restore()
  return at(true,u,71)
}

function coatRail(c:Ink,u:number,rain:boolean,river:boolean){
  frame(c,true,u+2.52,83)
  dot(c,-16,-3,34,8,'#13253c64')
  dot(c,-17,-4,34,5,dark);dot(c,-16,-3,32,3,copper)
  for(const n of [-11,0,11]){
    dot(c,n-1,-3,3,7,dark)
    dot(c,n-1,1,3,2,cream)
  }
  pen(c,[[-11,3],[-6,22],[-16,22],[-11,3]],'#34415c',2)
  dot(c,-18,20,12,16,dark)
  dot(c,-17,21,10,14,cream)
  dot(c,-16,22,8,4,'#54aca6')
  dot(c,-15,28,5,1,river?'#63649b':'#c77045')
  dot(c,-15,30,6,1,'#958285')
  if(rain){
    pen(c,[[3,5],[3,9],[7,9],[7,3],[10,2],[13,5],[13,18]],dark,3)
    poly(c,[[9,15],[19,15],[15,53],[12,58],[6,23]],'#dc6e4b',dark)
    poly(c,[[12,15],[17,15],[14,47]],'#ffb464')
    dot(c,9,24,9,3,cream)
    dot(c,12,56,2,6,dark)
  }else{
    pen(c,[[0,4],[3,18],[17,19],[11,2]],'#734a40',2)
    dot(c,-1,17,20,20,dark)
    dot(c,0,18,18,17,'#995347')
    dot(c,1,18,14,16,'#c27e52')
    dot(c,2,19,15,7,'#df965d')
    dot(c,0,26,18,2,'#7f4b40')
    dot(c,7,24,4,6,'#75403c');dot(c,7,24,4,3,cream)
  }
  c.restore()
}

function door(c:Ink,town:Town,night:boolean,rain:boolean){
  const n=entrance(town).y
  // Porthole reflections, a tiny brass handle and a key hook.
  frame(c,true,n+.5,62)
  dot(c,-16,-25,32,43,gradient(c,-25,43,night?'#3c6173':'#6494ac',night?'#173c54':'#345d73'))
  poly(c,[[-16,-13],[5,-25],[15,-25],[-16,-2]],'#a2dddb66')
  poly(c,[[-16,3],[16,-20],[16,-14],[-16,8]],'#a2dddb51')
  dot(c,-16,0,32,2,'#efceb6')
  dot(c,-14,-23,1,39,'#f5ffe687')
  dot(c,-13,12,8,2,'#abe5e8')
  dot(c,9,21,11,7,'#64443c')
  dot(c,11,22,8,3,'#ffe1a3')
  dot(c,17,23,2,11,dark)
  dot(c,17,23,2,8,copper)
  c.restore()
  wallPrint(c,town,n,night)
  coatRail(c,n,rain,town==='river')
}

// Draw underneath all player-owned carpets, inside the floor's lighting pass.
export function welcomeMat(c:Ink,town:Town){
  const n=entrance(town).y
  const m=pen3(c,0,0,n),blue=town==='river'
  const mat=blue?'#3b5e7f':'#326871'
  m.box(-.045,.03,.77,1.2,0,.3,mat,'#a58361')
  m.box(-.035,.03,.66,1.1,.4,.1,mat,cream)
  for(let i=0;i<3;i++){
    const v=(i-1)*.136
    pen(c,[m.point(-.14,v,.6),m.point(-.02,v,.6),m.point(.04,v+.054,.6),m.point(.09,v-.043,.6),m.point(.18,v,.6)],i===1?'#ffc286':'#8dc9c2',1.5)
  }
}

function ivy(c:Ink,x:number,y:number,k:number,day:number,n:number){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(k,k)
  const green=day>=2?['#255661','#367478','#6da478','#abc77e']:['#275b5c','#40835c','#73ac59','#c9d66b']
  const r=random(744+n)
  pen(c,[[0,0],[-14,33],[0,45],[14,33],[0,0]],'#564555',2)
  pen(c,[[-1,2],[-13,33],[0,41],[13,33],[1,2]],'#eab47b',1)
  oval(c,[0,1],3,2,dark)
  poly(c,[[-14,28],[14,28],[9,43],[0,46],[-9,43]],'#c36c4a',dark)
  poly(c,[[-11,32],[1,33],[4,43],[-7,42]],'#e89a62')
  pen(c,[[-12,35],[-1,38],[11,36]],cream,2)
  oval(c,[0,29],15,5,'#ffcd81')
  oval(c,[0,28],13,4,'#583e43')
  for(let i=0;i<3;i++){
    const side=i%2?1:-1,u=side*(10+2*i),m=3+Math.floor(r()*6)
    let a:Point=[u,27]
    for(let j=0;j<m;j++){
      const b:Point=[u+side*(4+Math.sin(j+i*.7)*2.4),31+j*5.4]
      pen(c,[a,b],green[0],1.65)
      leaf(c,b[0],b[1],(j%2?1:-1)*(4+r()*6),-3-r()*4,green[(j+i)%3])
      a=b
    }
  }
  for(let j=0;j<19;j++){
    const d=j%2?1:-1
    leaf(c,d*(j%7),32-r()*5,(7+9*r())*d,r()*22-3,green[(j+Math.floor(r()*2))%4])
  }
  for(let j=0;j<4;j++)dot(c,j*7-10,22+((j+n)*9)%10,3,3,j%2?'#ffc768':'#ff8d68')
  c.restore()
}

function beadString(c:Ink,start:number,end:number,day:number,offset:number){
  const night=day>=2
  const n=Math.floor((end-start)*2.35)
  const cord:Point[]=[]
  for(let i=0;i<=n;i++){
    const f=i/n,u=start+f*(end-start)
    cord.push(at(false,u,121-17*4*f*(1-f)))
  }
  pen(c,cord,'#313344cd',1.7)
  for(let i=1;i<n;i++){
    const [x,y]=cord[i]
    const light=day===4?['#ff92a6','#ffe479','#a4e8dc'][(i+offset)%3]:i%3===0?'#b1fff8':lamp
    dot(c,x-1,y,3,4,dark)
    oval(c,[x,y+6],3,3.7,night?light:'#f7c38a')
    oval(c,[x-1,y+5],1.6,2,cream)
    if(night)halo(c,[x,y+6],14,light+'9b')
  }
}

function clockFace(c:Ink,day:number){
  c.save();c.translate(...at(true,1.44,93));c.transform(.96,-.16,0,1,0,0)
  oval(c,[1,3],17,18,'#1b294956')
  oval(c,[0,0],17,18,dark)
  oval(c,[0,0],15.7,16.7,day>=2?'#ffcc7a':'#dc9452')
  oval(c,[0,0],14,15,'#fff0cc')
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    dot(c,11.8*Math.sin(a)-.7,12.55*Math.cos(a)-.7,i%3?1:2,i%3?1:2,dark)
  }
  c.restore()
}

export function rimDetails(c:Ink,w:number,h:number,town:Town,day:number){
  for(const left of [false,true]){
    const n=left?h:w
    for(let i=0;i<n;i++){
      const v=(f:number,z:number)=>left?iso(w-.5,i+f-.5,-z):iso(i+f-.5,h-.5,-z)
      if(i%3===0){
        for(let j=0;j<6;j++){
          const u=.23+j*.107
          pen(c,[v(u,12),v(u,19)],'#172942ba',2.8)
          pen(c,[v(u+.032,13),v(u+.032,19)],'#c6eff42e')
        }
      }else if(i%3===2){
        for(const z of [14,17])pen(c,[v(.12,z),v(.82,z)],'#13243c99',1.2)
        for(const m of [.17,.76])oval(c,v(m,15.5),1.6,2,'#8394ab')
      }
      if(day>=2&&i%3===1)halo(c,v(.5,15),22,left?'#5affee4a':'#ffb9446b')
    }
  }
  door(c,town,day>=2,day===3)
  clockFace(c,day)
  const mid=Math.floor(w/2)
  beadString(c,.23,mid-.88,day,1)
  beadString(c,mid+.86,w-.25,day,0)
  ivy(c,...at(false,1.65,125),.8,day,1)
  ivy(c,...at(false,w-1.37,125),.76,day,3)
  if(w>=10)ivy(c,...at(false,mid+1.41,125),.67,day,7)
  ivy(c,...at(true,entrance(town).y-1.48,126),.73,day,12)
}

export function wallClock(c:Ink,minute:number,t:number){
  c.save()
  c.translate(...at(true,1.44,93));c.transform(.96,-.16,0,1,0,0)
  const hand=(turn:number,length:number,tone:string,width:number)=>{
    const a=turn*Math.PI*2
    pen(c,[[0,0],[Math.sin(a)*length,-Math.cos(a)*length]],tone,width)
  }
  hand(minute/720,8,dark,2.8)
  hand(minute/60,11,dark,1.8)
  hand(Math.floor(t)%60/60,11,'#c45b4b',1)
  oval(c,[0,0],2.1,2.1,'#9a4c37')
  c.restore()
}
