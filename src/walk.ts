import { activityRank, aside, currentTask, exchange } from './officeShift.ts'
import type { Shift } from './officeShift.ts'
import { profiles } from './model.ts'
import type { Company, Identity, Town } from './model.ts'
import { add, beside, condition, coord, desks, directions, distance, inBounds, occupied, preferences, relation, routeTo, same, shape, tiles } from './workplace.ts'
import type { Cell, Floor, Piece } from './workplace.ts'

export type Worker={
  id:Identity,desk:Piece,current:Cell,pos:Cell,path:Cell[],step:number,
  walk:number,goal:Cell,dir:number,wait:number,activity:string,
  seat:boolean,turn:number,visits:number,rest:string,peer?:Identity,trip?:Trip,remark:string,fixture?:Piece
}
type Target={p:Cell,kind:string,face:Cell,peer?:Identity,favorite?:boolean,fixture?:Piece}
const idle='专注工作'
const direction=(p:Cell,q:Cell)=>directions.findIndex(d=>same(add(p,d),q))
const label=(id:Identity)=>({shen:'调整偏置',xia:'跑仿真',xu:'打电话',lin:'检查走线',chi:'复核样片',tao:'剪辑短片',du:'核对交期',cheng:'整理工单',gao:'审图',su:'整理清单'}[id])
const useItem:Partial<Record<Piece['kind'],string>>={
  nightFrame:'看夜景',console:'核对工单',reels:'听回声',bicycle:'捏车铃',jukebox:'看唱片',cyanotype:'看蓝晒',lagoon:'看玻璃灯',cinema:'转胶片',
  waferLamp:'看晶圆',showcase:'看样片',starfish:'调亮鱼灯',owl:'看纪念章',greenhouse:'照顾幼苗',lighthouse:'看灯塔',fountain:'听流水',telescope:'看远处',radio:'听广播',drafting:'画电路',
  water:'接水',coffee:'喝咖啡',sofa:'歇一会',bench:'测量波形',copier:'取文件',board:'写白板',plant:'浇花',aquarium:'看小鱼',
  shelf:'翻资料',citrus:'浇花',award:'看晶圆',flowers:'浇花',server:'看机柜',vinyl:'挑唱片',
  camera:'调镜头',herbs:'摘薄荷',rocker:'歇一会',oven:'检查温度',signal:'看实测记录'
}
const visits:Record<Identity,[string,string]>={
  shen:['借支笔。细一点的。','给。笔帽帮我留着。'],
  xia:['猜猜这次跑了几遍？','等下，我先存个档。'],
  xu:['楼下新开了家店。','你已经订好位了吧。'],
  lin:['借你这儿的光看一下。','好。我把帘子拉开。'],
  chi:['手别动，样片在袖子上。','难怪数了三次都少一颗。'],
  tao:['看这里，别看镜头。','那我看你。'],
  du:['寄件单收到了吗？','刚签完，给你留了底。'],
  cheng:['要不要带点车站的栗子？','好啊，带两袋。'],
  gao:['你先看。错在哪儿？','等一下，我换支红笔。'],
  su:['茶水间还有半个梨。','我去切开，一人一半。']
}
export function conversation(a:Worker,shift?:Shift){
  if(!a.peer||a.seat||a.path.length||a.wait<=0)return
  const near=a.id==='du'&&a.peer==='cheng'||a.id==='cheng'&&a.peer==='du'
  const lines=near?['今晚要赶末班车吗？','等我一下。一起走。']:(shift?exchange(shift,a.turn):undefined)??visits[a.id]
  const reply=a.wait<=1.76
  return {speaker:reply?a.peer:a.id,text:lines[Number(reply)]}
}
function remark(company:Company,room:Floor,id:Identity){
  const status=condition(company,id,room)
  const reason=(s:string)=>status.reasons.some(r=>r.name===s)
  if(reason('设备噪音'))return '能把这声音隔开一点吗？'
  if(reason('作息不合'))return '咱俩的作息正好错开了。'
  if(reason('门口人多'))return '门一开，我又数错了。'
  if(status.score<40)return '有点累，得找个地方歇歇。'
  if(reason('合心意'))return {
    shen:'伸手就能拿到书。挺好。',xia:'下次直接在这儿接探头！',xu:'这一面，留到下班再听。',lin:'今天多长了一片叶子。',chi:'鱼缸的水温也刚刚好。',
    tao:'这杯咖啡拍出来真漂亮。',du:'要的那本，第三排左边。',cheng:'回程路线画在白板上了。',gao:'这次仿真比昨天快。',su:'有新芽了，快来看。'
  }[id]
  if(reason('熟悉的邻座'))return '一转头就有人接话，真好。'
  if(status.score>=80)return '有点头绪了，再试一次！'
  if(reason('窗边采光'))return '窗边这个位子，正好。'
  return preferences[id].idle
}

