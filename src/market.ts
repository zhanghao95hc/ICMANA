import {recordCall,shiftBonus} from './switchboard.ts'
import {equipment,operate} from './workcell.ts'
import { spotQuantity, spotTerms } from './spot.ts'
import { extraOutlets, followAt } from './fieldNotes.ts'
import { pickup, waferFlow } from './foundry.ts'
import { channels, throughput, advanceLab, goals, seatsTaken, selling, workingOn } from './departments.ts'
import { business, catalogue, clamp, count, markets, sites, turn, variants } from './venture.ts'
import type { Close, Crew, DealKind, Growth, LineResult, Project, Reaction, Sector, Sku, Supply } from './venture.ts'
import type { Game } from './model.ts'
import { pct } from './model.ts'

// Demand rotates independently of the player's actions. Revisiting a quote,
// undoing an allocation or reloading a backup must not reroll a market.
const events = [
  {title:'渠道补货',index:14,price:0,report:'经销商补空架，重点看现货。'},
  {title:'同业降价',index:-10, price:-1,report:'同类料号让利，原有报价需要复核。'},
  {title:'集中采购',index:24,price:1,report:'几家大客户一起询价，短单接受溢价。'},
  {title:'清理库存',index:-38,price:-1,report:'下游还在消化旧货，留意仓储费。'},
  {title:'交期吃紧',index:7,price:1,report:'同行交期延长，稳定供货有优势。'},
  {title:'淡季检修',index:-28,price:0,report:'采购单推迟，适合改版或调休。'},
  {title:'新品发布',index:20,price:0,report:'终端新品刚上架，第二批订单提早了。'},
  {title:'正常交付',index:0,price:0,report:'新单以小批试用为主，采购看重口碑。'}
] as const
export function pulse(sector:Sector,week:number) {
  const m=markets[sector]
  const w=week+m.offset
  const n=(Math.floor((w+1)/2)+Math.floor(w/16)*3)%events.length
  const event=events[n]
  const seasonal=Math.round(12*Math.sin((w-2)*Math.PI/6))
  const index=100+seasonal+event.index
  return {...event,index,title:event.title==='集中采购'?m.season:event.title}
}
// Two consecutive weeks on the shelf make a signal. Direct deliveries are
// contractually reserved and do not count as retail sales or retail demand.
export function marketReaction(id:Sku,week:number,history:Pick<Close,'week'|'lines'>[]):Reaction|undefined{
  const path=[]
  for(let d=1;d<=2;d++){
    const r=history.find(t=>t.week===week-d)?.lines.find(r=>r.id===id)
    if(!r?.edition||!r.cap)return
    const {needed,retail:sold}=channelsFor(r)
    if(needed<=0)return
    path.push({needed,sold,delta:r.price-r.rival})
  }
  const filled=path.every(t=>t.sold===t.needed)
  const short=path.every(t=>t.sold*4<t.needed*3)
  const discount=path.every(t=>t.sold>0&&t.delta<0)
  const premium=filled&&path.every(t=>t.delta>0&&t.sold>=Math.ceil(catalogue[id].volume*.3))
  if(!filled&&!short&&!discount)return
  return {quote:discount?-1:premium?1:0,flow:filled?10:short?-15:0}
}
export function reactionText(r?:Reaction){
  if(!r)return ''
  return [r.quote<0?'同行跟降 1 万':r.quote>0?'同行提价 1 万':'',
    r.flow<0?'渠道转单，零售询价 −15%':r.flow>0?'如期交付，经销商追单 +10%':''].filter(Boolean).join('，')
}
export const rivalPrice=(p:Pick<Project,'id'>,week:number,b?:Growth)=>
  catalogue[p.id].price+pulse(catalogue[p.id].sector,week).price+(b?marketReaction(p.id,week,b.history)?.quote??0:0)
