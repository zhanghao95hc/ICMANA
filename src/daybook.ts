import {caseEcho,deskCases,findCase,postCaseMail,validField} from './deskCases.ts'
import {storySeed} from './model.ts'
import { selectSerial, seriesPages, seriesSlots, validSerial } from './series.ts'
import { friendScenes } from './sideStories.ts'
import { byNote, vignettes } from './breakroom.ts'
import type { Change, Milestone, Vignette } from './breakroom.ts'
import { certified, townName } from './enterprise.ts'
import { effectsText, isFounder, leads, profiles, signed } from './model.ts'
import type { Game, Town } from './model.ts'
import { applyEffect, availablePlan, designReady, estimates, forecastCash, limited, preview, tapeCost } from './rules.ts'
import { stateOf, stationedAt, workplace } from './workplace.ts'

type Decision={option:0|1,change:Change}
export type Page={week:number,stage:Milestone,id:string,town:Town,field?:import('./deskCases.ts').FieldCase,asFriends?:true,decision?:Decision}
export type Daybook={seed:number,pages:Page[]}

export function milestone(g:Game):Milestone{
  if(g.week===1)return 'opening'
  if(g.week>22)return 'coast'
  if(g.week>12)return certified(g)?'rail':'test'
  if(g.tapeWeek)return 'first'
  if(g.week>10)return 'rights'
  if(g.week>8)return 'retry'
  return designReady(g)?'shuttle':'research'
}
export const pageAt=(g:Game,week=g.week)=>g.daybook?.pages.find(p=>p.week===week)
export const noteFor=(p:Page)=>deskCases.get(p.id)??(p.asFriends?friendScenes:byNote).get(p.id)!
// An employee's posting is used for availability. A trip can take place in
// a different city, so the branch is not always part of the address.
export function noteLocation(p:Page){
  const n=noteFor(p)
  return n.serial||/^(临津|栖川|折青)/.test(n.place)?n.place:townName[p.town]+' · '+n.place
}
export const pageKey=(g:Game,p:Page)=>[g.daybook?.seed,p.week,p.id+(p.asFriends?'-friends':'')].join('/')
export function echoAt(g:Game,week=g.week){
  const p=pageAt(g,week-2)
  if(!p?.decision||week>g.week)return
  const text=p.field?caseEcho(p):noteFor(p).replies[p.decision.option].echo
  if(text)return {page:p,text}
}

