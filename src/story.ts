import { cast, contracts, frame, has, labStats, makeArt, places, say, statLabel } from './model.ts'
import { canSign, goal, payroll, preview, tapeCost, tapeQuote, packageUpgrade } from './rules.ts'
import type { Beat, Choice, Effect, Game, Lead, Person, Speaker } from './model.ts'

function officeTalk(id:Person,text:string,options?:Choice[]){
  return say(id,'cover','弦光微电 · '+places[id],text,options)
}
export function opening(challenge=false):Beat[]{
  return [
    officeTalk('shen','猜猜，这颗芯片值多少钱？'),
    frame('shen-cover','弦光微电 · 研发室','me','看你拿得这么小心，二十万？'),
    officeTalk('shen','两块六。楼下买的空壳。八周以后，里面要装上我们的电路。'),
    frame('city','临津港 · 六月','narrator','我和四个朋友辞了职，在港口租下一间能望见海的办公室。公司叫弦光微电，账上有'+(challenge?'二百四十八':'三百二十')+'万。'),
    officeTalk('xia','来，听听港里寄来的录音。别被吓一跳啊，音量调小点。'),
    frame('xia-cover','弦光微电 · 测试台','narrator','水声，马达声。接着是清脆的一下。三十二秒后，又一下。'),
    officeTalk('lin','旧浮标的记录里，每天都有这个声音。桥检班的师傅听了，说是桥底下住了一只特别准时的虾。'),
    officeTalk('xu','我们负责做新一代水听器的前端芯片。要能听清远处的声音，还得省电，没人愿意天天划船去换电池。'),
    officeTalk('xu','有两家愿意给我们试产的机会。这十二周，先选一家试产。你来定。',[
      {label:'接下内湾试点',note:'推荐首局 · 交付 72 批，良率 78%  ·  流片 68 万',effect:{route:'harbor'},
        answer:[officeTalk('xu','好。先把港口这片水听清楚。第一批货，我亲自跟船。')]},
      {label:'争取远海观测站',note:'进阶 · 交付 100 批，良率 86%  ·  流片 86 万',effect:{route:'ocean'},
        answer:[officeTalk('xu','船一个月才过去一趟。我们得把最坏的情况也测一遍。每批报价三万，值得赌一次。')]}
    ]),
    officeTalk('shen','每周你定两件要紧事。先做电路，再铺版图，验证可以同时跑。第八周周末签字之前，记得给代工厂留够钱。'),
    officeTalk('xia','那个“哒”，我想去现场听听。城市地图上标了四个地方，有空就约我们去。还有，周末别全排成加班啊。')
  ]
}
type Decision=[label:string, effect:Effect, line:string, other?:Person]
function incident(id:Person,lines:string[],question:string,choices:Decision[],shot:'work'|'cover'='work'):Beat[]{
  const projectTalk=(who:Person,t:string,options?:Choice[])=>say(who,shot,'弦光微电 · '+places[who],t,options)
  return [...lines.map(t=>projectTalk(id,t)),projectTalk(id,question,choices.map(([label,effect,line,other])=>({
    label,effect,answer:[projectTalk(other??id,line)]
  })))]
}
export function weeklyStory(g:Game):Beat[]{
  const stage=!!g.tapeWeek
  const c=contracts[g.route]
  switch(g.week){
    case 1:return incident('shen',[
      '今天早上我去港口，维护船刚回来。甲板上摞着六十多块没电的电池，旧的还往外淌水。',
      '我想在微澜里加一路唤醒检测。平时只让它听，真的有声音再叫醒主放大器。'
    ],'多一块电路，就多一处要查。你想怎么排？',[
      ['先做低功耗唤醒，用实测音频校准。',{design:12,cash:-7,bonds:{shen:6},flag:'wake'},'好。我把码头那只狗叫的声音也录了。先看看它能不能把微澜叫醒。'],
      ['先打通主通道，留出测试接口。',{verify:12,layout:5,bonds:{xia:6},flag:'probe'},'谢了！上回为了探一根线，我在显微镜前蹲到腿都麻了。','xia']
    ])
    case 2:return incident('xu',[
      '我把合同上那个零圈出来了。你再数一遍。',
      '采购把试用期写成了三十天。上周我们说好的，是三天。我打过去，他一边哄孩子吃药一边跟我道歉。'
    ],'他说试用期长一点也行，可以先付一笔工程费。',[
      ['收工程费，给他们完整的现场测试期。',{cash:36,morale:-5,bonds:{xu:5},flag:'fieldtest'},'我会把验收边界一条条列出来。三十天，谁也别想拖成三十一天。'],
      ['按原计划走，把样机再借给下一家。',{rep:10,morale:6,bonds:{xu:4},flag:'pilot'},'借机排期我已经做了。给你留了十八批意向订单的位置。']
    ],'cover')
    case 3:return incident('lin',[
      '两根输入线，我画得一模一样长。可旁边那根时钟线每天都要经过这里，绕不过去。',
      '我想在它们中间多留一条接地屏蔽。得动一点面积。'
    ],'看这里。你愿意拿这块空地换安静吗？',[
      ['加屏蔽，重新抽取寄生参数。',{layout:13,verify:5,cash:-10,bonds:{lin:7},flag:'shield'},'我画一遍给你看。你看着我画，就知道为什么这一条线能占一整晚了。'],
      ['调整时钟走线，先不加面积。',{layout:7,design:6,morale:-4,bonds:{lin:4}},'我试试从另一侧过去。下回请时钟那组的人，先交一张过路费。']
    ])
    case 4:return incident('xia',[
      has(g,'wake')?'那只狗成功把微澜叫醒了。可隔壁船厂一打电焊，咱们也跟着醒。':'借你看眼我的宝贝。那根专门留的测试线，今天在低温下抓到一个怪东西。',
      '冷启动后的第一帧会有点歪。后面全好。刚才我数了五百次，错了七次。'
    ],'有两个地方可以查。你陪我熬哪边？',[
      ['租温箱，把边界测到底。',{verify:16,cash:-12,bonds:{xia:7},flag:'cold'},'痛快。等它降温的工夫，楼下吃碗面？'],
      ['先查偏置建立时间，再拉长启动窗口。',{design:10,verify:4,bonds:{shen:5},morale:-3},'偏置有点慢，给它一点时间就行。人偶尔也需要。','shen']
    ])
    case 5:return incident('xu',[
      g.company.built.includes('annex')?'隔壁打通那天你还嫌冲床吵。今早来上班，楼上师傅在拆机器。':'楼上那台冲床要搬走了。房东正挨家敲门，问谁要那间带隔音棉的小屋。',
      '只借我们一个月，前两天免费。我试了，关上门能听见自己衣扣碰桌沿。'
    ],'你更想拿它做什么？',[
      ['把安静的房间留给测试组。',{verify:11,rep:6,cash:-13,bonds:{xia:5}},'太好了。等人都走了，我想借这间屋听一整晚雨。','xia'],
      ['跟别的初创团队合租，分摊开销。',{cash:21,rep:4,bonds:{xu:6}},'楼下做换能器的那家，问过我三回了。让他们把咖啡机也搬上来。'],
      ['空着吧。这周全员准点下班。',{morale:20,bonds:{lin:5,shen:5}},'那我关灯。等我两分钟，今天想跟你们一起坐船。','lin']
    ])
    case 6:return incident('shen',[
      '有个老同事想买一份前端的非独家授权。价钱不错，只是他要看一整套可复现的测试数据。',
      '我不想把周末许给他，得先问问你的意思。'
    ],'这一单，我们接吗？',[
      ['接，但把额外工作写进报价。',{cash:49,verify:5,morale:-10,bonds:{xu:4},flag:'ip'},'好，我让他按模块付钱。最晚周五下班前给你一笔。','xu'],
      ['先照顾眼前的人。周末还给大家。',{morale:18,rep:4,bonds:{shen:6,lin:5,xia:5}},'谢谢。周六的闹钟我就不设了。']
    ])
    case 7:return incident('lin',[
      '你听。刚才那趟火车，我数到第七节，桥那头又多响了一声。',
      '别笑，巡桥的师傅托我留心的。先帮我看这摞表。版图抽出来的电路，得跟原理图一条一条对。红铅笔都快用完了。'
    ],'我想找个人陪我把最后这几页翻完。',[
      ['我来。先把图和网表对上。',{layout:12,verify:7,morale:-4,bonds:{lin:7},flag:'lvs'},'嗯。我念名字，你拿笔勾。不要着急，天还亮着。'],
      ['请外部团队做一次独立检查。',{layout:9,design:8,verify:10,cash:-18,bonds:{xia:4}},'两份结果分开看。要是我们漏掉了什么，今晚就能补上。','xia']
    ])
    case 8:return [
      frame('night','弦光微电 · 雨夜','narrator','代工厂的上传窗口亮了。窗外雨下得很密，红绿灯在玻璃上叠成两条细细的线。'),
      officeTalk('shen',has(g,'wake')?'还记得码头那只狗吗？它叫到一半，仿真图上就多了一道竖线。我把那半声也存下来了。':
        has(g,'probe')?'夏岚从显微镜底下钻出来，冲我比了个大拇指。第一周留的那对测试点，她说插上去刚刚好。':'今天最后一轮数据还在跑。我再对一遍图，你去看看账。两边都对上了，咱们再交。'),
      ...(has(g,'wake')||has(g,'probe')?[officeTalk('shen',labStats.every((k,i)=>g[k]>=c.thresholds[i])?
        '上次签名还是租这间房。我先把图纸摊开。你看一眼账，够了咱们就签。':'这张图上还有空格。我把红笔留给你，别急着签。')]:[])
    ]
    case 9:return stage ? incident('xia',[
      g.bench&&has(g,'bench')?'你定的那档偏置，'+g.bench.bias+' 微安。我一拿到样片就调上去了，跟台架上测出来的差不多。':'快递单上写着“电子元件一包”。我盯着这几个字看了一路，差点坐过站。',
      '插座焊好了。第一颗样片上电，电流没有冲出去。你来选第一段声音。'
    ],'让它听什么？',[
      ['听最轻的浪，先校准底噪。',{yield:6,bonds:{shen:6},flag:'wave'},'好了。我把耳机留给你。浪过去以后，底下还有一只螃蟹在刨沙子。','shen'],
      ['接上码头直播，直接给客户听。',{orders:17,rep:6,bonds:{xu:5}},'电话那头说他认得这条船。还问，下礼拜能不能装到自己船上去。','xu']
    ]) : delay(g)
    case 10:return stage?incident('lin',[
      '封装厂送来两箱样品。有几颗在晶圆上是好的，封起来以后，零点偏了。',
      '厂里愿意帮忙做一轮对照。换一批料，或者调整我们的修调表，时间只够选一个。'
    ],'你打算怎么做？',[
      ['换料重试，留出完整的应力记录。',{yield:9,cash:-13,rep:4,bonds:{lin:6}},'好。我要把这次的照片贴在下一版的检查单上。'],
      ['逐颗校准，留下可用的低功耗档。',{stock:12,yield:3,morale:-4,bonds:{xia:5}},'我来编那张表。别看才多一点，码头能多挂好几只浮标了。','xia']
    ]):delay(g)
    case 11:return stage?incident('xu',[
      c.customer+'的采购打电话给我。多要一批货，开口先问能不能便宜点。',
      '我猜他明天还要打一次。你定，我记。'
    ],'咱们怎么回？',[
      ['给首批折扣，换来追加订单。',{cash:-10,orders:26,rep:7,bonds:{xu:6}},'懂了。优惠就写这一次。下次打来，轮到他请客。'],
      ['价格不动，送一场现场调试。',{orders:12,yield:4,morale:-3,bonds:{xia:6}},'算上我。上次那枚被浪打掉的起子，我还想找找。','xia']
    ]):incident('xu',['错过了最后一班车，手里倒还有设计和数据。'],'愿意让我带着它们去谈一次授权吗？',[
      ['整理测试文档，走技术授权。',{verify:13,rep:9,flag:'ip'},'好。栖川那家厂一直在问，能不能把我们这套前端用到桥上。'],
      ['先给团队结清这月的辛苦费。',{cash:-18,morale:28,rep:5},'那我把今晚的会取消。明早去趟栖川，问问老厂还有没有活儿。']
    ])
    default:return [
      frame(stage?'chip':'night','弦光微电 · 第十二个周五','narrator',stage?(g.stock||g.shipped?'货箱上的胶带一扯就断。我去找剪刀，翻出了一枚刻着 WL-01 的芯片。':'仓库的托盘还是空的。抽屉里那颗最早回来的样片，倒被擦得锃亮。'):'桌上摊着一叠签过字的图纸。第一页折了个角，底下是沈知微的名字。'),
      officeTalk('shen',stage?'两块六那颗还在我抽屉里。昨天我把它跟真芯片摆在一起，连林听雨都认错了。':'那颗空壳我还留着。只要你还想做，我就等着它装上电路。'),
      frame('night','弦光微电 · 楼下收发室','narrator','关灯时门卫喊我下楼。栖川来的包裹，里头是一台绿壳录音机。铰链粘着橘子糖纸，盒盖里画了一座桥。'),
      frame('night','弦光微电 · 楼下收发室','lin','先别按停。第七节车厢过去以后，有人在敲话筒。你听。')
    ]
  }
}
function delay(g:Game){
  return incident('xu',[g.week===9?'下一班拼片要加钱。厂里答应，最晚等我们到第十周末。':'今天是最后一次补投。再晚，就算做出来也赶不上发货的船。'],'看看手里还差什么。',[
    ['争取一笔过桥款。',{cash:44,rep:-4,bonds:{xu:5}},'我谈妥了。利息已经扣过，不用再替他们多算一次。'],
    ['调人来帮忙做最后一轮复核。',{design:12,layout:12,verify:12,morale:-7},'四张桌子挪到一起。就剩这一次，一块儿做完。','lin']
  ])
}
export function signing(g:Game):Beat[]{
  const place='弦光微电 · 流片窗口'
  if(!canSign(g)){
    const lack = labStats.map((k,i)=>[statLabel[k],contracts[g.route].thresholds[i]-g[k]] as const).filter(v=>v[1]>0).map(([k,n])=>k+'差 '+n+'%')
    if(g.cash<tapeCost(g))lack.push('还缺 '+(tapeCost(g)-g.cash)+' 万')
    return [frame('night',place,'narrator','未能流片。'+lack.join('，')+'。'+(g.week<10?'第 10 周末前可补投，加急费 22 万。':'微澜的拼片窗口关闭。仍可争取技术授权，继续陪伴身边的人。'))]
  }
  const cost=tapeCost(g)
  const option=(premium:boolean):Choice=>{
    const outcome=tapeQuote(g,premium)
    return {label:premium?'加购封装工艺优化':'按标准工艺流片',note:'付 '+outcome.cost+' 万 · 余 '+outcome.balance+' 万 · 良率 '+outcome.yield+'% · 订单 '+outcome.orders+' 批',
      effect:{tape:premium?'premium':'regular'},answer:[
        frame('night',place,'narrator','我按下提交。百分之九十九停了整整十秒。夏岚把手举在半空，终于等到了那一下击掌。'),
        frame('chip','白礁晶圆厂 · 快线回片','narrator','周日，厂里发来一张晶圆照片。照片才传了一半，夏岚已经把窗边那张桌子收拾出来了。'),
        frame('chip','弦光微电 · 回片','xia','接下来先校准、再生产。周末按订单自动发货。手里没订单，做再多也只能放仓库。')
      ]}
  }
  const canUpgrade=g.cash>=cost+packageUpgrade
  return [frame('night',place,'me','我把四个人的名字填进交付单。账上有 '+g.cash+' 万，'+(canUpgrade?'优化封装多花 '+packageUpgrade+' 万。':'还差 '+(cost+packageUpgrade-g.cash)+' 万才能加购封装优化。')+'下周投产一次还得留 '+tapeQuote(g).runCost+' 万。',canUpgrade?[option(false),option(true)]:[option(false)])]
}
export function credit(g:Game):Beat[]{
  if(g.cash>=0||has(g,'credit'))return []
  return [officeTalk('xu','工资付完，账上差 '+(-g.cash)+' 万。还有一笔紧急周转金，拿了会损失一些口碑。我们只有这一次机会。',[
    {label:'接受周转，先把工资发完。',note:'资金 +90 万，口碑 −12',effect:{cash:90,rep:-12,flag:'credit'},answer:[officeTalk('xu','钱到了。剩下的路，靠我们自己。')]},
    {label:'关停公司，我来补足缺口。',note:'提前结算本局',effect:{flag:'closed'}}
  ])]
}
export function budgetAdvice(g:Game){
  const staged=g.phase==='plan'?preview(g):g
  const hint=g.tapeWeek?'周末自动按订单出货':g.week>10||g.phase==='report'&&g.week>=8?goal(g):'流片需另留 '+tapeCost(staged)+' 万'
  return '每周固定支出 '+payroll(staged)+' 万，'+hint+'。'
}
export function verdict(g:Game){
  if(g.cash<0||has(g,'closed'))return '散场之后'
  if(!g.tapeWeek)return has(g,'ip')&&Math.min(g.design,g.layout,g.verify)>=65?'另一条航线':'搁浅的样片'
  const c=contracts[g.route]
  if(g.shipped>=c.goal&&g.yield>=c.yieldGoal){
    if(g.tapeWeek===8&&g.rep>=60&&g.morale>=45&&has(g,'fix'))return '听见潮汐'
    return g.route==='harbor'?'灯火入港':'驶向远海'
  }
  return g.shipped>0?'小批试航':'留在实验室'
}
export const verdicts:Record<string,string>={
  '散场之后':'工资和设备款压垮了现金流。交回钥匙前，我们把每个人的名字留在了第一张图纸上。',
  '搁浅的样片':'最后一次补投也错过了。图纸收进纸箱，七号码头的老浮标还得再多撑一个夏天。',
  '另一条航线':'来不及投片，完整的电路和验证文档却换来一笔技术授权。我们保住了公司，也保住下一次机会。',
  '灯火入港':'第一批微澜通过验收。维护船少出了一趟海，码头的船长请全组人吃了一顿蟹。',
  '驶向远海':'南屿的回信比补给船早到了一天。发件人附了一段清晨的鲸声，那是远海站收到的第一段有效记录。',
  '听见潮汐':'我们如期交货，也找出了困扰港口多年的杂音。整片海湾换上了微澜。那些安静的三十二秒，终于属于大海。',
  '小批试航':'有几个站点用上了微澜，整批验收却差了一步。我们留下样机，把没达标的那一栏写进了下个季度的第一页。',
  '留在实验室':'芯片能工作。只是订单和产线没赶上同一趟船。第一颗样片被收进了公司的玻璃柜。'
}
export function finale(g:Game):Beat[]{
  const id:Speaker=g.partner??'narrator'
  const win=['听见潮汐','驶向远海','灯火入港'].includes(g.ending)
  const news:Beat[]=[frame(g.tapeWeek?'chip':'night','临津 · 结算日','narrator',verdicts[g.ending])]
  if(g.partner){
    const lines:Record<Lead,[string,string]>={
      shen:['我在楼下等你。今天可以慢一点走了。','先把电脑关了。想坐船吗？我买两张票。'],
      xia:['拿头盔！我带你去个能看清整个港口的地方。','走。去吹吹风。路上想骂人就骂，我保证不笑你。'],
      xu:['我订了一瓶香槟。我的那杯，请你来开。','生意的账算完了。你欠我的那支舞，我今晚就想要。'],
      chi:['带上那块蓝玻璃。今天可以磨掉最后一个角了。','我带了两罐汽水。迟一点再想明天的事，好吗？'],
      tao:['今天是你赢了。说吧，想看我藏起来的哪十分钟？','天黑了。相机也收了。现在可以让我抱抱你了吗？'],
      lin:['有个好消息，本来想等到明天。我忍不住了，我的展有场地啦。','你来窗边。你看，雨停了。我们还有一整页没画呢。']
    }
    news.push(frame(makeArt(g.partner,'night'),'一通电话',id,lines[g.partner][win?0:1]))
  }else{
    const nearest=([...(['shen','xia','xu','lin'] as const)]).sort((a,b)=>g.bond[b]-g.bond[a])[0]
    news.push(frame('city','白虹桥 · 人行道','narrator',g.bond[nearest]>=42?cast[nearest].name+'把一杯热茶递给我。我们在桥上站到风凉下来，然后说了明天见。':'群里有人发了一张合照，五个人都没看镜头。楼下的馆子还没关门，今晚的事，慢慢聊。'))
  }
  return news
}
