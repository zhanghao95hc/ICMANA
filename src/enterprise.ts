import {postFee} from './operatingIncome.ts'
import {exhibitEffect} from './exhibit.ts'
import { capacityOf, connectionGain, freeSeat, settleRoom } from './workplace.ts'
import { campaignWeeks, has, isNewcomer, pct, profiles, sequel, staffIds } from './model.ts'
import type { Building, Campaign, Game, Lead, Outreach, Staff, Town, World } from './model.ts'

export const townName={bay:'临津总部',river:'栖川分部'} as const
export const locations={
  annex:{name:'打通隔壁',town:'bay',cost:26,rent:2,desc:'增加 32 格、2 个专员工位与 4 个普通工位，开放可靠性实验室。',flavor:'两间小屋共用一扇朝海的窗，过道终于能让两个人并肩走。'},
  garden:{name:'屋顶花园',town:'bay',cost:19,rent:0,desc:'每周士气 +5。全员聚餐再省 5 万。',flavor:'行政把那盘怎么也养不活的薄荷搬上楼。第三天，冒了新芽。'},
  chamber:{name:'可靠性实验室',town:'bay',cost:32,rent:2,desc:'仿真验证 +9 点，常规修调多 +4 点良率。双城封装加固多 +8 点认证。',flavor:'拉上玻璃门，温箱启动时的嗡鸣终于留在了里面。'},
  studio:{name:'品牌摄影棚',town:'bay',cost:24,rent:1,desc:'每次宣发省 4 万，多获 3 点知名度。开放产品发布会。',flavor:'陶映在地面贴了两个脚印。第一次上镜的人，站在这里就好。'},
  branch:{name:'租下江畔厂房',town:'river',cost:42,rent:4,desc:'开设栖川分部，新增 2 个专员工位与 4 个普通工位，每周可多办 1 件事务。派驻后可巡展，踏查省 4 万，现场标定省 12 万。',flavor:'白色列车驶进窗框时，屋里那只橘子树也跟着轻轻晃。'},
  fieldlab:{name:'桥头试验站',town:'river',cost:29,rent:2,desc:'驻点后，微澜验证 +5 或良率 +2，回响认证 +5，候鸟良率 +2，并给开机站联合分析 +2 段。',flavor:'桥头有了自己的工作台。下雨时，工程师再也不用拿外套盖住仪器。'},
  loft:{name:'江景公寓',town:'river',cost:20,rent:1,desc:'每位栖川员工每周住宿省 1 万，分部有人时士气另 +4。两地调动免费。',flavor:'同事把夜班公交时刻表撕了，换成一张手绘的早餐铺地图。'},
  workshop:{name:'联合中试车间',town:'river',cost:35,rent:3,desc:'扩建 14 格，增加 1 个专员工位与 4 个普通工位。分部有人时每次量产多投入 14 组，成本降 6 万。栖川宣发多签 4 批。',flavor:'轨道旁那排闲置的机器重新亮起来。第一卷料带被郑重装进了相框。'}
} satisfies Record<Building,{name:string,town:Town,cost:number,rent:number,desc:string,flavor:string}>
export const staff={
  chi:{fee:18,wage:5,skill:'工艺改进',base:'仿真验证 +6，修调良率 +2，封装加固认证 +5。',grown:'封装加固认证再 +5，量产多投入 5 组。',pref:'临津的温箱',quote:'我想看看上一次没过的那颗。合格品有时太会骗人了。'},
  tao:{fee:15,wage:4,skill:'内容策划',base:'每次宣发知名度 +5，客户意向 +4 批。在她驻地投放再获知名度 +2。',grown:'每次宣发再获 4 批意向，客户路演多收 9 万。',pref:'临津的影棚',quote:'先拍机器停下来的那一刻。那时候大家说的，才是真心话。'},
  du:{fee:14,wage:3,skill:'供应谈判',base:'流片省 8 万，量产省 5 万，补产省 3 万。创业挑战再省 5% 合同额。',grown:'常规生产再省 4 万，分档复测省 3 万。',pref:'两城的货场',quote:'把给你报价的那一页翻过去。最后一行的小字才是交期。'},
  cheng:{fee:12,wage:2,skill:'现场支持',base:'开拓多签 8 批，现场标定认证 +6。维保时免士气损耗，净收再加 1 万。',grown:'再获 6 批订单，现场标定再 +4 认证。',pref:'栖川的现场',quote:'不用订宾馆。给我留一趟回去的车，现场一亮灯我就走。'},
  gao:{fee:24,wage:6,skill:'并行研发',base:'三项单项研发基础进度各 +10，量产多投入 8 组。',grown:'联合评审三项再 +6，量产额外投入 6 组。',pref:'临津的研发室',quote:'要是没人敢划掉我画的那根线，这个评审就白开了。'},
  su:{fee:6,wage:1,skill:'团队关怀',base:'每周士气 +4，集中攻关少扣 5 点士气。',grown:'每周士气再 +3，外包少扣 4 点士气。',pref:'临津的屋顶',quote:'给我一张门卡吧。我想知道每天最后一个关灯的人吃过饭没有。'}
} as const
export const localSkills:Record<Staff,Record<Town,string>>={
  chi:{bay:'总部温循 · 封装加固再 +3 认证',river:'驻场检测 · 每次试装再 +5 认证'},
  tao:{bay:'本地摄制 · 临津投放再 +2 知名度',river:'驻地摄制 · 栖川投放再 +2 知名度'},
  du:{bay:'厂商集采 · 批量生产再省 2 万',river:'驻地复检 · 分档复测再省 3 万'},
  cheng:{bay:'客情维护 · 开拓再多签 4 批',river:'驻场联调 · 现场标定再 +4 认证'},
  gao:{bay:'坐镇总部 · 联合评审各 +3',river:'带线生产 · 每次量产再多投入 5 组'},
  su:{bay:'团队餐补 · 每周士气再 +2',river:'本地接待 · 双城巡展再省 5 万'}
}
export const channels={
  journal:{name:'工程手记',cost:6,brand:6,orders:5,delay:1,detail:'写一次失败复盘。预算低，面向技术读者。'},
  release:{name:'产品发布会',cost:22,brand:16,orders:18,delay:1,detail:'指定一位主讲人，陪她走上临津港的舞台。'},
  fair:{name:'行业展位',cost:14,brand:8,orders:14,delay:1,detail:'让客户在展台上直接拨动开关，体验样片。'},
  roadshow:{name:'双城巡展',cost:26,brand:13,orders:26,delay:2,detail:'出发栖川，带着样机挨家敲门。签约周期较长。'}
} as const
export const built=(g:Game,id:Building)=>g.company.built.includes(id)
export const hired=(g:Game,id:Staff)=>!!g.company.team[id]
export const posted=(g:Game,id:Staff,town:Town)=>g.company.team[id]?.town===town
export const onBoard=(g:Game,id:Lead)=>!isNewcomer(id)||hired(g,id)
export const rank=(g:Game,id:Staff)=>!hired(g,id)?0:(g.company.team[id]?.experience??0)>=4?2:1
export const senior=(g:Game,id:Staff)=>rank(g,id)===2
export const employed=(g:Game)=>staffIds.filter(s=>hired(g,s))
export const stationed=(g:Game,town:Town)=>employed(g).filter(s=>g.company.team[s]?.town===town)
export const capacity=(g:Game,town:Town)=>town==='bay'?capacityOf(g.company,town)-4:built(g,'branch')?capacityOf(g.company,town):0
export const tasks=(g:Game)=>(built(g,'branch')?3:2)+Number(has(g,'retain-1'))
export const remaining=(g:Game)=>tasks(g)-g.company.spent
export const activeRiver=(g:Game)=>stationed(g,'river').length>0
export const workingLine=(g:Game)=>activeRiver(g)&&built(g,'workshop')
export const entRent=(g:Game)=>g.company.built.reduce((a,b)=>a+locations[b].rent,0)
export const expert=(g:Game,id:Staff)=>hired(g,id)&&g.company.appointments?.[id]?.track==='expert'
export const basePay=(g:Game,id:Staff)=>staff[id].wage+Number(!!g.company.appointments?.[id])
export const commuteGrant=(g:Game)=>expert(g,'su')?employed(g).length:0
export const wage=(g:Game,id:Staff)=>basePay(g,id)+Number(g.company.team[id]?.town==='river'&&!built(g,'loft'))
export const salaries=(g:Game)=>employed(g).reduce((n,id)=>n+wage(g,id),0)
export const lodgings=(g:Game)=>built(g,'loft')?0:stationed(g,'river').length
export const baseWages=(g:Game)=>salaries(g)-lodgings(g)
export const deliveryGoal=(g:Game)=>g.route==='harbor'?120:155
export const certGoal=(g:Game)=>g.route==='harbor'?80:90
export const townArt=(g:Game,town=g.company.town):World=>{
  const view=g.company.view
  if(view==='office'&&town==='bay')return [4,7,8,11,15,19,21].includes(g.week)?'night':'office'
  if(view&&view!=='office'&&built(g,view)&&locations[view].town===town)return view
  const b=g.company.built.filter(id=>locations[id].town===town).at(-1)
  return b??(town==='river'?'qichuan':[4,7,8,11,15,19,21].includes(g.week)?'night':'office')
}
export function constructionLock(g:Game,id:Building){
  if(built(g,id))return '已建成'
  if(id==='branch'&&g.week<3)return '第 3 周可签约'
  if(locations[id].town==='river'&&id!=='branch'&&!built(g,'branch'))return '先租下江畔厂房'
  if(id==='chamber'&&!built(g,'annex'))return '先打通隔壁'
  if(id==='workshop'&&!activeRiver(g))return '需分部派驻员工'
  return ''
}
export function placementLock(g:Game,id:Staff,town:Town){
  const last=g.company.team[id]
  if(last?.town===town)return '已在'+townName[town]
  if(town==='river'&&!built(g,'branch'))return '先开设栖川分部'
  if(stationed(g,town).length>=capacity(g,town))return town==='bay'&&!built(g,'annex')?'工位已满，先打通隔壁':'工位已满'
  if(!freeSeat(g.company,town))return '请在装修中放回空工位'
  if(last?.moved===g.week)return '本周已调动'
  if(g.company.alumni[id]?.left===g.week)return '下周可以返聘'
  return ''
}
export const placementCost=(g:Game,id:Staff)=>hired(g,id)?built(g,'loft')?0:2:staff[id].fee
export function campaignLock(g:Game,kind:Campaign,face:Lead){
  if(!onBoard(g,face))return '请先招募'+profiles[face].name
  if(kind==='release'&&!built(g,'studio'))return '先建品牌摄影棚'
  if(kind==='roadshow'&&!activeRiver(g))return '需栖川分部派驻员工'
  if(g.company.media.some(m=>m.week===g.week))return '本周已投放'
  if(g.week+channels[kind].delay>campaignWeeks)return '签约将晚于第 32 周'
  return ''
}
export function projection(g:Game,kind:Campaign,face:Lead):Outreach{
  const c=g.company
  const base=channels[kind]
  const tired=c.media.at(-1)?.kind===kind
  const city=kind==='roadshow'?'river':kind==='release'?'bay':c.town
  const display=exhibitEffect(g,city)
  const camera=built(g,'studio')
  const bonus=rank(g,'tao')
  const local=g.company.team.tao?.town===city
  const brand=base.brand+(camera?3:0)+(bonus?5:0)+(local?2:0)
  const reach=Math.min(100-c.brand,Math.round(brand*(tired?.55:1))+display.brand)
  const cost=Math.max(0,base.cost-(camera?4:0)-(kind==='roadshow'&&posted(g,'su','river')?5:0)-display.saving)
  const trust=Math.floor((g.rep+c.brand)/18)+Math.floor(g.bond[face]/25)
  const leads=Math.round((base.orders+bonus*4+trust+(city==='river'&&workingLine(g)?4:0))*(tired?.72:1))+(expert(g,'tao')?12:0)+display.orders
  return {kind,week:g.week,city,face,cost,reach,leads}
}
export const fatigued=(g:Game,k:Campaign)=>g.company.media.at(-1)?.kind===k
export function expectedIncome(m:Outreach){
  const orders=m.leads
  const fee=4+Math.floor(orders*.55)
  return {orders,fee}
}
export function dueWeek(m:Outreach){return m.week+channels[m.kind].delay}
export function dueMedia(g:Game){return g.company.media.filter(m=>m.orders===undefined&&dueWeek(m)<=g.week)}
export const careerCost=(g:Game)=>entRent(g)+salaries(g)
export const coreExpenses=(g:Game)=>(has(g,'hire')?16:12)+(g.ledger?4:0)+careerCost(g)-commuteGrant(g)
export function clockOffset(g:Game){
  return g.route==='harbor'?12:-8
}
export const certified=(g:Game)=>g.company.quality>=certGoal(g)
export function briefing(g:Game){
  if(!sequel(g))return '微澜 01'
  return g.route==='harbor'?'回响 02 · 桥梁试点':'回响 02 · 全线部署'
}
export const duoTogether=(g:Game)=>hired(g,'du')&&g.company.team.du?.town===g.company.team.cheng?.town
export const siteCount=(g:Game)=>g.company.heard.filter(k=>k.startsWith('trip-')).length
export const qualityGain=(g:Game)=>sequel(g)&&activeRiver(g)&&built(g,'fieldlab')?5:0
export function postOffice(g:Game){
  const c=g.company
  settleRoom(g)
  const rv=activeRiver(g)
  const morale=Number(built(g,'garden'))*5+Number(rv&&built(g,'loft'))*4+(hired(g,'su')?senior(g,'su')?7:4:0)+(posted(g,'su','bay')?2:0)
  const actual=pct(g.morale+morale)-g.morale
  if(actual){g.morale+=actual;g.entries.push('工作环境　士气 +'+actual)}
  for(const m of dueMedia(g)){
    const {fee,orders}=expectedIncome(m)
    g.cash+=fee
    postFee(g,fee)
    if(g.tapeWeek)g.orders+=orders
    else c.reserved+=orders
    Object.assign(m,{orders,fee})
    g.entries.push(channels[m.kind].name+' 签约　服务费 +'+fee+' 万 · '+(g.tapeWeek?'订单':'流片预订')+' +'+orders+' 批')
  }
  for(const id of employed(g)){
    const t=c.team[id]!
    t.experience++
    if(t.experience===4)g.entries.push(profiles[id].name+' 转正　'+staff[id].grown+' 下周可在招聘名册选择职业发展。')
  }
  if(hired(g,'du')&&hired(g,'cheng')){
    if(duoTogether(g))c.jointWeeks++
    c.connection+=connectionGain(c)
  }
  if(rv&&built(g,'fieldlab')){
    if(sequel(g)){
      const d=Math.min(100-c.quality,qualityGain(g));c.quality+=d
      if(d)g.entries.push('桥头试验站　认证 +'+d+'%')
    }else if(g.tapeWeek){
      const d=Math.min(99-g.yield,2);g.yield+=d
      if(d)g.entries.push('桥头试验站　良率 +'+d+'%')
    }else{
      const d=Math.min(100-g.verify,5);g.verify+=d
      if(d)g.entries.push('桥头试验站　验证 +'+d+'%')
    }
  }
}
export function followupTone(g:Game){
  return g.company.brand>=65&&g.rep>=60?'城市名片':g.company.brand>=30?'行业新声':'初露锋芒'
}
export function bestScene(g:Game,id:Lead){
  return has(g,'holiday-'+id)?'holiday':has(g,'launch-'+id)?'gala':'cover'
}
