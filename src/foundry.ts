import {catalogue,skus} from './venture.ts'
import type {Growth,Project,Sku} from './venture.ts'

// A field is a simplified shared photomask, not a scale drawing of a wafer.
// Each exposure occupies one rectangle. Output and fees are in batches and 万.
export const fieldWidth=8,fieldHeight=6
export const cellCount=fieldWidth*fieldHeight
export const perProduct=4
export const dies={
  mint:   {w:2,h:1,batches:3,ink:'#74e4be'},
  basalt: {w:2,h:2,batches:3,ink:'#a4c7fa'},
  kite:   {w:3,h:1,batches:3,ink:'#b7df92'},
  amber:  {w:3,h:2,batches:3,ink:'#ffbb84'},
  prism:  {w:2,h:3,batches:2,ink:'#c5acfc'},
  forge:  {w:4,h:2,batches:3,ink:'#65d5ea'},
  drift:  {w:3,h:3,batches:3,ink:'#f3a8c1'},
  loom:   {w:4,h:3,batches:3,ink:'#efdd8c'}
} as const satisfies Record<Sku,{w:number,h:number,batches:number,ink:string}>
export const shuttles={
  rush:   {name:'加急',delay:0,setup:12,rate:27,marks:5},
  shared: {name:'常规',delay:1,setup:8,rate:20,marks:6},
  night:  {name:'错峰',delay:2,setup:5,rate:16,marks:9}
} as const
export type Shuttle=keyof typeof shuttles
export const shuttleIds=Object.keys(shuttles) as Shuttle[]
export type Die={id:Sku,at:number,rotated:boolean}
export type Mask={tiles:Die[],trim:number[],pilot?:Sku}
export type WaferOrder=Mask&{run:Shuttle,week:number}
export type Delivery={fee:number,received:number,waste:number,pilotWeek?:number}
export type Receipt={order:WaferOrder,waste:Partial<Record<Sku,number>>}
// A prototype buyer collects part of the good output at the factory.
// The remaining lots share the regular store. The offer is immutable once
// signed and is completely independent of the retail price and channels.
const sampleBuyers={
  mint:['听屿声学','门店试戴的样机明天要淋雨，客人摘下耳机可别误触。'],
  basalt:['百川仪表','老厂房周日停机半天，想趁换表时把新板子装进去。'],
  kite:['跃点运动','夜跑队替我们试手环。到终点的那个人得看见自己的成绩。'],
  amber:['暮桥车灯','海雾大，车队想找两辆车先试一下新尾灯。'],
  prism:['渡口分拣站','有一筐标签磨花的快递，想让新相机再认一次。'],
  forge:['矩工自动化','两台机械臂下周合练，玻璃杯只带了一箱。'],
  drift:['晴窗座舱','后排放动画片的时候，前排的倒车影像不能慢。'],
  loom:['南岭巡检','山上没有网。师傅想把风机的声音留给板子自己听。']
} as const
export function pilotBid(week:number,id:Sku){
  const n=week+skus.indexOf(id)
  if(week<3||n%3!==0||catalogue[id].week>week)return
  const [client,brief]=sampleBuyers[id]
  const delay=(n/3+skus.indexOf(id))%3
  const qty=dies[id].batches*(2+((n/3+week+Math.floor(week/3))%2))-Number(n%4===0)
  const price=catalogue[id].price+(delay===0?1:0)-Number(delay===2)
  return {id,client,brief,qty,price,delay,total:qty*price,until:week+delay}
}
export const pickup=(id:Sku,d?:Delivery)=>d?.pilotWeek===undefined?undefined:pilotBid(d.pilotWeek,id)
export const blankMask=():Mask=>({tiles:[],trim:[]})
export const dueWeek=(o:WaferOrder)=>o.week+shuttles[o.run].delay
export const reserved=(b:Growth,id:Sku)=>!!b.wafer?.tiles.some(t=>t.id===id)
export const qualifies=(p:Project)=>!!p.edition&&!p.paused
export const coordinate=(at:number)=>String.fromCharCode(65+at%fieldWidth)+(1+Math.floor(at/fieldWidth))
const validators=(b:Growth)=>Object.values(b.sites).reduce((sum,site)=>sum+site.crew.qa,0)
export function trimLimit(b:Growth){
  const qa=validators(b)
  return Number(qa>0)+Number(qa>=4)+Number(b.sites.reef.crew.qa>0)
}
export function calibrationAdvice(b:Growth,extra:number){
  const qa=validators(b),required=trimLimit(b)+extra
  if(required>=3)return '验证部需满 4 人，且至少 1 人在折青。'
  if(required===1)return '验证部有 1 人即可。'
  if(b.sites.reef.crew.qa)return '验证部再补 '+(4-qa)+' 人即可。'
  return '验证部满 4 人，或在折青安排 1 名验证员工。'
}
export function dieSize(id:Sku,rotated:boolean){
  const {w,h}=dies[id]
  return rotated?{w:h,h:w}:{w,h}
}
export function footprint(tile:Die){
  const {w,h}=dieSize(tile.id,tile.rotated)
  const x=tile.at%fieldWidth,y=Math.floor(tile.at/fieldWidth)
  if(!Number.isInteger(tile.at)||tile.at<0||x+w>fieldWidth||y+h>fieldHeight)return []
  const cells:number[]=[]
  for(let row=0;row<h;row++)for(let col=0;col<w;col++)cells.push(tile.at+fieldWidth*row+col)
  return cells
}
export const occupant=(tiles:Die[],at:number)=>tiles.findIndex(t=>footprint(t).includes(at))

