import {campaignWeeks,cast,leads,pct,signed} from './model.ts'
import type {Game,Lead} from './model.ts'
import {onBoard} from './enterprise.ts'
import {nightTaken} from './lantern.ts'
import {workplace} from './workplace.ts'
import {reserved,threadOf,withHer} from './dateTime.ts'
import type {Either,Invitation,Visit} from './dateTime.ts'

// Invitations are derived from stable history. Merely opening the inbox never
// writes a save, spends a night, or rolls a different sender on reload.
export const postmarks=[2,5,9,16,23] as const
export const lettersPerPerson=postmarks.length
const binary=(v:number):v is Either=>v===0||v===1
const during=(n:number,min:number,max:number)=>Number.isInteger(n)&&min<=n&&n<=max
export function nextLetter(g:Game,id:Lead){
  const visits=withHer(g,id),part=visits.length
  const last=visits.at(-1)
  const first=leads[(g.daybook?.seed??0)%4]
  const begin=id===first||g.meetings[id]||g.bond[id]>=20||g.evenings?.some(e=>e.id===id)?2:3+((leads.indexOf(id)+leads.indexOf(first))%3)
  const week=Math.max(last?last.week+2:begin,postmarks[part]??Infinity)
  const open=threadOf(g,id)
  const locked=part===lettersPerPerson?'五晚已齐':
    g.phase==='end'?'本季已结束':open?'':week>campaignWeeks?'本季已收信':
    !onBoard(g,id)&&g.partner!==id?'先在办公室招募':
    g.week<week?'第 '+week+' 周来信':
    part===1&&!g.meetings[id]&&g.bond[id]<24?'私人邀约 1 次或亲密 24':
    part>=2&&g.meetings[id]<2&&g.bond[id]<38?'私人邀约 2 次或亲密 38':''
  return {id,part,last,week,open,locked}
}
export function inbox(g:Game){
  const rank=(id:Lead)=>{
    const {open,locked,last}=nextLetter(g,id)
    if(g.phase==='end')return last?.part===4?0:last?1:2
    return open?.booked===g.week?0:last?.week===g.week-1?1:
      open?.booked&&open.booked<g.week?2:open?3:!locked?4:last?5:6
  }
  return [...leads].sort((a,b)=>rank(a)-rank(b)||Number(b===g.partner)-Number(a===g.partner)||g.bond[b]-g.bond[a])
}
export function replyTo(g:Game,id:Lead,part:number,reply:Either):Game{
  if(g.phase!=='plan'||!leads.includes(id)||!binary(reply))return g
  const d=nextLetter(g,id)
  if(d.open||d.locked||d.part!==part)return g
  const n=structuredClone(g)
  const book=n.dates??={open:[],visits:[]}
  book.open.push({id,part,sent:g.week,reply})
  return n
}
export function timeConflict(g:Game,id:Lead,week:number){
  if(!during(week,g.week,campaignWeeks))return '超出本季'
  if(nightTaken(g,week))return '本周已赴约'
  const hold=reserved(g,week)
  if(hold&&hold.id!==id)return '已约'+cast[hold.id].name
  return ''
}
export function setEvening(g:Game,id:Lead,part:number,week?:number):Game{
  const row=threadOf(g,id)
  if(g.phase!=='plan'||!row||row.part!==part||row.booked===week||
    week!==undefined&&timeConflict(g,id,week))return g
  const n=structuredClone(g)
  const next=threadOf(n,id)!
  if(week===undefined)delete next.booked
  else next.booked=week
  return n
}
export function dateBlocked(g:Game,id:Lead,part:number){
  const row=threadOf(g,id)
  return g.phase!=='plan'?'回到工作室后赴约':!row||row.part!==part?'先回复她':
    row.booked&&row.booked>g.week?'已约第 '+row.booked+' 周，可改期':timeConflict(g,id,g.week)
}
export function visitEffect(g:Game,id:Lead,answer:Either,found:number){
  const before=workplace(g.company).mood[id]??65
  const bond=pct(g.bond[id]+(answer?1:3))-g.bond[id]
  const mood=pct(before+(answer?9:5)+(found===3?2:0))-before
  return {bond,mood,text:[bond?'亲密 '+signed(bond):'',mood?'心情 '+signed(mood):''].filter(Boolean).join(' · ')||'亲密与心情已满'}
}
// Choice and attendance are committed together. Reopening a scene, rebooking,
// and replaying a postcard cannot produce an additional reward.
export function keepDate(g:Game,id:Lead,part:number,answer:Either,found:number):Game{
  if(!binary(answer)||!during(found,0,3)||dateBlocked(g,id,part))return g
  const {sent,reply}=threadOf(g,id)!
  const n=structuredClone(g),book=n.dates!
  book.open=book.open.filter(row=>row.id!==id)
  book.visits.push({id,part,sent,reply,week:g.week,answer,found,pair:g.partner===id})
  const home=n.company.workplace=workplace(n.company)
  const e=visitEffect(g,id,answer,found)
  home.mood[id]=(home.mood[id]??65)+e.mood
  n.bond[id]+=e.bond
  n.entries.push('下班短讯 · '+cast[id].name+'　一起度过第 '+(part+1)+' 晚 · '+e.text)
  return n
}

