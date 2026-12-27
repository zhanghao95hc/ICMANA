import type { Featured } from './model.ts'

export const seasons=['spring','summer','autumn','winter'] as const
export type Season=typeof seasons[number]
export type SeasonalArt=`${Featured}-${Season}`
export const isSeason=(key:unknown):key is Season=>seasons.some(s=>s===key)
export const seasonOf=(art:string)=>seasons.find(s=>art.endsWith('-'+s))
export const seasonName={spring:'春',summer:'夏',autumn:'秋',winter:'冬'}
export const seasonInk={spring:'#ffd1c9',summer:'#96e8e4',autumn:'#ffcd89',winter:'#c6d7ff'}

// The seasons are a portrait collection, independent of the player's story.
// Each negative has its own centre. In particular a prop is often *not* a face.
type Shot={title:string,place:string,quote:string,x:number}
const shot=(title:string,place:string,quote:string,x:number):Shot=>({title,place,quote,x})
export const seasonsOf:Record<Featured,Record<Season,Shot>>={
  shen:{
    spring:shot('雨落第一轨','花巷','手借我一下。雨点落在手心里，跟落在伞上差一个八度。',61),
    summer:shot('寄居的海','落日航线','你说这里面有海。我听了半天，怎么全是你在旁边笑。',59),
    autumn:shot('风过芒草','南屿山脊','别躲，耳机分你一边。风一停，就听得见我们俩喘气了。',60),
    winter:shot('一颗静星','天象厅','灯要灭了。找不到我的话，摸摸这颗星。',61)
  },
  xia:{
    spring:shot('链条上的花','车铺后院','刹车修好了。你等会儿，先把脸凑过来，给你也盖个章。',60),
    summer:shot('追上这道浪','白礁湾','刚才摔的那一下拍到没？发我。摔这么漂亮，下次可不一定。',61),
    autumn:shot('下一处弯道','红藤坡','后座脚踏给你放下来了。你要还敢说顺路，我就往山上开。',61),
    winter:shot('雪道终点','山脚木屋','你这颗归我，烤糊的那颗也归我。伸手干嘛？哦，手套啊。',61)
  },
  xu:{
    spring:shot('九支郁金香','拱廊花店','第十支送给花店老板了。她肯把门口那张长椅借我们一下午。',59),
    summer:shot('午后三点半','临海泳池','没接电话？真巧，我也没接。来，替我看一会儿帽子。',61),
    autumn:shot('琥珀唱片','旧压片厂','透过光看，这一圈细得快要看不见。那天我们就跳到这里。',60),
    winter:shot('最后一桌','蓝调小厅','琴师去接女儿了。你肯坐过来，我倒是会弹半首。',61)
  },
  lin:{
    spring:shot('书页里有花','河边旧书摊','你翻到七十三页试试。轻一点……这朵还没压平。',61),
    summer:shot('两个人的伞','荷塘渡口','船再往岸边靠一点。好，这样叶子的影子就够大了。',61),
    autumn:shot('夹在十月','银杏道','我在给它画叶脉。你看，这两条分开这么远，后来又挨在一起了。',60),
    winter:shot('雪中团扇','小院廊下','冬天带扇子很奇怪吗？我想给这一枝梅找个圆圆的画框。',61)
  },
  chi:{
    spring:shot('三棱镜','玻璃工房','往左半步。嗯，七种颜色，现在全在你袖口上了。',60),
    summer:shot('白昼结晶','镜盐田','这颗有个小缺口。别扔，正好能认出是哪一颗。',60),
    autumn:shot('月光滤片','山顶观测室','看完月亮，借我看看你。瞳孔里也有一轮，特别小。',60),
    winter:shot('掌中极光','冰灯长廊','别把手拿开。冰会化，我想看看最后留下来的气泡在哪儿。',61)
  },
  tao:{
    spring:shot('橘色滤镜','相机集市','站着别动。好，现在这条街像是二十年前，我们刚好遇见。',61),
    summer:shot('水下十秒','灯塔浮台','潜下去再对我说一遍。我来猜，看你先笑还是我先笑。',61),
    autumn:shot('两手之间','枫林营地','往镜头里走。哎，别停啊，我手都举酸了。',62),
    winter:shot('揭幕后','小剧院后台','说好了一人拍一场。我的那场结束了，接下来你想怎么拍我？',60)
  },
  du:{
    spring:shot('紫藤慢车','旧站二台','票别折，老式闸机挑纸。靠窗那张留给你了。',58),
    summer:shot('红丝巾航线','海峡渡船','风向变了。看我的丝巾就知道，这趟回去肯定赶得上晚饭。',60),
    autumn:shot('留白的海图','七号货栈','铅笔给你。这里到这里，整整一天，咱们绕点远路也来得及。',62),
    winter:shot('雪国茶座','夜车餐厅','茶我已经续过一回了。你睡得那么香，差点舍不得叫你来看雪。',61)
  },
  su:{
    spring:shot('草莓试吃员','街角烘焙房','你尝尝，甜不甜？等一下，我得记下来。你上回说的是“再来一块”。',61),
    summer:shot('一杯小太阳','海边露台','这杯没放糖。真的！好吧，蜂蜜算不算？',61),
    autumn:shot('今天最红','郊外果园','这颗脸红得最厉害。我数到三，你和它一起看镜头。',60),
    winter:shot('发条小马','雪夜橱窗','它每转一圈就有一匹小马偷偷看你。你蹲下来嘛，我指给你看。',61)
  }
}

export const postcards:Record<Featured,{title:string,body:string}>={
  shen:{title:'磁带的背面',body:'整理录音才发现，有四段我都忘了关机器。你在第一段问我冷不冷，最后一段直接把围巾搭了过来。\n别找标签了，我把这盘藏在车里。下次路长，我们一起听。'},
  xia:{title:'车铺的备用钥匙',body:'我把另一顶头盔的内衬换掉啦。这回肯定不夹耳朵。\n钥匙在老地方。你来早了就先把车推出去，不许一个人骑走。尤其是春天。'},
  xu:{title:'那半首曲子',body:'今天去还琴房钥匙，老板问我，怎么每周练琴都从曲子中间开始。\n因为头半首你已经听过了呀。周日三点半，有空来听个结尾吗？'},
  lin:{title:'一张折起来的地图',body:'把四张描图纸叠在窗上，我才发现，无论走哪条路，最后我们都会经过那家旧书摊。\n红铅笔圈起来的地方是空着的。明年你来画吧。'},
  chi:{title:'小小的空气',body:'那颗冰球化完，气泡就没有了。我回去试了三次，在一块蓝玻璃里留下一颗差不多大的。\n下次见面拿给你。摇不响，得举起来看。'},
  tao:{title:'没有花絮',body:'我一直以为让你拿摄影机很危险。昨天看了素材，里面有整整九分钟，我都在笑。\n我把片头片尾剪掉了。那九分钟，一秒没动。'},
  du:{title:'多买的一站',body:'我查了时刻表，那趟车每周六还开。多坐一站有个早市，五点开门，卖热腾腾的豆浆。\n不用设闹钟。这次换我靠窗，我会叫你的。'},
  su:{title:'今天也开门',body:'我给小马找了个位置，就在蛋糕柜边。现在每回它转完一圈，刚好可以冲完一杯柠檬水。\n你来的时候我会多上两圈发条。猜猜为什么？'}
}