// The published metrology sheet is fixed at the start of a week. Reopening a
// quote or reloading a save cannot change the weak sites on a given shuttle.
export function weakSites(week:number,run:Shuttle){
  let seed=(Math.imul(week,104729)+shuttleIds.indexOf(run)*6353)>>>0
  const cells=Array.from({length:cellCount},(_,i)=>i)
  for(let i=cells.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const n=Math.floor((seed/4294967296)*(i+1))
    ;[cells[n],cells[i]]=[cells[i],cells[n]]
  }
  return cells.slice(0,shuttles[run].marks).sort((a,b)=>a-b)
}
export function placementIssue(tiles:Die[],tile:Die,skip=-1){
  const cells=footprint(tile)
  if(!cells.length)return '超出光罩边界，试试旋转或换个位置'
  const other=tiles.filter((_,i)=>i!==skip)
  if(other.filter(t=>t.id===tile.id).length>=perProduct)return '每款最多放 '+perProduct+' 块'
  if(other.some(t=>footprint(t).some(at=>cells.includes(at))))return '与已有芯片重叠'
  return ''
}
export function orderIssue(o:WaferOrder,b?:Growth){
  if(!o||!Number.isSafeInteger(o.week)||o.week<3||!shuttleIds.includes(o.run))return '第 3 周起可选代工档期'
  if(!Array.isArray(o.tiles)||!o.tiles.length||o.tiles.length>cellCount/2)return '先在光罩上放置芯片'
  const placed:Die[]=[]
  for(const t of o.tiles){
    if(!t||!skus.includes(t.id)||typeof t.rotated!=='boolean'||catalogue[t.id].week>o.week)return '芯片型号或方向无效'
    if(b&&!b.projects.some(p=>p.id===t.id&&qualifies(p)))return catalogue[t.id].name+' 需要先通过验证并在售'
    const issue=placementIssue(placed,t)
    if(issue)return issue
    placed.push(t)
  }
  if(!Array.isArray(o.trim)||o.trim.length>(b?trimLimit(b):3)||new Set(o.trim).size!==o.trim.length)return '校准次数超出验证团队能力'
  const weak=weakSites(o.week,o.run)
  if(o.trim.some(at=>!weak.includes(at)||occupant(o.tiles,at)<0))return '只能校准芯片覆盖的弱点'
  if(o.pilot!==undefined){
    const request=skus.includes(o.pilot)&&pilotBid(o.week,o.pilot)
    if(!request)return '本周没有这款产品的试单'
    if(request.until<dueWeek(o))return '试单最迟第 '+request.until+' 周提货，请调整档期'
    if((reticle(o).lines.find(l=>l.id===o.pilot)?.good??0)<request.qty)return '试单需要 '+request.qty+' 批合格的'+catalogue[o.pilot].name
  }
  return ''
}
export function reticle(o:WaferOrder){
  const run=shuttles[o.run],weak=weakSites(o.week,o.run)
  const blocks=o.tiles.map(tile=>{
    const cells=footprint(tile)
    const faults=cells.filter(c=>weak.includes(c)&&!o.trim.includes(c))
    const total=dies[tile.id].batches
    return {...tile,cells,faults,total,good:Math.max(0,total-faults.length)}
  })
  const lines=skus.flatMap(id=>{
    const items=blocks.filter(t=>t.id===id)
    if(!items.length)return []
    return [{id,count:items.length,area:items.reduce((s,t)=>s+t.cells.length,0),
      good:items.reduce((s,t)=>s+t.good,0),total:items.length*dies[id].batches,fee:0}]
  })
  const area=lines.reduce((n,l)=>n+l.area,0),total=lines.reduce((n,l)=>n+l.total,0)
  const good=lines.reduce((n,l)=>n+l.good,0)
  const fee=area?run.setup+Math.ceil(area*run.rate/10):0
  // Apportion the setup fee, including the final rounding unit, exactly once.
  let cursor=0
  for(const l of lines){
    l.fee=Math.round(fee*(cursor+l.area)/area)-Math.round(fee*cursor/area)
    cursor+=l.area
  }
  return {blocks,lines,weak,area,fee,total,good,loss:total-good,due:dueWeek(o)}
}
export function waferFlow(b:Growth,p:Project,week:number,capacity:number):Delivery|undefined{
  const o=b.wafer
  if(!o||!reserved(b,p.id)||o.week!==week&&dueWeek(o)!==week)return
  const line=reticle(o).lines.find(l=>l.id===p.id)!
  const incoming=dueWeek(o)===week?line.good:0
  const bid=incoming&&o.pilot===p.id?pilotBid(o.week,p.id):undefined
  const received=Math.min(incoming,Math.max(0,capacity-p.stock)+(bid?.qty??0))
  return {fee:o.week===week?line.fee:0,received,waste:incoming-received,...(bid?{pilotWeek:o.week}:{})}
}
export function receiptTotals(r:Receipt){
  const q=reticle(r.order)
  const waste=q.lines.reduce((n,l)=>n+(r.waste[l.id]??0),0)
  const bid=r.order.pilot?pilotBid(r.order.week,r.order.pilot):undefined
  return {...q,waste,received:q.good-waste,bid}
}

