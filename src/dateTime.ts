import type { Game, Lead } from './model.ts'

export type Either=0|1
export type Invitation={id:Lead,part:number,sent:number,reply:Either,booked?:number}
export type Visit=Omit<Invitation,'booked'>&{week:number,answer:Either,found:number,pair:boolean}
export type Datebook={open:Invitation[],visits:Visit[],pin?:number}

export const reserved=(g:Game,w=g.week)=>g.dates?.open.find(row=>row.booked===w)
export const visited=(g:Game,w=g.week)=>g.dates?.visits.find(row=>row.week===w)
export const withHer=(g:Game,id:Lead)=>g.dates?.visits.filter(row=>row.id===id)??[]
export const onDisplay=(g:Game)=>g.dates?.pin?visited(g,g.dates.pin):g.dates?.visits.at(-1)
// Layer targets 0…5 open a conversation. Negative targets open a saved
// photograph, from the office lamp or a particular week in the calendar.
export const frameTarget=-1
export const nightTarget=(week:number)=>frameTarget-week
export const targetVisit=(g:Game,target?:number)=>target===undefined||target>=0?undefined:
  target===frameTarget?onDisplay(g):visited(g,frameTarget-target)
export const threadOf=(g:Game,id:Lead)=>g.dates?.open.find(row=>row.id===id)
