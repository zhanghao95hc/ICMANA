import {business,catalogue,departments,turn,weeksKept} from './venture.ts'
import type {Close,Crew,Dept,Growth,LineResult,Project,Sku} from './venture.ts'
import type {Game} from './model.ts'

export const requests={
  design:{dept:'rd',effect:'设计最多 +5 点',fee:2},
  verify:{dept:'qa',effect:'验证最多 +5 点',fee:1},
  speed:{dept:'fab',effect:'临时产能 +3 批，仍受排产限制',fee:2},
  route:{dept:'sales',effect:'零售渠道 +5 批',fee:2},
  sample:{dept:'sales',effect:'试用引流至多 4 批，附 2 批临时渠道',fee:2},
  keep:{dept:'qa',effect:'实际出货后客户信任最多 +5',fee:1},
  reuse:{dept:'fab',effect:'每生产 4 批省料 1 万，最多 4 万',fee:0}
} as const
export type Intervention=keyof typeof requests
type Dispatch=[action:Intervention,title:string,feedback:string]
type Which='lab'|'backlog'|'full'|'orders'|'local'|'regular'
type Ring={code:string,when:Which,title:string,body:string,who:Dept,picks:[Dispatch,Dispatch]}
function ring(code:string,when:Which,who:Dept,title:string,body:string,a:Dispatch,b:Dispatch):Ring{
  return {code,when,who,title,body,picks:[a,b]}
}
export const rings=[
  ring('jumper','lab','rd','蓝线接到哪儿','白板上有人用蓝线画了一条近路。老周拿着空板站在那儿，想知道今天先改图，还是先看波形。',
    ['design','沿蓝线做一版草图','白板没擦。老周在新画的线旁边画了一辆抄近道的小自行车。'],
    ['verify','借一套仪器跑对照','仪器回去时多了张便签，上面写着两种接法的区别。']),
  ring('dawn','lab','qa','清晨六点的台位','隔壁学校空出一个清晨的台位，学生们想换一次看工程师上板的机会。带哪一组去？',
    ['verify','让验证组演示怎么找误差','演示的人忘了关话筒。台下也跟着他一起小声地数拍子。'],
    ['design','给研发组搭个快速原型','第一声提示音响起来，前排三个人都在鼓掌。']),
  ring('margin','lab','rd','页边的小字','样片说明有人在页边写了句「这里也许能省一个口」。本班只够试一件事，图纸和用例都摊在桌上。',
    ['design','把接口重新排一次','缩过的那一角空出一小块，够签两个人的名字。'],
    ['verify','按最差情况多查一轮','最后一组用例停在了绿灯。值班的人把旁边的问号圈起来，留给下次。']),
  ring('ferry','backlog','fab','夜班渡口','客户的车还停在堤边。司机推开窗问，赶末班船能装满吗？要是缺货，给沿线店里捎句话吧。',
    ['speed','借用临时分选台','多装上的那几箱刚好赶上末班船。车灯冲我们闪了两下。'],
    ['keep','请质检员附上实发清单和复检单','司机到第一家店就打了个电话。店长说有了清单，今晚能少白等好几个人。']),
  ring('tickets','backlog','sales','排队的纸条','店员把昨天没拿到货的号码写在纸条上。最后一个人已经来过两次了，要给他一个准信。',
    ['route','临时加开一个取货点','号码纸换成了取货小票，最后一位客人还帮忙收了路牌。'],
    ['keep','请验证组给到货批次出说明','来问进度的客人把报告看了两遍，说这回拿回家就知道怎么装了。']),
  ring('spool','backlog','fab','窄一号的卷盘','供应商拿来两种卷盘。窄的可以沿用旧治具，宽的可以交给隔壁空出来的那台机器。只能借到今晚。',
    ['reuse','沿用治具，收回短料','旧治具合上时一声脆响。仓库把省下的材料单独记了一笔。'],
    ['speed','用空机分一批货','试过空机以后，师傅把两种卷盘各留了一只，给新人看尺寸。']),
  ring('dry','full','qa','架子上的日历','最里面那摞货旁边压着一张老日历。店里想办一场拆机体验，验证组想做一场开箱检查。',
    ['sample','让门店试用现成的货','体验台上那台旧机器又开了机。店员补写了一张订货单。'],
    ['keep','随货附上开箱记录','收到货的店长拍了个开箱视频，隔着屏幕跟我们说了声放心。']),
  ring('room','full','sales','空橱窗只剩一天','街角店铺要重新装修，明天拆橱窗。今晚想借玻璃柜做最后一次陈列，或者把它当作临时自提点。',
    ['route','借柜台做自提','新店招没挂上去，老柜台先完成了最后一次交货。'],
    ['sample','点亮最后一晚的橱窗','路过的客人拉着朋友折回来，指着玻璃后面那块小板。']),
  ring('pallet','full','fab','托盘归谁','回程车能替我们带一摞旧托盘，或者把演示用的机器送到商场。后备厢只能塞下一种。',
    ['sample','先把演示机送过去','周末的照片里，机器旁边围了一圈人。店员把空纸箱垫高了两层。'],
    ['reuse','把旧托盘带回来再用','边角几处磕碰都磨平了。托盘又在新线上走了一圈。']),
  ring('samplebox','orders','qa','签收前的十分钟','采购员把封条留在桌上。他说最在意的是第一批到货，随箱的文件和发货时间都有人在等。',
    ['keep','补一张批次追溯卡','采购员把小卡装进透明夹，挂到装配线上。'],
    ['speed','借一组人提前装车','装完货，司机说第一次赶上了桥头那家还没收摊的面铺。']),
  ring('crate','orders','fab','两层木箱','木箱的隔层能拆，按现有订单重排就能少用填充料。司机也说，隔板腾出来还能带着门店的货走。',
    ['reuse','按批号重排装箱','回收来的隔板一块没少，连上头的粉笔字都还在。'],
    ['route','给零售留一排箱位','跟车员在最后一格画了个小房子，提醒自己下班前交到店里。']),
  ring('promise','orders','sales','客户名单的背面','签过字的订单背后还写着三个小店名。客户愿意当引荐人，或者让我们跟车做一次验收。',
    ['sample','去和三家小店谈谈','其中一家店留了我们试机，那天的打烊时间推迟了半小时。'],
    ['keep','一起去现场验收','客户把那张名单翻了个面，郑重地补了一枚验收章。']),
  ring('drum','local','fab','新机器的声音','昨晚收工，园区师傅在机器边上站了好一会儿。他说已经听得出哪一拍可以少走一趟。',
    ['reuse','照师傅的节拍回收余料','旧料斗空得比以往慢了半截，师傅那双耳朵真灵。'],
    ['speed','把空出来的工位借一班','试车结束，机器旁边多了一把写着「借调」的折叠椅。']),
  ring('openhouse','local','sales','隔窗参观','最后一批参观者隔着玻璃看了半小时，还没见够。有人想下单，也有人想知道这些机器怎样判定合格。',
    ['sample','摆一张登记台','登记表不够用了，前台把公司信纸翻了个面。'],
    ['keep','把质检记录印在随箱卡上','收到卡片的客人找到了那条线，拍下机器寄给我们。']),
  ring('return','local','qa','园区的返程车','设备工程师开了一辆空车过来。回程时他能给沿线门店送点货，也能捎走一批可复用夹具。',
    ['route','替附近门店送一程','门店的签收单塞满了遮阳板后面的夹层。'],
    ['reuse','送夹具回厂整修','整修过的夹具排在架子上，尖端全朝一个方向。']),
  ring('window','regular','sales','三十厘米的货架','柜台边上给我们留出一小截货架。小归小，离收银台最近，怎么用都能看见。',
    ['sample','摆一台可以上手的样机','样机上的保护膜贴歪了三次。店员说总有人迫不及待想试。'],
    ['route','加一个预订取货格','小格子在柜台上忙了一整天，每次打开都是一个新名字。']),
  ring('label','regular','qa','背胶上的日期','条码机最后一卷标签还够用一个班。背面印的是上个月，正面干干净净。留给谁？',
    ['keep','质检员签名随箱寄出','电话那头的人照着标签，念对了质检员的名字。'],
    ['reuse','给生产余料重新编组','剩下的尾料第一次有了自己的货号。']),
  ring('alarm','regular','fab','提前响的铃','墙上的铃快了十分钟。临时借用的设备还没收回去，商场的体验活动也还没结束。',
    ['speed','把临时台位用到交班','关机铃又响了一次。这次最后一盘也赶上了。'],
    ['sample','请店员再演示一轮','收场时还有人拿着预约条，想给另一个人也留一台。'])
]
export type RingChoice={code:string,id:Sku,week:number,pick:0|1}
export type CallRecord=RingChoice&{amount:number,fee:number}
export const ringOf=(choice:RingChoice)=>rings.find(item=>item.code===choice.code)!
export const requestOf=(d:RingChoice)=>ringOf(d).picks[d.pick][0]
function kindOf(line:LineResult):Which{
  if(!line.edition)return 'lab'
  if(line.cell)return 'local'
  if(line.supply||line.spot)return 'orders'
  if(line.stock>=Math.ceil(catalogue[line.id].volume/3))return 'full'
  if(line.sold<line.demand)return 'backlog'
  return 'regular'
}
// Windows are two to six weeks apart. The eligible SKU, text and choices
// are all drawn from yesterday's closed books, including on a reloaded Monday.
export function incoming(seed:number,w:number,last?:Close){
  if(!last||last.week!==w-1||w<4)return
  const group=Math.floor((w-4)/4)
  const draw=(seed+Math.imul(group+1,2654435761))>>>0
  if(w!==4+4*group+((draw>>>12)%3))return
  const candidates=last.lines.filter(l=>l.cap>0||!l.edition&&l.cost>0)
  if(!candidates.length)return
  const line=candidates[draw%candidates.length]
  const which=kindOf(line),pool=rings.filter(r=>r.when===which)
  const ring=pool[((seed>>>8)+group)%pool.length]
  return {week:w,id:line.id,ring,line}
}
export function shiftCall(g:Game,b=business(g)){
  const w=turn(g)
  const current=incoming(g.daybook?.seed??0,w,b.history.at(-1))
  if(!current)return
  const p=b.projects.find(p=>p.id===current.id)
  if(!p||p.started>=w||p.shelved||current.ring.when==='lab'&&p.edition)return
  return {...current,p}
}
export function rationale(d:Dispatch){
  const r=requests[d[0]]
  return departments[r.dept].name+'组 · '+r.effect+(r.fee?' · 生效花 '+r.fee+' 万':' · 免费')
}
export function shiftBonus(b:Growth,p:Project,power:Crew,w:number){
  const d=b.onCall
  if(!d||d.week!==w||d.id!==p.id||p.paused)return
  const action=requestOf(d)
  if(!power[requests[action].dept])return
  return action
}
export function recordCall(b:Growth,p:Project,action:Intervention|undefined,amount:number,w:number){
  const d=b.onCall
  if(d&&d.id===p.id&&d.week===w)return {...d,amount:action?amount:0,fee:action&&amount?requests[action].fee:0}
}
export function shiftResult(d:CallRecord){
  const labels={design:'设计 +',verify:'验证 +',route:'门店多售 ',speed:'增产 ',sample:'试用多售 ',reuse:'省料 ',keep:'客户信任 +'}
  const k=requestOf(d)
  return !d.amount?'未起效 · 未计费':labels[k]+d.amount+(['sample','route','speed'].includes(k)?' 批':k==='reuse'?' 万':'')+(d.fee?' · 费用 '+d.fee+' 万':'')
}

