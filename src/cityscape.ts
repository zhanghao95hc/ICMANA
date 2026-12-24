import { canvas, dot, gradient, halo, oval, pen, poly, random, wash } from './isometric.ts'
import type { Ink, Point } from './isometric.ts'
import type { Town } from './model.ts'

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
export const timeOfDay=(week:number)=>[4,7,11,15,19,21].includes(week)?2:[2,5,8,10,12,14,17,20,22].includes(week)?1:0
export const skyNames=['午后','日落','夜班']
export function skyline(w:number,h:number,town:Town,time:number){
  const pg=canvas(w,h),c=pg.getContext('2d')!
  const river=town==='river'
  const r=random(river?3141:163)
  const m=[daylight,twilight,blueHour][time]
  const sea=h*.448,star=time===2
  const sx=(river?.32:.685)*w,sy=sea-h*.241
  dot(c,0,0,w,h,gradient(c,0,sea,...m.sky))
  if(star)for(let i=0;i<220;i++){
    dot(c,w*r(),sea*r(),1,1,'#fdedceaa')
  }
  halo(c,[sx,sy],h*.35,star?'#ffe6ba40':'#ffb165ee')
  oval(c,[sx,sy],h*.048,h*.048,m.sun)
  if(star)oval(c,[sx+8,sy-4],h*.045,h*.045,'#43547e')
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
      if(star)dot(c,x+width*.42,y-height-14,1,1,warm)
    }
    const step=Math.max(3,2+layer)
    const block=2+layer
    const roof=r()>.74
    for(let j=5;j<height;j+=step+1){
      if(roof)dot(c,x+1,y-j,face-2,1,'#16294a28')
      for(let i=2;i<width-2;i+=block+1){
        const lit=r()>(star?.64:time?.77:.91)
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
    const light=Math.abs(sx-x)<w*(.021+a*.132)
    dot(c,x,y,1+r()*(a*15+5),1,light?m.light+'77':r()>.46?'#ffddce30':'#21406d35')
  }
  for(let x=0;x<w;x+=13){
    const base=sea+2+r()*12
    for(let i=0;i<12;i++)dot(c,x+r()*9,base+i*3,2+r()*4,1,(star?m.light:'#f2c7a1')+'22')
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
    for(let i=0;i<6;i++){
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
  if(town==='river'){
    const x=(t*34)%(w+165)-135,y=h*.542-9
    dot(c,x,y,116,8,'#fff0ce')
    dot(c,x,y+5,116,2,'#629ec7')
    for(let i=0;i<19;i++)dot(c,x+i*6,y+1,4,3,time===2?'#ffb34f':'#354e78')
    poly(c,[[x+116,y],[x+126,y+7],[x+116,y+7]],'#fff0ce')
  }
  for(let i=0;i<7;i++){
    const x=(t*10+i*21)%(w+160)-130,y=h*(.22+(i%3)*.018)+Math.sin(i+t*.7)*5
    const wing=Math.sin(t*4+i*2)*2.3
    pen(c,[[x-3,y+wing-1],[x,y],[x+3,y+wing-1]],time===2?'#e3ddc36b':'#63485699')
  }
  for(let i=0;i<20;i++){
    const x=(Math.sin(i*189.34)+1)*.5*w,y=h*(.48+Math.abs(Math.cos(i))*.154)
    dot(c,x,y,2+Math.sin(i+t*2)*2,1,'#ffe8bc90')
  }
}
