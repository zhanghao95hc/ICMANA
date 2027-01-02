import { shoreEndings } from './shoreStory.ts'
import {cast, frame, has, makeArt} from './model.ts'
import type {Beat, Game, Lead} from './model.ts'
import {activeRiver, built, certified, clockOffset, deliveryGoal, employed, hired, siteCount, workingLine} from './enterprise.ts'
import {aside, me, scene} from './scenes.ts'
import {verdicts} from './story.ts'

export function bridgeOpening(g:Game):Beat[]{
  const receipt=g.company.initialEnding
  const onLoan=receipt==='搁浅的样片'||receipt==='另一条航线'
  const out:Beat[]=[]
  if(receipt){
    out.push(...scene('firstlight','shen',{place:'七号码头 · 周一清晨 · '+receipt,lines:[
      aside(verdicts[receipt]),
      aside('咚，咚。话筒递到了另一个人手上。「五点四十二分，再来一趟。小姑娘，桥上等你。」'),
      aside('盒底压着张临津到栖川的旧车票。背面一行小字，「带上水里的那盘」。'),
      has(g,'fix')?'指示灯的杂音滤掉了。这段是同一分钟，水下那只耳朵听见的。':'这是旧浮标录下的同一分钟。先别管近处的杂音，听听远处。',
      me('咔哒，咔哒……火车？'),
      '嗯。栖川桥检班也在听这趟车。他们在桥上装了两只耳朵，一只说先听见，另一只不服。',
      ...(g.partner?[aside({
        shen:'她递来一只耳机。我接慢了一点，她索性替我戴上，手指很凉。',
        xia:'夏岚一手一个头盔跑来。她说赶得上，还顺手把我的下巴扣拽紧了一格。',
        xu:'许曼宁发来两张邻座的车票。下一条单独发给我，「右边肩膀借我睡一会儿。」',
        lin:'林听雨把新票和旧票边角对齐，用一枚银杏叶夹在一起。两张票的座位号都挨着我的。',
        chi:'池晚晴替我拉好衣领，把保温杯放进我口袋。「不要碰右边那杯，烫的，我来拿。」',
        tao:'陶映把相机递给了我。「今天换你拍。第一张先拍我，等会儿头发就乱了。」'
      }[g.partner])]:[])
    ]}))
  }
  return [...out,...scene('train','xu',{place:'临津至栖川 · 窗边',lines:[
    aside('列车钻出隧道。座位的小桌板一抖，两颗橘子糖沿着两张波形图，滚到了同一个角上。'),
    onLoan?(receipt==='另一条航线'?'技术授权帮了大忙。合作厂把回响的基础版交给了我们，这回轮到我们把它调好。':'船没赶上，桥检班倒肯借我们现成的芯片。回响 02 用他们的底版，我们负责封装、标定和交货。'):
      '回响 02 沿用那套前端，换上桥用封装。试装已经排好，接下来得过可靠性认证。',
    receipt?'栖川的预付款到了，一百二十万。我给微澜单开了一本账，'+(g.products?.[0]?.orders?'没交完的单子还在，想接着做，我去跟他们谈。':'以后有谁来找我们修东西，照旧接电话。'):'桥上有两台记录仪，对同一班车报出了不同的时间。师傅要我们自己去听。',
    built(g,'branch')?'分部的钥匙在老地方。桥上的人说来早了就去他们那儿吃面。':'房子可以慢慢看。先跑两周通勤试试，真要开分部，再把钥匙接过来。'
  ],ask:'两份合同都在这儿。趁车还没到，挑一份？',answers:[
    ['旧桥先行，小批试点。',{route:'harbor',orders:68},'好。先把这一座桥的钟对好，我去找师傅拿原始记录。','第 22 周交付 120 批 · 认证 80% · 首单 68 批 · 2 万 / 批'],
    ['接下沿江全线。',{route:'ocean',orders:83},'行，那就分几次送。别把十周的货都压在最后一辆车上。','第 22 周交付 155 批 · 认证 90% · 首单 83 批 · 3 万 / 批']
  ]})]
}

