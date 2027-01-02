import {getProduct,qualified} from './service.ts'
import { cast, coast, frame, has, makeArt } from './model.ts'
import type { Game, Beat, Lead, Artwork } from './model.ts'
import { scene, aside, me } from './scenes.ts'
import { allClips, islands, objective, station, tunedCount, voyageGoals } from './coast.ts'
import type { Site } from './coast.ts'
import { hired } from './enterprise.ts'
import { seriesOutro } from './series.ts'
import { finalPromise, revisit } from './keepsake.ts'

export function shoreOpening(g:Game):Beat[]{
  const prior=g.isles?.previous
  const rail=getProduct(g,'rail')
  return [
    ...scene('crossing','xia',{place:'江口联运站 · 末班船',lines:[
      aside(prior?'咚，咚。有人敲了两下我的仪器箱。我赶紧去摸搭扣。隔着登船的队伍，师傅的女儿朝我指指耳朵。':'有人敲了两下仪器箱。栖川桥检班师傅的女儿从人群里挤过来，递给我一张裹在糖纸里的存储卡。'),
      ...(has(g,'sweetSound')?[aside('我按下播放。糖纸一响，我跟着打了个喷嚏。船上和岸上的人都笑了。')]:has(g,'otherEar')?[aside('我把右边的耳机分给她。她摇摇头，指了指船。隔着一层栏杆，最后一小段线不够长。')]:[]),
      has(g,'synced')?'你说她爸多逗。桥上那八毫秒都能听出来，闺女托他问这几声鸟叫，他说他耳背。':'她爸把桥上的两只表送去修了。修表师傅听过这张卡，说里头有个比钟还准的声音。',
      me('这里怎么有海鸥？'),
      '她小时候住在灯塔。每年这个时候，守塔人都给她寄一段鸟叫。你看文件名。',
      aside(prior?'四点十七。招标会那天写在许曼宁手心里的四个数，出现在每一个文件名上。船笛响了。':'四点十七。每一段录音，都是这个时间。船笛响了。')
    ]}),
    frame('beacon','折青群岛 · 四点十七分','narrator','渡船还没靠岸，一大群鸟先从船头掠了过去。守塔人朝我们晃晃手里那只旧录音盒。'),
    frame('beacon','折青群岛 · 四点十七分','me','这上面，怎么一天只有一条录音？'),
    ...scene('marsh','shen',{place:'旧观测站 · 候鸟 03',lines:[
      '三年前的设备，一有动静就醒。芦苇荡天天刮风。等第一拨鸟真正飞过来，电早耗光了。',
      ...(has(g,'fix')?['你记得临津港那颗指示灯吗？这回我先把它拆了。']:[]),
      aside('我把新样机背面的拨片推到中间。二十四批芯片堆在脚边，箱子上贴着「候鸟 03」。'),
      ['xia','燕尾港有岸电，拿十批在那儿先装一台。剩下的想拿去接单，记得在海图上改留货量。']
    ]}),
    ...scene('beacon','xu',{place:'渡口 · 签约',lines:[
      prior?'九十六万预付款，刚到账。栖川那边'+(rail&&qualified(rail)?'还在问能不能加订，我留了人接电话。':'的测试报告我带上船了，余下的手续路上补。'):'岛上的老师留了两张返程票，日期还空着。',
      '每周要交两份东西。客户要的是外售芯片，观测站要的是鸟鸣。装进监测站的那批，可别给我再开一张发货单。'
    ],ask:'十周以后候鸟过境。你想守住哪一片海？',answers:[
      ['先守住潮间带。',{route:'harbor',orders:voyageGoals.harbor.orders},'先去港口吧。船长肯借我们一架梯子，过了中午他就要出海了。','3 站 · 68 段 · 外售 80 批 · 每批 2 万'],
      ['接下外海联测。',{route:'ocean',orders:voyageGoals.ocean.orders},'那我先跟风机岛约时间。海上的东西一旦坏了，等船比修起来久。','5 站 · 160 段 · 外售 185 批 · 每批 3 万']
    ]})
  ]
}

