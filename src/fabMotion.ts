import {dot,gradient,halo,oval,pen,poly} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import {alloy,cylinder,lamp,platform,sign} from './fabArt.ts'
import type {Room} from './fabArt.ts'
import {wafer} from './silicon.ts'

const steel=(c:Ink,x:number,w:number)=>alloy(c,x,w,'#2b415d','#788c99','#e9e9d5','#8097a4','#3f5168','#1d344f','#87a3af')
const ease=(v:number)=>v<0?0:v>1?1:v*v*(3-2*v)
function link(c:Ink,a:Point,b:Point,r:number){
  c.save()
  c.lineCap='round'
  pen(c,[[a[0],a[1]+3],[b[0],b[1]+3]],'#142238',r+4)
  pen(c,[[a[0],a[1]+3],[b[0],b[1]+3]],'#a65230',r)
  pen(c,[a,b],'#f59544',r)
  pen(c,[[a[0],a[1]-4],[b[0],b[1]-4]],'#ffcf75',5)
  pen(c,[a,b],'#ffe49c',2)
  c.restore()
}
function handling(c:Ink,disc:HTMLCanvasElement,t:number){
  // Two revolute joints in a horizontal plane and a separate vertical slide.
  // Both link lengths stay constant throughout the transfer.
  const k=t%10,out=ease((k-1.2)/2.65)-ease((k-6.2)/2.65)
  const lift=ease((k-.35)/.85)-ease((k-3.85)/.85)+ease((k-5.35)/.85)-ease((k-8.85)/.85)
  const z=Math.round(22*lift),a=-1.55+out*1.08,b=2.58-out*1.22
  const shoulder:Point=[219,171-z]
  const elbow:Point=[Math.round(219+81*Math.cos(a)),Math.round(shoulder[1]+35*Math.sin(a))]
  const hand:Point=[Math.round(elbow[0]+68*Math.cos(b)),Math.round(elbow[1]+29*Math.sin(b))]
  const tip:Point=[Math.round(hand[0]-39+36*out),hand[1]+26]
  oval(c,[tip[0]+6,245],42,12,'#07172b31')
  cylinder(c,219,shoulder[1]+1,21,8,32+z,steel(c,198,42),'#8e9fa4')
  for(let i=0;i<3;i++)dot(c,210,184+i*5,18,2,'#1f344d')
  cylinder(c,219,shoulder[1]-5,25,10,9,'#253d53','#a4bbc4')
  link(c,shoulder,elbow,22)
  cylinder(c,219,shoulder[1]-10,16,7,8,steel(c,203,32),'#cbd4cf')
  oval(c,[219,shoulder[1]-11],8,3,'#28364e')
  lamp(c,217,shoulder[1]-12,4,2,'#acffdd')
  cylinder(c,elbow[0],elbow[1]-12,19,8,20,steel(c,elbow[0]-19,38),'#adbec2')
  const anchor:Point=[elbow[0],elbow[1]-9]
  link(c,anchor,hand,18)
  cylinder(c,elbow[0],elbow[1]-17,13,6,7,'#2b435a','#cfddd4')
  oval(c,[elbow[0],elbow[1]-18],8,4,'#466078')
  oval(c,[elbow[0],elbow[1]-19],3,2,'#e5cb88')
  const [x,y]=hand
  // Flex harness follows the top of each link.
  pen(c,[[211,shoulder[1]-8],[elbow[0]-10,elbow[1]-20],[elbow[0]+4,elbow[1]-24],[x+8,y-15],[x+8,y]],'#101e30',4)
  pen(c,[[211,shoulder[1]-9],[elbow[0]-10,elbow[1]-21],[elbow[0]+4,elbow[1]-25],[x+8,y-16],[x+8,y]],'#8b9a9e',1)
  cylinder(c,x,y-8,13,6,23,steel(c,x-13,26),'#f1d594')
  lamp(c,x-3,y-10,6,3,'#85ffd6')
  for(const s of [-1,1])pen(c,[[x,y+13],[tip[0]+s*12,tip[1]-6],[tip[0]+s*17,tip[1]+9]],'#b3c9c5',5)
  wafer(c,disc,...tip,38,0,.33)
  dot(c,x-4,y+6,8,4,'#162339')
}
function scanner(c:Ink,t:number,gold:boolean){
  const light=gold?'#ffda88':'#87f9fa'
  const x=Math.round(464+64*Math.sin(t*.87)),y=157+Math.round(Math.cos(t*1.74)*3)
  const z=platform[1]
  pen(c,[[x-40,72],[x-49,81],[x-49,115],[x-21,134]],'#0e2437',9)
  pen(c,[[x-40,72],[x-49,81],[x-49,115],[x-21,134]],'#6694a1',3)
  for(const i of [-1,1]){
    dot(c,x+i*30-7,33,14,y-68,'#172d42')
    dot(c,x+i*30-5,34,9,y-70,steel(c,x+i*30-5,9))
  }
  dot(c,x-47,12,94,50,'#17273d')
  dot(c,x-45,14,90,45,gradient(c,14,45,'#94acb3','#829299','#4d697d'))
  dot(c,x-40,18,80,4,'#b3c7c7')
  dot(c,x-39,26,78,27,'#192e48')
  sign(c,x-32,43,'MPW',15,'#dce5d1')
  for(let i=0;i<3;i++)lamp(c,x+6+i*10,34,6,10,i<2?light:'#ffb254')
  for(let i=0;i<8;i++)dot(c,x-22,60+i*4,44,4,i%2?'#132a40':'#778999')
  const body=steel(c,x-37,74)
  halo(c,[x,y],66,gold?'#edb95443':'#37fff735')
  cylinder(c,x,y-68,40,12,26,body,'#829ba4')
  cylinder(c,x,y-45,42,12,9,'#22344c','#839ba9')
  cylinder(c,x,y-35,31,10,17,steel(c,x-31,62),'#657e88')
  cylinder(c,x,y-19,27,9,7,'#364965','#b4c4be')
  cylinder(c,x,y-12,23,7,10,steel(c,x-23,46),'#15273f')
  for(let i=-3;i<=3;i++)dot(c,x+i*7-1,y-59+Math.round(11-(i*i)/2),3,9,'#274257')
  dot(c,x-17,y-28,34,1,'#ffd396')
  for(let i=-2;i<=2;i++)lamp(c,x+6*i-2,y-34,4,2,i===-2?'#fff3be':light)
  oval(c,[x,y],18,6,'#103144')
  oval(c,[x,y+2],15,5,light)
  c.save()
  c.globalCompositeOperation='screen'
  const q=(x-472)/124,h=44*Math.sqrt(1-q*q)
  const beam=gradient(c,y,z-y,light+'87',light+'1c',light+'36')
  poly(c,[[x-13,y],[x+13,y],[x+5,z-h],[x+3,z+h],[x-4,z+h],[x-5,z-h]],beam)
  const s=Math.cos(t*1.33)
  pen(c,[[x,y+5],[x,z+s*h]],light+'bc',1)
  pen(c,[[x,z-h],[x,z+h]],light+'f1',2)
  halo(c,[x,y+4],37,light+'ad')
  halo(c,[x,z+s*h],28,light+'9b')
  oval(c,[x,z+s*h],4,2,'#fffdd9')
  for(let j=0;j<6;j++)dot(c,x-6+j*2,y+8+((j*41+t*37)%65),1,2,'#f0ffffcc')
  c.restore()
}
export function drawRoom(c:Ink,layers:Room,t:number,gold:boolean){
  c.drawImage(layers.background,0,0)
  wafer(c,layers.disc,...platform,124,t*.13)
  handling(c,layers.disc,t)
  scanner(c,t,gold)
  for(let i=0;i<7;i++){
    if(i<=Math.floor(t*2.4)%8)lamp(c,619,104+i*12,5,6,i<5?'#a1ffdf':'#ffc270')
  }
  halo(c,[716,142],70,'#6df8f526')
  dot(c,662,103+(Math.floor(t*24)%80),108,1,'#8bffe596')
  lamp(c,659+(Math.floor(t*2)%8)*9,198,6,4,'#fbe794')
  lamp(c,343+Math.round(t*56)%248,314,10,2,'#5eeede')
  c.drawImage(layers.foreground,0,0)
}
