import type {Game,Town} from './model.ts'
import {currentFloor} from './workplace.ts'

export const parts=['tide','rail','bird'] as const
export type Chip=typeof parts[number]
export type Specimen=Chip|'shell'
export const exhibitInfo={
  shell:{name:'空壳',code:'2.60',part:'开业第一天',role:'沈知微在楼下买的那一颗，里面什么也没有。把盖子拿起来，能看到留给电路的位置。',accent:'#f6d595'},
  tide:{name:'微澜 01',code:'WL-01',part:'低功耗传感前端',role:'藏在港口的旧浮标里。把远处的声音放大，记住每一次很轻的振动。',accent:'#69e7da'},
  rail:{name:'回响 02',code:'HX-02',part:'桥梁振动采集器',role:'两路传感器共用一把刻度尺。两端都留下时间，才看得见车轮经过的先后。',accent:'#ffbe82'},
  bird:{name:'候鸟 03',code:'HN-03',part:'声纹唤醒芯片',role:'芦苇在动，它先睡着。听见鸟群的振翅声，才叫醒身旁的录音盒。',accent:'#bea6ff'}
} as const
const accepted=new Set(['灯火入港','驶向远海','听见潮汐','桥上有灯','沿江站站停','一间办公室','江畔开窗','双城来信'])
export const acceptedResult=(result:string)=>accepted.has(result)
export function hasChip(g:Game,id:Specimen){
  if(id==='shell')return true
  if(g.products!==undefined&&!Array.isArray(g.products))return false
  if(id==='bird')return g.week>=23&&!!g.isles
  if(id==='rail')return g.week>=13&&(g.week<=22||!!g.products?.some(p=>p.line==='rail'))
  return g.tapeWeek>0&&g.tapeWeek<=10&&(g.week<=12||!!g.products?.some(p=>p.line==='tide'&&!['搁浅的样片','另一条航线'].includes(p.result)))
}
export const lastChip=(g:Game):Specimen=>[...parts].reverse().find(k=>hasChip(g,k))??'shell'
export const exhibitAt=(g:Game,town:Town)=>g.company.exhibits?.[town]??lastChip(g)
export const placedCase=(g:Game,town:Town)=>!!(town==='bay'||g.company.built.includes('branch'))&&currentFloor(g.company,town).items.some(p=>p.kind==='showcase')

export function attraction(g:Game,part:Specimen){
  const cleared=g.products?.some(p=>p.line===part&&acceptedResult(p.result))
  const tuned=g.isles?.stations.filter(s=>s.tuned).length??0
  const orders=part==='tide'?(cleared?10:6):part==='bird'?3+tuned*2:0
  const saving=part==='rail'?(cleared?7:4):0
  const brand=part==='rail'?2:part==='bird'?4:0
  return {orders,saving,brand}
}
export function exhibitEffect(g:Game,town:Town){
  return attraction(g,placedCase(g,town)?exhibitAt(g,town):'shell')
}
export function exhibitText(g:Game,k:Specimen){
  const {orders,saving,brand}=attraction(g,k)
  return [orders?'意向 +'+orders+' 批':'',saving?'费用最多省 '+saving+' 万':'',brand?'知名度 +'+brand:''].filter(Boolean).join(' · ')||'还没有可展示的样片'
}
export function selectExhibit(g:Game,town:Town,part:Chip|'auto'):Game{
  if(g.phase!=='plan'||town!=='bay'&&town!=='river'||town==='river'&&!g.company.built.includes('branch'))return g
  if(part!=='auto'&&(!parts.includes(part)||!hasChip(g,part)))return g
  if((g.company.exhibits?.[town]??'auto')===part)return g
  const exhibits={...g.company.exhibits}
  if(part==='auto')delete exhibits[town]
  else exhibits[town]=part
  return {...g,company:{...g.company,exhibits}}
}
export function validExhibits(g:Game){
  const f=g.company.exhibits
  if(f===undefined)return true
  if(!f||typeof f!=='object'||Array.isArray(f))return false
  return Object.entries(f).every(([city,part])=>(city==='bay'||city==='river')&&parts.includes(part)&&hasChip(g,part))
}
