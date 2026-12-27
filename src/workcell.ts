import {business,campuses,catalogue,departments,sites,turn} from './venture.ts'
import type {Crew,Growth,LineResult,Project,Site,Sku} from './venture.ts'
import type {Game} from './model.ts'
import {campusLock,seatsIn,selling} from './departments.ts'

export const toolKeys=['sort','probe','tape'] as const
export type Tool=typeof toolKeys[number]
export const tools={
  sort:{name:'高速分选机',code:'FT-08',staff:'fab',price:22,capacity:3,unit:'批产能',
    desc:'把通过终测的芯片并行分档。排产上限得留出余量，仓库有空位才多生产。'},
  probe:{name:'晶圆探针台',code:'CP-16',staff:'qa',price:19,capacity:4,unit:'点验证',
    desc:'并行测量探针点，验证进度受设计限制。在售时每生产 3 批可省 1 万材料费，每批成本最低 1 万。'},
  tape:{name:'自动编带机',code:'PK-32',staff:'sales',price:25,capacity:4,unit:'批渠道',
    desc:'按门店要求自动装卷，扩展零售渠道。没有需求或可卖的货，机器就待机。'}
} as const
export const operations={normal:'常规',boost:'双班',care:'保养',sleep:'待机'} as const
export type Operation=keyof typeof operations
export const wearLimit=6
export type Rig={tool:Tool,born:number,sku?:Sku,mode:Operation,wear:number}
export type Workshop=Partial<Record<Site,Rig>>
export type ToolUse={
  site:Site,tool:Tool,mode:'normal'|'boost',wear:number,energy:number,
  made:number,outlets:number,verified:number,saved:number
}
export const linked=(b:Growth,id:Sku)=>sites.find(k=>b.rigs?.[k]?.sku===id)
export function fitLock(g:Game,site:Site,tool:Tool,b=business(g)){
  if(!sites.includes(site)||!toolKeys.includes(tool))return '未知机型或园区'
  if(turn(g)<3)return '第 3 周开放'
  if(campusLock(g,site)||!seatsIn(g,site,b))return '先入驻'+campuses[site].name
  const current=b.rigs?.[site]
  if(current?.tool===tool)return '园区已有这台设备'
  if(current?.born===turn(g))return '设备正在安装，下周可换机'
  return ''
}
export const installPrice=(b:Growth,site:Site,k:Tool)=>tools[k].price-(b.rigs?.[site]?6:0)
export const crewRequired=(mode:Operation)=>mode==='boost'?2:1
export const nativeCell=(site:Site,tool:Tool,b:Growth)=>campuses[site].special===tools[tool].staff||site==='bay'&&b.sites.bay.crew.rd>=2
export const performance=(b:Growth,site:Site,k:Tool,m:Operation)=>{
  const plus=Number(nativeCell(site,k,b))
  return {extra:tools[k].capacity*(m==='boost'?2:1)+plus,wear:m==='boost'?2:1,
    saveLimit:(m==='boost'?6:3)+plus,energy:k==='probe'?Number(m==='boost'):m==='boost'?3:1}
}
export const maintaining=(r:Rig)=>r.mode==='care'||r.wear>=wearLimit
export const operating=(r:Rig):'normal'|'boost'=>r.mode==='boost'&&r.wear<wearLimit-1?'boost':'normal'
export function rigLock(g:Game,b:Growth,site:Site,p?:Project,power?:Crew){
  const rig=b.rigs?.[site]
  if(!rig)return '尚未安装'
  if(rig.born===turn(g))return '安装中 · 下周投用'
  if(maintaining(rig))return rig.mode==='care'?'本周保养':'磨损已满 · 自动保养'
  if(rig.mode==='sleep')return '暂停开机'
  if(!p||p.id!==rig.sku)return '等待派工'
  if(p.paused)return '项目已暂停'
  if(rig.tool!=='probe'&&!selling(p))return '投产后自动开机'
  const staff=tools[rig.tool].staff,dept=departments[staff].name
  const min=crewRequired(operating(rig))
  if(b.sites[site].crew[staff]<min)return campuses[site].name+'需 '+min+' 名'+dept+'员工'
  if(power&&power[staff]<=0)return catalogue[p.id].name+'需分配'+dept+'员工'
  return ''
}
// Capacity is offered before scheduling, but energy and wear are charged
// only on incremental batches / test points / actual retail throughput.
export function equipment(g:Game,p:Project,power:Crew,b:Growth){
  const site=linked(b,p.id)
  if(!site||rigLock(g,b,site,p,power))return
  const rig=b.rigs![site]!,tool=rig.tool,mode=operating(rig)
  const rates=performance(b,site,tool,mode)
  return {site,tool,mode,...rates}
}
export function operate(r:ReturnType<typeof equipment>,made:number,normal:number,sold:number,cap:number,verified:number,unit:number):ToolUse|undefined{
  if(!r)return
  const gain=r.tool==='sort'?Math.max(0,made-normal):0
  const outlets=r.tool==='tape'?Math.max(0,sold-cap):0
  const saved=r.tool==='probe'&&unit>1?Math.min(r.saveLimit,Math.floor(made/3)):0
  if(!gain&&!outlets&&!verified&&!saved)return
  const {site,tool,mode,wear,energy}=r
  return {site,tool,mode,wear,energy,made:gain,outlets,verified,saved}
}
export function toolSummary(r:ToolUse){
  const items=[r.made?'增产 '+r.made+' 批':'',r.outlets?'门店多售 '+r.outlets+' 批':'',r.verified?'验证 +'+r.verified:'',
    r.saved?'省料 '+r.saved+' 万':'',r.energy?'运行费 '+r.energy+' 万':'']
  return items.filter(Boolean).join(' · ')
}
export function finishWork(b:Growth,lines:LineResult[],week:number,entries:string[]){
  if(!b.rigs)return
  for(const site of sites){
    const rig=b.rigs[site]
    if(!rig||rig.born>=week)continue
    const name=campuses[site].name+tools[rig.tool].name
    if(maintaining(rig)){
      rig.wear=0
      if(rig.mode==='care')rig.mode='normal'
      entries.push(name+'　保养完成，下周可用')
      continue
    }
    const used=lines.find(row=>row.cell?.site===site)
    if(!used?.cell)continue
    rig.wear+=used.cell.wear
    entries.push(name+' · '+catalogue[used.id].name+'　'+toolSummary(used.cell)+(rig.wear>=wearLimit?' · 下周自动保养':''))
  }
}

