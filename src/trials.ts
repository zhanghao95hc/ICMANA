import type {Action,ActionId,Game,Lead} from './model.ts'
import { campaignWeeks, cast, leads, pct } from './model.ts'
import { calibrated } from './sampleCalibration.ts'
import { onBoard, remaining } from './enterprise.ts'

// Two different working weeks. Both rounds piggyback on ordinary player
// actions, including after handover. The endpoints never require a date.
type Round={title:string,actions:readonly ActionId[]}
type Design={
  name:string,code:string,brief:string,sketch:string,client:string,
  rounds:[Round,Round],first:string,keep:string,send:string,together:string,
  cash:number,spirit:number
}
export const designs:Record<Lead,Design>={
  shen:{
    name:'小声灯',code:'A01',client:'码头夜班室',cash:12,spirit:9,
    brief:'“你觉不觉得，晚上最响的是那声‘嘀’？值班室的对讲机一叫，折叠床上的人就全醒了。”',
    sketch:'把耳机口的信号变成三格暖光。短声只亮一格，持续呼叫才点满。',
    rounds:[
      {title:'取一段底噪',actions:['design','trim','consult','explore']},
      {title:'试亮三格灯',actions:['verify','screen','produce','pitch','visit']}
    ],
    first:'“取到一段好安静的。”她又听了一遍，“有个小问题。最后那下，是你把茶杯轻轻放回桌上。”',
    keep:'杯底碰桌，第一格亮了。沈知微背对着我，把杯子往右挪了一厘米。两盏。再挪。三盏。她笑出了声。',
    send:'夜班室发来一张照片。最亮的那格旁边贴着纸条，写着“有船”。折叠床上露出一双没脱的袜子。',
    together:'她把第一格的名字改成了“你回来了”。'
  },
  xia:{
    name:'慢半拍',code:'V02',client:'白礁攀岩馆',cash:14,spirit:8,
    brief:'“岩馆那台计时器，手往上一拍就停。我拍了五次，它给我算出七条成绩。来，帮我作弊。”',
    sketch:'给掌压开关做去抖。计时只认第一次接触，松手以后才准备下一次。',
    rounds:[
      {title:'抓一次连跳',actions:['verify','screen','fieldTest','consult']},
      {title:'拍停计时器',actions:['review','produce','trim','outing','visit']}
    ],
    first:'“捉到了！啪、啪，隔了八毫秒。你看这小尾巴，跟我小时候跑完步还得往前蹦两步一样。”',
    keep:'夏岚宣布办公室首届原地攀岩赛开始。规则只有一条，谁先离开椅子谁输。第一轮，她笑得滑到了地上。',
    send:'岩馆寄来一张新榜单。垫底的成绩是四分五十二秒，备注“第一次摸到顶”。夏岚拿荧光笔画了颗星。',
    together:'“下班再比一次？输了陪我去吃面。赢了也去。”'
  },
  xu:{
    name:'翻面铃',code:'B03',client:'街角唱片铺',cash:16,spirit:7,
    brief:'“唱片放到最后，针在空槽里兜圈。老板舍不得把客人从沙发上喊醒。做个只提醒他的东西吧。”',
    sketch:'用反射光看唱臂的位置。停在内圈整整两转，再让柜台底下的小铃轻轻响一次。',
    rounds:[
      {title:'量好内圈',actions:['design','layout','trim','order','consult']},
      {title:'去店里试卖',actions:['pitch','outing','visit','survey']}
    ],
    first:'“有首歌最后安静了足足十一秒。”许曼宁把秒表扣在桌上，“差一点，我们就替人家把结尾剪了。”',
    keep:'快下班的时候铃响了。许曼宁把唱片翻了个面，又把那份写了一半的合同翻了个面，邀大家画周末想去的地方。',
    send:'老板问能不能再订一只。许曼宁正要开价，他说，沙发上的老先生想买，睡着了也不耽误听下一面。',
    together:'她在合同背面补了一笔，画的是两张挨在一起的车票。'
  },
  lin:{
    name:'叶背车站',code:'L04',client:'榆巷公交站',cash:11,spirit:10,
    brief:'“站牌上的线路图，下雨天一团黑。我想把铜线走成一片叶子。手指点哪，哪条路就亮起来。”',
    sketch:'把电容触点藏在叶尖，沿叶脉绕回控制器。覆上透明薄片，再试一遍湿手触摸。',
    rounds:[
      {title:'绕开交叉线',actions:['layout','review','produce','consult']},
      {title:'淋一场小雨',actions:['verify','trim','fieldTest','outing','visit']}
    ],
    first:'林听雨把图纸翻到背面。最远的两站在这里挨得很近。“你看，换乘的时候只要过一条马路。”',
    keep:'每次有人晚走，就在叶子上按一下。屏幕那头的站点一颗颗亮起。最后一盏灭了，林听雨才关掉办公室的灯。',
    send:'站务员说，有位阿婆试了整整一上午。原来她想看住在城里不同地方的三个孩子，回家的路在哪儿重合。',
    together:'多出来的那一站没有站名。她拿我的手指按了下去。'
  },
  chi:{
    name:'回温石',code:'P05',client:'栖川玻璃工房',cash:15,spirit:8,
    brief:'“一窑烧完，冷却曲线很好看。可师傅手上都是灰，每次想看记录都要摘手套。能做成一颗小石头吗？”',
    sketch:'给桌上的记录器做一枚磨砂玻璃显示头，用光圈转速表现窑温变化。保留原仪表读数。',
    rounds:[
      {title:'封好透光窗',actions:['review','design','harden','produce','consult']},
      {title:'重放降温曲线',actions:['verify','screen','fieldTest','trim','pitch','visit']}
    ],
    first:'“玻璃底下还有一粒气泡。”池晚晴把它转向灯，“不影响读数。你要是喜欢，我就不磨掉了。”',
    keep:'一段三小时的降温记录放完，最后一点蓝光恰好落进那粒气泡里。她伸出食指，把那颗小小的月亮按住了。',
    send:'工房寄来了回执。纸上有个灰扑扑的大拇指印。池晚晴说，师傅平时签字从来不肯摘那双厚手套。',
    together:'“我偷偷多烧了一粒，等你来挑颜色。”'
  },
  tao:{
    name:'开拍以前',code:'F06',client:'临津社区影社',cash:13,spirit:9,
    brief:'“大家看见红灯就开始说标准答案。我想留一盏倒数灯，开拍前十秒，告诉他们还有时间想一想。”',
    sketch:'让十个柔光点依次熄灭。最后一颗熄灭才发出开拍提示，摄像机仍由拍摄者启动。',
    rounds:[
      {title:'排十个光点',actions:['layout','review','produce','pitch']},
      {title:'找人试镜',actions:['consult','outing','survey','order','visit']}
    ],
    first:'陶映把第一版退了回来。“十秒也太快了。”看完录像才发现，她自己从第八秒就开始抢答。',
    keep:'十颗灯全灭了，还是没人开口。画面里每个人都在等别人先说。陶映把这段无声的相互谦让留作了片头。',
    send:'孩子们拿倒数灯拍了一部短片。片名叫《第九秒》，因为每次到了第九秒，躲在桌子底下的狗就会抢先入镜。',
    together:'镜头转向她自己。最后一秒，她喊了我的名字。'
  }
}

