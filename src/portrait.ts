import {isFeatured,isLead,profiles} from './model.ts'
import type {Edition,Identity,Lead,Moment} from './model.ts'
import {isSeason,seasonsOf,seasonOf} from './seasons.ts'
import type {Dress} from './wardrobe.ts'

export function artKey(id:string,edition:Edition){
  if(edition!=='family'||!id.includes('-'))return id
  const base=id.split('-')[0]
  return 'family-'+(seasonOf(id)?base+'-cover':id)
}

// A narrow portrait crops more of the prop than a dialogue background.
// Measure the face in the wide still. Some outfits have different poses.
type Focus=number|[family:number,original:number]
const portraits:Record<Lead,Record<Moment,Focus>>={
  shen:{cover:65,work:65,field:60,date:[65,59],crisis:[60,54],night:[60,54],together:61,gala:[68,65],trip:64,holiday:[66,69],isle:61,after:60,festival:62,end:[70,63]},
  xia:{cover:68,work:63,field:[68,64],date:[70,65],crisis:66,night:67,together:58,gala:64,trip:[65,60],holiday:[71,64],isle:62,after:61,festival:62,end:63},
  xu:{cover:68,work:[72,74],field:63,date:[75,59],crisis:62,night:[65,61],together:[72,61],gala:[72,66],trip:71,holiday:[73,67],isle:58,after:[63,59],festival:59,end:[78,69]},
  lin:{cover:67,work:63,field:61,date:62,crisis:66,night:61,together:[63,60],gala:63,trip:[73,68],holiday:67,isle:61,after:60,festival:61,end:[75,64]},
  chi:{cover:65,work:64,field:[71,65],date:70,crisis:67,night:65,together:66,gala:66,trip:[76,69],holiday:67,isle:58,after:61,festival:62,end:[74,66]},
  tao:{cover:66,work:66,field:71,date:65,crisis:69,night:65,together:[72,66],gala:66,trip:[72,68],holiday:70,isle:59,after:[62,58],festival:62,end:60}
}
export function portraitX(id:Identity,look:Dress,edition:Edition){
  if(!isFeatured(id))return profiles[id].focus
  if(isSeason(look))return edition==='original'?seasonsOf[id][look].x:profiles[id].focus
  if(!isLead(id)||look==='evening'){
    if(look==='cover')return profiles[id].focus
    if(id==='du')return look==='evening'?(edition==='family'?80:66):58
    if(id==='su')return look==='evening'?64:61
    return profiles[id].focus
  }
  const focus=portraits[id][look]
  return typeof focus==='number'?focus:focus[edition==='family'?0:1]
}
export function faceFocus(id:Identity,look:Dress,edition:Edition){
  const x=portraitX(id,look,edition)
  return Math.round(x+(x-55)*.57)
}

// Framing of the tiny circular portrait. The wide source touches the upper
// edge in several shots. Use as much of the hairline as the source permits.
// A seated or full-length figure needs a tighter crop, lower in the frame.
const lowPose:Record<string,[zoom:number,y:number]>={
  'family-xia-crisis':[227,29],'family-lin-night':[229,26],
  'family-chi-after':[212,27],'chi-after':[218,28],
  'family-chi-festival':[218,26],'chi-festival':[208,26],
  'tao-summer':[210,29],'tao-autumn':[210,30],'tao-winter':[210,27],
  'xu-summer':[206,30],'lin-winter':[215,29],'lin-summer':[215,28],
  'family-shen-gala':[245,26],'shen-summer':[216,26],
  'xia-together':[295,30],'family-xia-together':[290,30],
  'family-xia-trip':[265,29],'xia-date':[254,30],
  'lin-together':[310,28],'family-lin-field':[245,27],
  'family-shen-crisis':[238,29],'family-shen-night':[227,26],
  'family-xu-work':[250,28],'family-chi-field':[257,27],
  'family-lin-crisis':[252,29],'lin-crisis':[210,27],
  'family-tao-isle':[222,27],'tao-spring':[218,27],
  'tao-festival':[215,27],'family-tao-festival':[215,27],
  'family-tao-after':[225,27],'tao-isle':[220,27],
  'family-chi-isle':[207,25],'chi-isle':[207,25],
  'family-du-evening':[285,15],'family-xu-end':[295,15],
  'family-xu-date':[274,16],'family-xu-holiday':[278,16],
  'family-xu-gala':[271,16],'family-xu-together':[291,14],
  'family-xu-trip':[277,16],'xu-trip':[271,16],'xu-work':[277,16],
  'family-lin-trip':[270,16],'family-lin-end':[275,16],
  'family-chi-trip':[271,16],'chi-trip':[265,16],
  'family-chi-end':[267,16],'family-tao-trip':[262,16]
}
export function avatarFrame(id:Identity,look:Dress,edition:Edition){
  const x=portraitX(id,look,edition)
  const [zoom,y]=lowPose[artKey(id+'-'+look,edition)]??[226,22]
  const center=50+(x-50)/(1-100/(zoom*16/9))
  return {position:Math.round(Math.min(100,Math.max(0,center))*100)/100,height:zoom,top:Math.min(0,Math.round(50-zoom*y/100))}
}
