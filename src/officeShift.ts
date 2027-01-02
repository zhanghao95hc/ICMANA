import type { Milestone, Sketch } from './breakroom.ts'
import type { Identity, Lead, Town } from './model.ts'
import type { Kind } from './workplace.ts'

export type Shift={
  week:number,stage:Milestone,town:Town,scene:number,
  meeting?:Lead,morning?:Lead,after?:{id:Lead,part:0|1,line?:string},relay?:boolean
  trial?:{by:Lead,task:string,booked:boolean}
  note?:{by:Identity,sketch:Sketch,answered:boolean,parting?:string}
}
const subjects:Record<Sketch,Kind[]>={
  scope:['bench','oven','server'],notes:['board','copier','shelf','drafting'],carton:['copier','shelf','board'],
  wafer:['award','waferLamp','bench','showcase'],tea:['coffee','water','sofa'],train:['signal','board','shelf'],
  tape:['reels','vinyl','radio','bench'],boat:['aquarium','board','telescope'],sprout:['citrus','plant','herbs','flowers'],
  camera:['camera','cinema','board','copier']
}
const dayJob:Record<Milestone,Kind[]>={
  opening:['coffee','water','plant','sofa'],research:['bench','server','board','drafting'],
  shuttle:['award','shelf','bench','copier'],retry:['bench','server','shelf'],rights:['copier','shelf'],
  first:['waferLamp','bench','award','showcase'],test:['oven','bench','signal'],rail:['signal','board','copier'],
  coast:['radio','telescope','lighthouse','greenhouse','board']
}
const interest:Partial<Record<Identity,Kind[]>>={
  shen:['shelf','reels','bench'],xia:['bench','bicycle','water'],lin:['plant','drafting','cyanotype'],
  xu:['vinyl','jukebox','coffee'],su:['flowers','plant','sofa'],du:['copier','shelf'],cheng:['signal','board'],
  chi:['oven','aquarium','lagoon'],gao:['server','bench'],tao:['camera','cinema','coffee']
}
export function activityRank(s:Shift,id:Identity,target:Kind|undefined,trip:number){
  if(!target)return 0
  if(target==='nightFrame'&&(s.morning===id||s.meeting===id)&&trip===1)return 6
  if(s.after?.id===id&&trip===1&&target===(s.after.part?'cinema':'coffee'))return 6
  if(s.relay&&trip===2&&target==='bench'&&(id==='xia'||id==='chi'))return 6
  if(target==='console'&&trip%3===2&&['xia','du','gao','chi'].includes(id))return 4
  const order=s.note?.by===id&&trip===0?subjects[s.note.sketch]:
    s.trial?.by===id&&s.trial.booked&&trip===1?interest[id]:trip===0?dayJob[s.stage]:trip%4===2?interest[id]:undefined
  return order?.includes(target)?5-order.indexOf(target):0
}
const deskWork:Record<Milestone,string[]>={
  opening:['调通前端','搭测试环境','回访客户','整理图层'],
  research:['调整偏置','看回归结果','核对规格','检查走线'],
  shuttle:['签核电路','试跑测试脚本','确认厂期','复核封版图'],
  retry:['补查设计','重跑失败用例','确认补投费','核对版本'],
  rights:['写接口说明','整理测试集','查授权条款','归档图纸'],
  first:['修调样片','核对分档','核对发货单','复核封装图'],
  test:['分析桥振','比对温循数据','汇总送审件','改夹具图'],
  rail:['校验漂移','回听过桥录音','跟进补货','检查托盘'],
  coast:['分辨鸟鸣','看站点电量','排船期','更新海图']
}
const special:Partial<Record<Identity,string>>={chi:'对照封装记录',tao:'剪辑素材',du:'跟催交期',cheng:'处理现场工单',gao:'审图',su:'排值班表'}
export function currentTask(s:Shift,id:Identity){
  if(s.trial?.by===id&&s.trial.booked)return s.trial.task
  return special[id]??deskWork[s.stage][['shen','xia','xu','lin'].indexOf(id)]
}
const glimpse:Record<Sketch,[string,string]>={
  scope:['来看这条线。','记下这一笔了。'],notes:['能借你几分钟吗？','写好了，给你留一份。'],
  carton:['帮我看眼这张单子？','单子收好了。'],wafer:['凑近一点看。','那就这么办。'],
  tea:['过来坐会儿吧？','刚才谢谢你啊。'],train:['听，车又过桥了。','回头一起坐一趟。'],
  tape:['借你一只耳朵？','我把它留着。'],boat:['渡口那边有消息。','海风都吹到这儿了。'],
  sprout:['看窗边，有新发现。','明天再来看看。'],camera:['借个镜头给你看。','这段我留起来。']
}
const exchanges:Record<Milestone,[string,string]>={
  opening:['抽屉的钥匙找到了吗？','在你手里。'],research:['这个角落也跑过了？','刚跑完，等我发你。'],
  shuttle:['厂里来电话了吗？','你今天问第三遍了。'],retry:['新文件在哪儿？','先看带日期那份。'],
  rights:['原稿别丢了。','给你装好啦。'],first:['听说有一批要走了？','先看周末的数。'],
  test:['听出来是哪趟车了？','让我再听一遍。'],rail:['这两张单是一站的？','一南一北，别弄反啦。'],
  coast:['这个录音是几秒？','听完再计时嘛。']
}
const talk:Record<number,[string,string]>={
  0:['窗帘要拉下来吗？','等这缕光过去就好。'],1:['今天的云像什么？','像没切开的晶圆。'],
  2:['你也赶末班车？','一起走，等我存个盘。'],3:['你带伞了没？','门后那把够两个人。'],
  4:['灯亮起来了！','给我留个靠窗的位置。'],5:['看得见江那边吗？','我只看见一层白。'],6:['快看，彩虹！','哪儿？帮我指一下。']
}
export function exchange(s:Shift,turn:number){
  const n=(turn+s.week)%4
  return n===0?exchanges[s.stage]:n===1?talk[s.scene]:n===2&&s.town==='river'?['听，下一班快到了。','今天准点。']:undefined
}
const lastTrain:Record<Lead,[string,string]>={
  shen:['今晚给你留副耳机。','报时声还在耳朵里。'],
  xia:['我带了第二顶头盔。','桥上比这儿凉快。'],
  xu:['到店里再对账？','我把唱针换掉了。'],
  lin:['去花房时慢点走。','手指上还有点泥。'],
  chi:['下班先去拿钥匙。','早上我又数了一次。'],
  tao:['别忘了来领票。','昨晚谁忘关灯啦？']
}
export function aside(s:Shift,id:Identity,turn:number,visits:number){
  if(s.note?.by===id&&visits<2)return glimpse[s.note.sketch][Number(s.note.answered)]
  if(s.meeting===id&&turn%3===1)return lastTrain[s.meeting][0]
  if(s.after?.id===id&&s.after.line&&turn%3===0)return s.after.line
  if(s.relay&&id==='xia'&&turn%4===1)return '测试台留给晚班。'
  if(s.morning===id&&turn%4===3)return lastTrain[s.morning][1]
  if(s.trial?.by===id&&turn%3===0)return s.trial.booked?'今天一起'+s.trial.task+'。':'小样还等着咱俩呢。'
  if(turn%4===2)return s.town==='river'?'桥上的车跑得真快。':
    ['该把百叶窗转一点了。','夕阳照到键盘上了。','对岸的灯还亮着。','听，雨敲在玻璃上。','沿岸都挂起灯了。','雾从水面漫上来了。','雨停了，去开扇窗。'][s.scene]
  return ''
}