export type Destination='keep'|'send'

// These are memories of a finished choice. The date is derived from delivery,
// so reading a letter or rewinding the following week cannot pay twice.
const replies:Record<Lead,Record<Destination,string>>={
  shen:{
    keep:'“昨晚我在试灯。人都走光了，最左边还一闪一闪。趴下去听了半天，是楼下修鞋师傅在敲钉子。”',
    send:'夜班室的明信片上有一条铅笔画的船。背后只有一行字，“昨晚轮到我睡，头一回睡到交班。”'
  },
  xia:{
    keep:'“我刷新了纪录！零点零四秒。别看我，是猫跳上来踩的，冠军得给它。”',
    send:'“四分五十二秒那位今天又来了。成绩是五分多。她在顶上腾出一只手，给底下的孩子挥了挥。”'
  },
  xu:{
    keep:'“大家画得可真好。合同背面有山、有海、有奶茶店。就财务画了个箭头，指向正面签字栏。”',
    send:'老板寄了张旧纸套。A 面写“上半场欠的觉”，B 面写“醒来正好听这首”。里面夹着两张听歌会的票。'
  },
  lin:{
    keep:'“昨晚有一盏一直没灭。我沿着那条线走到门口……是我自己把伞忘在触点上了。”',
    send:'站务员夹来一幅手绘小地图。三条线汇到一家面馆，旁边写着“周日十一点半，小桌坐四个”。'
  },
  chi:{
    keep:'“早上阳光穿过那粒气泡，把小月亮投到了你的杯子上。八点四十六分，明天你自己看。”',
    send:'师傅带来一颗多烧的玻璃珠，正中间也有一粒气泡。“那头的小家伙我天天看，这个给你们。”'
  },
  tao:{
    keep:'“我找到片头的第一句台词了。你看，十秒一到，你就小声跟我说，‘不用急’。”',
    send:'影社送来首映券，附了一张歪歪扭扭的演员表。第一行是“豆包，四岁，饰自己”。'
  }
}
export function trialReply(g:Game,until=g.week){
  if(until>g.week)return
  const id=leads.find(k=>sampleAt(g,k)?.done?.week===until-1)
  if(!id)return
  const path=sampleAt(g,id)!.path
  return {id,from:path==='keep'?cast[id].name:designs[id].client,note:replies[id][path]}
}
type Step={week:number,by:ActionId}
export type Sample={
  start:number,path:Destination,first?:Step,done?:Step,partner?:true,proof?:{week:number,value:number}
}
export type Trials={active?:Lead,records:Partial<Record<Lead,Sample>>}
export const currentTrial=(g:Game)=>g.trials?.active
export const sampleAt=(g:Game,p:Lead)=>g.trials?.records[p]
export const trialCount=(g:Game)=>leads.filter(p=>sampleAt(g,p)?.done).length
export const stageOfSample=(s?:Sample)=>s?.done?2:s?.first?1:0
export function trialLock(g:Game,id:Lead){
  if(g.phase!=='plan'||!leads.includes(id))return '仅能在办公室安排'
  const s=sampleAt(g,id)
  if(s?.done)return '试作已完成'
  if(!onBoard(g,id))return '需要先在办公室招聘'+cast[id].name
  if(!s?.first&&g.week>=campaignWeeks)return '已不足两个工作周'
  if(!s&&remaining(g)<1)return '开工需要 1 次公司事务'
  return ''
}

