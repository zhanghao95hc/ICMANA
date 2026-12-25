import { lightPools,shadows,skylight } from './officeLighting.ts'
import { canvas, diamond, gradient, halo, iso, oval, path, pen, poly, random, wash, X, Y } from './isometric.ts'
import type { Ink, Point } from './isometric.ts'
import { carpet, coatings, entrance, materials, occupied, shape } from './workplace.ts'
import type { Floor } from './workplace.ts'
import type { Company, Town } from './model.ts'
import { drawSprite, leaf } from './furniture.ts'

export const wallH=132,lip=34
const edge='#30334d',white='#fff1c8',blue='#537389'
export function fieldBounds(c:Company,town:Town){
  const {w,h}=shape(c,town)
  const left=-X*h,right=X*w,top=-Y-wallH-15,bottom=(w+h-1)*Y+lip
  return {left,right,top,bottom,width:right-left,height:bottom-top,w,h}
}
function base(ctx:Ink,w:number,h:number){
  function corner(x:number,y:number,depth=0){return iso(x-.5,y-.5,-depth)}
  const l=corner(0,h),r=corner(w,0),b=corner(w,h)
  ctx.save()
  ctx.shadowColor='#0c162ea1';ctx.shadowBlur=27;ctx.shadowOffsetY=25
  poly(ctx,[l,corner(0,0),r,b],'#232643')
  ctx.restore()
  for(const left of [true,false]){
    const fn=(n:number,d=0)=>left?corner(n,h,d):corner(w,n,d)
    const len=left?w:h
    const band=(d:number,n:number,col:string)=>poly(ctx,[fn(0,d),fn(len,d),fn(len,d+n),fn(0,d+n)],col)
    band(0,31,left?'#56617b':'#383d58')
    band(21,7,left?'#394463':'#292f4d')
    band(28,3,'#222c46')
    band(0,8,left?'#af7255':'#825252')
    band(0,2,'#ffdda0')
    for(let i=0;i<len;i++){
      pen(ctx,[fn(i,9),fn(i,27)],'#20294891',1.4)
      pen(ctx,[fn(i+.04,11),fn(i+.04,20)],'#a8d6d951')
      if(i%3===1){
        pen(ctx,[fn(i+.23,15),fn(i+.77,15)],'#1e2b46',6)
        pen(ctx,[fn(i+.25,15),fn(i+.75,15)],left?'#ffd896':'#90e2e0',2)
      }
    }
  }
}
function floorArt(c:Ink,w:number,h:number,f:Floor,t:number,town:Town){
  const tone=materials[f.material].color,r=random(361)
  const stone=f.material==='mist'
  const outline=[iso(-.5,-.5),iso(w-.5,-.5),iso(w-.5,h-.5),iso(-.5,h-.5)]
  poly(c,outline,tone)
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){
    const p={x,y}
    if(stone){
      diamond(c,p,wash(tone,Math.floor(r()*7)-4),'#425c7a38')
      diamond(c,p,'#ecffff08','#ffffff59',1,.475)
      for(let a=0;a<16;a++){
        const v=x+r()*.84-.42,u=y+r()*.81-.4
        pen(c,[iso(v,u),iso(v+.023+r()*.074,u)],a%3?'#31587a21':'#f2fbff5a')
      }
    }else{
      for(let i=0;i<4;i++){
        const l=y-.5+i*.25,a=x-.5-(y+i)%2*.5,b=a+1
        const L=Math.max(-.5,a),R=Math.min(w-.5,b)
        const paint=(first:number,last:number)=>{
          const corners=[iso(first,l),iso(last,l),iso(last,l+.25),iso(first,l+.25)]
          poly(c,corners,wash(tone,Math.floor(r()*11-5)),'#99635036')
          pen(c,[iso(first,l+.013),iso(last,l+.013)],'#ffe2ac62')
          for(let a=0;a<3;a++){
            const pos=l+r()*.19+.03
            const start=first+(last-first)*r()*.68
            pen(c,[iso(start,pos),iso(start+(last-start)*r(),pos)],a===0?'#fff0cc4a':'#79345222')
          }
          if(r()>.958){
            const knot=iso(first+(last-first)*.43,l+.137)
            oval(c,knot,3.3,1.5,'#81351d32')
          }
        }
        paint(L,R)
        if(x===w-1&&b<w-.5)paint(b,w-.5)
      }
      if(x===w-1||y===h-1)pen(c,[iso(x-.5,y+.5),iso(x+.5,y+.5),iso(x+.5,y-.5)],'#fff1d35e')
    }
  }
  c.save();path(c,outline);c.clip()
  if(w===14||w===10&&h===7){
    const x=w===14?9.5:7.5
    pen(c,[iso(x,-.5),iso(x,h-.5)],'#6b555051',6)
    pen(c,[iso(x,-.5),iso(x,h-.5)],'#f6dcae',1.5)
  }
  const shade=gradient(c,-30,(w+h)*24,'#6d464420','#4a2e5400','#71304420')
  poly(c,outline,shade)
  for(const p of f.items)if(carpet(p.kind))drawSprite(c,p.kind,iso(p.x,p.y),p.dir,p.tint)
  const shadeFloor=gradient(c,-24,(w+h)*24,'#34405d32','#40406800','#3a2f5c28')
  poly(c,outline,shadeFloor)
  if(t)poly(c,outline,t===1?'#ca623e49':t===3?'#27477266':t===2?'#16274d9e':'#3327529e')
  skylight(c,w,h,town,t)
  pen(c,[iso(-.5,h-.5),iso(-.5,-.5),iso(w-.5,-.5)],'#42283955',15)
  lightPools(c,w,h,f,t)
  shadows(c,w,h,f,town,t)
  c.restore()
  pen(c,[iso(-.5,h-.5),iso(w-.5,h-.5),iso(w-.5,-.5)],'#fff0bc',2)
}
function wall(c:Ink,count:number,left:boolean,town:Town,f:Floor,t:number){
  const mark=entrance(town).y
  const tint=wash(coatings[f.wall].color,t>=2?-24:0),night=t>=2
  const deep=wash(tint,-29),metal=wash(tint,-17)
  const P=(v:number,z:number,inset=0):Point=>left?iso(-.5+inset,v-.5,z):iso(v-.5,-.5+inset,z)
  function rect(i:number,j:number,base:number,height:number,color:string,stroke?:string,depth=0){
    poly(c,[P(i,base,depth),P(i,base+height,depth),P(j,base+height,depth),P(j,base,depth)],color,stroke)
  }
  const line=(i:number,j:number,z:number,color:string,width=1)=>pen(c,[P(i,z),P(j,z)],color,width)
  for(let i=0;i<count;i++){
    const sign=!left&&(i===Math.floor(count/2)-1||i===Math.floor(count/2))
    if(sign||left&&i>=mark-1){
      rect(i,i+1,0,wallH,left?wash(tint,8):deep,edge)
      for(let j=0;j<5;j++)rect(i+j/5,i+(j+.06)/5,8,wallH-13,'#19243924')
    }else{
      // The glass is translucent. The cranes, night lights and train sit behind it.
      rect(i,i+1,0,wallH,night?'#88cbef2d':'#b9ecfa51')
      rect(i,i+1,0,29,deep,edge)
      rect(i+.085,i+.9,13,7,night?'#fed79a':'#3d6171')
      rect(i,i+1,10,14,tint)
      rect(i+.07,i+.9,21,1,wash(tint,23))
      if(i%3===1)for(let n=0;n<4;n++)rect(i+.6+n*.07,i+.637+n*.07,13,6,edge)
      if(night)rect(i+.05,i+.92,25,1.6,'#ffd38a')
      rect(i+.12,i+.95,36,2,'#bde8ea69')
      if(t===1)rect(i+.12,i+.97,33,38,'#e7734229')
      rect(i,i+1,29,5,edge)
      rect(i,i+1,32,2,white)
      rect(i,i+1,101,3,edge)
      rect(i,i+1,104,1,'#ffe5c4')
      rect(i,i+1,121,8,deep)
      rect(i,i+.071,32,90,edge)
      rect(i+.07,i+.095,32,90,'#ffeedaaa')
      for(const a of [.12,.29]){
        poly(c,[P(i+a,35),P(i+a+.095,35),P(i+a+.6,101),P(i+a+.51,101)],'#fff7e127')
      }
      if(t===3){
        for(let j=0;j<11;j++){
          const x=i+.14+((17*i+j*27)%53)/65,y=39+(i*11+j*23)%58
          rect(x,x+.018,y,2+((i+j)*3)%9,'#c3faf499')
        }
      }
      if(i%4===0)for(let b=0;b<6;b++)rect(i+.04,i+1,112-b*4,2.7,b%2?'#ecdcc3':'#bcaf9f')
    }
  }
  if(left){
    rect(mark-.12,mark+1.12,0,106,edge)
    rect(mark-.05,mark+1.05,0,102,'#af7762')
    rect(mark,mark+1,0,99,'#d7986c',edge)
    rect(mark+.13,mark+.87,44,44,blue,edge)
    rect(mark+.15,mark+.85,66,20,'#85b7c5')
    rect(mark+.13,mark+.23,30,7,white,edge)
    rect(mark+.1,mark+.9,4,2,'#eab986')
    for(let n=0;n<4;n++)rect(mark+.3,mark+.76,10+3*n,1,'#854e48')
    rect(mark-.036,mark+.018,6,89,'#ffebbe')
    rect(mark+.16,mark+.84,63,1,'#f0c391')
    rect(mark+.8,mark+.9,92,5,'#ffe4b4')
    rect(mark-.55,mark-.34,33,23,edge)
    rect(mark-.52,mark-.37,45,9,'#91eddf')
    rect(mark-.47,mark-.43,36,6,'#feb46b')
    rect(mark+.2,mark+.8,109,12,'#315962',edge)
    line(mark+.3,mark+.7,115,'#98ffe4',2.5)
    if(count>=7){
      rect(mark+1.34,mark+1.95,49,47,white,edge)
      rect(mark+1.39,mark+1.9,52,38,'#42638c')
      const a=P(mark+1.64,74)
      oval(c,a,7,7,'#ffbd61')
      poly(c,[P(mark+1.39,55),P(mark+1.71,64),P(mark+1.9,68),P(mark+1.9,52),P(mark+1.39,52)],'#78b7b2')
    }
    const [x,y]=P(1.45,90)
    oval(c,[x,y],14,16,edge);oval(c,[x,y-1],12,14,paleWall)
    pen(c,[[x-7,y-3],[x,y],[x+2,y-9]],edge,2)
    oval(c,[x,y],2,2,'#cc6338')
  }else{
    const mid=Math.floor(count/2)
    rect(mid-.82,mid+.82,50,61,'#253e56','#9dbdb4')
    rect(mid-.72,mid+.72,55,51,'#234059')
    for(let i=0;i<11;i++)line(mid-.71,mid+.71,56+i*4.78,'#ade4f120',.8)
    for(let i=0;i<9;i++)rect(mid-.66+i*.16,mid-.65+i*.16,55,51,'#6cd2fe22')
    for(const d of [-1,1]){
      const x=mid+d*.59
      for(let j=0;j<3;j++){
        const k=71+8*j
        pen(c,[P(mid+.25*d,k),P(mid+.37*d,k),P(mid+d*.47,k+j*5-4),P(x,k+j*5-4)],'#7eddcf',1.2)
        oval(c,P(x,k+j*5-4),1.7,1.86,j===1?'#ffa06f':'#edffda')
      }
    }
    halo(c,P(mid,79),65,'#5effea39')
    for(let i=0;i<8;i++){
      const x=mid-.4+i*.113
      line(x-.034,x+.035,67,white,2)
      line(x-.034,x+.035,94,white,2)
      line(x-.034,x+.035,80,white,2)
    }
    rect(mid-.24,mid+.24,68,25,'#85f4dd')
    rect(mid-.19,mid+.19,71,19,'#29546b')
    pen(c,[P(mid-.16,77),P(mid-.05,77),P(mid,85),P(mid+.08,76),P(mid+.16,76)],'#d2ffca',2.5)
    line(mid-.73,mid+.73,43,'#f39563',2)
    if(night)halo(c,P(mid,79),41,'#66ffed44')
  }
  line(0,count,4,edge,8);line(0,count,9,metal,3)
  line(0,count,125,edge,9)
  line(0,count,120,night?'#ffd38c':'#a6bcce',1.8)
  for(let j=0;j<count;j++)if(j%3===2)line(j+.02,j+.94,125,'#56677b',2)
  poly(c,[P(0,wallH),P(count,wallH),P(count,wallH,.14),P(0,wallH,.14)],wash(tint,40),edge)
  for(const n of [0,count]){
    pen(c,[P(n,0),P(n,wallH)],edge,9)
    pen(c,[P(n,0),P(n,wallH)],deep,4)
  }
  for(let i=1;i<count;i+=3){
    const [x,y]=P(i,121)
    pen(c,[[x,y],[x,y+13]],edge,2)
    poly(c,[[x-3,y+11],[x+3,y+11],[x+9,y+18],[x-9,y+18]],'#3a4854',edge)
    pen(c,[[x-4,y+12],[x+4,y+12]],'#df8c53',2)
    pen(c,[[x-7,y+16],[x+7,y+16]],'#d98954',1.5)
    oval(c,[x,y+18],9,2,white)
    const g=gradient(c,y+18,98,night?'#ffdf942e':'#f3da8c16','#ffdf9400')
    poly(c,[[x-8,y+18],[x+8,y+18],[x+42,y+114],[x-42,y+114]],g)
    halo(c,[x,y+19],night?48:27,night?'#ffdb75aa':'#ffda7570')
  }
  for(const n of (left?[.4,count-.4]:[.2,count-1.2])){
    const [x,y]=P(n,wallH+2)
    for(let i=0;i<12;i++){
      const x0=x+(i%3-1)*6,y0=y+Math.floor(i/3)*6
      leaf(c,x0,y0,(i%2?1:-1)*(8+i%5),2-i%3*5,['#296d5b','#539452','#86b458'][i%3])
    }
  }
}
const paleWall='#ffedd2'
export function interior(company:Company,town:Town,f:Floor,time:number){
  const b=fieldBounds(company,town)
  const pg=canvas(b.width+110,b.height+105)
  const c=pg.getContext('2d')!
  c.translate(-b.left+55,-b.top+40);c.lineJoin='round'
  base(c,b.w,b.h)
  floorArt(c,b.w,b.h,f,time,town)
  wall(c,b.h,true,town,f,time);wall(c,b.w,false,town,f,time)
  return pg
}
export function grid(c:Ink,f:Floor,size:{w:number,h:number},town:Town,except?:number){
  const blocked=occupied(f,except)
  for(let x=0;x<size.w;x++)for(let y=0;y<size.h;y++){
    const p={x,y},taken=blocked.has(y*20+x)
    diamond(c,p,taken?'#5135401a':'#f3f9fa1c',taken?'#61324030':'#fcffed99')
  }
  diamond(c,entrance(town),'#78efa444','#f0ffee',2,.42)
}
