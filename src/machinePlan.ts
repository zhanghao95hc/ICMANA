import {boardQuote} from './board.ts'
import type {Decision} from './board.ts'
import {business,turn} from './venture.ts'
import type {Site,Sku} from './venture.ts'
import type {Game} from './model.ts'
import {operating,tools,wearLimit} from './workcell.ts'
import type {Operation,Tool} from './workcell.ts'
import {trajectory,weeksToLaunch} from './projection.ts'
import {workingOn} from './departments.ts'
import type {Outlook} from './projection.ts'

function totals(sim:Outlook){
  const all=sim.rows.flatMap(w=>w.r.lines)
  return {net:sim.net,receipts:sim.receipts,sold:all.reduce((n,l)=>n+l.sold,0),stock:sim.stock,
    made:all.reduce((n,l)=>n+l.made,0),gap:sim.short,fines:sim.fines}
}
export function compareUse(before:Outlook,next:Outlook,fee:number){
  const a=totals(before),b=totals(next)
  const value=b.net-a.net-fee
  return {value,net:b.net-a.net,receipts:b.receipts-a.receipts,sold:b.sold-a.sold,stock:b.stock-a.stock,made:b.made-a.made,
    gap:b.gap-a.gap,fines:b.fines-a.fines,base:a,plan:b}
}
export function estimateCell(g:Game,site:Site,tool:Tool,mode:Operation,sku?:Sku){
  const current=business(g).rigs?.[site]
  const fit=current?.tool!==tool
  const same=!fit&&current.sku===sku&&current.mode===mode
  const action:Decision=fit?{kind:'fit',site,tool,sku}:{kind:'dispatch',site,sku,mode}
  const quote=boardQuote(g,action)
  const reason=same?'':quote.reason
  // Compare an unchanged machine to its own idle period. For a new
  // purchase or a different assignment, always compare to today's order.
  let baseline=g
  if(same){
    const b=structuredClone(business(g))
    b.rigs![site]!.mode='sleep'
    baseline={...g,growth:b}
  }
  const before=trajectory(baseline)
  const next=reason?undefined:trajectory(quote.next)
  const diff=next?compareUse(before,next,fit?quote.cost:0):undefined
  const rig=business(quote.next).rigs?.[site]
  let wear=rig?.wear??0
  const path=next?.rows.map(({r})=>{
    const record=r.lines.find(l=>l.cell?.site===site)?.cell
    const service=rig&&rig.born<r.week&&(wear>=wearLimit||rig.mode==='care'&&r.week===turn(g))
    const stage=record?'工作':rig?.born===r.week?'安装':service?'保养':'待机'
    wear=service?0:wear+(record?.wear??0)
    return {week:r.week,stage,record,wear}
  })
  const lab=sku&&tool==='probe'&&!!diff&&business(g).projects.some(p=>p.id===sku&&!p.paused&&workingOn(p))
  const now=lab?weeksToLaunch(quote.next)[sku]:undefined
  const old=lab?weeksToLaunch(baseline)[sku]:undefined
  const advance=now&&old?old-now:0
  const timing=now?'预计第 '+(turn(g)+now-1)+' 周末通过验证'+(advance>0?'，提前 '+advance+' 周。':advance<0?'，推迟 '+(-advance)+' 周。':'。'):''
  const hint=!diff?reason:!sku?'还没有派工。安装后可随时指定一个项目。':
    !fit&&mode==='sleep'?'设备暂停运行，不计费。其他设备和项目照常结算。':
    !path?.some(row=>row.record)?'四周内没有用上设备。先看人员、排产和市场需求。':
    diff.made>0&&diff.sold<=0?'产量增加，销量没变。检查渠道和售价，避免压货。':
    diff.made>diff.sold&&diff.stock>0?'多出的货还没卖完。改成按需排产，或先补市场人手。':
    diff.value<0&&fit?'四周内暂未收回投入。可以等接到新单再买。':
    diff.value<0?'这套排班会拉低四周经营净额。比较其他项目，或等新单到手再开机。':
    diff.value>0?fit?'按当前计划，四周经营净额足以覆盖这笔新增支出。':
      same?'按当前排班继续开机，四周经营净额比待机更高。':'按新方案排班，四周经营净额比原方案更高。':
      '留意验证进度和交付，短期净额没有变化。'
  return {action,quote,reason,same,fit,before,next,diff,path,hint:timing+hint,
    speed:rig&&operating(rig),name:tools[tool].name}
}
