import { dot, gradient, halo, iso, oval, pen, poly, random } from './isometric.ts'
import type { Ink } from './isometric.ts'
import type { Town } from './model.ts'

export const earlyMist={
  sky:['#587da2','#d3b5b8','#ffdeae'],water:['#bed7d5','#7c9fb0','#476889','#1f3e5e'],
  horizon:'#fad8be',sun:'#fff7d1',cloud:'#ffe9c6',towers:['#bbadbe','#988aa4','#567d99','#41587b','#334266'],light:'#ffca83',iron:'#485273'
}
export const sunbreak={
  sky:['#3482a2','#83d2dc','#ffe8bd'],water:['#78cecc','#397595','#455880','#1a3357'],
  horizon:'#ffe6b8',sun:'#fff7ce',cloud:'#fff5eb',towers:['#95b6c0','#8093b1','#596688','#39496f','#274562'],light:'#ffe2ac',iron:'#3e536f'
}
// Keep the original palette indices for furniture, boats and train lights.
// The two new skies each supply a separate haze and floor treatment.
export const lightBase=(scene:number)=>scene===5||scene===6?0:scene
export function nextSky(scene:number,fair:boolean){
  const order=fair?[0,1,2,3,4,5,6]:[0,1,2,3,5,6]
  return order[(order.indexOf(scene)+1)%order.length]
}

// Two shades per band leave a faint prismatic edge in the low-resolution sky.
// Keep the arch opposite the sun and below the title of a panorama postcard.
export function rainbow(c:Ink,w:number,h:number,town:Town){
  const x=w*(town==='bay'?.268:.732),y=h*.482
  const r=Math.min(h*.365,w*.327),colors=['#ff8c78','#ffc978','#fff8ae','#93ffc2','#8ed8ff','#ada2ff']
  const thickness=Math.max(1.3,r*.019)
  const min=Math.floor(x-r-3),max=Math.ceil(x+r+3)
  for(let i=0;i<colors.length;i++){
    const outer=r-i*thickness,inner=outer-thickness-.24
    for(let u=min;u<=max;u++){
      const dx=u-x
      if(Math.abs(dx)>=outer)continue
      const a=Math.sqrt(outer*outer-dx*dx),b=Math.sqrt(Math.max(0,inner*inner-dx*dx))
      dot(c,u,y-a,1,Math.ceil(a-b),colors[i]+'67')
    }
  }
  halo(c,[x,y-r],r*.65,'#fff8db36')
}
export function layerMist(c:Ink,w:number,sea:number,n:number){
  const top=sea*(.32+n*.17),alpha=['b9','94','85'][n]
  dot(c,0,top,w,sea-top,gradient(c,top,sea-top,'#f3e7da00','#ffdfce'+alpha))
  const r=random(n+23)
  for(let i=0;i<Math.ceil(w/9);i++){
    const x=r()*w,y=sea*(.6+.1*n+r()*.24)
    dot(c,x,y,4+r()*36,2+n,'#ffeede35')
  }
}
export function weatherMotion(c:Ink,w:number,h:number,t:number,scene:number,town:Town){
  const r=random(town==='river'?914:135)
  if(scene===5){
    for(let j=0;j<3;j++){
      const y=h*(.403+j*.062)
      for(let i=0;i<14;i++){
        const speed=2+j*2
        const x=(r()*(w+220)+speed*t)%(w+220)-110
        const v=y+r()*h*.04+Math.sin(t*.27+x/44)*4
        c.save()
        c.translate(x,v);c.scale(1,.1+.045*r())
        halo(c,[0,0],48+r()*75,j?'#fff3db45':'#f8eeeb50')
        c.restore()
      }
    }
  }else if(scene===6){
    for(let i=0;i<68;i++){
      const x=r()*w,y=h*(.462+r()*.228),a=Math.sin(t*2.31+r()*29)
      if(a<.6)continue
      const size=1+(a-.6)*8
      dot(c,x-size,y,2*size+1,1,'#ffffdef0')
      dot(c,x,y-size*.63,1,size*1.2,'#fff8d2a8')
    }
  }else if(scene===2){
    for(let i=0;i<46;i++){
      const x=w*r(),y=h*r()*.202,a=Math.sin(t*(.75+r()*.66)+i*31)
      if(a>.46){
        dot(c,x,y,1,1,'#fff8de')
        if(a>.966){dot(c,x-1,y,3,1,'#fff9d47e');dot(c,x,y-1,1,3,'#ffeddd7e')}
      }
    }
    const f=(t+2.65)%19
    if(f<1.7){
      const x=(town==='bay'?.29:.8)*w-f*59,y=f*22+h*.043
      c.save();c.globalAlpha=Math.sin(Math.PI*f/1.7)*.8
      pen(c,[[x+23,y-8],[x,y]],'#a5ddff90')
      pen(c,[[x+12,y-4],[x,y]],'#fff6d5')
      halo(c,[x,y],6,'#fff1b888')
      c.restore()
    }
  }
}

// Glass and floor are separate from the distant city. These glints are
// painted before the furniture, so a desk or a walking worker can occlude them.
export function indoorWeather(c:Ink,w:number,h:number,scene:number,town:Town,t:number){
  if(scene!==5&&scene!==6)return
  const fog=scene===5
  for(const left of [false,true]){
    const count=left?h:w
    const at=(u:number,z:number,d=0)=>left?iso(d-.5,u-.5,z):iso(u-.5,d-.5,z)
    const r=random(left?726:903)
    for(let i=0;i<count;i++){
      if(left?i>=h-3:i===Math.floor(w/2)||i===Math.floor(w/2)-1)continue
      const line=(u:number,z:number)=>at(i+u,z)
      if(fog){
        const k=53+7*Math.sin(t*.42+i)
        poly(c,[line(.11,35),line(.97,35),line(.97,k+20),line(.11,k+15)],
          gradient(c,line(.5,k+14)[1],k-16,'#ffefde00','#fde2df99'))
        pen(c,[line(.11,36),line(.97,36)],'#ffebcecc',2)
      }
      for(let j=0;j<(fog?9:5);j++){
        const x=.16+r()*.64,z=39+r()*(fog?19:54),a=r()*6
        const [u,v]=line(x,z)
        const light=Math.sin(t*.97+a)
        oval(c,[u,v],1.2,1.3,light>.5?'#fff6d6a1':'#dcedff85')
        if(!fog&&light>.95){
          dot(c,u-3,v,7,1,'#fff9dfc0')
          dot(c,u,v-3,1,7,'#fff9dfed')
          halo(c,[u,v],11,'#fff0b88d')
        }
      }
      if(left!==(town==='river')||i%3!==1)continue
      // Light through the same clear pane lands on the floor in local axes.
      const pitch=.055*Math.cos(t*.33+i)
      const lens=(u:number,d:number)=>at(i+u+pitch-.085*d,0,d)
      if(fog){
        poly(c,[lens(.09,.06),lens(.93,.06),lens(.93,3.5),lens(.09,3.5)],
          gradient(c,lens(.53,0)[1],100,'#fff2be8a','#ffe9ec00'))
      }else{
        for(const [idx,tone] of ['#ff746a48','#ffce6e59','#fff8d487','#8dfad767','#8baff752'].entries()){
          const k=.25+.075*idx
          poly(c,[lens(k,.23),lens(k+.08,.23),lens(k+.08,3.55),lens(k,3.55)],
            gradient(c,lens(.5,0)[1],86,tone.slice(0,7)+'00',tone,tone.slice(0,7)+'00'))
        }
      }
    }
  }
}
