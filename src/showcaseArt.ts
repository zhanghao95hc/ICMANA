import type {Ink,Point} from './isometric.ts'
import {dot,halo,oval,pen,pen3,poly} from './isometric.ts'
import {exhibitInfo} from './exhibit.ts'
import type {Specimen} from './exhibit.ts'

// A brushed dark plinth and a lifted acrylic lid. The specimen on the
// illuminated mount is different in the two offices.
export function glassCase(c:Ink,dir:number,color:(v:string)=>string){
  const {box,face,line}=pen3(c,dir)
  const trim='#2c3048',gold='#e9b172',side=dir<2?1:-1
  box(0,0,.74,.74,0,5,'#364053',trim)
  box(0,0,.65,.65,5,29,color('#436071'),trim)
  box(0,0,.7,.7,29,3,gold,trim)
  face(.332*side,0,.47,13,10,'#d8a571',trim)
  for(const z of [16,20])line([.344*side,-.165,z],[.344*side,.165,z],'#9d6347',1.5)
  box(0,0,.79,.79,32,5,'#476675',trim)
  box(0,0,.65,.65,37,1,'#c6f4f9','#6eafcd')
  box(0,0,.44,.44,38,6,'#435468',trim)
  box(0,0,.36,.36,44,3,'#f3c681',trim)
  const glass=pen3(c,0)
  for(const [x,y] of [[-.37,-.37],[.37,-.37],[-.37,.37]])glass.line([x,y,37],[x,y,81],'#cff6faab',2)
  glass.box(0,0,.735,.735,37,44,'#c9f5fa5c','#b4eaf7aa','#7ee5f236','#a8cff52a')
  glass.box(0,0,.77,.77,81,2,'#e0f6fba3','#5a849b','#7395a1','#6b8594')
  glass.line([.37,.37,38],[.37,.37,81],'#dbfaffdc',1.3)
  for(const x of [-.34,-.24])glass.line([x,.37,72],[x+.17,.37,68],'#ffffffaa',1.7)
  for(const y of [-.3,-.21])glass.line([.37,y,45],[.37,y+.15,53],'#dcffffab',1.7)
}
export function lightCase(c:Ink,[x,y]:Point,t:number,part:Specimen){
  const tone=exhibitInfo[part].accent
  const i=['shell','tide','rail','bird'].indexOf(part)
  c.save()
  c.translate(x,y-58)
  halo(c,[0,0],26+Math.sin(t*1.26)*3,tone+'a3')
  oval(c,[0,13],10,3,'#242b3899')
  const lift=Math.sin(t*1.42)*1.4
  c.translate(0,lift)
  const a=t*.37+.63
  const at=(u:number,v:number,z=0):Point=>[u*Math.cos(a)-v*Math.sin(a),(u*Math.sin(a)+v*Math.cos(a))*.57-z]
  for(let i=0;i<4;i++){
    const d=i*Math.PI*.5
    for(const j of [-6,-2,2,6]){
      const p=(n:number)=>at(n*Math.cos(d)-j*Math.sin(d),n*Math.sin(d)+j*Math.cos(d))
      pen(c,[p(8),p(12)],'#ffd37f',2.4)
    }
  }
  for(const h of [0,2])poly(c,[at(-9,-9,h),at(9,-9,h),at(9,9,h),at(-9,9,h)],h?'#2f354c':'#10162c',tone)
  poly(c,[at(-5,-5,2),at(5,-5,2),at(5,5,2),at(-5,5,2)],i?tone:'#191d32','#ffd295')
  if(i>1)pen(c,[at(-3,0,2),at(3,0,2)],'#4c4161',1)
  if(i>2)pen(c,[at(0,4,2),at(0,-4,2)],'#4c4161',1)
  for(let j=0;j<i;j++)dot(c,-(i-1)*3+j*6-1,21-lift,3,2,tone)
  c.restore()
}
