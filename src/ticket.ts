import { cast, coast, contracts, epilogueTitle, has, pad, sequel } from './model.ts'
import type { Game, Artwork } from './model.ts'
import { allClips, objective } from './coast.ts'
import { companyResult } from './journey.ts'
import { lifetimeSales } from './service.ts'
import { finishedJobs } from './commissions.ts'
import { promiseName } from './keepsake.ts'
import { finaleArt } from './engine.ts'

export function ticketPhotos(g:Game){
  const variants:{art:Artwork,label:string}[]=[
    {art:finaleArt(g),label:'结局画面'},
    {art:coast(g)?'beacon':sequel(g)?'bridge':'city',label:'沿途风景'},
    {art:coast(g)?'shoals':sequel(g)?'train':'night',label:coast(g)?'岛屿全景':sequel(g)?'车窗一角':'工作室夜景'}
  ]
  if(g.products?.length===2)variants.push({art:'exhibit',label:'三代样机'})
  if(g.lights)variants.push({art:'lanterns',label:'港口灯会'})
  return variants.filter((v,i)=>variants.findIndex(w=>w.art===v.art)===i)
}
export function ticketInfo(g:Game){
  const index=coast(g)?2:sequel(g)?1:0
  const contract=coast(g)?objective(g).label:sequel(g)?g.route==='harbor'?'铁路桥试点':'全线部署':contracts[g.route].name
  const partner=g.partner
  const tag=partner&&([0,1] as const).find(n=>has(g,'promise-'+partner+'-'+n))
  const companion=partner?cast[partner].name+'　/　'+(tag===0||tag===1?promiseName(partner,tag):epilogueTitle(partner)):'弦光微电　/　全体同事'
  const first=g.reports[0]?.week??g.week
  const balance=[g.reports[0]?.before.cash??g.cash,...g.reports.map(r=>r.after.cash)]
  const statistics=[
    ['累计交付',lifetimeSales(g)+' 批'],
    ...(coast(g)?[['有效录音',allClips(g)+' 段'],['监测站',g.isles.stations.length+' 座']]:
      [[sequel(g)?'可靠认证':'量产良率',(sequel(g)?g.company.quality:g.yield)+'%'],['公司口碑',String(g.rep)]]),
    g.agreements?.length?['委托完成',finishedJobs(g)+' / '+g.agreements.length]:['团队士气',String(g.morale)],
    ['资金结余',g.cash+' 万']
  ]
  return {index,contract,companion,first,balance,statistics,
    chip:['微澜 01','回响 02','候鸟 03'][index],place:['临津港','栖川大桥','折青群岛'][index]}
}

