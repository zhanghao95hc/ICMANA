import {cast,frame,has,leads,makeArt,pct} from './model.ts'
import type {Album,Beat,Game,Lead,World} from './model.ts'
import {aside,me,scene} from './scenes.ts'
import type {Line,Response} from './scenes.ts'
import {reserved} from './dateTime.ts'
import {nightTaken} from './lantern.ts'
import {deskScene} from './management.ts'
import {tokens} from './tokens.ts'
import {workplace,condition} from './workplace.ts'

type Direction=[line:string,reply:string,echo:string]
type Night={
  at:string,back:World,entry:string,lines:Line[],question:string,
  answers:[Direction,Direction]
}
type Plan={name:string,intro:string,stages:[Night,Night,Night],near:string,away:string}

// Deliberately separate from the professional commissions. Every reply has a
// specific consequence in the next scene. The third one returns on the ferry.
export const personal:Record<Lead,Plan>={
  shen:{name:'借一秒钟',intro:'修表铺下个月搬走。她想留住卷帘门升起以前，街上最安静的那一秒。',
    near:'你把录音机摆在我旁边以后，我多录了两条。都是你走近，又走远，再走回来。',away:'那台录音机我藏了个小机关。两只盘子一起转，右边那只比左边慢一秒。',
    stages:[
      {at:'金鱼巷 · 六点零一分',back:'firstlight',entry:'四周都关着门。沈知微蹲在人行道上，把麦克风从菜篮子底下探了出来。',
        lines:['你又笑。拿支架过来，卖菜的阿姨看见了就不肯吆喝。',me('你想录她卖菜？'),'我想录表铺开门。小时候我妈骑车送我上学，听见这扇门响，就知道要迟到了。',aside('里面有人咳了一声。她飞快地朝我比了个手势。')],
        question:'只剩一小截空带。麦克风朝哪儿？',answers:[
          ['贴在锁眼旁边。','咔哒。你听，比开门早一秒，有一串钥匙在找家。','你录的那串钥匙，师傅一听就说，第二把才是对的。头一把是他家的。'],
          ['对着来上学的那条路。','这个车铃我认得。你看，是不是一个红书包？','我听了好几遍那个车铃。蹬车的人每次到门口都放慢一点。师傅说，她现在是小学老师。']
        ]},
      {at:'阁楼 · 接错的一段磁带',back:'night',entry:'纸盒里有两只铝盘，一把小剪刀。她把磁带绕过我的指尖，叫我先别动。',
        lines:[me('手要麻了。'),'马上就好。糟糕。',aside('喇叭里，卷帘门哗啦一下。紧跟着是我的声音，很轻，很清楚。'),me('小沈，早。'),'没舍得剪。那天你来找我，这是第一句。'],
        question:'这句早安，接在哪儿？',answers:[
          ['接在片头。给师傅听听是谁来录他。','得介绍全了。这是沈知微，还有她那个连打招呼都压低嗓子的人。','师傅一听见那声早，就把窗推开了。他还以为你又站在外头。'],
          ['接在空白的另一面，只放给你。','那我要一整面。你明天也得来。','B 面已经有七声早安。星期三那句带着哈欠，我最喜欢。']
        ]},
      {at:'金鱼巷 · 最后一次开门',back:'city',entry:'搬家的卡车停在巷口。师傅把指针拨慢了一分钟，宣布这家店还能再开一分钟。',
        lines:['录音还差一秒，我本来想把最好听的那一秒剪下来。',me('现在呢？'),'现在想留给你。'],
        question:'红灯亮了。',answers:[
          ['跟她一起说一声早。','你抢拍了。重来，三，二……哎，师傅也跟着喊了。','再回金鱼巷那天，旧店已经换了招牌。我们推开门，新老板说了声早。沈知微笑着说，这一回，刚好合拍。'],
          ['我把话筒搁下，轻轻握住了她的手。','袖子擦过来了。你听，沙沙的。这一秒我要了。','她的闹钟从此只响一秒。袖口相擦的声音一过，她就翻过身，在被子底下找我的手。']
        ]}
    ]},
  xia:{name:'再绕一圈',intro:'夏岚从旧货市场推回来一辆柠檬黄的自行车。车主五十六岁，今天学第一课。',
    near:'小黄车就在我的工位边。昨天下班前，车筐里多了一颗糖。我姐说她可没动过。',away:'我把小黄车的车筐做歪了。按原车做的，特地没掰回来。',
    stages:[
      {at:'旧操场 · 两道粉笔线',back:'city',entry:'夏岚把车座降到底。她妈妈背着手，在跑道边一本正经地绕车走了两圈。',
        lines:['她说年轻时候没空学。前天夜里十一点，突然发消息来，还能学吗？',me('你怎么回的？'),'我说能。回完又爬起来，找了俩小时不带坡的地方。',aside('阿姨跨上车。左脚刚抬起来，右脚立刻着地，一脚也没蹬。')],
        question:'教练上场。你来搭把手？',answers:[
          ['我沿着弯道跑，给她看前面往哪儿走。','跑快点！她说看你那件花衬衫，比看白线容易。','我妈买了同一件花衬衫。她说以后她领骑，咱俩一抬眼就能看见她。'],
          ['我给车把系个铃铛。紧张就按一下。','叮。叮叮。行吧，今天先练一首。','楼下只要一响铃，我就知道该下楼了。我妈拿它当门铃使。']
        ]},
      {at:'修车摊 · 风从手心穿过',back:'office',entry:'小黄车被倒架在台阶上。夏岚用废铜丝弯出两个小圈，跟我比了比大小。',
        lines:['给她做个小的，庆祝第一公里。先搁办公室，给我过过瘾。',me('她骑出去了？'),'她早会了。是我没敢松手。',aside('她搓了搓右手上那道车座压出来的红痕。')],
        question:'明天练习，怎么把我这双手管住？',answers:[
          ['一只给我牵着。另一只拿秒表。','你可想好了，我一急，捏的就是你了。','我今天没带秒表。你两只手都借我一下。'],
          ['把相机端好了。她第一次拐弯，得有人拍。','好主意。你站终点，给我妈腾地方，别拍到自己往边上跳。','给你看。她过弯的时候把背挺得直直的，老神气了。我的手啊，一点都没抖。']
        ]},
      {at:'环海路 · 第十二个弯',back:'homeward',entry:'人行道上，夏岚的妈妈骑到树影尽头。她在弯外停下来，回过头，朝我们挥了挥胳膊。',
        lines:['她叫我们别跟了。',me('那咱们去哪儿？'),'我从小到大，出门从来是她在后头喊，慢点儿，慢点儿。'],
        question:'想想，还真得回她一句。',answers:[
          ['慢点儿啊！我们在这儿等你。','哎，怎么回事。明明是你喊的，我倒先想哭了。','港口新添了一条骑行道。每回路过第十二个弯，都有个人替夏岚朝海风里喊一声，慢点儿啊。'],
          ['岚教练，再教我一回转弯吧。','从零开始啊。手先放我腰上。喂，真放啊？','夏岚写给我的结业证只有七个字，转弯合格，准搭车。落款按了一颗沾着链条油的小指印。']
        ]}
    ]},
  xu:{name:'星期天的零头',intro:'许曼宁把一台不会找零的点唱机搬进了唱片店，还想让我入个股。',
    near:'你挑的位置好。点唱机就在我旁边，谁来挑唱片，我隔着屏幕都看得清。',away:'那台小点唱机背后有个暗格。第一笔入股的钱我没舍得花。',
    stages:[
      {at:'唱片店 · 一枚硬币',back:'city',entry:'许曼宁用高跟鞋抵着一扇小门，从投币口里抖出一枚游戏币。',
        lines:['别问收入。开张两年，今天才收到第一块钱。',me('拿这枚币，能点什么？'),'挑一张唱片，把一整面都留给你。',aside('她找了张空白收据，亲笔写下我的名字。在“合计”那一栏，她停了很久。')],
        question:'我的第一位股东，想用什么付账？',answers:[
          ['我来替你守一个星期天。','成交。到时电话我会关机，门口打烊的牌子归你管。','上周日让你看店，卖出去三张，借出去七张。我把账本合上了。别说，你比我会开这家店。'],
          ['把我下个月每周日的早餐都押在你这儿。','我要吃巷口那家蒸饺。头一屉，晚五分钟我就不认账。','卖蒸饺的阿姨问我，怎么有个人一到周日就在她门口转悠。她以为遇上了同行。']
        ]},
      {at:'唱片店 · 没寄出的催款单',back:'night',entry:'灯箱修好了，里面那圈暖色的灯一格格亮起来。她把一张旧收据埋进了点唱机的木底座。',
        lines:['今天我差点把店盘出去。房东提了一成租，我坐在这里算了半个下午。',me('算完了吗？'),'算完了。最舍不得的居然是那两张没人坐的椅子。每次忙疯了，我都想，总有一天能坐在这儿看一下午雨。'],
        question:'借我一支笔，我再添一行。',answers:[
          ['把星期天的下午列进固定开支。','要列两份。一份费用，另一份，家属陪同。','我真按你说的列进去了。今天那一栏，写的是陪家属看雨。'],
          ['那两张椅子贴上预订。两个人，今天下午。','外面可没下雨。等一下，我有一张录着雷阵雨的碟。','下了一刻钟的雨，翻面就出太阳。上回那张碟，我做了张小小的封套。']
        ]},
      {at:'临街橱窗 · 欠条',back:'office',entry:'街灯亮了。许曼宁把一枚硬币放在桌上，指腹一弹，它转着圈朝我滚来。',
        lines:['我想清楚了。房租我付得起。星期天这几个小时，得有人替我把门。',me('你面前就有一个。'),'那好。最后一项要你签字。'],
        question:'我欠你一次找零。现在给吗？',answers:[
          ['找我一支舞的时间。','好。你往左迈。是你的左边，许总的脚已经被踩了一回了。','每到星期天打烊，隔壁总听得见椅子搬开的声响。跳到一半，许曼宁会贴着我耳朵提醒，左边。'],
          ['先欠着。下个星期天我来收利息。','你跟谁学的？算了，我知道。把手伸出来，我先付一点。','她把欠条写满了一整本。第一张是一个轻得像找零的吻，最后一张只写了四个字，永不结清。']
        ]}
    ]},
  lin:{name:'第七扇窗',intro:'老楼要换窗，林听雨找我借了一块跟窗玻璃一样大的蓝晒纸。',
    near:'从座位看过去，画架上的窗刚好对着真窗。早上的云从这一格走进另一格。',away:'画架下边有我刻的小刻度。晒过多少天晴，我就加上一道。',
    stages:[
      {at:'榕树里 · 空楼梯',back:'city',entry:'林听雨站在旧楼门口，低头数着一叠裁好的纸。六张不多不少。她又数了一遍。',
        lines:['一楼到六楼，一层一扇。为什么我总记得还有一扇？',me('你小时候住几楼？'),'五楼。外婆住二楼。我给她送汤，每下一层就把碗从左手换到右手。',aside('她把空碗托在掌心的样子比给我看。')],
        question:'从哪里开始找？',answers:[
          ['从二楼往上。假装外婆喊你回去添一碗。','她不会这么喊。她会说，碗底还有块肉，小花猫回来一下。','我把你学外婆喊人的话说给我妈听。她笑了半天，托我把这个绰号也告诉你。小花猫的那位，叫小馋猫。'],
          ['把碗递给我。你闭上眼，数一次台阶。','十七，十八……慢点。这里当年有条缝，迈过去。','我照你说的又走了一趟。数了六层半。那半层，原来藏在一楼下面。']
        ]},
      {at:'半地下室 · 铜扣',back:'loft',entry:'半层楼梯的尽头，晾衣绳垂在半空。墙上的小窗只有半扇，另一半被一排藤萝遮住了。',
        lines:['小时候一推开，就能看见下班回来的人。先看见鞋。',me('所以这就是那一扇？'),'嗯。还得有个我，趴在这里等。',aside('我们把感光纸铺在小木架上。她弯下腰理藤叶，袖口的铜扣掉在了纸上。')],
        question:'要拿起来吗？',answers:[
          ['留着。它会在纸上开一扇小圆窗。','那把你的手也放上来。指尖挡住一半，像月亮。','那粒扣子晒出来只有一道月牙。你指尖那半边，我一看就认得。'],
          ['我给你别上。藤萝放低一点，靠着窗沿。','别歪了。没关系，你把另一边也别歪一点。','昨天把那件外套带去洗，店员问我要不要把袖口改正。我说这是有人特意别的。']
        ]},
      {at:'榕树里 · 蓝色的小路',back:'garden',entry:'七张蓝晒叠起来，刚好有一道细细的白，从一楼的小窗一直通到屋顶。',
        lines:['我原先是要留在楼里，送给下一家搬来的人的。',me('现在舍不得了？'),'想留一张给我们。以后搬多少次家，都带上它。'],
        question:'你想要哪张？',answers:[
          ['二楼那张。回家晚了也有汤喝。','记好，回家的时候要喊我。我要从窗户看你进门。','新家的窗台只能放下两只碗。林听雨把二楼那张纸贴在旁边。端碗的时候，我们的手肘总得碰一下。'],
          ['最小的那扇。刚好够两个人挤一挤。','那我们从这里往外看。看见什么没有？楼下那双鞋，是你的。','那扇小窗被她装进了玄关。回来的人一脱鞋，就会看见蓝纸上两颗小小的鞋印。']
        ]}
    ]},
  chi:{name:'半炉海水',intro:'工房最后一炉有个空位。池晚晴留了两张号牌，一张给我，一张给一位很久没见的人。',
    near:'工作台旁边的灯一亮，玻璃里的气泡落在我手上。我拿笔尖戳它，戳了好几回。',away:'玻璃灯里的两粒小气泡，有一粒是我留下的。猜猜另一粒是谁的。',stages:[
      {at:'潮生巷 · 旧号牌',back:'night',entry:'柜台下有只铁皮饼干盒。池晚晴取出两枚木牌，拿袖口擦掉数字上的灰。',
        lines:['师父搬走前，问我愿不愿意留下来跟他做。那会儿，我刚收到第一份录用通知。',me('后来呢？'),'我只发了句，对不起。前阵子他给我寄来一袋碎玻璃。连张纸条都没有。',aside('盒子里叠着块干净的蓝布。她隔着布捏了捏碎片。')],
        question:'你觉得他想让我做什么？',answers:[
          ['先看看玻璃拼起来像什么。','你接得对。是只鱼，缺的那块还在我家。我学徒的时候摔的。','我们拼的那只鱼，我拿去给师父看了。他说当年他也手滑，就让我一个人挨了骂。'],
          ['打个电话问他。要不，我先拨？','你帮我拿着。我怕他一接通，我就先挂了。','上次你替我拿着电话，我没听见那头说什么。回去才知道，他忙着摘手套，把手机也掉进茶缸了。']
        ]},
      {at:'退火炉 · 一张矮凳',back:'workshop',entry:'门口的矮凳上，老师傅坐了十分钟。池晚晴把他那双旧护目镜擦了一遍，又擦了一遍。',
        lines:['他说这炉温度漂亮。跟我说想学做玻璃那天，一模一样的话。',me('要去把他请进来吗？'),'刚请了。老头儿说先把活干完，别拿他当客。',aside('隔着观察窗，一弯蓝缓缓沉进另一弯蓝里，边缘排着两粒小小的气泡。')],
        question:'这盏灯的名字还没起。',answers:[
          ['就叫半炉海水。空下的一半，下次再来。','好。下次让他做，我要去外面坐那张矮凳。','他把下回开炉的日期写在灯座下边了。说好了，另外半炉他包。'],
          ['写上你们两个人的名字。','得写三个。别往后躲，刚才给矮凳垫纸的人也算。','师父看见底座上你的名字，跟我要了你的电话。往后要是逢年过节收到一只玻璃杯，你可别退回去。']
        ]},
      {at:'潮生巷 · 灯芯',back:'office',entry:'灯罩是凉的。她把一只手摊在底下，蓝光照亮了指腹上浅浅的纹路。',
        lines:['你知道师父寄玻璃来的时候，两张号牌背面写着什么吗？',me('什么？'),'一张写的是周三回来。另一张，写的是，带他一起。'],
        question:'周三，你有空吗？',answers:[
          ['有。我去学做第一只杯子。','手别太稳。头一只歪得厉害，往后才舍不得扔。','我的第一只杯子斜得装不住水。池晚晴把它放在灯下，插了三枝细细的满天星。'],
          ['有。咱俩先去买把高一点的凳子。','那我们自己坐小的。你膝盖高，得让我靠一下。','工房门口多了一把靠背椅。两张矮凳还在，下雨天坐得很近，挤在一小片屋檐下。']
        ]}
    ]},
  tao:{name:'请多坐一分钟',intro:'陶映要给一部已经放了二十年的家庭电影补个片尾。只缺一个从没入镜的人。',
    near:'放映机在我桌边转的时候，屏幕上有个小光点。我第一次看见，还以为谁在喊开拍。',away:'放映机背后那道划痕是我描上去的。跟外公那台一样。',stages:[
      {at:'长青照相馆 · 画框外',back:'studio',entry:'卷帘门放到一半。银幕上，一个扎冲天辫的小姑娘捧着蛋糕，一年比一年高。',
        lines:['七岁，八岁，九岁。你看我脚底下。',aside('每年生日的画面里，都有一只手伸进来，往她脚下垫一张厚报纸。'),'外公。怕我奶油掉地上。他拍了我们二十年，我找遍家里的带子，只找到这只手。'],
        question:'怎么让他坐到镜头前？',answers:[
          ['借口拍证件照。请他帮我们试灯。','他肯定要亲自调。趁着他挑我毛病，咱们就开机。','你那招真灵。我说试灯，他连熨好的白衬衣都带来了。'],
          ['我们拍场空椅子。他看不过去，会自己过来。','你怎么这么了解他？刚才那张凳子他已经来扶正三次了。','那把椅子他扶了第四回。扶着扶着，他干脆坐下了。']
        ]},
      {at:'放映间 · 漏掉的台词',back:'night',entry:'放映轮慢慢转了一圈。画面里的老人冲我们摆摆手，嘴唇动了两下。',
        lines:['电池盒松了。前面半分钟，光有画面，没声音。',me('我记得他说了什么。'),'你先别告诉我。那天我躲在机器后边，特别想哭。没敢看他。',aside('她把手盖到暂停键上，指缝里漏出一小片白光。')],
        question:'要不要补录一条？',answers:[
          ['留着这段静的。让你看完，想说什么再说。','那我想坐在这里多看一分钟。你也别走。','静的那一段，我听见自己吸鼻子的声音。外公看了三遍，说音响不错。'],
          ['给他一支话筒，让他自己来配。','他年轻时候，可是在镇上给露天电影念过片头的人。','我给了他半分钟。他录了两秒。剩下的全是他拖着板凳朝我们走的声音。']
        ]},
      {at:'长青照相馆 · 把灯留着',back:'premiere',entry:'银幕上的老人伸出那只有点皱的手，朝画面外招了招。陶映把头靠在我肩膀上。',
        lines:['我知道他说什么了。',me('你说。'),'他说，小映啊，坐过来。',aside('银幕暗下去。前排有人回过头，还是那个招手的姿势。')],
        question:'片尾还空一分钟。',answers:[
          ['我按下定时键，跟她一块儿跑了过去。','椅子不够啦。没事，咱们挤一挤。','后来每次放完片子，大家都多坐一分钟。最后一排的椅子空着，前排三个人挤得有点傻。'],
          ['我把摄影机递给他。请您再拍我们一次。','外公，先别录。我有句话，想跟他贴近了说。','片尾的两个人一直在说悄悄话。陶映把那条音轨收在了家里。外公从来没问过她说的是什么。']
        ]}
    ]}
}