export function validCalls(g:Game,b:Growth){
  const seed=g.daybook?.seed??0
  if(b.onCall!==undefined){
    const d=b.onCall,call=shiftCall(g,b)
    if(!d||typeof d!=='object'||'fee' in d||'amount' in d||!call||call.week!==d.week||call.id!==d.id||call.ring.code!==d.code||d.pick!==0&&d.pick!==1)return false
  }
  for(const [i,r] of b.history.entries()){
    const rows=r.lines.filter(l=>l.duty!==undefined)
    if(!rows.length)continue
    if(rows.length>1||!i&&b.history.length<weeksKept)return false
    const row=rows[0],d=row.duty!
    if(!d||d.id!==row.id||d.week!==r.week||d.pick!==0&&d.pick!==1||!ringOf(d)||
      !Number.isSafeInteger(d.amount)||d.amount<0||d.week<4)return false
    // The oldest retained closing may have lost its predecessor.
    if(i){
      const c=incoming(seed,r.week,b.history[i-1])
      if(c?.id!==row.id||c.ring.code!==d.code)return false
    }
    const k=requestOf(d)
    if((ringOf(d).when==='lab')!==!row.edition)return false
    if(d.fee!==(d.amount?requests[k].fee:0)||d.fee>row.cost||d.amount>5)return false
    if(k==='speed'&&d.amount>Math.min(3,row.made-(row.cell?.made??0))||k==='sample'&&d.amount>Math.min(4,row.sold)||
      k==='reuse'&&d.amount>Math.min(4,Math.floor(row.made/4))||
      k==='route'&&d.amount>row.sold||k==='keep'&&d.amount>0&&!row.sold)return false
  }
  return true
}
