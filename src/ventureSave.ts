import {validGoals} from './mandates.ts'
import {validPortrait} from './companyPortrait.ts'
import {validEstimates} from './marketBook.ts'
import {validCalls,requestOf,ringOf} from './switchboard.ts'
import {validEquipment,validUse,equipmentHistory} from './workcell.ts'
import {invited,placementName,spotModes,spotQuantity,spotTerms} from './spot.ts'
import {validDispatch} from './delivery.ts'
import {followChoices} from './fieldNotes.ts'
import {horizon,measure,measures} from './benchmark.ts'
import type {Reading} from './benchmark.ts'
import {dueWeek, orderIssue, pickup, pilotBid, qualifies, reticle} from './foundry.ts'
import type {WaferOrder} from './foundry.ts'
import { markIds } from './highlights.ts'
import { validRecipe } from './board.ts'
import { backing } from './capital.ts'
import { boardActions, campusLock, goals, headcount, pinned, projectLimit, projectSeats, seatsIn, supervisors } from './departments.ts'
import { canContinue, modes } from './industry.ts'
import { maxStock, planningFee, committed, termsFor, unitCost } from './market.ts'
import type { Game } from './model.ts'
import { catalogue, count, dealKinds, deptIds, shifts, sites, skus, turn, variantIds, weeksKept } from './venture.ts'
import type { Close, Crew, Growth, LineResult, Project, Supply } from './venture.ts'

