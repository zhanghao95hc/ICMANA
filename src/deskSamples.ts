import type { Lead } from './model.ts'
import type { Ink } from './isometric.ts'
import { dot, halo, oval, pen, pen3, poly } from './isometric.ts'

// The free corner opposite the desk lamp stays visible from all four angles.
// Anchor to the monitor tile, so rotation and seat swaps move the keepsake too.
const edge='#172c43',paper='#ffefce',gold='#ffbe58',green='#71ead0'
export function miniature(c:Ink,dir:number,id:Lead,t:number){
  const side=dir%2?1:-1
  const [x,y]=dir<2?pen3(c,dir).point(-.21,-side*.458,36):pen3(c,dir).point(.117,side*.437,36)
  c.save()
  c.translate(Math.round(x),Math.round(y))
  oval(c,[0,0],11,4,'#643b3959')
  const flash=(dx:number,dy:number,color:string)=>{
    halo(c,[dx,dy],14+Math.sin(t*2)*2,color+'ad')
    dot(c,dx-1,dy-1,3,3,paper)
  }
  switch(id){
    case 'shen':{
      dot(c,-10,-13,20,13,edge)
      dot(c,-9,-12,18,10,'#b86f31')
      dot(c,-8,-11,16,8,'#fff1bc')
      dot(c,-7,-10,14,6,edge)
      const n=Math.floor(t*1.35)%4
      for(let i=0;i<3;i++)dot(c,-6+i*4,-9,3,4,i<=n?gold:'#513944')
      flash(-5+Math.min(2,n)*4,-8,gold)
      break
    }
    case 'xia':
      oval(c,[0,-4],10,6,edge)
      oval(c,[0,-6],10,6,'#f58140')
      oval(c,[0,-8],8,4,'#ffd379')
      oval(c,[0,-8],6,3,'#e0523c')
      dot(c,-5,-4,11,4,edge)
      for(let j=0;j<3;j++)dot(c,-3+j*3,-3,2,2,(j!==1||t%2<1)?green:edge)
      break
    case 'xu':{
      poly(c,[[-10,-4],[0,-10],[10,-4],[0,2]],'#d99461',edge,2)
      oval(c,[0,-6],8,4,edge)
      oval(c,[0,-6],3,2,'#fb8a70')
      pen(c,[[7,-13],[8,-9],[3,-6]],paper,2)
      dot(c,Math.sin(t*2)*6,-6+Math.cos(t*2)*3,2,1,paper)
      break
    }
    case 'lin':
      oval(c,[0,-2],9,3,edge)
      poly(c,[[0,-3],[-10,-13],[-7,-19],[-2,-20],[0,-16],[4,-21],[9,-18],[10,-12]],'#89d185',edge,1.5)
      for(const dx of [-6,1,6])pen(c,[[0,-3],[0,-9],[dx,-15]],'#fcf4ad',1.6)
      flash([-6,1,6][Math.floor(t*.8)%3],-15,gold)
      break
    case 'chi':
      oval(c,[0,-3],10,4,edge)
      oval(c,[0,-9],9,8,'#204159')
      oval(c,[0,-9],8,7,'#4fa5d3')
      oval(c,[0,-9],6,5,green)
      oval(c,[1,-10],5,4,'#367eae')
      flash(Math.sin(t*2)*6,-9+Math.cos(t*2)*5,'#8eeaff')
      dot(c,-4,-14,4,2,paper)
      break
    case 'tao':
      dot(c,-9,-13,18,13,edge)
      pen(c,[[-8,-15],[8,-19]],edge,5)
      for(let j=0;j<4;j++){
        pen(c,[[-8+j*4,-13-j],[-6+j*4,-16-j]],paper,2)
        dot(c,-8+j*4,-12,2,2,paper)
      }
      for(let j=0;j<10;j++)dot(c,-7+j%5*3,-8+Math.floor(j/5)*3,2,2,j<t*2%11?'#693c44':gold)
      if(t*2%11>9)flash(6,-10,'#ff684e')
  }
  c.restore()
}
