import { frame, has, profiles } from './model.ts'
import type { Beat, Effect, Game, Identity, World } from './model.ts'
import { activeRiver, townArt } from './enterprise.ts'
import { deskScene } from './management.ts'
import { currentFloor, rapport, relation, stationedAt } from './workplace.ts'

type Option=[string,string,Effect]
type Chat={a:Identity,b:Identity,title:string,intro:string,call:string,response:string,options:[Option,Option]}
// Each shared memory belongs to two employees, not to the player's date route.
export const chats:Chat[]=[
  {a:'shen',b:'lin',title:'白纸上的海浪',intro:'林听雨侧过身，把一张图纸悄悄推过了两张桌子中间的缝。',
    call:'你怎么把我昨天那段录音画在这儿了？',response:'你哼了一整天。我就把波形抄下来，顺便给这条走线找了个新位置。你看，转弯少了两次。',
    options:[['把这张图贴在白板旁边。','那就写上歌名吧。知微，你昨天哼的到底叫什么？',{morale:6}],['下次开放日，让大家听过再看。','我先说好，介绍这张图的时候我不唱。',{outreach:5}]]},
  {a:'xia',b:'shen',title:'一秒钟的安静',intro:'夏岚把半只耳机送到隔壁，另一只手还按着空格键。',
    call:'仔细听，第六秒有个咔哒声。你上次说的杂音，是它吗？',response:'是你把汽水拉环掀开了。再往前一点。这一小段倒是很干净。',
    options:[['留这段当我们的开机问候。','我给她再买一罐。上次她为了录这个忍了一下午。',{morale:6}],['留给客户做盲测。','那我再借个安静的房间。拉环先交给你保管。',{rep:3}]]},
  {a:'xu',b:'lin',title:'名片背面的地图',intro:'许曼宁摸出最后一张名片，背面已经被细细的铅笔线占满。',
    call:'客人从地铁下来，照你这张图能找到门口。可是怎么还画了只猫？',response:'它每天趴在巷口，太阳好的时候比门牌显眼。',
    options:[['在背面印一小批这样的地图。','我把它的白爪子也画上去。免得跟隔壁那只认错。',{outreach:5}],['下班一起从巷口走。','带点猫粮吧。它认得曼宁的脚步声。',{morale:6}]]},
  {a:'xia',b:'xu',title:'别写百分之百',intro:'一只手从邻座伸来，把演示稿上一行字全选了。',
    call:'你先别生气。把“永不掉线”删了，我给你做一次真的断电演示。',response:'删了。灯什么时候灭，你给我个眼神，我得先让第一排的人把咖啡放下。',
    options:[['把失败的过程也放出来。','行。那我得先把第一排的座位留给工程师。',{rep:4}],['留给来访的工程师亲手试。','我去借个大一点的开关。有人会想多按两次。',{outreach:5}]]},
  {a:'chi',b:'xia',title:'零钱盒里的样片',intro:'两张桌子之间摆着一只饼干铁盒，里面垫了六层棉花。',
    call:'这颗摔过三次，一直没坏。你把它放在我这儿，想让我怎么办？',response:'给它个编号吧。我想带它去做第一次跌落试验的那间学校。',
    options:[['给学生讲讲它的三次意外。','那得把我当年手抖的事也讲进去。行，认了。',{outreach:6}],['先把这三次的记录补上。','有一次掉在地毯上。这个不能算，咱们得照实写。',{rep:4}]]},
  {a:'chi',b:'tao',title:'灯下的碎玻璃',intro:'一片有气泡的蓝玻璃抵在镜头前。对面的墙上，光斑晃得像水。',
    call:'换一片吧。这块烧坏了，里面好几个小洞。',response:'别换。我转到这儿的时候，刚好有三个小月亮。',
    options:[['把这三个月亮剪进片尾。','好，我在字幕上写“光效，池晚晴”。',{outreach:6}],['留在办公室，借大家一片海。','我明天带根钓鱼线来。把它挂到窗边。',{morale:7}]]},
  {a:'tao',b:'xu',title:'多留一条',intro:'录完最后一次客户访谈，陶映和许曼宁都没有摘麦。',
    call:'你刚才那句“我第一次也没听懂”，我想留着。',response:'可以。把你当时的表情也留下。剪辑师一听功耗就头疼，这可比我说的有意思。',
    options:[['做一期外行也能听懂的短片。','好，先把缩写都捋一遍。我数了，刚刚有九个。',{outreach:6}],['发给客户培训部门试试。','我给对面打个电话，看看他们还听不懂哪几处。',{rep:4}]]},
  {a:'gao',b:'shen',title:'隔壁的红笔',intro:'高谨把批注本往旁边挪了半寸。沈知微拿起来，当着他的面划掉第一行。',
    call:'终于有人划了。这颗电容我也不敢留。',response:'你再坐近一点。要是把偏置也动一动，说不定还真能省下来。',
    options:[['把这段争论写进评审记录。','把我的第一稿也附上。千万别让新人以为一开始就画对了。',{rep:4}],['请两位带一次午间小讲堂。','讲课可以。请大家自带红笔。',{morale:7}]]},
  {a:'su',b:'lin',title:'今天轮到谁浇水',intro:'苏棠从林听雨的抽屉里翻出一本订好的小册子。每页上都有一片叶子的轮廓。',
    call:'原来你每天都描一遍。难怪比我先发现它长高了。',response:'你翻到最后一页。我把纸留空了，想等它长出两片新叶子再画。',
    options:[['每张工位都分一枝。','那下一本得厚点。我想把名字写在花盆上。',{morale:7}],['把这一本做成公司的周历。','我去找苏棠要几张照片。封面就用它刚来那天的。',{outreach:5}]]},
  {a:'cheng',b:'du',title:'没有地址的寄件单',intro:'程屿递过来一张寄件单。收件人写着杜若，地址栏只填了隔壁工位的编号。',
    call:'上回欠你的转接头。你清点一下，少哪根我回车里去拿。',response:'数目对。可多出来一包橘子糖，这个也要开收据？',
    options:[['这单让收件人自己签。','那我签收了。程屿，晚上下班别先走，有个回件给你。',{morale:7}],['在回执上画颗糖好了。','好。我画两颗。一人一半，账就平了。',{rep:3}]]},
  {a:'du',b:'xu',title:'报价单上两只杯子',intro:'两个人把各自的杯子压在报价单的两端，纸被摊得很平。',
    call:'我知道你急着给客户答复。这一行，急件运费算重了。',response:'你再看一遍。我给你续杯，今天多亏你坐这边。',
    options:[['把这笔差价留在周转金里。','对方重开了报价。下一笔我拿给你再看一眼。',{cash:6}],['在客户确认前主动更新报价。','我这就给他发过去。他会记得这杯咖啡。',{rep:4}]]},
  {a:'cheng',b:'gao',title:'一张能进裤兜的图',intro:'程屿从工具箱里抽出一张折了八次的测试图。高谨戴上眼镜，只认出了右下角的签名。',
    call:'桥上风大，打开整张纸它就跑。能不能把几个常用测点单画出来？',response:'行。你给我演一遍戴着手套怎么量。表笔先放哪儿？',
    options:[['复印几份给外场同事。','纸就用防水的。上回我也吃过这个亏。',{morale:7}],['附在交付说明书第一页。','那把接线次序也标上，现场用得着。',{rep:4}]]}
]
export const chatFlag=(i:number)=>'desk-chat-'+i
export function chatStatus(g:Game,i:number){
  const {a,b}=chats[i],c=g.company,place=stationedAt(c,a)
  if(has(g,chatFlag(i)))return '已听过'
  if(!place||!stationedAt(c,b))return '等待入职'
  if(place!==stationedAt(c,b))return '需要同城'
  const t=relation(c,a,b,currentFloor(c,place))
  if(t.range>3)return '相距超过 3 格'
  const n=rapport(c,a,b)
  if(n<33)return '关系 '+n+' / 33'
  return ''
}
export const conversations=(g:Game,id?:Identity)=>chats.map((_,i)=>i).filter(i=>(!id||chats[i].a===id||chats[i].b===id)&&!chatStatus(g,i))
export function listen(g:Game,i:number){
  if(g.phase!=='plan'||!chats[i]||chatStatus(g,i))return g
  const story=chats[i],dest=stationedAt(g.company,story.a)!
  const art:World=dest==='river'&&activeRiver(g)?'branch':townArt(g,dest)
  const place=(dest==='bay'?'临津':'栖川')+' · '+story.title
  const beats:Beat[]=[
    frame(art,place,'narrator',story.intro),
    frame(art,place,story.a,story.call),
    frame(art,place,story.b,story.response,story.options.map(([label,reply,effect])=>({
      label,effect:{...effect,flag:chatFlag(i)},answer:[frame(art,place,story.b,reply)]
    })))
  ]
  return deskScene(structuredClone(g),beats)
}
export const teamLabel=(i:number)=>profiles[chats[i].a].name+' × '+profiles[chats[i].b].name
