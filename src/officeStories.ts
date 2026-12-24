import { cast, has, makeArt, profiles, sequel } from './model.ts'
import type {Beat,Campaign,Game,Lead,Staff,Town} from './model.ts'
import {built, channels, staff, townName} from './enterprise.ts'
import type {LetterKey} from './management.ts'
import {aside, me, scene} from './scenes.ts'
import type {Sequence} from './scenes.ts'

export const noteTitles:Record<LetterKey,string>={
  chi:'温箱停了一分钟',tao:'采访前五分钟',du:'第十九班车',cheng:'错过的一站',gao:'第一张废稿',su:'天台的夜宵',
  'chi-field':'盐从哪里来','tao-field':'留在铁门外的镜头',pair:'两个人的末班车'
}
export function recruitIntro(id:Staff,town:Town){
  const second:Record<Staff,string>={
    chi:'这片蓝玻璃，你别碰边儿，容易划手。等过了温循，我再把结果给你看。',
    tao:'再借你一会儿。就站这里，朝门口看。好！工号没领到，片头有了。',
    du:'钥匙先借我。我看看库里哪些箱子还没拆。凡是没拆的，我都能试着给你退掉。',
    cheng:'插座留一个就成。对了，你们这边寄到栖川的车票……会有人来报销两张吗？',
    gao:'来，笔给你。我把这张图看了五遍，你要能挑出错，今天这顿我请。',
    su:'薄荷先放我桌上吧。等它长大点儿，我给每张桌子都分一盆。'}
  return scene(id+'-cover' as `${Staff}-cover`,id,{place:townName[town]+' · 报到',lines:[
    aside('我把写着“'+profiles[id].name+'”的门卡递过去。入职单上，'+profiles[id].role+'那一栏终于有人签了字。'),
    staff[id].quote,second[id],
  ]})
}