const integer=(v:number,lo=0,hi=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi
const dict=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v)
const crewOK=(a:Crew)=>dict(a)&&deptIds.every(k=>integer(a[k],0,1200000))
const unique=(rows:{id:string}[])=>new Set(rows.map(p=>p.id)).size===rows.length
function supplyOK(p:Project|LineResult,week:number){
  const s:Supply|undefined=p.supply
  return s===undefined||dict(s)&&p.edition>0&&dealKinds.includes(s.kind)&&integer(s.signed,Math.max(4,catalogue[p.id].week),week)&&termsFor(p.id,s).until>=week
}
function validProject(p:Project,week:number){
  if(!dict(p)||!skus.includes(p.id)||!validRecipe(p,p))return false
  if(p.variant!==undefined&&(!variantIds.includes(p.variant)||p.edition<2))return false
  if(p.target!==undefined&&(!p.revising||!variantIds.includes(p.target)))return false
  const spec=catalogue[p.id], need=goals(p)
  if(!integer(p.started,spec.week,week)||!integer(p.age,0,week)||!integer(p.edition,0,week)||
    !integer(p.trust,12,100)||!integer(p.stock,0,maxStock(p))||!integer(p.sold)||!integer(p.receipts)||!integer(p.outlay,spec.fee))return false
  if(typeof p.paused!=='boolean'||typeof p.revising!=='boolean'||p.slots!==undefined&&(p.paused||!crewOK(p.slots)))return false
  if(p.shelved!==undefined&&(p.shelved!==true||!p.paused||p.stock||p.ads))return false
  if(!supplyOK(p,week)||p.supply&&(p.paused||p.supply.signed<p.started))return false
  if(p.spot!==undefined&&(!dict(p.spot)||p.paused||!p.edition||p.spot.week!==week||p.started>=week||!spotModes.includes(p.spot.mode)))return false
  if(!p.edition&&(p.stock||p.sold||p.receipts||p.revising||p.age))return false
  if(!integer(p.design,0,need.design)||!integer(p.test,0,Math.floor(p.design*need.test/need.design)))return false
  return (p.design===need.design&&p.test===need.test)===(p.edition>0&&!p.revising)
}
function lineOK(r:LineResult,week:number){
  if(!dict(r)||!skus.includes(r.id)||!supplyOK(r,week)||!validUse(r,week))return false
  if(r.variant!==undefined&&(!variantIds.includes(r.variant)||r.edition<2))return false
  if(r.planning!==undefined&&(!r.made||r.planning!==planningFee(r)||r.cost<r.planning))return false
  if(r.wafer!==undefined){
    const w=r.wafer
    if(!dict(w)||!r.edition||!r.cap||week<3||!integer(w.fee,0,r.cost)||
      !integer(w.received,0,12)||!integer(w.waste,0,12-w.received)||
      r.stock+r.sold-r.made-w.received<0)return false
    if(w.pilotWeek!==undefined){
      if(!integer(w.pilotWeek,Math.max(week-2,3),week))return false
      const sample=pickup(r.id,w)
      if(!sample||week>sample.until||w.received<sample.qty||r.sold<sample.qty)return false
    }
    if(r.stock+r.sold-(pickup(r.id,w)?.qty??0)>maxStock(r))return false
  }
  const response=r.reaction
  if(response!==undefined&&(!dict(response)||!r.edition||!r.cap||![-1,0,1].includes(response.quote)||![-15,0,10].includes(response.flow)))return false
  if(r.spot!==undefined&&(!dict(r.spot)||!r.edition||!spotModes.includes(r.spot.mode)||!integer(r.spot.qty)||!integer(r.spot.rate,1,28)))return false
  const qty=r.spot?.qty??0
  const deal=committed(r)
  if(r.cell||r.duty){
    const d=r.duty
    if(d&&(!ringOf(d)||d.pick!==0&&d.pick!==1))return false
    const action=d&&requestOf(d)
    const retail=r.sold-qty-deal.trial-deal.direct
    const extra=d&&(action==='route'||action==='sample')?d.amount:0
    if(extra+(r.cell?.outlets??0)>retail)return false
    const saved=(r.cell?.saved??0)+(d&&action==='reuse'?d.amount:0)
    const material=unitCost(r)*r.made-saved
    if(material<r.made||r.cost<material+(d?.fee??0)+(r.cell?.energy??0)+deal.fine+(r.planning??0)+(r.wafer?.fee??0))return false
  }
  return integer(r.price,1,28)&&integer(r.edition)&&integer(r.demand)&&integer(r.made)&&
    integer(r.stock,0,maxStock(r))&&integer(r.cap)&&integer(r.sold,0,Math.min(r.cap,r.demand))&&
    integer(r.trust,12,100)&&integer(r.rival,1,28)&&integer(r.market,1,250)&&integer(r.cost)&&integer(r.receipts)&&r.demand>=deal.quota+deal.trial&&r.cap>=deal.quota+deal.trial&&r.cost>=deal.fine&&
    r.sold>=deal.trial+qty&&(r.sold-deal.trial-deal.direct-qty)*r.price+deal.revenue+(deal.sample?.total??0)+qty*(r.spot?.rate??0)===r.receipts
}
const validNotes=(notes:string[])=>Array.isArray(notes)&&notes.length<=10&&notes.every(s=>typeof s==='string'&&s.length<200)
function closeOK(r:Close){
  if(!dict(r))return false
  const {review,decisions}=r
  if(review!==undefined&&(!dict(review)||!r.price||!integer(review.period,1)||!integer(review.target,32)||
    !integer(review.net,Number.MIN_SAFE_INTEGER)||!integer(review.next,32)))return false
  if(decisions!==undefined&&(r.week<=32||!validNotes(decisions)))return false
  return (r.interest===undefined||integer(r.interest,1,8)&&r.week>32)&&[r.receipts,r.direct,r.wages,r.rent,r.filing,r.investment,r.raised,r.core,r.price].every(n=>integer(n))&&
    integer(r.net,Number.MIN_SAFE_INTEGER)&&r.net===r.receipts-r.direct-r.wages-r.rent-r.filing&&integer(r.dividend,0,Math.max(0,r.net))&&
    Array.isArray(r.lines)&&r.lines.length<=skus.length&&r.lines.every(line=>lineOK(line,r.week))&&unique(r.lines)&&
    new Set(r.lines.flatMap(l=>l.cell?[l.cell.site]:[])).size===r.lines.filter(l=>l.cell).length&&r.lines.filter(l=>l.wafer?.pilotWeek!==undefined).length<=1&&
    r.receipts===r.lines.reduce((s,p)=>s+p.receipts,0)&&r.direct===r.lines.reduce((s,p)=>s+p.cost,0)
}
function validSpots(g:Game,b:Growth,week:number){
  const signed=b.projects.filter(p=>p.spot)
  if(signed.length>1)return false
  const p=signed[0]
  const notes=b.after?.notes??g.entries
  if(!Array.isArray(notes))return false
  const stamps=notes.filter(line=>typeof line==='string'&&line.startsWith('现货单 · '))
  const settled=b.history.at(-1)?.week===week
  if(stamps.length>1||!settled&&b.after?.reorganized!==week&&stamps.length!==signed.length)return false
  if(p){
    const offer=spotTerms(g,p.id,week)
    if(!offer||settled||b.after?.reorganized===week||p.id!==invited(g,b.history.at(-1),week)||
      stamps[0]!=='现货单 · '+offer.buyer.name+' · '+catalogue[p.id].name+' · '+placementName[p.spot!.mode])return false
  }
  for(const [i,record] of b.history.entries()){
    const spot=record.lines.filter(l=>l.spot)
    if(spot.length>1)return false
    const line=spot[0]
    if(!line)continue
    const offer=spotTerms(g,line.id,record.week)
    if(!offer||(!i&&b.history.length<weeksKept)||i&&invited(g,b.history[i-1],record.week)!==line.id)return false
    const {qty,mode,rate}=line.spot!
    const {trial,quota}=committed(line)
    const stock=line.stock+line.sold-trial
    const ordinary=Math.min(line.cap,line.demand)-trial-qty
    if(rate!==offer.rate||ordinary<quota||line.cap<=qty+trial||
       qty!==spotQuantity(mode,offer.qty,stock,quota,Math.min(stock,ordinary))||
       line.sold!==trial+qty+Math.min(stock-qty,ordinary))return false
  }
  return true
}
function validFab(g:Game,b:Growth,week:number){
  const last=b.history.at(-1)?.week??0
  function valid(order:WaferOrder){
    if(!dict(order)||orderIssue(order)||order.week>week)return false
    const batch=reticle(order)
    if(!batch.good)return false
    const record=b.history.find(row=>row.week===order.week)
    if(record&&!batch.lines.every(l=>record.lines.find(r=>r.id===l.id)?.wafer?.fee===l.fee))return false
    return true
  }
  const active=b.wafer
  if(active!==undefined){
    if(!valid(active)||dueWeek(active)<=last||dueWeek(active)<week)return false
    if(active.week===week&&!(b.after?.spent??g.company.spent))return false
    if(active.week<week&&!b.history.some(row=>row.week===active.week))return false
    if(active.tiles.some(t=>!b.projects.some(p=>p.id===t.id&&p.started<=active.week&&qualifies(p))))return false
  }
  const receipt=b.lastWafer
  if(receipt!==undefined){
    if(!dict(receipt)||!valid(receipt.order)||!dict(receipt.waste))return false
    const q=reticle(receipt.order)
    if(q.due>last||active&&q.due>=active.week)return false
    if(Object.keys(receipt.waste).some(k=>!q.lines.some(l=>l.id===k)))return false
    const history=b.history.find(row=>row.week===q.due)
    for(const l of q.lines){
      const waste=receipt.waste[l.id]??0
      if(!integer(waste,0,l.good))return false
      if(history){
        const delivery=history.lines.find(line=>line.id===l.id)?.wafer
        if(!delivery||delivery.received!==l.good-waste||delivery.waste!==waste)return false
        if(delivery.pilotWeek!==(receipt.order.pilot===l.id?receipt.order.week:undefined))return false
      }
    }
  }
  return true
}