type Window={from:number,to:number}
type Trip={
  out:Cell[],home:Cell[],start:number,arrive:number,leave:number,end:number,
  before:number,face:number,windows:Map<number,Window[]>
}
const stride=.48
// Book both endpoints for a step, and the destination for the entire visit.
// A second worker may use the same corridor at a *different* time. Reserving
// the return leg as well prevents head-on deadlocks in single-tile aisles.
function bookTrip(a:Worker,target:Target,out:Cell[],time:number,others:Trip[]){
  const arrive=time+out.length*stride,leave=arrive+(target.peer?3.5:2.8),end=leave+out.length*stride
  const windows=new Map<number,Window[]>()
  for(let i=0;i<out.length;i++){
    const key=coord(out[i])
    const stay=i===out.length-1
    const slots=stay?[{from:arrive-stride,to:leave+stride}]:[
      {from:time+i*stride,to:time+(i+2)*stride},
      {from:end-(i+2)*stride,to:end-i*stride}
    ]
    for(const peer of others){
      const busy=peer.windows.get(key)
      if(busy&&slots.some(s=>busy.some(b=>b.from<s.to+.04&&s.from<b.to+.04)))return
    }
    windows.set(key,slots)
  }
  const home=out.slice(0,-1).reverse().concat([a.desk])
  return {out,home,start:time,arrive,leave,end,before:a.walk,face:direction(target.p,target.face),windows}
}

/** Walk on the same grid that validates furniture. Desk chairs are private destinations.
 * Animation time never advances a bill, a relationship or a calendar week. */
