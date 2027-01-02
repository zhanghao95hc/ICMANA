// The operating company is optional. A library made before this expansion has
// no headcount, leases or investments until its first board decision.
import type { Spot, SpotSale } from './spot.ts'
import type { FieldBook } from './fieldNotes.ts'
import type { Benchmark } from './benchmark.ts'
import type { Delivery, Receipt, WaferOrder } from './foundry.ts'
import type { ClosingSnapshot, CompanyLog } from './highlights.ts'
import type { Game, Staff } from './model.ts'

export const deptIds = ['rd','qa','fab','sales'] as const
export type Dept = typeof deptIds[number]
export type Crew = Record<Dept, number>
export const departments = {
  rd:    {name:'研发', color:'#92d8ff', fee:4, pay:2, founder:'shen', specialist:'gao', work:'电路设计', contract:'设计、版图进度'},
  qa:    {name:'验证', color:'#c6b3fb', fee:3, pay:2, founder:'xia', specialist:'chi', work:'样片验证', contract:'仿真、加固认证'},
  fab:   {name:'制造', color:'#ffbe8d', fee:2, pay:1, founder:'lin', specialist:'du', work:'晶圆投产', contract:'量产晶圆投入'},
  sales: {name:'市场', color:'#7ee1c3', fee:2, pay:1, founder:'xu', specialist:'tao', work:'渠道覆盖', contract:'开拓订单量'}
} as const
export const shifts = {
  normal:{name:'常规',effort:100,stress:-6,extra:0,xp:1},
  sprint:{name:'冲刺',effort:148,stress:24,extra:55,xp:1},
  learn:{name:'培训',effort:68,stress:-8,extra:30,xp:5},
  off:{name:'轮休',effort:45,stress:-36,extra:0,xp:0}
} as const
export type Shift = keyof typeof shifts
export const byDept = <T>(fn:(k:Dept)=>T):Record<Dept,T> => ({rd:fn('rd'),qa:fn('qa'),fab:fn('fab'),sales:fn('sales')})
export const emptyCrew = () => byDept(()=>0)
export const count = (c:Crew) => deptIds.reduce((s,k)=>s+c[k],0)
export const sites = ['bay','river','reef','island'] as const
export type Site = typeof sites[number]
export const campuses = {
  bay:    {name:'临津',place:'临津研发园',week:1,special:'rd',fee:26,rent:4,seats:10,detail:'紧邻总部，可共享原理图库。'},
  river:  {name:'栖川',place:'栖川试制港',week:3,special:'fab',fee:23,rent:3,seats:12,detail:'试产线接驳封测厂，适合规模出货。'},
  reef:   {name:'折青',place:'折青检测中心',week:7,special:'qa',fee:21,rent:3,seats:10,detail:'海边的温湿度实验室常年开放。'},
  island: {name:'南屿',place:'南屿商务区',week:10,special:'sales',fee:32,rent:5,seats:12,detail:'渠道商在楼下设了常驻采购点。'}
} as const
export type Campus = { floors:number, crew:Crew }
export const lots = (fn:(key:Site)=>Campus) => ({bay:fn('bay'),river:fn('river'),reef:fn('reef'),island:fn('island')})
export const sectors = ['wear','plant','drive','edge'] as const
export type Sector = typeof sectors[number]
export const markets = {
  wear:{name:'消费电子',elastic:1.85,offset:0,client:'穿戴品牌',season:'秋季换机'},
  plant:{name:'工业控制',elastic:1.16,offset:5,client:'设备厂',season:'产线改造'},
  drive:{name:'汽车电子',elastic:1.32,offset:9,client:'整车厂',season:'新车定点'},
  edge:{name:'边缘计算',elastic:1.64,offset:3,client:'模组商',season:'终端招标'}
} as const
// Cash and price are in ten-thousands. Lots are independent from contract chips.
export const catalogue = {
  mint:  {name:'薄荷',code:'M12',type:'耳机触控',sector:'wear',week:1,fee:14,design:16,test:10,price:5,cost:2,volume:12,pace:7,brief:'耳机柄只有一指宽。放下雨伞的人，还能不能隔着水滴接电话？'},
  basalt:{name:'玄岩',code:'G40',type:'隔离采样',sector:'plant',week:1,fee:20,design:24,test:16,price:7,cost:4,volume:15,pace:8,brief:'旧机床不准备换电柜。客户要在原来的孔位里，读出一条干净的电流曲线。'},
  kite:  {name:'纸鸢',code:'P26',type:'手环电源',sector:'wear',week:4,fee:28,design:40,test:18,price:6,cost:3,volume:23,pace:14,brief:'把最后一格电留给回家的路。新品发布会前，渠道要拿到一批能跑完整周的手环。'},
  amber: {name:'琥珀',code:'A60',type:'车灯驱动',sector:'drive',week:6,fee:36,design:36,test:40,price:9,cost:5,volume:19,pace:12,brief:'试车场的弯道没有路灯。转向时，光束要先一步照到人行道上。'},
  prism: {name:'棱镜',code:'E08',type:'视觉协处理',sector:'edge',week:9,fee:46,design:64,test:32,price:11,cost:7,volume:26,pace:15,brief:'在包裹落进分拣箱之前读出磨花的面单。留给镜头的时间只有一眨眼。'},
  forge: {name:'炉青',code:'S81',type:'伺服控制',sector:'plant',week:12,fee:52,design:58,test:54,price:10,cost:6,volume:31,pace:18,brief:'两只机械臂在半空交换玻璃。交接那一刻，谁也不能先松手。'},
  drift: {name:'星轨',code:'V90',type:'座舱总线',sector:'drive',week:16,fee:68,design:72,test:80,price:12,cost:7,volume:37,pace:22,brief:'后排的电影、仪表的警报和下一句导航，要一起挤过一根线。'},
  loom:  {name:'云梭',code:'N16',type:'端侧推理',sector:'edge',week:20,fee:88,design:104,test:60,price:14,cost:9,volume:44,pace:24,brief:'山里的信号塔还没建好。巡检员想在机器停下来以前，就听懂轴承的杂音。'}
} as const
export type Sku = keyof typeof catalogue
export const skus = Object.keys(catalogue) as Sku[]
export const adLevels = [0,4,10,20] as const
export const policies={
  fixed:{name:'按上限投产',hint:'有多少产能就做多少，直到本周上限。适合提前备货。'},
  demand:{name:'随单投产',hint:'只补本周能成交的批次，优先用完现货。'},
  buffer:{name:'保留备货',hint:'补足本周成交量，再留出基础需求的四分之一。'}
} as const
export type Policy=keyof typeof policies
export const policyIds=Object.keys(policies) as Policy[]
export type Recipe = {
  policy?:Policy
  price:number, pace:number, ads:number, priority:1|2|3
}
export const dealKinds=['local','group'] as const
export type DealKind=typeof dealKinds[number]
// Regular offers keep the 3.9 shape. A return visit is anchored to the previous
// signature. No quoted prices, customer rewards or proposed cash are saved.
export const loadPlans=['even','front','back'] as const
export type LoadPlan=typeof loadPlans[number]
export const returnPlans=['steady','rush','repair'] as const
export type ReturnPlan=typeof returnPlans[number]
export type Renewal={plan:ReturnPlan,source:number}
export type Supply={kind:DealKind,signed:number,loads?:LoadPlan,renewal?:Renewal}
// Compatibility and release date belong to the active edition. A concurrent
// revision spends engineering work without changing what the fab ships now.
export const variants={
  standard:{name:'通用改良',design:65,test:65,fee:0,detail:'兼容现有封装，改版最快。适合赶上下一轮采购。'},
  compact:{name:'精简版',design:90,test:68,fee:7,detail:'缩小裸片，制造产能 +30%，单批再省 1 万，最低 1 万。精简功能使零售询价减少 12%。'},
  eco:{name:'低功耗',design:85,test:82,fee:9,detail:'增加电源管理电路，每批多花 1 万。消费和边缘计算询价增加 20%，其余增加 12%。'},
  rugged:{name:'耐候版',design:68,test:105,fee:10,detail:'加做温度循环验证。首发期从 7 周延至 15 周，足额供货额外获得 2 点信任。'}
} as const
export type Variant=keyof typeof variants
export const variantIds=Object.keys(variants) as Variant[]
export type Project = Recipe & {
  variant?:Variant, target?:Variant
  supply?:Supply, spot?:Spot, shelved?:true
  id:Sku, started:number, edition:number, age:number, design:number, test:number,
  stock:number, trust:number, paused:boolean, revising:boolean, slots?:Crew,
  sold:number, receipts:number, outlay:number
}
export const freshProject = (id:Sku,week:number):Project => {
  const spec=catalogue[id]
  return {id,started:week,edition:0,age:0,design:0,test:0,stock:0,trust:60,
    paused:false,revising:false,price:spec.price,pace:spec.pace,ads:0,priority:2,sold:0,receipts:0,outlay:spec.fee}
}
export type Reaction = {quote:-1|0|1, flow:-15|0|10}
export type LineResult = {
  duty?:import('./switchboard.ts').CallRecord
  cell?:import('./workcell.ts').ToolUse
  wafer?:Delivery
  supply?:Supply, spot?:SpotSale, leg?:number, reaction?:Reaction, variant?:Variant, planning?:number
  id:Sku, edition:number, price:number, demand:number, made:number, sold:number, stock:number,
  receipts:number, cost:number, trust:number, market:number, rival:number, cap:number
}
export type Close = {
  week:number, receipts:number, direct:number, wages:number, rent:number, filing:number,
  net:number, investment:number, raised:number, dividend:number, core:number,
  price:number, lines:LineResult[], interest?:number
  review?:{period:number,target:number,net:number,next:number}
  decisions?:string[]
}
export type Listing = {
  week:number, float:number, issue:number, quote:number, mood:number, target:number,
  dividends:number, payout:0|15|30, reviews:number, wins:number
  founderPaid?:number, buybacks?:number, changed?:number
}
export type Capital = {
  partner?:{week:number,share:number}, audit?:number, listing?:Listing,
  raised:number
}
export type Growth = {
  estimates?:import('./marketBook.ts').Estimate[]
  onCall?:import('./switchboard.ts').RingChoice
  rigs?:import('./workcell.ts').Workshop
  wafer?:WaferOrder, lastWafer?:Receipt, benchmark?:Benchmark, fieldNotes?:FieldBook
  sites:Record<Site,Campus>,
  teams:Record<Dept,{xp:number,stress:number,shift:Shift,lead?:Staff}>,
  projects:Project[], capital:Capital,
  history:Close[], receipts:number, net:number, investment:number, raised:number,
  record?:CompanyLog
  after?:{goals?:import('./mandates.ts').Commitments,footprint?:import('./companyPortrait.ts').Portrait,delivery?:ClosingSnapshot,corePaid?:number,week:number,cash:number,spent:number,mode:'service'|'research'|'road',notes:string[],reorganized?:number}
}
export const newGrowth = ():Growth => ({
  sites:lots(()=>({floors:0,crew:emptyCrew()})),teams:byDept(()=>({xp:0,stress:0,shift:'normal'})),
  projects:[],history:[],capital:{raised:0},receipts:0,net:0,investment:0,raised:0
})
export const business = (g:Game) => g.growth??newGrowth()
export const turn = (g:Game) => g.growth?.after?.week??g.week
export const funds = (g:Game) => g.growth?.after?.cash??g.cash
export const canRun = (g:Game) => g.phase==='plan'||!!g.growth?.after
export const operated = (g:Game) => business(g).history.at(-1)
export const clamp = (n:number,min:number,max:number) => Math.max(min,Math.min(max,n))
export const weeksKept=12
