import {cast,pad} from './model.ts'
import {letters} from './letters.ts'
import {chosenDetail} from './longLetter.ts'
import type {PersonalLetter} from './longLetter.ts'
import {paintNight} from './afterLight.ts'
import {study} from './detailArt.ts'
import {W,H} from './pixelRoom.ts'
import {closeW,closeH} from './macroInk.ts'
import {canvas,dot,gradient,random} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {savePrint} from './letterCard.ts'

// Measure the actual installed typeface. Keep closing punctuation together
// with the previous glyph and move opening brackets onto the next line.
function wrap(c:Ink,paragraph:string,width:number){
  const rows:string[]=[]
  let row=''
  for(const letter of paragraph){
    if(c.measureText(row+letter).width>width&&!/[。！？、，…」』”）]/u.test(letter)){
      const open=row.match(/[「『“（]$/u)?.[0]??''
      rows.push(open?row.slice(0,-1):row)
      row=open
    }
    row+=letter
  }
  // Redistribute the last two rows so a closing word needn't stand alone.
  if(rows.length&&c.measureText(row).width<width*.35){
    const i=rows.length-1
    const pair=Array.from(rows[i]+row)
    let best=Infinity
    for(let k=1;k<pair.length;k++){
      if(/[「『“（]/u.test(pair[k-1])||/[。！？、，…」』”）]/u.test(pair[k]))continue
      const a=pair.slice(0,k).join(''),b=pair.slice(k).join('')
      const x=c.measureText(a).width,y=c.measureText(b).width
      if(x>width||y>width||y>x)continue
      const cost=Math.abs(x-y)-(/[。，！？…」]/u.test(pair[k-1])?width*.28:0)
      if(cost<best){best=cost;rows[i]=a;row=b}
    }
  }
  return [...rows,row]
}

export function letterPrint(book:PersonalLetter){
  const {id,ink,to,history,paragraphs,caption}=book
  const album=letters[id],last=history[4]
  const sheet=canvas(1784,2520),c=sheet.getContext('2d')!
  const paper='#fff4e0',dark='#302632',soft='#795b49'
  c.fillStyle=gradient(c,0,2520,paper,'#f8e7d0','#fff6e9','#f8e3c7')
  c.fillRect(0,0,1784,2520)
  const grain=random(last.week+733)
  for(let k=0;k<22000;k++)dot(c,grain()*1784,grain()*2520,1+grain()*4,1,'#693d2415')
  const font=(size:number,bold=false)=> (bold?'600 ':'500 ')+size+'px Silicon, "Microsoft YaHei", "PingFang SC", sans-serif'
  function write(s:string,x:number,y:number,size:number,color=dark,bold=false,align:CanvasTextAlign='left'){
    c.font=font(size,bold);c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)
  }
  write('心 动 阈 值    /    等 你 下 班',62,70,30,ink,true)
  write(album.place+'     ·     第 '+pad(history[0].week)+' — '+pad(last.week)+' 周',1722,70,30,soft,false,'right')
  const room=canvas(W,H),item=canvas(closeW,closeH)
  paintNight(id,4,last.reply)(room.getContext('2d')!,4.12)
  c.imageSmoothingEnabled=false
  c.drawImage(room,60,108,W*4,H*4)
  // Contacts are the details the player actually noticed. If both are on
  // record the answer picks one. Otherwise keep the untouched establishing shot.
  history.forEach((v,i)=>{
    const selected=chosenDetail(v)
    const y=1110+254*i
    dot(c,68,y-11,344,202,dark)
    if(selected===undefined)paintNight(id,i,v.reply)(room.getContext('2d')!,4.12)
    else study(id,i,selected)(item.getContext('2d')!,4.12)
    c.drawImage(selected===undefined?room:item,80,y,320,180)
    write(pad(v.week)+'  /  '+album.nights[i].title,240,y+227,25,ink,true,'center')
  })
  c.imageSmoothingEnabled=true
  dot(c,462,1099,2,1265,'#ab815d77')
  write(to,534,1176,55,ink,true)
  const textSize=42
  c.font=font(textSize)
  const rows=paragraphs.map(p=>wrap(c,p,1116))
  const count=rows.flat().length
  const step=Math.min(86,Math.floor(986/(count+1)))
  let y=1288
  for(const paragraph of rows){
    for(const row of paragraph){
      dot(c,527,y+19,1176,2,'#b58b6b52')
      write(row,534,y,textSize)
      y+=step
    }
    y+=Math.floor(step*.58)
  }
  write(caption,536,2340,32,soft)
  write(cast[id].name,1679,2343,56,ink,true,'right')
  c.save();c.translate(1533,1154);c.rotate(-.052)
  c.strokeStyle=ink;c.lineWidth=2
  c.strokeRect(-154,-54,308,108);c.strokeRect(-148,-48,296,96)
  write('五 晚 长 信',0,-3,32,ink,true,'center')
  write('0 5    /    0 5',0,32,21,ink,false,'center')
  c.restore()
  dot(c,64,2410,1656,2,'#98684988')
  write(album.title,66,2470,30,soft,true)
  for(let i=0;i<5;i++)dot(c,1450+56*i,2454,44,7,i===4?ink:'#cdaf92')
  return sheet
}

export async function downloadLetter(book:PersonalLetter){
  await document.fonts.ready
  return savePrint(letterPrint(book),'心动阈值-'+cast[book.id].name+'-五晚长信.png')
}