export const minPrice=(p:Project)=>Math.max(1,catalogue[p.id].cost-1)
export const maxPrice=(p:Project)=>catalogue[p.id].price*2
export const unitCost=(p:Pick<Project,'edition'|'variant'|'id'>)=>Math.max(1,catalogue[p.id].cost-Number(p.edition>=2)+Number(p.variant==='eco')-Number(p.variant==='compact'))
export const versionBonus=(edition:number)=>Math.min(3,Math.max(0,edition-1))*15
export const revisionCost=(p:Project,path=p.variant??'standard')=>Math.ceil(catalogue[p.id].fee*.65)+Math.min(18,p.edition*3)+variants[path].fee
export const paceLimit=(p:Project)=>catalogue[p.id].volume*4
export const maxStock=(p:Pick<Project,'id'>)=>catalogue[p.id].volume*5
export const erosion=(p:Project)=>Math.min(58,Math.max(0,p.age-(p.variant==='rugged'?15:7))*4)

export function demandFor(g:Game,p:Project,b=business(g),week=turn(g)){
  const spec=catalogue[p.id], market=markets[spec.sector]
  const index=pulse(spec.sector,week).index
  const reaction=marketReaction(p.id,week,b.history)
  const rival=rivalPrice(p,week)+(reaction?.quote??0)
  const overlaps=b.projects.filter(other=>other.id!==p.id&&selling(other)&&catalogue[other.id].sector===spec.sector).length
  const priceRatio=clamp(1-market.elastic*((p.price-rival)/rival),.04,1.85)
  const image=.75+g.rep/500+g.company.brand/400
  const lifecycle=(100+versionBonus(p.edition)-erosion(p))*.01
  const preference=.38+p.trust/100
  const campaign=1+Math.sqrt(p.ads)*.097
  const exhibit=followAt(b,p.id,week)?.kind==='exhibit'
  const expand=(batches:number)=>batches+(exhibit?Math.ceil(batches/5):0)
  const variant=p.variant==='compact'?.88:p.variant==='eco'?(spec.sector==='wear'||spec.sector==='edge'?1.2:1.12):1
  const audience=spec.volume*variant*index/100*image*lifecycle*preference*campaign*(1-overlaps*.2)*(1+(reaction?.flow??0)/100)
  const demand=expand(Math.round(audience*priceRatio))
  return {demand,index,rival,reaction,overlaps,lostToPrice:expand(Math.round(audience))-demand}
}

const purchasers={
  wear:{local:'临津听风电器',group:'南屿运动连锁'},
  plant:{local:'折青泵站',group:'栖川装备集团'},
  drive:{local:'栖川巴士',group:'南屿整车厂'},
  edge:{local:'临津仓储',group:'折青云端科技'}
} as const
export function termsFor(id:Sku,deal:Supply){
  const spec=catalogue[id],bulk=deal.kind==='group'
  const signal=pulse(spec.sector,deal.signed)
  const base=Math.ceil(spec.volume*(bulk?1.32:.46)*clamp(signal.index/100,.8,1.2))
  const list=Math.max(spec.cost+1,spec.price+signal.price+(bulk?1:-1))
  const plan=deal.renewal?.plan
  // Clients trade weekly volume for a longer commitment, an express premium,
  // or a low-risk chance to restore trust after missing a shipment.
  const quota=plan==='steady'?Math.ceil(base*.75):plan==='rush'?Math.ceil(base*1.35):plan==='repair'?Math.ceil(base*.55):base
  const rate=plan==='rush'?list+1:plan==='repair'?spec.cost+1:list
  const span=plan?plan==='steady'?3:2:bulk?3:2
  const penalty=plan==='repair'?1:Math.ceil(rate*(bulk?.5:.3))+Number(plan==='rush')
  const shift=Math.max(1,Math.floor(quota/3))*(deal.loads==='front'?1:deal.loads==='back'?-1:0)
  const loads=span===3?[quota+shift,quota,quota-shift]:[quota+shift,quota-shift]
  return {quota,rate,span,loads,total:quota*span,client:purchasers[spec.sector][deal.kind],until:deal.signed+span-1,penalty}
}
export function tenderLock(g:Game,id:Sku,kind:DealKind,b=business(g),repair=false){
  const p=b.projects.find(item=>item.id===id)
  if(!p||!selling(p))return '仅在售产品能接单'
  if(p.supply)return '已有履行中的长单'
  if(turn(g)<4)return '第 4 周开放'
  if(kind==='group'){
    if(seatsTaken(b)<20)return '部门员工需达 20 人'
    if(sites.filter(k=>count(b.sites[k].crew)).length<2)return '需在两个城市配备普通员工'
    // The invitation itself vouches for a small recovery shipment. Staffing
    // requirements still apply and a new bulk tender still needs full trust.
    if(!repair&&p.trust<45)return '客户信任需达 45'
  }
  return ''
}
export function promised(id:Sku,deal:Supply|undefined,sold:number,leg=0){
  if(!deal)return {quota:0,direct:0,fine:0,revenue:0,until:0}
  const {loads,rate,penalty,until}=termsFor(id,deal)
  const quota=loads[leg]
  const direct=Math.min(quota,sold)
  return {quota,direct,fine:(quota-direct)*penalty,revenue:direct*rate,until}
}
export function committed(r:Pick<LineResult,'id'|'wafer'|'supply'|'sold'|'leg'|'spot'>){
  const sample=pickup(r.id,r.wafer),trial=sample?.qty??0
  return {...promised(r.id,r.supply,r.sold-trial-(r.spot?.qty??0),r.leg),trial,sample}
}
// One ledger for the market signal, receipt, price simulator and contract
// previews. Late wholesale batches are not failed retail enquiries.
export function channelsFor(r:LineResult){
  const d=committed(r)
  const spot=r.spot?.qty??0
  const retail=r.sold-d.trial-d.direct-spot
  const needed=r.demand-d.quota-d.trial-spot
  return {deal:d,spot,retail,needed,retailCash:retail*r.price,spotCash:spot*(r.spot?.rate??0)}
}
export const planningFee=(p:Pick<Project,'id'>)=>Math.ceil(catalogue[p.id].volume/24)
export const bufferStock=(p:Project)=>Math.ceil(catalogue[p.id].volume/4)