type ShoreDay={
  title:string,intro:string,reply:string,partner:string,friend:string,question:string,
  a:[string,string,string],b:[string,string,string]
}
const days:Record<Lead,ShoreDay>={
  shen:{title:'磁带的空白处',intro:'耳机给你。先听完，别笑。',reply:'嗯，是我练了六次的「喂」。试音的时候总想着，万一你在那头接了呢。',
    partner:'她戴上另一边耳机。线不够长，我把椅子拉近了些，她又悄悄往我这里挪了一点。',
    friend:'她把标着「测试」的小纸片撕下来，递给我一支铅笔。',question:'还剩最后四十秒。留点什么在这儿？',
    a:['录一段现在的声音。','好。你先别说话。楼下的猫踢翻了一个空罐头，我怕漏掉。','空罐头在石板路上滚了四十秒。她听一回，笑一回。'],
    b:['我在这头应她一声。','等一下。太近了……算了，就这样。','她在那声「喂」的后面接上了我的「在」。剪接的地方一点儿也听不出来。']},
  xia:{title:'雨后的快挂',intro:'喂，扶栏杆的那只手可以松开啦。你看，我都把雨停下来给你看了。',reply:'你发现啦？我跟我姐打赌，猜今天谁先喊累。输的人得把这一百八十六级台阶再爬一遍。',
    partner:'她从我手里拿过两人的外套，一件垫在地上，另一件连我一起裹住。',
    friend:'我把那枚旧快挂扣回栏杆。她使劲扯了两下，点了点头。',question:'现在我挺累的。替我保密？',
    a:['好，坐这儿等彩虹消失。','那得坐很久。你陪我数海上的白船，数重复一条扣一分。','她报了二十七。我没拆穿她，同一艘渡船已经从眼前过了五次。'],
    b:['我先喊。下次陪我再爬一遍。','我可录下来了啊。下次不许说这条路在检修。','塔底的签到簿上，多了两个歪歪扭扭的名字。下周，她先在旁边又画了一道。']},
  xu:{title:'潮声限定版',intro:'今天收钱那位回家吃饭了。老板让我看店，报酬是自己挑一张带走。',reply:'这张封套旧了点。里面是空的。唱片上礼拜被人单买走了，老板不好意思收我钱。',
    partner:'她用指尖量了量封套，认真地说，家里那排架子还剩一张半的位置。',
    friend:'老板在门帘背后探头看了一眼，又笑眯眯地缩了回去。',question:'假如这张专辑交给你，第一首想放什么？',
    a:['门口那声「欢迎光临」。','有眼光。下午试了十几遍，就这一遍没带推销的口气。','她在封套背面写下曲名，署名是「星期日临时店员」。'],
    b:['让店里的客人一人留一句。','不容易。第一个进门的上次在这里坐了一下午，只说了两个字，续杯。','唱片第一面的最后一首，叫《续杯》。长七秒，卖得特别好。']},
  lin:{title:'一只纸燕',intro:'小心一点。这边翅膀是刚刚补上去的。',reply:'背面画着我第一次做的版图。老师说绕得太远，问我是不是想去海边。那时候我没敢承认。',
    partner:'纸燕钻进我大衣口袋。她把手也放进来，替我压了压那片翘起的翅膀。',
    friend:'窗台上停着另外七只。朝向各不相同，尾巴都对着海。',question:'寄出去吧。收件人那一栏，写谁？',
    a:['寄给那位老师。','那我在落款旁边画一小朵浪花。他会懂的。','入冬时，回信来了。一张新的版图纸，边上空出一整片海。'],
    b:['寄给一年以后的我们。','地址呢……还是写这里吧。明年刚好有个理由来取。','隔年邮局来电，说有一只燕子一直没走，问我们什么时候回岛。']},
  chi:{title:'小鸟的心脏',intro:'别摸，还热。你看它肚子里那个小点。',reply:'嗯，是一颗报废的裸片。它连第一轮冷热循环都没过。我想留着它，又不能把它混进好料里。',
    partner:'她把小鸟往我这边转了半圈。蓝光从我的袖口一直游到她的手背。',
    friend:'炉门后传来噼啪声。她习惯性地抬头看了一眼温度，才接着说下去。',question:'想替它找个不会被人当次品扔掉的地方。',
    a:['放在实验室，压住第一张测试单。','那我还得磨个平底。明早来拿，带份煎包。','每次开可靠性评审，那只小鸟都坐在第一排。'],
    b:['让它站在玻璃工房的窗台上。','行。店主说窗台只放作品。原来这也算一件作品了。','橱窗前的小孩给它起了名字。她嫌太长，还是一笔一画抄在了本子上。']},
  tao:{title:'借我十秒',intro:'快，替我看一眼取景器。别碰那个红键，已经在录了。',reply:'前面拍了整整两天的鸟。剪到最后发现，片尾字幕写了十几个人，可画面里一个都没有。',
    partner:'她伸手把我拉到镜头前。按下倒计时以后，她却忘了放开。',
    friend:'她从泥地里拔出三脚架。脚印留在原地，看起来像一只很大的鸟。',question:'就这十秒。咱们在镜头前干点什么？',
    a:['拍摄像师下班。','得。我从画面左边走，右边是个泥坑，我刚试过。','片尾有个背影，走了三步，回头说「你也下班啊」。'],
    b:['一起给飞过的鸟让路。','蹲下，蹲下！你头顶上还有一撮头发穿帮。','最后十秒里，两个人蹲得很低，笑声却把整片芦苇荡填满了。']}
}
export function shoreDay(g:Game,k:Site){
  const id=islands[k].lead
  const s=days[id],art=makeArt(id,'isle')
  const pass=station(g,k)?.tuned
  const ask={place:islands[k].name+' · '+s.title,lines:[
    ...revisit(g,id,!!pass),aside(g.partner===id?s.partner:s.friend),
    s.intro,me(({shen:'是你自己的声音？',xia:'你从第一层开始就在数台阶。',xu:'怎么挑了一张这么轻的？',lin:'你用什么纸折的？',chi:'一小片硅？',tao:'今天不拍鸟了？'})[id]),s.reply
  ],ask:s.question}
  return scene(art,id,{...ask,answers:[
    [s.a[0],{flag:'islandA-'+id,bonds:{[id]:8},morale:5},s.a[1]],
    [s.b[0],{flag:'islandB-'+id,bonds:{[id]:8},rep:4},s.b[1]]
  ]})
}
export function tapeScene(){
  return scene('squall','shen',{place:'灯塔 · 凌晨四点十七分',lines:[
    '燕尾港的录音里有一声咳嗽。这边也有。你看，连清嗓子以前吸进去的那口气都一样。',
    ['xia','我把塔上的旧喇叭拔掉了。你再听。'],aside('雨还在落。那只每天准点报到的「鸟」消失了。'),
    '守塔人说，小学搬走那年，孩子们怕他一个人值班闷，给他录了一盘学鸟叫的磁带。他把定时广播接到了起床的闹钟上。',
    me('卡里三年前留下的，也是这个？'),'嗯。我们已把重复的声音从有效记录里剔除了。老先生想借我的机器拷一份。'
  ],ask:'那只不肯迁徙的鸟，安顿在哪里好？',answers:[
    ['做一副床头耳机，给他留着四点十七分。',{flag:'bedside',cash:-3,morale:9,bonds:{shen:7}},'我去焊个定时器。再装一个可以赖床五分钟的按钮。'],
    ['征得大家同意，约孩子们回来重录。',{flag:'reunion',cash:-6,rep:8,outreach:8},'我算了一下。最小的那位现在应该也能自己坐船了。']
  ]})
}

