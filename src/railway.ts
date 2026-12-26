import type {Game,Town} from './model.ts'
import {canvas,dot,gradient,halo,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {dispatchNotice} from './delivery.ts'

export function freightBoard(g:Game){
  const s=dispatchNotice(g)
  const last=g.growth?.history.at(-1)
  const active=s?.soon.length??0
  const visits=s?.visits.length??0
  const repair=s?.visits.some(v=>v.visit.fine)??false
  return {active,visits,repair,shipped:last?.lines.some(r=>r.sold>0)??false}
}
type Board=ReturnType<typeof freightBoard>

const ink='#111f39',near='#182945',windowLight='#ffe5a0'
function streetPalette(scene:number,river:boolean){
  const night=scene===2||scene===4,wet=scene===3,lit=wet||night||scene===1
  const wall=night?'#233357':wet?'#2c4062':scene===1?'#55415b':scene===5?'#445577':'#385777'
  const rim=night?'#66749a':wet?'#7283a0':scene===1?'#c68789':'#9da5aa'
  const color=river?'#d46455':'#398f9d'
  const trim=river?'#ffbe84':'#86e1d0'
  return {lit,night,wet,wall,rim,color,trim,glass:lit?'#fabb70':'#82adc1',glow:lit?'#ffbe65':'#ffe1a5'}
}
type Palette=ReturnType<typeof streetPalette>
function stripes(c:Ink,x:number,y:number,count:number,color:string){
  for(let i=0;i<count;i++)dot(c,x+i*4,y,2,2,color)
}
function platform(c:Ink,w:number,h:number,a:Palette){
  dot(c,0,0,w,12,near)
  dot(c,0,-3,w,4,a.wall)
  dot(c,0,-3,w,1,a.rim)
  dot(c,0,0,w,1,ink)
  dot(c,0,3,w,1,a.rim)
  dot(c,0,6,w,2,a.wall)
  dot(c,0,11,w,2,'#081634')
  for(let x=-44;x<w;x+=88){
    for(let j=0;j<11;j++)dot(c,x+j*8,-1,3,1,a.rim+'83')
    dot(c,x-6,12,17,3,a.wall)
    dot(c,x,14,8,h,ink)
    dot(c,x,15,2,h,a.wall)
    pen(c,[[x-14,12],[x,26],[x+7,26],[x+20,12]],ink,3)
    pen(c,[[x-13,12],[x+1,26]],a.rim+'8a')
    dot(c,x-3,9,12,3,ink)
    dot(c,x,6,13,1,a.trim+'85')
    stripes(c,x+20,5,3,a.rim+'8d')
    if(a.lit){
      halo(c,[x+49,13],13,a.glow+'35')
      dot(c,x+44,12,10,1,windowLight)
      dot(c,x+45,13,8,1,a.glow+'77')
    }
    for(let j=0;j<3;j++){
      const u=x+28*j+4
      dot(c,u,1,1,3,near)
      dot(c,u,8,1,2,a.rim+'94')
    }
  }
}
function factory(c:Ink,x:number,y:number,a:Palette,h:number,b:Board){
  const {wall,rim,lit,trim,color}=a
  dot(c,x+12,y-18,7,18,near);dot(c,x+13,y-18,2,17,rim)
  for(const j of [0,5,13])dot(c,x+11,y-18+j,9,2,wall)
  for(let n=0;n<3;n++){
    const u=x+28+13*n
    dot(c,u,y-6,11,7,near);dot(c,u,y-7,11,2,rim)
    dot(c,u+3,y-5,1,4,wall);dot(c,u+6,y-5,1,4,wall)
  }
  // A miniature chip sign and its rooftop conduit.
  const sx=x+76
  dot(c,sx-5,y-23,2,23,near);dot(c,sx+7,y-23,2,23,near)
  dot(c,sx-10,y-25,23,21,ink)
  dot(c,sx-9,y-24,21,19,wall)
  dot(c,sx-7,y-19,17,10,ink)
  const shine=b.visits?(b.repair?'#ff876c':'#ffcc74'):trim
  for(const step of [0,1,2,3]){
    dot(c,sx-5+4*step,y-21,1,3,shine)
    dot(c,sx-5+4*step,y-10,1,3,shine)
  }
  dot(c,sx-5,y-18,13,8,shine)
  dot(c,sx-4,y-17,11,6,wall)
  pen(c,[[sx-4,y-14],[sx-2,y-14],[sx,y-16],[sx+2,y-12],[sx+4,y-14],[sx+7,y-14]],shine)
  if(lit)halo(c,[sx+1,y-15],20,shine+'42')
  dot(c,x,y,96,h,near);dot(c,x,y,95,2,rim)
  dot(c,x+3,y+2,93,2,wall)
  dot(c,x+3,y+6,87,9,ink)
  dot(c,x+5,y+7,84,6,wall)
  for(let n=0;n<13;n++){
    const u=x+5+n*6
    dot(c,u,y+7,5,6,lit&&n%4!==1?a.glass:'#36506c')
    dot(c,u,y+7,5,1,lit?windowLight:rim+'a8')
    dot(c,u,y+11,5,2,ink+'54')
    if(n%3===0)dot(c,u+2,y+10,2,3,near)
  }
  dot(c,x+95,y+2,2,h,wall)
  dot(c,x+42,y+17,48,1,wall)
  for(let i=0;i<4;i++)dot(c,x+14+i*5,y+18,3,2,i<b.active?windowLight:color)
  for(let i=0;i<3;i++){
    dot(c,x+95+i*8,y+13,10,2,rim)
    dot(c,x+102+i*8,y+14,2,h,wall)
  }
}
function tiled(c:Ink,x:number,y:number,a:Palette,h:number,river:boolean){
  const wall=river?'#703c46':a.wall
  const trim=river?'#e07656':a.color
  dot(c,x,y,77,h,near)
  dot(c,x+4,y+2,69,15,wall)
  for(let i=0;i<9;i++){
    const u=x+7+i*7
    dot(c,u,y+5,5,10,a.lit?a.glass:'#8097a3')
    dot(c,u,y+9,5,1,wall)
    dot(c,u,y+13,5,1,wall)
    dot(c,u,y+5,5,2,ink+'42')
    if(river)dot(c,u+2,y+4,1,12,wall+'bc')
  }
  if(river){
    poly(c,[[x-8,y],[x+4,y-3],[x+22,y-13],[x+55,y-13],[x+73,y-3],[x+85,y]],'#273959',ink)
    for(let i=0;i<11;i++)pen(c,[[x+21+i*3.5,y-12],[x+5+i*6.7,y]],'#505779')
    pen(c,[[x-7,y-4],[x+4,y-1],[x+71,y-1],[x+84,y-4]],a.rim,2)
    pen(c,[[x+17,y-15],[x+20,y-13],[x+55,y-13],[x+59,y-15]],a.rim,2)
  }else{
    dot(c,x-1,y-8,80,10,ink);dot(c,x-1,y-8,80,2,a.rim)
    for(let i=0;i<19;i++)dot(c,x+i*4,y-5,3,4,i%2?trim:'#e8c190')
    for(const n of [0,1]){
      const u=x+9+n*17
      dot(c,u,y-15,14,7,near);dot(c,u+1,y-14,12,4,a.wall)
      dot(c,u,y-16,14,1,a.rim)
      stripes(c,u+2,y-13,3,ink)
    }
  }
  dot(c,x-4,y,85,2,ink)
  dot(c,x-2,y+2,81,1,trim)
  for(const i of [1,2,3]){
    const u=x+22*i-5
    dot(c,u-1,y+2,2,4,ink)
    oval(c,[u,y+7],2.6,4,trim)
    if(a.lit||river){
      dot(c,u-1,y+5,2,5,windowLight)
      halo(c,[u,y+7],8,'#ff8b4881')
    }
    dot(c,u-1,y+11,2,1,ink)
  }
  dot(c,x-3,y+17,83,2,wall)
  dot(c,x,y+19,77,2,ink)
}
function trees(c:Ink,x:number,y:number,n:number,a:Palette,river:boolean){
  const r=random(Math.floor(x*72))
  for(let i=0;i<n;i++){
    const px=x+i*12,py=y-4-r()*10
    dot(c,px-1,py,3,y-py+5,near)
    const top=river?'#975664':a.night?'#2e4b67':'#426e77'
    for(let j=0;j<11;j++){
      const u=px+r()*12-6,v=py+r()*8-4
      oval(c,[u,v],4,5,j<4?top:near)
      if(j%3===0)dot(c,u,v-4,2,1,a.lit?a.glow+'8d':top)
    }
  }
}
function roadLamp(c:Ink,x:number,y:number,a:Palette){
  dot(c,x,y-25,2,28,ink);dot(c,x-2,y-1,6,4,near)
  dot(c,x,y-26,9,2,near);dot(c,x+6,y-25,7,3,ink)
  dot(c,x+6,y-24,6,2,a.lit?windowLight:a.rim)
  if(!a.lit)return
  halo(c,[x+9,y-23],13,a.glow+'77')
  poly(c,[[x+7,y-22],[x+11,y-22],[x+19,y],[x-1,y]],a.glow+'19')
  dot(c,x,y+1,16,1,a.glow+'6d')
}
function wagon(c:Ink,x:number,a:Palette,color:string,cargo:boolean,marked:boolean){
  dot(c,x,-3,40,2,ink)
  for(const u of [x+3,x+26]){
    dot(c,u,-3,8,3,near)
    dot(c,u+1,-2,2,2,ink)
    dot(c,u+6,-2,2,2,ink)
  }
  if(cargo){
    dot(c,x,-16,37,13,near)
    dot(c,x+1,-15,35,11,color)
    dot(c,x,-16,37,1,wash(color,46))
    for(let i=0;i<11;i++)dot(c,x+2+i*3,-15,1,10,wash(color,-20))
    if(marked){
      dot(c,x+13,-14,11,8,near);dot(c,x+15,-12,7,4,a.trim);dot(c,x+16,-11,5,2,near)
      for(let i=0;i<3;i++)dot(c,x+16+i*2,-13,1,1,a.trim)
    }else{
      dot(c,x+4,-13,6,2,'#eadac88e');dot(c,x+31,-7,3,2,'#eac88c')
    }
    dot(c,x+1,-5,35,1,ink+'5e')
    return
  }
  dot(c,x,-17,37,14,near);dot(c,x+1,-16,35,12,color)
  dot(c,x+2,-15,33,8,'#efe3c4');dot(c,x+1,-16,35,1,'#ffe8c0')
  dot(c,x+13,-20,12,3,a.wall);dot(c,x+14,-20,10,1,a.rim)
  for(let i=0;i<6;i++){
    const u=x+3+i*5.5
    dot(c,u,-14,4,5,a.lit?windowLight:'#376488')
    if(i===1||i===4)dot(c,u,-10,2,2,near)
    if(i===0||i===5)dot(c,u-1,-8,6,4,near+'59')
  }
  dot(c,x+3,-6,32,1,'#f7c782')
}
function train(c:Ink,x:number,a:Palette,b:Board,river:boolean){
  const color=river?'#bd544e':'#397c96'
  wagon(c,x,a,color,false,false)
  const cars=river?2:2+Math.min(b.active,2)
  for(let i=1;i<=cars;i++){
    const tint=river?color:['#af5a4e','#557a9d','#bb854e','#427c76'][i-1]
    wagon(c,x-i*40,a,tint,!river,i<=b.active||b.shipped&&i===1)
  }
  if(river){
    pen(c,[[x+11,-17],[x+2,-22],[x+11,-26],[x+23,-26]],near)
    dot(c,x-2,-14,2,11,ink)
  }
  const u=x+37
  poly(c,[[u-6,-16],[u,-16],[u+6,-10],[u+6,-4],[u-6,-4]],color,near)
  poly(c,[[u-4,-15],[u,-15],[u+5,-10],[u-4,-10]],'#233954')
  dot(c,u+4,-8,3,2,windowLight)
  dot(c,x-cars*40,-8,2,2,'#ff8069')
  if(a.lit){
    halo(c,[u+6,-7],9,'#fff7b6a6')
    poly(c,[[u+5,-7],[u+35,-2],[u+33,0],[u+6,-5]],'#ffe6c84b')
    halo(c,[x-cars*40,-7],8,'#ff66437a')
    if(a.wet)dot(c,u-5,1,15,1,'#ffbd8396')
  }
}
// The two halves of the railway are cached in sky pixels. Trains, window
// signals and a single steam vent use the same paused clock as the office.
export function railway(w:number,h:number,town:Town,scene:number,b:Board){
  const river=town==='river',a=streetPalette(scene,river)
  const scale=Math.max(.56,Math.min(1.3,h/403,Math.max(.68,w/676)))
  const base=Math.round(h*.836),width=Math.ceil(w/scale),cut=63,height=Math.ceil((h-base)/scale)+cut
  const back=canvas(width,height),front=canvas(width,height)
  const c=back.getContext('2d')!,f=front.getContext('2d')!
  c.translate(0,cut);f.translate(0,cut)
  const start=river?width-118:18
  const offset=river?26:width-112
  const dy=-21
  if(river)dot(c,0,-26,width,1,near+'bd')
  for(let i=-12;i<width;i+=112){
    dot(c,i,-18,2,19,near)
    dot(c,i-5,-18,12,1,a.rim)
    if(river){
      dot(c,i,-34,2,20,near)
      pen(c,[[i,-34],[i+10,-26],[i,-26]],ink)
    }
  }
  // Deeper roofs and trees break the hard edge of the water.
  tiled(c,offset,-18,a,height,river)
  factory(c,start,dy,a,height,b)
  for(const x of [start-25,start+111,offset-18,offset+86])trees(c,x,-2,3,a,river)
  platform(c,width,height,a)
  for(let i=22;i<width;i+=122)roadLamp(f,i,0,a)
  for(let i=0;i<width;i+=42){
    dot(f,i,1,1,5,a.wall)
    dot(f,i+1,3,2,1,a.glow+'9a')
  }
  const foreground=height-cut
  for(let i=0;i<width;){
    const x=i,y=19+((i*73)%19),cols=4+i%6
    const facade=x%3===1?wash(near,7):near
    const span=cols*8+2
    dot(f,x,y,span,foreground,facade)
    dot(f,x-1,y,span,1,a.rim+'77')
    dot(f,x+span-3,y+1,3,foreground,ink)
    dot(f,x+10,y-6,10,6,facade)
    dot(f,x+9,y-6,12,1,a.wall)
    for(let j=0;j*7<foreground-y;j++){
      const level=y+4+j*7
      for(let u=0;u<cols;u++){
        const lit=a.lit&&(j*41+u*31+x*199)%13<3
        dot(f,x+2+u*8,level,4,3,lit?a.glass+'af':a.wall)
        if((j*7+u+x)%6===0)dot(f,x+2+u*8,level+1,4,1,ink)
      }
      if(j%4===1)dot(f,x+1,level+4,span-4,1,ink)
    }
    if(i%2)trees(f,x-7,y+3,2,a,river)
    i+=span-1
  }
  dot(f,0,-6,width,height,gradient(f,-6,foreground+6,'#10234100','#14213a50','#07122cc9'))
  return (ctx:Ink,t:number)=>{
    ctx.save();ctx.translate(0,base);ctx.scale(scale,scale)
    ctx.globalAlpha=scene===5?.81:.96
    ctx.drawImage(back,0,-cut)
    for(let j=0;j<4;j++){
      const age=(t*.39+j/4)%1
      const x=start+15+(river?-1:1)*(6*age+Math.sin(age*5+t)*2)
      ctx.globalAlpha=(1-age)*.38
      oval(ctx,[x,dy-21-age*24],2+age*4,2+age*3,'#e1e2e5')
    }
    ctx.globalAlpha=scene===5?.78:.9
    if(b.visits){
      const x=start+77,y=dy-28
      halo(ctx,[x,y],6+Math.sin(t*2)*2,b.repair?'#ff574dcc':'#ffbe61db')
      dot(ctx,x-1,y-1,2,2,windowLight)
    }
    const run=width+308
    const x=Math.round((t*(river?27:33)+(river?width*.22:width*.26)+66)%run)-66
    if(river){ctx.save();ctx.translate(width,0);ctx.scale(-1,1)}
    train(ctx,x,a,b,river)
    if(river)ctx.restore()
    ctx.globalAlpha=1
    ctx.drawImage(front,0,-cut)
    ctx.restore()
  }
}