// A frame in either office shows only the scenery. The conversation stays
// in the inbox. Unpinning returns to following the most recent evening.
export function pinNight(g:Game,week?:number):Game{
  if(g.phase!=='plan'||!g.dates||week===g.dates.pin||
    week!==undefined&&!g.dates.visits.some(v=>v.week===week))return g
  const n=structuredClone(g)
  if(week===undefined)delete n.dates!.pin
  else n.dates!.pin=week
  return n
}
export function validDates(g:Game){
  const b=g.dates
  if(b===undefined)return true
  if(!b||!Array.isArray(b.open)||!Array.isArray(b.visits)||b.open.length>leads.length||b.visits.length>campaignWeeks)return false
  const occupied=new Set([...(g.evenings??[]).map(e=>e.week),...g.duet?.weeks??[],...(g.suppers??[]).map(e=>e.week)])
  const previous=new Map<Lead,Visit>()
  const valid=(r:Invitation)=>{
    if(!r||!leads.includes(r.id)||!binary(r.reply))return false
    const prev=previous.get(r.id)
    return r.part===(prev?prev.part+1:0)&&r.part<lettersPerPerson&&
      during(r.sent,Math.max(postmarks[r.part],(prev?.week??0)+2),g.week)
  }
  let last=0
  for(const r of b.visits){
    if(!valid(r)||!binary(r.answer)||!during(r.found,0,3)||'booked' in r||typeof r.pair!=='boolean'||
      !during(r.week,Math.max(last+1,r.sent),g.week)||occupied.has(r.week)||
      r.pair&&(r.id!==g.partner||r.week<9)||!r.pair&&previous.get(r.id)?.pair)return false
    occupied.add(last=r.week)
    previous.set(r.id,r)
  }
  if(b.pin!==undefined&&!b.visits.some(v=>v.week===b.pin))return false
  const open=new Set<Lead>(),holds=new Set<number>()
  for(const r of b.open){
    if(!valid(r)||open.has(r.id)||'answer' in r||'week' in r)return false
    if(r.booked!==undefined){
      if(!during(r.booked,r.sent,campaignWeeks)||holds.has(r.booked)||occupied.has(r.booked))return false
      holds.add(r.booked)
    }
    open.add(r.id)
  }
  return true
}
const sameReply=(a:Invitation,b:Invitation)=>a.id===b.id&&a.part===b.part&&a.sent===b.sent&&a.reply===b.reply
export function matchesDates(g:Game,start:Game){
  const current=g.dates?.visits??[],initial=start.dates?.visits??[]
  if(current.length<initial.length||current.length>initial.length+1)return false
  if(!initial.every((a,i)=>{
    const b=current[i]
    return sameReply(a,b)&&a.week===b.week&&a.found===b.found&&a.answer===b.answer&&a.pair===b.pair
  }))return false
  const fresh=current.slice(initial.length)
  if(fresh.some(v=>v.week!==g.week||v.pair!==(start.partner===v.id)))return false
  const waiting=start.dates?.open??[],final=[...g.dates?.open??[],...fresh]
  return waiting.every(a=>final.some(b=>sameReply(a,b)))&&
    final.every(a=>a.sent===g.week||waiting.some(b=>sameReply(a,b)))
}