// Keep corrections only where silicon still covers a weak site.
export function keepTrim(mask:Mask,weak:number[]):Mask{
  return {...mask,trim:mask.trim.filter(at=>weak.includes(at)&&occupant(mask.tiles,at)>=0)}
}
export type RequestLine={id:Sku,need:number}
export function suggestMask(lines:RequestLine[],week:number,run:Shuttle,budget:number){
  const weak=weakSites(week,run),mask=blankMask(),covered=new Set<number>()
  const needs=lines.map(({id,need})=>({id,need:Math.max(0,Math.ceil(need))}))
  // Take turns across products. Prefer a clear exposure, then pack against
  // the edge or an existing neighbour to keep large rectangles available.
  for(let turn=0;turn<perProduct;turn++){
    for(const row of needs){
      if(row.need<=0)continue
      const id=row.id
      let best:Die|undefined,score=-Infinity,lost:number[]=[]
      for(const rotated of [false,true]){
        if(rotated&&dies[id].h===dies[id].w)continue
        for(let at=0;at<cellCount;at++){
          const tile={id,at,rotated},coords=footprint(tile)
          if(!coords.length||coords.some(n=>covered.has(n)))continue
          const faults=coords.filter(n=>weak.includes(n))
          if(faults.length>=dies[id].batches+budget)continue
          const fit=coords.reduce((s,n)=>s+Number(n%fieldWidth===0||covered.has(n-1))
            +Number(n%fieldWidth===fieldWidth-1||covered.has(n+1))
            +Number(n<fieldWidth||covered.has(n-fieldWidth))
            +Number(n>=cellCount-fieldWidth||covered.has(n+fieldWidth)),0)
          const value=fit-faults.length*24
          if(value>score){best=tile;score=value;lost=faults}
        }
      }
      if(!best)continue
      mask.tiles.push(best)
      footprint(best).forEach(n=>covered.add(n))
      const patches=lost.slice(0,budget)
      mask.trim.push(...patches)
      budget-=patches.length
      row.need-=dies[id].batches-lost.length+patches.length
    }
  }
  return mask
}

