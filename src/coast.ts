import { upgraded } from './service.ts'
import { coast, has } from './model.ts'
import type { Game, Lead, Route } from './model.ts'
import { activeRiver, built, hired, posted } from './enterprise.ts'

// The chart and the station ledger share the same stable site keys. Routes
// point outward from the pier. Either side of the lagoon reaches the beacon.
export const sites=['pier','reed','pan','tower','mill','arch'] as const
export type Site=typeof sites[number]
type Landmark={
  name:string, x:number, y:number, lead:Lead, from:Site[], cash:number, parts:number, base:number,
  brief:string, voice:string, after:string
}
export const islands:Record<Site,Landmark>={
  pier:{name:'燕尾港',x:17,y:64,lead:'xu',from:[],cash:10,parts:10,base:2,
    brief:'把第一台拾音器挂在渡轮时刻表背后。这里有岸电，风雨天也能补足两格。',
    voice:'码头的燕子',after:'卖票的阿姨只听了五秒就说，是去年在她窗口搭窝的那一家。'},
  reed:{name:'芦花荡',x:24,y:24,lead:'tao',from:['pier'],cash:15,parts:12,base:3,
    brief:'低矮木桩藏在芦苇里。起雾时鸟群会贴着水面飞，每周多录两段。',
    voice:'雾里一声长哨',after:'镜头被露水糊住的那几分钟，一只大白鹭从话筒前走了过去。'},
  pan:{name:'镜盐田',x:46,y:79,lead:'chi',from:['pier'],cash:16,parts:14,base:3,
    brief:'盐田上无遮无挡。晴天多录两段，电池还能多补一格。',
    voice:'盐粒落水',after:'晒盐人替我们扶正了歪掉的杆子。录音的尾巴上有一声很轻的「好了」。'},
  tower:{name:'折青灯塔',x:53,y:34,lead:'shen',from:['reed','pan'],cash:22,parts:18,base:4,
    brief:'东西两路在塔顶相接。只要一侧接通就能架站。三座站调谐后，来这里查一查旧录音。',
    voice:'四点十七分',after:'所有频谱里都夹着同一声咳嗽。潮水退到最远时，它也没有变轻。'},
  mill:{name:'长风屿',x:82,y:55,lead:'xia',from:['pan','tower'],cash:24,parts:20,base:5,
    brief:'接入岛上的小风机。风雨天额外补三格电，适合在坏天气里追踪鸟群。',
    voice:'桨叶之间',after:'桨叶扫过，停顿，扫过。一声短促的鸟鸣，偏偏挑中间那条小缝钻过来。'},
  arch:{name:'双拱礁',x:84,y:19,lead:'lin',from:['tower','mill'],cash:30,parts:24,base:6,
    brief:'外海最后一站。礁石间回声繁复，完成调谐后比其他站再多录两段。',
    voice:'两座门洞',after:'同一只鸟叫了三次。林听雨沿着回声画了一条弧，正好穿过两个门洞。'}
}
export type Station={site:Site,week:number,power:number,recorded:number,tuned:boolean}
export const modes=['save','auto','boost'] as const
export type Mode=typeof modes[number]
export type IslandLog={
  stations:Station[],mode:Mode,reserve:number,joint?:number,
  service?:number,previous?:string
}
export const stationModes:Record<Mode,{name:string,drain:number,delta:number}>={
  save:{name:'节能',drain:1,delta:-1},auto:{name:'标准',drain:2,delta:0},boost:{name:'追踪',drain:3,delta:2}
}
export const initialIsles=():IslandLog=>({stations:[],mode:'auto',reserve:15})
export const voyageGoals={
  harbor:{label:'潮间带普查',sites:3,clips:68,ship:80,orders:46},
  ocean:{label:'外海联测',sites:5,clips:160,ship:185,orders:74}
} as const
export const objective=(g:Game)=>voyageGoals[g.route]
export const allClips=(g:Game)=>(g.isles?.stations.reduce((s,v)=>s+v.recorded,0)??0)+(g.isles?.joint??0)
export const tunedCount=(g:Game)=>g.isles?.stations.filter(s=>s.tuned).length??0
export const station=(g:Game,k:Site)=>g.isles?.stations.find(s=>s.site===k)
export const targetMet=(g:Game)=>coast(g)&&g.isles.stations.length>=objective(g).sites&&allClips(g)>=objective(g).clips&&g.shipped>=objective(g).ship
export function stationBrief(g:Game){
  const goal=objective(g)
  return '第 32 周 · '+goal.sites+' 站 / '+goal.clips+' 段 / '+goal.ship+' 批'
}
export function stockForSale(g:Game){
  return Math.max(0,g.stock-(coast(g)?g.isles.reserve:0))
}
const skies=['sun','mist','sun','wind','rain','rain','sun','mist','wind','sun'] as const
export type Weather=typeof skies[number]
export const conditions:Record<Weather,{label:string,solar:number,desc:string}>={
  sun:{label:'晴朗',solar:3,desc:'日照充足，盐田观测有利'},
  mist:{label:'晨雾',solar:1,desc:'鸟群低飞，芦苇荡多录两段'},
  wind:{label:'海风',solar:2,desc:'长风屿风力发电'},
  rain:{label:'暴雨',solar:0,desc:'日照中断，优先检查低电量站'}
}
export const weather=(week:number):Weather=>skies[week-23]??'sun'
export const capacity=6
export function stationCost(g:Game,k:Site){
  const d=islands[k]
  const cash=d.cash-(hired(g,'du')?3:0)-(activeRiver(g)?2:0)
  const parts=d.parts-(hired(g,'chi')?2:0)
  return {cash,parts}
}
export const serviceCost=(g:Game)=>14-(hired(g,'cheng')?4:0)-(activeRiver(g)?2:0)
export function linked(g:Game,id:Site){
  const req=islands[id].from
  return !req.length||req.some(p=>station(g,p))
}
export function outputAt(g:Game,s:Station,mode:Mode=g.isles?.mode??'auto'){
  const w=weather(g.week),k=s.site
  const gust=w==='rain'||w==='wind'
  const solar=Math.max(k==='pier'?2:0,conditions[w].solar)+(k==='mill'&&gust?3:k==='pan'&&w==='sun'?1:0)
  const reserve=g.week===27&&has(g,'stormCells')?2:0
  const energy=Math.min(capacity,s.power+solar+reserve)
  const profile=stationModes[mode]
  const gain=(k==='pan'&&w==='sun'||k==='reed'&&w==='mist'?2:0)+(s.tuned?k==='arch'?3:1:0)
  const online=energy>=profile.drain
  const clips=online?islands[k].base+profile.delta+gain:0
  return {clips,online,solar:solar+reserve,power:energy-(online?profile.drain:0)}
}
export function coastForecast(g:Game,mode?:Mode){
  const readings=(g.isles?.stations??[]).map(s=>({site:s.site,...outputAt(g,s,mode)}))
  const active=readings.filter(s=>s.online).length
  const bonus=active>=2&&posted(g,'gao','river')?2:0
  const relay=active&&activeRiver(g)&&built(g,'fieldlab')?2:0
  const extra=bonus+relay+(active>=2&&upgraded(g,'rail')?3:0)
  const clips=readings.reduce((a,v)=>a+v.clips,0)+extra
  const indexing=has(g,'retain-2')?active*4:0
  const income=Math.floor(clips/3)+indexing
  return {readings,active,clips,extra,indexing,income}
}
export function settleCoast(g:Game){
  if(!coast(g))return
  const log=g.isles
  const {readings,clips,income,extra,indexing}=coastForecast(g)
  for(const [i,r] of readings.entries()){
    log.stations[i].power=r.power
    log.stations[i].recorded+=r.clips
  }
  if(extra)log.joint=(log.joint??0)+extra
  g.cash+=income
  const paused=readings.filter(r=>!r.online).map(r=>islands[r.site].name)
  g.entries.push('折青群岛 · '+conditions[weather(g.week)].label+'　'+(log.stations.length?
    '收录 '+clips+' 段'+(extra?'（含联合分析 '+extra+' 段）':'')+' · 服务费 +'+income+' 万'+(indexing?'（含鸟鸣索引 '+indexing+' 万）':'')+(paused.length?' · 补电停采 '+paused.join('、'):'')
    :'本周没有监测站，打开群岛海图，从燕尾港开始'))
  if(log.reserve>0&&g.stock>0)g.entries.push('建站留货　保留 '+Math.min(log.reserve,g.stock)+' 批不外售，海图可调整留货量')
}
export function validIsles(value:unknown,week:number,flags:string[],prior:Record<string,string>){
  if(week<23)return value===undefined
  const c=value as IslandLog
  if(!c||!Array.isArray(c.stations)||c.stations.length>6||!modes.includes(c.mode)||![0,15,30,45].includes(c.reserve))return false
  if(c.joint!==undefined&&(!Number.isInteger(c.joint)||c.joint<0||c.joint>(week-22)*7||!c.stations.length))return false
  if(c.previous!==undefined&&(typeof c.previous!=='string'||!Object.hasOwn(prior,c.previous)))return false
  if(c.service!==undefined&&(!Number.isInteger(c.service)||c.service<23||c.service>week||!c.stations.length))return false
  const have=new Set<Site>()
  let first=23
  for(const s of c.stations){
    if(!s||!sites.includes(s.site)||have.has(s.site)||typeof s.tuned!=='boolean')return false
    if(!Number.isInteger(s.week)||s.week<first||s.week>week||!Number.isInteger(s.power)||s.power<0||s.power>capacity)return false
    if(!Number.isInteger(s.recorded)||s.recorded<0||s.recorded>16*(week-s.week+1))return false
    const req=islands[s.site].from
    if(req.length&&!req.some(k=>have.has(k)))return false
    have.add(s.site)
    first=s.week
  }
  if(sites.some(k=>flags.includes('island-'+k)&&!have.has(k)))return false
  if(flags.includes('oldTape')&&(!have.has('tower')||c.stations.filter(p=>p.tuned).length<3))return false
  return true
}

