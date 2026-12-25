import {canvas,dot,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {catalogue,skus} from './venture.ts'
import type {Sku,Variant} from './venture.ts'
import {etch} from './chipSurface.ts'
import type {Block} from './chipSurface.ts'

type Style={
  // Half-width, half-height, lid inset and die radius in model coordinates.
  w:number,h:number,cap:number,die:number,corner:number,rise:number,pins:number
  shape:'quad'|'dual'|'grid'|'pads',angle:number
  face:string,substrate:string,accent:string,ink:string,metal:string,deep:string
  mark:string,glance:string,section:string,placement:string,blocks:Block[]
}
const brass='#f2bd70',silver='#cee1ee'
export const packages:Record<Sku,Style>={
  mint:{
    w:131,h:124,cap:13,die:69,corner:15,rise:29,pins:6,shape:'pads',angle:-.39,
    face:'#146869',substrate:'#1ba093',accent:'#85ffd7',ink:'#ddfff0',metal:brass,deep:'#143245',
    mark:'指尖波纹',glance:'四边焊盘',section:'触控采样阵列',
    placement:'左右两排触控采样区留给指腹。它们把水滴和一次真正的轻触分开。耳机柄再窄，四周也要留出走线的位置。',
    blocks:[[0,0,7,12],[0,14,7,12],[8,0,10,18],[8,19,10,7],[19,0,7,12],[19,14,7,12]]
  },
  basalt:{
    w:160,h:83,cap:7,die:57,corner:5,rise:39,pins:8,shape:'dual',angle:.31,
    face:'#353b47',substrate:'#ad633e',accent:'#ffc589',ink:'#fff0d4',metal:silver,deep:'#292535',
    mark:'断开的电桥',glance:'双排宽体引脚',section:'隔离带与双侧采样区',
    placement:'一边连着机床，另一边把读数交给控制板。中央的隔离带给两侧电路留出距离，宽体封装也要装回老电柜。',
    blocks:[[0,0,10,10],[0,11,10,15],[16,0,10,15],[16,16,10,10]]
  },
  kite:{
    w:110,h:123,cap:5,die:73,corner:21,rise:16,pins:6,shape:'grid',angle:.48,
    face:'#c8dcca',substrate:'#328475',accent:'#4fe8c1',ink:'#153c49',metal:brass,deep:'#16413b',
    mark:'折纸翼',glance:'底部焊球阵列',section:'分区供电与状态监测',
    placement:'睡着的时候，屏幕和传感器可以先休息。右下角的常开区仍在守着那块小电池，等手腕抬起。',
    blocks:[[0,0,12,8],[14,0,12,8],[0,9,12,8],[14,9,12,8],[0,18,16,8],[17,18,9,8]]
  },
  amber:{
    w:150,h:90,cap:11,die:63,corner:10,rise:33,pins:11,shape:'dual',angle:-.38,
    face:'#9b4831',substrate:'#824b31',accent:'#ffd58c',ink:'#ffecd0',metal:brass,deep:'#452236',
    mark:'转弯灯束',glance:'双侧金属引脚',section:'多路车灯驱动',
    placement:'阵列里的每一列都对应一组灯光。入弯时它们依次交班，让光斑先越过弯道，再把远处的路照亮。',
    blocks:[[0,0,5,17],[7,0,5,17],[14,0,5,17],[21,0,5,17],[0,19,17,7],[18,19,8,7]]
  },
  prism:{
    w:150,h:145,cap:27,die:87,corner:11,rise:28,pins:11,shape:'grid',angle:-.58,
    face:'#39488b',substrate:'#257488',accent:'#a9e8ff',ink:'#e5f9ff',metal:silver,deep:'#2b2766',
    mark:'三棱镜',glance:'阶梯式盖板',section:'图像阵列与行缓存',
    placement:'长条形的缓存暂存相邻几行图像，中间的阵列从折痕里找出条码。在传送带上，一眼就是一次判定。',
    blocks:[[0,0,26,4],[0,22,26,4],[0,5,5,16],[21,5,5,16],[6,5,14,16]]
  },
  forge:{
    w:128,h:128,cap:8,die:74,corner:12,rise:24,pins:17,shape:'quad',angle:.61,
    face:'#20494d',substrate:'#2c7e6d',accent:'#9acbba',ink:'#ffdfa7',metal:brass,deep:'#192f34',
    mark:'伺服齿轮',glance:'四排细间距引脚',section:'双轴控制器与反馈通道',
    placement:'两组相同的控制区各照看一只机械臂。边缘细密的引脚把位置反馈送进来，机械手才能在同一个点接住玻璃。',
    blocks:[[0,0,12,13],[14,0,12,13],[0,14,12,6],[14,14,12,6],[0,21,26,5]]
  },
  drift:{
    w:155,h:115,cap:15,die:79,corner:24,rise:27,pins:10,shape:'pads',angle:.31,
    face:'#594887',substrate:'#6873a2',accent:'#d6c4ff',ink:'#eee6ff',metal:silver,deep:'#332448',
    mark:'环形轨道',glance:'切角金属包边',section:'数据交换区与多路接口',
    placement:'中间是数据交换区，四周接入车内的屏幕和传感器。电影可以慢一帧，仪表盘的告警要先通过。',
    blocks:[[0,0,8,7],[9,0,8,7],[18,0,8,7],[0,8,4,10],[5,8,16,10],[22,8,4,10],[0,19,12,7],[14,19,12,7]]
  },
  loom:{
    w:159,h:151,cap:36,die:93,corner:7,rise:32,pins:13,shape:'grid',angle:-.37,
    face:'#b7c8d5',substrate:'#195850',accent:'#88ceff',ink:'#182f56',metal:brass,deep:'#123c67',
    mark:'穿梭的线',glance:'金属散热盖',section:'并行计算阵列与片上存储',
    placement:'四块计算区共用中央的数据通路，旁边两列存储单元就近提供权重。即使山里断了网，巡检员仍能听见异常。',
    blocks:[[0,0,4,12],[0,14,4,12],[22,0,4,12],[22,14,4,12],[5,0,7,12],[14,0,7,12],[5,14,7,12],[14,14,7,12]]
  }
}
const traces:Record<Sku,string>={
  mint:'M-70 20C-68-64 68-64 70 20M-46 28C-46-40 46-40 46 28M-22 36C-24-14 24-14 22 36M0 8V48',
  basalt:'M-86 2H-64L-46-28L-24 32H-15M-14-38V1M14 34V-4M86 2H64L46 32L24-28H15',
  kite:'M0-52L57-10L0 47L-54-10ZM0-52V47M-54-10H57M0 47Q27 32 37 45',
  amber:'M-12-38C-100-41-100 41-12 38Z M12-31L74-43M12-10L74-15M12 10L74 15M12 31L74 43',
  prism:'M0-48L64 40H-64ZM-83 3L-9-14L83 9M-9-14L82 30',
  forge:'M-46 0A46 46 0 1 0 46 0A46 46 0 1 0-46 0M-19 0A19 19 0 1 0 19 0A19 19 0 1 0-19 0',
  drift:'M-30 0A30 33 0 1 0 30 0A30 33 0 1 0-30 0M-50-2C-116 65 99 4 64-25C59-30 43-29 40-27',
  loom:'M-73 0L-37-41L37 41L73 0L37-41L-37 41Z M-73 0H-43M73 0H43'
}

function engrave(c:Ink,k:Sku,version:number,edition:Variant){
  const s=packages[k],r=random(1404+skus.indexOf(k))
  const silver=k==='loom'||k==='kite'
  const faint=silver?'#143054':'#ffe4bd'
  const under=c.createLinearGradient(44,0,363,512)
  ;[22,4,15,-3,-23].forEach((n,i)=>under.addColorStop([0,.33,.54,.66,1][i],wash(s.face,n)))
  dot(c,0,0,512,512,under)
  if(k==='loom'||k==='drift')for(let i=0;i<512;i+=2)dot(c,0,i,512,1,i%4?'#fdfcea21':'#182b5821')
  else for(let i=0;i<11000;i++)dot(c,r()*512,r()*512,1+r()*2,1+r()*2,i%2?'#fbfdf81c':'#08112128')
  if(k==='amber'||k==='basalt'){
    for(let x=0;x<7;x++){
      for(const a of [x,511-x])dot(c,a,48,1,416,s.metal+'a1')
    }
    for(let i=0;i<12;i++)for(const x of [24,436])dot(c,x,76+i*34,50,8,s.ink+'68')
  }
  if(k==='prism'||k==='drift'){
    for(let i=0;i<6;i++)poly(c,[[0,336-i*51],[0,246-i*54],[490,510-i*61]],i%2?'#c4f9ff18':'#73afff23')
  }
  if(k==='mint'||k==='forge'){
    for(const side of [0,1]){
      c.save()
      if(side){c.translate(512,512);c.rotate(Math.PI)}
      for(let i=0;i<8;i++){
        const y=154+i*23
        pen(c,[[9,y],[33+i*10,y],[57+i*10,y+24],[98+i*6,y+24]],s.accent+'45',3)
        oval(c,[98+i*6,y+24],4,4,s.accent+'61')
      }
      c.restore()
    }
  }
  c.lineWidth=3
  c.strokeStyle=faint+'77'
  c.strokeRect(19,19,474,474)
  oval(c,[49,50],14,14,faint)
  c.save();c.translate(256,145);c.scale(1,Math.min(1.35,s.w/s.h))
  c.strokeStyle=silver?s.ink:s.accent
  c.lineJoin='round';c.lineCap='round';c.lineWidth=10
  c.stroke(new Path2D(traces[k]))
  if(k==='forge')for(let j=0;j<10;j++){
    c.rotate(Math.PI/5);dot(c,-6,42,12,17,s.accent)
  }
  c.restore()
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=s.ink
  c.font='bold 113px Consolas,monospace'
  c.fillText(catalogue[k].code,256,291)
  c.font='bold 24px Consolas,monospace'
  c.fillText('X G    /    S I L I C O N',256,57)
  const label=version?'V'+String(version).padStart(2,'0')+'  ·  '+({standard:'STD',compact:'SLIM',rugged:'IND',eco:'ECO'})[edition]:'E N G   ·   0'+(skus.indexOf(k)+1)
  c.font='bold 29px Consolas,monospace'
  c.fillText(label,256,404)
  for(let i=0;i<34;i++)if(r()>.3)dot(c,172+i*5,444,r()*4+1,13,s.ink+'af')
}

// Only one cut of the production artwork is needed per part. Unbounded
// long-term play should never retain a texture for every past revision.
const faces=new Map<string,{rev:string,film:HTMLCanvasElement}>()
export function surface(k:Sku,cap:boolean,rev=0,edition:Variant='standard'){
  const name=k+(cap?'-cap':'-mask'),s=packages[k],n=skus.indexOf(k)
  const signature=cap?rev+' '+edition:''
  const old=faces.get(name)
  if(old?.rev===signature)return old.film
  const film=canvas(512,512),c=film.getContext('2d')!
  if(cap)engrave(c,k,rev,edition)
  else etch(c,s.blocks,[s.deep,s.substrate,s.face,s.accent,wash(s.substrate,39),s.metal],733+n*97)
  faces.set(name,{rev:signature,film})
  return film
}
