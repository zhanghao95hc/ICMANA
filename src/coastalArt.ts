import {canvas,dot,gradient,halo,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'

// Panoramas are painted at a single pixel scale. The horizon and the point of
// reflection are shared by the static artwork, the moving boats and the lights.
export const wharves=['harbour','works','crossing','islets','evening','rooftop'] as const
export type Wharf=typeof wharves[number]
export const horizons={
  harbour:{name:'七号码头',sky:['#2b829e','#86ded4','#ffedb1'],sea:['#5ab6b6','#146894','#113763'],sun:[124,27],ridge:'#649aa4',shade:'#285779',glint:'#fff5bc'},
  works:{name:'白礁工业港',sky:['#475886','#ea8577','#ffe49a'],sea:['#fda477','#785375','#342e58'],sun:[233,37],ridge:'#b76c75',shade:'#523959',glint:'#fff2a8'},
  crossing:{name:'栖川大桥',sky:['#12204a','#5257a3','#da8395'],sea:['#836799','#354087','#101b45'],sun:[259,19],ridge:'#634d87',shade:'#2a315d',glint:'#ffd99b'},
  islets:{name:'折青灯塔',sky:['#0a284a','#115f86','#e0859c'],sea:['#44799b','#125377','#0b2045'],sun:[95,26],ridge:'#394b78',shade:'#1b3758',glint:'#ffe8ae'},
  evening:{name:'榆巷夜市',sky:['#16244d','#34528b','#bd6484'],sea:['#664673','#402d50','#191b30'],sun:[173,24],ridge:'#514570',shade:'#262f51',glint:'#ffcb89'},
  rooftop:{name:'天台放映场',sky:['#44468c','#ee8281','#ffd486'],sea:['#db7986','#774265','#30274f'],sun:[94,39],ridge:'#ae6882',shade:'#573d65',glint:'#ffcb8a'}
}
export const width=360,height=104
const sea=60,shadow='#152946',cream='#fff3c4',iron='#283557'
const night=(k:Wharf)=>k==='islets'||k==='evening'||k==='crossing'
export type VisitFrame={person?:string,step:1|2|3,route?:0|1}
// Return visits have a different sky, reflection and sun position. Keep the
// buildings and the line of the hills registered against their original shore.
const afterglow={
  sky:['#493d87','#b05ba3','#ffc782'],sea:['#dd816f','#77589e','#202957'],
  ridge:'#865394',shade:'#473968',glint:'#ffc891'
}
const moonrise={
  sky:['#0f2450','#285b92','#a283bd'],sea:['#6189ba','#305e91','#152b5d'],
  ridge:'#4d5583',shade:'#2e3e6d',glint:'#90e9ee'
}
const east={
  sky:['#183d68','#5f9aaa','#faaca0'],sea:['#e7ab90','#357587','#1a3d66'],
  ridge:'#62668b',shade:'#343e68',glint:'#ffcb9d'
}
function toneFor(k:Wharf,shot?:VisitFrame){
  if(!shot||shot.step===1)return {...horizons[k],dark:night(k)}
  const final=shot.step===3
  const cool=final?k==='rooftop'||k==='works'||k==='evening':k==='works'
  const early=final&&!cool||k==='crossing'||k==='evening'
  const palette=cool?moonrise:early?east:afterglow
  const x=k==='crossing'?final?250:96:k==='islets'?120:k==='works'?222:final?80:154
  return {...palette,sun:[x,cool?21:early?41:48],dark:cool||early&&k==='evening'}
}
function background(c:Ink,k:Wharf,shot?:VisitFrame){
  const a=toneFor(k,shot),dark=a.dark
  const [sx,sy]=a.sun,r=random(621+wharves.indexOf(k)*97)
  dot(c,0,0,width,sea,gradient(c,0,sea,...a.sky))
  if(dark)for(let n=0;n<94;n++)dot(c,r()*width,r()*39,1,1,n%3===0?'#f6fbffae':'#f6fbff66')
  halo(c,[sx,sy],dark?37:70,dark?'#a5deff69':'#ffdd8dcb')
  const radius=dark?7:k==='works'?15:11
  oval(c,[sx,sy],radius,radius,dark?'#fff5d6':'#fffcce')
  if(dark&&k!=='islets')oval(c,[sx+3,sy-2],radius-1,radius-1,k==='evening'?'#294475':'#384285')
  for(let n=0;n<16;n++){
    const x=r()*width,y=r()*41+6
    if(Math.abs(x-sx)<30)continue
    for(let j=0;j<12;j++){
      const xx=x+r()*40,yy=y+r()*5
      dot(c,xx,yy,r()*28+4,1+r()*2,dark?'#ffb59d15':'#fff4ca36')
      if(j%4===0)dot(c,xx+3,yy+2,r()*21+6,1,dark?'#ff9d976b':'#fff5c5ac')
    }
  }
  for(let j=0;j<2;j++){
    let h=0
    for(let x=0;x<width;x++){
      h=h*.87+(r()-.5)*2
      const rise=(6+4*Math.cos(x/22+j*2)+Math.sin(x/10+j)*2+h)*(k==='islets'?1.55:1)
      const high=Math.max(0,Math.round(rise*(j?.7:1)))
      dot(c,x,sea-high,1,high,j?a.ridge:a.ridge+'93')
    }
  }
  const water=gradient(c,sea,height-sea,...a.sea)
  dot(c,0,sea,width,height-sea,water)
  for(let n=0;n<465;n++){
    const x=r()*width,y=sea+Math.pow(r(),1.7)*44
    const sun=Math.abs(x-sx)<9+(y-sea)*.6
    dot(c,x,y,r()*(3+(y-sea)*.2)+1,1,sun?a.glint+'bc':n%2===1?'#ffffff38':'#1b285633')
  }
  if(k!=='islets'){
    for(let j=0;j<2;j++)for(let x=-3;x<width;){
      const n=Math.abs(sx-x)
      const w=3+Math.floor(r()*9),h=Math.round((4+r()*(k==='crossing'?39:28))*Math.min(1,n/86)*(j?.61:1))
      if(k==='harbour'&&x<177||k==='works'&&n<43){x+=w;continue}
      const wall=j?wash(a.shade,9):a.ridge
      dot(c,x,sea-h,w,h,wall)
      dot(c,x,sea-h,w,1,dark?'#ff9d91':'#ffe8ae')
      dot(c,sx>x?x+w-3:x,sea-h,3,h,wash(wall,-13))
      if(h>14){
        dot(c,x+1,sea-h-2,w/2,2,wall)
        if(w%2===1)dot(c,x+2,sea-h-6,1,4,wall)
        for(let y=3;y<h;y+=3){
          for(let p=1;p<w-1;p+=3)if(r()>.52)dot(c,x+p,sea-h+y,2,1,dark&&r()>.3?cream:'#f5f0ef5e')
        }
      }
      if(j&&dark)for(let i=0;i<4;i++)dot(c,x+r()*4,sea+r()*20,1+r()*2,1,i%2?'#ffe38688':'#68b7db8c')
      x+=w+Math.round(r()*3)
    }
  }
}
function bank(c:Ink,x:number,y:number,w:number,h:number,tone:string,seed:number){
  const r=random(seed)
  let n=0
  for(let i=0;i<w;i++){
    n=n*.77+(r()-.5)*2.4
    const top=Math.max(0,Math.sin(i/w*Math.PI)*h+n)
    dot(c,x+i,y-top,1,top,tone)
    if(top>1){
      dot(c,x+i,y-top,1,1+r()*top*.28,wash(tone,14+i%8))
      if(i%3===1)dot(c,x+i,y+r()*2,4,1,'#ffefd78f')
    }
  }
}
function beacon(c:Ink,x:number,y:number,night:boolean){
  const right=night?'#727799':'#ffdbb7'
  const light=night?'#c5cfe3':cream
  poly(c,[[x-7,y],[x-4,y-31],[x+4,y-31],[x+7,y]],right,iron,.8)
  poly(c,[[x-6,y],[x-4,y-30],[x+1,y-30],[x+1,y]],light)
  for(const h of [7,22]){
    dot(c,x-5,y-h-4,10,5,'#d35448')
    dot(c,x+1,y-h-4,4,5,'#a03d4d')
  }
  for(const h of [0,17,29])dot(c,x-2,y-h-2,2,h?3:6,iron)
  dot(c,x-8,y-33,16,3,iron)
  dot(c,x-6,y-33,11,1,'#dd7751')
  dot(c,x-4,y-40,8,7,iron);dot(c,x-3,y-39,6,6,'#ffbd58')
  dot(c,x-1,y-38,2,4,'#fffddb')
  poly(c,[[x-6,y-40],[x,y-45],[x+6,y-40]],'#ca534f',iron,1)
  dot(c,x,y-48,1,4,iron)
  for(let i=-7;i<8;i+=3)dot(c,x+i,y-36,1,4,iron)
  dot(c,x-7,y-36,15,1,iron)
  halo(c,[x,y-36],night?14:7,'#ffb83dd1')
}
function pier(c:Ink,x:number,y:number,w:number){
  for(let i=0;i<w-2;i+=17){
    dot(c,x+i,y,5,11,shadow)
    dot(c,x+i,y,1,10,'#d99c74')
    dot(c,x+i-1,y+11,8,1,'#ffc67377')
  }
  dot(c,x,y,w,5,'#604450');dot(c,x,y,w,2,'#ffc38a')
  for(let i=0;i<w;i+=9)dot(c,x+i,y,1,2,'#5a4a5a')
}
function mill(c:Ink,x:number,y:number,h:number,t:number){
  dot(c,x-1,y,3,h,'#f1e1cc');dot(c,x+1,y,1,h,'#71869e')
  for(let j=0;j<3;j++){
    const a=t*.4+j*Math.PI*2/3+h
    const b=Math.cos(a)*h*.61,d=Math.sin(a)*h*.61
    poly(c,[[x,y],[x+b*.35-d*.09,y+d*.35+b*.09],[x+b,y+d]],'#f6f3e5')
    pen(c,[[x,y],[x+b,y+d]],'#d8e3ff',1)
  }
  oval(c,[x,y],1.7,1.7,'#fff3bf')
}
function gantry(c:Ink,x:number,y:number,h:number,dir:number){
  c.save();c.translate(x,y);c.scale(dir,1)
  const color='#712f48',edge='#f99159'
  for(const u of [0,12]){
    dot(c,u,-h,3,h,color);dot(c,u,-h,1,h,edge)
  }
  pen(c,[[1,0],[13,-h+7],[2,-h+7],[13,0]],color,2)
  pen(c,[[-7,-h],[4,-h-12],[28,-h]],color)
  dot(c,-7,-h-1,42,4,color);dot(c,-7,-h-1,42,1,edge)
  dot(c,-7,-h,8,8,iron);dot(c,-6,-h,4,2,cream)
  dot(c,27,-h,1,10,iron);dot(c,25,-h+10,5,2,iron)
  for(let i=18;i<33;i+=3)dot(c,i,-h+1,1,1,'#fcb86d')
  dot(c,4,-h-13,1,2,cream)
  c.restore()
}
const crates=['#d96a48','#396485','#d5a550','#859388','#e8d6b7','#497f81']
function cargo(c:Ink,x:number,y:number,j:number){
  const clr=crates[j%crates.length]
  dot(c,x,y,15,7,iron);dot(c,x+1,y,13,6,clr)
  for(let i=0;i<6;i++)dot(c,x+1+i*2,y+1,1,5,wash(clr,-30))
  dot(c,x+1,y,13,1,wash(clr,32));dot(c,x+9,y+1,4,2,cream)
}
function village(c:Ink,x:number,y:number,n:number,dark:boolean){
  const r=random(x+36)
  for(let j=0;j<n;j++){
    const h=Math.round(6+r()*7)
    dot(c,x,y-h,14,h,dark?'#364168':'#ebba88')
    dot(c,x,y-h,9,h,dark?'#536082':'#f8ebce')
    poly(c,[[x-2,y-h+1],[x+2,y-h-4],[x+12,y-h-4],[x+16,y-h+1]],j%2?'#bd5551':'#35607b',iron,.65)
    dot(c,x+3,y-h-4,9,1,'#ffc084')
    for(const u of [1,5,10])dot(c,x+u,y-h+3,2,3,dark?cream:iron)
    if(j%2)dot(c,x+2,y-5,3,5,iron)
    x+=15
  }
}
function railroad(c:Ink){
  for(const x of [46,226]){
    dot(c,x-2,9,6,59,'#3a2549');dot(c,x-2,9,2,59,'#ed8164')
    dot(c,x-4,31,10,3,'#c7626f')
    dot(c,x-5,57,12,11,'#282952')
    dot(c,x-9,66,20,3,iron)
    halo(c,[x,9],6,'#ff795fdd');dot(c,x,8,2,1,cream)
    for(const d of [-1,1]){
      const wire:Point[]=[]
      for(let i=0;i<=90;i+=3){
        const h=8+30*(1-(1-i/90)**2)
        wire.push([x+d*i,h])
        if(i%9===0){dot(c,x+d*i,h,1,50-h,'#df8b9a');dot(c,x+d*i,48,1,1,cream)}
      }
      pen(c,wire,'#ffc8a4',1.4)
    }
  }
  pen(c,[[316,38],[360,34]],'#eda49e')
  dot(c,0,49,width,6,iron);dot(c,0,49,width,1,'#ffb17c')
  for(let x=0;x<width;x+=5)dot(c,x,51,3,1,x%10?'#ffca80':'#df6e50')
  for(let x=0;x<width;x+=27)dot(c,x,53,2,1,cream)
}
function shore(c:Ink,k:Wharf){
  if(k==='harbour'){
    bank(c,-46,67,149,13,'#35576a',7)
    village(c,-5,58,3,false)
    beacon(c,66,55,false)
    pier(c,0,68,64)
    bank(c,258,66,138,12,'#31707a',2)
    village(c,264,61,7,false)
    pier(c,267,67,93)
    for(const x of [287,310,341]){
      dot(c,x,28,1,43,iron)
      pen(c,[[x-11,64],[x,29],[x+8,63]],'#354658')
      poly(c,[[x-1,32],[x-1,60],[x-11,60]],cream)
    }
  }else if(k==='works'){
    pier(c,0,63,165);pier(c,273,62,89)
    for(const x of [18,54,86,124,313,342])gantry(c,x,62,x%13+21,x>200?-1:1)
    for(let i=0;i<10;i++){
      cargo(c,15*i,56,i)
      if(i%3) cargo(c,i*15,49,i+2)
    }
    for(let i=0;i<6;i++)cargo(c,270+i*15,55,i+1)
  }else if(k==='crossing'){
    railroad(c)
    bank(c,299,78,118,15,'#272950',2)
    village(c,318,69,3,true)
  }else if(k==='islets'){
    bank(c,-15,67,106,12,'#233c60',32)
    village(c,2,62,2,true)
    bank(c,207,75,139,22,'#1b3959',94)
    beacon(c,262,57,true)
    village(c,268,61,3,true)
    bank(c,177,71,76,9,'#153552',8)
    for(const x of [13,27,204,245,277,301]){
      halo(c,[x,63],4,'#ff883a94');dot(c,x,62,2,1,cream)
      for(let j=1;j<7;j++)dot(c,x+Math.sin(j*2),72+j*2,1+j%2,1,'#ffc170a9')
    }
  }else{
    pier(c,6,63,160);pier(c,210,61,160)
    village(c,-2,60,9,true);village(c,239,61,9,true)
  }
}

function train(c:Ink,t:number){
  const x=Math.floor((t*17+95)%620)-125
  for(let i=0;i<4;i++){
    const u=x+i*33
    dot(c,u,41,32,8,'#fdc998')
    dot(c,u,42,32,4,iron)
    for(let k=2;k<30;k+=5)dot(c,u+k,43,3,2,k%3===1?'#83cede':cream)
    dot(c,u+24,42,3,6,'#974964')
    dot(c,u,47,32,1,'#bb4840')
  }
  poly(c,[[x+131,41],[x+139,47],[x+139,49],[x+131,49]],'#ffd39e')
  halo(c,[x+138,47],6,'#ffdb78bd')
  dot(c,x+136,47,3,1,cream)
}
function ferry(c:Ink,x:number,y:number,freight:boolean){
  c.save();c.translate(x,y)
  const w=freight?84:52
  for(let i=0;i<9;i++){
    dot(c,-24+i*5,i%4,7+i*2,1,'#edfff9bd')
    dot(c,-17+i*7,7+i%2,15,1,'#fbf9cc7d')
  }
  for(let j=1;j<8;j++)dot(c,Math.sin(j)*4,j,Math.max(0,w-j*3),1,j%2?'#2224458a':'#c353487f')
  poly(c,[[0,-9],[w-18,-9],[w-14,-11],[w+3,-11],[w-5,-1],[4,-1]],iron)
  dot(c,4,-3,w-9,3,freight?'#bd5441':'#ed7648')
  dot(c,0,-9,w-12,1,cream)
  for(let i=4;i<w-6;i+=7)dot(c,i,-7,2,1,'#dcafa2')
  if(freight){
    for(let j=0;j<4;j++){
      cargo(c,17+j*15,-16,j+1)
      if(j!==2)cargo(c,17+j*15,-23,j+4)
    }
    dot(c,4,-23,12,14,'#dec9a7');dot(c,8,-27,6,4,iron)
    dot(c,3,-22,13,3,cream);dot(c,5,-21,9,1,iron)
  }else{
    dot(c,6,-16,35,7,cream);dot(c,13,-22,24,6,'#fff9d9')
    dot(c,4,-17,39,2,'#f69656')
    dot(c,12,-23,27,2,'#cf543d')
    for(let i=8;i<41;i+=4)dot(c,i,-14,3,3,'#2f5980')
    for(let i=15;i<37;i+=5)dot(c,i,-20,4,3,'#407b8e')
    dot(c,5,-24,5,7,iron);dot(c,5,-23,5,2,'#f57c55')
    dot(c,24,-29,1,7,iron);dot(c,20,-27,7,1,shadow)
    dot(c,19,-29,5,2,'#dc5e44')
    dot(c,8,-10,32,1,'#ff9861')
  }
  dot(c,w-5,-12,2,2,cream)
  dot(c,w-6,-1,9,1,'#fff1d8');dot(c,w-3,-2,3,1,'#ffffff')
  c.restore()
}
function filmFrame(c:Ink,shot?:VisitFrame){
  const later=shot?.step===3
  if(!shot||shot.step===1){
    dot(c,205,20,82,46,gradient(c,19,46,'#fab26f','#fddba1','#eb8d6b'))
    dot(c,205,47,82,19,'#33768b')
    oval(c,[232,39],6,6,cream)
    bank(c,250,54,35,8,'#255674',22)
    poly(c,[[233,51],[249,51],[246,55],[235,55]],iron)
    poly(c,[[240,50],[241,38],[248,50]],cream)
    return
  }
  // A silent test shot, a pair of folding chairs, or the ten minutes of sea.
  const chairs=later&&shot.route===0
  const sky=later?['#1a4778','#57a9b7','#ffb297']:['#573481','#dc6897','#ffe6a0']
  const water=later?['#5983ad','#215188','#183c65']:['#b66595','#694d99','#3e327e']
  dot(c,205,20,82,27,gradient(c,20,27,...sky))
  dot(c,205,47,82,19,gradient(c,47,19,...water))
  const sx=later?264:249
  oval(c,[sx,later?31:40],later?4:6,later?4:6,cream)
  halo(c,[sx,40],12,'#ffdf9e7b')
  const r=random(646)
  for(let i=0;i<60;i++){
    const x=206+r()*76
    dot(c,x,48+r()*17,1+r()*3,1,Math.abs(x-sx)<6?cream:'#d6e2ff8c')
  }
  if(!later){
    for(const x of [210,275]){
      pen(c,[[x,26],[x+(x<240?6:-6),26]],cream)
      pen(c,[[x,26],[x,31]],cream)
      pen(c,[[x,61],[x+(x<240?6:-6),61]],cream)
      pen(c,[[x,61],[x,56]],cream)
    }
    dot(c,270,29,3,3,'#ff815a')
    return
  }
  for(const [x,y] of [[219,35],[231,31],[237,36]])pen(c,[[x-3,y-1],[x,y+1],[x+3,y-1]],cream)
  if(chairs){
    dot(c,205,55,82,11,shadow)
    for(const x of [227,244]){
      dot(c,x,44,14,7,iron);dot(c,x+1,45,12,4,'#fa8e65')
      pen(c,[[x,49],[x,55],[x+11,61]],shadow,2)
      pen(c,[[x+12,49],[x+12,55],[x+1,61]],shadow,2)
      dot(c,x,54,13,2,'#f0ac73')
    }
  }
}
function props(c:Ink,k:Wharf,shot?:VisitFrame){
  if(!shot)return
  if(k==='rooftop'){
    const violet=shot.step===2,late=shot.step===3
    if(late||violet)dot(c,0,76,width,28,violet?'#4f257342':'#101c5559')
    // Seat 17 changes places between the first shot and the premiere.
    const x=late?141:violet?95:243
    const y=late||violet?94:85
    dot(c,x,y,22,10,iron);dot(c,x+1,y,20,7,'#23777c');dot(c,x+2,y,18,1,'#9be0d6')
    dot(c,x+7,y+2,1,4,cream);dot(c,x+10,y+2,4,1,cream)
    pen(c,[[x+13,y+2],[x+11,y+5]],cream)
    if(late&&shot.route===0){
      dot(c,164,94,21,10,iron);dot(c,165,94,19,7,'#317b78');dot(c,166,94,17,1,'#a6ddd0')
    }
    if(violet){
      // Cutting room mullions and the editor's lit strip of frames.
      for(const u of [11,319]){
        dot(c,u,0,9,height,shadow);dot(c,u+8,0,1,height,'#866590')
      }
      dot(c,0,96,width,8,shadow)
      for(let n=0;n<8;n++){
        const u=6+n*30
        dot(c,u,97,29,6,n%2?'#44437b':'#684c83')
        dot(c,u+1,97,7+n,1,'#f7cc96')
      }
    }
  }
  if(k==='evening'&&shot.person==='xu'){
    const later=shot.step===3
    const broth=shot.step===1?[137]:later?[131,182,230]:[185,224]
    dot(c,110,92,144,12,iron);dot(c,107,88,150,9,'#964143');dot(c,107,88,150,2,'#eb9663')
    for(const x of broth){
      oval(c,[x,93],14,2,'#693745')
      poly(c,[[x-11,84],[x+11,84],[x+6,93],[x-6,93]],'#b4d8de')
      oval(c,[x,84],11,3,'#ffefd3');oval(c,[x,84],9,2,'#bc6635')
      dot(c,x-5,83,4,2,'#6f9b5e');dot(c,x+4,84,4,1,cream)
      pen(c,[[x-8,85],[x-15,75]],'#f1bd79')
      pen(c,[[x-6,84],[x-13,74]],'#e19d66')
    }
    if(later)for(const x of [82,165,193,275]){
      dot(c,x,14,1,20,shadow);halo(c,[x,39],16,'#ff983799')
      oval(c,[x,39],6,8,'#ff9774');dot(c,x-3,35,2,9,'#ffe798')
      dot(c,x-3,46,7,2,iron);dot(c,x,48,1,5,'#ffa872')
    }
  }
  if(k==='crossing'&&shot.step>1){
    dot(c,69,38,3,55,iron);dot(c,100,38,3,55,iron)
    dot(c,66,35,40,23,iron);dot(c,68,37,36,18,'#6abad1')
    dot(c,69,38,34,16,'#204364')
    const lit=shot.step===3?'#ffbc6a':'#efebca'
    pen(c,[[71,47],[81,47],[86,42],[92,42],[97,47],[101,47]],lit)
    for(const [x,y] of [[74,47],[80,47],[87,42],[92,42],[99,47]])dot(c,x-1,y-1,3,3,lit)
    if(shot.step===3)halo(c,[87,42],30,'#ffad5566')
  }
  if(k==='islets'&&shot.step===3){
    for(const [x,y] of [[89,82],[144,90],[194,78]]){
      halo(c,[x,y],10,'#62effa62')
      oval(c,[x,y],4,5,'#58b9c8')
      oval(c,[x,y-1],2,3,'#d7fff7')
      dot(c,x-6,y+3,13,2,'#35475d')
      dot(c,x-3,y+7,8,1,'#8fedde')
    }
  }
}
function near(c:Ink,k:Wharf,shot?:VisitFrame){
  const cafe=k==='evening',film=k==='rooftop'
  if(cafe||film){
    // A corner table and a projector roof look out over the same inlet.
    dot(c,0,85,width,19,gradient(c,84,20,'#ab614e','#472d43'))
    for(let y=87;y<height;y+=3)dot(c,0,y,width,1,'#492740')
    dot(c,0,68,width,2,'#3a2f50');dot(c,0,68,width,1,'#d8a28a')
    for(let i=0;i<width;i+=15)dot(c,i,70,2,15,iron)
    if(cafe){
      for(const x of [0,290]){
        dot(c,x,0,76,85,'#251d38')
        for(let y=6;y<72;y+=4)dot(c,x,y,76,1,'#71384b')
        dot(c,x+5,24,63,56,'#e18b53')
        for(let u=0;u<3;u++)for(let j=0;j<2;j++)dot(c,x+7+u*20,26+j*25,17,22,gradient(c,26,50,'#99444e','#ffb856','#ffdd85'))
        for(let u=0;u<8;u++)dot(c,x+7+u*7,61-u%3,3,11,iron)
        for(let i=0;i<6;i++)dot(c,x+i*13,6,12,14+i%2,i%2?'#af4053':'#df875d')
        for(const y of [47,60,71])dot(c,x+4,y,64,3,iron)
        for(const u of [5,24,44,65])dot(c,x+u,21,3,56,iron)
        dot(c,x,76,76,9,shadow)
      }
      for(const x of [105,225]){
        dot(c,x,78,45,4,shadow);dot(c,x,77,45,1,'#f99a58')
        for(const u of [4,36])dot(c,x+u,81,3,13,shadow)
        dot(c,x+12,72,5,5,cream);dot(c,x+21,73,5,4,'#de8e6c')
        dot(c,x+30,68,3,9,'#246775')
        oval(c,[x+31,68],3,2,'#ed8c6a')
      }
    }else{
      dot(c,200,15,92,56,iron);dot(c,203,18,86,50,cream)
      filmFrame(c,shot)
      dot(c,208,71,4,16,iron);dot(c,279,71,4,16,iron)
      for(let n=0;n<3;n++)for(let u=0;u<6;u++){
        const x=138+u*27+n*10,y=77+n*9
        dot(c,x,y,22,12,iron);dot(c,x+1,y,20,7,n===2?'#672f48':'#a3454b')
        dot(c,x+2,y,18,1,'#ef885d')
      }
      dot(c,60,65,44,19,iron);dot(c,54,84,55,2,cream)
      for(const x of [60,99])dot(c,x,86,4,13,shadow)
      for(const x of [67,87]){
        oval(c,[x,60],9,9,'#202947')
        for(let n=0;n<6;n++)oval(c,[x+Math.cos(n*1.047)*5,60+Math.sin(n*1.047)*5],1.6,1.6,'#b36864')
      }
      dot(c,104,69,9,8,shadow)
      poly(c,[[113,71],[203,19],[203,67],[113,76]],'#ffefb736')
      halo(c,[113,74],13,'#ffe4a0db')
    }
    const wires:Point[]=[]
    for(let x=0;x<=width;x+=12){
      const y=3+Math.sin(x/width*Math.PI)*14
      wires.push([x,y])
      if(x%24===0){
        dot(c,x,y,1,3,iron)
        halo(c,[x,y+5],9,'#ff973acb')
        oval(c,[x,y+5],1.6,2.5,cream)
      }
    }
    pen(c,wires,shadow)
  }else{
    if(k==='works'){
      for(let i=0;i<5;i++)for(let j=0;j<3-Math.floor(i/2);j++)cargo(c,i*15,97-j*7,i+j*2)
      pier(c,259,93,101)
      for(let i=0;i<5;i++)cargo(c,282+i*15,86,i+4)
    }else{
      pier(c,-5,92,k==='harbour'?92:56)
      for(let n=0;n<3;n++){
        dot(c,9+19*n,85,5,7,iron);dot(c,8+19*n,85,7,2,'#ffb570')
      }
      if(k!=='islets')cargo(c,1,85,3)
    }
  }
  const r=random(92)
  for(const side of [-1,1]){
    const x=side===1?width:0
    if(side===1&&k!=='works'){
      const h=film?26:57
      dot(c,x-h,92,h,12,shadow)
      dot(c,x-h,81,h,2,shadow)
      for(let i=0;i<h;i+=9)dot(c,x-h+i,80,2,13,shadow)
    }
    for(let i=0;i<60;i++){
      const u=r(),y=height-r()*u*21,xx=x-side*(1-u)*(film?50:66)
      const light=night(k)?'#416380':'#599975'
      dot(c,xx,y,2+r()*4,height-y,i%3?shadow:'#1c4352')
      dot(c,xx,y,3,2,i%5===2?'#ff9671':light)
    }
  }
}

export function paintWharf(k:Wharf,shot?:VisitFrame,print=false){
  const paint=(fn:(c:Ink,k:Wharf)=>void)=>{
    const pic=canvas(width,height)
    fn(pic.getContext('2d',{willReadFrequently:print})!,k)
    return pic
  }
  const far=paint((c,k)=>{background(c,k,shot);shore(c,k)})
  const front=paint((c,k)=>{near(c,k,shot);props(c,k,shot)})
  const a=toneFor(k,shot),r=random(179)
  const foam=Array.from({length:75},(_,i)=>({x:Math.floor(r()*width),y:Math.floor(r()*24)+71,n:1+i%5}))
  return (c:Ink,t:number)=>{
    c.imageSmoothingEnabled=false
    c.drawImage(far,0,0)
    for(const f of foam){
      const x=f.x+Math.sin(t*1.6+f.y)*f.n
      const lit=Math.abs(x-a.sun[0])<18||k==='islets'&&Math.abs(x-262)<7
      dot(c,x,f.y,1+Math.sin(t*3+f.x)*f.n,1,lit?a.glint:'#cbfcff7b')
    }
    if(k==='islets'){
      const x=262-220*Math.cos(t*.38),y=24+7*Math.sin(t*.38)
      poly(c,[[262,20],[x,y-10],[x,y+11],[262,22]],'#fff3b82d')
      halo(c,[262,21],8+3*Math.sin(t*2),'#ffda7fc4')
      dot(c,260,19,4,3,cream)
      for(const [u,v,h] of [[25,34,18],[49,26,27],[72,38,20],[331,26,32]])mill(c,u,v,h,t)
    }
    if(k==='crossing')train(c,t)
    if(k!=='rooftop'&&k!=='evening'){
      const x=Math.floor((t*6+(k==='works'?134:k==='harbour'?189:94))%545)-90
      ferry(c,x,87+Math.round(Math.sin(t*2)),k==='works')
    }
    if(k==='harbour'||k==='works'||k==='rooftop'){
      for(let i=0;i<5;i++){
        const x=width-(t*6+i*12+128)%380,y=19+Math.sin(i*3+t)*3+(i%2)*4
        const d=Math.sin(i+t*4)*2
        pen(c,[[x-4,y+d],[x-2,y-1],[x,y+1],[x+2,y-1],[x+4,y+d]],iron)
      }
    }
    c.drawImage(front,0,0)
    if(k==='evening'&&shot?.person==='xu'){
      const bowls=shot.step===1?[137]:shot.step===3?[131,182,230]:[185,224]
      for(const x of bowls)for(let n=0;n<3;n++){
        const y=81-((t*6+5*n)%16)
        dot(c,x+n*3-4+Math.sin(t+n*3)*2,y,2,3,'#ffeec389')
      }
    }
  }
}
