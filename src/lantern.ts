import { featured, has, isFeatured, isLead, pct, profiles } from './model.ts'
import type { Featured, Game } from './model.ts'
import { reserved, visited } from './dateTime.ts'
import { hired, onBoard } from './enterprise.ts'

export type NightKind='after'|'festival'
export type NightOut={id:Featured,kind:NightKind,week:number}
export type Strip=(Featured|null)[]
export const firstFair=13
export const soundSide=(id:Featured)=>['shen','xu','chi','tao'].includes(id)
export const signName=(id:Featured)=>soundSide(id)?'拾音':'映光'
export const stalls:Record<Featured,string>={shen:'月亮电台',xia:'单车金鱼',xu:'露台点歌',lin:'叶脉灯笼',chi:'海玻璃铃',tao:'星空放映',du:'夜班列车',su:'瓶中小岛'}
export const nightDone=(g:Game,id:Featured,kind:NightKind)=>!!g.evenings?.some(e=>e.id===id&&e.kind===kind)
export const atWork=(g:Game,id:Featured)=>isLead(id)?onBoard(g,id)||g.partner===id:hired(g,id)
export function nightTaken(g:Game,week=g.week){
  const supper=g.suppers?.find(e=>e.week===week)
  if(supper)return {id:supper.id,week,kind:'supper' as const}
  const visit=visited(g,week)
  if(visit)return {id:visit.id,week,kind:'message' as const}
  return g.evenings?.find(e=>e.week===week)??(g.duet?.weeks.includes(week)?{id:g.duet.id,week,kind:'duet' as const}:undefined)
}
export function nightLock(g:Game,id:Featured,kind:NightKind){
  if(!isFeatured(id)||!['after','festival'].includes(kind)||g.phase!=='plan')return '请回到工作室'
  if(nightDone(g,id,kind))return '已赴约'
  if(!atWork(g,id))return '需先招聘'
  if(kind==='festival'){
    if(!nightDone(g,id,'after'))return '先约一次下班以后'
    if(g.week<firstFair)return '第 13 周开市'
  }
  if(nightTaken(g))return '本周已赴约'
  if(reserved(g))return '短讯有约，可先改期'
  return ''
}
export const boothSlots=(g:Game):Strip=>g.lights??Array<null>(8).fill(null)
// One alternating pair powers a single physical cable. The circuit is a
// loop, including the segment between positions eight and one.
export function fairPlan(g:Game){
  const slots=boothSlots(g)
  const links=slots.map((a,i)=>{
    const b=slots[(i+1)%8]
    return !!a&&!!b&&soundSide(a)!==soundSide(b)
  })
  const count=links.filter(Boolean).length
  const open=slots.filter(isFeatured).length
  const income=Math.ceil(count/2)
  return {open,slots,links,count,income,rep:count>=4?1:0}
}
export function moveStall(g:Game,from:number,to:number):Game{
  const slots=boothSlots(g).slice()
  if(g.phase!=='plan'||![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<8)||from===to||!slots[from])return g
  const id=slots[from]
  slots[from]=slots[to]
  slots[to]=id
  return {...g,lights:slots}
}
export function settleFair(g:Game){
  if(!g.lights)return
  const f=fairPlan(g)
  if(!f.count)return
  const before=g.rep
  g.rep=pct(g.rep+f.rep)
  g.cash+=f.income
  for(const n of [2,4,8])if(f.count>=n&&!has(g,'lights-'+n))g.flags.push('lights-'+n)
  g.entries.push('港口灯会　'+f.count+' 段灯路 · 合作费 +'+f.income+' 万'+(g.rep>before?' · 口碑 +1':''))
}
export const nightFlag=(k:NightKind,id:Featured,b:0|1)=>k+'-'+id+'-'+b
export function validEvenings(g:Game){
  const nights=g.evenings??[]
  if(!Array.isArray(nights)||nights.length>16||g.evenings===null)return false
  const after=new Set<Featured>(),fair=new Set<Featured>()
  let last=0
  for(const row of nights){
    if(!row||!isFeatured(row.id)||!Number.isInteger(row.week)||row.week<=last||row.week>g.week)return false
    last=row.week
    if(row.kind==='after'&&!after.has(row.id))after.add(row.id)
    else if(row.kind==='festival'&&!fair.has(row.id)&&after.has(row.id)&&row.week>=firstFair)fair.add(row.id)
    else return false
    const chosen=([0,1] as const).filter(k=>has(g,nightFlag(row.kind,row.id,k))).length
    if(chosen!==1&&!(chosen===0&&g.phase==='read'&&g.week===row.week&&g.script.some(l=>l.art===row.id+'-'+row.kind&&l.options?.length===2)))return false
  }
  if(!fair.size)return g.lights===undefined
  if(!Array.isArray(g.lights)||g.lights.length!==8||g.lights.some(k=>k!==null&&(!isFeatured(k)||!fair.has(k))))return false
  return g.lights.filter(isFeatured).length===fair.size&&new Set(g.lights.filter(isFeatured)).size===fair.size
}
export function upcoming(g:Game){
  return (['festival','after'] as const).flatMap(kind=>featured.filter(id=>!nightLock(g,id,kind)).map(id=>({kind,id,name:profiles[id].name})))
}
