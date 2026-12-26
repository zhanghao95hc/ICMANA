import {catalogue,sectors,turn} from './venture.ts'
import type {Close,Growth,Sector,Sku} from './venture.ts'
import type {Game} from './model.ts'
import type {Wharf} from './coastalArt.ts'

export const spotModes=['spare','early'] as const
export type Placement=typeof spotModes[number]
export type Spot={week:number,mode:Placement}
export type SpotSale={mode:Placement,qty:number,rate:number}
export const placementName={spare:'只交余货',early:'零售前交'}
type Client={name:string,site:Wharf,wish:string,thanks:string}
const client=(name:string,site:Wharf,wish:string,thanks:string):Client=>({name,site,wish,thanks})
const buyers:Record<Sector,Client[]>={
  wear:[
    client('潮间跑团','crossing','周末办一场接力。赞助的穿戴设备得赶在路线试跑前装好。少几套也行，我们分组上。','最后一棒跑上桥的时候，志愿者拿着充电箱，追了整整半座桥。'),
    client('回声试听室','evening','夜市里要搭个试听棚。来体验的人总想把设备带回家试一晚，我想多备些。','归还的盒子里多了一张手写歌单。下周，我们打算把它贴在棚子外面。'),
    client('旧物修理社','rooftop','库房里有一批旧穿戴设备。外壳都还好，拆开看，刚好能用你们这款芯片。','第一位来领机器的阿姨说，表面这道划痕也给我留着呀。'),
    client('驿风户外','islets','向导们下周去岛上。这次换装备，他们只提了一个条件，戴着手套也得好用。','刚收到一张海边合影。每个人都举着手，照片背面写着“手套不用摘”。')
  ],
  plant:[
    client('白礁二厂','works','老线轮到大修，工具和人都在等。想趁这几天，把剩下的几台也一块儿换掉。','老班长说，终于不必挑最小的徒弟钻进机柜了。'),
    client('渡口机修铺','harbour','上岸的吊机排到了月底。新控制板有多少我们都接，先把周五那台修好。','吊臂升起来了。第一个吊上船的，是老师傅亲手打的那口工具箱。'),
    client('制陶合作社','evening','窑口来了台二手设备。别人劝我们整台换新，年轻人想先试试自己改进料装置。','第一窑烧出四十八只杯子，底下都刻着控制板的编号。'),
    client('织帆工场','islets','手摇织机旁边的新工位终于通电了。几台倒轴机缺控制板，赶着给实习生上第一课。','新机器旁边总有人回头张望，说今天听见了老织机的节拍。')
  ],
  drive:[
    client('榆巷夜巴','evening','车队要试开一条通宵接驳线。现成的零件能救个急，先让头几台车跑起来。','夜班首车发来一张满座的照片。司机师傅说，还有半车人穿着工服。'),
    client('越岭试车场','works','山道这几天一直有雾。新一轮路测想多拉一组车做对照，能赶上哪几台算哪几台。','试车日志最后一栏有人写，雾散以前，我们都到齐了。'),
    client('栖川校车队','crossing','这周孩子们放假，正好做整批翻修。等他们回来，想让每辆车都跟以前一样准点。','校车准时进了校门。有人沿着路边把每辆车的编号喊了一遍。'),
    client('北堤运输队','harbour','老卡车要换一批车载板。水运赶不及，我们自己派车上门，司机已经带好保温杯了。','司机回来还给我们带了两壶热茶。原来一路上也有人惦记着他的杯子。')
  ],
  edge:[
    client('观潮研究站','islets','想在断网的地方也能认出海鸟。这个月布点正缺一批端侧算力，能先匀些给我们吗？','第一条离线识别记录是站长的帽子。第二条就看到了我们要找的鸟。'),
    client('云桥分拣仓','crossing','上次大促排到桥下的货车，我们拍了张照片挂在办公室。这回想多上两条自动线。','那张照片刚摘下来。门卫高兴得很，恢复了下班前擦玻璃的习惯。'),
    client('青幕档案馆','rooftop','旧影像要在馆内编目，原件不能离馆。这周想先把能本地识别的工作台搭起来。','找回来的第一段影像，是工人下班走出厂门。有人在里面看见了年轻时的爸爸。'),
    client('远岫巡检组','works','夜班巡检的背包快装不下了。能在现场筛掉多余记录，就不用再背那么多盘进山。','背包腾出来的那一格，队长装了两只苹果。照片里他还特地指给我们看。')
  ]
}

// One opportunity per four-week period at most. Draw the week and lead from
// the same campaign seed, and the product from last week's closed accounts.
// Changes to the plan, prices or staffing cannot reroll the buyer.
function draw(seed:number,n:number){
  let x=(seed+Math.imul(n+1,0x9e3779b9))|0
  x=Math.imul(x^(x>>>16),0x21f0aaad)
  x=Math.imul(x^(x>>>15),0x735a2d97)
  return (x^(x>>>15))>>>0
}
function route(g:Game,week:number){
  if(week<5||(!g.daybook&&!g.growth?.after))return
  const period=Math.floor((week-5)/4),seed=g.daybook?.seed??0x390
  const n=draw(seed,period)
  if(week!==5+4*period+n%3)return
  return {period,seed,n}
}
export function spotTerms(g:Game,id:Sku,week:number){
  const phase=route(g,week)
  if(!phase)return
  const {period,seed,n}=phase
  const spec=catalogue[id],index=sectors.indexOf(spec.sector)
  const buyer=buyers[spec.sector][(seed+period*3+index)%4]
  const size=18+((n>>>4)%21)
  const qty=Math.ceil(spec.volume*size/100)
  const rate=spec.price+((n>>>12)%4)-1
  return {buyer,id,week,qty,rate}
}
export function invited(g:Game,last:Close|undefined,week:number){
  const phase=route(g,week)
  if(!phase||!last||last.week!==week-1)return
  const options=last.lines.filter(l=>l.edition&&l.cap)
  if(!options.length)return
  return options[(phase.n>>>8)%options.length].id
}
export function spotOpportunity(g:Game,b:Growth|undefined=g.growth){
  if(!b||(!b.after&&g.phase!=='plan')||b.after?.reorganized===turn(g))return
  const week=turn(g)
  const id=invited(g,b.history.at(-1),week)
  if(!id)return
  const p=b.projects.find(p=>p.id===id)
  if(!p||!p.edition||p.paused||p.started>=week)return
  const offer=spotTerms(g,id,week)!
  return {...offer,p}
}

// Pilot pickups are already removed from available inventory. Contractual
// shipments always come first. Only real spot sales enter the revenue rows.
export function spotQuantity(mode:Placement,limit:number,available:number,quota:number,ordinary:number){
  return Math.min(limit,Math.max(0,available-(mode==='early'?quota:ordinary)))
}