export const fieldBook:Record<Lead,{place:string,clue:string,intro:string,detail:string,ask:string,work:string,personal:string,answer:string,other:string}>={
  shen:{place:'旧站台',clue:'共用的校准脉冲应该同时到达。车轮经过两个探头，反而应该有先后。',intro:'先闭眼。你能分清站台的钟和车轮压到接缝的声音吗？',
    detail:'耳机里先是一声短促的“嗒”，接着两下很轻的碰撞，像有人在掌心飞快地敲了两下笔。',ask:'如果只能带一段回去呢？',
    work:'带上最前面的“嗒”，拿它对表。',personal:'都要。连你刚才叫我闭眼的那一句。',answer:'嗯，认得这一下，后面的事就好办了。',other:'那我得再录一遍。我刚刚说得特别凶。'},
  xia:{place:'第七颗铆钉',clue:'西、东两只探头相距 20 厘米。试车时速 90 公里，车轮应该用 8 毫秒走完。',intro:'第七颗。找到了！你来数，朝江心这个方向，从左边开始。',
    detail:'她从检修步道上递来卷尺。两道旧漆印之间，恰好二十厘米。',ask:'你看，两头都换过螺丝。想怎么验？',
    work:'量间距，和那趟车的速度对一下。',personal:'我来记数字，你把这招教给我。',answer:'一秒二十五米。算出来要是个零，我就把这把尺子吃了。',other:'先从不把卷尺弹到自己手指头开始。手给我。'},
  xu:{place:'江岸茶馆',clue:'桥检班每天先给两台仪器同发一个方脉冲。设备厂回信说，换过电池的那台要重新校时。',intro:'师傅坐这把椅子，一坐就是三十年。早上从这扇窗能看见桥上的两盏灯。',
    detail:'她把第三只空杯翻了过来。杯底压着一张上月更换电池的收据。',ask:'我还得在这儿等他一会儿。你呢？',
    work:'我去问问修表的铺子，那天还有谁在。',personal:'我续壶茶。坐你旁边那把。',answer:'他不收钱。你带盒楼下的桂花糕，看好，别买错了。',other:'这壶茶能冲七次。你还有时间慢慢想，刚才要和我说什么。'},
  lin:{place:'桥墩下的石阶',clue:'两道线分别引到西、东探头，共用一个参考输入。应该先把两个方形标记对齐，不能直接重叠车轮峰。',intro:'别动，你的影子刚好能替我挡住一块反光。',
    detail:'薄纸上的铅笔拓印从她掌心延伸到腕间。两条分开的线路，在左下方汇到同一只小方框。',ask:'那里有个字，我认不清。',
    work:'翻过来，照着阳光看。',personal:'我帮你撑好纸，你再拓一张。',answer:'“校”。哦，是校时端子。你看，这样翻过来，正好朝着江面。',other:'你举得这么稳，下午也借我用一下？有一块银杏叶的花砖，我想拓给你。'},
  chi:{place:'检修棚',clue:'两台仪器接到同一个源，方波沿仍然错位。交换两根线，错位没有跟着线走。',intro:'手套在左边。橙色那根线递给我，插头上有个缺口，对准了再推。',
    detail:'她把标着东、西的两条线换了位置。屏幕上两道短线纹丝不动。',ask:'再做最后一次。帮我选？',
    work:'这次换仪器，别动线。',personal:'先把你的午饭热了再来。',answer:'跟着仪器走了。好，我们知道该调哪只钟了。',other:'我把你的也放进饭盒了。原本想等你忙完，结果让你抢了先。'},
  tao:{place:'江边取景台',clue:'视频里车从西向东，五点四十二分是发车时间。先响的是校准打板，轮子随后才来。',intro:'五点四十二分。我把那一秒放慢了，第一件动起来的东西居然是他的手。',
    detail:'师傅把橘子糖纸折成小旗，招了招手，另一手按下了面板上的方键。远处才刚冒出车头。',ask:'要把这一秒留下来吗？',
    work:'留。把方键按下去的那一帧圈起来。',personal:'也留住他笑起来的这一秒。',answer:'打板在前，过车在后。看，我有证人了。',other:'行。回头把这段单独洗一张给他。他跟我说，三十年没拍照啦。'}
}
export function surveyVisit(g:Game,id:Lead){
  const f=fieldBook[id]
  return scene(makeArt(id,'trip'),id,{place:'栖川 · '+f.place,lines:[f.intro,aside(f.detail),f.clue,
    ...(siteCount(g)===2?[aside('第二份现场记录已经装进口袋。回到工作室，就能在栖川地图打开校时台。')]:[])],
    ask:f.ask,answers:[
      [f.work,{qualification:4,rep:3,flag:'log-'+id},f.answer],
      [f.personal,{bonds:{[id]:9},morale:6,flag:'memory-'+id},f.other]
    ]})
}

