import {colleagues,leads} from './model.ts'
import type {Edition,Frame,Game,Identity} from './model.ts'
import {codaPlace,pastSupper,supperPlace} from './supper.ts'
import type {Supper} from './supper.ts'

export const costumeCast=[...leads,...colleagues] as const
export type Part=Supper['part']
export type StoryLook={id:Identity,part:Part}
type Pair=readonly [string,string]
type Collection={family:Pair,original:Pair}
export const costumes:Record<Identity,Collection>={
  shen:{family:['苔绿盘扣衫','深蓝羊毛斗篷'],original:['赤茶缎衫','墨绿丝绒裙']},
  xia:{family:['柑橘连帽衫','海蓝棒球服'],original:['红白机车夹克','黑色斜肩衫']},
  xu:{family:['驼色风衣','梅子色长裙'],original:['酒红垂领衫','午夜蓝单肩裙']},
  lin:{family:['绣花背带裙','烟紫灯芯绒'],original:['栗色格纹裙','雾蓝荷叶裙']},
  chi:{family:['雾蓝绞花衫','银灰短夹克'],original:['葡萄紫斜领衫','孔雀蓝礼裙']},
  tao:{family:['姜黄工装','红黑棒球服'],original:['锈红裹身衫','香槟金礼裙']},
  du:{family:['灰西装与领结','夜港反光服'],original:['墨绿方领裙','棕色皮风衣']},
  cheng:{family:['青灰工装衬衫','松绿冲锋衣'],original:['卡其帆布背心','藏蓝工装夹克']},
  gao:{family:['咖色格纹西装','浅蓝防静电服'],original:['银灰西装马甲','白色实验服']},
  su:{family:['丁香针织背心','明黄雨衣'],original:['青苹果格纹裙','柿红翻领裙']},
}
export const lookKey=(id:Identity,part:Part,edition:Edition)=>(edition==='family'?'family-':'')+id+'-'+part
export const lookTitle=(id:Identity,part:Part,edition:Edition)=>costumes[id][edition][part]

// Match the recorded scene, not the active speaker, the week or the current partner.
// A narrator, answer, old save or scroll back through the log keeps the same costume.
export function sceneLook(g:Game,line:Frame):StoryLook|undefined{
  if(line.art!=='noodles'&&line.art!=='rooftop')return
  if(line.art==='rooftop'&&line.place===codaPlace&&g.partner)return pastSupper(g,g.partner,1)
  return g.suppers?.find(v=>v.part===(line.art==='rooftop'?1:0)&&supperPlace(v)===line.place)
}

// Only these notes depict this outfit. Unrelated notes retain the player's daily selection.
const noteScenes:Partial<Record<Identity,readonly [string[],string[]]>>={
  du:[['form','labelroll'],['quay-ruler','late-shelter']],
  cheng:[['bag'],['echo-rail','quay-stairs','late-bridge']],
  gao:[['chalk-talk','pencilmark'],['quay-cover','late-locker']],
  su:[['leaf','soup','late-rent'],['quay-blue']],
  shen:[['late-return-meal'],[]],
  tao:[[],['late-return-film']],
  lin:[[],['late-return-seats']],
}
export const sampleNote=(id:Identity,part:Part)=>noteScenes[id]?.[part][0]
export function noteLook(note:{id:string,by:Identity}):StoryLook|undefined{
  const pair=noteScenes[note.by]
  if(!pair)return
  for(const part of [0,1] as const)if(pair[part].includes(note.id))return {id:note.by,part}
}