export function staffStory(g:Game,id:LetterKey):Beat[]{
  switch(id){
    case 'chi':return scene('chi-work','chi',{place:'试验间 · 冷与热',lines:[
      '先别开箱。看右上角，那块雾斑只有开盖之前才看得见。',
      me('你今天来得这么早？'),
      '昨晚关门前我把窗上那块玻璃擦了三遍。今天六点的照片里，又有一块白。',
      aside('她把两个样品盒重叠。那条白线，随着其中一个盒子缓慢转了半圈。'),
      '看来裂的是盒子。我要是把这事写进报告，组里会笑我一礼拜。'
    ],ask:'你觉得呢？',answers:[
      ['让我也在报告上画个圈。咱俩一起丢脸。',{bonds:{chi:9},rep:3,flag:'boxRing'},'行。你把圈画圆点。过两天要拿这个给新来的讲课。'],
      ['给每个盒子编个号，再做一次盲测。',{bonds:{chi:5},...(sequel(g)?{qualification:7}:g.tapeWeek?{yield:3}:{verify:7})},'我早上印的标签用得上了。给，第一组你来摆。']
    ]})
    case 'tao':return scene('tao-work','tao',{place:'试拍 · 镜头后面',lines:[
      '先问个简单的。你们公司哪样东西最贵？',me('光刻版？'),
      '许总说是她那张有时候收不回来的嘴。夏岚说是上礼拜烧掉的半块板子。',
      aside('她把场记板合上，不知从哪里摸出一张旧房租收据。'),
      '我蹲在门口看了半天。你们每个人进来都摸一下门框。'
    ],ask:'我能把这里当片头吗？',answers:[
      ['能。那是第一间办公室的门牌，搬家也带着。',{outreach:8,bonds:{tao:8},flag:'doorFilm'},'我就知道有故事！你往后退两步，再进来一次，千万别笑。'],
      ['先拍那块烧坏的板子，片尾再回到门口。',{rep:7,bonds:{tao:6}},'好。等夏岚吃完饭再找她，她饿着的时候会把整件事怪给电源。']
    ]})
    case 'chi-field':return scene('chi-field','chi',{place:'白礁 · 海堤',lines:[
      has(g,'boxRing')?'还记得那两个圆圈吗？今天又得劳烦你画一个。':'盒子我都编好号了。你摸摸第三个的边儿。',
      '不是沙子。昨天这里干干净净的，今天落潮，白了那么一小圈。',
      aside('她把盐晶夹到光下，递过来一片发乌的铜。'),
      '有一批外面的接头没扣紧。报告我写了，正在想怎么开口。'
    ],ask:'第一通电话打给谁？',answers:[
      ['先找码头，让他们把备用接头带上。',{rep:7,bonds:{chi:7}},'备用件就在我车里。你来开，到了我先去跟师傅说。'],
      ['我去通知供应商，你把样品带回去。',{cash:12,bonds:{chi:5}},'嗯。旧接头别给他们带走，我想留一只，给下回的人看。']
    ]})
    case 'tao-field':return scene('tao-field','tao',{place:'临津 · 老船厂',lines:[
      has(g,'doorFilm')?'门框那段我剪好了。拍完咱们这扇门，我就想起这座厂。':'烧坏的板子拍完了。今天想补一个收工的镜头。',
      '原来五点一到，这道门就全是自行车铃。今天值班的师傅说，钥匙明天要交回去了。',
      me('花送他？'),'嗯。他没答应出镜。咱们就等一会儿，给他录个关门声。'
    ],ask:'你来拿一下相机。拍什么好？',answers:[
      ['就拍地上那块亮光，等门把它合上。',{outreach:8,bonds:{tao:8},flag:'cutLight'},'懂行啊。待会儿把手给我，我想记住你第一次掌镜的样子。'],
      ['花留在这儿吧，让师傅自己挑什么时候关。',{morale:7,bonds:{tao:7}},'好。咱们去对面吃红豆冰，赶在天黑之前回来。']
    ]})
    case 'du':return scene('du-evening','du',{place:'栖川站 · 候车厅',lines:[
      '我算过了。十九班车，没一次能同时下班。',me('这两张票……'),
      '那年程屿给我们送样，他第一次来栖川，硬说自己认得路。凌晨三点，蹲在江对岸给我打电话。',
      '后来呢，我总替他多买一张票。他以为公司给报。我没跟他讲。'
    ],ask:'明天能把我的班往前换两个钟头吗？',answers:[
      ['可以。请他吃碗面，票的事自己说。',{flag:'duTrain',morale:6},'他不吃葱。算了，这回我偏要问他吃不吃。'],
      ['把出差时间留给自己吧，我帮你接最后一单。',{rep:5,flag:'duSpace'},'谢谢。原来在车站坐着，什么也不用做，也挺好的。']
    ]})
    case 'cheng':return scene('cheng-evening','cheng',{place:'栖川 · 江岸小摊',lines:[
      '一份不放辣，一份不要葱。……哦，是你啊。坐。',me('你不是说马上赶末班车？'),
      '等个人。她每次来这边，给我留两张票，我就知道还有一张是她的。',
      '我怕喊她，她真就把工作丢下了。也怕不喊，她哪天就不来了。'
    ],ask:'你说，这碗面还能热多久？',answers:[
      ['趁热告诉她，你一直留着那张票。',{flag:'chengWait',morale:6},'我拨了。你坐远一点儿，我嗓子容易打结。'],
      ['问问她想几点来。凉了，再煮两碗。',{flag:'chengAsk',rep:4},'老板，借一下插座。手机快没电了，今天得等到她回。']
    ]})
    case 'gao':return scene('gao-evening','gao',{place:'研发室 · 一张废稿',lines:[
      '别摊太快，快二十年的纸了。看这条线。',me('走到半路，怎么断了？'),
      '第一次画版图，漏了一截。小组里十几个人，我那天光跟他们说了对不起，没敢说漏在哪儿。',
      '自己带学生以后，每次开课都想把这张拿出来。拿出来了，又塞回去。'
    ],ask:'明早轮到我开场了。你帮我挑一张？',answers:[
      ['就这张。让大家找，找出来你请早饭。',{rep:6,morale:9,flag:'lesson'},'行。油条不许超过两根。还有，第一道题，你可不许举手。'],
      ['把修过的那张也放一起。',{...(sequel(g)?{qualification:9}:g.tapeWeek?{yield:4}:{layout:10})},'还是你细心。我把后来多绕的那一小圈给他们描红。']
    ]})
    case 'su':return scene('su-evening','su',{place:built(g,'garden')?'总部 · 屋顶花园':'隔壁楼 · 天台',lines:[
      '请问，最近深夜十二点，谁偷吃了我藏在茶水间的最后一个饭团？',
      aside('我默默举了手。她扑哧一声，从篮子里又拿出一只。'),
      '那天在冰箱里贴了张纸。谁最后走，帮我写下想吃什么。你猜最多人填的什么？',
      me('肉松？'),'回家吃。'
    ],ask:'我想试一周，晚上七点关大灯。',answers:[
      ['就从今天开始。你也早点回去。',{morale:17,flag:'seven'},'那你走前头。别想趁我下楼又偷偷溜回去。'],
      ['让大家轮流值班，第二天补休。',{morale:9,cash:8},'那我把夜宵分成两份。老板那一份，我多捏点肉松。']
    ]})
    case 'pair':{
      const place='栖川站 · 两张车票'
      const warm=has(g,'duTrain')||has(g,'chengWait')
      const words=g.company.jointWeeks>=2?'同一张桌子对了两周的账，他们这回把车票也对上了。':'隔着两座城接力传了几次测试箱，两张票终于订在同一天。'
      return [...scene('train','du',{place,lines:[
        aside(words),warm?'他知道。原来他每次都知道。':'他问我想几点来。你猜，我过去的时候，他已经等了多久？',
        ['cheng','三分钟。嗯……还有前面两班车。'],me('这次还赶吗？')
      ]}),frameForPair(g,place)]
    }
  }
}
function frameForPair(g:Game,place:string):Beat{
  return {art:'train',place,who:'cheng',text:'今天的交接单，我俩都签完了。明天能休同一天吗？',options:[
    {label:'能。我来值班。今天那趟车，别再错过了。',note:'成全两人 · 士气 +12',effect:{flag:'carriage',morale:12},answer:[
      ...scene('crew-pair','du',{place,lines:[aside('杜若把两张票并在一起。他犹豫半天，轻轻挪了挪，把自己的肩膀送到她脸旁边。'),
        '先说好，明天这顿面我请。', ['cheng',has(g,'duTrain')?'老板问我好几次，杜若到底吃不吃葱。我说留着，得让她亲口问我。':'明天我还想牵你的手。可以吗？'],
        '我买的是往返票。你自己算算，有多少时间。']})
    ]},
    {label:'给你们各放一天。行程让你们自己定。',note:'知己同行 · 口碑 +6',effect:{flag:'friendsRail',rep:6},answer:scene('train','du',{place,lines:['那就先回家。程屿，明年还来？',['cheng','一定来。那张没用完的票，下次我请你。'],aside('他们交换了两张旧票。各去一边的站台，又同时回头，笑着朝对方挥了手。')]})}
  ]}
}