// Native canvas keeps the preview and the saved PNG identical even on a
// narrow phone. Photos and logo resolve locally through the active edition.
export function drawTicket(ctx:CanvasRenderingContext2D,g:Game,photo:HTMLImageElement,logo:HTMLImageElement,art:Artwork){
  const {index,contract,companion,first,balance,statistics,chip,place}=ticketInfo(g)
  const W=1920,H=1080,split=1396
  const accent=['#a94438','#326963','#315679'][index]
  const ink='#22333d',muted='#53626a',light='#fff6e8'
  const serif='Silicon,"Noto Serif SC",SimSun,serif',sans='"Microsoft YaHei","PingFang SC",sans-serif'
  function text(value:string,x:number,y:number,size:number,color:string,font=serif,weight=500,align:CanvasTextAlign='left',limit=1860){
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px '+font
    ctx.textAlign=align;ctx.fillText(value,x,y,limit)
  }
  function line(x1:number,y1:number,x2:number,y2:number,color:string,width=2){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2)
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
  }
  function dot(x:number,y:number,r:number,fill:string){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()
  }
  ctx.clearRect(0,0,W,H)
  ctx.save()
  ctx.imageSmoothingQuality='high'
  const scale=Math.max(split/photo.naturalWidth,H/photo.naturalHeight)
  const sw=photo.naturalWidth*scale,sh=photo.naturalHeight*scale
  ctx.save()
  ctx.beginPath();ctx.rect(0,0,split,H);ctx.clip()
  // Keep the beacon and bridge instruments within the printed area.
  const anchor=art==='beacon'||art==='squall' ? .89 : art==='bridge' ? .74 : art==='homeward' ? .04 : .49
  ctx.drawImage(photo,(split-sw)*anchor,(H-sh)*.23,sw,sh)
  const fade=ctx.createLinearGradient(0,0,0,H)
  fade.addColorStop(0,'#06112577');fade.addColorStop(.35,'#0b142000')
  fade.addColorStop(.58,'#0d1a2a4d');fade.addColorStop(1,'#061426eb')
  ctx.fillStyle=fade;ctx.fillRect(0,0,split,H)
  const left=ctx.createLinearGradient(0,0,1090,0)
  left.addColorStop(0,'#07142bac');left.addColorStop(.51,'#07183455');left.addColorStop(1,'#07133200')
  ctx.fillStyle=left;ctx.fillRect(0,0,split,H)
  ctx.globalCompositeOperation='screen'
  ctx.drawImage(logo,55,47,410,410/3)
  ctx.restore()
  ctx.strokeStyle='#fff1d479';ctx.lineWidth=1.5;ctx.strokeRect(30,30,split-60,H-60)
  ctx.shadowColor='#0009';ctx.shadowBlur=13
  const result=companyResult(g)
  const stops=[...(g.products??[]).map(p=>p.result),g.ending]
  text(stops.length>1?stops.join('     /     '):chip+'   ·   '+contract,90,533,29,'#ffdfb7',sans,500,'left',1180)
  text(result.title,83,673,108,light,serif,600)
  const words=[...result.text]
  for(let row=0;words.length;row++){
    let n=Math.min(23,words.length)
    if(words.length>n&&'，。！？、」'.includes(words[n]))n++
    text(words.splice(0,n).join(''),89,751+row*53,32,light)
  }
  line(91,937,1302,937,'#fff2de7d',1.5)
  text('同行人　 '+companion,90,1003,29,light)
  text((g.ledger?'创业挑战':'标准经营')+'     ·     '+g.reports.length+' 周历程',1303,1003,27,light,sans,400,'right')
  ctx.shadowBlur=0
  const paper=ctx.createLinearGradient(split,0,W,H)
  paper.addColorStop(0,'#fffbeb');paper.addColorStop(.55,'#f3ebd9');paper.addColorStop(1,'#e8dcc7')
  ctx.fillStyle=paper;ctx.fillRect(split,0,W-split,H)
  const x=split+55,r=W-55
  ctx.fillStyle=accent;ctx.fillRect(split,0,W-split,14)
  text('弦 光 微 电',x,102,32,accent,serif,650)
  text('S I L I C O N   H E A R T S',x,145,17,muted,sans)
  ctx.save();ctx.translate(r-63,128);ctx.rotate(-.2)
  for(const a of [67,58]){ctx.beginPath();ctx.arc(0,0,a,0,2*Math.PI);ctx.strokeStyle=accent;ctx.lineWidth=a===67?4:1.5;ctx.stroke()}
  text('W '+pad(g.week),0,3,31,accent,serif,700,'center')
  text('留 念',0,33,21,accent,serif,500,'center')
  ctx.restore()
  text(place,x,259,62,ink,serif,650)
  text(chip+'   /   第 '+pad(first)+' — '+pad(g.week)+' 周',x,324,26,muted,sans)
  line(x,370,r,370,accent,3)
  statistics.forEach(([label,value],i)=>{
    const y=438+i*83
    text(label,x,y,28,muted,sans)
    text(value,r,y,38,ink,serif,600,'right',255)
    line(x,y+25,r,y+25,'#55442634',1.3)
  })
  text('历周资金  /  万元',x,862,23,muted,sans)
  const min=Math.min(...balance),max=Math.max(...balance)
  const pts=balance.map((v,i)=>[x+i*(r-x)/Math.max(1,balance.length-1),983-(v-min)*82/Math.max(1,max-min)])
  line(x,988,r,988,'#67553444',1.5)
  pts.forEach(([px,py],i)=>{
    if(i)line(pts[i-1][0],pts[i-1][1],px,py,accent,3)
    if(!i||i===pts.length-1)dot(px,py,6,accent)
  })
  text('W '+pad(first),x,1030,19,muted,sans)
  text('W '+pad(g.week),r,1030,19,muted,sans,500,'right')
  ctx.setLineDash([5,10]);line(split+9,33,split+9,H-33,'#4f483d86',2)
  ctx.globalCompositeOperation='destination-out'
  dot(split+9,0,23,'black');dot(split+9,H,23,'black')
  ctx.restore()
}