export function bridgeStory(g:Game):Beat[]{
  const branch=built(g,'branch'),crew=activeRiver(g),fixed=has(g,'synced')
  const hires=employed(g).length
  switch(g.week){
    case 13:return scene('bridge','xia',{place:'栖川 · 早班车',lines:[
      aside('五点四十二分，一个穿蓝褂子的老师傅把橘子糖纸举到额前。车头钻出雾，钢梁一根一根亮起来。'),
      g.tapeWeek===13?'借来的底版上，师傅还用钢笔写了个「左」。我换了两回线，两只探头报的车速还是差一截。':
        '咱们的芯片把振动全记下来了。可两只探头说的车速，和司机报的差了一大截。',
      '先说好，原始记录不准覆盖。我可不想明天再爬起来看一趟。'
    ],ask:'今天谁去敲值班室的门？',answers:[
      ['我去，把两份结果都交给师傅。',{rep:8,qualification:5,flag:'honestSpeed'},'行。他肯定认得你，刚才数铆钉数错三次那个。'],
      ['先请站里调出当天的车速记录。',{cash:-6,orders:12,flag:'logSpeed'},'那我去车库，顺便给隔壁那趟车也装两只试试。']
    ]})
    case 14:return scene(crew?'branch':'train','xu',{place:crew?'江畔厂房 · 午休':'回临津的慢车',lines:[
      crew?'栖川这边有人接电话，师傅已经懒得给我打了。好事。':branch?'屋子租了，江边的电话还是转接到我这儿。空桌上倒多了两斤橘子。':'跑两头的火车票，快能贴满我那本账了。下周出差，把返程也一起订了吧。',
      hires?'新同事这周的工资我签过了。还有一笔，想让你看看。':'到今天，签字还是我们这几个人。老厂想借咱们的手，教夜班师傅换板子。',
      ['lin','他们拿橘子糖纸垫在指示灯上。灯太亮，资料上的小字看不清。']
    ],ask:'答应下来，谁来带第一班？',answers:[
      [crew?'让驻场同事带课。':'问当地技校借一间教室。',{cash:crew?26:12,morale:crew?-2:-6,flag:'teach'},'好，我把学费和材料费分开写。那边不肯白学。'],
      ['把操作步骤做成图，贴到每个工具箱。',{outreach:10,rep:4,flag:'pocketGuide'},'第一张送给我吧。我换过三回，还会装反。']
    ]})
    case 15:return scene(built(g,'chamber')?'chamber':'night',hired(g,'chi')?'chi':'lin',{place:'可靠性试验 · 第十一次循环',lines:[
      hired(g,'chi')?'停，先看右边那个角。今天这层雾可不长在盒子上。':'前面十次好好的。到第十一次，接头里多了一小滴水。',
      built(g,'chamber')?'幸好自家有温箱，刚取出来的照片还在。':'借来的温箱到点要还。人家下批料，已经摆在门口了。',
      me('老厂以前怎么测这个？'),'夏天搁桥上，冬天再取回来。师傅说，保管灵。'
    ],ask:'咱们眼下只剩七周。',answers:[
      ['换密封圈，完整重跑。',{cash:built(g,'chamber')?-5:-16,qualification:hired(g,'chi')?17:12,flag:'newSeal'},'这回从装进去就开始拍。我要看看第一滴水从哪儿来。'],
      ['先筛一遍同批接头，标注使用条件。',{yield:5,morale:-5,qualification:4,flag:'screenSeal'},'我来标日期。没测完的，留下来接着测。']
    ]})
    case 16:return scene(built(g,'studio')?'studio':'premiere',hired(g,'tao')?'tao':'xu',{place:'行业专访 · 上镜前',lines:[
      g.company.brand>=25?'记者带着我们发过的资料，折了十来个角。临时抱佛脚可糊弄不过去。':'来了一位实习记者，领着一台比人还高的三脚架。她头一回来，我们也头一回上这个版。',
      has(g,'doorFilm')?'她在片头里看到了我们摸门框的动作，想知道现在还摸不摸。':has(g,'teach')?'她跟那班师傅学会了换板子，想借这张桌子演给我们看。':'她只带了一道题。说是她爸托她问的。'
    ],ask:'“以后电脑什么都听得见了，巡桥的人还用去吗？”',answers:[
      ['让老师傅坐我这儿，问问他。',{outreach:hired(g,'tao')?16:10,flag:'hisChair'},'我去给他挪把椅子。他答应了，有一个条件，得把那套用了三十年的扳手也拍进去。'],
      ['带她上一次桥，听听仪器漏掉了什么。',{rep:8,orders:14,flag:'walkBridge'},'那就明早吧。我负责让她赶上第一班车，你负责叫醒我。']
    ]})
    case 17:{
      const solved=fixed?'校时后的曲线送回来了。两道车轮峰，正好差八毫秒。':siteCount(g)>=2?'两份记录都齐了。校时台还在等你拨那一下。':'糖纸是师傅给对面打的信号。下次上桥，多问两个人，就知道按的是哪只键了。'
      return scene('bridge','shen',{place:'桥北 · 糖纸里的阳光',lines:[
        solved,
        aside('师傅把那台绿壳录音机放在护栏上。磁带转了两圈，一个年轻的声音从里面喊，“爸，看这边。”'),
        '他女儿以前每天坐这趟车回来。后来去临津上班，他还是每天来这里晃一下那张糖纸。'
      ],ask:'他说，想寄一份今天的桥声给她。',answers:[
        ['录一段，把师傅剥糖纸那声也收进去。',{bonds:{shen:9},morale:10,flag:'sweetSound'},'录到了。嘘，还有一声。听见吗？他在背地里笑呢。'],
        ['留出一边耳机，给她录回信。',{rep:7,qualification:5,flag:'otherEar'},'左边是桥，右边是海。两边的人只要同时按下去……我想试试。']
      ]})
    }
    case 18:{
      const joint=has(g,'carriage')
      return scene(joint?'train':crew&&built(g,'loft')?'loft':built(g,'garden')?'garden':'office','lin',{place:'弦光微电 · 调休单',lines:[
        joint?'杜若和程屿的假条，折在一起送来的。多拿一张就会看到两个人画的那颗心。':has(g,'friendsRail')?'两张寄自不同车站的明信片，今天一起到了。他们约好了似的，都只写了一句，面很好吃。':'这张调休单背面，大家画了一幅地图。橘色是下班的路，绿色是早餐铺。',
        hired(g,'su')?'苏棠还在每家店旁标上了最后一锅出锅的时间。':'看最上头。这一小截，绕过了我们每天都堵的路口。',
        me('这里多了一条虚线。'),'是想去，还没去过的地方。'
      ],ask:'周五，我们能不能照着走一次？',answers:[
        ['提早收工，去吃最后一锅。',{morale:built(g,'garden')?22:15,cash:-5,bonds:{lin:8},flag:'breakfast'},'好。我在门口等，最后出来的人请豆浆。'],
        ['改成轮休，留一组人接客户的电话。',{cash:hires>=2?23:13,orders:9,flag:'relay'},'那我负责第一班。换班的时候，麻烦帮我带两只烧饼。']
      ]})
    }
    case 19:return scene(crew&&workingLine(g)?'workshop':'chip',hired(g,'du')?'du':'xu',{place:'装运单 · 三个空格',lines:[
      hired(g,'du')?'今天运费一照面就砍掉了两成。我还没开口呢。':'有辆送橘子的卡车，回临津总是空车。司机问能不能捎点东西。',
      workingLine(g)?'中试车间的料，走两步就能装车。我们能多插一批。':'临津到栖川，明天还有一趟专车。',
      '老师傅在订单最下面留了三格。那是山里三座小桥，没排进这次计划。'
    ],ask:'三格，要留空吗？',answers:[
      ['填上。另附一箱检修工具。',{cash:hired(g,'du')?-4:-12,orders:workingLine(g)?35:22,rep:5,flag:'smallBridges'},'工具箱可得拴好。上回到站，里面那只钳子差点给自己开了锁。'],
      ['先让师傅带上测试盒，去看一轮再签。',{qualification:7,yield:4,flag:'loanKit'},'好，我给他留个回邮地址。寄回来时，得叫他塞几颗糖。']
    ]})
    case 20:return scene('qichuan','xu',{place:'栖川 · 沿江招标会',lines:[
      g.company.brand>=45?'门口那个蓝褂子师傅，戴了张咱们家的胸牌。六家工厂排着队跟他握手。':'巴掌大的展台，邻居借了我们半张桌子。我把最宝贝的东西摆上去了。',
      has(g,'hisChair')?'那套上过报的扳手。看着旧，给他擦得能照见人。':'第一批留样。下面垫着一张一看就知道被人打开过很多次的说明书。',
      '师傅的女儿刚来过。她指着样机问，芦苇荡里刮风的时候，这东西能不能分清哪一声是鸟。临走还在我手心写了个时间，四点十七。',
      '等她下班，我再问问。眼下先帮我看看这份服务合同。'
    ],ask:'现在签，明天送到。',answers:[
      ['现结服务费，留好下月的工资。',{cash:12+Math.floor(g.company.brand*.45),flag:'service'},'行。先把回单带回去给大家看。'],
      ['换一轮认证复核和追加订单。',{qualification:8,orders:15+Math.floor(g.company.brand*.25),flag:'jointCheck'},'那我今晚跟他们对一遍地址。这回一个“北”字都不能少。']
    ]})
    case 21:return scene(crew&&built(g,'fieldlab')?'fieldlab':'bridge','xia',{place:'旧桥 · 第二十一个星期五',lines:[
      has(g,'smallBridges')?'山里来电话了，说这回连工具箱里的钳子都没松。':has(g,'loanKit')?'那只借走的测试盒回来了，里面三个纸包，三座桥各装了一包橘子糖。':'最后一周了，还缺什么，咱俩对一次表。',
      fixed?'两路采样一直稳着。今天师傅拿他的手表来，要我顺便给调一调。':'试车方案还在。要查两只钟的话，下周五就得交答卷。',
      '哦对，明天有半天机时。咱们有优先权。'
    ],ask:'你来挑。',answers:[
      ['留给封装复检。',{qualification:10,rep:3,flag:'lastCheck'},'把上次那只旧接头也捎上。我还没弄清它哪天开始漏水的。'],
      ['借线做最后一批样品。',{stock:crew?21:13,cash:-9,flag:'lastLots'},'我去拿料。你留心点儿库存，最后这几箱可别睡在仓库里。']
    ]})
    default:return scene('train','shen',{place:'开往临津 · 五点四十二分',lines:[
      aside('车开得很慢。第三节车厢里，师傅的女儿从大衣口袋里掏出一张糖纸。她把它捏在手心，搓了好几次。'),
      has(g,'sweetSound')?'听。她在放那段录音。连你没忍住的那个喷嚏都留着。':has(g,'otherEar')?'原来右边那只耳机里，真能装下临津一整片海。':'她这回请了三天假。她爸说用不着，让她在车窗上晃一下，自己在桥上就看得见。',
      aside('窗外，江上那一点橘色的光亮了起来。她把手举到玻璃边上。'),
      fixed?'我知道，从这里到他那里，要等一小会儿。':'我把手表摘下来，学着她的样子，举起了手。',
      aside('进站前，她把糖纸抚平，裹住一张存储卡，塞进我的仪器箱搭扣底下。「渡口见。别弄丢了。」')
    ]})
  }
}