export function forecastLine(g:Game,p:Project,power:Crew,b=business(g)){
  const spec=catalogue[p.id]
  const cell=equipment(g,p,power,b)
  const baseline=advanceLab(p,power)
  const assignment=shiftBonus(b,p,power,turn(g))
  const rigTest=cell?.tool==='probe'?cell.extra:0
  const tested=rigTest?advanceLab(p,power,rigTest):baseline
  const lab=assignment==='design'?advanceLab(p,power,rigTest,5):assignment==='verify'?advanceLab(p,power,rigTest+5):tested
  const sale=selling(p)
  const {index,rival,reaction,overlaps,lostToPrice,demand:interest}=demandFor(g,p,b)
  const leg=p.supply?turn(g)-p.supply.signed:0
  const quota=p.supply?termsFor(p.id,p.supply).loads[leg]:0
  const baseDemand=sale?interest+quota:0
  const potential=baseDemand+(assignment==='sample'&&sale?4:0)
  // A channel team places fewer lots when distributors are destocking.
  // A long series of missed shipments also costs shelf space.
  const reach=channels(power,b.after?.mode==='road')
  const distribution=clamp(.62+index*.0038+Math.min(0,p.trust-50)/150,.45,1.14)
  const outlets=followAt(b,p.id,turn(g))?.kind==='outlets'?extraOutlets(p.id):0
  const plainCap=sale?Math.max(1,Math.round(reach*distribution))+quota+outlets:0
  const ownCap=plainCap+(cell?.tool==='tape'?cell.extra:0)
  const cap=ownCap+(!sale?0:assignment==='route'?5:assignment==='sample'?Math.min(2,Math.max(0,potential-ownCap)):0)
  const flexible=p.policy==='demand'||p.policy==='buffer'
  const event=p.spot&&p.spot.week===turn(g)&&sale?spotTerms(g,p.id,p.spot.week):undefined
  const extra=event&&p.spot?.mode==='early'?event.qty:0
  const target=Math.min(cap,potential)+extra+(p.policy==='buffer'?bufferStock(p):0)
  const wafer=waferFlow(b,p,turn(g),maxStock(p))
  const sample=pickup(p.id,wafer),trial=sample?.qty??0
  const ready=p.stock+(wafer?.received??0)-trial
  const limit=flexible?Math.min(p.pace,target-ready):p.pace
  const plainVolume=throughput(power,p)
  const ownVolume=plainVolume+(cell?.tool==='sort'?cell.extra:0)
  const volume=ownVolume+(assignment==='speed'?3:0)
  const made=sale?Math.max(0,Math.min(limit,volume,maxStock(p)-ready)):0
  const planning=flexible&&made?planningFee(p):0
  const ordinary=Math.min(potential,ready+made,cap)
  const spot=event&&p.spot?spotQuantity(p.spot.mode,event.qty,ready+made,quota,ordinary):0
  const sold=Math.min(ordinary,ready+made-spot)
  const demand=Math.max(baseDemand,sold)
  const stock=ready+made-sold-spot
  const deal=promised(p.id,p.supply,sold,leg)
  const receipts=(sold-deal.direct)*p.price+deal.revenue+(sample?.total??0)+spot*(event?.rate??0)
  // Attribute permanent equipment first. A temporary team can only claim
  // the additional units beyond it, never the same batch twice.
  const used=operate(cell,Math.min(made,ownVolume),plainVolume,Math.min(sold,ownCap),plainCap,tested.test-baseline.test,unitCost(p))
  const material=made*unitCost(p)-(used?.saved??0)
  const reuse=assignment==='reuse'?Math.max(0,Math.min(4,Math.floor(made/4),material-made)):0
  const parts=material-reuse
  const promotion=sale?p.ads:0
  const storage=Math.ceil(stock/8)
  const tools=!p.paused&&workingOn(p)&&(lab.design>p.design||lab.test>p.test)?Math.ceil(spec.fee/15):0
  const fill=!!demand&&sold===demand
  const change=p.shelved?0:p.paused?-2:!sale?0:demand===0?-6:
    (fill?5:sold*4>=demand*3?1:sold*2>=demand?-3:-6)+(sold&&power.qa>=.5?1:0)-(p.price>rival+1?2:0)
  const recovery=p.supply?.renewal?.plan==='repair'&&!deal.fine?3:0
  const baseTrust=clamp(p.trust+change+recovery+(fill&&p.variant==='rugged'?2:0)+(deal.fine?-8:deal.direct?2:0),12,100)
  const loyalty=assignment==='keep'&&sold+trial+spot?Math.max(0,Math.min(5,100-baseTrust-(lab.finish&&p.edition?8:0))):0
  const trust=baseTrust+loyalty
  const delta={keep:loyalty,reuse,route:Math.max(0,sold-ownCap),speed:Math.max(0,made-ownVolume),
    sample:Math.max(0,sold-Math.min(baseDemand,ownCap)),verify:lab.test-tested.test,design:lab.design-tested.design}
  const duty=recordCall(b,p,assignment,assignment?delta[assignment]:0,turn(g))
  const cost=parts+promotion+storage+tools+planning+deal.fine+(wafer?.fee??0)+(used?.energy??0)+(duty?.fee??0)
  const record:LineResult={...(p.supply?{supply:{...p.supply}}:{}),id:p.id,edition:p.edition,price:p.price,demand:demand+trial+spot,made,sold:sold+trial+spot,stock,receipts,cost,trust,market:index,rival,cap:cap+trial+spot}
  if(event&&p.spot)record.spot={mode:p.spot.mode,qty:spot,rate:event.rate}
  if(p.supply?.loads)record.leg=leg
  if(wafer)record.wafer=wafer
  if(used)record.cell=used
  if(duty)record.duty=duty
  if(planning)record.planning=planning
  if(sale&&reaction)record.reaction=reaction
  if(p.variant)record.variant=p.variant
  const next:Project={...p,design:lab.design,test:lab.test,stock,trust,age:p.age+Number(p.edition>0&&!p.shelved),
    receipts:p.receipts+receipts,sold:p.sold+record.sold,outlay:p.outlay+cost}
  if(p.spot)delete next.spot
  if(deal.until&&deal.until<=turn(g))delete next.supply
  if(lab.finish){
    next.edition++
    if(p.revising)next.variant=p.target??'standard'
    delete next.target
    next.age=0
    next.revising=false
    next.design=spec.design
    next.test=spec.test
    next.trust=pct(trust+(p.edition?8:0))
    record.trust=next.trust
  }
  return {next,lab,record,deal,sample,overlaps,lostToPrice,parts,storage,promotion,tools,planning,
    margin:receipts-cost,missed:demand-sold,cap:record.cap,reach,stockLimit:maxStock(p),volume}
}
export type ForecastLine = ReturnType<typeof forecastLine>

