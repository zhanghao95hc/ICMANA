import {dot,halo,oval,pen,pen3,poly,wash} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import type {Token} from './tokens.ts'

const outline='#2c2b48',edge='#593b43',cream='#fff0c3',rim='#ecab67',copper='#ca814e',steel='#667894',dark='#303d55'
function rimDisk(c:Ink,x:number,y:number,r:number,outer:string,hub:string,n:number,t=0){
  oval(c,[x,y],r+1,r+1,outline)
  oval(c,[x,y],r,r,outer)
  oval(c,[x,y],r-2,r-2,wash(outer,-35))
  for(let i=0;i<n;i++){
    const a=t+i*Math.PI*2/n
    oval(c,[x+.62*r*Math.cos(a),y+.62*r*Math.sin(a)],r*.19,r*.19,outline)
  }
  oval(c,[x,y],r*.25,r*.25,hub)
  dot(c,x-1,y-1,2,2,cream)
}
function trace(c:Ink,p:Point[],width:number,color:string){
  pen(c,p,outline,width+1.8)
  pen(c,p,color,width)
}
// Draw the face in its own inclined plane. Its visible side and the little
// details change together when the furniture rotates.
function angle(c:Ink,dir:number,origin:Point,slope=.32){
  const flip=dir===1||dir===2?-1:1
  c.translate(origin[0],origin[1])
  c.transform(flip,slope*(dir<2?-1:1),0,1,0,0)
}
export function keepsakeSprite(c:Ink,k:Token,dir:number,paint:(base:string)=>string){
  const {point,line,box}=pen3(c,dir)
  const main=paint('#ad6853')
  switch(k){
    case 'reels':{
      box(0,0,.48,.76,0,5,edge,outline)
      box(0,0,.4,.72,5,37,main,outline)
      box(0,0,.44,.75,42,3,copper,outline)
      c.save()
      angle(c,dir,[0,-43],.25)
      poly(c,[[-24,0],[-24,-34],[-17,-40],[23,-40],[23,0]],edge,outline)
      poly(c,[[-21,0],[-21,-37],[21,-37],[21,0]],dark,outline)
      pen(c,[[-21,-21],[-21,-37],[20,-37]],'#ffc37f',2)
      poly(c,[[-19,-13],[19,-13],[19,-2],[-19,-2]],'#526279',outline)
      pen(c,[[-14,-30],[-6,-15],[7,-15],[17,-29]],'#d6aa7f',1.5)
      for(const x of [-10,10])rimDisk(c,x,-26,9,'#bfdbdf',rim,5,x<0?.2:.7)
      for(let i=0;i<4;i++)dot(c,-15+5*i,-9,3,5,i===0?'#fa7f68':cream)
      dot(c,8,-10,9,5,'#96e3b6')
      dot(c,11,-9,1,4,edge)
      for(const x of [-8,8])oval(c,[x,-15],1.7,1.7,rim)
      c.restore()
      return
    }
    case 'bicycle':{
      const color=paint('#ffce48')
      box(0,0,.46,.8,0,4,edge,outline)
      box(0,0,.41,.74,4,15,'#b26e55',outline)
      box(0,0,.46,.8,19,4,rim,outline)
      box(0,.02,.09,.24,23,11,steel)
      c.save()
      angle(c,dir,[0,-25],.26)
      for(const x of [-18,18]){
        oval(c,[x,-12],14,14,outline)
        oval(c,[x,-12],11,11,'#9ececf')
        for(let n=0;n<6;n++){
          const a=n*Math.PI/6,cx=Math.cos(a)*10,cy=Math.sin(a)*10
          pen(c,[[x+cx,-12+cy],[x-cx,-12-cy]],'#e0eee6',1)
        }
        oval(c,[x,-12],3,3,steel)
      }
      trace(c,[[-18,-12],[-8,-28],[0,-11],[-18,-12]],2.7,color)
      trace(c,[[-8,-28],[12,-30],[0,-11]],2.8,color)
      trace(c,[[18,-12],[10,-37],[15,-43],[9,-43]],2.8,color)
      trace(c,[[-8,-28],[-10,-33]],2,steel)
      oval(c,[-11,-34],6,2.7,edge)
      poly(c,[[15,-34],[29,-36],[27,-27],[17,-26]],'#c18e5a',outline)
      pen(c,[[16,-32],[28,-34]],cream,1.3)
      for(let i=0;i<3;i++)oval(c,[18+i*4,-35],3,3,['#cf6981',cream,'#98cc6a'][i])
      oval(c,[1,-12],4,4,outline);oval(c,[1,-12],2,2,cream)
      pen(c,[[1,-12],[1,-5],[6,-5]],outline,2)
      oval(c,[9,-42],2,2,cream)
      c.restore()
      return
    }
    case 'jukebox':{
      const tone=paint('#c7535b')
      box(0,0,.49,.68,0,6,dark,outline)
      c.save()
      angle(c,dir,[0,-8],.24)
      halo(c,[0,-45],37,'#f7954766')
      for(const [r,colour] of [[24,outline],[23,tone],[20,rim],[18,'#ffd780'],[15,dark]] as const){
        oval(c,[0,-50],r,r,colour)
        dot(c,-r,-50,r*2,49,colour)
      }
      rimDisk(c,0,-50,13,'#283d54',tone,0)
      oval(c,[0,-50],5,5,rim);oval(c,[0,-50],2,2,cream)
      dot(c,-17,-41,34,14,edge)
      for(let i=-2;i<=2;i++)dot(c,i*6-2,-39,4,7,i===1?'#ff9775':'#b0f7d8')
      dot(c,-16,-30,32,3,rim)
      for(let i=0;i<4;i++){
        const x=-12+i*6
        pen(c,[[x,-24],[x+7,-8]],rim,1.6)
        pen(c,[[x+7,-24],[x,-8]],copper,1.6)
      }
      for(const x of [-19,19])for(let i=0;i<6;i++)dot(c,x-1,-44+i*7,2,5,cream)
      dot(c,-22,-5,44,4,copper)
      pen(c,[[-10,-60],[-3,-65],[3,-65]],cream,2)
      c.restore()
      return
    }
    case 'cyanotype':{
      const oak=paint('#b87651')
      for(const end of [[.2,-.33,0],[.2,.33,0],[-.38,0,0]] as const){
        line([0,0,90],[...end],outline,6)
        line([0,0,90],[...end],oak,4)
      }
      box(.13,0,.14,.77,27,4,'#b47041',outline)
      c.save()
      angle(c,dir,point(.12,0,34),.38)
      dot(c,-23,-46,45,47,edge)
      dot(c,-21,-44,42,44,rim)
      dot(c,-19,-42,38,40,'#fff4d6')
      dot(c,-16,-39,32,34,'#265097')
      dot(c,-14,-37,28,30,'#3279b6')
      for(let i=0;i<3;i++){
        const x=-11+i*11,y=i===2?-32:-36
        pen(c,[[-10,-6],[x,y]],'#c4f5f2',1)
        for(let j=1;j<6;j++){
          const d=j%2?1:-1,u=-10+(x+10)*j/6,v=-6+(y+6)*j/6
          poly(c,[[u,v],[u+d*4,v-3],[u+d*4,v-6],[u+d,v-4]],'#c2eee3')
        }
      }
      dot(c,-5,-48,10,4,dark)
      dot(c,-1,-48,2,2,cream)
      c.restore()
      return
    }
    case 'lagoon':{
      const blue=paint('#48bfde')
      box(0,0,.65,.65,0,6,edge,outline)
      box(0,0,.54,.54,6,22,'#98614e',outline)
      box(0,0,.64,.64,28,4,copper,outline)
      oval(c,[0,-34],20,8,edge)
      oval(c,[0,-36],19,7,'#f9d99b')
      halo(c,[0,-57],45,blue+'80')
      oval(c,[0,-57],22,24,outline)
      oval(c,[0,-57],21,23,'#b4f5ed')
      oval(c,[0,-57],19,22,wash(blue,-33))
      poly(c,[[-19,-59],[-10,-57],[3,-64],[14,-62],[19,-59],[18,-50],[8,-40],[-9,-40],[-19,-52]],blue)
      pen(c,[[-17,-59],[-5,-57],[3,-62],[10,-63],[19,-58]],'#f1fff2',2)
      oval(c,[0,-51],15,10,'#2885a2bb')
      c.save()
      if(dir===1||dir===2)c.scale(-1,1)
      poly(c,[[-10,-52],[-3,-56],[5,-52],[11,-57],[10,-47],[5,-51],[-3,-47]],'#ffdc84','#bd7048')
      dot(c,-6,-53,2,2,dark)
      pen(c,[[-15,-65],[-13,-70],[-7,-74]],'#fffed3',2.7)
      oval(c,[13,-66],2,2,'#d1ffff')
      oval(c,[7,-69],1,1,'#f4fff8')
      c.restore()
      return
    }
    case 'cinema':{
      for(const y of [-.24,.24])for(const x of [-.2,.2])box(x,y,.08,.07,0,31,edge)
      box(0,0,.57,.66,9,4,main,outline)
      for(let i=0;i<3;i++)box(0,0,.29,.45,13+i*4,4,[dark,copper,steel][i])
      box(0,0,.59,.69,31,5,rim,outline)
      c.save()
      angle(c,dir,[0,-36],.22)
      poly(c,[[-20,0],[-21,-26],[11,-26],[17,-17],[17,0]],dark,outline)
      poly(c,[[-20,-26],[-14,-30],[16,-30],[11,-26]],steel,outline)
      for(let i=0;i<3;i++)dot(c,-16,-19+i*4,9,2,'#172036')
      rimDisk(c,0,-13,6,main,rim,0)
      for(const x of [-14,11])rimDisk(c,x,-38,12,'#afcfd9',rim,5,x*.13)
      dot(c,13,-18,10,12,outline)
      poly(c,[[21,-17],[30,-22],[30,-3],[21,-7]],main,outline)
      oval(c,[30,-12],4,10,outline)
      oval(c,[30,-12],3,8,'#ffe796')
      dot(c,29,-16,2,6,cream)
      dot(c,-16,-5,4,3,'#ff967e')
      c.restore()
      return
    }
  }
}

