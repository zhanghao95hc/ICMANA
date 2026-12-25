import {pilotBid,qualifies} from './foundry.ts'
import {catalogue,skus} from './venture.ts'
import type {Growth,Sku} from './venture.ts'

export const followSpan=3
export const followChoices=['exhibit','outlets'] as const
export type Follow=typeof followChoices[number]
export type FieldNote={signed:number,received:number,plan?:{kind:Follow,week:number}}
export type FieldBook=Partial<Record<Sku,FieldNote>>
export const followName={exhibit:'公开试用',outlets:'联营铺货'} as const
export const extraOutlets=(id:Sku)=>Math.ceil(catalogue[id].volume/4)
export const replies={
  mint:{title:'一把借出去的伞',place:'临津 · 试听柜台',alt:'雨水斜过玻璃窗，薄荷绿的耳机盒开着，旁边还留着一把湿伞。',
    letter:'下午真下雨了。有人戴着样机跑回来还伞，一路甩头，电话也没断。临走在柜台写了张纸条，说能不能多留一副，他妈妈也常腾不出手。'},
  basalt:{title:'关掉那盏手电',place:'北岸运转车间',alt:'旧电柜嵌着一块发光的曲线表，旁边挂着铜钥匙。',
    letter:'原来的两个螺丝孔，正好。交班时小齐把手电从嘴里拿下来，他终于能一边看表一边报数了。我们把那张垫了十年的纸片也抽出来了。'},
  kite:{title:'最后一圈',place:'临津 · 滨江跑道',alt:'荧光黄运动手环亮起成绩，远处是夜跑道和大桥的灯。',
    letter:'最慢的那位跑了两个小时零七分。我们正收终点的拱门，她隔着半条街就开始挥手。你看这张照片，表上还剩一格电。'},
  amber:{title:'雾里的两声短哨',place:'栖川 · 海堤弯道',alt:'红色尾灯映在雨后的海堤公路上，雾中露出橙色路标。',
    letter:'头车拐过弯，后面就看不见它了，只剩两道红光。车队说它们亮起来像睁眼。收车那两声短哨，第一声给司机，第二声给你们。'},
  prism:{title:'收件人是外婆',place:'渡口 · 三号分拣线',alt:'工业视觉镜头下的包裹绕着皮带移动，标签被蓝绿色光束扫过。',
    letter:'那一筐里有罐糖，地址蹭得只剩半行。镜头读出了边角的单号，我们赶在渡船开前把它送到了。今天回来的空筐里，多了三颗奶糖。'},
  forge:{title:'还差一个杯子',place:'折青 · 柔性装配间',alt:'两副机械夹爪在暖光下交接一只透明玻璃杯。',
    letter:'十二个进去，回箱一数，十一。查了半天录像，最后那个还在夹爪上。原来调试员忘了按放下，去给全组买咖啡了。'},
  drift:{title:'倒车时也有星星',place:'南屿 · 地库出口',alt:'座舱里两块屏幕同时工作，一边显示倒车辅助线，另一边是星空。',
    letter:'开回地库，后排还在看星星。司机问，刚才挂倒挡那一下，屏幕闪没闪？没人答。他干脆绕了一圈，大家又多看了三分钟。'},
  loom:{title:'山里寄来的录音',place:'云岭 · 风机巡检道',alt:'雪山晨光下的风机群，巡检设备上显示声纹。',
    letter:'山上没信号，我把录音装在口袋里带下来了。听第十七秒，像一粒沙子撞在碗沿。你们的板子先听见了，我们第二天就把轴承换了。'}
} as const
export function collectNote(b:Growth,id:Sku,signed:number,received:number){
  b.fieldNotes??={}
  if(b.fieldNotes[id])return false
  b.fieldNotes[id]={signed,received}
  return true
}
export function letters(b:Growth){
  return skus.filter(id=>b.fieldNotes?.[id]).sort((a,bid)=>b.fieldNotes![bid]!.received-b.fieldNotes![a]!.received)
}
export function nextInvitation(week:number,id:Sku){
  const start=Math.max(week,3,catalogue[id].week)
  for(let w=start;w<start+3;w++)if(pilotBid(w,id))return w
  return start+3
}
export function followLock(b:Growth,id:Sku,week:number){
  const note=b.fieldNotes?.[id]
  if(!note||note.received>=week)return '签收试单后的下一周可以回访'
  if(note.plan)return '已选过回访方式'
  if(!b.projects.some(p=>p.id===id&&qualifies(p)))return '产品在售时可安排回访'
  return ''
}
export function followAt(b:Growth,id:Sku,week:number){
  const plan=b.fieldNotes?.[id]?.plan
  if(!plan||week<plan.week||week>=plan.week+followSpan)return
  return {kind:plan.kind,through:plan.week+followSpan-1}
}
export function followEffect(id:Sku,kind:Follow){
  return kind==='exhibit'?'零售询价 +20%':'零售渠道每周多接 '+extraOutlets(id)+' 批'
}
