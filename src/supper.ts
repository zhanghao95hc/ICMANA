import {cast,frame,has,leads} from './model.ts'
import type {Game,Lead,Beat} from './model.ts'
import {aside,me,scene} from './scenes.ts'
import type {Line,Response} from './scenes.ts'
import {atWork,nightTaken} from './lantern.ts'
import {reserved} from './dateTime.ts'
import {deskScene} from './management.ts'
import {deal} from './relay.ts'

export type Supper={week:number,id:Lead,part:0|1}
type Reply=[label:string,answer:string,memory:string,morning:string]
type Page={title:string,entry:string,lines:Line[],ask:string,choices:[Reply,Reply]}
type Pair={meal:Page,film:Page,near:string,apart:string}
export const stories:Record<Lead,Pair>={
 shen:{
  meal:{title:'碗沿的雨',entry:'沈知微把录音机藏在两碗面中间，用一只空杯子挡住闪烁的红点。',
   lines:['嘘。刚才那个声音，又没了。',me('楼上的水管？'),'我妈以前在这儿上晚班。她一听雨就知道哪桌客人快吃完了。',aside('她低头笑了一下。雨滴敲着伸出去半截的伞尖。'),'其实我想听听，有人等我吃完饭的时候，是什么声音。'],
   ask:'这盘磁带还剩半分钟。你这边想留点什么？',choices:[
   ['把我的碗往你那边推。','两只碗碰在一起……嗯。这个声音我家从前也有。','我拿那声瓷响当了开场铃。你推得太轻，我听了六遍才舍得剪。','昨晚那声，录到了。'],
   ['我慢点吃，陪你录到停。','你倒真能忍。面都快把汤喝光了。','你那半分钟录得特别好。前面全是雨，最后一秒，你饿得肚子叫了。','面都泡胀啦。']]},
  film:{title:'散场铃响两遍',entry:'银幕一亮，先响起雨声。沈知微的手指搭在放映机的音量旋钮上。',
   lines:[me('那片尾呢？也录好了吗？'),'我故意空了两秒。等观众走了再录。',aside('最后一把椅子折起来，远处的桥上亮起一列车窗。')],
   ask:'要是以后再放这段，你希望听见哪句？',choices:[
   ['先别关灯，我去拿伞。','那我就留在灯底下。你一回来就看得见。','她把片尾那句「我去拿伞」收进一盘名叫「会回来」的磁带。','门边给你放了伞。'],
   ['明天还是老位子？','等一下。你再说一遍，我刚才顾着点头了。','放映结束，扩音器里轻轻问了一声「明天还是老位子？」两个人同时点了头。','老位子，留好啦。']]},
  near:'我想把你说的这句话设成门铃。以后你回家，记得真的按一次。',apart:'下回小放映会，你坐我旁边管音量。我总是舍不得关。'
 },
 xia:{
  meal:{title:'半颗卤蛋',entry:'夏岚举起筷子当裁判旗。她把卤蛋切成了明显一大一小的两瓣。',
   lines:['左手还是右手？',me('你右手一直躲在桌子底下。'),'今天岩壁上没抓住。教练说是累了，我说我不信。结果，切个蛋都切歪了。',aside('她把大半颗挪到我碗里，又迅速夹了回去。')],
   ask:'明天要不要再去一趟？你可别说随便我。',choices:[
   ['去，只爬最矮的那条。','成交。你得在地上接我。离地二十厘米也得接。','那条矮线我爬过去了。下来的时候你张着胳膊，我笑得直接坐地上了。','二十厘米也算数！'],
   ['明天休息，我来切。','行啊。切歪了我要拍照，留到你下次逞强的时候。','还记得那张卤蛋照片吗？你那刀偏得，连我妈都看乐了。','今天你来切啊。']]},
  film:{title:'离地二十厘米',entry:'放映机底下垫着一本攀岩入门。夏岚把汽水罐抵在手心，换了好几次手。',
   lines:[me('手还疼吗？'),'早好啦。就是想试试，哪只手握着汽水，另外一只才顺手。',aside('她把空着的手伸到两张椅子中间，掌心朝上。')],
   ask:'最后一条路线，我卡了好久。今天陪我演一下？',choices:[
   ['用食指在她掌心画条小路。','这儿都没岩点。哦，你画的是回面馆的路啊。','夏岚给岩馆的新线路起了个名字，叫「右转去吃面」。','回面馆，往右拐！'],
   ['和她轻轻击一下掌。','好，算到顶。别急着走，山顶得待够一分钟。','夏岚在自己的成绩本上写了「登顶耗时一部电影，山顶滞留至熄灯」。','到顶得等一分钟。']]},
  near:'现在能把汽水拿走吗？我想两只手都抱着你。',apart:'下回换你挑片子。爆米花我买，大份的。'
 },
 xu:{
  meal:{title:'不报销的晚饭',entry:'许曼宁把手机反扣在桌上。老板远远问了声「还开票吗」，她愣了一下。',
   lines:['不开。今天是我请。',me('有事求我？'),'看吧，我请人吃饭，别人第一件事就是猜我要什么。',aside('她把领口的工牌摘下来，卷了两圈，塞到包底。'),'今晚我只想听一句，跟工作一点关系都没有的话。'],
   ask:'你先来。',choices:[
   ['你吃葱吗？我替你挑。','吃。你碗里那些也拨过来吧。小时候我靠这个跟邻桌交朋友。','卖面的老板认得你了。他说，下回两份葱都往我碗里放。','你那份葱呢？'],
   ['你上次哼的那段，后来我想起来了。','别告诉我歌名。哼出来，跑调也算。','你哼错的那一段，我回去试了试，居然比原来顺耳。','又哼起那句了。']]},
  film:{title:'保留座',entry:'门口的票箱已经锁了。许曼宁掀起两张椅背，下面各压着一张手写的票。',
   lines:[me('连放映员也走了？'),'我说我会关机。他问我，是不是还有客人。',aside('她把两张票并在一起。沿着撕口，恰好能拼出一朵歪歪扭扭的花。')],
   ask:'这两张票，怎么分？',choices:[
   ['一人拿半朵。下次对上再进场。','那就麻烦你一直带着。我的包，换得可勤了。','许曼宁换了三次包，内袋里总有半朵票根花。','半朵花还在吧？'],
   ['拼好，压在你那张唱片里。','那你得亲自来放。你知道我舍不得拿它出来。','黑胶店的老板从唱片里抖出一朵纸花，郑重地把它装进了透明内袋。','今晚来放唱片？']]},
  near:'刚才我跟他说，客人都走了。我要等的人，已经来了。',apart:'这两张票我自费。明天别让财务来问我，怪丢人的。'
 },
 lin:{
  meal:{title:'筷套上的近路',entry:'林听雨拆开纸筷套，把面馆到车站的路画在里面。短短一段，她画了三座桥。',
   lines:['这里封路了。这里也封了。',me('那第三座呢？'),'第三座是我加的。我小时候真以为，路想走到哪里，画一笔就有了。',aside('铅笔停在纸边。她把另一支递给我。')],
   ask:'纸不够了。剩下这半条路，你来接？',choices:[
   ['展开我的筷套，接着画。','你往左挪一点。对，就这样。两张纸上的河碰上了。','两张筷套拼起来，刚好够围住一个小灯罩。开灯以后，河就连起来了。','筷套压平了。'],
   ['把终点画回这家面馆。','绕了一大圈，还是坐这张桌子。嗯，我喜欢这个终点。','你画的那条环线我收着呢。今天来之前，我照着它多走了十分钟。','绕路也挺好。']]},
  film:{title:'白幕另一面',entry:'风把银幕掀得老高。背面投出一张倒过来的城市地图，街道全是熟悉的铅笔线。',
   lines:[me('你把那张图放大了？'),'嗯。试着把这座城市画成你记得的样子。',aside('她往光束里伸出一根手指。指尖的影子，正落在一个没画完的路口。')],
   ask:'这个空白，留给什么好？',choices:[
   ['留一扇亮着灯的窗。','窗子画低一点吧。回家晚的人，走在街上也能看见。','那张地图的边上开了一扇小窗。林听雨按每天回家的时间给它涂颜色。','小窗该亮了。'],
   ['先空着，一起去认路。','那我今天就不带笔了。你走慢一点。','两个人用脚走完那段空白。林听雨后来添了一个小小的、并排的脚印。','今天你带路。']]},
  near:'还有件事。我画的每条回家路，起点都是你这里。',apart:'这次你带路吧。我坐了半天，方向都看反了。'
 },
 chi:{
  meal:{title:'缺了一瓣的蓝',entry:'池晚晴用指腹沿着碗口摸了一圈，在一小块缺釉的地方停下。',
   lines:['我小时候用过这样的碗。缺的地方，我爸给我画了一条蓝鱼。',me('后来呢？'),'后来换了新碗。旧的倒是舍不得扔。我搬了四次家，数它包得最厚。'],
   ask:'要是这只交给你，缺的地方你给它补什么？',choices:[
   ['添一片浪，鱼得有地方游。','浪大一点。它在我家那只碗上，已经绕够圈了。','那片浪我烧出来了。鱼游过去，尾巴刚好藏进波峰里。','鱼有浪可追了。'],
   ['留着吧，手一摸就知道是自己的。','你怎么知道，我现在喝汤还习惯先转一下碗。','我把那一小块留了下来。闭着眼也摸得出，是我的那只。','这只摸得出来。']]},
  film:{title:'借光的鱼',entry:'一块蓝玻璃挡住了放映机的一小角。银幕上，一条胖乎乎的鱼游过桥洞。',
   lines:[me('它跟着你到这儿来了。'),'想让你第一个看。还想请你给它找个住处。',aside('池晚晴手里的玻璃已经磨得很光，再也找不到当初割手的棱。')],
   ask:'片子放完，它去哪里？',choices:[
   ['去窗台。它能看见早晨的第一班船。','我负责擦玻璃。你帮我看看，每天是不是同一条船。','第一班船过桥时，蓝鱼的影子游进了两只杯子中间。','第一班船来了。'],
   ['给它装根绳子，跟我们出门。','那得给它配个布袋。我家那只碗可以少包一层了。','池晚晴缝了个比鱼大两指的小袋子，说另一边还能装一张车票。','给小鱼做个口袋。']]},
  near:'下次搬家，你能来帮我抱那只碗吗？我想把手空出来牵你。',apart:'收好。下回见到我爸，别告诉他我把他的鱼画胖了。'
 },
 tao:{
  meal:{title:'镜头以外',entry:'陶映今晚没带相机。她用两只手比了个取景框，框了半天，还是放了下来。',
   lines:['好好的雨，好好的光。职业病又犯了。',me('我帮你记着？'),'好。那我就放心吃了。',aside('她真的埋头吃了好几口，忽然抬眼看我。')],
   ask:'来，场记老师。刚才这一条，你记了什么？',choices:[
   ['第三口太烫，导演掉了一滴眼泪。','胡说，明明是第四口。你这个场记得留到下班补课。','我回去试了三次，还是没弄明白那天你说的是哪滴眼泪。','明明是第四口。'],
   ['有人把伞往门里收了收，怕淋湿一只猫。','你也看见啦？太好了。那天我一个人，连个能说的人都没有。','面馆门口那只猫最近胖了。老板说，是两拨人都以为没人喂。','猫今天也来了。']]},
  film:{title:'片尾的空椅子',entry:'白幕上放着两把空椅子，和我们坐的一模一样。陶映在倒数第三排笑出声。',
   lines:[me('这是那晚拍的？'),'那晚没带相机。所以我第二天又去了，坐到打烊。',aside('片尾缓缓上滚。场记一栏里没有名字，只有一条短短的横线。')],
   ask:'给你留的位置。你想署什么名？',choices:[
   ['写「一起吃面的人」。','好长啊。只好把导演的名字挪过去一点，跟你挤挤。','放映单上，导演和「一起吃面的人」挤在了同一行。','署名挤得下。'],
   ['空着吧，我们俩知道就好。','好。这是第一部只有我们能看懂的片尾。','片尾那条空横线保留了下来。每次放到这里，陶映都会转过头。','片尾先留着空。']]},
  near:'今天关机以后，别急着松手。后面这段我想自己记。',apart:'明年你还来当场记吗？报酬照旧，多加个蛋。'
 }
}

