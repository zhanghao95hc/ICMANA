import {cleanRoom} from './fabArt.ts'
import {drawRoom} from './fabMotion.ts'
import {coordinate,dies,receiptTotals,shuttles} from './foundry.ts'
import type {Receipt} from './foundry.ts'
import {canvas,dot,pen,random} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {drawReticle,plateHeight,plateWidth} from './reticleArt.ts'
import {catalogue} from './venture.ts'

export const proofWidth=1800,proofHeight=1200
export function lotCode(r:Receipt){
  const {order}=r
  const base=String(order.week).padStart(3,'0')
  const tape=order.tiles.reduce((v,t)=>v+91*t.at+catalogue[t.id].fee+Number(t.rotated),0)
  return 'MPW / '+base+' / '+String(tape%10000).padStart(4,'0')
}
export function printLot(c:Ink,r:Receipt,night:boolean){
  const {order}=r
  const lot=receiptTotals(r)
  const ink=night?'#f9edd8':'#173449',muted=night?'#aecbce':'#4d6876',jade=night?'#9be5d5':'#22756f'
  const paper=night?'#112a3d':'#f5ecd7',line=night?'#486070':'#afaf9d',seal=night?'#ffc195':'#bd543c'
  const rng=random(order.week+lot.fee*517)
  function text(s:string,x:number,y:number,size:number,color=ink,style='500',align:CanvasTextAlign='left',max?:number){
    c.fillStyle=color
    c.font=style+' '+size+'px Silicon,"Microsoft YaHei",serif'
    c.textAlign=align
    c.fillText(s,x,y,max??proofWidth)
  }
  function mono(s:string,x:number,y:number,size=27,color=muted,align:CanvasTextAlign='left'){
    c.fillStyle=color;c.font='bold '+size+'px Consolas,monospace';c.textAlign=align
    c.fillText(s,x,y)
  }
  c.save()
  dot(c,0,0,1800,1200,paper)
  for(let k=0;k<52000;k++){
    const x=rng()*1800,y=rng()*1200
    dot(c,x,y,Math.floor(rng()*3+1),1,rng()<.5?'#ffd7a418':'#0c2c4114')
  }
  c.lineWidth=2;c.strokeStyle=line;c.strokeRect(34,34,1732,1132)
  for(const x of [34,1766])for(const y of [34,1166]){
    dot(c,x-16,y-1,32,2,ink)
    dot(c,x-1,y-16,2,32,ink)
  }
  // An engraved die emblem and routing flourishes on laid paper.
  for(let k=0;k<4;k++){
    const x=91+k*10
    dot(c,x,76,5,59,jade)
    dot(c,79,87+10*k,59,5,jade)
    pen(c,[[512,152+k*13],[737+8*k,152+k*13],[779+8*k,110+k*13],[920,110+k*13]],line,2)
    dot(c,916,106+k*13,8,8,jade)
  }
  dot(c,86,82,45,45,ink);dot(c,94,90,29,29,paper);dot(c,99,95,19,19,jade)
  text('弦光微电    /    拼片档案',157,119,34,ink,'650')
  text('同一片硅',77,222,84,ink,'640')
  mono(lotCode(r),1714,111,31,jade,'right')
  text('第 '+order.week+' 周委托     /     '+shuttles[order.run].name+'档     /     第 '+lot.due+' 周签收',1714,190,37,ink,'600','right',716)
  const scene=canvas(800,384),field=canvas(plateWidth,plateHeight)
  drawRoom(scene.getContext('2d')!,cleanRoom(order,!night),4.12,!night)
  drawReticle(field.getContext('2d')!,order)
  dot(c,80,266,942,466,ink)
  dot(c,83,269,936,460,paper)
  c.imageSmoothingEnabled=false
  c.drawImage(scene,91,277,920,442)
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  dot(c,1099,266,614,466,ink)
  dot(c,1102,269,608,460,paper)
  c.drawImage(field,1110,277,592,442)
  for(let x=0;x<8;x++)mono(coordinate(x)[0],1147+74*x,252,23,muted,'center')
  for(let y=0;y<6;y++)mono(String(y+1),1072,322+y*73.68,23,muted,'center')
  mono('01   /   IMAGING & INSPECTION',82,771,22)
  mono('02   /   MASK   '+lot.area+' / 48',1100,771,22)
  text(lot.lines.length+' 款 · '+order.tiles.length+' 块',1711,772,24,muted,'550','right')
  const values=[['签收',lot.received+' 批'],['代工费',lot.fee+' 万'],['校准',order.trim.length+' 处'],['弱点损耗',lot.loss+' 批'],['超仓报废',lot.waste+' 批']]
  for(const [i,[label,v]] of values.entries()){
    const x=82+195*i
    text(label,x,845,27,muted)
    text(v,x,912,46,i===0?jade:ink,'600')
  }
  for(const [i,l] of lot.lines.entries()){
    const x=1100+i%3*207,y=825+Math.floor(i/3)*50
    dot(c,x,y-22,22,22,ink);dot(c,x+3,y-19,16,16,dies[l.id].ink)
    text(catalogue[l.id].name,x+34,y,26,ink,'600')
    mono('×'+(l.good-(r.waste[l.id]??0)),x+115,y,25,jade)
  }
  dot(c,82,967,1630,2,line)
  const bid=lot.bid
  const detail=bid?bid.client+'自提 '+bid.qty+' 批，回款 '+bid.total+' 万。其余入库 '+(lot.received-bid.qty)+' 批。':'合格 '+lot.good+' 批，实际入库 '+lot.received+' 批。'
  text(detail,82,1031,34,jade,'620','left',1120)
  const line2=lot.waste?'仓库说，下次记得先把货架腾空。':lot.loss?'我们把那几处红点也留下了。下次换个排法。':lot.area>=36?'就连边角那一格，今天也亮起了绿灯。':lot.lines.length>=3?'三张桌子上画出来的线，今天装进了同一只盒子。':'一张小小的光罩，装得下我们好几个晚上的灯。'
  text('「'+line2+'」',76,1105,32,ink,'500','left',1260)
  c.translate(1504,1053);c.rotate(-.074);c.strokeStyle=seal;c.lineWidth=4
  c.strokeRect(-167,-60,334,120);c.lineWidth=1.5;c.strokeRect(-159,-52,318,104)
  text(lot.received?'已 签 收':'已 核 销',0,4,45,seal,'700','center')
  mono('SILICON  HEARTS   /   W'+lot.due,0,36,19,seal,'center')
  c.restore()
}