const beforeStage:Record<Lead,[string,string,string,string,string]> = {
  shen:['耳机里有一点回声。说句只有我知道的话，试试。','我说了她在船上听过的一句老吆喝。她垂下眼，笑得肩膀都在动。','八毛一张。好，我听得清。第一段，你想让我给他们听什么？','把最轻的那道波放大，留十秒安静。','讲你第一次听海的故事。'],
  xia:['快！你替我按一下。我说的是试按，这玩意儿怎么已经把幕布升起来了？','我接过翻页器。台下响起稀稀拉拉的掌声，她索性朝他们挥了一圈手。','喂，咱们还剩一次机会。你点哪个？','先让客户看看跌落测试的慢动作。','请刚才鼓掌的那位先生上来试。'],
  xu:['别替我添。我拿着空杯子，走到哪儿都有人先来跟我打招呼。','她用杯沿轻轻碰了一下我的袖扣。台上，主持人念到了我们的公司。','头一张大单，咱们想怎么接？','报清楚交期，接受小批量试单。','先请他们来看看我们第一间办公室。'],
  lin:['这个别在左边好看吗？再往上半寸。嗯，刚好。','银杏叶的叶脉在灯下展开。我才看见，叶柄的尽头印着一小圈金色焊盘。','想把它投到屏幕上。底下那行字，你帮我选。','从第一条线，到第一颗芯片。','把画这片叶子的人也写上去。'],
  chi:['托住我的手肘，别碰针脚。就这样。你现在能看见我的手在抖吗？','她掌心那颗样片稳得很。反倒是我，在她转过头的时候差点碰倒话筒。','有一张失败截面的照片。我给它留了位置。放吗？','放。顺便翻到我们改过的那个版本。','放。你来告诉他们那个气泡像什么。'],
  tao:['哎，别看台上。那里马上会有一位很会说话的陶导演。','她举起相机。我在取景屏里看到了我们两个人挨得很近的影子。','趁她还没上去，给我一句开场白？','让第一位用样机的师傅先说。','就从那两个影子开始，今晚你也入镜。']
}
export function campaignStory(g:Game,k:Campaign,p:Lead):Beat[]{
  const spot=channels[k].name
  const name=cast[p].name
  if(k==='release'){
    const [first,narr,ask,work,life]=beforeStage[p]
    if(has(g,'launch-'+p))return scene(makeArt(p,'gala'),p,{place:'临津港 · 再次登台',lines:[
      has(g,'live-'+p)?'上次来，他们问的问题，我们都准备好了。这次轮到我问他们了。':'上次那张照片寄到公司了。那天笑得那么开心，我自己都不记得。',
      aside(name+'朝我比了个手势。我按下开关，台下安静了下来。')
    ]})
    const s:Sequence={place:'临津港 · 发布会后台',lines:[first,aside(narr)],ask,answers:[
      [work,{rep:7,flag:'live-'+p},'好。等我说到这里，替我把台灯调暗一点。'],
      [life,{outreach:5,bonds:{[p]:7},flag:'behind-'+p},g.partner===p?'我就知道你会选这个。散场别先走，第一支舞留给我。':'行，给你留个靠前的位置。待会儿我抬头，得看见你。']
    ]}
    return [asideBeat('premiere','临津 · 新品发布会','在后台走过三遍之后，我还是数错了一阶台阶。台下的人并不知道，灯亮起来之前，我正紧紧攥着一截帘子。'),...scene(makeArt(p,'gala'),p,s)]
  }
  if(g.company.media.some(x=>x.kind===k))return []
  const detail:Record<Exclude<Campaign,'release'>,Sequence>={
    journal:{place:'弦光微电 · 编辑桌',lines:['那张图，客户看完回了我四个字。',me('不感兴趣？'),'求原始值。整整一页参数，我排了两小时，他要一张实验记录。'],
      ask:'咱们下一期发什么？',answers:[['把测量条件和失败的曲线一起放出来。',{rep:6,flag:'rawArticle'},'我去给那几条毛刺标上时间。看看他们会不会先认出来。'],['做一段给第一次接触芯片的人看的拆解。',{outreach:5},'借你手边那枚硬币，让大家知道这东西有多小。']]},
    fair:{place:'临津 · 展台',lines:[aside('开馆才二十分钟，最受欢迎的竟然是我们垫桌脚的旧板子。'),'有位师傅来回看了三次。他说，这个他在家修得来。'],ask:'等他下次回来，咱们让他试什么？',answers:[
      ['把样机拆给他看看。',{rep:6},'我去借套螺丝刀。咱们又不赶时间，慢慢拆。'],['留他一块旧板，请他帮我们讲讲。',{outreach:5},'行。我把凳子搬来，刚才旁边有好几个想听的。']]},
    roadshow:{place:'栖川 · 流动展台',lines:['三箱器材到了两箱。最沉的那一箱停在桥对岸，说是地址上少了一个“北”字。',me('还有多久？'),'等它过桥，第一批客人怕是要走了。'],ask:'现在能用的只有我手里这一块。',answers:[
      ['那就拆成小组，一个一个教。',{rep:8,morale:-3},'好，纸笔在我包里。你负责记下每一家想改的地方。'],['去桥那头，边走边演示。',{outreach:7},'这个我喜欢。先找一家卖冰粉的，我看他们都快走不动了。']]}
  }
  return scene(makeArt(p,'work'),p,{...detail[k],place:detail[k].place+' · '+spot})
}
function asideBeat(art:'premiere',place:string,text:string):Beat{return {art,place,who:'narrator',text}}


