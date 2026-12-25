import type {Career,Game,Staff} from './model.ts'
import {profiles} from './model.ts'
import {condition,stateOf} from './workplace.ts'
import {scene} from './scenes.ts'
import {townName} from './enterprise.ts'

export const specialties={
  chi:{name:'双温分档',fund:42,skill:'量产时直接救回至多 6 批，剩下的不合格品仍可复测。'},
  tao:{name:'片场直签',fund:38,skill:'每次投放另签 12 批意向，不受渠道疲劳影响，也会计入签约服务费。'},
  du:{name:'联合采购',fund:36,skill:'每次量产再省 6 万，旧产品备件补产再省 4 万。'},
  cheng:{name:'驻场巡检',fund:34,skill:'开拓客户多签 12 批。每条在役产品线选择现场维保，每周再收 3 万。'},
  gao:{name:'双线并行',fund:46,skill:'每次量产多投入 14 组。联合评审时，三项研发进度各多 5 点。'},
  su:{name:'错峰班车',fund:32,skill:'按在职专员人数领取通勤补贴，每人每周 1 万，工资照发。'}
} as const
export const trackTitle=(track:Career)=>track==='expert'?'首席专员':'团队导师'
export const trackEffect=(id:Staff,track:Career)=>track==='expert'?specialties[id].skill:'同城三格内、没有屏风相隔的其他同事专注 +12，舒适 +5。每人只享一份带教。'
export const trainingDiscount=(g:Game,id:Staff)=>stateOf(g.company,id)>=80?8:0
export const trainingFee=(g:Game,id:Staff,track:Career)=>(track==='mentor'?26:specialties[id].fund)-trainingDiscount(g,id)
export function nearTrainees(g:Game,id:Staff){
  return condition(g.company,id).coworkers.filter(x=>x.range<=3&&x.title!=='屏风相隔').map(x=>profiles[x.other].name)
}

// The appointment has already been decided and paid for at the desk.
// A different small incident for each craft, with no surprise cash changes.
const experiences:Record<Staff,Record<Career,[string,string,string]>>={
  chi:{
    expert:['两支温度探头并排躺在一块蓝布上。池晚晴把最左边那盒样品推过来。','这六颗，昨天在室温下全过了。你猜我为什么给它们贴黄签？','因为到了冬天，有人得坐三个钟头的船来换它。上船之前，再替他试一遍。'],
    mentor:['池晚晴把护目镜放在邻桌，镜腿上多了一小段绒布。','上次有人戴着它测了一下午，耳朵都磨红了，也没跟我讲。','我准备先教大家三件事。怎么停机，怎么拒收，还有，怎么跟我说疼。']
  },
  tao:{
    expert:['放映结束了，屏幕一黑。陶映把一直站在门外的两个人叫到镜头前。','就是你们看完了问能不能先带两箱走？我还想补一个镜头。','把刚才的问题再说一遍。哎，许姐，别光笑，合同！'],
    mentor:['陶映给旁边的同事腾了张椅子，在桌面贴了两截胶带。','左边放你最喜欢的素材，右边放你打算删掉的。','现在跟我换座位。咱俩都替右边那一堆求次情，有一条留下来就算赢。']
  },
  du:{
    expert:['杜若用订书机把两张很薄的单子钉到了一起。','这边订六箱，那边订四箱。名字不一样，背面一个料号。','凑成十箱了。让他们把刚才那句“起订量不够”再讲一遍，我听听。'],
    mentor:['午饭前，杜若往隔壁递过去一只耳机。手机那头的人正拍着胸脯保证。','等他喘口气，你就问一句，周五是从仓库发出来，还是送到咱们门口。','……你听，安静了吧。这五秒值一张加急单。']
  },
  cheng:{
    expert:['程屿把一张手画的地图摊在窗台。几只红圈的旁边都画着一把小伞。','上门巡检的第一站，我想去这儿。下雨的时候，这家人拿伞撑着机柜。','他怕我们按次收费，忍了两个雨季。替我把全年包修那一行印大一点。'],
    mentor:['程屿把两只一模一样的接插件递给邻桌。','蒙着眼睛，试试能不能摸出哪头朝上。','摸不出来吧？桥洞里也这么黑。来，一起削个缺口，给下回去的人留条路。']
  },
  gao:{
    expert:['高谨在白板上写下两个时间，把画到一半的长箭头擦了。','这台机器等样片得等六个小时。把后面那拨人叫过来，咱们先排个空跑。','我以前管这六个小时叫工期。有人问我，等着也给钱吗？我才动了这个念头。'],
    mentor:['高谨让新同事把椅子挪过来，摆上一张十多年前的旧版图。','你看，中间这么大一块空地，干什么用的？','我也不知道。我画的，我忘了。今天咱俩先给每块空地写个理由。']
  },
  su:{
    expert:['苏棠在班车时刻表上圈出了一个没人选过的站。','我问了司机，能不能往前多停两百米。那里有条小路，直通菜市场。','这样小杜下车能买到还热的豆花。我呢，来得及跟天台那几盆薄荷打声招呼。'],
    mentor:['苏棠用两只纸杯压住一本刚装订好的小册子，把第一页摊给邻桌看。','左边是公司电话。右边这一栏，你想填谁都行。','我刚来那天，最想知道的是“中午跟谁吃饭”。所以我先把自己的名字填上了。']
  }
}
export function appointmentScene(g:Game,id:Staff,track:Career){
  const post=g.company.team[id]!
  const [direction,open,reply]=experiences[id][track]
  return scene(`${id}-cover`,id,{place:townName[post.town]+' · '+(track==='expert'?specialties[id].name:'带教第一天'),lines:[['narrator',direction],open,reply]})
}