// A small pass-band game. The fictional receiver has fourteen adjacent
// spectral bins. The input contains two useful harmonics and two interferers.
// All checks use the very same trace that the player sees on the instrument.
export type Dial={center:number,width:number,gain:number}
export const baseDial=():Dial=>({center:7,width:5,gain:1})
export const bins=14
export const widths=[3,5,7]
export const gains=[1,2,3,4]
export function band(site:Site,route:Route){
  const i=sites.indexOf(site)
  const center=[4,10,7,5,9,8][i]
  const width=[3,3,5,5,7,7][i]
  const side=(width-1)/2
  const weak=[3,2,3,2,2,3][i]
  const offset=route==='harbor'?center:15-center
  return Array.from({length:bins},(_,i)=>{
    const f=i+1
    const rel=f-offset
    const target=Math.abs(rel)===side
    const a=target?(rel<0?weak:weak+1):Math.abs(rel)===side+1?9:(i+center)%3===0?1:0
    return {f,a,target}
  })
}
export function receive(site:Site,route:Route,d:Dial){
  const valid=Number.isInteger(d.center)&&d.center>=1&&d.center<=bins&&widths.includes(d.width)&&gains.includes(d.gain)
  const levels=band(site,route).map(b=>{
    const inside=Math.abs(b.f-d.center)<=Math.floor(d.width/2)
    return {...b,inside,value:inside?b.a*d.gain:0}
  })
  const signal=levels.filter(l=>l.target)
  const reason=!valid?'请检查接收参数':signal.some(b=>!b.inside)?'把两道青色鸟鸣一起框住':
    levels.some(b=>!b.target&&b.a===9&&b.inside)?'橙色杂音入带了，缩小带宽或移动中心':
    signal.some(b=>b.value>12)?'峰值削顶，调低增益':signal.some(b=>b.value<8)?'信号太弱，调高增益':''
  return {levels,reason,pass:!reason}
}