export function validEquipment(b:Growth,week:number){
  if(b.rigs===undefined)return true
  const map=b.rigs,seen=new Set<Sku>()
  if(!map||typeof map!=='object'||Array.isArray(map)||Object.keys(map).some(k=>!sites.includes(k as Site)))return false
  for(const s of sites){
    const rig=map[s]
    if(rig===undefined)continue
    if(!rig||!toolKeys.includes(rig.tool)||typeof rig.mode!=='string'||!Object.hasOwn(operations,rig.mode)||
      !Number.isSafeInteger(rig.born)||rig.born<Math.max(3,campuses[s].week)||rig.born>week||
      !Number.isInteger(rig.wear)||rig.wear<0||rig.wear>wearLimit||rig.mode==='care'&&!rig.wear||
      rig.born===week&&rig.wear!==0)return false
    if(rig.sku!==undefined){
      if(seen.has(rig.sku)||!b.projects.some(p=>p.id===rig.sku&&!p.shelved))return false
      seen.add(rig.sku)
    }
  }
  return true
}
export function validUse(row:LineResult,week:number){
  const r=row.cell
  if(r===undefined)return true
  if(!r||!sites.includes(r.site)||!toolKeys.includes(r.tool)||!['normal','boost'].includes(r.mode)||
    week<=Math.max(campuses[r.site].week,3)||![r.made,r.outlets,r.saved,r.verified].every(v=>Number.isSafeInteger(v)&&v>=0))return false
  const boost=r.mode==='boost'
  const plus=Number(r.site==='bay'||campuses[r.site].special===tools[r.tool].staff)
  const max=tools[r.tool].capacity*(boost?2:1)+plus
  if(r.wear!==(boost?2:1)||r.energy!==(r.tool==='probe'?Number(boost):boost?3:1)||
    r.energy>row.cost||!r.made&&!r.outlets&&!r.saved&&!r.verified)return false
  switch(r.tool){
    case 'sort':return !!row.edition&&r.made<=Math.min(row.made,max)&&!r.outlets&&!r.saved&&!r.verified
    case 'tape':return !!row.edition&&r.outlets<=Math.min(row.sold,max)&&!r.made&&!r.saved&&!r.verified
    case 'probe':return !r.made&&!r.outlets&&r.saved<=Math.min((boost?6:3)+plus,Math.floor(row.made/3))&&r.verified<=max
  }
}

// A voluntary service and a plain idle week both have no transaction. Keep
// all possible wear levels across those gaps, including the unknown weeks
// before the rolling ledger starts. Replacement and reorganisation end a run.
export function equipmentHistory(b:Growth){
  const first=b.history[0]?.week
  for(const site of sites){
    const rig=b.rigs?.[site]
    const moved=b.after?.reorganized??0
    if(rig&&rig.born<moved)return false
    let levels=rig&&first>rig.born+1?0b1111111:1
    for(const h of b.history){
      const row=h.lines.find(l=>l.cell?.site===site)
      if(!rig){
        if(row&&h.week>=moved)return false
        continue
      }
      if(h.week<rig.born)continue
      if(row?.cell){
        if(h.week===rig.born||row.cell.tool!==rig.tool)return false
        levels=(levels<<row.cell.wear)&0b1111111
        if(!levels)return false
      }else{
        // Six bars force a stop. Earlier service is optional.
        levels=levels&0b111111|1
      }
    }
    if(rig&&!(levels&(1<<rig.wear)))return false
  }
  return true
}
