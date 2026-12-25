import {canvas,dot,gradient,halo,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {cellCount,dies,dieSize,fieldHeight,fieldWidth,reticle} from './foundry.ts'
import type {Die,WaferOrder} from './foundry.ts'
import {catalogue,skus} from './venture.ts'
import type {Sku} from './venture.ts'

// Fabricated silicon in the editor, the inspection scope and the printed lot
// card shares one coordinate system. Cache only the eight engraved masters.
export const pitch=128,plateWidth=fieldWidth*pitch,plateHeight=fieldHeight*pitch
const pin=23
// Keep the label centred unless it would cover a cell's status marker.
// The strip from 52 to 120 inside each row stays clear even if every
// adjacent cell needs a marker. A rotated single-column die uses two lines.
export function dieLabel(tile:Die,weak:number[]){
  const {w,h}=dieSize(tile.id,tile.rotated),width=w>1?166:104,height=w>1?55:85
  const x=w*pitch/2,y=h*pitch/2
  const overlaps=weak.some(at=>{
    const col=at%fieldWidth-tile.at%fieldWidth,row=Math.floor(at/fieldWidth)-Math.floor(tile.at/fieldWidth)
    if(col<0||col>=w||row<0||row>=h)return false
    return Math.abs((col+1)*pitch-pin-x)<width/2+pin+5&&Math.abs(row*pitch+pin-y)<height/2+pin+5
  })
  if(!overlaps)return {x,y,width,height,compact:false}
  return {x,y:Math.floor((h-1)/2)*pitch+86,width,height:Math.min(height,68),compact:w===1}
}
const masters=new Map<Sku,HTMLCanvasElement>()
export function master(id:Sku){
  const cached=masters.get(id)
  if(cached)return cached
  const {ink,w,h}=dies[id]
  const width=w*pitch-12,height=h*pitch-12,art=canvas(width,height)
  const c=art.getContext('2d')!
  const k=skus.indexOf(id),rng=random(k*9801+352)
  const dark=wash(ink,-115),light=wash(ink,23),metal='#fbe0a9'
  dot(c,0,0,width,height,'#102638')
  dot(c,2,2,width-4,height-4,gradient(c,0,height,ink+'a0',dark+'ab',ink+'75'))
  // Outer seal ring, perimeter bond pads and pin one.
  c.strokeStyle=light;c.lineWidth=3;c.strokeRect(2,2,width-4,height-4)
  c.strokeStyle=ink+'c5';c.lineWidth=1;c.strokeRect(12,12,width-24,height-24)
  for(let x=14;x<width-16;x+=10)for(const y of [6,height-10])dot(c,x,y,6,4,x%30===14?metal:ink+'cc')
  for(let y=14;y<height-16;y+=10)for(const x of [6,width-10])dot(c,x,y,4,6,(y+k)%30<11?metal:ink+'bb')
  dot(c,5,5,6,6,'#ffeaac')
  // Logic islands, parallel SRAM banks and staggered gold interconnects.
  const nx=w*2,ny=h*2
  const dx=(width-30)/nx,dy=(height-30)/ny
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
    const x=16+i*dx,y=16+j*dy,a=dx-5,b=dy-5
    dot(c,x,y,a,b,'#0c2541a1')
    dot(c,x+2,y+2,a-4,b-4,ink+(rng()<.52?'4a':'24'))
    if((i+k+j*2)%5<=1){
      for(let s=3;s<a-4;s+=6){
        dot(c,x+s,y+3,3,b-7,ink+'9a')
        dot(c,x+s,y+3,3,2,metal+'ad')
      }
      dot(c,x+1,y+b*.5,a-2,3,'#123048d4')
    }else if((i*2+j+k)%3===0){
      for(let s=4;s<b-4;s+=6)for(let t=4;t<a-4;t+=6)dot(c,x+t,y+s,4,4,rng()<.23?metal+'b9':ink+'8d')
    }else{
      const f=9+Math.floor(10*rng())
      for(let s=2;s<6;s++)pen(c,[[x+4,y+s*5],[x+f,y+s*5],[x+f+9,y+s*5+9],[x+a-3,y+s*5+9]],s===2?metal+'a8':ink+'c2',1.8)
      dot(c,x+4,y+b-9,12,5,ink)
      dot(c,x+19,y+b-9,6,5,metal+'a8')
    }
    if(j%2===0)dot(c,x-2,y+b+1,a+5,1,metal+'b8')
  }
  const shine=c.createLinearGradient(0,0,width,height*.75)
  shine.addColorStop(0,'#ffffff34');shine.addColorStop(.33,'#ffffff03')
  shine.addColorStop(.58,'#16143b33');shine.addColorStop(.82,'#fff9de26');shine.addColorStop(1,'#ffffff00')
  dot(c,0,0,width,height,shine)
  masters.set(id,art)
  return art
}

