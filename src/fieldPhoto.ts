import {canvas} from './isometric.ts'
import type {Ink} from './isometric.ts'
import {atelier,width,height} from './photoInk.ts'
import type {Art} from './photoInk.ts'
import {counter,mountain,rotors,tailLamps,track} from './sampleCity.ts'
import {cabin,grippers,meter,parcels} from './sampleLab.ts'
import {catalogue,skus} from './venture.ts'
import type {Sku} from './venture.ts'
import {replies} from './fieldNotes.ts'
import type {FieldNote} from './fieldNotes.ts'
import {pilotBid} from './foundry.ts'

const scenes={mint:counter,basalt:meter,kite:track,amber:tailLamps,prism:parcels,forge:grippers,drift:cabin,loom:mountain}

function paintStill(id:Sku,a:Art){
  scenes[id](a)
  a.noise(4700)
  const fade=a.c.createRadialGradient(240,126,132,240,126,285)
  fade.addColorStop(0,'#11173000')
  fade.addColorStop(1,'#0d0f2a73')
  a.box(0,0,width,height,fade)
}

export function photoBase(id:Sku){
  const base=canvas(width,height)
  paintStill(id,atelier(base.getContext('2d')!,lucky(id)))
  return base
}
const lucky=(id:Sku)=>128+skus.indexOf(id)*73
export function motion(c:Ink,id:Sku,t:number){
  const a=atelier(c,lucky(id))
  const {box,glow,line,frame,light,rng,area}=a
  const pulse=.5+.5*Math.sin(3.4*t)
  if(id==='loom'){rotors(a,t);return}
  if(id==='mint'){
    for(let i=0;i<42;i++){
      const y=(rng()*126+45*t)%135,x=rng()*515-y*.23
      if(x<266&&x>52&&y>25||x>300&&x<414&&y>36)continue
      line([[x,y],[x+1,y-6]],'#d4ffff83',.85)
    }
    glow(167,196,6+7*pulse,'#acf886bd')
  }else if(id==='basalt'){
    const x=112+(t*65)%222,y=114+Math.sin(x*.082)*21+Math.sin(x*.164)*6
    light(x,y,17,'#a3ffd2')
    box(x,71,1,78,'#aafad977')
  }else if(id==='kite'){
    for(let i=0;i<16;i++){
      const x=rng()*197
      box(x,118+(rng()*37+t*4)%31,rng()*13,1,'#ffe59787')
    }
    light(54+t*30%132,101,6,'#fff2d7')
    frame(291,137,.32,()=>glow(-7,-29,5+6*pulse,'#ffb149a8'))
  }else if(id==='amber'){
    const q=Math.min(1,t%1.8)
    for(let i=0;i<9&&i<q*14;i++)if(q<.92){
      const x=109+i*14
      line([[x,105],[x-6,110]],'#ffef8f',3);glow(x,106,18,'#ffaf3bb2')
    }
    for(let i=0;i<42;i++){
      const x=rng()*480,y=(rng()*270+t*78)%278
      line([[x,y],[x+2,y-8]],'#f9edfe47')
    }
  }else if(id==='prism'){
    const x=170+74*(.5+.5*Math.sin(2.5*t))
    area([[224,90],[258,90],[x+24,118+(x-155)*.15],[x-6,143+(x-155)*.15]],'#4ef5ea47')
    line([[x+24,118+(x-155)*.15],[x-6,143+(x-155)*.15]],'#c7fff6',2)
    glow(x+6,137,24,'#41fffbbf')
  }else if(id==='forge'){
    glow(265,75,12+24*pulse,'#fffcdac7')
    const x=218+(t*24)%42
    line([[x,81],[x-(x-240)*.25,172]],'#fffce148',1.6)
    for(const x of [90,389])light(x,175,8+7*pulse,'#9cfdd8')
  }else{
    glow(432,112,8+10*pulse,'#fff1aba8')
    glow(258,66,22+15*pulse,'#ffbe5463')
    frame(385,137,.06,()=>{
      const x=-45+(t*14)%94
      line([[x,-37],[x-9,-40]],'#ffdf9bb9');box(x,-37,2,2,'#fffceb')
    })
  }
}

// A personal print is reconstructed from the first delivery, even if the
// original ledger row has rolled off or the project has since been retired.
export function printFieldNote(id:Sku,note:FieldNote){
  const paper=canvas(1560,1300),c=paper.getContext('2d')!
  const {title,place,letter}=replies[id]
  const offer=pilotBid(note.signed,id)!
  const {name,code}=catalogue[id]
  const a=atelier(c,83)
  a.box(0,0,1560,1300,a.g(0,1300,'#fff8e8','#f7ebd7'))
  a.noise(400)
  a.frame(60,60,0,()=>{c.beginPath();c.rect(0,0,480,270);c.clip()
    paintStill(id,atelier(c,lucky(id)))
    motion(c,id,1.12)
  },3)
  function text(s:string,x:number,y:number,px:number,color:string,strong=false,align:CanvasTextAlign='left'){
    c.font=(strong?'bold ':'')+px+'px "Microsoft YaHei",system-ui,sans-serif'
    c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)
  }
  text(title,67,967,58,'#27384b',true)
  text(offer.client+'　/　'+place,1495,962,31,'#a25944',false,'right')
  a.box(66,1000,1428,2,'#ceaf91')
  let row='',y=1061
  for(const ch of letter){
    if(row.length>=40&&!('，。！？”、'.includes(ch))){
      text(row,68,y,33,'#3e444e');y+=55;row=''
    }
    row+=ch
  }
  text(row,68,y,33,'#3e444e')
  text('第 '+note.received+' 周　/　'+name+' '+code+'　·　首批自提 '+offer.qty+' 批',68,1233,32,'#805244')
  text('心动阈值　·　试用回信　　 0'+(skus.indexOf(id)+1)+' / 08',1495,1233,28,'#805244',false,'right')
  return paper
}
