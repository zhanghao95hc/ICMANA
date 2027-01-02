import {storySeed} from './model.ts'
import type {Action,ActionId,Game} from './model.ts'
import {remaining} from './enterprise.ts'

// Two-week windows. Pick once per window from an independent, seeded
// rotation for each product. No draws are consumed by previews or reloads.
const starts=[3,6,9,11,14,17,20,23,26,29,31]
const tracks={
  circuit:['design','layout','review','trim','consult'],
  bench:['verify','screen','fieldTest','review','consult'],
  line:['produce','trim','pilotRun','harden'],
  street:['consult','pitch','explore','survey'],
  sample:['produce','verify','screen','consult'],
  field:['survey','fieldTest','pilotRun','pitch','order']
} satisfies Record<string,ActionId[]>
export type Track=keyof typeof tracks
export const trackTitle:Record<Track,string>={circuit:'电路',bench:'复核',line:'产线',street:'走访',sample:'样本',field:'现场'}
type Case={client:string,title:string,need:string,pair:[Track,Track],reply:string,loan:string,cut:string}
const event=(client:string,title:string,need:string,a:Track,b:Track,reply:string,loan:string,cut:string):Case=>({client,title,need,pair:[a,b],reply,loan,cut})
const pools:Case[][]=[
  [
    event('江堤车铺','只亮一下的尾灯','车架在石板路上颠一下，尾灯就误以为人在急刹车。师傅想借台位，顺便听听你们的办法。','circuit','bench','试车的小伙特意绕了两圈石板路。后车终于没再按喇叭。','师傅找出了松动的焊脚，给你留了两枚反光贴。','石板路上，一辆单车驮着红色的尾灯，一溜烟钻进晚霞里。'),
    event('渡口茶摊','空壶的水声','茶摊的自动壶把汽笛当成沸水声。第一班船一靠岸，整排热水壶就跳闸。','bench','street','船照常鸣笛。老板这回有空问我，茶叶要浓一点还是淡一点。','老板用台上的小喇叭录了七次汽笛，还给大家泡了茶。','一排水壶冒着白汽，汽笛响了，老板稳稳地冲了两杯茶。'),
    event('小剧院','掌声的尾巴','散场灯响应太快，把安可前那一小段安静也算成了结束。剧务带来一袋旧拾音板。','circuit','sample','今晚观众踩了三次地板，灯一直等到谢幕才亮。','剧务带回了干净的底噪样本，送来两张后排票。','台上熄了灯。黑暗里，前排有两只手还在鼓掌。'),
    event('夜班食堂','糊掉的第一张票','开机的第一张小票总发黑。阿姨每天比别人早来十分钟，先给自己打一份空单。','street','circuit','今天第一张票是碗面。她把那张空单贴在墙上，写了退休。','阿姨带着测完的电源板走了，台面多了一袋烤红薯。','一张热乎乎的小票从机器里钻出来。两碗面，多加一个蛋。'),
    event('近岸救援站','没有人按的铃','两只进了潮气的呼叫器，放在同一个充电架上会一起响。值班员想重做一次对照。','sample','bench','值班员在桌上喷了一圈水雾。两只铃都等到他按下去才响。','两块板的波形装进了防水袋，明早随船回站。','值班员带着两只小铃铛，对着镜头做了个「嘘」的手势。')
  ],[
    event('栖川工务段','第三节车厢','桥头计数器总漏掉第三节车厢。师傅在同一位置录了空车和重车的震动。','field','line','报数一直到十二。老师傅举起两只手，又朝我们眨了两下眼睛。','工务段带回了两条对齐的波形。','火车过桥。数到第三节时，有人从窗口朝我们挥了挥手。'),
    event('桥下书亭','一页纸的重量','售报箱每逢货车过桥就少算一份。老板把本周的报纸捆成了七个砝码。','bench','street','货运列车过去了。计数器上的七，稳稳地亮在雨棚下。','借用台位的人把报纸叠得整整齐齐，留了份晚报。','一只麻雀跳上刚送到的晚报，计数器上的七一动没动。'),
    event('栖川车场','冻住的早班','夜里降温，第一辆出库的车读不到检修卡。库管拿保温桶给卡片暖了一路。','line','sample','清晨五点，第一张卡就亮了绿灯。保温桶终于又装回了粥。','库管拍走了冷启动曲线，保温桶也收回了包里。','晨雾里，第一辆车亮起了车灯。司机把粥吹凉，喝了一大口。'),
    event('旧站广播室','半句站名','站台喇叭开得太慢，总把「栖川」念成「川」。播音员已经习惯先清一下嗓子。','field','bench','广播里头一回响起完整的站名。播音员悄悄多念了一遍。','播音员带走测试录音，答应下周给台位寄张站台照。','站台空荡荡的，喇叭里传出清清楚楚的两声「栖川」。')
  ],[
    event('折青灯塔','雾里两束光','潮雾让相邻两盏航标互相触发。守灯人想赶在下一次起雾前校准光敏板。','bench','line','天黑透了，两盏灯隔着雾各眨各的。渔船发来一声短笛。','岛上收到了明暗曲线，守灯人说纸上还带着咖啡味。','雾里的两盏灯一前一后地眨了眨眼。岸上的人也拿手电回了个信号。'),
    event('海鸟保护站','别叫醒小家伙','记录仪换卡时会亮一秒白光。环志员想让它在黑暗中也能确认写入。','street','sample','环志员传来一段全黑的录像。海鸟轻轻打着呼噜，一次也没醒。','环志员把借来的台灯也擦干净了，底座粘着一枚小羽毛。','黑暗里传来小小的呼噜声。字幕写着「小家伙睡得很好」。'),
    event('东礁水文组','退潮的空格','采样盒在潮水最浅时会丢最后一条记录。水文组寄来了三种长度的传感线。','field','sample','最低点终于在纸上画出了圆弧。测量员在下面添了只小螃蟹。','三根线都贴上了标签，随下一班船寄回去。','退潮了，一只小螃蟹慢吞吞地横穿了整张水文图。'),
    event('离岛冰库','化掉的刻度','冷柜开门一瞬间，盐霜遮住探头。掌管冰库的人每天用手指在雾上画一道线。','line','street','开门十次，温度都回到了原位。玻璃上多了一张笑脸。','船员归还台位时，捎了一袋用来给饮料降温的碎冰。','冰库的门一开，白雾散去，温度计旁边露出一张笑脸。')
  ]
]
export type Terms='rent'|'joint'
export type Relay={week:number,terms:Terms,mask?:number}
const slot=(w:number)=>starts.findIndex(v=>w===v||w===v+1)
export function callAt(g:Game,w=g.week){
  const index=slot(w)
  if(index<0)return
  const group=index<4?0:index<7?1:2
  const pool=pools[group]
  const offset=(storySeed(g)>>>group*9)%pool.length
  const job=pool[(offset+index)%pool.length]
  const first=starts[index]
  const streak=!!g.relays?.some(x=>x.week<first&&slot(x.week)===index-1&&x.terms==='joint'&&x.mask===3)
  return {...job,first,last:first+1,key:[storySeed(g),w,first,job.title].join('/'),rent:3+group,rate:5+group+(streak?1:0),streak}
}
export const trackActions=(key:Track):readonly ActionId[]=>tracks[key]
// Assign distinct half-days to distinct requirements, trying both orders
// before settling for one. A single review can never earn two payments.
export function coverage(pair:[Track,Track],plan:Action[]){
  const fits=(i:number,j:number)=>!!plan[i]&&trackActions(pair[j]).includes(plan[i].id)
  if(fits(0,0)&&fits(1,1)||fits(0,1)&&fits(1,0))return 3
  if(fits(0,0)||fits(1,0))return 1
  return fits(0,1)||fits(1,1)?2:0
}
export const activeCall=(g:Game)=>g.relays?.find(r=>r.week===g.week)
export const booked=(g:Game)=>g.relays?.find(r=>slot(r.week)===slot(g.week))
export function deal(g:Game,row:Relay,plan=g.plan){
  const call=callAt(g,row.week)!
  const mask=row.mask??coverage(call.pair,plan)
  const hits=Number(!!(mask&1))+Number(!!(mask&2))
  const loan=row.terms==='rent'
  const fee=loan?call.rent:call.rate*hits
  const text=loan?call.loan:hits===2?call.reply:hits===1?'这份记录能用，另一项我们回站补。按一项结算，给你们留个底。':'台位没用上。我们换个时间再试，这次不计费。'
  return {call,mask,hits,loan,fee,text}
}
export function relayFee(g:Game){
  const row=activeCall(g)
  return row&&row.mask===undefined?deal(g,row).fee:0
}
export function bookRelay(g:Game,key:string,terms:Terms|'cancel'):Game{
  const call=callAt(g),prior=booked(g)
  if(!call||call.key!==key||g.phase!=='plan'||g.growth?.after||
    prior&&(prior.week!==g.week||prior.mask!==undefined||prior.terms===terms)||
    !prior&&(remaining(g)<1||terms==='cancel')||!['rent','joint','cancel'].includes(terms))return g
  const out=structuredClone(g)
  if(prior)out.relays!.pop()
  else out.company.spent++
  if(terms==='cancel'){
    out.company.spent--
    if(!out.relays!.length)delete out.relays
  }else (out.relays??=[]).push({week:g.week,terms})
  return out
}
function relayLine(g:Game,row:Relay){
  const {call,loan,hits,fee}=deal(g,row)
  return '夜班联测 · '+call.title+'　'+(loan?'借出台位':'完成 '+hits+' 项')+' · 实收 '+fee+' 万'
}
export function settleRelay(g:Game){
  const row=activeCall(g)
  if(!row||row.mask!==undefined)return
  const {loan,mask,fee}=deal(g,row)
  row.mask=loan?0:mask
  g.cash+=fee
  g.entries.push(relayLine(g,row))
}