export const objectHeights={lagoon:85,cinema:91,reels:92,bicycle:75,jukebox:87,cyanotype:93}
export function animateKeepsake(c:Ink,k:Token,dir:number,at:Point,time:number){
  c.save()
  c.translate(...at)
  if(k==='reels'||k==='cinema'){
    const reel=k==='reels'
    angle(c,dir,[0,reel?-43:-36],reel?.25:.22)
    for(const x of reel?[-10,10]:[-14,11]){
      const y=reel?-26:-38,r=reel?9:12
      rimDisk(c,x,y,r,reel?'#bfdbdf':'#afcfd9',rim,5,x*.14+time*(reel?1.5:2.6))
      const a=x*.14+time*(reel?1.5:2.6)
      dot(c,x+Math.cos(a)*r*.82-1,y+Math.sin(a)*r*.82,2,2,cream)
    }
    if(reel)dot(c,9,-9,4+Math.round(2*Math.sin(9*time)),2,'#eaffe7')
    else{
      halo(c,[31,-12],19+2*Math.cos(time*6),'#ffdd8975')
      poly(c,[[31,-17],[70,-26],[70,-1],[31,-7]],'#ffda8540')
    }
  }else if(k==='lagoon'){
    halo(c,[0,-53],28+6*Math.sin(time*2.1),'#9ff9f755')
    for(let i=0;i<2;i++){
      const dy=(time*6+i*11)%22
      oval(c,[6+Math.sin(i+time)*2,-49-dy],1.2,1.2,'#e2fff8')
    }
  }else if(k==='jukebox'){
    angle(c,dir,[0,-8],.24)
    for(const x of [-19,19])dot(c,x-1.3,-44+Math.floor(time*3.7)%6*7,3,5,'#f4fff2')
  }else if(k==='bicycle'){
    angle(c,dir,[0,-25],.26)
    if(time%4<.53)halo(c,[9,-42],11,'#ffde6280')
  }else if(k==='cyanotype'){
    halo(c,[-2,-49],21,'#72c6fe42')
  }
  c.restore()
}
