import type { Game, Artwork } from './model.ts'
import { has, pct } from './model.ts'
import { allClips, tunedCount } from './coast.ts'
import { allStaff, condition, stateOf } from './workplace.ts'
import { dueWeek, remaining } from './enterprise.ts'
import { availablePlan } from './rules.ts'

// Each client owns a window. Only one of the two offers can be signed.
// Check only at the agreed deadline so a player can safely try another layout.
const metrics={
  design:['电路设计','%',(g:Game)=>g.design],
  layout:['版图实现','%',(g:Game)=>g.layout],
  verify:['验证覆盖','%',(g:Game)=>g.verify],
  boards:['接通电路','关',(g:Game)=>[0,1,2].filter(i=>has(g,'board'+i)).length],
  clues:['调查线索','条',(g:Game)=>g.clues.length],
  brand:['品牌知名度','',(g:Game)=>g.company.brand],
  morale:['团队士气','',(g:Game)=>g.morale],
  focus:['专注达 78','人',(g:Game)=>allStaff(g.company).filter(k=>condition(g.company,k).focus>=78).length],
  mood:['心情达 70','人',(g:Game)=>allStaff(g.company).filter(k=>stateOf(g.company,k)>=70).length],
  rep:['公司口碑','',(g:Game)=>g.rep],
  yield:['量产良率','%',(g:Game)=>g.yield],
  shipped:['累计外售','批',(g:Game)=>g.shipped],
  orders:['在手或已交付','批',(g:Game)=>g.orders+g.shipped],
  visits:['栖川踏查','处',(g:Game)=>g.company.heard.length],
  synced:['完成校时','次',(g:Game)=>+has(g,'synced')],
  quality:['可靠认证','%',(g:Game)=>g.company.quality],
  clips:['有效录音','段',(g:Game)=>allClips(g)],
  stations:['监测站','站',(g:Game)=>g.isles?.stations.length??0],
  reception:['完成调谐','站',(g:Game)=>tunedCount(g)],
  tape:['找回旧磁带','次',(g:Game)=>+has(g,'oldTape')],
  releases:['本项目已签约宣发','次',(g:Game)=>g.company.media.filter(m=>m.orders!==undefined&&dueWeek(m)>=(g.week>22?23:g.week>12?13:1)).length]
} as const
type Check=[keyof typeof metrics,number]
type Offer={name:string,client:string,art:Artwork,text:string,checks:Check[],cost:number,pay:number,rep:number,replies:[string,string]}
type Window={start:number,end:number,choices:[Offer,Offer]}
const offer=(name:string,client:string,art:Artwork,text:string,checks:Check[],cost:number,pay:number,rep:number,replies:Offer['replies']):Offer=>({name,client,art,text,checks,cost,pay,rep,replies})
export const jobs:Window[]=[
  {start:1,end:3,choices:[
    offer('一台不会吵醒人的钟','榆巷电子铺','chip','修表的师傅想要一块安静的试验板。他会把波形贴在柜台上，旁边摆着几十只闹钟。',[['design',55],['verify',35]],6,24,3,[
      '装好以后，我把钟搁在小外孙枕头边。他睡了个整觉。倒是我，起来看了它六回。',
      '明天要交货，先给客人换上旧机芯了。柜台最左边那只钟我给你们留着。'
    ]),
    offer('放学以后的实验课','七号码头小学','city','把两处线索带回教室，再接通一块演示板。小朋友在等下一声奇怪的杂音。',[['clues',2],['boards',1]],3,16,10,[
      '最后一排那个总打瞌睡的孩子追了我半条街，问下周能不能把收音机也拆了。',
      '上课铃响了，板子还没接好。我们去码头数了数船，孩子们把问题写在黑板上了。'
    ])
  ]},
  {start:4,end:6,choices:[
    offer('可借阅的样片','临津理工学院','annex','实验课还缺一份版图和两道布线习题。老师答应把解题最认真的学生推荐来实习。',[['layout',70],['boards',2]],7,29,5,[
      '演示板借出去第六回了。借还簿上那位同学把名字写小了一半，怕以后不够填。',
      '这周的实验改成画图。图纸交上来时，有个学生特意空出一角，想贴上你们的板子。'
    ]),
    offer('周五不开会','港城周刊','garden','记者要来观察一个下午的研发生活。想请两位专心做事的同事分享工位布置。',[['focus',2],['morale',70]],4,20,9,[
      '版面发你们了。摄影师最喜欢那张背影，十几分钟过去，他桌边的茶一点也没动。',
      '截稿前只拍到几只空椅子。这期先登港口的夜班。下次我早点约，你们也歇一歇。'
    ])
  ]},
  {start:7,end:9,choices:[
    offer('把温度调到最低','白礁晶圆厂','chamber','这座温箱天亮就要运走。替他们在窗口期内交一批能经住温差的样片。',[['verify',90],['yield',72]],10,39,6,[
      '天刚亮就封箱了。最后一份数据是戴着棉手套签的，字难看了点，全都合格。',
      '温箱随早班车运走了。少了低温记录，这批货只能等下一轮抽检。'
    ]),
    offer('夜航短片','港口电影院','studio','影片开场前有三十秒空档。放点大家听得懂的东西，最好能让人顺手记住弦光。',[['brand',20],['releases',2]],5,27,11,[
      '灯亮了还有人坐着。散场时，一个姑娘来问，片子里那家公司还要不要实习生。',
      '今晚的场次已经排满。开场前那三十秒，我们先放了本地小吃街的广告。'
    ])
  ]},
  {start:10,end:12,choices:[
    offer('丰水期前的加急单','南屿观测站','city','第一次涨潮之前，沿岸所有监测箱要换一轮新板子。客户愿意为稳定的批次加钱。',[['shipped',115],['yield',90]],12,52,9,[
      '水涨到红线那天我在上游。岸边一排灯从远到近挨个亮起来，正好赶上。',
      '河滩已经淹了。最后两台监测箱只好先沿用旧板，等退水再开盖。'
    ]),
    offer('最后一张集体照','临津工会','garden','为实验室拍一张没人打哈欠的集体照。请在交片前给大家留点喘息的时间。',[['mood',2],['morale',82]],5,23,8,[
      '照片洗出来了。原来大家都在笑，只有最右边那位正在努力忍住一个哈欠。',
      '合照没赶上印刷。这期留了一页空白，给值班的人写几句想对家里说的话。'
    ])
  ]},
  {start:13,end:15,choices:[
    offer('桥下的第一班车','沿江测绘队','bridge','赶在汛期前校好两台记录仪。师傅站在桥洞下等你的手势。',[['visits',2],['synced',1]],7,32,8,[
      '第一班车过桥时，我和对岸的小伙子同时按了表。挂电话前，我们还同时说了声好。',
      '车过桥了，两份记录没法拼在一起。我们先把今天的时刻表夹在日志里。'
    ]),
    offer('一节不载客的车厢','栖川车务段','train','空车运料的机会只有一次。订单数算上已经交付的部分。',[['orders',115],['shipped',55]],12,43,6,[
      '返程的车很轻。那只装样片的木箱留下来给站里的老猫做了窝。',
      '加挂的那一节车厢已经摘了。剩下的货，等线路恢复后再排班吧。'
    ])
  ]},
  {start:16,end:18,choices:[
    offer('温差二十度','桥头试验站','fieldlab','南北两端记录到的温度竟然相差二十度。请交一份完整的可靠性凭证。',[['quality',90],['yield',90]],13,42,7,[
      '两组曲线叠上了。北端的同事说想来南岸看看，究竟是什么样的太阳。',
      '签字那格我还留空。冷端和热端缺一份合格记录，谁都不敢让设备上桥。'
    ]),
    offer('江边的长桌','联合工作室','loft','两家公司准备分享一间工作室，想先看一看你们怎么让同事各自找到状态。',[['focus',3],['mood',2]],6,27,12,[
      '两个部门在长桌前吃了顿午饭。饭后谁也没搬回去，连插线板都从楼上拿下来了。',
      '有人嫌吵，有人嫌远。我们暂时把长桌拆成两张，下回去你们那儿再量量座距。'
    ])
  ]},
  {start:19,end:22,choices:[
    offer('灯火试运行','沿江三市联席会','qichuan','河上亮灯那天，三座城同时打开展示屏。每一块都得有自己的传感器。',[['shipped',230],['quality',95]],18,66,9,[
      '亮灯那晚，江对岸有人拿手电筒跟着一闪一闪。我也朝他晃了两下。',
      '三座城约好同时亮灯，缺一处都不成。联席会把首映推到汛期后了。'
    ]),
    offer('最后一趟巡展','铁路博物馆','premiere','巡展的终点设在一间旧候车厅。退休职工想看看这些年铁路有了哪些变化。',[['releases',3],['brand',40]],10,38,13,[
      '把一把旧检票钳摆在展台旁，老站长过来给每个人的参观券都打了个孔。',
      '候车厅交回车站了。借来的展柜已经打包，巡展海报倒是有位老职工想留下。'
    ])
  ]},
  {start:23,end:25,choices:[
    offer('芦花的耳朵','折青湿地站','marsh','第一阵强风前，至少让三路拾音器上线。两路需要滤掉风噪。',[['stations',3],['reception',2]],8,34,8,[
      '收到了。把风声滤掉以后，第三秒有个轻快的啄击声，是春天挂的巢箱住进了新客人。',
      '风把芦苇压倒一大片。录音里全是沙沙声，这一栏我先填了待复查。'
    ]),
    offer('渔船回声计','燕尾港船队','beacon','船队要在出发前领走一百批用于船舱的芯片。建站留货请先分开。',[['shipped',100],['yield',88]],12,45,6,[
      '临出海，船长把手表贴在舱壁上试了一下。隔壁舱的人听清楚了，正好慢了两秒。',
      '船队随早潮出港了。没装上新板的几条船留在近岸，等下回补齐再一道走。'
    ])
  ]},
  {start:26,end:28,choices:[
    offer('雨夜接力','长风屿值班室','squall','暴雨第二夜要汇总四个点的记录。记得检查电池，有些站一整天都晒不到太阳。',[['stations',4],['clips',78]],10,39,9,[
      '停电那十几分钟，我靠四条还在往前走的波形看时间。谢谢你们让它们撑到了天亮。',
      '值班簿上有几格空着。今晚听到的声音我拿铅笔记下来了，原始资料还是缺了一段。'
    ]),
    offer('孤岛不孤单','海岛客运站','train','风浪要持续两天。旅客想知道返航时间，船员想知道谁还能替一班夜岗。',[['releases',2],['morale',80]],5,27,8,[
      '昨晚最后一班船没开。广播里有人念完了你们的消息，候船室里终于有人睡着了。',
      '消息到得晚，旅客已经转去学校的礼堂过夜。值班的大伙儿也该轮换一下了。'
    ])
  ]},
  {start:29,end:32,choices:[
    offer('失而复得的清晨','折青岛小学','homeward','让孩子们再听一次四点十七分的声音，连同今年回来过的鸟，一起寄到新校舍。',[['tape',1],['clips',155]],12,46,15,[
      '孩子们举手说，四点十七分那个咳嗽的人，他们认识。放学后全班跑去给他送了盒梨膏糖。',
      '新校舍今天揭牌，播放清单里缺了最后一首。孩子们商量好，明年春天自己去录。'
    ]),
    offer('远海长单','双拱联合船厂','workshop','造船的师傅把下一年的订单也搬来了。要求全线铺开后仍有足够的外售批次。',[['stations',6],['shipped',275]],24,88,12,[
      '第一箱装在领航船上。老师傅拿油漆在箱盖画了六颗星，和你们海图上的位置一模一样。',
      '船坞要关闸了。排产表上还缺几行数字，我们只好把明年的这批船拆开下单。'
    ])
  ]}
]
export type Agreement={period:number,choice:0|1,week:number,result?:'paid'|'missed',measurements?:number[]}
export function clientReply(a:Agreement){
  const offer=jobs[a.period].choices[a.choice]
  return a.result?offer.replies[a.result==='paid'?0:1]:''
}
export const windowAt=(g:Game)=>jobs.findIndex(j=>g.week>=j.start&&g.week<=j.end)
export const signedJob=(g:Game)=>g.agreements?.find(d=>d.period===windowAt(g))
export const finishedJobs=(g:Game)=>g.agreements?.filter(a=>a.result==='paid').length??0
export const requirementsFor=(g:Game,d:Offer,record?:Agreement)=>d.checks.map(([key,target],i)=>{
  const [name,unit,measure]=metrics[key]
  const value=record?.measurements?.[i]??measure(g)
  return {name,unit,value,target,ready:value>=target}
})
export function agreementLock(g:Game,p:number,k:0|1){
  const w=jobs[p]
  if(g.phase!=='plan'||!w||p!==windowAt(g)||(k!==0&&k!==1))return '不在本期'
  if(signedJob(g))return '本期已经签约'
  if(remaining(g)<1)return '本周事务已满'
  const cash=g.cash-w.choices[k].cost
  if(cash<0)return '资金不足'
  if(availablePlan({...g,cash}).length!==g.plan.length)return '请先调整日程'
  return ''
}
export function signAgreement(g:Game,period:number,choice:0|1):Game{
  if(agreementLock(g,period,choice))return g
  const n=structuredClone(g)
  const d=jobs[period].choices[choice]
  n.cash-=d.cost
  n.company.spent++
  n.agreements=[...n.agreements??[],{week:n.week,period,choice}]
  n.entries.push('新委托 · '+d.name+'　准备费 '+d.cost+' 万 · 第 '+jobs[period].end+' 周验收')
  return n
}
export function settleJob(g:Game){
  const a=signedJob(g)
  if(!a||a.result)return
  const period=jobs[a.period]
  if(g.week!==period.end)return
  const d=period.choices[a.choice]
  const checks=requirementsFor(g,d)
  const met=checks.every(c=>c.ready)
  a.measurements=checks.map(c=>c.value)
  a.result=met?'paid':'missed'
  const delta=pct(g.rep+(met?d.rep:-4))-g.rep
  g.rep+=delta
  if(met)g.cash+=d.pay
  g.entries.push((met?'委托完成':'委托逾期')+' · '+d.name+'　'+(met?'到账 '+d.pay+' 万':checks.filter(c=>!c.ready).map(c=>c.name+' '+c.value+'/'+c.target).join('、'))+' · 口碑 '+(delta>0?'+':'')+delta)
}
export function validAgreements(list:unknown,week:number,settled:boolean){
  if(list===undefined)return true
  if(!Array.isArray(list)||list.length>jobs.length)return false
  let last=-1
  for(const a of list){
    if(!a||!Number.isInteger(a.period)||a.period<=last||!jobs[a.period]||(a.choice!==0&&a.choice!==1))return false
    const w=jobs[a.period]
    if(!Number.isInteger(a.week)||a.week<w.start||a.week>Math.min(week,w.end))return false
    if(a.result===undefined){
      if(a.measurements!==undefined||week>w.end||settled&&week===w.end)return false
    }else{
      if(week<w.end||!Array.isArray(a.measurements)||a.measurements.length!==w.choices[a.choice as 0|1].checks.length||
        a.measurements.some((n:number)=>!Number.isSafeInteger(n)||n<0||n>1e7))return false
      const met=w.choices[a.choice as 0|1].checks.every(([,t],i)=>a.measurements[i]>=t)
      if(a.result!==(met?'paid':'missed'))return false
    }
    last=a.period
  }
  return true
}
