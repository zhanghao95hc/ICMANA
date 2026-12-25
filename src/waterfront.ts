import {dot,halo,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import type {Town} from './model.ts'

// The boardwalk, the wheel and the railway run on the same pixel grid as
// the distant city. The wheel never slips against its footing on resize.
const palette=[
  ['#354f6e','#ac5751','#fcd398','#577f8c','#498090','#ffebb7'],
  ['#483452','#b54b43','#fea275','#80506b','#b97173','#ffda85'],
  ['#172640','#934352','#df886a','#365483','#5c79a3','#ffe6a6'],
  ['#213957','#924556','#dfa183','#386881','#507988','#ffd086'],
  ['#231d48','#a83b56','#fc8568','#68476c','#9c556e','#ffda86']
]
function lens(w:number,h:number){
  const k=Math.max(.56,Math.min(w/820,h/420))
  return {k,sea:h*.448,l:Math.max(w*.061,k*47),r:Math.min(w*.933,w-k*51)}
}

export function cloudBank(c:Ink,w:number,h:number,time:number){
  if(time===3)return
  const r=random(1869)
  const hues=[
    ['#c3e3ed','#ffede0','#fff8da'],['#bc7790','#f49084','#ffbc83'],
    ['#283b67','#424e7c','#707e9c'],[],['#553467','#733e68','#b95671']
  ][time]
  // Backlit cumulus, with stepped edges in the same scale as the skyline.
  for(const side of [0,1]){
    const base=h*(side?.278:.241)
    const width=w*(side?.243:.316)
    for(let b=0;b<2;b++){
      const y0=base+b*h*.065
      const hills=Array.from({length:13},(_,i)=>({
        x:(i-.8)*width/13,y:(.2+r()*.8)*(1-i/14),radius:(.025+r()*.12)*width
      }))
      let noise=0
      for(let i=0;i<width;i+=3){
        const x=side?w-3-i:i
        const y=Math.max(...hills.map(a=>Math.sqrt(Math.max(0,1-((i-a.x)/a.radius)**2))*a.y))
        noise=.7*noise+2.1*(r()-.5)
        const top=Math.min(y0-1,Math.round(y0-y*h*.11+noise))
        dot(c,x,top,3,y0-top,hues[0]+(b?'82':'94'))
        dot(c,x,top,3,1+r()*5,hues[1]+'ac')
        dot(c,x,top,3,1,hues[2]+'c4')
        if(r()>.7)dot(c,x,y0+r()*9,6+r()*17,1,hues[1]+'8f')
      }
    }
  }
  for(let i=0;i<41;i++){
    const x=r()*w,y=h*(.069+r()*.27)
    for(let j=0;j<4;j++)dot(c,x+r()*w*.062,y+r()*5,3+r()*w*.038,1+r()*1.8,hues[2]+(time>1?'22':'56'))
  }
}

function pier(c:Ink,x:number,y:number,scale:number,time:number,flip:boolean){
  const [ink,brick,peach,steel,glass,lamp]=palette[time]
  const dark=time>=2
  const r=random(flip?112:313)
  c.save()
  c.translate(Math.round(x),Math.round(y));c.scale(flip?-scale:scale,scale)
  for(let i=-69;i<61;i+=9){
    dot(c,i,0,3,6,ink)
    dot(c,i-1,8,6,2,ink+'83')
    for(let j=2;j<20+r()*12;j+=3)dot(c,i+r()*3,j,2+r()*6,1,r()>.45?lamp+'84':ink+'55')
  }
  dot(c,-76,-6,148,8,ink);dot(c,-76,-6,148,1,peach)
  for(let i=-75;i<69;i+=3)dot(c,i,-2,2,1,r()>.45?lamp:steel)
  for(let i=-66;i<65;i+=16){
    dot(c,i,-17,1,12,ink);dot(c,i,-18,4,2,ink)
    dot(c,i+1,-16,3,1,lamp)
    if(dark)halo(c,[i+2,-15],6,lamp+'90')
  }
  if(!flip){
    for(const i of [-43,-31,15,27,39,51]){
      const height=7*(i%5?2:1)
      dot(c,i,-6-height,11,height,ink)
      for(let j=0;j<height;j+=7){
        const surface=r()>.5?brick:glass
        dot(c,i+1,-12-j,10,5,surface);dot(c,i,-13-j,11,1,peach)
        for(let a=1;a<=9;a+=2)dot(c,i+a,-12-j,1,5,ink+'66')
      }
    }
    // The last light at the breakwater. Red and white ceramic rings.
    poly(c,[[-11,-6],[-6,-49],[5,-49],[10,-6]],ink)
    for(let i=0;i<5;i++){
      const half=9-i,y=-8-i*8
      const color=i%2?brick:dark?'#bd9f94':'#fff0d3'
      poly(c,[[-half,y],[-half+1,y-8],[half-1,y-8],[half,y]],color)
      dot(c,-half+1,y-8,3,8,ink+'6b')
      dot(c,half-2,y-8,1,8,peach+'e3')
    }
    for(let i=0;i<3;i++)dot(c,1,-16-i*13,2,4,ink)
    dot(c,-9,-51,18,3,ink);dot(c,-5,-61,10,10,ink)
    dot(c,-3,-60,6,8,lamp);dot(c,1,-60,2,8,'#fffadc')
    dot(c,-1,-75,1,12,ink)
    poly(c,[[-8,-61],[0,-69],[8,-61]],brick,ink)
    for(const i of [-8,7])dot(c,i,-55,1,5,ink)
    dot(c,-8,-55,16,1,steel)
    halo(c,[1,-56],dark?19:9,'#ffcd75ab')
    dot(c,-1,-58,4,4,'#fff5c1')
    for(let i=0;i<21;i++){
      const twink=r()*8
      dot(c,-6+twink,3+i*2,11-r()*8,1,i%2?peach+'99':lamp+'61')
    }
  }else{
    // Glass pavilion and the footings for the slow moving harbour wheel.
    for(let i=-63;i<62;i+=24){
      const top=-14-Math.round(r()*7)
      dot(c,i,top,19,-6-top,ink)
      dot(c,i,top,20,1,glass)
      for(let a=1;a<18;a+=3)dot(c,i+a,top+2,2,-8-top,r()>.5?peach:steel)
      poly(c,[[i-2,top],[i+9,top-6],[i+21,top]],i%5?brick:glass,ink)
    }
    for(const offset of [-1,1]){
      pen(c,[[0,-50],[offset*19,-6]],ink,4)
      pen(c,[[0,-50],[offset*19,-6]],peach,1)
    }
    dot(c,-12,-9,26,4,ink);dot(c,-12,-10,26,1,lamp)
  }
  c.restore()
}

function hillside(c:Ink,x:number,y:number,k:number,time:number,temple:boolean){
  const [ink,brick,peach,steel,glass,lamp]=palette[time]
  const r=random(temple?114:253)
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(temple?k:-k,k)
  for(let i=-90;i<=82;i+=3){
    const top=4+(70-Math.abs(i))*r()*.22+Math.cos(i*.051)*9+Math.sin(i*.023)*7
    dot(c,i,-top-12,4,top+14,steel)
    dot(c,i,-top-12,3,4,glass)
    dot(c,i,2+r()*4,6,1,lamp+'99')
  }
  if(temple){
    dot(c,-1,-98,2,25,ink);dot(c,-2,-93,4,2,peach)
    for(let b=0;b<4;b++){
      const y=-20-15*b,m=15-b*2
      dot(c,-m,y-11,m*2,12,ink)
      for(let i=-m+1;i<m;i+=4){
        dot(c,i,y-10,3,8,brick)
        dot(c,i,y-9,2,5,(i+b)%3?lamp:peach)
      }
      const roof:Point[]=[[-m-7,y-15],[-m-2,y-14],[-4,y-19],[0,y-22],[4,y-19],[m+2,y-14],[m+7,y-15],[m+4,y-11],[-m-4,y-11]]
      poly(c,roof,ink)
      pen(c,roof.slice(0,7),time===0?'#a2d0cf':peach,1)
      for(const i of [-m-4,m+4]){
        dot(c,i-1,y-11,2,3,peach)
        if(time>=2)halo(c,[i,y-10],6,lamp+'7a')
      }
    }
  }else{
    for(let i=0;i<3;i++){
      const x=i*22-26,y=-29-i*12
      dot(c,x,y,9,-y,ink)
      dot(c,x+4,y,5,-y,steel)
      for(let j=0;j<i+1;j++)dot(c,x,y+j*9,9,3,brick)
      dot(c,x+5,y-2,2,2,peach)
      dot(c,x,y-4,9,2,glass)
    }
    for(let i=-45;i<45;i+=21){
      dot(c,i,-26,21,24,ink)
      poly(c,[[i,-25],[i+20,-37],[i+20,-25]],steel,ink)
      for(let j=1;j<20;j+=5)dot(c,i+j,-23,3,6,j===6?peach:lamp)
    }
  }
  for(let i=-76;i<80;i+=6){
    const y=-3-r()*12
    dot(c,i,y,1,-y,ink)
    for(let j=0;j<4;j++){
      const px=i+r()*6-2,py=y-r()*8
      dot(c,px,py,5,7,ink)
      dot(c,px,py,4,2,wash(glass,j*8-25))
    }
    if(i%3===0)dot(c,i,0,4,1,lamp)
  }
  c.restore()
}

export function shore(c:Ink,w:number,h:number,town:Town,time:number){
  const {l,r,k,sea}=lens(w,h)
  const [,brick,peach,steel,,lamp]=palette[time]
  if(town==='bay'){
    pier(c,l,sea+18*k,k,time,false)
    pier(c,r,sea+13*k,k,time,true)
  }else{
    hillside(c,l,sea-1,k,time,false)
    hillside(c,r,sea-1,k,time,true)
    const at=h*.542
    for(let x=0;x<w;x+=88){
      const colors=[steel,brick,lamp,peach]
      for(let i=0;i<30;i++){
        const n=(i*37)%83
        dot(c,x+n,at+6+(i*19)%37,4+n%6,1,colors[i%4]+'55')
      }
    }
  }
}

export function waterfrontMotion(c:Ink,w:number,h:number,t:number,town:Town,time:number){
  const {l,r,k,sea}=lens(w,h)
  const [ink,brick,peach,steel,glass,lamp]=palette[time]
  const dark=time>=2
  if(town==='bay'){
    c.save();c.translate(Math.round(r),Math.round(sea+13*k));c.scale(-k,k);c.translate(0,-50)
    const at=(theta:number,r:number):Point=>[Math.cos(theta)*r,Math.sin(theta)*r]
    const rim=34
    for(let i=0;i<18;i++){
      const theta=Math.PI*i/9+t*.073
      const a=at(theta,rim),b=at(theta+Math.PI/9,rim)
      pen(c,[a,b],ink,2.8)
      pen(c,[a,b],peach,1.35)
      pen(c,[at(theta,30),at(theta+Math.PI/9,30)],steel,1)
      pen(c,[a,[0,0]],(dark?lamp:ink)+'b2',.9)
      const [x,y]=a
      dot(c,x-2,y,5,6,ink)
      dot(c,x-2,y+1,4,3,dark?i%2?lamp:'#91edff':i%2?glass:brick)
      dot(c,x-2,y+4,5,1,i%2?peach:brick)
      if(dark&&i%2)halo(c,[x,y],5,peach+'96')
    }
    oval(c,[0,0],5,5,ink);oval(c,[0,0],3,3,lamp)
    c.restore()
    const from:Point=[l,sea-38*k]
    if(dark){
      const light=Math.sin(t*.54)
      const sweep=c.createLinearGradient(from[0],0,from[0]+k*145,0)
      sweep.addColorStop(0,'#ffefa877');sweep.addColorStop(1,'#ffef9a00')
      const end=from[0]+k*145
      poly(c,[from,[end,from[1]+k*(light*25-12)],[end,from[1]+k*(light*25+10)]],sweep)
      halo(c,from,k*(12+Math.sin(t*2)*6),'#ffdc73bd')
    }
  }else if(time!==3){
    const f=random(133)
    for(let i=0;i<3;i++){
      for(let j=0;j<6;j++){
        const p=(t*.165+f()+j/6)%1
        const x=l+(23-i*22+19*p+Math.sin(t+i+p*9)*3)*k,y=sea-(34+i*12+31*p)*k
        dot(c,x,y,k*(5+12*p),k*(3+6*p),p>.6?'#edd7d01e':'#ffe6cc45')
      }
    }
  }
  // Broken ribbons of light. The camera clock freezes the whole harbour.
  const beam=time===2?'#d3f4ff':time===3?'#99d9ef':'#ffe3ac'
  const glint=town==='river'?.32:.685
  const r0=random(923)
  for(let i=0;i<48;i++){
    const p=r0(),x=glint*w+(r0()-.5)*(.038+.29*p)*w
    const a=.5+Math.sin(i*3.45+t*2+p)*.49
    dot(c,x,sea+4+p*h*.192,2+a*(3+p*7),1,beam+(a>.72?'af':a>.43?'66':'25'))
  }
}

export function sunsetPath(c:Ink,x:number,y:number,w:number,h:number,t:number,night:boolean){
  const r=random(228)
  c.save()
  c.translate(x,y);c.scale(1,h/w*2)
  halo(c,[0,0],w*.123,night?'#d1ddef42':t===1?'#ffb97e79':'#fff1bc8f')
  c.restore()
  for(let i=0;i<151;i++){
    const v=r()
    const a=1+r()*(2+v*13),dx=w*(r()-.5)*(.033+.21*v)
    dot(c,x+dx-a/2,y+h*.22*v,a,1,(night?'#cae8f6':'#fff4c2')+(r()>.84?'bc':'48'))
  }
}

export function mountainRange(c:Ink,w:number,h:number,time:number){
  const r=random(391)
  const [, ,rim,steel,glass]=palette[time]
  for(let layer=0;layer<3;layer++){
    const low=h*(.319+.047*layer)
    let noise=0
    for(let x=0;x<w;x+=2){
      const u=x/w
      noise=noise*.83+(r()-.5)*5
      const v=.76*Math.cos(u*16+layer*1.6)+.37*Math.cos(u*41-layer)+.19*Math.sin(u*71+.7*layer)+.14*Math.sin(u*117)
      const y=low-h*(v*.066+.032)+noise
      dot(c,x,y,2,h*.448-y,(layer===0?glass:steel)+(layer===0?'5c':'7e'))
      if(r()>.3)dot(c,x,y,2,r()*3,rim+'36')
      if(layer===1&&r()>.94)dot(c,x,y+18,5+r()*26,2,'#ffdfb735')
    }
  }
}

export function causeway(c:Ink,w:number,h:number,time:number){
  const {k,sea}=lens(w,h)
  const [ink,,peach,steel,glass,lamp]=palette[time]
  const rail=sea-17*k
  for(let x=w*.065;x<w*.95;x+=27*k){
    dot(c,x-1,rail,3*k,sea-rail+2,steel)
    dot(c,x+1,rail,1,sea-rail,glass)
  }
  for(const pos of [.348,.64]){
    const x=pos*w,height=87*k
    const top=rail-height
    for(let i=0;i<13;i++){
      const offset=(10+i*5)*k
      for(const dir of [-1,1])pen(c,[[x+dir*1.7*k,top+9*k+3.9*(12-i)*k],[x+offset*dir,rail]],time>1?'#ffd39997':'#ffedcea1',.8)
    }
    poly(c,[[x-7*k,rail+20*k],[x-2*k,top],[x+2*k,top],[x+7*k,rail+20*k]],steel,ink)
    pen(c,[[x+1*k,top],[x+5*k,rail+18*k]],peach,1.6)
    dot(c,x-1,top-2,3,2,time>=2?'#ff8570':lamp)
    if(time>=2)halo(c,[x,top],12,'#ff7e738f')
    dot(c,x-12*k,rail+15*k,24*k,4*k,ink)
  }
  dot(c,w*.065,rail,w*.885,5,ink)
  dot(c,w*.065,rail,w*.885,1,peach)
  for(let x=w*.08;x<w*.94;x+=11*k)dot(c,x,rail-1,k*2,1,lamp)
}

export function serviceShip(c:Ink,w:number,h:number,t:number,time:number){
  // Full load en route from the container terminal. Its path crosses the
  // centre of the panorama, on the far side of the commuter ferry.
  const [ink,brick,peach,steel,glass,lamp]=palette[time]
  const {k}=lens(w,h)
  const x=w+120*k-((t*5+w*.638+120*k)%(w+240*k))
  const y=h*.512+Math.sin(t*.85)*.67
  c.save()
  c.translate(x,y);c.scale(.74*k,.74*k)
  const r=random(9143)
  for(let i=0;i<21;i++){
    const px=60+r()*33
    dot(c,px,Math.sin(t*2.8+i)*1.24+r()*4,2+r()*16,1,'#fbe4c28b')
  }
  for(let i=0;i<55;i++){
    const px=-58+r()*111
    dot(c,px+Math.sin(t*1.84+i)*3,1+r()*9,3+r()*8,1,r()>.74?peach+'77':ink+'6c')
  }
  poly(c,[[-69,-11],[-54,-11],[-49,-8],[26,-8],[32,-12],[64,-12],[61,0],[-60,0]],ink)
  pen(c,[[-60,0],[60,0]],brick,3)
  pen(c,[[-66,-8],[-49,-7],[32,-7],[54,-10],[62,-10]],peach,1.2)
  for(let i=0;i<6;i++){
    const layers=[1,2,2,3,3,2][i]
    for(let j=0;j<layers;j++){
      const a=i*13-50,b=-15-j*7
      const tone=[brick,steel,glass,'#ca7858'][Math.floor(r()*4)]
      dot(c,a,b,12,6,tone)
      dot(c,a,b,12,1,peach)
      for(let g=0;g<5;g++)dot(c,a+2*g+2,b+1,1,5,ink+'68')
    }
  }
  dot(c,30,-29,22,18,'#ffe4b2')
  dot(c,32,-35,11,6,steel);dot(c,48,-34,7,15,ink);dot(c,48,-32,7,4,brick)
  dot(c,27,-30,22,2,ink);dot(c,36,-44,1,12,ink)
  dot(c,37,-44,6,3,brick)
  for(let j=0;j<3;j++)for(let i=0;i<4;i++)dot(c,31+i*4,-27+j*5,3,3,time>1?lamp:steel)
  if(time>=2)halo(c,[30,-24],12,'#ffd27c94')
  c.restore()
}