function fieldNotesOK(b:Growth,week:number){
  const book=b.fieldNotes
  if(book===undefined)return true
  if(!dict(book)||!Object.keys(book).every(key=>skus.some(id=>id===key)))return false
  const last=b.history.at(-1)?.week??0
  const claimed=new Set<number>()
  for(const id of skus){
    const note=book[id]
    if(note===undefined)continue
    if(!dict(note)||!integer(note.signed,3,last)||!integer(note.received,note.signed,last))return false
    const bid=pilotBid(note.signed,id),{plan}=note
    if(!bid||bid.until<note.received||claimed.has(note.received))return false
    claimed.add(note.received)
    const row=b.history.find(t=>t.week===note.received)
    if(row&&row.lines.find(l=>l.id===id)?.wafer?.pilotWeek!==note.signed)return false
    if(plan!==undefined&&(!dict(plan)||!followChoices.includes(plan.kind)||!integer(plan.week,note.received+1,week)))return false
  }
  return true
}
function benchmarkOK(b:Growth,week:number){
  const x=b.benchmark
  if(x===undefined)return true
  const last=b.history.at(-1)?.week??0
  const valid=(row:Reading)=>dict(row)&&measures.every(k=>integer(row[k]))&&row.fab+row.fines<=row.direct
  if(!dict(x)||!integer(x.week,1,week)||!Array.isArray(x.products)||x.products.length>skus.length||
    !x.products.every(k=>skus.includes(k)&&catalogue[k].week<=x.week)||new Set(x.products).size!==x.products.length||
    !Array.isArray(x.expected)||x.expected.length!==horizon||!x.expected.every(valid)||
    !Array.isArray(x.actual)||x.actual.length!==Math.min(horizon,Math.max(0,last-x.week+1)))return false
  return x.actual.every((row,i)=>{
    if(!valid(row))return false
    const record=b.history.find(t=>t.week===x.week+i)
    if(!record)return true
    const actual=measure(record)
    return measures.every(k=>actual[k]===row[k])
  })
}
export function validGrowth(g:Game){
  const b=g.growth
  if(b===undefined)return true
  if(!dict(b)||!dict(b.sites)||!dict(b.teams)||!dict(b.capital)||!Array.isArray(b.projects)||!Array.isArray(b.history))return false
  const a=b.after
  if(a!==undefined&&(!dict(a)||!canContinue(g)||!integer(a.week,33)||!integer(a.cash,Number.MIN_SAFE_INTEGER)||
    !integer(a.spent,0,boardActions(g))||typeof a.mode!=='string'||!Object.hasOwn(modes,a.mode)||!validNotes(a.notes)))return false
  const week=turn(g)
  for(const site of sites){
    const park=b.sites[site]
    if(!dict(park)||!integer(park.floors,0,100000)||!crewOK(park.crew)||count(park.crew)>seatsIn(g,site,b))return false
    if((park.floors||count(park.crew))&&campusLock(g,site))return false
  }
  if(b.projects.length>skus.length||!b.projects.every(p=>validProject(p,week))||!unique(b.projects)||projectSeats(b)>projectLimit(b))return false
  if(!validEquipment(b,week)||!validEstimates(b,week))return false
  if(a?.reorganized!==undefined&&!integer(a.reorganized,33,week)||b.projects.some(p=>p.shelved)&&!a?.reorganized)return false
  const total=headcount(b),reserved=pinned(b)
  const chiefs=new Set()
  for(const k of deptIds){
    const t=b.teams[k]
    if(!dict(t)||!integer(t.stress,0,100)||!integer(t.xp,0,32)||typeof t.shift!=='string'||!Object.hasOwn(shifts,t.shift)||reserved[k]>total[k])return false
    if(t.lead!==undefined){
      if(!supervisors(g,k).includes(t.lead)||chiefs.has(t.lead))return false
      chiefs.add(t.lead)
    }
  }
  const {partner,audit,listing,raised}=b.capital
  if(partner!==undefined&&(!dict(partner)||!integer(partner.week,1,week)||!backing.some(d=>d.share===partner.share)))return false
  if(audit!==undefined&&(!integer(audit,20,week)||listing!==undefined))return false
  if(listing!==undefined&&(!dict(listing)||!integer(listing.week,22,week)||!integer(listing.float,6,40)||listing.float%4!==2&&listing.float%4!==1||
    !integer(listing.issue,1)||!integer(listing.quote,1)||!integer(listing.mood,0,100)||!integer(listing.target,32)||
    !integer(listing.reviews)||!integer(listing.wins,0,listing.reviews)||!integer(listing.dividends)||![0,15,30].includes(listing.payout)))return false
  if(listing){
    if(listing.changed!==undefined&&!integer(listing.changed,listing.week+4,week))return false
    if(listing.founderPaid!==undefined&&(!Number.isFinite(listing.founderPaid)||listing.founderPaid<0||listing.founderPaid>listing.dividends))return false
    if(listing.buybacks!==undefined&&!integer(listing.buybacks))return false
  }
  const initial=backing.find(d=>d.share===partner?.share)?.cash??0
  if(!integer(raised,initial)||(!listing&&raised!==initial)||!integer(b.raised,0,raised)||!integer(b.investment)||
    !integer(b.receipts)||!integer(b.net,Number.MIN_SAFE_INTEGER))return false
  if(b.history.length>weeksKept||!b.history.every((r,i)=>closeOK(r)&&integer(r.week,1,week)&&(!i||b.history[i-1].week+1===r.week)))return false
  const last=b.history.at(-1)
  if(a?.corePaid!==undefined){
    const recent=b.history.filter(r=>r.week>32)
    const paid=recent.reduce((s,r)=>s+r.core,0)
    // The maximum surplus is two upgraded products, full reputation and maintenance.
    if(!integer(a.corePaid,paid,paid+32*Math.max(0,a.week-33-recent.length)))return false
  }
  if(last&&(last.week<week-1||(a||g.phase==='plan')&&last.week>=week))return false
  if(g.phase==='report'&&last?.week!==week)return false
  if(!equipmentHistory(b)||!validCalls(g,b)||!validDispatch(b)||!validSpots(g,b,week)||!validFab(g,b,week)||!benchmarkOK(b,week)||!fieldNotesOK(b,week))return false
  if(b.record!==undefined){
    const r=b.record
    if(!last||!dict(r)||!dict(r.stamps)||!integer(r.peakTeam)||!integer(r.bestWeek,1,last.week)||
      !integer(r.bestReceipts,0,b.receipts)||Object.keys(r.stamps).some(k=>!markIds.some(id=>id===k))||
      !Object.values(r.stamps).every(n=>integer(n,1,last.week)))return false
  }
  if(!validGoals(b)||a?.footprint!==undefined&&!validPortrait(a.footprint,a.delivery))return false
  const summary=a?.delivery
  if(summary!==undefined&&(!dict(summary)||!integer(summary.receipts,0,b.receipts)||!integer(summary.team)||
    !integer(summary.net,Number.MIN_SAFE_INTEGER)||summary.listed!==undefined&&(!integer(summary.listed,22,32)||summary.listed!==listing?.week)))return false
  return b.history.reduce((s,r)=>s+r.receipts,0)<=b.receipts
}
