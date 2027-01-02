import {earlyMist, sunbreak, lightBase, layerMist, rainbow, weatherMotion} from './officeWeather.ts'
import {causeway,cloudBank,mountainRange,serviceShip,shore,sunsetPath,waterfrontMotion} from './waterfront.ts'
import { deskDepartment } from './district.ts'
import { departments } from './venture.ts'
import {harbourLights} from './festivalArt.ts'
import {fairPlan} from './lantern.ts'
import { canvas, staticInk, dot, gradient, halo, oval, pen, poly, random, wash } from './isometric.ts'
import type { Ink, Point } from './isometric.ts'
import type { Game,Town } from './model.ts'

const daylight={
  sky:['#5fa9c8','#ffd9ab','#f5ad83'],water:['#79afbb','#356887','#344b73','#172441'],
  horizon:'#d99c86',sun:'#fff5cc',cloud:'#ffe9c6',towers:['#af94a1','#827f9e','#505d83','#324666','#243656'],light:'#ffdfad',iron:'#4b4b6c'
}
const twilight={
  sky:['#333b76','#d66485','#ff9c58'],water:['#b0758b','#54547f','#353565','#192445'],
  horizon:'#e88372',sun:'#ffdc9a',cloud:'#ffb18a',towers:['#ae6983','#745982','#4d4274','#383660','#242846'],light:'#ffd98a',iron:'#743955'
}
const blueHour={
  sky:['#162744','#334977','#6c85a1'],water:['#486281','#33486d','#1b3053','#141e38'],
  horizon:'#9785a0',sun:'#fff0cc',cloud:'#8b97bd',towers:['#5f658c','#43547b','#253c69','#1f3152','#1a2846'],light:'#ffca79',iron:'#404471'
}
const rainFront={
  sky:['#273655','#6076a0','#8ec2ca'],water:['#547f95','#375271','#303c64','#142640'],
  horizon:'#a1ccd6',sun:'#ffdbac',cloud:'#899acc',towers:['#667e99','#445a77','#2d4969','#243d63','#192843'],light:'#ffd486',iron:'#303858'
}
const festival={
  sky:['#111635','#412f68','#d56778'],water:['#81557a','#423e72','#24254b','#161634'],
  horizon:'#ad546a',sun:'#ffe4a8',cloud:'#ad6782',towers:['#a05779','#734773','#463866','#272548','#201e38'],light:'#ffd473',iron:'#482b52'
}
export function officeLight(g:Game){
  return g.lights&&[13,17,22,25,29,32].includes(g.week)&&fairPlan(g).count>=2?4:timeOfDay(g.week)
}
export const timeOfDay=(week:number)=>[6,14,24,30].includes(week)?5:[10,19,29].includes(week)?6:[3,8,9,16,18,27,28].includes(week)?3:[4,7,11,15,21,31].includes(week)?2:
  [2,5,12,17,20,22,25,26,32].includes(week)?1:0