// The quick-fill heuristic can take the only clear middle strip and leave
// two narrow gaps. For a promised quantity, examine complete placements,
// fewest dies first. Sorted fault counts bound the rest of each branch.
function fitPrototype(id:Sku,week:number,run:Shuttle,budget:number,qty:number):Mask|undefined{
  const spec=dies[id],weak=weakSites(week,run)
  const candidates:{tile:Die,cells:number[],faults:number[]}[]=[]
  for(let at=0;at<cellCount;at++)for(const rotated of [false,true]){
    if(rotated&&spec.w===spec.h)continue
    const tile={id,at,rotated},cells=footprint(tile)
    if(!cells.length)continue
    const faults=cells.filter(c=>weak.includes(c))
    candidates.push({tile,cells,faults})
  }
  candidates.sort((a,b)=>a.faults.length-b.faults.length)
  const used=new Uint8Array(cellCount),placed:number[]=[]
  for(let n=Math.ceil(qty/spec.batches);n<=perProduct;n++){
    if(n*spec.w*spec.h>cellCount)break
    let ceiling=n*spec.batches+budget-qty+1
    let best:Mask|undefined
    function visit(start:number,left:number,errors:number){
      if(!left){
        ceiling=errors
        best={tiles:placed.map(i=>candidates[i].tile),trim:placed.flatMap(i=>candidates[i].faults).slice(0,budget)}
        return
      }
      for(let i=start;i<=candidates.length-left;i++){
        const {cells,faults}=candidates[i]
        if(errors+faults.length*left>=ceiling)break
        if(cells.some(c=>used[c]))continue
        for(const c of cells)used[c]=1
        placed.push(i)
        visit(i+1,left-1,errors+faults.length)
        placed.pop()
        for(const c of cells)used[c]=0
      }
    }
    visit(0,n,0)
    if(best)return best
  }
}

// Preserve the player's preferred slot if it can meet the pickup. A change
// here is a draft only. It never spends money or a company action.
export function trialLayout(id:Sku,week:number,preferred:Shuttle,budget:number){
  const offer=pilotBid(week,id)
  if(!offer)return
  const slots=shuttleIds.filter(k=>shuttles[k].delay<=offer.delay).reverse()
  const first=slots.includes(preferred)?preferred:slots[0]
  const choices=[first,...slots.filter(k=>k!==first)]
  // A correction can recover at most one batch. Search for the minimum
  // extra corrections needed, then remove only those from the draft.
  // Four copies of every design fit on the rush plate. Even with all
  // five faults covered, three corrections suffice for any valid offer.
  for(let limit=budget;limit<=3;limit++)for(const run of choices){
    const layout=fitPrototype(id,week,run,limit,offer.qty)
    if(!layout)continue
    const mask={...layout,trim:layout.trim.slice(0,budget),pilot:id}
    const short=Math.max(0,offer.qty-reticle({...mask,week,run}).good)
    return {run,mask,short,extra:limit-budget}
  }
}