export const secondEndings:Record<string,string>={
  '末班停运':'兑付完工资和租金，账上已经无力支撑下一个周一。我们把台灯装回纸箱，留给江边的师傅一套检修工具。',
  '空白交接单':'最后一张交接单仍是空的。师傅没有催，把空箱子搬到值班室门边，说起码明天不用再找凳子坐。',
  '过桥以前':'送来的样品暂存站里。档案上的测试章没能盖齐。小屋的灯亮了很久，大家决定从最不肯通过的那一项重新做起。',
  '迟到的货箱':'测试章都在，箱子和订单却没凑齐。师傅拍来半张装车单，铅笔在空格里描了一枚小小的橘子。',
  '桥上有灯':'首座桥的交付和认证都过了。钟还得由人来校。每个清晨，检修班仍要在试车前对一次表。',
  '沿江站站停':'沿江的箱子全部签收，检修员照着手册每天校时。返程的列车每停一站，就能看见一盏新亮的小灯。',
  '一间办公室':'没有第二块门牌，我们照样把货送到了。两只钟对上了，临津的墙上多出一张所有栖川师傅都签过字的合照。',
  '江畔开窗':'最后一次试车通过，栖川人把一把备用钥匙寄到临津。以后下了车，不必再等店铺开门，江边也有张自己的桌子。',
  '双城来信':'试验站交出十周的同步记录。两地同事在同一天寄了信，都说下周想来对方的办公室坐坐。火车在江心交会，窗边齐刷刷举起一片橘色。'
}
export const allVerdicts={...verdicts,...secondEndings,...shoreEndings}
export function bridgeVerdict(g:Game){
  if(g.cash<0||has(g,'closed'))return '末班停运'
  if(g.shipped===0)return '空白交接单'
  if(!certified(g))return '过桥以前'
  if(g.shipped<deliveryGoal(g))return '迟到的货箱'
  if(!has(g,'synced'))return g.route==='harbor'?'桥上有灯':'沿江站站停'
  if(!built(g,'branch'))return '一间办公室'
  if(activeRiver(g)&&built(g,'fieldlab')&&g.company.brand>=45&&g.morale>=45)return '双城来信'
  return '江畔开窗'
}
const reply:Record<Lead,[string,string]>={
  shen:['上回那盘磁带，B 面我一直空着。今天录了窗外的声音，一进隧道，录进去的全是你。','你睡着以前说了句梦话。我没开录音。明天早上，能不能再说一遍？'],
  xia:['那枚快挂我挂门口了。你一开门，它就碰一下我的钥匙。','我很喜欢回到家，听见那一下。要不要也把你的挂在这儿？'],
  xu:['我把周日营业的牌子翻过来了。今天不管谁来，这里只招待一个人。','唱片会跳针。你有一整晚，耐心教我跳完这一支。'],
  lin:['展厅里有人问，为什么每一张蓝晒的右下角都有两根银杏叶柄。','我说，有人一直替我按住那一角。以后我想请他也留一个名字。'],
  chi:['你记不记得我说过，蓝玻璃边儿没磨好，拿的时候小心点。','磨了这么久，是给你的钥匙做个坠子。试试？你知道是哪扇门。'],
  tao:['那十分钟今天剪完了。我才发现，我从第一天就老往镜头外看。','我把最后一格留白了。你站过来。再往我这儿一点。']
}
export function bridgeFinale(g:Game){
  const out=scene(g.ending==='末班停运'?'night':'qichuan','narrator',{place:'栖川 · 收件人',lines:[secondEndings[g.ending]]})
  if(has(g,'carriage'))out.push(frame('crew-pair','两个人的末班车 · 后记','du','报销单里没有返程票。程屿带我走了另一条路，沿江走到天亮。我想明年再走一次。'))
  return out
}
export function bridgeLetter(g:Game){
  const out:Beat[]=[]
  const receipt=g.isles?.previous
  if(receipt)out.push(frame('train','临津站 · 栖川回信 · '+receipt,'narrator',secondEndings[receipt]))
  if(has(g,'carriage'))out.push(frame('crew-pair','换乘通道 · 两张车票','du','别给程屿报销返程票了。昨晚他带我沿着江边走，走到天都亮了。脚疼，下回还想走。'))
  else if(has(g,'friendsRail'))out.push(frame('crew-pair','换乘通道 · 一碗面','cheng','杜若押我赶不上末班车，输了一碗面。她忘了我有这条近路，走，抄给你们看。'))
  if(g.partner&&(has(g,'harborPair')||has(g,'continuedLove'))){
    const p=g.partner
    const extra=has(g,'memory-'+p)?'她把那天在'+fieldBook[p].place+'拍的照片夹进了一封信里。':cast[p].name+'把信塞到我手里，信上没有邮票。'
    out.push(...scene(makeArt(p,has(g,'memory-'+p)?'trip':'night'),p,{place:'渡口 · 没贴邮票的信',lines:[aside(extra),...reply[p]]}))
  }else if(g.partner){
    const p=g.partner
    const smallTalk:Record<Lead,[string,string]>={
      shen:['检票口有点吵。伸手。','我说喜欢你，怕你没听见，顺便在你手心也写一遍。'],
      xia:['别往前跑。把包给我。','那边一大片积水。绕过去？还是我数到三，咱俩一起跳？'],
      xu:['船上有单人座，也有双人座。刚才我犹豫了五秒钟。','怕买得太快，被你看出来我有多想挨着你。'],
      lin:['车票背后有张小地图。你把它翻过来。','这里，这里，还有这儿。都是我想单独和你去的地方。'],
      chi:['你怎么老是把手放在外套口袋里？','我也有点冷。分我半边吧。'],
      tao:['来，拿着这头，别松。','这是我相机的背带。人这么多，万一把刚追到的人弄丢了呢。']
    }
    out.push(...scene(makeArt(p,'night'),p,{place:'临津站 · 换乘的五分钟',lines:[aside('出站口人来人往。'+cast[p].name+'朝我挪近一点。'),...smallTalk[p]]}))
  }else out.push(frame('train','回程票','narrator','群里一连跳出好几张窗外的照片，都是同一座桥。再往下，是下周早餐的接龙。我填上自己的名字。'))
  return out
}
export const referenceLabel=(g:Game)=>clockOffset(g)>0?'东端记录晚 '+clockOffset(g)+' ms':'东端记录早 '+Math.abs(clockOffset(g))+' ms'