export function marketNote(p:Project,f:ForecastLine){
  const r=f.record
  if(p.shelved)return '项目已封存。启封后再分配生产团队，原型号和研发进度会保留。'
  if(p.paused)return p.stock?'暂停中仍要支付 '+f.storage+' 万仓储费。可恢复上架，把投产量设为零来清仓。':'暂停中，团队已经回到人力池。'
  if(!p.edition){
    if(f.lab.finish)return '周末完成验证，下一周按当前报价发售。记得留出制造和市场人手。'
    if(f.lab.design===p.design&&p.design<goals(p).design)return '设计停滞，给项目加派研发人员，或解除其他小组的固定分配。'
    if(f.lab.test===p.test&&p.test<goals(p).test)return '验证没有推进，检查验证人手和可测设计量。'
    return '设计和仿真并行，验证进度不能超过可用的电路。首批出货前不扣推广费。'
  }
  if(f.deal.fine)return '长单还差 '+(f.deal.quota-f.deal.direct)+' 批，预计赔付 '+f.deal.fine+' 万。先补足制造人手和周投产上限。'
  if(r.wafer?.waste)return '仓库放不下本次到货，'+r.wafer.waste+' 批将报废。下次请先消化库存。'
  if(!p.pace&&!p.stock&&!r.wafer?.received)return '已售罄且停产。恢复投产才能继续供货。'
  if(f.lostToPrice>1&&r.demand<=r.stock+r.sold)return '高于同行 '+(p.price-r.rival)+' 万，预计少 '+f.lostToPrice+' 批询价。试试跟价，比较调整后的净额。'
  if(f.missed&&r.sold===f.cap)return '销售渠道和直供共能承接 '+f.cap+' 批，有 '+f.missed+' 批需求没接住。先给市场部加人。'
  if(f.missed&&r.demand>f.cap)return '缺货 '+(f.cap-r.sold)+' 批，另有 '+(r.demand-f.cap)+' 批受渠道限制。先补货，再扩销。'
  if(f.missed&&r.made<p.pace&&p.stock+(r.wafer?.received??0)+r.made<f.stockLimit)return '制造产能不足，少交 '+f.missed+' 批。可转入制造人员，或安排短期冲刺。'
  if(f.missed)return '还有 '+f.missed+' 批缺口。提高周投产上限，或提价控制需求。'
  if(r.stock>=Math.max(4,r.sold)&&(p.policy!=='buffer'||r.stock>bufferStock(p)))return '预计余货 '+r.stock+' 批，占用仓储 '+f.storage+' 万。减少投产，先卖现货。'
  if(erosion(p)>=16&&!p.revising)return '上市已有 '+p.age+' 周，换代压力降低需求。可启动改版，原型号照常接单。'
  if(f.overlaps)return '同类产品争夺渠道，单款潜在订单减少 20%。试试错开两款的投放。'
  if(r.price<=unitCost(p))return '当前报价未覆盖单批制造费。清仓后记得重新定价。'
  return '产销衔接顺畅。下周若同行调价，记得比较每批毛利和总回款。'
}

// Pricing never changes headcount. Reuse the draft allocation to try every
// legal price on the same order book, including unfulfilled direct orders.
export function priceSheet(g:Game,p:Project,power:Crew,b=business(g)){
  const week=turn(g)
  return Array.from({length:maxPrice(p)-minPrice(p)+1},(_,i)=>{
    const price=minPrice(p)+i
    const {record,margin}=forecastLine(g,{...p,price},power,b)
    const response=marketReaction(p.id,week+1,[...b.history,{week,lines:[record]}])
    return {record,margin,response}
  })
}

