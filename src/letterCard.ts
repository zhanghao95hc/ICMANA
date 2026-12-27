import {paintNight} from './afterLight.ts'
import {W,H} from './pixelRoom.ts'
import {study} from './detailArt.ts'
import {closeH,closeW} from './macroInk.ts'
import {letters,morningAfter,signedCard} from './letters.ts'
import {cast,pad} from './model.ts'
import {canvas,dot,gradient,pen} from './isometric.ts'
import type {Visit} from './dateTime.ts'

export function develop(v:Visit,delivered:boolean,final:boolean){
  const {id,part,week,answer,reply}=v
  const album=letters[id],n=album.nights[part]
  const card=canvas(1352,1100)
  const c=card.getContext('2d')!
  const picture=canvas(W,H)
  paintNight(id,part,reply)(picture.getContext('2d')!,4.12)
  const ink='#292237',faint='#786462',paper='#fff0da',copper='#a04439'
  dot(c,0,0,1352,1100,gradient(c,0,1100,'#fff8e6',paper,'#f3dfcb'))
  c.imageSmoothingEnabled=false
  c.drawImage(picture,52,52,W*3,H*3)
  c.imageSmoothingEnabled=true
  for(let j=0;j<5;j++){
    const x=56+47*j
    dot(c,x,24,35,6,j===part?copper:'#dfb59a')
  }
  function type(s:string,x:number,y:number,size:number,color=ink,serif=false){
    c.fillStyle=color
    c.font=(serif?'600 ':'500 ')+size+'px '+(serif?'Silicon,':'')+'"Microsoft YaHei","PingFang SC",sans-serif'
    c.fillText(s,x,y)
  }
  type(n.title,52,836,51,ink,true)
  type(album.place+'    /    第 '+pad(week)+' 周',56,891,30,faint)
  pen(c,[[54,919],[1298,919]],'#c49f87',2)
  const quote=final?signedCard(v):delivered?morningAfter(v):n.answers[answer][1]
  const chars=[...quote]
  let line='',y=977
  for(const ch of chars){
    if(line.length>=32&&!/[。，。！？…」]/.test(ch)){
      type(line,56,y,34);line='';y+=49
    }
    line+=ch
  }
  if(line)type(line,56,y,34)
  type('心动阈值   /   等你下班     ·     '+album.title+'     '+pad(part+1)+' / 05',56,1070,23,faint)
  c.save();c.translate(1134,839);c.rotate(-.053);c.strokeStyle=copper;c.lineWidth=3
  c.strokeRect(-150,-57,300,113);c.strokeRect(-143,-50,286,99)
  c.textAlign='center'
  type(cast[id].name,0,0,40,copper,true)
  type(final?'季末寄出':delivered?'翌日回信':'当晚留影',0,36,24,copper)
  c.restore()
  return card
}
export function contactPrint(v:Visit){
  const objects=([0,1] as const).filter(k=>v.found&(1<<k))
  const album=letters[v.id],night=album.nights[v.part]
  const h=268+objects.length*762
  const sheet=canvas(1080,h),c=sheet.getContext('2d')!
  const ink='#242238',muted='#835a53',accent='#a34632',paper='#fff0d5'
  const picture=canvas(closeW,closeH)
  function type(text:string,x:number,y:number,size:number,color=ink,display=false){
    c.fillStyle=color
    c.font=(display?'600 ':'500 ')+size+'px '+(display?'Silicon,':'')+'"Microsoft YaHei","PingFang SC",sans-serif'
    c.fillText(text,x,y)
  }
  dot(c,0,0,1080,h,gradient(c,0,h,'#fff5de',paper,'#f7dfc7'))
  type(night.title,58,86,49,ink,true)
  type(album.place+'   /   '+cast[v.id].name,60,136,28,muted)
  c.save();c.translate(893,86);c.rotate(-.038)
  c.strokeStyle=accent;c.lineWidth=2.5;c.strokeRect(-111,-45,222,90);c.strokeRect(-105,-39,210,78)
  c.textAlign='center';type('第 '+pad(v.week)+' 周',0,12,34,accent,true)
  c.restore()
  objects.forEach((k,j)=>{
    const y=182+j*762
    study(v.id,v.part,k)(picture.getContext('2d')!,4.12)
    dot(c,32,y-8,1016,556,ink)
    for(let i=0;i<20;i++)for(const x of [40,1029])dot(c,x,y+7+27*i,11,14,paper)
    c.imageSmoothingEnabled=false
    c.drawImage(picture,60,y,closeW*3,closeH*3)
    c.imageSmoothingEnabled=true
    type('0'+(1+k)+'    /    '+album.objects[k],60,y+608,32,accent,true)
    const lines=night.objects[k].match(/.{1,30}[。，、！？…」]*/gu)??[]
    lines.forEach((l,i)=>type(l,60,y+658+43*i,30))
  })
  dot(c,60,h-87,960,2,'#c59c87')
  type('心动阈值    /    等你下班     ·     '+album.title,60,h-36,26,muted)
  type('第 '+pad(v.part+1)+' 晚',904,h-36,26,muted)
  return sheet
}
export async function downloadCard(v:Visit,delivered:boolean,final:boolean,details=false){
  await document.fonts.ready
  const sheet=details?contactPrint(v):develop(v,delivered,final)
  return savePrint(sheet,'心动阈值-'+cast[v.id].name+'-第'+v.week+'周-'+letters[v.id].nights[v.part].title+(details?'-物件特写':final?'-季末':delivered?'-翌日':'')+'.png')
}
export async function savePrint(sheet:HTMLCanvasElement,name:string){
  const png=await new Promise<Blob|null>(resolve=>sheet.toBlob(resolve,'image/png'))
  if(!png)throw Error('PNG')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(png)
  a.download=name
  a.click()
  window.setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