// One roll per Monday, never during render, planning, a story return, or load.
// Key each draw by purpose so changing a weight does not move the rest days.
function roll(seed:number,k:number){
  let n=seed+Math.imul(k,0x9e3779b9)|0
  n=Math.imul(n^(n>>>16),0x21f0aaad)
  n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function quiet(week:number,seed:number){
  // Leave the transfers, signatures and finale to the authored story.
  return [4,8,12,13,22,23,32].includes(week)||[16,19,26,29].some(n=>week===n+Number(roll(seed,100+n)<.5))
}
// A chosen opening can return once during the islands project. It uses one
// regular slot, never adds a prompt and cannot appear before its first page.
function continuation(book:Daybook){
  const first=book.pages[0]
  if(first?.week!==1||!first.decision)return
  const note=vignettes.find(n=>n.follows?.id===first.id&&n.follows?.option===first.decision!.option)
  if(!note)return
  const weeks=[25,26,27,28,29,30].filter(w=>!quiet(w,book.seed))
  return {week:weeks[Math.floor(roll(book.seed,317)*weeks.length)],note}
}
// A returning 3.9 save may first see a series at the island handover.
// Keep its middle entry off the old opening callback and the quiet weeks.
function lateSlot(book:Daybook){
  const avoid=continuation(book)?.week
  return [28,27,30,29].find(w=>w!==avoid&&!quiet(w,book.seed))!
}
export function storyProgress(g:Game,p:Page){
  const part=noteFor(p).serial
  if(!g.daybook||!part)return
  const pages=seriesPages(g,part.person)
  const last=pages.at(-1)!
  const weeks=seriesSlots(pages[0].week,lateSlot(g.daybook))!
  const next=weeks[pages.length]
  const complete=pages.length===3&&!!last.decision
  const pending=!last.decision&&!unavailable(g,last)
  const ended=!pending&&(!last.decision||next<=g.week||g.phase==='end'||!!g.growth?.after)
  const hint=complete?(g.phase==='end'||g.growth?.after?'故事已写完，随时可以重读。':'故事已写完，顺利归航时再听一听。'):pending?'本周回应后继续，略过就停在这页。':
    ended?'故事停在这一页，你仍可以随时重读。':'第 '+next+' 周，若对方仍在职，会有下文。'
  return {part,pages,weeks,complete,pending,ended,hint}
}
export function connectedPage(g:Game,p:Page){
  const origin=noteFor(p).follows
  if(origin)return pageAt(g,1)
  if(p.week===1&&p.decision)return g.daybook?.pages.find(later=>noteFor(later).follows?.id===p.id)
}
function chooseNote(g:Game,book:Daybook,stage:Milestone){
  const later=stage==='coast'?continuation(book):undefined
  if(later?.week===g.week)return later.note
  const serial=selectSerial(g,book,lateSlot(book),roll(book.seed,761+g.week))
  if(serial)return serial
  const prior=book.pages.at(-1)
  const recent=prior&&prior.week+2>=g.week?noteFor(prior):undefined
  const local=book.pages.slice(-2).some(p=>!isFounder(noteFor(p).by)||p.town==='river')
  const seen=new Set(book.pages.map(p=>p.id))
  const pool:{note:Vignette,weight:number}[]=[]
  let total=0
  for(const note of vignettes){
    if(note.serial||note.follows||seen.has(note.id)||!note.during.includes(stage)||!stationedAt(g.company,note.by))continue
    if(note.requires&&!note.requires(g))continue
    // Narrow windows and real shop-floor situations should be visible even
    // when the company has hired the whole team. Never repeat an exact page.
    const featured=!isFounder(note.by)||note.from==='river'
    const urgent=note.id==='credit'||note.id==='rest'||note.id==='black'||note.id==='floating'
    const seasonal=note.id==='storm'||note.id==='rainmap'||note.id==='fog'
    const specialty=note.during.length<=2
    let w=specialty?7:2
    if(note.requires)w+=specialty?6:3
    if(featured)w*=local?.45:2.8
    // Prioritize a brief visit by an on-site specialist and receipts while
    // the related production line is still on this week's board.
    if(!isFounder(note.by)&&note.during.length===1)w*=3
    if(['quay-invoice','quay-left','quay-stamp'].includes(note.id))w*=4
    if(urgent||seasonal)w*=6
    if(note.id.startsWith('late-return-'))w*=9
    if(recent?.by===note.by||later?.week===g.week+1&&later.note.by===note.by)w*=.08
    if(recent?.sketch===note.sketch)w*=.48
    // Do not drown project events in the general pool.
    if(!specialty&&prior&&noteFor(prior).during.length>2)w*=.18
    if(note.room||note.tool||['late-plan','late-raincheck','late-voice'].includes(note.id))w*=6
    total+=w
    pool.push({note,weight:total})
  }
  const draw=roll(book.seed,g.week)*total
  return pool.find(v=>draw<v.weight)?.note
}
export function openDaybook(g:Game){
  if(g.phase!=='plan'||g.growth?.after)return
  // An old campaign first joins at a clean planning boundary. The same old
  // file produces the same continuation, including after rewinding the week.
  const book=g.daybook??={seed:storySeed(g),pages:[]}
  postCaseMail(g,book)
  if(quiet(g.week,book.seed)||book.pages.at(-1)?.week===g.week)return
  const stage=milestone(g),ordinary=chooseNote(g,book,stage)
  const special=ordinary?.serial||ordinary?.follows?undefined:findCase(g,book)
  const note=special?.note??ordinary
  if(!note)return
  const page:Page={week:g.week,stage,id:note.id,town:note.from??stationedAt(g.company,note.by)!}
  if(special)page.field=special.field
  if(note.serial?.step===3&&g.partner!==note.by)page.asFriends=true
  book.pages.push(page)
}
export function unavailable(g:Game,page:Page){
  if(page.decision)return '已回应'
  if(page.week!==g.week||g.phase!=='plan'||g.growth?.after)return '已翻篇'
  const note=noteFor(page),post=stationedAt(g.company,note.by)
  if(!post)return profiles[note.by].name+'已离职'
  if(!note.from&&page.town!==post)return profiles[note.by].name+'已调往另一座城市'
  if(note.requires&&!note.requires(g))return '现场情况已变化，这件事不用再处理'
  return ''
}
export function changeText(page:Page,change:Change){
  const mood=change.mood?profiles[noteFor(page).by].name+'心情'+signed(change.mood):''
  const bonds=leads.flatMap(id=>change.bonds?.[id]?[profiles[id].name+'好感'+signed(change.bonds[id]!)]:[])
  const prepare=change.firstYield?'流片时良率 +'+change.firstYield+'%':change.firstOrders?'流片时订单 +'+change.firstOrders+' 批':''
  return [effectsText({...change,bonds:undefined}),prepare,...bonds,mood].filter(Boolean).join('  ·  ')||'只留下一段对话'
}
export function noteLine(page:Page){
  const note=noteFor(page),d=page.decision!
  return '工位之间 · '+note.title+'　'+note.replies[d.option].label+'　'+changeText(page,d.change)
}
function applyChange(g:Game,note:Vignette,change:Change){
  applyEffect(g,change)
  if(change.mood){
    const office=g.company.workplace=workplace(g.company)
    office.mood[note.by]=stateOf(g.company,note.by)+change.mood
  }
}
export function noteQuote(g:Game,p:Page,option:0|1){
  const note=noteFor(p),selected=note.replies[option]
  const {mood,firstYield,firstOrders,...base}=selected.change
  const change:Change=limited(g,base)
  if(firstYield)change.firstYield=firstYield
  if(firstOrders)change.firstOrders=firstOrders
  if(mood)change.mood=Math.min(mood,100-stateOf(g.company,note.by))
  const cost=Math.max(0,-(change.cash??0))
  let reason=unavailable(g,p)
  const after={...g,company:structuredClone(g.company),bond:{...g.bond}}
  applyChange(after,note,change)
  const first=firstYield||firstOrders?estimates(preview(after),false,change):undefined
  const balance=forecastCash(after).amount
  const reserve=!g.tapeWeek&&g.week<=10?tapeCost(g):0
  if(!reason){
    if(cost&&!effectsText({...change,cash:0})&&!change.mood&&!first)reason='收益已达上限，无需花钱'
    else if(g.cash<cost&&cost)reason='可用资金不足'
    else if(availablePlan(after).length!==g.plan.length)reason='与已排日程冲突，请先调整日程'
    else if(cost&&balance<0)reason='要给本周固定开支留钱'
    else if(cost&&balance<reserve)reason='先留出标准流片款 '+reserve+' 万'
  }
  return {reason,cost,change,balance,cash:after.cash,reserve,first}
}
// The command takes only a stable page key and an option. Neither UI quotes
// nor imported deltas are executed as commands. Repeated clicks are no-ops.
export function answerNote(g:Game,key:string,option:number):Game{
  const page=pageAt(g)
  if(!page||key!==pageKey(g,page)||option!==0&&option!==1||unavailable(g,page))return g
  const q=noteQuote(g,page,option)
  if(q.reason)return g
  const out=structuredClone(g),p=pageAt(out)!
  applyChange(out,noteFor(p),q.change)
  p.decision={option,change:q.change}
  out.entries.push(noteLine(p))
  return out
}

function validChange(actual:unknown,base:Change|NonNullable<Change['bonds']>){
  if(!actual||typeof actual!=='object'||Array.isArray(actual))return false
  if(Object.keys(actual).length!==Object.keys(base).length)return false
  for(const [key,limit] of Object.entries(base)){
    if(!Object.hasOwn(actual,key))return false
    const v=(actual as Record<string,unknown>)[key]
    if(typeof limit==='object'){
      if(!validChange(v,limit))return false
    }else if(typeof v!=='number'||!Number.isInteger(v)||(key==='cash'||key==='firstYield'||key==='firstOrders'?v!==limit:v<0||v>limit))return false
  }
  return true
}
function stageAt(g:Game,p:Page){
  const w=p.week
  if(w===1)return p.stage==='opening'
  if(w>22)return p.stage==='coast'
  if(w>12)return p.stage==='test'||p.stage==='rail'
  if(g.tapeWeek&&g.tapeWeek<w)return p.stage==='first'
  if(w>10)return p.stage==='rights'
  if(w>8)return p.stage==='retry'
  return p.stage==='research'||p.stage==='shuttle'
}
export function validDaybook(g:Game){
  const book=g.daybook
  const mark=(line:string)=>line.startsWith('工位之间 · ')
  if(book===undefined)return !g.entries.some(mark)&&!g.reports.some(r=>r.entries.some(mark))
  if(!book||!Number.isInteger(book.seed)||book.seed<0||book.seed>0xffffffff||
    !Array.isArray(book.pages)||book.pages.length>32)return false
  const used=new Set<string>(),answered=new Set<number>()
  let last=0
  for(const p of book.pages){
    if(!p||!Number.isInteger(p.week)||p.week<=last||p.week>g.week||
      (p.town!=='bay'&&p.town!=='river')||used.has(p.id)||!stageAt(g,p))return false
    const note=noteFor(p)
    if(!note||!validField(p,g)||!note.during.includes(p.stage)||quiet(p.week,book.seed))return false
    if(p.asFriends!==undefined&&(p.asFriends!==true||note.serial?.step!==3))return false
    if(note.serial&&(!validSerial(book,p,lateSlot(book))||note.serial.step===3&&!p.asFriends&&g.partner!==note.by))return false
    if(note.follows||p.week>=25&&p.week<=30){
      const later=continuation(book)
      if((later?.week===p.week||note.follows)&&(later?.note!==note||later.week!==p.week))return false
    }
    if((note.from||isFounder(note.by))&&p.town!==(note.from??'bay'))return false
    used.add(p.id)
    last=p.week
    if(p.decision===undefined)continue
    const d=p.decision
    if(!d||d.option!==0&&d.option!==1||!validChange(d.change,note.replies[d.option].change))return false
    const entries=p.week===g.week?g.entries:g.reports.find(r=>r.week===p.week)?.entries
    if(!entries?.includes(noteLine(p)))return false
    answered.add(p.week)
  }
  const matches=(entries:string[],week:number)=>entries.filter(mark).length===Number(answered.has(week))
  return matches(g.entries,g.week)&&g.reports.every(r=>matches(r.entries,r.week))
}
export function matchesDaybook(g:Game,start:Game){
  const a=g.daybook,b=start.daybook
  if(!a||!b)return a===b
  if(a.seed!==b.seed||a.pages.length!==b.pages.length)return false
  return a.pages.every((p,i)=>{
    const q=b.pages[i]
    return p.week===q.week&&p.id===q.id&&p.town===q.town&&p.stage===q.stage&&p.asFriends===q.asFriends&&JSON.stringify(p.field)===JSON.stringify(q.field)&&
      (p.week===g.week?!q.decision:(!p.decision&&!q.decision||!!p.decision&&!!q.decision&&p.decision.option===q.decision.option&&noteLine(p)===noteLine(q)))
  })
}
