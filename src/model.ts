import type { Agreement } from './commissions.ts'
import type { IslandLog } from './coast.ts'
import type { Workplace } from './workplace.ts'
export const people = ['shen', 'xia', 'xu', 'lin'] as const
export const newcomers = ['chi','tao'] as const
export const leads = [...people,...newcomers] as const
export const featured=[...leads,'du','su'] as const
export type Featured=typeof featured[number]
export const isFeatured=(v:unknown):v is Featured=>featured.some(k=>v===k)
export const isLead=(p:Featured):p is Lead=>p!=='du'&&p!=='su'
export const colleagues = ['du','cheng','gao','su'] as const
export const staffIds = [...newcomers,...colleagues] as const
export const moments = ['cover', 'work', 'field', 'date', 'crisis', 'night', 'together', 'gala', 'trip', 'holiday', 'isle', 'after', 'festival', 'end'] as const
export type Person = typeof people[number]
export type Newcomer = typeof newcomers[number]
export type Lead = typeof leads[number]
export type Staff = typeof staffIds[number]
export type Identity = Lead|typeof colleagues[number]
export const isFounder=(k:Identity):k is Person=>people.some(p=>p===k)
export const isNewcomer=(k:Identity):k is Newcomer=>k==='chi'||k==='tao'
export const worldArt=['office','night','chip','city','annex','qichuan','branch','garden','chamber','studio','fieldlab','loft','bridge','premiere','train','workshop','beacon','marsh','squall','homeward','shoals','firstlight','crossing','lanterns','exhibit','campus','prototype','bell','noodles','rooftop','firstboat','relay'] as const
export type World=typeof worldArt[number]
export const snapshots=['du-cover','cheng-cover','du-evening','cheng-evening','crew-pair','gao-cover','gao-evening','su-cover','su-evening','du-after','du-festival','su-after','su-festival'] as const
export type TeamPhoto=typeof snapshots[number]
export type Moment = typeof moments[number]
export type Artwork = `${Lead}-${Moment}` | World | TeamPhoto
export const cast = {
  shen: {name:'沈知微', age:30, role:'模拟芯片架构师', focus:65, color:'#ffc9b2',
    hobby:'喜欢收集声音。工作台最底下的抽屉里，整整齐齐码着十几盘旧磁带。',
    skill:'设计', place:'七号码头', clue:'拔下水听器，三十二秒一次的脉冲还在。来自海里的声音可以排除了。',
    cuts:['落日样片','玻璃上的波形','耳机里的海','末班渡轮','留一盏灯','风停之前','录音键','返听','小站的回声','海面下的来信','磁带的空白处','听得见的螺丝','月亮收音机','第一份早餐'],
    token:'一张折成小船的旧船票', invite:['一起坐末班渡轮','去听她没说完的话','天台的晚风','替明年录一盘磁带']},
  xia: {name:'夏岚', age:26, role:'硬件验证工程师', focus:68, color:'#ffb179',
    hobby:'周末去攀岩。总说器材包上那枚旧快挂还好用，却从没见她拿它上过岩壁。',
    skill:'验证', place:'白礁晶圆厂', clue:'换过三批裸片，间隔分毫不差。单独给模拟前端供电时，脉冲消失。',
    cuts:['探头与橘子汽水','第七次误差','玻璃另一侧','保护员','没亮的那一格','橘色头盔','头盔上的猫','橘色开场','第七颗铆钉','夏天的最后一板','雨后的快挂','倒着滑的夏岚','金鱼的心跳','一起登顶'],
    token:'一枚磨花的蓝色快挂', invite:['去港口攀岩馆','陪她再测一遍','沿海公路兜风','去海边车铺取头盔']},
  xu: {name:'许曼宁', age:34, role:'商务合伙人', focus:68, color:'#efa9b2',
    hobby:'能记住每个客户的账期，却总在一家黑胶店待到打烊。听到跳针会笑。',
    skill:'商务', place:'滨海会展中心', clue:'展台录像里的状态灯每三十二秒闪一次。闪光瞬间，示波器上恰好出现一根尖峰。',
    cuts:['被圈出的零','笔尖落下之前','开馆之前','唱片的另一面','雨停以前','只跳一支','一把空店的钥匙','空杯','茶馆里的第三把椅子','那张手写酒单','潮声限定版','一颗白球','客人点的第一首','星期天营业'],
    token:'一张写着 B 面曲序的纸袋', invite:['逛一家黑胶唱片行','带伞去接她','最后一支舞','陪她去看海边的空店']},
  lin: {name:'林听雨', age:28, role:'版图设计师', focus:68, color:'#a6ded4',
    hobby:'常把银杏叶夹在版图打印稿里。遇到难题，她就拿出红铅笔，从终点往回画。',
    skill:'版图', place:'榆巷电子铺', clue:'老版样板上，状态灯和前置放大器共用一段很细的回流线。灯亮时这段线上有压降。',
    cuts:['纸上的路','透光的图层','一盏小红灯','不会褪的蓝','红笔的背面','河上的花火','灯塔的开关','银杏胸针','桥上的拓片','浸在荷香里','一只纸燕','第九张底片','一盏叶脉','透过叶脉的光'],
    token:'一枚银杏蓝晒书签', invite:['去蓝晒工坊','陪她改一根线','河堤上的烟花','一起做一座小灯塔']},
  chi:{name:'池晚晴',age:29,role:'封装可靠性工程师',focus:65,color:'#a9d7fe',
    hobby:'她把碎玻璃一粒粒装进小铁盒。星期三夜里，那些碎片会在炉子里变成一片海。',skill:'封装',
    cuts:['透明的答卷','冷与热','一粒盐','炉火边的蓝','留样编号','窗边的星球','两种海水','冰蓝时刻','过桥的风','温泉的雾','小鸟的心脏','水母的影子','替风铃按个停','没有裂纹的早晨'],
    token:'一枚边角还没磨圆的蓝玻璃',invite:['去一趟玻璃工房','替她签收一只铁盒','在观星台等她','烧一盏海蓝色的灯']},
  tao:{name:'陶映',age:27,role:'品牌纪录片导演',focus:66,color:'#ffd08b',
    hobby:'日落前十分钟，她习惯把镜头反过来。剪片时，那十分钟从来不给任何人看。',skill:'宣发',
    cuts:['对焦之前','镜头后面','收工以后','最后两张','没有署名的人','片尾彩蛋','小小放映员','红毯以外','五点四十二分','晴天的底片','借我十秒','漏光的那一格','今晚谁掌镜','这一格留给你'],
    token:'一条冲洗过的电影底片',invite:['去旧照相馆冲胶卷','陪她剪掉一个镜头','去看露天电影','包一座微型放映厅']}
} as const
export const profiles={...cast,du:{name:'杜若',role:'供应链经理',age:31,focus:66},cheng:{name:'程屿',role:'现场应用工程师',age:32,focus:65},
  gao:{name:'高谨',age:39,role:'研发总监',focus:65},su:{name:'苏棠',age:25,role:'行政专员',focus:65}} as const
