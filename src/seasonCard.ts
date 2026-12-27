import {canvas,dot,gradient,oval,pen} from './isometric.ts'
import {savePrint} from './letterCard.ts'
import {featured,pad,profiles} from './model.ts'
import type {Featured} from './model.ts'
import {postcards,seasonName,seasons,seasonsOf} from './seasons.ts'
import {image} from './sound.ts'
import type {Library} from './storage.ts'
import {dressArt,isAvailable} from './wardrobe.ts'

// Shift the crop towards the objects that prompted each invitation.
const offsets:Partial<Record<Featured,number[]>>={
  shen:[-2,-2,-4,0],xia:[-3,0,0,0],xu:[-2,0,-6,0],lin:[2,1,1,1],
  chi:[-3,-3,-2,-4],tao:[-2,0,-2,-4],du:[-1,0,-3,0],su:[1,-3,0,-4]
}

function linesOf(text:string){
  if(text.length<=36)return [text]
  // A sentence break reads better than a lone character on the next line.
  const split=Array.from(text.matchAll(/[。，、？！]/gu),m=>m.index+1)
    .filter(n=>n>=text.length-36&&n<=36&&n>=10&&n<=text.length-10)
    .sort((a,b)=>Math.abs(text.length/2-a)-Math.abs(text.length/2-b))[0]??Math.floor(text.length/2)
  return [text.slice(0,split),text.slice(split)]
}

// A print is assembled from the four owned originals at the player's
// request. The contact sheets in the closet use the much smaller proofs.
export const hasPostcard=(lib:Library,p:Featured)=>seasons.every(s=>isAvailable(lib,p,s))

export async function savePostcard(lib:Library,p:Featured){
  if(!hasPostcard(lib,p))return
  const images=await Promise.all(seasons.map(async s=>{
    const img=new Image()
    img.src=image(dressArt(p,s),lib.settings.edition)
    await img.decode()
    return img
  }))
  await document.fonts.ready
  const card=canvas(2048,1440),c=card.getContext('2d')!
  const name=profiles[p].name,letter=postcards[p]
  const number=pad(featured.indexOf(p)+1)
  const ink='#3b2a32',muted='#715855',red='#a0483f',rule='#c79a77'
  const print=(text:string,x:number,y:number,size:number,color=ink,serif=false)=>{
    c.fillStyle=color
    c.font=(serif?'600 ':'500 ')+size+'px '+(serif?'Silicon,':'')+'"Microsoft YaHei","PingFang SC",sans-serif'
    c.fillText(text,x,y)
  }
  dot(c,0,0,2048,1440,gradient(c,0,1440,'#fff9eb','#fff3df','#f7e5cc'))
  c.strokeStyle=rule;c.lineWidth=2
  c.strokeRect(38,38,1972,1364)
  print('心动阈值',76,115,42,red,true)
  print('S I L I C O N    H E A R T S',282,111,23,muted)
  pen(c,[[675,99],[1300,99]],rule,2)
  for(const x of [661,1314])oval(c,[x,99],4,4,red)
  c.textAlign='right'
  print('四 季 衣 橱       /       私 人 明 信 片      '+number+'   /   '+pad(featured.length),1972,111,26,red)
  c.textAlign='left'
  c.imageSmoothingQuality='high'
  const pigments=['#b16b76','#2b7676','#a25b24','#475f8d']
  seasons.forEach((s,i)=>{
    const x=76+480*i,y=154,w=456,h=620
    const look=seasonsOf[p][s],img=images[i]
    const width=img.naturalHeight*w/h
    const left=Math.max(0,Math.min(img.naturalWidth-width,img.naturalWidth*(look.x+(offsets[p]?.[i]??0))/100-width/2))
    c.drawImage(img,left,0,width,img.naturalHeight,x,y,w,h)
    dot(c,x,y+h,w,6,pigments[i])
    print(seasonName[s],x+2,835,34,pigments[i],true)
    print(look.title,x+62,834,29,ink,true)
    c.textAlign='right'
    print(look.place,x+w,834,24,muted)
    c.textAlign='left'
  })
  pen(c,[[76,880],[1972,880]],rule,2)
  print(letter.title,79,978,59,ink,true)
  let y=1067
  for(const paragraph of letter.body.split('\n')){
    for(const line of linesOf(paragraph)){
      pen(c,[[80,y+17],[1452,y+17]],'#e3c6aa',1.8)
      print(line,80,y,36,ink,true)
      y+=69
    }
  }
  print('弦 光 微 电     /     '+profiles[p].role,80,1352,27,muted)
  c.textAlign='right'
  print(name,1452,1352,49,ink,true)
  // A postmark with a chip package and the pulse from the title screen.
  c.save()
  c.translate(1744,1127);c.rotate(-.145)
  c.strokeStyle=red;c.textAlign='center'
  for(const r of [158,148]){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=r===158?4:2;c.stroke()
  }
  print('春 夏 秋 冬',0,-74,28,red,true)
  c.lineWidth=4;c.strokeRect(-41,-38,82,82)
  for(let j=0;j<4;j++){
    c.save();c.translate(0,3);c.rotate(j*Math.PI/2)
    for(const k of [-26,-9,9,26])pen(c,[[k,41],[k,55]],red,4)
    c.restore()
  }
  pen(c,[[-116,2],[-59,2]],red,3)
  pen(c,[[59,2],[116,2]],red,3)
  pen(c,[[-33,4],[-20,4],[-7,-21],[6,26],[18,4],[33,4]],red,4)
  print('临 津 港',0,105,29,red,true)
  c.restore()
  c.textAlign='center'
  print('S E A S O N S    ' +number,1744,1347,21,muted)
  return savePrint(card,'心动阈值-'+name+'-四季明信片-'+letter.title+'.png')
}
