import {canvas,dot,gradient,halo,iso,oval,pen,poly,project,random} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import {carpet,tiles} from './workplace.ts'
import type {Floor,Kind} from './workplace.ts'
import {drawSprite,sprite} from './furniture.ts'
import type {Town} from './model.ts'

// Sunlight enters the long facade in Linjin and the short one in Qichuan.
// Derive both reflected mullions and cast shadows from that direction.
const sun=(day:number)=>day===1?1.13:day===0?.74:.33
export function shadowPlane(c:Ink,town:Town,day:number){
  const slope=(town==='bay'?1:-1)*sun(day)
  c.transform(.94,0,slope,-Math.abs(slope)*.389,0,0)
}
export function skylight(c:Ink,w:number,h:number,town:Town,day:number){
  const left=town==='river',n=left?h:w
  const at=(u:number,v:number)=>left?iso(v-.5,u-.5):iso(u-.5,v-.5)
  const tilt=day===1?.14:.083
  const max=(day===1?6.7:day===0?4.3:3.4)
  const tint=['#fff3be','#ffba61','#8fc9ff','#aaedff','#e497e7'][day]
  for(let i=0;i<n;i++){
    if(left?i>=h-3:i===Math.floor(w/2)-1||i===Math.floor(w/2))continue
    const p=at(i+.5,0),q=at(i+.5-max*tilt,max+.8)
    const shade=c.createLinearGradient(...p,...q)
    const intensity=day===0?'86':day===1?'9a':day===3?'47':'36'
    shade.addColorStop(0,tint+'33');shade.addColorStop(.4,tint+intensity);shade.addColorStop(1,tint+'00')
    const sheet=(u:number,v:number,a:number,b:number,color:string|CanvasGradient)=>{
      const corner=(x:number,y:number)=>at(i+x-y*tilt,y)
      poly(c,[corner(u,a),corner(v,a),corner(v,b),corner(u,b)],color)
    }
    sheet(.065,.97,.033,max+.8,shade)
    sheet(.096,.175,.12,max,tint+'28')
    sheet(.23,.29,.12,max,tint+'1a')
    if(day<=1){
      sheet(.062,.96,max*.846,max*.861,'#78475b26')
      if(i%4===0)for(let z=0;z<6;z++)sheet(.09,.96,max*(.75+z*.023),max*(.76+z*.023),'#70495e30')
    }
    sheet(-.023,.044,.11,max-.12,day===1?'#813a473b':'#352c541e')
  }
}

export function shadows(c:Ink,w:number,h:number,f:Floor,town:Town,day:number){
  // This mask is baked once on the floor. Overlapping silhouettes don't
  // darken the same plank repeatedly, including the legs of adjacent desks.
  const mask=canvas(48*(w+h)+80,24*(w+h)+100),shade=mask.getContext('2d')!
  const ox=h*48+40,oy=49
  shade.translate(ox,oy)
  function cast(kind:Kind|'chair',pos:Point,dir:number,tint=0){
    shade.save()
    shade.translate(...pos)
    shadowPlane(shade,town,day)
    drawSprite(shade,kind,[0,0],dir,tint)
    shade.restore()
  }
  for(const item of f.items){
    if(carpet(item.kind))continue
    if(item.kind==='desk')cast('chair',project(item),item.dir)
    cast(item.kind,project(item.kind==='desk'?tiles(item)[1]:item),item.dir,item.tint)
    for(const cell of tiles(item)){
      const [x,y]=project(cell)
      c.save()
      c.translate(x,y+2);c.scale(1,.49)
      halo(c,[0,0],item.kind==='lamp'?25:47,day===1?'#4e253879':'#140f3682')
      c.restore()
    }
  }
  shade.globalCompositeOperation='source-in'
  dot(shade,-ox,-oy,mask.width,mask.height,['#48254236','#4623424c','#0f163869','#11254652','#210e3860'][day])
  c.drawImage(mask,-ox,-oy)
}