const key=(v:Supper,i:number)=>'late-table-'+v.id+'-'+v.part+'-'+i
export const supperPage=(v:Supper)=>v.part?stories[v.id].film:stories[v.id].meal
export const supperPlace=(v:Supper)=>(v.part?'天台放映':'临街面馆')+' · '+supperPage(v).title
export const codaPlace='散场以后 · 留下的那一幕'
export const pastSupper=(g:Game,id:Lead,part:0|1)=>g.suppers?.find(v=>v.id===id&&v.part===part)
export function recollect(g:Game,v:Supper){
  const i=has(g,key(v,0))?0:has(g,key(v,1))?1:undefined
  return i===undefined?undefined:supperPage(v).choices[i]
}
export function nextSupper(g:Game,id:Lead):Supper{
  return {id,week:g.week,part:pastSupper(g,id,0)?1:0}
}
export function supperLock(g:Game,id:Lead){
  if(!leads.includes(id)||g.phase!=='plan'||g.growth?.after)return '回到工作室后再来'
  if(pastSupper(g,id,1))return '两晚已赴约'
  if(!atWork(g,id))return '需先招聘'
  const first=pastSupper(g,id,0)
  if(g.week<3)return '第 3 周开放'
  if(first){
    if(first.week>30)return '本次旅程来不及再约'
    if(g.week<first.week+2)return '第 '+(first.week+2)+' 周再见'
    if(!g.meetings[id]&&g.bond[id]<28&&g.partner!==id)return '好感达 28 或私人邀约一次'
  }
  if(nightTaken(g))return '本周已赴约'
  if(reserved(g))return '短讯有约，可先改期'
  return ''
}
export function supperScript(g:Game,v:Supper):Beat[]{
  const {id,part}=v,p=supperPage(v),pair=stories[id]
  const art=part?'rooftop':'noodles'
  const place=supperPlace(v)
  const lines:Line[]=[aside(p.entry)]
  const r=g.relays?.find(r=>r.week===g.week)
  if(r&&!part){
    const {call,loan}=deal(g,r)
    lines.push(aside(loan?'「'+call.client+'」发来台位预约确认。我把手机调成静音。':'「'+call.title+'」的两项联测要求还夹在记事本里。我合上本子。'))
  }
  if(part){
    const first=pastSupper(g,id,0)!
    lines.push(recollect(g,first)![2])
    const work=g.relays?.find(r=>r.week===first.week&&r.mask!==undefined)
    if(work){
      const {call,loan,hits}=deal(g,work)
      if(loan)lines.push(aside('两张电影票上都盖着「'+call.client+'」的小章。借台位那天说好请我们看电影，居然还记得。'))
      else if(hits===2)lines.push(aside('片头闪过「'+call.client+'」寄来的五秒钟。'+call.cut))
      else if(hits===1)lines.push(aside('散落的节目单上印着「'+call.client+'」。那天没测完的一项，他们自己补齐了，还在后面写了声谢谢。'))
    }
  }
  const answers:Response[]=p.choices.map(([label,answer],i)=>{
    const reply:Line[]=[answer]
    if(part)reply.push(g.partner===id?pair.near:pair.apart)
    return [label,{flag:key(v,i),bonds:{[id]:i===0?3:2},morale:i===1?3:1},reply]
  })
  return scene(art,id,{place,lines:[...lines,...p.lines],ask:p.ask,answers})
}
export function shareSupper(g:Game,id:Lead,week:number):Game{
  if(g.week!==week||supperLock(g,id))return g
  const v=nextSupper(g,id),next=structuredClone(g)
  ;(next.suppers??=[]).push(v)
  next.entries.push('散场以后 · '+supperPage(v).title+'　和'+cast[id].name+(v.part?'看一场天台电影':'吃一碗夜面'))
  return deskScene(next,supperScript(g,v))
}
export function supperCoda(g:Game):Beat[]{
  if(!g.partner)return []
  const v=pastSupper(g,g.partner,1)
  const reply=v&&recollect(g,v)
  return reply?[frame('rooftop',codaPlace,'narrator',reply[2])]:[]
}

