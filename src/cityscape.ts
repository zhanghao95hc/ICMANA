import {harbourLights} from './festivalArt.ts'
import {fairPlan} from './lantern.ts'
import { canvas, dot, gradient, halo, oval, pen, poly, random, wash } from './isometric.ts'
import type { Ink, Point } from './isometric.ts'
import type { Game,Town } from './model.ts'

const daylight={
  sky:['#80b6cd','#ffe0b5','#d8a498'],water:['#759db4','#537594','#46577a','#172441'],
  horizon:'#d99c86',sun:'#fff5cc',cloud:'#ffe9c6',towers:['#af94a1','#827f9e','#505d83','#324666','#243656'],light:'#ffdfad',iron:'#4b4b6c'
}
const twilight={
  sky:['#40467d','#da7292','#f99465'],water:['#8a658a','#58537b','#363d67','#192445'],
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
export const timeOfDay=(week:number)=>[3,9,16,18,27,28].includes(week)?3:[4,7,11,15,19,21,24,30,31].includes(week)?2:
  [2,5,8,10,12,14,17,20,22,25,26,29,32].includes(week)?1:0
export const skyNames=['午后','日落','夜班','雨幕','灯会夜']
export function skyline(w:number,h:number,town:Town,time:number){
  const pg=canvas(w,h),c=pg.getContext('2d')!
  const river=town==='river'
  const r=random(river?3141:163)
  const m=[daylight,twilight,blueHour,rainFront,festival][time]
  const rain=time===3
  const sea=h*.448,star=time===2||time===4
  const sx=(river?.32:.685)*w,sy=sea-h*.241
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
    halo(c,[sx,sy],h*.35,star?'#ffe6ba40':'#ffb165ee')
    oval(c,[sx,sy],h*.048,h*.048,m.sun)
    if(star)oval(c,[sx+8,sy-4],h*.045,h*.045,time===4?'#462f67':'#43547e')
  }
  for(let i=0;i<26;i++){
    const cloudX=r()*w,y=sea*(.17+r()*.58)
    c.globalAlpha=.15+r()*.32
    for(let j=0;j<6;j++)dot(c,cloudX+r()*w*.08,y+r()*10,8+r()*w*.061,1+r()*4,m.cloud)
  }
  c.globalAlpha=1
  dot(c,0,sea-1,w,h-sea+2,gradient(c,sea,h-sea,...m.water))
  // A stepped skyline, tidal flats and cranes keep the two leases distinct.
  function tower(x:number,y:number,width:number,height:number,layer:number){
    const shade=wash(m.towers[layer],Math.floor(r()*12-6))
    const face=Math.ceil(width*.68)
    dot(c,x,y-height,width,height,shade)
    dot(c,x+face,y-height,width-face,height,wash(shade,-12))
    dot(c,x,y-height,width,2,wash(shade,19))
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
  if(river)for(let i=0;i<26;i++){
    const x=r()*w
    poly(c,[[x-w*.17,sea],[x-w*.07,sea-34],[x,sea-54-r()*65],[x+w*.16,sea]],m.towers[0]+'65')
  }
  for(const layer of [0,1,2]){
    if(rain&&layer===2)dot(c,0,sea*.3,w,sea*.71,gradient(c,sea*.3,sea*.72,'#92cbdf00','#a0d2e270'))
    for(let x=-20;x<w;){
      const width=6+Math.round(r()*24+layer*3),side=Math.abs(.5-x/w)*2
      const n=r()*.48+.14+.38*side
      const height=(sea*.48-layer*sea*.107)*n+8
      tower(x,sea-13+layer*6,width,Math.round(height),layer)
      x+=width+Math.round(r()*5)-2
    }
  }
  dot(c,0,sea-2,w,2,m.iron)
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
  if(!river){
    for(const anchor of [.16,.238,.84,.883]){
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
    }
    for(let i=0;i<3;i++){
      const x=r()*w,y=sea+r()*h*.27
      dot(c,x-25,y+1,43,1,'#f4dbb084')
      poly(c,[[x-8,y-4],[x+14,y-4],[x+10,y],[x-6,y]],m.iron)
      dot(c,x-5,y-9,7,5,'#f9cc9b')
      dot(c,x+2,y-7,7,3,warm)
    }
  }else{
    const y=sea+h*.094
    dot(c,0,y,w,6,'#603751')
    for(let i=-5;i<w;i+=88){
      dot(c,i,y+3,8,41,m.iron)
      pen(c,[[i,y],[i+18,y-36],[i+46,y-43],[i+74,y-36],[i+90,y]],'#953e4e',4)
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
        const top=h*(.97-distance*(.21+r()*.26)+.14*(layer-3))
        tower(side?w-x-width:x,h+7,width,h-top+10,layer)
        x+=width-2
      }
    }
  }
  dot(c,0,0,w,h,gradient(c,0,h,'#1d2d4a12','#283a5707','#1119318a'))
  return pg
}
export function breeze(c:Ink,w:number,h:number,t:number,town:Town,time:number){
  if(town==='bay'){
    const x=(t*11+w*.18)%(w+180)-55,y=h*.563+Math.sin(t*1.9)
    const lamps=time>=2?'#ffdd9e':'#3c627d'
    for(let i=0;i<14;i++){
      dot(c,x-12-i*3,y+(i%4)+Math.sin(t*3-i)*1.4,4+i%4,1,'#efead694')
    }
    poly(c,[[x-24,y-6],[x+32,y-6],[x+23,y+1],[x-20,y+1]],'#25395b')
    dot(c,x-21,y-5,49,2,'#ff926a')
    dot(c,x-19,y-12,39,6,'#f8e6ce')
    dot(c,x-14,y-19,25,6,'#ffdbac')
    dot(c,x-18,y-14,36,2,'#963750')
    dot(c,x+3,y-24,1,6,'#243251')
    dot(c,x+3,y-24,4,2,'#ff8655')
    for(let i=0;i<7;i++)dot(c,x-17+i*5,y-11,3,3,lamps)
    for(let i=0;i<4;i++)dot(c,x-11+i*5,y-18,3,3,lamps)
    if(time>=2){
      halo(c,[x+24,y-7],11,'#ffbd7677')
      for(let i=1;i<=6;i++)dot(c,x+14+Math.sin(t+i)*4,y+i*2,5,1,'#ffbc6c88')
    }
  }
  if(town==='river'){
    const x=(t*34)%(w+165)-135,y=h*.542-9
    dot(c,x,y,116,8,'#fff0ce')
    dot(c,x,y+5,116,2,'#629ec7')
    for(let i=0;i<19;i++)dot(c,x+i*6,y+1,4,3,time>=2?'#ffb34f':'#354e78')
    poly(c,[[x+116,y],[x+126,y+7],[x+116,y+7]],'#fff0ce')
  }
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