export const epilogueTitle=(p:Lead)=>cast[p].cuts[moments.indexOf('end')]
export const totalPhotos=leads.length*moments.length+snapshots.length
export const contracts = {
  harbor: {name:'内湾试点', customer:'临津港务', feature:'低功耗传感芯片', thresholds:[80,75,75], goal:72, yieldGoal:78, price:2, tapeCost:68, baseOrders:52},
  ocean: {name:'远海专线', customer:'南屿观测站', feature:'低噪声传感芯片', thresholds:[90,85,90], goal:100, yieldGoal:86, price:3, tapeCost:86, baseOrders:76}
} as const
export type Route = keyof typeof contracts
export type Speaker = Identity|'me'|'narrator'
export type RoleStats = Record<Lead, number>
export const numeric = ['cash','morale','rep','design','layout','verify','yield','orders','stock','shipped'] as const
export type Stat = typeof numeric[number]
export const statLabel:Record<Stat,string> = {cash:'资金',morale:'士气',rep:'口碑',design:'设计',layout:'版图',verify:'验证',yield:'良率',orders:'订单',stock:'库存',shipped:'交付'}
export const statUnit:Record<Stat,string> = {cash:'万',morale:'',rep:'',design:'%',layout:'%',verify:'%',yield:'%',orders:'批',stock:'批',shipped:'批'}
export const labStats = ['design','layout','verify'] as const
export const makeArt = (id:Lead, shot:Moment):Artwork => `${id}-${shot}`
export const photoArt:Artwork[]=[...leads.flatMap(id=>moments.map(m=>makeArt(id,m))),...snapshots]
export const places:Record<Person,string> = {shen:'研发室',xia:'测试台',xu:'会议室',lin:'版图室'}
export const actions = ['design','layout','verify','review','overtime','order','trim','produce','screen','consult','hire','license','pitch','outing','rest','visit','explore','harden','pilotRun','survey','fieldTest'] as const
export type ActionId = typeof actions[number]
export type Action = {id: ActionId, person?: Lead}
export type Frame = {who: Speaker, art: Artwork, place: string, text: string}
export type Effect = Partial<Record<Stat,number>> & {
  bonds?: Partial<RoleStats>
  flag?: string
  route?: Route
  partner?: Lead
  meeting?: Lead
  found?: Person
  tape?: 'regular'|'premium'
  outreach?: number
  qualification?: number
}
export type Choice = {label:string, note?:string, effect?: Effect, answer?: Beat[]}
export type Beat = Frame & {options?: Choice[]}
export type Job = {kind:'action',action:Action} | {kind:'incident'|'accounts'|'sign'|'credit'|'recap'|'mystery'|'wrap'|'finish'|'desk'}
export const buildings=['annex','garden','chamber','studio','branch','fieldlab','loft','workshop'] as const
export const campaigns=['journal','release','fair','roadshow'] as const
export type Campaign=typeof campaigns[number]
export type Building=typeof buildings[number]
export type Town='bay'|'river'
export type Career='expert'|'mentor'
export type Appointment={track:Career,week:number}
export type Posting={town:Town,experience:number,joined:number,moved?:number}
export type Outreach={kind:Campaign,week:number,city:Town,face:Lead,cost:number,reach:number,leads:number,orders?:number,fee?:number}
export type Company={
  workplace?:Workplace
  built:Building[]
  team:Partial<Record<Staff,Posting>>
  exhibits?:Partial<Record<Town,import('./exhibit.ts').Chip>>
  appointments?:Partial<Record<Staff,Appointment>>
  alumni:Partial<Record<Staff,{experience:number,left:number}>>
  town:Town
  view?:Building|'office'
  spent:number
  brand:number
  reserved:number
  media:Outreach[]
  heard:string[]
  mail:string[]
  connection:number
  quality:number
  clock:number
  initialEnding?:string
  jointWeeks:number
}
export const newCompany=():Company=>({built:[],team:{},alumni:{},town:'bay',spent:0,brand:0,reserved:0,media:[],heard:[],mail:[],connection:0,quality:0,clock:0,jointWeeks:0})
export const sequel=(g:Game)=>g.week>12&&g.week<=22
export const coast=(g:Game):g is Game & {isles:IslandLog}=>g.week>=23&&!!g.isles
export const campaignWeeks=32
export const productName=(g:Game)=>coast(g)?'候鸟 03':sequel(g)?'回响 02':'微澜 01'
export type Screen = 'plan'|'read'|'report'|'end'
export type Snapshot = Record<Stat,number>
export type Report = {week:number, budget?:import('./settlement.ts').Budget, oldOrdersFilled?:number, before:Snapshot, after:Snapshot, entries:string[], actions:string[]}
export type BenchSetting = {bias:number,cap:number,chop:boolean}
export type Game = Snapshot & {
  reminders?:Record<number,string>
  trials?:import('./trials.ts').Trials
  relays?:import('./relay.ts').Relay[]
  suppers?:import('./supper.ts').Supper[]
  budget?:import('./settlement.ts').Budget
  takings?:number
  daybook?:import('./daybook.ts').Daybook
  dates?:import('./dateTime.ts').Datebook
  duet?:{id:Lead,weeks:number[]}
  growth?:import('./venture.ts').Growth
  repairs?:import('./arrayLab.ts').Repairs
  products?:import('./service.ts').Product[]
  evenings?:import('./lantern.ts').NightOut[]
  lights?:import('./lantern.ts').Strip
  ledger?:import('./finance.ts').Ledger
  version:1
  isles?:IslandLog
  wishes?:Partial<Record<Identity,1|2>>
  agreements?:Agreement[]
  week:number
  route:Route
  phase:Screen
  plan:Action[]
  flags:string[]
  bond: RoleStats
  meetings:RoleStats
  clues:Person[]
  partner:Lead|null
  company:Company
  tapeWeek:number
  retest?:number[]
  queue:Job[]
  script:Beat[]
  history:Frame[]
  reports:Report[]
  entries:string[]
  before:Snapshot
  ending:string
  turns:number[][]
  bench?:BenchSetting
}
export type Album = {books?:Partial<Record<Lead,Frame[][]>>,frames:Partial<Record<Artwork,Frame[]>>, unlocked:Artwork[], outcomes:string[],wardrobe?:Partial<Record<Lead,Moment>&Record<'du'|'su',TeamLook>>,pinned?:Featured}
export const teamLooks=['cover','after','festival','evening'] as const
export type TeamLook=typeof teamLooks[number]
export type Look=Moment|'evening'
export const looksFor=(p:Featured):readonly Look[]=>isLead(p)?moments:teamLooks
export const freeLook=(s:Look)=>s==='cover'||s==='gala'||s==='after'||s==='festival'
export function outfitArt(p:Featured,shot:Look='cover'):Artwork{
  return (p+'-'+(looksFor(p).includes(shot)?shot:'cover')) as Artwork
}
export type Edition = 'family'|'original'
export type Options = {teaching?:import('./tutorialSettings.ts').Teaching,workspace?:'focus'|'full',businessSize?:1|1.15,challenge?:boolean, edition:Edition, effects?:number,room?:number,music:number, muted:boolean, speed:number, interval:number, reduce:boolean, size:number}
export function frame(art:Artwork,place:string,who:Speaker,text:string,options?:Choice[]):Beat{
  return options?.length ? {art,place,who,text,options} : {art,place,who,text}
}
export function say(id:Lead, shot:Moment, place:string, text:string, options?:Choice[]):Beat {
  return frame(makeArt(id,shot),place,id,text,options)
}
export function speaker(id:Speaker){return id==='me'?'我':id==='narrator'?'':profiles[id].name}
export const has=(g:Game,flag:string)=>g.flags.includes(flag)
export function snapshot(g:Snapshot):Snapshot {
  return Object.fromEntries(numeric.map(k=>[k,g[k]])) as Snapshot
}
export function signed(n:number) { return n>0?'+'+n:String(n) }
export function pct(n:number) {return Math.min(100,Math.max(0,n))}
export function effectsText(e:Effect){
  const parts:string[]=[]
  for(const k of numeric)if(e[k])parts.push(statLabel[k]+signed(e[k]!)+statUnit[k])
  for(const id of leads)if(e.bonds?.[id]) parts.push(cast[id].name+signed(e.bonds[id]!))
  if(e.outreach)parts.push('知名度'+signed(e.outreach))
  if(e.qualification)parts.push('认证'+signed(e.qualification)+'%')
  return parts.join('  ·  ')
}
export const pad=(n:number)=>String(n).padStart(2,'0')
export const storySeed=(g:Game)=>g.daybook?.seed??((0x51c097+(g.route==='ocean'?427:0)+(g.ledger?521:0))>>>0)
export const gameWeek=(g:Game)=>'第 '+pad(g.week)+' 周'
export const emptyAlbum=():Album=>({frames:{},unlocked:leads.map(p=>makeArt(p,'cover')),outcomes:[]})
export const defaults:Options={edition:'family',effects:46,room:0,music:36,muted:false,speed:1,interval:3.6,reduce:false,size:1}
