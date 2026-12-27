import { isFounder, isLead, pct, people, profiles, signed, staffIds } from './model.ts'
import type { Building, Company, Game, Identity, Town } from './model.ts'
import { isToken, souvenirs, tokens } from './tokens.ts'

export const identities:Identity[]=[...people,...staffIds]
export const materials={
  oak:{name:'蜂蜜橡木',color:'#e7b888'},mist:{name:'雾蓝水泥',color:'#acc9d4'},
  ash:{name:'白蜡木',color:'#f2ddba'},walnut:{name:'胡桃木',color:'#a46e58'}
}
export const coatings={
  mint:{name:'海盐青',color:'#77b5b2'},navy:{name:'墨蓝',color:'#415e83'},
  peach:{name:'蜜桃',color:'#eb967a'},olive:{name:'松柏绿',color:'#5c887a'}
}
export const furnishings={
  desk:{name:'芯片工位',cost:0,cat:'工位',info:'含电脑、办公椅。椅子旁必须留出走道，租约内可免费移动。'},
  plant:{name:'龟背竹',cost:2,cat:'绿植',info:'两格内舒适 +6，喜绿植的人再 +8。'},
  citrus:{name:'小橘子树',cost:4,cat:'绿植',info:'三格内舒适 +6，喜绿植的人再 +8。'},
  flowers:{name:'绣球花篮',cost:3,cat:'绿植',info:'两格内舒适 +6，给邻座的同事添些好心情。'},
  lamp:{name:'阅读落地灯',cost:3,cat:'专注',info:'两格内专注 +7，适合远离窗户的位置。'},
  shelf:{name:'资料书架',cost:5,cat:'专注',info:'两格内专注 +6，喜欢查资料的同事再 +8。'},
  partition:{name:'吸音屏风',cost:4,cat:'专注',info:'一格内隔绝噪音、专注 +5。遮住相邻视线，减慢交流。'},
  bench:{name:'波形工作台',cost:9,cat:'专注',info:'两格内工程人员专注 +11，其他人受蜂鸣声干扰。'},
  server:{name:'仿真机柜',cost:8,cat:'专注',info:'三格内工程人员专注 +9，风扇会干扰一格内的所有人。'},
  copier:{name:'打印机',cost:4,cat:'专注',info:'三格内商务与行政专注 +8，靠得太近会受噪音影响。'},
  coffee:{name:'手冲咖啡吧',cost:6,cat:'休息',info:'三格内舒适 +6，员工会来喝咖啡。紧挨工位会有噪音。'},
  sofa:{name:'双人沙发',cost:7,cat:'休息',info:'占两格。三格内舒适 +7，附近同事更易增进感情。'},
  aquarium:{name:'小小海洋',cost:7,cat:'休息',info:'三格内舒适 +6。喜欢安静的人额外恢复专注。'},
  water:{name:'饮水机',cost:3,cat:'休息',info:'两格内舒适 +5，提供一处小休地点。'},
  board:{name:'讨论白板',cost:5,cat:'休息',info:'三格内的同事更易交流，外向的人专注 +8。'},
  rug:{name:'编织地毯',cost:2,cat:'装饰',info:'可铺在工位下或走道上。覆盖本格舒适 +4。'},
  runner:{name:'靛蓝长毯',cost:3,cat:'装饰',info:'占两格，可在上面摆放家具。覆盖处舒适 +4。'},
  showcase:{name:'样片展柜',cost:16,cat:'装饰',info:'点击查看芯片结构。展出样片能增强当地宣发，效果按城市结算，多个展柜不叠加。'},
  award:{name:'晶圆展台',cost:5,cat:'装饰',info:'两格内专注 +4。点击金色晶圆可进入修复台。'},
  vinyl:{name:'黑胶唱机',cost:5,cat:'装饰',info:'三格内外向的人舒适 +9。靠得太近会影响安静工作。'},
  herbs:{name:'薄荷花架',cost:0,cat:'绿植',info:'屋顶花园赠品。三格内舒适 +7，喜欢绿植的人还会得到偏好加成。'},
  camera:{name:'相机三脚架',cost:0,cat:'专注',info:'品牌摄影棚赠品。三格内外向员工专注 +9。点击相机可安排宣发。'},
  oven:{name:'桌上温循箱',cost:0,cat:'专注',info:'可靠性实验室赠品。两格内工程人员专注 +10，点击可进入研发。'},
  signal:{name:'桥振记录仪',cost:0,cat:'专注',info:'桥头试验站赠品。三格内专注 +7，桥检期间点击可直接校时。'},
  telescope:{name:'观星望远镜',cost:8,cat:'休息',info:'三格内舒适 +6。喜欢独处的员工另加 4 点专注。'},
  fountain:{name:'石阶小水景',cost:6,cat:'绿植',info:'三格内舒适 +7。和植物相伴时再加 3 点舒适。'},
  radio:{name:'木壳收音机',cost:5,cat:'休息',info:'三格内外向的员工舒适 +8。紧邻工位会有噪音。'},
  drafting:{name:'斜面绘图台',cost:8,cat:'专注',info:'两格内工程人员专注 +8，其他人专注 +4。点绘图台可修复坏点。'},
  waferLamp:{name:'晶圆留影灯',cost:0,cat:'装饰',info:'首次拼片签收的纪念灯。三格内专注 +6，和斜面绘图台一起覆盖座椅时舒适再加 4。放在合伙人身边会触发「灯下小事」。点灯看拼片。'},
  owl:{name:'铜翼猫头鹰',cost:0,cat:'装饰',info:'完成一次委托的纪念品。三格内专注 +5。点它可看经营简报。'},
  greenhouse:{name:'掌心暖房',cost:0,cat:'绿植',info:'三位同事的心愿成真。三格内舒适 +8，喜爱绿植的员工也会得到偏好加成。'},
  starfish:{name:'星鱼灯',cost:0,cat:'装饰',info:'在港口灯会点亮两段灯路。周末获赠。三格内舒适 +6，与木壳收音机搭配再加专注 +4。点灯安排夜晚。'},
  lighthouse:{name:'折青灯塔模型',cost:0,cat:'装饰',info:'调谐三站的纪念品。三格内专注与舒适各 +5。点它可回到群岛海图。'},
  nightFrame:{name:'夜景灯箱',cost:0,cat:'装饰',info:'第一次短讯赴约的纪念品。三格内舒适 +6。可在下班短讯中选取灯箱风景，点击灯箱打开信箱。'},
  console:{name:'工坊中控台',cost:0,cat:'专注',info:'首次安装封测设备获赠。两格内专注 +6。点击查看工坊，来电时直达值班台。'},
  ...souvenirs,
  rocker:{name:'午休摇椅',cost:0,cat:'休息',info:'江景公寓赠品。三格内舒适 +8，安静的员工还可恢复 4 点专注。'}
} as const
export type Kind=keyof typeof furnishings
export const kinds=Object.keys(furnishings) as Kind[]
export type Cell={x:number,y:number}
export type Piece=Cell&{id:number,kind:Kind,dir:number,tint?:number,owner?:Identity}
export type Floor={
  items:Piece[]
  owned:Partial<Record<Kind,number>>
  material:keyof typeof materials
  wall:keyof typeof coatings
}
export type Workplace={
  floors:Record<Town,Floor>
  mood:Partial<Record<Identity,number>>
  ties:Record<string,number>
  memories:string[]
}
export const paint=['原色','湖蓝','樱粉','嫩绿','深棕']
export const directions:Cell[]=[{x:1,y:0},{x:0,y:1},{x:-1,y:0},{x:0,y:-1}]
export const add=(a:Cell,b:Cell)=>({x:a.x+b.x,y:a.y+b.y})
export const same=(a:Cell,b:Cell)=>a.x===b.x&&a.y===b.y
export const distance=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)
export const coord=(c:Cell)=>c.y*20+c.x
export const square=(c:Cell)=>String.fromCharCode(65+c.y)+(c.x+1)
export const carpet=(kind:Kind)=>kind==='rug'||kind==='runner'
export const wide=(kind:Kind)=>kind==='desk'||kind==='sofa'||kind==='runner'
export const tiles=(p:Piece):Cell[]=>wide(p.kind)?[p,add(p,directions[p.dir])]:[p]
export const shape=(c:Company,town:Town)=>town==='bay'?{w:c.built.includes('annex')?14:10,h:8}:{w:c.built.includes('workshop')?10:8,h:7}
export const entrance=(town:Town):Cell=>({x:0,y:town==='bay'?5:4})
export const inBounds=(c:Cell,size:{w:number,h:number})=>c.x>=0&&c.x<size.w&&c.y>=0&&c.y<size.h
export const teamAt=(c:Company,town:Town):Identity[]=>[...(town==='bay'?people:[]),...staffIds.filter(s=>c.team[s]?.town===town)]
export const desks=(f:Floor)=>f.items.filter(p=>p.kind==='desk')
export const deskFor=(f:Floor,id:Identity)=>f.items.find(p=>p.owner===id)
export const capacityOf=(c:Company,town:Town)=>town==='bay'?5+(c.built.includes('annex')?2:0):2+(c.built.includes('workshop')?1:0)
export const countKind=(f:Floor,kind:Kind)=>f.items.filter(p=>p.kind===kind).length
export const nextId=(f:Floor)=>Math.max(0,...f.items.map(i=>i.id))+1

