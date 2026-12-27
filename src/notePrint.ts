import {paintNight} from './afterLight.ts'
import {machineArt} from './workcellArt.ts'
import {W,H} from './pixelRoom.ts'
import {height,paintWharf,width} from './coastalArt.ts'
import type {Wharf} from './coastalArt.ts'
import {noteFor,noteLocation} from './daybook.ts'
import type {Page} from './daybook.ts'
import {canvas,random} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {pad,profiles} from './model.ts'
import {serialNames} from './sideStories.ts'

// The card reads one archived reply only. In particular it never picks up the
// current week's note, a wardrobe change, private reminders or a future echo.
function scenery(p:Page):Wharf{
  const n=noteFor(p)
  if(n.view)return n.view
  if(p.stage==='coast')return 'islets'
  if(p.town==='river'||n.sketch==='train')return 'crossing'
  if(n.sketch==='wafer'||n.sketch==='scope'||n.sketch==='carton')return 'works'
  if(n.sketch==='tea'||n.sketch==='sprout')return 'evening'
  return n.sketch==='boat'||p.week===1?'harbour':'rooftop'
}
const sans='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
const serif='Silicon,"Noto Serif SC","Songti SC",SimSun,serif'
const navy='#172f46',pine='#285e63',rust='#ac4a32',lines='#bea98a'
function twoLines(c:Ink,body:string){
  const available=966
  for(let size=34;size>=22;size--){
    c.font='450 '+size+'px '+sans
    if(c.measureText(body).width<=available)return [body]
    const chars=Array.from(body)
    // A balanced line break that keeps sentence-enders and closing quotes
    // attached, favouring a pause in the author's sentence.
    let split:string[]=[]
    let quality=Infinity
    for(let i=1;i<chars.length;i++){
      if('，。、：；？！）》… ”’」'.includes(chars[i])||'“‘《（「'.includes(chars[i-1]))continue
      const l=chars.slice(0,i).join(''),r=chars.slice(i).join('')
      const a=c.measureText(l).width,b=c.measureText(r).width
      const cost=Math.abs(a-b)+('。？！”'.includes(chars[i-1])?0:'，、；'.includes(chars[i-1])?168:395)
      if(Math.max(a,b)<=available&&cost<quality){quality=cost;split=[l,r]}
    }
    if(split.length)return split
  }
  const k=Math.ceil(body.length/2)
  return [body.slice(0,k),body.slice(k)]
}
function postmark(c:Ink,week:number){
  c.save()
  c.translate(1304,737)
  c.rotate(-.16)
  c.strokeStyle=c.fillStyle=rust
  c.lineWidth=5
  for(const r of [116,106]){
    c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke()
    c.lineWidth=2
  }
  for(const y of [-32,32]){
    c.beginPath();c.moveTo(-101,y);c.lineTo(101,y);c.stroke()
  }
  for(const i of [-1,1]){
    for(const y of [-13,0,13]){
      c.beginPath()
      c.moveTo(i*84,y)
      c.bezierCurveTo(i*105,y-18,i*118,y+17,i*145,y)
      c.stroke()
    }
  }
  c.textAlign='center'
  c.font='650 33px '+serif
  c.fillText('第 '+pad(week)+' 周',0,11,151)
  c.font='550 25px '+sans
  c.fillText('弦 光 微 电',0,-54)
  c.fillText('工 作 手 记',0,70)
  c.restore()
}
export function printNote(p:Page){
  const n=noteFor(p),d=p.decision
  if(!d)return
  const a=n.replies[d.option]
  const paper=canvas(1536,1024)
  const c=paper.getContext('2d',{willReadFrequently:true})!,grain=random(503+p.week)
  c.fillStyle='#fbf0db';c.fillRect(0,0,1536,1024)
  c.fillStyle='#98512d0d'
  for(let i=0;i<17000;i++)c.fillRect(grain()*1536,grain()*1024,1+grain()*3,2)
  c.strokeStyle=lines;c.lineWidth=2;c.strokeRect(28,28,1480,968)
  const pic=canvas(width,height)
  const image=pic.getContext('2d',{willReadFrequently:true})!
  if(n.room||n.tool){
    const art=canvas(W,H),draw=n.room?paintNight(n.room):machineArt(n.tool!,'bay',true,false)
    draw(art.getContext('2d')!,4.12)
    image.imageSmoothingEnabled=false
    image.drawImage(art,0,Math.round((H-W*height/width)*.52),W,Math.round(W*height/width),0,0,width,height)
  }else paintWharf(scenery(p),n.serial,true)(image,3.2+p.week*.61)
  c.imageSmoothingEnabled=false
  c.drawImage(pic,48,48,1440,416)
  c.setLineDash([7,10])
  c.beginPath();c.moveTo(1128,486);c.lineTo(1128,979);c.stroke()
  c.setLineDash([])
  c.fillStyle=pine;c.font='550 28px '+sans
  c.fillText(noteLocation(p),80,542,570)
  const chapter=n.serial
  c.textAlign='right';c.fillStyle=rust
  c.fillText(chapter?serialNames[chapter.person]+'   ·   第 '+chapter.step+' 话':'工位之间',1052,542,400)
  c.textAlign='left'
  c.fillStyle=navy;c.font='700 65px '+serif
  c.fillText(n.title,76,634,968)
  c.fillStyle=lines;c.fillRect(80,671,968,2)
  c.fillStyle=rust;c.font='600 32px '+sans
  c.fillText('我   /   '+a.label,80,739,966)
  c.fillStyle=navy
  twoLines(c,a.answer).forEach((s,i)=>c.fillText(s,80,808+i*52,966))
  c.fillStyle=pine;c.font='600 38px '+serif
  c.fillText(profiles[n.by].name+'   /   '+a.parting,79,945,966)
  postmark(c,p.week)
  c.textAlign='center';c.font='600 35px '+serif;c.fillStyle=navy
  c.fillText('心 动 阈 值',1306,554)
  c.font='bold 21px Georgia,serif'
  c.fillText('S I L I C O N    H E A R T S',1305,933)
  return paper
}