export function lightPools(c:Ink,w:number,h:number,f:Floor,t:number){
  for(const p of f.items){
    const pos=project(p)
    if(p.kind==='lamp'||p.kind==='desk'&&t||p.kind==='aquarium'){
      const lamp=p.kind==='lamp',aquarium=p.kind==='aquarium'
      const tone=aquarium?'#58deff':lamp?'#ffcc6a':p.owner?'#ffdb93':'#84c8ff'
      const size=lamp?144:aquarium?89:82
      c.save()
      c.translate(...pos);c.scale(1,.68)
      halo(c,[0,0],size,tone+(lamp?'b5':p.owner||aquarium?'94':'45'))
      halo(c,[0,0],size*.66,tone+(lamp?'7d':'34'))
      c.restore()
    }
    if(t&&['nightFrame','console','waferLamp','lighthouse','starfish','greenhouse','fountain','lagoon','jukebox'].includes(p.kind))halo(c,pos,89,p.kind==='lighthouse'||p.kind==='starfish'?'#ffbe5477':'#a8ebf37c')
  }
  if(t>=2){
    for(const left of [false,true]){
      for(let i=1;i<(left?h:w);i+=3){
        const p=left?iso(.38,i-.5):iso(i-.5,.38)
        halo(c,p,123,t===3?'#ffd89979':'#ffc37998')
      }
    }
  }
}

// Catalog thumbnails stay neutral. Only the sprites in the live scene catch
// warm edge light, blue shadows and reflections on the floor-facing side.
const tones=new WeakMap<HTMLCanvasElement,Map<number,HTMLCanvasElement>>()
export function furnished(c:Ink,k:Kind|'chair',at:Point,dir:number,tint:number,day:number){
  const source=sprite(k,dir,tint)
  if(!day)return drawSprite(c,k,at,dir,tint)
  const cache=tones.get(source)??new Map<number,HTMLCanvasElement>()
  if(!cache.has(day)){
    const layer=canvas(source.width,source.height),a=layer.getContext('2d')!
    a.drawImage(source,0,0)
    a.globalCompositeOperation='source-atop'
    dot(a,0,0,layer.width,layer.height,gradient(a,15,116,
      day===1?'#ffbe7042':day===4?'#ea92c326':'#b2dcff15',
      day===1?'#ff996521':day===3?'#3156832a':'#19396b2b',
      day===1?'#8e395742':day===4?'#221b485c':'#0e224961'))
    cache.set(day,layer);tones.set(source,cache)
  }
  c.drawImage(cache.get(day)!,Math.round(at[0])-112,Math.round(at[1])-116)
}

export function atmosphere(c:Ink,town:Town,w:number,h:number,t:number,day:number){
  const left=town==='river',r=random(left?675:853)
  if(day<=1){
    const n=left?h:w
    const at=(u:number,v:number,z:number)=>left?iso(v-.5,u-.5,z):iso(u-.5,v-.5,z)
    for(let i=0;i<n;i++){
      if(left?i>=h-3:i===Math.floor(w/2)-1||i===Math.floor(w/2))continue
      const v=day===1?5.8:4.3
      const a=at(i+.52,0,94),b=at(i+.52-v*.1,v,0)
      const l=c.createLinearGradient(...a,...b)
      l.addColorStop(0,day===1?'#ffbd572e':'#fff2bf1f')
      l.addColorStop(1,'#ffd68400')
      poly(c,[at(i+.12,0,96),at(i+.76,0,96),at(i+.76-v*.1,v,0),at(i+.12-v*.1,v,0)],l)
      for(let j=0;j<4;j++){
        const pos=at(i+.5+(r()-.5)*.6+.093*Math.sin(t*.94+i+j),r()*2.6+.18,(r()*98+t*2.9)%98)
        dot(c,...pos,j%2?2:1,2,Math.sin(t*2+i*1.8+j)>.61?'#fffbddbd':'#fff7d752')
      }
    }
  }else{
    for(const side of [0,1]){
      const at=(u:number,z:number)=>side?iso(-.5,u-.5,z):iso(u-.5,-.5,z)
      const width=side?h:w
      for(let i=1;i<width;i+=3){
        const a=at(i,102)
        halo(c,a,36,'#ffcf7054')
        oval(c,a,7,1.4,'#fff9d4')
      }
      if(day===3)for(let i=0;i<width;i++){
        if(side?i>=h-3:i===Math.floor(w/2)||i===Math.floor(w/2)-1)continue
        for(let j=0;j<4;j++){
          const x=i+.14+r()*.74,phase=(r()+t*(r()*.25+.073))%1
          const y=99-phase*62
          const pt=at(x,y)
          pen(c,[at(x+.002,y+4),pt],'#b7f6ff6a',1.1)
          dot(c,...pt,1.38,2,'#ffffff9d')
        }
      }
    }
  }
}
