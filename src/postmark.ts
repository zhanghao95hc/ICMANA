import {skyNames} from './cityscape.ts'
import {canvas,dot,gradient,oval,pen} from './isometric.ts'
import type {Ink} from './isometric.ts'
import type {Town} from './model.ts'
import {pad} from './model.ts'

const subjects={
  bay:['向海的一扇窗','海风把夕阳吹进来','还有一盏灯','雨滴里的临津','今夜，万家灯火','汽笛唤醒清晨','潮声里的彩虹'],
  river:['列车驶过午后','桥上最后一抹金色','在末班车之前','枕木上的雨声','隔江看灯','雾里第一班车','雨停在桥北']
}

function stamp(c:Ink,town:Town,x:number,y:number,r:number){
  const ink='#ffb899'
  c.save()
  c.translate(x,y);c.rotate(-.2);c.scale(r/36,r/36)
  c.strokeStyle=ink;c.globalAlpha=.93
  for(const radius of [32,35]){
    c.beginPath()
    c.arc(0,0,radius,0,Math.PI*2)
    c.lineWidth=radius===35?1.8:.8
    c.stroke()
  }
  for(let j=0;j<36;j++){
    c.rotate(Math.PI/18)
    dot(c,-.6,29,1.2,1.5,ink)
  }
  for(const i of [-1,1])oval(c,[i*25,0],1.8,1.8,ink)
  if(town==='bay'){
    pen(c,[[-11,5],[-7,-13],[5,-13],[9,5]],ink,2)
    pen(c,[[-9,-13],[-1,-22],[7,-13]],ink,2)
    pen(c,[[-6,-6],[4,-9]],ink,2)
    pen(c,[[-7,2],[5,-1]],ink,2)
    for(const d of [-1,1])pen(c,[[d*11,-11],[d*18,-15]],ink,1.4)
  }else{
    pen(c,[[-18,0],[-10,-12],[0,-16],[10,-12],[18,0]],ink,2)
    for(let i=-2;i<=2;i++)pen(c,[[i*6,0],[i*6,-15+Math.abs(i)*2]],ink,1.4)
    pen(c,[[-21,0],[21,0]],ink,2.5)
  }
  for(let i=0;i<2;i++)pen(c,[[-18,7+i*4],[-10,6+i*4],[-4,8+i*4],[4,6+i*4],[17,8+i*4]],ink,1.1)
  c.textAlign='center'
  c.font='700 9px Georgia,serif'
  c.fillStyle=ink;c.fillText(town==='bay'?'L J':'Q C',0,23)
  c.restore()
}

// Composite the same transparent plate into live preview and PNG output.
// UI controls are DOM siblings and never enter the image.
export function postmark(w:number,h:number,dpi:number,town:Town,day:number,week:number,view:boolean){
  const plate=canvas(w*dpi,h*dpi),c=plate.getContext('2d')!
  c.scale(dpi,dpi)
  const s=Math.min(1.65,Math.max(.72,Math.min(w/1040,h/660)))
  const frame=Math.floor(s*10),r=35*s,x=frame+25*s,y=h-frame-24*s
  const cream='#fff0d9'
  const line='#ffddae'
  dot(c,0,h-194*s,w,194*s,gradient(c,h-194*s,194*s,'#12183300','#0c183966','#091228db'))
  c.strokeStyle='#ffeac4'
  c.lineWidth=frame
  c.strokeRect(frame/2,frame/2,w-frame,h-frame)
  c.strokeStyle='#ffefd599'
  c.lineWidth=1
  c.strokeRect(frame*1.55,frame*1.55,w-frame*3.1,h-frame*3.1)
  c.textAlign='left';c.textBaseline='alphabetic'
  c.font='600 '+(s*24)+'px "Silicon","Songti SC",serif'
  c.fillStyle=cream
  c.fillText(subjects[town][day],x,y-23*s)
  c.fillStyle=line
  c.font='500 '+(s*13)+'px "Microsoft YaHei","PingFang SC",sans-serif'
  c.fillText((town==='bay'?'临津':'栖川')+(view?' · 窗外':' · 弦光微电')+'     /     第 '+pad(week)+' 周     /     '+skyNames[day],x,y)
  stamp(c,town,w-x-r,y-r*.75,r)
  return plate
}