export function shoreWeek(g:Game):Beat[]{
  const n=g.isles!.stations.length
  switch(g.week){
    case 23:return scene('marsh','xia',{place:'渡口 · 箱子上的粉笔字',lines:[
      n?'第一盏绿灯亮了。你猜我最后是怎么把梯子借来的？我答应给船长装个船舱噪声计。':'船长问梯子还要不要。我跟他说，先别收。你来燕尾港的时候，帮我扶着点。',
      '仓库刚来了一箱试制品。有的偏置电流大了点，拿去做船上的有线版本刚好。'
    ],ask:'咱们先试一小批？',answers:[
      ['分出十二批，留给海岛。',{stock:12,flag:'dockBox'},'我写个大大的「留」字。海图的留货线可得跟上，周末货车认数不认字。','库存 +12 · 仍按留货线出库'],
      ['接船长的订单。',{orders:24,cash:10,flag:'ferry'},'那我搭他的船回去。带两副耳塞，这回你跟我一起听。']
    ]})
    case 24:return scene('lin-work','lin',{place:'镜盐田 · 反过来的图',lines:[
      '昨天交给我的地图，北在下面。我以为印反了。直到今天跟着送盐的车开了一趟。',
      '他们沿堤走，先认哪边是水，再认哪边是岸。'
    ],ask:'地图上只剩一小块地方了。',answers:[
      ['画上渔民给礁石起的小名。',{rep:8,bonds:{lin:6},flag:'reefNames'},'那边叫馒头，挨着的叫半个馒头。看来画图的人刚好也饿了。'],
      ['标清哪里能靠岸，交给安装队。',{cash:17,morale:5},'少跑两趟空船。省下的油钱我记到项目账上。']
    ]})
    case 25:return scene('xu-work','xu',{place:'临津 · 船票背后',lines:[
      '今天有个买家问，能不能每天收到一张最新的鸟群落点图。他打算卖观鸟船票。',
      '守塔人看了合同，拿笔在那几个筑巢的地方画了圈。'
    ],ask:'我们给他哪一张？',answers:[
      ['只提供一周前的分区统计。',{rep:12,outreach:5,flag:'blurred'},'成交。他去改行程，我去把精确位置从导出表删掉。'],
      ['不做地图，卖船舱用的传感器。',{cash:12,orders:28,flag:'quietCabin'},'得给他讲讲怎么省电。海上最贵的东西，是一趟临时折返。']
    ]})
    case 26:return scene('beacon','shen',{place:'塔楼 · 风暴来临前',lines:[
      '明后两周，天气预报都在下雨。没有岸电和风机的站，得靠电池自己熬过来。',
      has(g,'oldTape')?'定时广播已经挪走了，今晚风声格外清楚。':'刚才是四点十七分。塔上的旧喇叭里有一声咳嗽，怎么听着这么耳熟。'
    ],ask:'趁最后一艘补给船还没走。',answers:[
      ['派船送备用电池。',{cash:-12,flag:'stormCells'},'收到。每个站留两格备用电，明早我把它接上。','支出 12 万 · 第 27 周各站额外补 2 格'],
      ['收回多余设备，岛上人员先撤。',{morale:12,rep:3,flag:'dryFeet'},'好。我把换档步骤留在海图里。记得切节能，没电的站会先歇一周。']
    ]})
    case 27:return scene('squall','xia',{place:'值班室 · 雨线',lines:[
      n?'门底下渗水了，先把插座架起来。今天有几路还在传？我把图放大。':'雨再大也得睡一会儿。还没建站的话，雨停以后得抓紧了。',
      ...(hired(g,'cheng')?[['cheng','风机那边有人接电话。要换电池喊我，我搭他们的船。'] as ['cheng',string]]:[]),
      '有个志愿者把被子抱到控制室，说他通宵能看六块屏。'
    ],ask:'今晚谁来？',answers:[
      ['我们轮流守，一人两小时。',{morale:-6,yield:5,bonds:{xia:8},flag:'watch'},'第一班我来。你少喝一杯咖啡，闹钟交给我。'],
      ['改成自动告警。给大家订几间房。',{cash:-9,morale:14,flag:'alarm'},'我把提示音调成了门铃。听见了不许给我点外卖。']
    ]})
    case 28:return scene('squall','lin',{place:'风雨第二夜 · 传真',lines:[
      '雨把值班记录洇开了。一排时间，中间有两格是空的。我问老人家那两格怎么填。',
      '他说，没听见就留着。说完，他给我画了一张小时候听见鸟叫的地图。',
      has(g,'reefNames')?'半个馒头也画上了。他说那时候还是整个的。':'你看，海平面后面还有一条很淡的铅笔线。'
    ],ask:'这张图，要带回去吗？',answers:[
      ['征得同意，附在监测报告里。',{outreach:9,rep:5,flag:'oldChart'},'我多晒一张给他。老人家说想贴在门背后，每天出门都能看见。'],
      ['画一张新的，送给守塔人。',{morale:10,bonds:{lin:8}},'这次我把北画在下面。就按他看海的方向。']
    ]})
    case 29:return scene('marsh','xu',{place:'重开航 · 空座位',lines:[
      has(g,'ferry')?'船长拿着我们的噪声计走进来，说终于找到那颗松掉的螺丝了。':'今天第一班船，来了一车提着工具箱的人。',
      '他们带了份补充采购单。数量按我们自己能交的填，报价已经写好了。'
    ],ask:'接多少？',answers:[
      ['先签三十六批。',{orders:36,cash:8,flag:'lateOrder'},'我在单子背面写个提醒，别把留在仓库的货算进去。'],
      ['推掉加单，给已有的板卡做复检。',{yield:7,stock:9,rep:4},'那九批返修的箱子可以拆封了。我来找仓库要钥匙。']
    ]})
    case 30:return scene('beacon','shen',{place:'天台 · 最后一盘磁带',lines:[
      has(g,'oldTape')?has(g,'bedside')?'老先生来电，说他按了七次赖床。':'孩子们回来了。最高的那个进门还得低头。':'海图里，三座站调谐好以后，把灯塔那路也接进来。咱们能查清那声咳嗽。',
      '耳机里刚过去一整群。我本来要在记录本上画个正字，回过神来，只画了一横。'
    ],ask:'你猜我分神想什么去了？',answers:[
      ['离我们上次出海，已经很久了。',{bonds:{shen:8},morale:8},has(g,'fix')?'嗯。临津港那盏总爱插话的灯，现在还亮着呢。':'嗯。回去以后，给大家放一天假，我们坐船去。'],
      ['有人想把整段都存下来。',{outreach:8,rep:6,flag:'fieldRecord'},'说对了。给岛上的小学一份。刻张光盘，他们的老机器还能读。']
    ]})
    case 31:return scene('marsh','xia',{place:'渡口 · 防潮箱',lines:[
      '灯塔要换班了。老先生往防潮箱里塞了两只搪瓷杯，叫我们最后一晚带上去。',
      g.shipped>=objective(g).ship?'客户的货齐了。天亮以前，咱们只管盯住那几盏灯。':'到昨晚，外售还差 '+(objective(g).ship-g.shipped)+' 批。今晚发完再对一遍账，最后一周别忘了看留货线。'
    ],ask:'还有两趟船。',answers:[
      ['带一箱封好的合格品上船。',{cash:-14,stock:21,flag:'extraLot'},'二十一批，封条是新的，手写的那张验收单别给我丢了。'],
      ['空出来，让值夜班的人早点回家。',{morale:15,rep:6,flag:'restBoat'},'我跟码头说一声。今天大家都能赶上晚饭。']
    ]})
    case 32:return scene('homeward','narrator',{place:'折青灯塔 · 过境夜',lines:[
      '两只搪瓷杯刚放上栏杆，白色的鸟群就从岛的背面涌了出来。',
      ['lin','你们把手电关掉。'],aside('灯一盏盏熄下去。有人在黑暗里轻轻碰了碰我的杯沿。'),
      ['xia',!n?'没架成站，今晚就靠耳朵了。你们听，翅膀底下那阵风。':!allClips(g)?'站里的录音还没收上来。大家先别动，我再听一会儿。':
        has(g,'oldTape')?'这回，咳嗽的是我。别剪，守塔人说他听得出来。':'站里收上来的那些声音，留一份给我吧。我想带回去，放给开船的师傅听。'],
      ['xu',g.stock?'船在等最后一批箱子，账我去结。你们再待一会儿。':'船要靠岸了，账我去结。你们再待一会儿。']
    ]})
    default:return []
  }
}
export const shoreEndings:Record<string,string>={
  '留给下一班船':'付清最后一张工资单，弦光微电没能再续租。那两只搪瓷杯留在了塔上，下一班人来的时候，应该还用得着。',
  '散落的绿灯':'海图上亮着的点太少。岛上的老师找来一张透明纸，沿着缺口把下一次想去的地方描了一遍。',
  '空着的两格':'站架好了，交回的有效录音却不够。守塔人把缺的那几格空着，提醒我们明年带足电池再来。',
  '最后一箱':'记录仪赶上了迁徙季，仓库的交付单却差了几笔。许曼宁把返程票改到周一，约好亲自去解释。',
  '潮汐年鉴':'观测站第一次交出完整的潮间带年鉴。首页印着一张燕尾港的照片，屋檐下有一个刚修过的窝。',
  '风过双拱':'外海的传感器连成一条弧。那年冬天，渔船上的人听到了从没靠岸过的鸟经过岛礁时的叫声。',
  '四点二十二分':'塔楼上的定时广播退役了。第二天清早，老人多睡了五分钟，打开窗，听见了一只真的鸟。',
  '重新点名':'从前来塔上录过音的孩子一个接一个报到。这一回，录音里有了他们各自的孩子，还有一位笑得直咳嗽的老人。',
  '候鸟归航':'六盏绿灯从燕尾港一直亮到外海。孩子们把地图翻过来，沿着鸟儿飞过的路线，给值夜班的人画了一条回家的路。'
}
export function shoreVerdict(g:Game){
  if(g.cash<0||has(g,'closed'))return '留给下一班船'
  const req=objective(g)
  if(g.isles!.stations.length<req.sites)return '散落的绿灯'
  if(allClips(g)<req.clips)return '空着的两格'
  if(g.shipped<req.ship)return '最后一箱'
  if(tunedCount(g)===6&&has(g,'oldTape')&&g.morale>=50)return '候鸟归航'
  if(has(g,'bedside'))return '四点二十二分'
  if(has(g,'reunion'))return '重新点名'
  return g.route==='harbor'?'潮汐年鉴':'风过双拱'
}
export function shoreFinale(g:Game){
  if(!coast(g))return []
  const place='折青群岛 · 归航'
  const end:Artwork=g.ending==='留给下一班船'?'squall':g.week<32?'beacon':'homeward'
  const out=[frame(end,place,'narrator',shoreEndings[g.ending])]
  if(g.ending==='候鸟归航')out.push(frame(end,place,'shen',has(g,'bedside')?'对了，那副耳机他还戴着。五分钟已经加到十分钟了。':'守塔人说，今年那盘磁带两面都录满啦。'))
  if(g.week===32&&g.cash>=0&&!has(g,'closed')&&(has(g,'sweetSound')||has(g,'otherEar'))){
    const tape=has(g,'oldTape')
    out.push(frame('crossing','归船 · 绿壳录音机','narrator',tape?
      '师傅的女儿发来一条语音。「第三个学鸟叫的是我。你们听见后面那声笑没有？我爸在窗外，拿糖纸逗我。」':
      '还有一段鸟叫，我们没能对上名字。我把存储卡裹进原来那张糖纸里，连同这十周的声音一起，交还给岸上等船的人。'),
      frame('firstlight','五点四十二分 · 另一边','narrator',has(g,'sweetSound')?
        '手机里传来两下敲话筒的声音。接着是师傅的笑声。有人在边上说，爸，你怎么每回都抢在火车前头。':
        '包里那副耳机，终于够得着两个人了。他们坐在码头的长凳上，一人一边，谁也没催谁摘下来。'))
  }
  if(has(g,'carriage'))out.push(frame('crew-pair',place,'cheng','我和杜若订了同一班船。这回是她抢到的靠窗，我负责拎两只箱子。'))
  if(g.partner&&has(g,'railPair')&&!has(g,'closed')&&g.cash>=0)out.push(frame('crossing','临津站 · 两张旧票','narrator',
    has(g,'harborPair')?'她把去栖川那天的票，从我外套口袋里摸了出来。摞上两张船票，正好垫稳窗边那张小桌。':'换乘通道口的钟慢了五分钟。她看着我笑。我们谁也没去提醒站务员。'))
  const order=Object.keys(days) as Lead[]
  for(const id of order.filter(p=>p!==g.partner).concat(g.partner?[g.partner]:[])){
    const later=g.week===32&&g.cash>=0&&!has(g,'closed')&&seriesOutro(g,id)
    if(later)out.push(frame(later.art,later.place,'narrator',later.text))
    const side=has(g,'islandA-'+id)?days[id].a:has(g,'islandB-'+id)?days[id].b:undefined
    if(side)out.push(frame(makeArt(id,'isle'),'后来 · '+cast[id].name,'narrator',side[2]))
    if(g.partner===id&&side)out.push(...finalPromise(id))
    if(g.partner===id)out.push(frame(makeArt(id,side?'isle':'end'),'码头 · 两张船票',id,{
      shen:'把耳机摘下来一下。下面这句只说给你，不录。',
      xia:'我的手有点凉。你别把手给我呀，我想要你那一整个口袋。',
      xu:'明天是星期天。我算过，晚一班船回去，正好可以一块儿吃顿早饭。',
      lin:'你往这边站一点。我想把我们俩的影子描在同一张票上。',
      chi:'我带了两只杯子。一路磕磕碰碰都没碎。回去以后，放一起吧。',
      tao:'镜头盖扣好了。这一次，你可以光看我。'
    }[id]))
  }
  return out
}