export const skyNames=['午后','日落','夜班','雨幕','灯会夜','晨雾','雨后']
export function skyline(w:number,h:number,town:Town,scene:number){
  const time=lightBase(scene)
  const pg=canvas(w,h),c=staticInk(pg)
  const river=town==='river'
  const r=random(river?3141:163)
  const m=[daylight,twilight,blueHour,rainFront,festival,earlyMist,sunbreak][scene]
  const rain=time===3
  const sea=h*.448,star=time===2||time===4
  const sx=(river?.32:.685)*w,sy=sea-h*(scene===5?.177:time===1?.216:.271)
  dot(c,0,0,w,h,gradient(c,0,sea,...m.sky))
  if(star)for(let i=0;i<220;i++){
    dot(c,w*r(),sea*r(),1,1,'#fdedceaa')
  }
  if(rain){
    // Layered clouds and a diffuse rim of light below the storm.
    const p=random(837)
    halo(c,[sx,sea],h*.43,'#b5f8e8c9')
    for(let layer=0;layer<3;layer++){
      const shade=['#7586ac','#54688d','#364564'][layer]
      let peak=0
      for(let x=-20;x<w+20;x+=5){
        peak=peak*.78+(p()-.5)*.046
        const y=h*(.24-.077*layer+Math.sin(x*.023+layer)*.029+Math.cos(x*.011)*.038+peak)
        dot(c,x,0,7,y,shade+'ca')
        if(p()>.28)dot(c,x,y+p()*6,6+p()*18,1+p()*4,shade+'6b')
      }
    }
  }else{
    halo(c,[sx,sy],h*.35,star?'#ffe6ba40':scene===6?'#fff4beae':scene===5?'#ffc598cb':'#ffb165ee')
    oval(c,[sx,sy],h*.048,h*.048,m.sun)
    if(star)oval(c,[sx+8,sy-4],h*.045,h*.045,time===4?'#462f67':'#43547e')
  }
  if(scene===6)rainbow(c,w,h,town)
  cloudBank(c,w,h,time)
  dot(c,0,sea-1,w,h-sea+2,gradient(c,sea,h-sea,...m.water))
  // A stepped skyline, tidal flats and cranes keep the two leases distinct.
  function tower(x:number,y:number,width:number,height:number,layer:number){
    const shade=wash(m.towers[layer],Math.floor(r()*12-6))
    const face=Math.ceil(width*.68)
    dot(c,x,y-height,width,height,gradient(c,y-height,height,wash(shade,layer>2?3:13),wash(shade,layer>2?-16:-3)))
    dot(c,x+face,y-height,width-face,height,wash(shade,-12))
    const sunEdge=x<sx?x+width-1:x
    dot(c,x,y-height,width,1,wash(shade,32))
    dot(c,sunEdge,y-height,1,height,(time===2?'#80aaff':'#ffd3ac')+(layer>2?'36':'81'))
    if(width>23){
      const narrow=r()>.5
      dot(c,x+face-2,y-height,1,height,wash(shade,-17))
      if(narrow)dot(c,x+2,y-height,3,height,wash(shade,24)+'76')
      if(r()>.46)for(let i=1;i<=4;i++){
        dot(c,x+width*.17+i*3,y-height-4,2,4,wash(shade,5))
      }
      if(layer===4||layer===1){
        const top=y-height
        dot(c,x+2,top-2,width*.48,2,shade)
        dot(c,x+width*.28,top-6,width*.17,5,wash(shade,10))
        if(star||rain){
          dot(c,x+face-3,top+1,1,height*.44,x<sx?'#83ebee':'#ffae80')
          dot(c,x+width*.28,top-8,1,2,'#ff8e7a')
        }
      }
    }
    if(r()>.3){
      dot(c,x+width*.2,y-height-5,width*.48,6,shade)
      dot(c,x+width*.42,y-height-14,1,13,shade)
      if(star||rain)dot(c,x+width*.42,y-height-14,2,2,warm)
    }
    const step=Math.max(3,2+layer)
    const block=2+layer
    const roof=r()>.74
    for(let j=5;j<height;j+=step+1){
      if(roof)dot(c,x+1,y-j,face-2,1,'#16294a28')
      for(let i=2;i<width-2;i+=block+1){
        const lit=r()>(rain?.63:star?.64:time?.77:.91)
        if(lit||r()>.45)dot(c,x+i,y-j,block-1,Math.max(1,step-2),lit?m.light+(r()>.5?'aa':'62'):'#b6e0fd22')
      }
    }
  }
  const warm='#ffaa76'
  if(river)mountainRange(c,w,h,time)
  for(const layer of [0,1,2]){
    if(rain&&layer===2)dot(c,0,sea*.3,w,sea*.71,gradient(c,sea*.3,sea*.72,'#92cbdf00','#a0d2e270'))
    for(let x=-20;x<w;){
      const width=6+Math.round(r()*24+layer*3),side=Math.abs(.5-x/w)*2
      const n=r()*.48+.11+.26*side-.22*(1-Math.min(1,Math.abs(x-sx)/(w*.137)))
      const height=(sea*.48-layer*sea*.107)*n+8
      tower(x,sea-13+layer*6,width,Math.round(height),layer)
      x+=width+Math.round(r()*5)-2
    }
    if(scene===5)layerMist(c,w,sea,layer)
  }
  dot(c,0,sea*.58,w,sea*.42,gradient(c,sea*.58,sea*.42,m.horizon+'00',m.horizon+(star?'29':'60')))
  if(!rain&&!star)halo(c,[sx,sy+h*.032],h*.225,time===1?'#ffbd5b66':'#fff4b366')
  dot(c,0,sea-2,w,2,m.iron)
  if(!rain)sunsetPath(c,sx,sea+1,w,h,time,star)
  dot(c,0,sea,w,1,m.light+'99')
  for(let i=0;i<w*.94;i++){
    const a=r(),x=w*r(),y=sea+Math.pow(a,2)*(h-sea)
    const light=!rain&&Math.abs(sx-x)<w*(.021+a*.132)
    dot(c,x,y,1+r()*(a*15+5),1,light?m.light+'77':r()>.46?'#ffddce30':'#21406d35')
  }
  for(let x=0;x<w;x+=13){
    const base=sea+2+r()*12
    for(let i=0;i<12;i++)dot(c,x+r()*9,base+i*3,2+r()*4,1,(star?m.light:'#f2c7a1')+'22')
  }
  if(star||rain){
    const p=random(794)
    for(let i=0;i<w/40;i++){
      const x=p()*w,glint=['#ffd690','#9bfeff','#ffac9e'][i%3]
      const height=p()*.21*h
      halo(c,[x,sea],15,glint+'54')
      for(let j=0;j<height;j+=2+p()*3){
        const d=2+(j/height)*11
        dot(c,x+(p()-.72)*d,sea+j,2+d*p(),1,glint+(p()>.4?'96':'52'))
      }
    }
  }
  if(river)shore(c,w,h,town,time)
  if(!river){
    causeway(c,w,h,time)
    for(const anchor of [.141,.211,.782,.854]){
      const x=w*anchor,y=sea+8,q=anchor<.5?1:-1
      const p=(a:number,b:number):Point=>[x+a*q,y-b]
      const st=m.iron
      pen(c,[p(-14,0),p(0,46),p(10,0)],st,3)
      pen(c,[p(-23,36),p(46,36)],st,4)
      pen(c,[p(-24,39),p(-6,66),p(42,37)],st,1)
      pen(c,[p(-6,66),p(-6,36)],st,3)
      pen(c,[p(37,35),p(37,11)],st)
      pen(c,[p(35,12),p(39,12)],st,3)
      dot(c,x-9,y-32,16,10,st);dot(c,x-6,y-31,4,3,m.light)
      pen(c,[p(-23,38),p(45,38)],m.light+'bd');pen(c,[p(0,46),p(-14,1)],'#ffba8591')
      for(let i=0;i<7;i++)dot(c,x+q*(-22+i*7),y-36,3,1,m.light)
      dot(c,x-6*q,y-67,2,2,'#ff9076')
    }
    shore(c,w,h,town,time)
    for(let i=0;i<3;i++){
      const x=r()*w,y=sea+h*(.161+.06*r())
      dot(c,x-25,y+1,43,1,'#f4dbb084')
      poly(c,[[x-8,y-4],[x+14,y-4],[x+10,y],[x-6,y]],m.iron)
      dot(c,x-5,y-9,7,5,'#f9cc9b')
      dot(c,x+2,y-7,7,3,warm)
    }
  }else{
    const y=sea+h*.094
    dot(c,0,y,w,6,'#522f4a')
    dot(c,0,y+1,w,1,'#d68b72')
    dot(c,0,y+5,w,1,'#22283d')
    for(let i=-5;i<w;i+=88){
      dot(c,i,y+3,8,41,m.iron);dot(c,i-2,y+4,12,5,m.iron)
      dot(c,i+1,y+10,2,33,'#d6977b99')
      for(let j=0;j<7;j++)dot(c,i+6+j*13,y+2,3,1,m.light)
      pen(c,[[i,y],[i+18,y-36],[i+46,y-43],[i+74,y-36],[i+90,y]],'#953e4e',4)
      pen(c,[[i,y],[i+18,y-36],[i+46,y-43],[i+74,y-36],[i+90,y]],'#ffc37c',1)
      for(let a=1;a<=7;a++){
        const x=i+a*11,h=Math.sin(a/8*Math.PI)*42
        pen(c,[[x,y],[x,y-h]],'#923d50',2)
        if(a%2)pen(c,[[x,y],[x+11,y-h*.86]],'#923d50',1)
      }
    }
  }
  for(const side of [0,1]){
    for(const layer of [3,4]){
      for(let x=-15;x<w*.49;){
        const width=14+Math.round(r()*52),distance=1-x/(w*.52)
        const top=h*(1-distance*(.19+r()*.194)+.127*(layer-3))
        tower(side?w-x-width:x,h+7,width,h-top+10,layer)
        x+=width-2
      }
    }
  }
  dot(c,0,0,w,h,gradient(c,0,h,'#1d2d4a12','#283a5707','#1119318a'))
  return pg
}
export function breeze(c:Ink,w:number,h:number,t:number,town:Town,scene:number,foreground?:(c:Ink,t:number)=>void){
  const time=lightBase(scene)
  weatherMotion(c,w,h,t,scene,town)
  waterfrontMotion(c,w,h,t,town,time)
  if(town==='bay'){
    serviceShip(c,w,h,t,time)
    const x=(t*11+w*.18)%(w+180)-55,y=h*.586+Math.sin(t*1.9)
    const lamps=time>=2?'#ffdd9e':'#3c627d'
    for(let i=0;i<14;i++){
      dot(c,x-12-i*3,y+(i%4)+Math.sin(t*3-i)*1.4,4+i%4,1,'#efead694')
    }
    poly(c,[[x-24,y-6],[x+32,y-6],[x+23,y+1],[x-20,y+1]],'#25395b')
    dot(c,x-21,y-5,49,2,'#ff926a')
    dot(c,x-19,y-12,39,6,'#f8e6ce')
    dot(c,x-19,y-13,3,2,'#ffe1ad')
    pen(c,[[x-24,y-6],[x-24,y-9],[x-19,y-9]],'#fff4c5')
    pen(c,[[x+20,y-9],[x+29,y-9],[x+29,y-6]],'#fff4c5')
    for(let i=0;i<2;i++){
      dot(c,x-7+13*i,y-5,3,3,'#fff1c9');dot(c,x-6+13*i,y-4,1,1,'#c75b36')
    }
    dot(c,x-14,y-19,25,6,'#ffdbac')
    dot(c,x-18,y-14,36,2,'#963750')
    dot(c,x+3,y-24,1,6,'#243251')
    dot(c,x+3,y-24,4,2,'#ff8655')
    dot(c,x-13,y-19,24,1,'#bd6257')
    dot(c,x-7,y-23,2,5,'#35475c')
    halo(c,[x+17,y-11],7,'#ffd99377')
    for(let i=0;i<7;i++)dot(c,x-17+i*5,y-11,3,3,lamps)
    for(let i=0;i<4;i++)dot(c,x-11+i*5,y-18,3,3,lamps)
    if(time>=2){
      halo(c,[x+24,y-7],11,'#ffbd7677')
      for(let i=1;i<=6;i++)dot(c,x+14+Math.sin(t+i)*4,y+i*2,5,1,'#ffbc6c88')
    }
  }
  if(town==='river'){
    const x=(t*34+166)%(w+165)-135,y=h*.542-9
    dot(c,x,y,116,8,'#fff0ce')
    dot(c,x,y+5,116,2,'#629ec7')
    for(let i=0;i<19;i++)dot(c,x+i*6,y+1,4,3,time>=2?'#ffb34f':'#354e78')
    poly(c,[[x+116,y],[x+126,y+7],[x+116,y+7]],'#fff0ce')
    for(let i=0;i<4;i++){
      dot(c,x+i*30-1,y,1,8,'#354361')
      dot(c,x+i*30+5,y+7,21,2,'#192945')
      dot(c,x+i*30+12,y-2,11,2,'#657b91')
    }
    if(time>=2){
      poly(c,[[x+122,y+6],[x+165,y+3],[x+165,y+13]],'#ffe9ac3f')
      halo(c,[x+122,y+6],9,'#fff1b1c5')
    }
  }
  foreground?.(c,t)
  if(time===4)harbourLights(c,w,h,t,town)
  else if(time===3)rainfall(c,w,h,t)
  else for(let i=0;i<7;i++){
    const x=(t*10+i*21)%(w+160)-130,y=h*(.22+(i%3)*.018)+Math.sin(i+t*.7)*5
    const wing=Math.sin(t*4+i*2)*2.3
    pen(c,[[x-3,y+wing-1],[x,y],[x+3,y+wing-1]],time===2?'#e3ddc36b':'#63485699')
  }
  for(let i=0;i<20;i++){
    const x=(Math.sin(i*189.34)+1)*.5*w,y=h*(.48+Math.abs(Math.cos(i))*.154)
    dot(c,x,y,2+Math.sin(i+t*2)*2,1,'#ffe8bc90')
  }
}