export const trialEntry=(id:Lead)=>'结对试作 · '+designs[id].name+'　和'+cast[id].name+'开工 · 事务 1 次'

// Changing the one active sample or where it goes never recharges its setup cost.
export function chooseTrial(g:Game,id:Lead,path:Destination):Game {
  if(trialLock(g,id)||(path!=='keep'&&path!=='send'))return g
  const prior=sampleAt(g,id)
  if(currentTrial(g)===id&&prior?.path===path)return g
  const records={...g.trials?.records,[id]:{...(prior??{start:g.week}),path}}
  const next={...g,trials:{active:id,records}}
  if(!prior){
    next.company={...g.company,spent:g.company.spent+1}
    next.entries=[...g.entries,trialEntry(id)]
  }
  return next
}
// An optional personal inscription. No currency, bond, transaction or
// advancement is attached to experimenting with the controls.
export function stampSample(g:Game,id:Lead,value:number):Game{
  const s=sampleAt(g,id)
  if(!s||currentTrial(g)!==id||s.proof||trialLock(g,id)||!calibrated(id,value))return g
  const record={...s,proof:{week:g.week,value}}
  return {...g,trials:{active:id,records:{...g.trials!.records,[id]:record}}}
}

export function pauseTrial(g:Game):Game{
  if(g.phase!=='plan'||!g.trials?.active)return g
  return {...g,trials:{records:g.trials.records}}
}
export function matchesRound(id:Lead,index:0|1,action:Action){
  const pair=['visit','explore','survey'].includes(action.id)
  return designs[id].rounds[index].actions.includes(action.id)&&(pair?action.person===id:action.person===undefined)
}
export function trialOptions(g:Game,id:Lead,index:0|1):Action[]{
  return designs[id].rounds[index].actions.flatMap((k):Action[]=>{
    if(['visit','survey','explore'].includes(k)){
      if(k==='survey'&&(g.week<=12||g.week>22)||k==='explore'&&g.week>12)return []
      return [{id:k,person:id}]
    }
    if(['verify','design','layout','review'].includes(k)&&g.tapeWeek||
      ['order','produce','screen','trim'].includes(k)&&!g.tapeWeek||
      ['fieldTest','harden'].includes(k)&&(g.week<=12||g.week>22))return []
    return [{id:k}]
  })
}
export function trialProgress(g:Game,plan=g.plan){
  const id=currentTrial(g)
  if(!id||!onBoard(g,id))return
  const s=sampleAt(g,id)
  if(!s||s.done||s.first?.week===g.week||!s.first&&g.week===campaignWeeks)return
  const finish=!!s.first
  const task=plan.find(a=>matchesRound(id,finish?1:0,a))
  if(!task)return
  const d=designs[id],send=s.path==='send'
  return {id,by:task.id,finish,path:s.path,cash:finish&&send?d.cash:0,
    spirit:finish&&!send?d.spirit:0,rep:finish&&send?2:0,bond:finish?(send?2:5):0}
}
export function sampleAtWeek(g:Game,week:number){
  return leads.find(id=>{
    const s=sampleAt(g,id)
    return s?.first?.week===week||s?.done?.week===week
  })
}

// Called on the isolated preview and the real week-end job, after dispatch.
// A first test and a delivery can never happen on the same Friday.
export function settleTrial(g:Game){
  const q=trialProgress(g)
  if(!q)return
  const s=sampleAt(g,q.id)!,d=designs[q.id],step={week:g.week,by:q.by}
  if(!q.finish){
    s.first=step
    g.entries.push('结对试作 · '+d.name+'　首测完成，下周可做「'+d.rounds[1].title+'」')
    return
  }
  s.done=step
  if(g.partner===q.id)s.partner=true
  delete g.trials!.active
  const b=pct(g.bond[q.id]+q.bond)-g.bond[q.id]
  const m=pct(g.morale+q.spirit)-g.morale
  const r=pct(g.rep+q.rep)-g.rep
  g.bond[q.id]+=b
  g.morale+=m
  g.rep+=r
  g.cash+=q.cash
  const destination=q.path==='send'?d.client+' +'+q.cash+' 万':'留在办公室'
  g.entries.push('结对试作 · '+d.name+'　'+[destination,m?'士气 +'+m:'',r?'口碑 +'+r:'',b?cast[q.id].name+' +'+b:''].filter(Boolean).join(' · '))
}