type Kit=[Kind,number,number,number?,number?]
const bayKit:Kit[]=[
  ['desk',2,1,1],['desk',5,2,0,1],['desk',7,5,3,2],['desk',2,4,0,3],['desk',5,5,1],
  ['plant',0,0],['shelf',0,1,0],['award',0,2],['lamp',0,3],['plant',0,7],
  ['sofa',1,7,0,1],['coffee',3,7,3],['rug',2,6],['rug',3,6],
  ['citrus',4,0],['board',6,0,1],['bench',8,0,1],['server',9,0],
  ['water',9,2],['copier',9,3,2],['flowers',9,5],['aquarium',8,7,3],
  ['runner',5,2,0],['runner',2,4,0],['runner',7,5,3],['runner',2,1,1]
]
const annexKit:Kit[]=[['desk',11,2,1,1],['desk',11,5,3,2],['plant',13,0],['shelf',11,0,1],['sofa',12,7,0,3],['lamp',13,4]]
const riverKit:Kit[]=[
  ['desk',2,2,0,1],['desk',5,3,3,2],['citrus',0,0],['shelf',0,1],['award',0,2],
  ['sofa',1,6,0,2],['coffee',3,6,3],['plant',7,0],['bench',4,0,1],['board',2,0,1],['water',7,2],['lamp',7,4],['flowers',6,6],
  ['runner',2,2,0],['runner',5,3,3]
]
const workshopKit:Kit[]=[['desk',8,3,1,4],['server',9,0],['bench',8,0,1],['plant',9,6]]
export const gifts:Partial<Record<Building,Kit>>={
  garden:['herbs',0,6,0],studio:['camera',6,7,3],chamber:['oven',12,0,1],
  fieldlab:['signal',6,0,1],loft:['rocker',0,6,0]
}
export function buildingGift(id:Building){return gifts[id]?.[0]}
export const giftKind=(k:Kind)=>k!=='desk'&&furnishings[k].cost===0
// A facility signs over one personal item on its first opening. It remains
// on the local inventory after a lease ends, including when it was in storage.
function deliverGifts(c:Company,town:Town,f:Floor){
  for(const id of c.built){
    const gift=gifts[id]
    if(!gift||f.owned[gift[0]]||town!==(id==='fieldlab'||id==='loft'?'river':'bay'))continue
    install(f,[gift])
    // Respect custom layouts. If the default spot is in use, leave it boxed.
    if(obstruction(c,town,f))f.items.pop()
  }
}