// Three encounters in chronological order. The epilogue belongs to the
// actual branch on the return journey, even after years of company play.
export function printJourney(pages:Page[],farewell:string){
  if(pages.length!==3||pages.some((p,i)=>!p.decision||noteFor(p).serial?.step!==i+1))return
  const person=noteFor(pages[0]).serial!.person
  if(!pages.every(p=>noteFor(p).serial?.person===person))return
  const paper=canvas(1440,2200),c=paper.getContext('2d',{willReadFrequently:true})!
  const accent='#f5cc94',cream='#fbf0db'
  c.fillStyle=navy;c.fillRect(0,0,1440,2200)
  c.fillStyle=cream;c.fillRect(24,24,1392,2152)
  c.strokeStyle=lines;c.lineWidth=2;c.strokeRect(44,44,1352,2112)
  c.fillStyle=rust;c.font='600 28px '+sans
  c.fillText('心 动 阈 值     /     归 航 手 记',83,109)
  c.font='600 68px '+serif;c.fillStyle=navy
  c.fillText(serialNames[person],78,201,822)
  c.textAlign='right';c.font='550 40px '+serif
  c.fillText(profiles[person].name,1356,153)
  c.font='600 21px Georgia,serif';c.fillStyle=pine
  c.fillText('S I L I C O N    H E A R T S',1356,193)
  c.imageSmoothingEnabled=false
  pages.forEach((p,i)=>{
    const n=noteFor(p),a=n.replies[p.decision!.option]
    const top=250+537*i
    const pic=canvas(width,height)
    paintWharf(scenery(p),n.serial,true)(pic.getContext('2d',{willReadFrequently:true})!,3.2+p.week*.61)
    c.drawImage(pic,72,top,1296,374)
    c.fillStyle='#112436f5';c.fillRect(86,top+15,272,60)
    c.fillStyle=accent;c.font='600 27px '+sans;c.textAlign='left'
    c.fillText('第 '+pad(p.week)+' 周 / 第 '+(i+1)+' 话',108,top+55,230)
    c.fillStyle=navy;c.font='600 42px '+serif
    c.fillText(n.title,85,top+438,480)
    c.font='500 30px '+sans;c.fillStyle=rust
    c.fillText('我   /   '+a.label,85,top+495,650)
    c.font='500 27px '+sans;c.textAlign='right';c.fillStyle=pine
    c.fillText(noteLocation(p),1353,top+435,680)
    c.font='600 33px '+serif;c.fillStyle=navy
    c.fillText('“'+a.parting+'”',1356,top+493,605)
  })
  c.setLineDash([10,10])
  c.beginPath();c.moveTo(78,1868);c.lineTo(1362,1868);c.stroke()
  c.setLineDash([])
  c.textAlign='left'
  c.fillStyle=rust;c.font='600 37px '+serif;c.fillText('后来',83,1955)
  c.fillStyle=navy
  twoLines(c,farewell).forEach((s,i)=>c.fillText(s,83,2024+57*i,966))
  c.save();c.translate(-95,1286);postmark(c,32);c.restore()
  return paper
}