export function validRelays(g:Game){
  const receipts=g.reports.filter(r=>r.entries.some(s=>s.startsWith('夜班联测 · ')))
  if(g.relays===undefined)return !receipts.length&&!g.entries.some(s=>s.startsWith('夜班联测 · '))
  if(!Array.isArray(g.relays)||!g.relays.length||g.relays.length>starts.length)return false
  if(receipts.some(v=>!g.relays!.some(r=>r.week===v.week)))return false
  let prev=-1
  for(const r of g.relays){
    if(!r||!Number.isInteger(r.week)||r.week>g.week||slot(r.week)<=prev||r.terms!=='rent'&&r.terms!=='joint')return false
    prev=slot(r.week)
    const current=r.week===g.week
    const pending=current&&(g.phase==='plan'||g.phase==='read'&&g.queue.some(j=>j.kind==='desk'||j.kind==='accounts'))
    if(pending){
      if(r.mask!==undefined||!g.company.spent)return false
    }else{
      if(!Number.isInteger(r.mask)||r.mask===undefined||r.mask<0||r.mask>3||r.terms==='rent'&&r.mask!==0)return false
      const lines=g.reports.find(v=>v.week===r.week)?.entries??(current?g.entries:[])
      if(!lines.includes(relayLine(g,r)))return false
    }
  }
  return true
}
export function sameRelays(g:Game,start:Game){
  return !activeCall(start)&&JSON.stringify(g.relays?.filter(r=>r.week<g.week)??[])===JSON.stringify(start.relays??[])
}