function install(f:Floor,kit:Kit[]){
  let id=nextId(f)
  for(const [kind,x,y,dir=0,tint=0] of kit){
    f.items.push({id:id++,kind,x,y,dir,tint})
    f.owned[kind]=(f.owned[kind]??0)+1
  }
}
function seatTeam(c:Company,town:Town,f:Floor){
  const ids=teamAt(c,town)
  const group=desks(f)
  for(const p of group)if(p.owner&&!ids.includes(p.owner))delete p.owner
  for(const id of ids)if(!deskFor(f,id)){
    const seat=group.find(p=>!p.owner)
    if(seat)seat.owner=id
  }
}
export function preset(c:Company,town:Town):Floor{
  const bay=town==='bay'
  const f:Floor={items:[],owned:{},material:bay?'oak':'mist',wall:bay?'mint':'navy'}
  install(f,bay?bayKit:riverKit)
  if(c.built.includes(bay?'annex':'workshop'))install(f,bay?annexKit:workshopKit)
  seatTeam(c,town,f)
  deliverGifts(c,town,f)
  return f
}
export function workplace(c:Company):Workplace{
  return c.workplace??{floors:{bay:preset(c,'bay'),river:preset(c,'river')},mood:{},ties:{},memories:[]}
}
export const currentFloor=(c:Company,town=c.town)=>c.workplace?.floors[town]??preset(c,town)
export const freeSeat=(c:Company,town:Town)=>desks(currentFloor(c,town)).some(p=>!p.owner)
export function resetRoom(c:Company,town:Town,old:Floor){
  const restored=preset(c,town)
  for(const k of kinds)if(k!=='desk'&&old.owned[k])restored.owned[k]=Math.max(old.owned[k]!,restored.owned[k]??0)
  return restored
}
// A newly rented wing comes furnished. Releasing it returns custom pieces to
// inventory and restores a connected small floor, even if the entrance moved.
export function reconcileOffice(c:Company){
  if(!c.workplace)return
  for(const town of ['bay','river'] as const){
    const f=c.workplace.floors[town]
    const n=capacityOf(c,town)
    if(n<(f.owned.desk??0)){
      const kit=town==='bay'?annexKit:workshopKit
      for(const [kind] of kit)f.owned[kind]=(f.owned[kind]??1)-1
      c.workplace.floors[town]=resetRoom(c,town,f)
      continue
    }
    if(n>(f.owned.desk??0)){
      const kit=town==='bay'?annexKit:workshopKit
      install(f,kit)
      // Check the join with a custom base layout before accepting starter objects.
      if(obstruction(c,town,f)){
        f.items=f.items.slice(0,-kit.length)
        for(const [kind,x,y,dir=0,tint=0] of kit){
          f.items.push({id:nextId(f),kind,x,y,dir,tint})
          if(obstruction(c,town,f))f.items.pop()
        }
      }
    }
    seatTeam(c,town,f)
    deliverGifts(c,town,f)
  }
}
export function occupied(f:Floor,ignore?:number){
  const solid=new Map<number,Piece>()
  for(const p of f.items)if(p.id!==ignore&&!carpet(p.kind))for(const a of tiles(p))solid.set(coord(a),p)
  return solid
}
export const beside=(at:Cell)=>directions.map(d=>add(at,d))
export function obstruction(c:Company,town:Town,f:Floor){
  const size=shape(c,town),door=entrance(town),solid=new Set<number>(),rugs=new Set<number>()
  for(const p of f.items)for(const a of tiles(p)){
    if(!inBounds(a,size))return '超出办公室边界'
    const set=carpet(p.kind)?rugs:solid
    if(set.has(coord(a)))return '这个位置已被占用'
    if(set===solid&&same(a,door))return '请留出入口'
    set.add(coord(a))
  }
  const queue=[door],seen=new Set([coord(door)])
  for(let n=0;n<queue.length;n++)for(const a of beside(queue[n])){
    const key=coord(a)
    if(!inBounds(a,size)||solid.has(key)||seen.has(key))continue
    seen.add(key);queue.push(a)
  }
  for(const p of desks(f))if(!beside(p).some(a=>inBounds(a,size)&&seen.has(coord(a))))return '挡住了'+(p.owner?profiles[p.owner].name:'空工位')+'的去路'
  if(seen.size+solid.size<size.w*size.h)return '有走道无法通往门口'
  for(const p of f.items)if(['coffee','water','bench','copier','board','sofa'].includes(p.kind)&&!tiles(p).some(t=>beside(t).some(a=>inBounds(a,size)&&seen.has(coord(a)))))return '请给'+furnishings[p.kind].name+'留出通道'
  return ''
}
export function routeTo(size:{w:number,h:number},solid:Map<number,Piece>,from:Cell,to:Cell,avoid?:Set<number>){
  const queue=[from],prev=new Map<number,Cell>()
  prev.set(coord(from),from)
  for(let i=0;i<queue.length;i++){
    const cur=queue[i]
    if(same(cur,to)){
      const path:Cell[]=[]
      for(let a=cur;!same(a,from);a=prev.get(coord(a))!)path.unshift(a)
      return path
    }
    for(const d of directions){
      const n=add(cur,d),key=coord(n)
      if(!inBounds(n,size)||prev.has(key)||!same(n,to)&&(solid.has(key)||avoid?.has(key)))continue
      prev.set(key,cur);queue.push(n)
    }
  }
  return []
}

