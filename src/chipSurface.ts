import {canvas,dot,pen,random} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {exhibitInfo} from './exhibit.ts'
import type {Chip,Specimen} from './exhibit.ts'

const film={
  tide:['#0c5454','#199b98','#11657d','#31b09b','#338dcc','#bbe5c0'],
  rail:['#3f2839','#bc8048','#b9554a','#e2b772','#34858f','#f7eaab'],
  bird:['#312961','#795ecd','#4d9aaf','#8657b8','#275992','#ffc884']
}
export type Block=[number,number,number,number]
const blocks:Record<Chip,Block[]>={
  tide:[[0,0,12,6],[14,0,12,6],[0,7,12,6],[14,7,12,6],[0,15,8,11],[9,15,8,11],[18,15,8,11]],
  rail:[[0,0,8,17],[18,0,8,17],[9,0,8,8],[9,9,8,8],[0,18,12,8],[14,18,12,8]],
  bird:[[0,0,6,12],[0,14,6,12],[7,0,12,6],[7,20,12,6],[8,8,10,10],[20,0,6,6],[20,7,6,6],[20,14,6,12]]
}
export function etch(c:Ink,patches:Block[],palette:string[],seed:number,key?:Chip){
  const rng=random(seed)
  dot(c,0,0,512,512,palette[0])
  c.lineJoin='miter'
  for(let i=0;i<4;i++){
    c.strokeStyle=i%2?'#ebd994':'#26334c';c.lineWidth=3;c.strokeRect(1.5+i*3,1.5+i*3,509-i*6,509-i*6)
  }
  // Shared routing channels between the macro blocks.
  for(let i=0;i<136;i++){
    const p=(rng()*446|0)+32,v=(rng()*410|0)+42
    pen(c,[[p,36],[p,v],[478,v]],palette[i%4+1]+'b0',1)
  }
  for(const [i,[u,v,a,b]] of patches.entries()){
    const left=48+16*u,top=48+16*v,w=16*a,h=16*b
    c.save();c.translate(left,top)
    dot(c,-4,-4,w+8,h+8,'#08232b')
    dot(c,-2,-2,w+4,h+4,palette[5])
    dot(c,0,0,w,h,palette[0])
    // The mirrored input channels on WL, two long channels on HX and
    // the central detector plus memory banks on HN have distinct masks.
    const phase=key==='tide'&&i<4?0:key==='rail'&&i<2?2:key==='bird'&&i===4?1:(i+seed)%3
    for(let x=0;x<a;x++)for(let y=0;y<b;y++){
      const xx=x*16+1,yy=y*16+1
      if(!phase){
        dot(c,xx,yy,14,14,palette[(x+y)%2+1])
        dot(c,xx+3,yy+3,8,8,'#0a3243')
        dot(c,xx+4,yy+4,6,6,palette[5])
        dot(c,xx+5,yy+5,4,4,palette[3])
      }else if(phase===1){
        for(let j=0;j<4;j++)dot(c,xx,yy+j*4,14,3,palette[(rng()*4|0)+1])
        if(rng()<.26)dot(c,xx+3,yy+6,8,2,palette[5])
      }else{
        dot(c,xx-1,yy-1,16,16,palette[2])
        for(let n=0;n<4;n++){
          dot(c,xx+4*n,yy-1,2,15,n%2?palette[3]:palette[4])
          if((x*4+n)%6===0)dot(c,xx+4*n,yy,2,2,'#ffe69e')
        }
      }
    }
    for(let n=1;n<b;n+=3)dot(c,0,n*16-1,w,1,'#fff9ab')
    for(let n=1;n<a;n+=4)dot(c,n*16-1,0,1,h,'#ffde8280')
    c.restore()
  }
  for(let side=0;side<4;side++){
    c.save();c.translate(256,256);c.rotate(side*Math.PI/2)
    for(let n=-7;n<=7;n++){
      dot(c,n*30-9,-236,18,17,'#152c49')
      dot(c,n*30-7,-235,14,14,'#d9a36c')
      dot(c,n*30-5,-234,10,10,'#ffe8a0')
    }
    c.restore()
  }
  const glint=c.createLinearGradient(0,0,460,512)
  glint.addColorStop(0,'#fffac270');glint.addColorStop(.23,'#42104f11');glint.addColorStop(.68,'#bfddfa00');glint.addColorStop(.86,'#fffaba48');glint.addColorStop(1,'#27134520')
  dot(c,0,0,512,512,glint)
}
function cap(c:Ink,key:Specimen){
  const r=random(523)
  const gold=key==='shell'?'#836033':'#ffdfa8'
  const t=key==='shell'?'#fff0ce':'#132135'
  dot(c,0,0,512,512,t)
  for(let i=0;i<16000;i++)dot(c,r()*510,r()*510,r()*3+1,r()*2+1,i%2?'#1423332c':'#a5ac9d26')
  const a=c.createLinearGradient(0,0,512,512)
  a.addColorStop(0,'#ffe5c134');a.addColorStop(.37,'#fae5d10b');a.addColorStop(1,'#0d122c61')
  dot(c,0,0,512,512,a)
  c.strokeStyle=gold+'9a';c.lineWidth=2;c.strokeRect(22,22,468,468)
  c.fillStyle=gold
  c.beginPath();c.arc(55,55,12,0,Math.PI*2);c.fill()
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 28px monospace';c.fillText('S I L I C O N',256,100)
  pen(c,[[94,196],[169,196],[204,144],[252,246],[286,179],[303,196],[418,196]],key==='shell'?gold:exhibitInfo[key].accent,7)
  c.font='600 82px monospace';c.fillText(exhibitInfo[key].code,256,322)
  c.font='24px monospace';c.fillText(key==='shell'?'EMPTY  /  00':'XG   /   ENGINEERING SAMPLE',256,409)
}
const cache=new Map<string,HTMLCanvasElement>()
export function filmFor(k:Specimen,lid=false){
  const name=(lid?'lid':'die')+k
  const existing=cache.get(name)
  if(existing)return existing
  const plate=canvas(512,512),c=plate.getContext('2d')!
  if(lid||k==='shell')cap(c,k)
  else etch(c,blocks[k],film[k],k==='tide'?47:k==='rail'?893:259,k)
  cache.set(name,plate)
  return plate
}