type Weekend={place:string,fn:string,partner:string,friend:string,ask:string,a:[string,string,string],b:[string,string,string]}
const weekends:Record<Lead,Weekend>={
  shen:{place:'七号码头 · 白帆船',fn:'她把一只海螺按在我耳边，自己闭上眼睛。浪拍在船舷上，我听不清她最后那句话。',
    partner:'上次只有一副耳机，今天只有一只海螺。你说我怎么老是算错人数。',friend:'别动。刚才码头的售票员在喊人，我要把这个位置记下来。',
    ask:'你听见什么了？',a:['有人在叫我的名字。','嗯。我叫了两次。第二次的时候，你笑了。','海螺还摆在窗边。我路过时，她偶尔会躲在后面喊我的名字。'],
    b:['一条要开走的船。我们搭哪一班？','这条。船是我借的，今天你坐着就行。','桌上多了一本潮汐表，她用铅笔把两个人都能出海的日子圈了出来。']},
  xia:{place:'白礁 · 西岸沙滩',fn:'最后一班救生员换岗。夏岚把冲浪板往沙里一插，说谁先笑出来，谁去买汽水。',
    partner:'干嘛牵我？别以为牵上手我就跑不过你。',friend:'你也不看看自己头发，刚才那股浪给你梳了个中分。',ask:'还有一张底片。咱们拍什么？',
    a:['拍我刚才摔进水里的地方。','行。你站那里别动，我用手指画一圈，免得以后找不到。','沙滩的照片被她钉在冰箱上。上面有个不太圆的圆，旁边四个字“队长入水”。'],
    b:['你就这么笑着。我数三声。','三！看吧，我赢了。走，我跑慢点。','相机里有张糊掉的笑脸。她用它做了手机壁纸，每次亮起来都要炫耀自己跑得快。']},
  xu:{place:'江畔酒店 · 顶层露台',fn:'她把一张空白小卡片翻到背面，笔尖一顿。附近唯一会响的东西，是杯里那块快化完的冰。',
    partner:'今天这顿我请。附加条款，桌面上不许出现手机，你的手借我一只。',friend:'我给自己请了半天年假。请假单批得倒挺快，就是下楼时有点不习惯。',ask:'如果这杯橘子水要卖给你，叫什么名字好？',
    a:['“今天不接电话”。','一杯卖三十八，手机寄存不另外收费。说定了。','她给我拍了张手写酒单。第一行是“今天不接电话”，旁边用一支钢笔画了两颗橘子。'],
    b:['“第三声以后”。你总在第二声就接了。','被发现了。以后等三声，好歹能多听你讲完一句。','电话响了三声才接。她那边传来搅动冰块的声音，接着是一句“今天我有空”。']},
  lin:{place:'南岸 · 荷亭',fn:'她掰开一蓬莲子，一粒粒排在木栏上。雨下到一半，木头上多了两个小小的问号。',
    partner:'你总觉得我有话不肯讲。我把它们都带来了，今天一粒换一句。',friend:'刚才湖对面那个亭子是真的，旁边那一个是倒影。你是不是也数错了？',ask:'轮到你了。选左边还是右边？',
    a:['左边。问号多的那个。','左边是我想问的。以前最讨厌雨天，后来为什么总盼着你带伞来？','她把那天的两个问号画成了小小的莲蓬。我在下面补了一把伞。'],
    b:['右边。先留一粒，明年种下去吧。','好。我想看看，从这么小一粒东西里，能长出多大的夏天。','她在窗边放了一只浅水盆。出门那天，第一片卷起来的小叶子刚够摸到水面。']},
  chi:{place:'灯山 · 温泉旅店',fn:'弹珠撞在瓶口，叮一声。池晚晴看了那瓶汽水许久，像要把里面那颗玻璃珠盯出来。',
    partner:'借我一下你的手。别使劲，就放这里，刚好能摸到它怎么滚的。',friend:'小时候喝完这瓶，我舅总有办法把珠子取出来。他到现在都不肯讲。',ask:'你有把握吗？',
    a:['没有。可我会给你再买一瓶。','那咱们数三二一，一起碰一下。你听，两个音不一样。','窗台上摆着两只空汽水瓶。风经过的时候，一声清，一声哑。'],
    b:['咱们回店里问问，有没有单卖的珠子。','你倒是挺会走捷径。……我想要那颗绿色的。','她把那颗绿玻璃珠穿成了一枚坠子。星点落在她颈侧，像是夏天还没走。']},
  tao:{place:'临津 · 沙滩咖啡棚',fn:'她说好只带一台相机。点完饮料，又从草帽里拿出第二台。',
    partner:'我想试试，同一秒里，我看见的你和你看见的我，会不会正好一样开心。',friend:'你看，马上就到日落前十分钟了。破个例，今天的底片我给你看。',ask:'这一张，倒数还是抢拍？',
    a:['数到一，一起按。','三，二……拍到啦！是你让我数的，没说不许提前按。','她寄来两张照片。时间差了一秒，一张笑得得意，另一张笑得毫无防备。'],
    b:['镜头对着海。等浪卷到这双鞋就拍。','等一下，那双鞋好像是我的！','照片角落有只孤零零的凉鞋。她在背面写，另一只现已游到栖川。']}
}
export function dayOff(g:Game,p:Lead){
  const s=weekends[p]
  return scene(makeArt(p,'holiday'),p,{place:s.place,lines:[aside(s.fn),g.partner===p?s.partner:s.friend],ask:s.ask,
    answers:[[s.a[0],{bonds:{[p]:5},flag:'sun-'+p},s.a[1]],[s.b[0],{morale:8,flag:'sea-'+p},s.b[1]]]})
}
export function afterHoliday(g:Game,p:Lead){
  const m=weekends[p]
  const line=has(g,'sun-'+p)?m.a[2]:has(g,'sea-'+p)?m.b[2]:''
  return line?scene(makeArt(p,'holiday'),p,{place:'相簿 · 那天以后',lines:[aside(line)]}):[]
}