export const moveIn=(f:Floor,id:Identity,to:number):Floor=>{
  if(!deskFor(f,id)||!f.items.some(p=>p.id===to&&p.kind==='desk'))return f
  const other=f.items.find(p=>p.id===to)?.owner
  if(id===other)return f
  const out=structuredClone(f)
  const old=deskFor(out,id)!
  if(other)old.owner=other
  else delete old.owner
  out.items.find(p=>p.id===to)!.owner=id
  return out
}
export const refit=(f:Floor,p:Piece):Floor=>({...f,items:f.items.some(i=>i.id===p.id)?f.items.map(i=>i.id===p.id?p:i):[...f.items,p]})
export const storage=(f:Floor,k:Kind)=>(f.owned[k]??0)-countKind(f,k)
export function cost(f:Floor){
  return kinds.reduce((sum,k)=>sum+Math.max(-storage(f,k),0)*furnishings[k].cost,0)
}
export function layoutProblem(c:Company,town:Town,f:Floor){
  const n=capacityOf(c,town)
  if(f.owned.desk!==n||desks(f).length>n)return '工位达到租约上限'
  for(const k of kinds)if(giftKind(k)&&((f.owned[k]??0)>1||storage(f,k)<0))return '设施赠品每种限一件'
  const team=teamAt(c,town)
  const owners=f.items.filter(p=>p.owner)
  if(owners.length!==team.length||team.some(id=>!deskFor(f,id)))return '每位在岗员工都需要一个工位'
  return obstruction(c,town,f)
}
export function fitOut(g:Game,f:Floor){
  const c=g.company,town=c.town
  if(g.phase!=='plan'||town==='river'&&!c.built.includes('branch'))return g
  const before=currentFloor(c)
  const floor=structuredClone(f)
  floor.owned={...before.owned}
  if(layoutProblem(c,town,floor))return g
  const amount=cost(floor)
  if(amount>g.cash)return g
  for(const k of kinds)if(storage(floor,k)<0)floor.owned[k]=countKind(floor,k)
  const out=structuredClone(g)
  out.cash-=amount
  const home=out.company.workplace=workplace(out.company)
  home.floors[town]=floor
  if(amount){
    // Keep repeated trips to the furniture shop on one row per location.
    // This also keeps a busy decorating week inside the save report limit.
    const prefix=(town==='bay'?'总部':'分部')+'添置家具　支出 '
    const index=out.entries.findIndex(e=>e.startsWith(prefix))
    const old=index<0?0:parseInt(out.entries[index].slice(prefix.length),10)||0
    out.entries[index<0?out.entries.length:index]=prefix+(old+amount)+' 万'
  }
  return out
}
export const preferences={
  shen:{name:'需要安静',likes:'窗边和书架。讨论声会打断思路。',quiet:true,engineer:true,hobby:'shelf',idle:'我在听风扇。转速变了。'},
  xia:{name:'喜欢动手',likes:'想离示波器近点，遇到问题随时喊人。',quiet:false,engineer:true,hobby:'bench',idle:'谁把我的橘子汽水挪走啦？'},
  xu:{name:'爱热闹',likes:'喜欢唱机和同桌，有人交换主意才好。',quiet:false,engineer:false,hobby:'vinyl',idle:'有个好消息，要不要猜猜？'},
  lin:{name:'喜欢绿意',likes:'喜欢植物和安静的角落，不爱坐门边。',quiet:true,engineer:true,hobby:'plant',idle:'这一笔，要从终点往回画。'},
  chi:{name:'安静观察',likes:'喜欢鱼缸，调温之前要静下心。',quiet:true,engineer:true,hobby:'aquarium',idle:'那条蓝色的小鱼又长大了。'},
  tao:{name:'追着光走',likes:'喜欢窗边和咖啡吧，聊天会有新灵感。',quiet:false,engineer:false,hobby:'coffee',idle:'别动。刚才那个光正好。'},
  du:{name:'井井有条',likes:'喜欢资料架。不习惯人来人往。',quiet:true,engineer:false,hobby:'shelf',idle:'这回的交期，我心里有数。'},
  cheng:{name:'随时出发',likes:'喜欢白板，挨着门口出差方便。',quiet:false,engineer:true,hobby:'board',idle:'下趟去桥头，捎你一段？'},
  gao:{name:'深度工作',likes:'喜欢仿真机柜，最好有屏风隔音。',quiet:true,engineer:true,hobby:'server',idle:'我先把这张图再看一遍。'},
  su:{name:'照顾大家',likes:'喜欢植物、沙发和热闹的邻座。',quiet:false,engineer:false,hobby:'plant',idle:'一会儿下楼，我给大家带点心。'}
} as const
export const tieKey=(a:Identity,b:Identity)=>[a,b].sort().join('.')
export const rapport=(c:Company,a:Identity,b:Identity)=>c.workplace?.ties[tieKey(a,b)]??20
export const stateOf=(c:Company,id:Identity)=>c.workplace?.mood[id]??65
export const stationedAt=(c:Company,id:Identity)=>isFounder(id)?'bay':c.team[id]?.town
const compatible=(a:Identity,b:Identity)=>['shen.xia','lin.shen','tao.xu','chi.xia','gao.shen','chi.tao','lin.su','cheng.xu','du.xu','gao.xia','cheng.du','su.tao'].includes(tieKey(a,b))
export const relationName=(n:number)=>n>=78?'挚友':n>=54?'默契':n>=33?'熟络':n<15?'疏远':'同事'
export const moodName=(n:number)=>n>=80?'干劲十足':n>=60?'心情不错':n>=40?'略感疲劳':'需要休息'
function radius(a:Piece,b:Cell){return Math.min(...tiles(a).map(t=>distance(t,b)))}
export const effectRange:Partial<Record<Kind,number>>={nightFrame:3,console:2,waferLamp:3,reels:3,bicycle:3,jukebox:3,cyanotype:3,lagoon:3,cinema:3,plant:2,citrus:3,flowers:2,lamp:2,shelf:2,partition:1,bench:2,server:3,copier:3,coffee:3,sofa:3,aquarium:3,water:2,board:3,rug:0,runner:0,award:2,vinyl:3,herbs:3,camera:3,oven:2,signal:3,rocker:3,telescope:3,fountain:3,radio:3,drafting:2,owl:3,greenhouse:3,starfish:3,lighthouse:3}
export function relation(c:Company,id:Identity,other:Identity,f:Floor){
  const prev=rapport(c,id,other)
  const a=deskFor(f,id),b=deskFor(f,other)
  const friendship=compatible(id,other)
  if(!a||!b)return {other,prev,shift:0,range:Infinity,title:'异地',friendship}
  const range=distance(a,b)
  const shield=f.items.some(p=>p.kind==='partition'&&distance(a,p)+distance(b,p)===range&&Math.min(distance(a,p),distance(b,p))===1)
  const shared=f.items.some(p=>['sofa','board','coffee'].includes(p.kind)&&radius(p,a)<=3&&radius(p,b)<=3)
  const conflict=range===1&&!friendship&&preferences[id].quiet!==preferences[other].quiet
  const together=shared&&!shield
  const delta=conflict?-3:range<=2?5:range<=3?3:range<=5?1:prev>20?-1:0
  const gain=shield?1:delta+(friendship&&range<=3?2:0)+(together?1:0)
  const title=shield?'屏风相隔':conflict?'相邻易分心':range<=3&&friendship?'搭档邻座':together?'共用茶歇区':range<=3?'经常交流':range<=5?'偶遇':'相隔较远'
  return {other,prev,shift:pct(prev+gain)-prev,range,title,friendship}
}
export const allStaff=(c:Company)=>identities.filter(id=>stationedAt(c,id))
export function relations(c:Company,id:Identity,f:Floor){
  return allStaff(c).filter(o=>o!==id).map(o=>relation(c,id,o,f)).sort((a,b)=>a.range-b.range||b.prev-a.prev)
}
export function condition(c:Company,id:Identity,f?:Floor){
  const town=stationedAt(c,id)??'bay'
  const room=f??currentFloor(c,town),seat=deskFor(room,id)
  const traits=preferences[id],score=stateOf(c,id)
  let comfort=53,focus=56+Math.floor((score-65)/3)
  const reasons:{name:string,impact:number,metric:'舒适'|'专注'}[]=[]
  function boost(name:string,impact:number,metric:'舒适'|'专注'='舒适'){
    reasons.push({name,impact,metric})
    if(metric==='舒适')comfort+=impact
    else focus+=impact
  }
  const coworkers=relations(c,id,room)
  const nearby=seat?[...new Set(room.items.filter(p=>radius(p,seat)<=(effectRange[p.kind]??0)).map(p=>p.kind))]:[]
  if(seat){
    const hazards=room.items.filter(i=>['server','coffee','vinyl','radio','copier','bench'].includes(i.kind)&&radius(i,seat)<=1&&!(traits.engineer&&i.kind==='bench'))
    const near=(k:Kind)=>nearby.includes(k)
    const green=near('plant')||near('citrus')||near('flowers')
    if(seat.y<=1||seat.x<=1&&seat.y<4)boost('窗边采光',id==='tao'||id==='shen'?13:8)
    if(distance(seat,entrance(town))<=2){
      if(id==='cheng')boost('便于出差',12)
      else boost('门口人多',traits.quiet?-12:-5)
    }
    if(green)boost('绿植',6)
    for(const k of nearby)if(isToken(k)){
      boost(furnishings[k].name,6)
      if(id!=='cheng'&&id!=='gao'&&isLead(id)&&tokens[id].key===k)boost('亲手完成',9,'专注')
    }
    if(near('greenhouse'))boost('掌心暖房',8)
    if(near('starfish')){boost('港口星灯',6);if(near('radio'))boost('灯影与海声',4,'专注')}
    if(near('lighthouse')){boost('灯塔微光',5);boost('归航纪念',5,'专注')}
    if(near('nightFrame'))boost('夜景灯箱',6)
    if(near('console'))boost('工坊中控台',6,'专注')
    if(near('waferLamp')){boost('晶圆留影灯',6,'专注');if(near('drafting'))boost('从图纸到硅片',4)}
    if(near('owl'))boost('铜翼猫头鹰',5,'专注')
    if(near('telescope')){boost('观星角',6);if(traits.quiet)boost('远眺',4,'专注')}
    if(near('drafting'))boost('摊开图纸',traits.engineer?8:4,'专注')
    if(near('radio')&&!traits.quiet)boost('午后电台',8)
    if(near('fountain'))boost('石阶水景',green||near('greenhouse')||near('herbs')?10:7)
    if(near('herbs'))boost('薄荷清香',7)
    if(near('camera')&&!traits.quiet)boost('随手记录',9,'专注')
    if(near('oven')&&traits.engineer)boost('温循试验',10,'专注')
    if(near('signal'))boost('实桥数据',7,'专注')
    if(near('rocker')){
      boost('午休摇椅',8)
      if(traits.quiet)boost('午休充足',4,'专注')
    }
    if(near('rug')||near('runner'))boost('脚下有地毯',4)
    for(const [k,n] of [['coffee',6],['sofa',7],['water',5],['aquarium',6]] as const)if(near(k))boost(furnishings[k].name,n)
    if(near('vinyl')&&!traits.quiet)boost('唱片角',9)
    if(traits.hobby==='plant'?green||near('herbs')||near('greenhouse'):near(traits.hobby))boost('合心意',8,['shelf','bench','server'].includes(traits.hobby)?'专注':'舒适')
    if(near('lamp'))boost('灯光充足',7,'专注')
    if(near('shelf'))boost('方便查阅',6,'专注')
    if(near('award'))boost('晶圆展台',4,'专注')
    if(near('partition'))boost('屏风隔音',5,'专注')
    else if(hazards.length)boost('设备噪音',traits.quiet?-17:-9,'专注')
    if(near('board')&&!traits.quiet)boost('头脑风暴',8,'专注')
    if(near('bench')&&traits.engineer)boost('随手测量',11,'专注')
    if(near('server')&&traits.engineer)boost('方便仿真',9,'专注')
    if(near('copier')&&!traits.engineer)boost('文件周转',8,'专注')
    if(near('aquarium')&&traits.quiet)boost('水景',6,'专注')
    const nearTeam=coworkers.filter(x=>x.range<=3&&x.title!=='屏风相隔')
    const mentor=nearTeam.find(x=>!isFounder(x.other)&&c.appointments?.[x.other]?.track==='mentor')
    if(mentor){
      const title=profiles[mentor.other].name+'带教'
      boost(title,12,'专注')
      boost(title,5)
    }
    if(nearTeam.length>=3&&traits.quiet)boost('周围拥挤',-10,'专注')
    if(nearTeam.length&&!traits.quiet)boost('有同伴',7)
    if(!nearTeam.length&&traits.quiet)boost('安静角落',6,'专注')
    if(coworkers.some(x=>x.title==='相邻易分心'))boost('作息不合',-9)
    if(coworkers.some(x=>x.range<=3&&x.prev>=33))boost('熟悉的邻座',6)
    if(nearTeam.some(x=>x.friendship||x.prev>=54))boost('搭档协作',6,'专注')
  }
  comfort=pct(comfort);focus=pct(focus)
  const change=seat?Math.max(-8,Math.min(8,Math.round((comfort-67)/4)+(focus<45?-3:focus>=78?2:0))):0
  const bonus=!seat?0:focus>=88?4:focus>=78?3:focus<43?-4:focus<52?-2:0
  return {seat,score,comfort,focus,reasons,coworkers,nearby,bonus,change:pct(score+change)-score}
}
export function facilityMorale(c:Company){
  const ids=allStaff(c)
  const scores=ids.map(id=>condition(c,id).change)
  return Math.round(scores.reduce((a,b)=>a+b,0)/scores.length)
}
export function connectionGain(c:Company){
  if(!c.team.du||!c.team.cheng)return 0
  if(c.team.du.town!==c.team.cheng.town)return 1
  const f=currentFloor(c,c.team.du.town)
  return relation(c,'du','cheng',f).shift>=5?3:2
}
export function staffIncome(c:Company){
  return staffIds.filter(k=>!!c.team[k]).reduce((total,k)=>total+condition(c,k).bonus,0)
}
export function settleRoom(g:Game){
  const extra=staffIncome(g.company)
  if(extra){g.cash+=extra;g.entries.push('专员工位产出　'+signed(extra)+' 万（专注加成或损耗）')}
  const c=g.company,home=c.workplace=workplace(c)
  const all=allStaff(c).map(id=>({id,...condition(c,id)}))
  const energy=facilityMorale(c)
  const actual=pct(g.morale+energy)-g.morale
  g.morale+=actual
  const notes:string[]=[]
  const events:string[]=[]
  for(const s of all){
    home.mood[s.id]=s.score+s.change
    if(s.change)notes.push(profiles[s.id].name+signed(s.change))
    for(const t of s.coworkers){
      if(s.id>=t.other||!t.shift)continue
      const k=tieKey(s.id,t.other)
      const value=home.ties[k]=t.prev+t.shift
      if(relationName(value)!==relationName(t.prev))events.push(profiles[s.id].name+'和'+profiles[t.other].name+' · '+relationName(value))
      if(value>=54&&t.prev<54&&!home.memories.includes(k)){
        home.memories.push(k)
        g.rep=pct(g.rep+1)
        events.push('首次默契合作，口碑 +1')
      }
    }
  }
  if(actual||notes.length)g.entries.push('工位反馈 · 士气 '+signed(actual)+'　心情 '+notes.join('  '))
  if(events.length)g.entries.push('同事关系　'+events.join('，'))
}

