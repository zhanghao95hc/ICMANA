import {canvas,dot,halo,oval,pen,poly,random} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {dies,reticle} from './foundry.ts'
import type {WaferOrder} from './foundry.ts'

// A circular parent wafer carries repeated fields. The interference gradient
// spans the whole surface but the repeating fill follows the player's mask.
export function silicon(order?:WaferOrder){
  const art=canvas(512,512),c=art.getContext('2d')!,rng=random(4105)
  const field=order&&reticle(order)
  c.save()
  c.beginPath();c.arc(256,256,254,0,Math.PI*2);c.clip()
  const base=c.createLinearGradient(16,72,486,394)
  ;['#ffd98d','#e58a8a','#a569d5','#5655ae','#35599a','#299ba9','#84debe','#efbf7c','#d88874','#8c629c','#a9c9ee'].forEach((s,i)=>base.addColorStop(i/10,s))
  dot(c,0,0,512,512,base)
  const glare=c.createLinearGradient(394,19,200,492)
  glare.addColorStop(0,'#ddffff91');glare.addColorStop(.27,'#28184c7c');glare.addColorStop(.49,'#6daefc1a')
  glare.addColorStop(.68,'#fffddba8');glare.addColorStop(.86,'#fb71811a');glare.addColorStop(1,'#193452c5')
  dot(c,0,0,512,512,glare)
  const n=18
  for(let i=-15;i<15;i++)for(let j=-15;j<15;j++){
    const x=256+i*n,y=256+j*n
    const id=(i+16)%8+8*((j+18)%6)
    const tile=field?.blocks.find(b=>b.cells.includes(id))
    const ink=tile?dies[tile.id].ink:'#f9fff1'
    const fade=Math.floor(52*rng())+21
    dot(c,x,y,n,n,'#051a34cc')
    c.clearRect(x+1,y+1,n-2,n-2)
    dot(c,x+1,y+1,n-2,n-2,base)
    dot(c,x+1,y+1,n-2,n-2,glare)
    dot(c,x+1,y+1,n-2,n-2,ink+fade.toString(16))
    if(field&&!tile)dot(c,x+1,y+1,n-2,n-2,'#192e6948')
    dot(c,x+1,y+1,n-2,1,'#fceab9ad')
    dot(c,x+1,y+1,1,n-2,'#ffefbda3')
    for(let a=0;a<3;a++)dot(c,x+3+a*3,y+3,2,7,ink+'71')
    dot(c,x+12,y+3,2,12,'#2638597c')
    dot(c,x+3,y+12,7,3,'#14324a83')
    if(id%8===0)dot(c,x,y,1,n,'#f3cc94b0')
    if(id<8)dot(c,x,y,n,1,'#f3cc94b0')
  }
  halo(c,[170,278],97,'#ffffbf60')
  halo(c,[414,87],128,'#c5f8ff88')
  c.restore()
  c.beginPath();c.arc(256,256,252,0,Math.PI*2);c.strokeStyle='#ffd6a4';c.lineWidth=3;c.stroke()
  poly(c,[[245,510],[256,498],[267,510]],'#071d31')
  // Keep a filtered master close to screen resolution before rotation.
  const scaled=canvas(256,256)
  const target=scaled.getContext('2d')!
  target.imageSmoothingQuality='high'
  target.drawImage(art,0,0,256,256)
  return scaled
}
export function wafer(c:Ink,art:HTMLCanvasElement,x:number,y:number,r:number,time:number,ratio=.42){
  const ry=r*ratio
  c.save()
  oval(c,[x,y+3],r+.5,ry,'#371f42')
  oval(c,[x,y+1],r+.5,ry,'#f4ce9a')
  c.translate(x,y)
  c.scale(r/256,ry/256)
  c.rotate(time)
  c.imageSmoothingQuality='medium'
  c.drawImage(art,-256,-256,512,512)
  c.restore()
  c.save()
  c.beginPath();c.ellipse(x,y,r,ry,0,0,2*Math.PI);c.clip()
  c.globalCompositeOperation='screen'
  const gx=x+r*1.14*Math.sin(time*2.6)
  const band=c.createLinearGradient(gx-r*.28,y-r*.17,gx+r*.28,y+r*.17)
  ;['#fff7cb00','#fff3d022','#d0f3f662','#bde7fc0b','#cfffff00'].forEach((s,i)=>band.addColorStop(i*.25,s))
  dot(c,x-r,y-ry,2*r,2*ry,band)
  if(r>=80){
    pen(c,[[x-r*.69,y+ry*.72],[x-r*.50,y+ry*.86],[x-r*.34,y+ry*.94]],'#fffdcdde',1)
    halo(c,[gx,y+ry*.32],r*.5,'#c5f5ff42')
  }
  c.restore()
}
