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
  shen:{cover:65,work:65,field:60,date:66,crisis:60,night:60,together:61,gala:[68,65],trip:64,holiday:[66,70],isle:61,after:60,festival:62,end:[70,63]},
  xia:{cover:68,work:63,field:[68,64],date:[70,65],crisis:66,night:67,together:59,gala:64,trip:[65,60],holiday:[71,64],isle:62,after:61,festival:62,end:63},
  xu:{cover:68,work:72,field:63,date:[75,59],crisis:62,night:[65,61],together:[72,61],gala:[72,66],trip:71,holiday:[73,67],isle:58,after:[63,59],festival:59,end:[78,69]},
  lin:{cover:67,work:63,field:61,date:62,crisis:66,night:61,together:63,gala:63,trip:[73,68],holiday:67,isle:61,after:60,festival:61,end:[75,64]},
  chi:{cover:65,work:64,field:[71,65],date:70,crisis:67,night:65,together:66,gala:66,trip:[76,69],holiday:67,isle:58,after:61,festival:62,end:[74,66]},
  tao:{cover:66,work:66,field:71,date:65,crisis:69,night:65,together:[72,66],gala:66,trip:[72,68],holiday:70,isle:59,after:[62,58],festival:62,end:60}
}
export function portraitX(id:Identity,look:Dress,edition:Edition){
  if(!isFeatured(id))return profiles[id].focus
  if(isSeason(look))return edition==='original'?seasonsOf[id][look].x:profiles[id].focus
  if(!isLead(id)||look==='evening')return look==='cover'?profiles[id].focus:62
  const focus=portraits[id][look]
  return typeof focus==='number'?focus:focus[edition==='family'?0:1]
}
export function faceFocus(id:Identity,look:Dress,edition:Edition){
  const x=portraitX(id,look,edition)
  return Math.round(x+(x-55)*.57)
}