export class Workday{
  staff:Worker[]
  size:{w:number,h:number}
  solid:Map<number,Piece>
  room:Floor
  company:Company
  time=0
  shift?:Shift
  // A short line is played only when an open note turns into a reply in
  // this room. The simulation clock is stopped while a sheet covers it.
  private parting?:{speaker:Identity,text:string,until:number}
  greeting(){
    return this.parting&&this.time<this.parting.until?this.parting:undefined
  }
  constructor(company:Company,town:Town,room:Floor,shift?:Shift){
    this.shift=shift
    this.size=shape(company,town);this.room=room;this.company=company
    this.solid=occupied(room)
    this.staff=desks(room).filter(a=>a.owner).map((desk,i)=>({
      id:desk.owner!,desk,current:desk,pos:desk,path:[],step:0,walk:0,goal:desk,
      dir:desk.dir,wait:shift?.note?.by===desk.owner ? .9 : [1.9,.1,4.3,6.2,2.9,5.1,7][i]??2,
      activity:shift?currentTask(shift,desk.owner!):label(desk.owner!),seat:true,turn:i+(shift?(shift.week-1)%6:0),visits:0,
      rest:idle,remark:remark(company,room,desk.owner!)
    }))
  }
  // Changing a budget or replying to someone should not teleport a walker.
  update(company:Company,shift:Shift){
    const old=this.shift,note=shift.note
    if(!note?.parting||old?.week!==shift.week||old.town!==shift.town)this.parting=undefined
    else if(old.note?.by===note.by&&!old.note.answered&&this.staff.some(w=>w.id===note.by))
      this.parting={speaker:note.by,text:note.parting,until:this.time+3.8}
    this.shift=shift
    const changed=this.company!==company
    this.company=company
    for(const a of this.staff){
      if(changed)a.remark=remark(company,this.room,a.id)
      if(a.seat)a.activity=currentTask(shift,a.id)
    }
  }
  taken(worker:Worker){
    const cells=new Set<number>()
    for(const b of this.staff)if(b!==worker){
      cells.add(coord(b.current))
      if(b.path[0])cells.add(coord(b.path[0]))
    }
    return cells
  }
  options(a:Worker):Target[]{
    const picks:Target[]=[]
    const busy=this.taken(a)
    for(const b of this.staff)if(b!==a&&!b.seat)busy.add(coord(b.goal))
    const addIf=(p:Cell,kind:string,face:Cell,peer?:Identity,favorite=false,fixture?:Piece)=>{
      if(!inBounds(p,this.size)||this.solid.has(coord(p))||busy.has(coord(p))||distance(p,a.current)<1)return
      picks.push({p,kind,face,peer,favorite,fixture})
    }
    for(const p of this.room.items){
      if(p.kind==='desk'&&p.owner&&p.owner!==a.id){
        const co=this.staff.find(b=>b.id===p.owner)
        if(!co?.seat||this.staff.some(w=>w.peer===co.id))continue
        const tie=relation(this.company,a.id,co.id,this.room)
        if(tie.shift<0)continue
        for(const tile of beside(p))addIf(tile,'聊两句',p,co.id,tie.prev>=33||tie.range<=3)
      }
      const use=useItem[p.kind]
      if(use)for(const tile of tiles(p))for(const n of beside(tile))addIf(n,use,tile,undefined,preferences[a.id].hobby===p.kind,p)
    }
    return picks
  }
  choose(a:Worker){
    const block=this.taken(a)
    const options=this.options(a)
    const first=a.turn%6
    const prefer=(t:Target)=>first===0?!!t.peer:first===1?['喝咖啡','接水'].includes(t.kind):first===2?['写白板','测量波形','取文件','调镜头','看实测记录','检查温度'].includes(t.kind):first===3?t.kind==='歇一会':first===4?t.favorite&&!t.peer:true
    // Rotate equal-priority choices without changing the weekly game state.
    const offset=(Math.floor((a.turn+1)*1.77)+a.desk.id)%Math.max(1,options.length)
    const targets=options.slice(offset).concat(options.slice(0,offset))
    const rank=(t:Target)=>{
      const active=this.shift&&activityRank(this.shift,a.id,t.fixture?.kind,a.visits)
      if(active&&(this.shift?.note?.by===a.id||a.turn%3!==0))return 2+active
      return prefer(t)?first===0&&t.favorite&&a.turn%12===0?2:1:0
    }
    targets.sort((x,y)=>rank(y)-rank(x))
    for(const p of beside(a.desk))if(inBounds(p,this.size)&&!this.solid.has(coord(p)))targets.push({p,kind:'舒展一下',face:a.desk})
    const others=this.staff.flatMap(w=>w.trip?[w.trip]:[])
    for(const t of targets){
      if(block.has(coord(t.p)))continue
      const path=routeTo(this.size,this.solid,a.desk,t.p,block)
      if(!path.length)continue
      const trip=bookTrip(a,t,path,this.time,others)
      if(!trip)continue
      a.turn++;a.visits++;a.fixture=t.fixture;a.seat=false;a.path=path;a.goal=t.p;a.rest=t.kind;a.peer=t.peer;a.trip=trip
      a.activity=t.peer?'去找'+profiles[t.peer].name:'去'+t.kind
      a.dir=direction(a.desk,path[0]);a.wait=0
      return
    }
    a.wait=.6
  }
  advance(a:Worker){
    const trip=a.trip!
    if(this.time>=trip.end){
      a.walk=trip.before+trip.out.length*2
      a.trip=undefined;a.path=[];a.seat=true;a.step=0;a.current=a.pos=a.goal=a.desk
      a.dir=a.desk.dir;a.rest=idle;a.peer=undefined;a.fixture=undefined;a.activity=this.shift?currentTask(this.shift,a.id):label(a.id)
      a.wait=5.5+(a.turn%4)*1.1
      return
    }
    const back=this.time>=trip.leave
    if(!back&&this.time>=trip.arrive){
      if(a.path.length){
        a.path=[];a.pos=a.current=a.goal;a.step=0
        a.walk=trip.before+trip.out.length
        if(trip.face>=0)a.dir=trip.face
        a.activity=a.peer?'和'+profiles[a.peer].name+'聊天':a.rest
      }
      a.wait=trip.leave-this.time
      return
    }
    const path=back?trip.home:trip.out
    if(back&&a.goal!==a.desk){
      a.goal=a.desk;a.rest=idle;a.peer=undefined;a.fixture=undefined;a.activity='回工位';a.wait=0
    }
    const done=(this.time-(back?trip.leave:trip.start))/stride
    const i=Math.min(path.length-1,Math.floor(done))
    const next=path[i]
    if(a.path[0]!==next)a.path=path.slice(i)
    const current=a.current=i?path[i-1]:back?trip.out.at(-1)!:a.desk
    a.step=done-i
    a.walk=trip.before+done+(back?trip.out.length:0)
    a.dir=direction(current,next)
    a.pos={x:current.x+(next.x-current.x)*a.step,y:current.y+(next.y-current.y)*a.step}
  }
  tick(dt:number){
    const n=Math.max(1,Math.ceil(dt/.08))
    for(let i=0;i<n;i++){
      this.time+=dt/n
      for(const a of this.staff)if(a.trip)this.advance(a);else a.wait-=dt/n
      for(const a of this.staff){
        if(!a.seat||a.wait>0)continue
        if(this.staff.filter(w=>!w.seat).length>=Math.ceil(this.staff.length*.52))break
        if(this.staff.some(b=>b.peer===a.id))continue
        this.choose(a)
      }
    }
  }
}
export function pose(w:Worker){
  const back=w.dir>=2
  if(w.seat)return back?7:6
  if(!w.path.length&&['喝咖啡','接水','歇一会'].includes(w.rest))return 8
  if(!w.path.length)return back?4:1
  return (back?3:0)+[0,1,2,1][Math.floor(w.walk*3.6)%4]
}
export function thought(a:Worker,shift?:Shift){
  if(a.peer&&!a.path.length)return '聊两句？'
  if(a.activity==='测量波形')return '这次的波形很稳。'
  if(a.activity==='取文件')return '还热着呢。'
  if(a.activity==='写白板')return '这根笔又没墨了。'
  if(a.activity==='看晶圆')return '数到第几颗了？'
  if(a.activity==='喝咖啡')return '这杯刚刚好。'
  if(a.activity==='歇一会')return '歇一会儿。'
  if(a.activity==='浇花')return '水够了，明天再来。'
  if(a.activity==='看小鱼')return '小鱼也在看我。'
  if(a.activity==='摘薄荷')return '泡一杯薄荷水吧。'
  if(a.activity==='检查温度')return '温度稳住了。'
  if(a.activity==='调镜头')return '光圈再收一点。'
  if(a.activity==='看实测记录')return '看，是早班车的波形。'
  if(!a.seat)return a.activity+'。'
  const line=shift&&aside(shift,a.id,a.turn,a.visits)
  if(line)return line
  return a.turn%2?a.remark:preferences[a.id].idle
}