export function validSuppers(g:Game){
  const keys=g.flags.filter(k=>k.startsWith('late-table-'))
  if(g.suppers===undefined)return !keys.length
  if(!Array.isArray(g.suppers)||!g.suppers.length||g.suppers.length>12)return false
  const first=new Map<Lead,number>(),done=new Set<Lead>()
  let last=2,replies=0
  for(const v of g.suppers){
    if(!v||!leads.includes(v.id)||!Number.isInteger(v.week)||v.week<=last||v.week>g.week||
      g.evenings?.some(n=>n.week===v.week)||g.duet?.weeks.includes(v.week))return false
    if(v.part===0&&!first.has(v.id))first.set(v.id,v.week)
    else if(v.part===1&&!done.has(v.id)&&first.has(v.id)&&v.week>=first.get(v.id)!+2)done.add(v.id)
    else return false
    last=v.week
    if(recollect(g,v))replies++
    else if(v.week!==g.week||g.phase!=='read'||!g.queue.some(j=>j.kind==='desk')||
      !g.script.some(s=>s.options?.length===2&&s.options.every((o,i)=>o.effect?.flag===key(v,i))))return false
  }
  return replies===keys.length
}
export function sameSuppers(g:Game,start:Game){
  const old=g.suppers?.filter(v=>v.week<g.week)??[]
  return !start.suppers?.some(v=>v.week===g.week)&&JSON.stringify(old)===JSON.stringify(start.suppers??[])&&
    old.every(v=>recollect(g,v)===recollect(start,v))
}