export function drawReticle(c:Ink,order:WaferOrder,labels=true,held=-1){
  const q=reticle(order)
  c.save()
  c.scale(c.canvas.width/plateWidth,c.canvas.height/plateHeight)
  dot(c,0,0,plateWidth,plateHeight,gradient(c,0,plateHeight,'#10283f','#122236','#0c1c30'))
  for(let i=0;i<cellCount;i++){
    const x=i%fieldWidth*pitch,y=Math.floor(i/fieldWidth)*pitch
    dot(c,x+1,y+1,pitch-2,pitch-2,(i+Math.floor(i/fieldWidth))%2?'#9dbedf07':'#86b0d411')
    dot(c,x+pitch/2-7,y+pitch/2-1,14,2,'#7290a666')
    dot(c,x+pitch/2-1,y+pitch/2-7,2,14,'#7290a666')
    dot(c,x,y,1,128,'#89b0d350');dot(c,x,y,128,1,'#89b0d350')
    dot(c,x-2,y-2,5,5,'#bfd7ea8f')
  }
  for(const [index,tile] of q.blocks.entries()){
    const {id,rotated,good,total,at}=tile,{w,h}=dieSize(id,rotated),art=master(id)
    const x=at%fieldWidth*pitch,y=Math.floor(at/fieldWidth)*pitch
    c.save()
    if(index===held)c.globalAlpha=.38
    c.translate(x,y)
    dot(c,4,8,pitch*w-8,pitch*h-7,'#060e1e')
    c.save()
    if(rotated){c.translate(w*pitch,0);c.rotate(Math.PI/2)}
    c.drawImage(art,6,6)
    c.restore()
    if(labels){
      const {x:mid,y:cy,width:a,height:b,compact}=dieLabel(tile,q.weak)
      c.fillStyle='#081627ed';c.beginPath();c.roundRect(mid-a/2,cy-b/2,a,b,9);c.fill()
      c.font=compact?'bold 32px monospace':'bold 36px monospace'
      c.textAlign='center'
      c.fillStyle='#f2f7fb';c.fillText(catalogue[id].code,w>1?mid-30:mid,w>1?cy+12:cy-6)
      c.fillStyle=good===total?dies[id].ink:'#ffac99'
      c.fillText('×'+good,w>1?mid+41:mid,w>1?cy+12:cy+(compact?26:31))
      if(index===held){c.strokeStyle='#fff8cd';c.lineWidth=5;c.strokeRect(2,2,w*pitch-4,h*pitch-4)}
    }
    c.restore()
  }
  if(labels)for(const at of q.weak){
    const occupied=q.blocks.some(l=>l.cells.includes(at)),fixed=order.trim.includes(at)
    const x=at%fieldWidth*pitch+(occupied?pitch-pin:pitch/2),y=Math.floor(at/fieldWidth)*pitch+(occupied?pin:pitch/2)
    if(!fixed){
      halo(c,[x,y],51,'#fe86615c')
      const r=occupied?pin:26
      poly(c,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],occupied?'#9c3a32':'#4c2a33','#ffac87',3)
      pen(c,[[x-7,y-7],[x+7,y+7]],'#fff1cb',4)
      pen(c,[[x-7,y+7],[x+7,y-7]],'#fff1cb',4)
    }else{
      oval(c,[x,y],21,21,'#8bf7ce')
      oval(c,[x,y],18,18,'#11433e')
      pen(c,[[x-10,y-1],[x-3,y+7],[x+10,y-8]],'#aeffdd',5)
    }
  }
  c.restore()
}
