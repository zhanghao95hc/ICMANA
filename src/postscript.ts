import {frame,has,campaignWeeks} from './model.ts'
import type {Game,Lead,World} from './model.ts'
import {letters,signedCard} from './letters.ts'
import type {Visit} from './dateTime.ts'

// Every completed set has its own signed card. Only one plays on the way
// home, so finishing several friendships doesn't delay the existing finale.
export function lastLetter(g:Game):Visit|undefined{
  const signed=g.dates?.visits.filter(v=>v.part===4)??[]
  return signed.find(v=>v.id===g.partner)??signed.reduce<Visit|undefined>(
    (best,v)=>!best||g.bond[v.id]>=g.bond[best.id]?v:best,undefined)
}
const notes:Record<Lead,[string,string]>={
  shen:[
    '我走出电梯，手机忽然亮了。屏幕上只有四个字。「有人在听」。我试着咳了一声，门那边也咳了一声。',
    '桌上留着一把小螺丝刀。「明天再说」那个键被她拆了下来，装在一只小铁盒里。盒盖上写着「今天」。'
  ],
  xia:[
    '桥边的白线还在。这回我带着三个第一次夜骑的人，骑到白线前。桥那边有人按了两下铃。该换她领路了。',
    '猜拳那天，夏岚出了剪刀。我也出了剪刀。现在每次借双人车，老板都耐心地留出五分钟，等我们分出胜负。'
  ],
  xu:[
    '唱片行关门前，我看见两把旧椅子上各搭着一件外套。明明还有好几张空桌子，我们的袖口又挨到了一起。',
    '六点二十九分，我试着念出那句暗号。玻璃后面的人抬起一根手指，等秒针走完最后半圈，才笑着替我把门拉开。'
  ],
  lin:[
    '林听雨寄来两张纸。一张是那幅地图。另一张上只画了一小截藤。我把两张纸拼起来，藤尖刚好越过旧地图的边。',
    '第六颗瓜籽刚发芽。她问我，要在日历上记几月几号？我说，把今天圈起来，明年我们照这个日子吃瓜。'
  ],
  chi:[
    '那家早餐店认识我们了。老板娘隔着雾蒙蒙的玻璃，看见第一个小圆圈，就开始往袋子里装包子。',
    '我从那小块玻璃里看见一只眼睛。笑的时候眼尾有一道浅浅的褶。过了几秒我才分清，那是我自己的。'
  ],
  tao:[
    '辛师傅没有带走票根。他说，等下一场，叫检票员把这一半交给第一个来等他的人。于是我收到了它。',
    '那四分半放完了，最后一排还没人走。我听到有人小声问，能不能，趁天还亮着，再来一遍？'
  ]
}
const scenery:Record<Lead,World>={shen:'studio',xia:'bridge',xu:'city',lin:'garden',chi:'beacon',tao:'premiere'}
export const envelope=(id:Lead)=>'收工以后 · '+letters[id].title
export function postscript(g:Game){
  const v=lastLetter(g)
  if(!v||g.week!==campaignWeeks||g.cash<0||has(g,'closed'))return []
  const {id}=v,place=envelope(id),art=scenery[id]
  return [frame(art,place,'narrator',notes[id][v.answer]),frame(art,place,id,signedCard(v))]
}
export function projected(g:Game,place:string){
  if(!place.startsWith('收工以后 · '))return
  const v=lastLetter(g)
  if(v&&place===envelope(v.id))return v
}