function rainfall(c:Ink,w:number,h:number,t:number){
  // The drops and their reflections use the same clock as the people on the floor.
  // Keeping the pattern deterministic also makes tour snapshots reproducible.
  const r=random(723)
  const count=Math.round(w*h/1360)
  for(let layer=0;layer<2;layer++){
    c.beginPath()
    for(let i=0;i<count;i++){
      const speed=(124+108*layer)*(1+r()*.42)
      const phase=r()*(h+80)
      const y=(phase+t*speed)%(h+80)-25
      const x=(r()*w-y*.28+w) % w
      const len=3+r()*4+layer*4
      c.moveTo(Math.floor(x),Math.floor(y))
      c.lineTo(Math.floor(x+len*.28),Math.floor(y-len))
    }
    c.lineWidth=layer?1:.75
    c.strokeStyle=layer?'#d4fff944':'#dfecff24'
    c.stroke()
  }
  for(let i=0;i<48;i++){
    const x=r()*w,y=h*(.472+.165*r())
    const a=(t*1.54+i*.1327)%1
    const half=5*a+1
    if(a<.78)pen(c,[[x-half,y],[x,y+1],[x+half,y]],a>.38?'#b9e9ff38':'#d9fff98a')
  }
}

// A small foreground plate, cached beside the sky. A passing train or boat
// moves behind the office tower, while the playable floor stays in front.
export function officeTower(g:Game,town:Town,time:number){
  const park=g.growth?.sites[town]
  if(!park?.floors)return
  const sheet=canvas(120,250),c=sheet.getContext('2d')!
  const evening=time>=2, river=town==='river'
  const shade=evening?'#1b3051':time===1?'#344569':'#39597a'
  const trim=evening?'#6484a4':'#99a9b6'
  const roof=evening?'#47638c':time===1?'#c39b93':'#839db3'
  const accent=river?'#ffbd8c':'#8edece'
  const dark=wash(shade,-18)
  const n=Math.min(park.floors,9)
  const start=78-7*(n-1)
  const owned=river?12:10
  const shared=town==='bay'?6+(g.company.built.includes('annex')?4:0):
    (g.company.built.includes('branch')?4:0)+(g.company.built.includes('workshop')?4:0)
  function lit(index:number){
    const key=deskDepartment(park!.crew,index)
    return key?departments[key].color:''
  }
  const r=random(river?78:860)
  const face=(x:number,y:number,side:boolean)=>{
    const width=side?27:62
    const ledge=side?wash(trim,-34):trim
    dot(c,x,y,width,252,side?dark:shade)
    dot(c,x,y,width,2,ledge)
    for(let level=0;level<24;level++){
      const line=y+level*8
      if(line>=250)break
      const floor=park.floors-level-1
      const panes=side?owned-7:7
      const span=side?24/panes:8.4
      dot(c,x,line+1,width,1,side?shade:wash(shade,15))
      dot(c,x,line+7,width,1,dark)
      for(let j=0;j<panes;j++){
        const spot=x+2+j*span
        const light=floor>=0?lit(shared+floor*owned+(side?7:0)+j):''
        const color=light||(!side&&floor<0&&r()>.82?'#d6b99e':side?'#203550':'#365378')
        dot(c,spot,line+2,span-1,4,color+(light?evening?'f1':'a7':'8f'))
        dot(c,spot,line+2,span-1,1,light?'#fff9e855':'#97accd2b')
        if(j%2)dot(c,spot+1,line+5,2,1,'#161e3a99')
      }
      if(floor===0)dot(c,x,line+6,width,1,accent)
    }
    dot(c,x,y,2,250,ledge+'88')
    dot(c,x+width-2,y,1,250,dark)
  }
  // Shallow perspective, matched to the warmer west face of the play floor.
  c.save()
  c.translate(14,start)
  c.transform(1,.19,0,1,0,0)
  face(0,0,false)
  c.restore()
  c.save()
  c.translate(76,start+12)
  c.transform(1,-.34,0,1,0,0)
  face(0,0,true)
  c.restore()
  const y=start
  poly(c,[[13,y],[42,y-10],[104,y+2],[76,y+12]],roof,trim)
  poly(c,[[21,y],[43,y-7],[95,y+2],[75,y+9]],wash(roof,-20),dark)
  for(let i=0;i<3;i++){
    const x=48+i*10,yy=y-4+i*2
    dot(c,x,yy,8,5,shade);dot(c,x,yy,8,2,trim)
    dot(c,x+2,yy,4,1,dark)
  }
  dot(c,39,y-24,1,23,dark)
  dot(c,36,y-16,7,1,trim)
  dot(c,38,y-25,3,2,'#ff8c80')
  if(evening)halo(c,[39,y-24],6,'#ff8a656e')
  dot(c,24,y-9,11,10,shade)
  dot(c,24,y-9,11,2,accent)
  dot(c,26,y-6,5,4,accent)
  dot(c,27,y-5,3,2,shade)
  for(let i=0;i<4;i++)dot(c,77+i*3,y-3+i*.6,2,2,accent)
  const glow=evening?'#12152603':'#debc8f12'
  c.globalCompositeOperation='source-atop'
  dot(c,0,0,120,250,gradient(c,0,231,glow,'#1726471c','#09112bdb'))
  return sheet
}
export function towerPlate(c:Ink,image:HTMLCanvasElement,w:number,h:number,town:Town){
  const scale=Math.max(h*.46/250,Math.min(h/448,w/735))
  const width=120*scale
  const x=town==='bay'?w*.015:w*.985-width
  c.drawImage(image,Math.floor(x),Math.floor(h*.54),Math.ceil(width),Math.ceil(250*scale))
}