const answerKey=(p:Lead,index:number,choice:0|1)=>'duet-'+p+'-'+index+'-'+choice
export const duetStart=13
export function duetLock(g:Game){
  if(g.phase!=='plan')return '请返回办公室'
  if(!g.partner)return '需要先确定恋爱关系'
  if(g.meetings[g.partner]<4)return '先和她完成第四次私人邀约'
  if(g.week<duetStart)return '第 13 周开放'
  if(g.duet?.weeks.length===3)return '计划已完成'
  if(nightTaken(g))return '本周已经赴约'
  if(reserved(g))return '今晚有约，可在短讯中改期'
  return ''
}
export function progressOf(g:Game,p:Lead){
  return personal[p].stages.map((s,i)=>{
    const selected=([0,1] as const).find(n=>has(g,answerKey(p,i,n)))
    return selected===undefined?undefined:s.answers[selected]
  })
}
export const besidePartner=(g:Game,p:Lead)=>condition(g.company,p).nearby.includes(tokens[p].key)
export function meetTonight(g:Game):Game{
  if(!g.partner||duetLock(g))return g
  const n=structuredClone(g),p=g.partner
  const state=n.duet??={id:p,weeks:[]}
  const i=state.weeks.length,plan=personal[p],s=plan.stages[i]
  const echoes=progressOf(g,p)
  const keepsake=tokens[p]
  state.weeks.push(n.week)
  const home=n.company.workplace=workplace(n.company)
  const old=home.mood[p]??65
  home.mood[p]=pct(old+8)
  n.entries.push('两人计划 · '+plan.name+'　'+cast[p].name+' · 第 '+(i+1)+' 晚 · 心情 +'+(home.mood[p]-old))
  if(i===1){
    for(const f of Object.values(home.floors))f.owned[keepsake.key]=1
    n.entries.push('双城各收到一件「'+keepsake.name+'」。到装修仓库摆放，摆在她工位附近，会改变下一晚的对白。')
  }
  const art=makeArt(p,'together')
  const answers:Response[]=([0,1] as const).map(k=>{
    const [label,reply]=s.answers[k]
    const effect={flag:answerKey(p,i,k),bonds:{[p]:5}}
    const lines:Line[]=[reply]
    if(i===1)lines.push(aside('回到公司，我们在两座办公室的仓库里各放了一件「'+keepsake.name+'」。下次见面前，可以先把它摆到她的工位边。'))
    if(i===2)lines.push(aside('我把这三个晚上的事写成了一本小册子，在扉页上留下两个人的名字。'))
    return [label,effect,lines]
  })
  const lines:Line[]=[]
  if(i)lines.push(echoes[i-1]![2])
  if(i===2)lines.push(besidePartner(g,p)?plan.near:plan.away)
  return deskScene(n,[frame(s.back,s.at,'narrator',s.entry),
    ...scene(art,p,{place:s.at,lines:[...lines,...s.lines],ask:s.question,answers})])
}
export function duetEnding(g:Game):Beat[]{
  const p=g.partner
  if(!p||!g.duet)return []
  const reply=progressOf(g,p)[2]
  if(!reply)return []
  return [frame(makeArt(p,'together'),'两人计划 · '+personal[p].name,'narrator',reply[2])]
}
export function duetRecord(g:Game,p:Lead){
  return personal[p].stages.map(s=>g.history.filter(f=>f.place===s.at))
}
export function isPersonalBeat(g:Game,place:string){
  return !!g.duet&&personal[g.duet.id].stages.some(n=>n.at===place)
}
export function saveBook(album:Album,g:Game):Album{
  const p=g.partner
  if(!p||g.duet?.weeks.length!==3||g.phase!=='plan'||personal[p].stages[2].at!==g.history.at(-1)?.place)return album
  const book=duetRecord(g,p)
  const old=album.books?.[p]
  if(book.some(v=>!v.length)||old&&JSON.stringify(book)===JSON.stringify(old))return album
  return {...album,books:{...album.books,[p]:book}}
}
export function duetOK(g:Game){
  const d=g.duet
  if(d===undefined)return !g.flags.some(f=>f.startsWith('duet-'))
  if(!d||!leads.includes(d.id)||d.id!==g.partner||g.meetings[d.id]!==4||!Array.isArray(d.weeks)||!d.weeks.length||d.weeks.length>3)return false
  let last=duetStart-1
  const matching=new Set<string>()
  for(const [i,w] of d.weeks.entries()){
    if(!Number.isInteger(w)||w<=last||w>g.week||g.evenings?.some(e=>e.week===w))return false
    const a=answerKey(d.id,i,0),b=answerKey(d.id,i,1)
    const answered=Number(has(g,a))+Number(has(g,b))
    if(answered!==1&&!(answered===0&&w===g.week&&g.phase==='read'&&g.script.some(s=>s.place===personal[d.id].stages[i].at&&s.options?.length===2)))return false
    matching.add(a);matching.add(b)
    last=w
  }
  if(g.flags.some(f=>f.startsWith('duet-')&&!matching.has(f)))return false
  return d.weeks.length<2||['bay','river'].every(k=>g.company.workplace?.floors[k as 'bay'|'river'].owned[tokens[d.id].key]===1)
}
