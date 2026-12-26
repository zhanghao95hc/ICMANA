import type {Daybook,Page} from './daybook.ts'
import type {Game,Lead,World} from './model.ts'
import {leads} from './model.ts'
import {byNote} from './breakroom.ts'
import {afterFerry,sceneId,serialNames} from './sideStories.ts'
import {stationedAt} from './workplace.ts'

// Reserved weeks consume an ordinary note. Missed replies end a thread;
// colleagues who have left are never substituted by a different character.
// An older save which missed both openings can pick up its first thread later.
export function seriesSlots(first:number,late:number){
  switch(first){
    case 9:case 10:return [first,18,24]
    case 14:case 15:return [first,21,31]
    case 18:return [18,24,31]
    case 24:return [24,late,31]
  }
}
const chapter=(page:Page)=>byNote.get(page.id)?.serial
export function seriesPages(g:Game,id:Lead){
  return g.daybook?.pages.filter(p=>chapter(p)?.person===id)??[]
}
const locations:Record<Lead,World>={shen:'homeward',xia:'lanterns',xu:'city',lin:'crossing',chi:'beacon',tao:'premiere'}
export function seriesOutro(g:Game,id:Lead){
  const last=seriesPages(g,id).at(-1)
  if(!last?.decision)return
  const part=chapter(last)!
  if(part.step!==3||part.route===undefined)return
  const i=last.decision.option?2:last.asFriends?0:1
  return {art:locations[id],place:'后来 · '+serialNames[id],text:afterFerry[id][part.route][i]}
}
export function serialAt(book:Daybook,week:number,late:number){
  const threads=book.pages.filter(p=>p&&p.week<week&&chapter(p))
  const starts=threads.filter(p=>chapter(p)!.step===1)
  for(const first of starts){
    const plan=seriesSlots(first.week,late)
    if(!plan)continue
    const i=plan.indexOf(week)
    if(i<=0)continue
    const id=chapter(first)!.person
    const prior=threads.find(p=>p.week===plan[i-1]&&chapter(p)!.person===id)
    if(!prior?.decision)return
    return {kind:'turn',id,next:sceneId(id,i+1,prior.decision.option)} as const
  }
  // Give the first project all of its preparation weeks. Stagger the
  // openings so a single manufacturing or test week is never crowded out.
  const first=9+((book.seed>>>5)&1),second=14+((book.seed>>>16)&1)
  if(week===first||week===second||!starts.length&&[18,24].includes(week)){
    return {kind:'start',seen:starts.map(p=>chapter(p)!.person)} as const
  }
}
export function selectSerial(g:Game,book:Daybook,late:number,roll:number){
  const v=serialAt(book,g.week,late)
  if(!v)return
  if(v.kind==='turn')return stationedAt(g.company,v.id)?byNote.get(v.next):undefined
  const last=book.pages.at(-1)
  const previous=last&&byNote.get(last.id)?.by
  const pool=leads.filter(id=>!v.seen.includes(id)&&stationedAt(g.company,id))
  const weight=(id:Lead)=>(id===previous ? .1 : 1)*(id==='chi'||id==='tao'?3:1)*
    (1+Math.min(1.2,g.bond[id]/70)+Number(id===g.partner))
  let draw=roll*pool.reduce((n,id)=>n+weight(id),0)
  for(const id of pool){
    draw-=weight(id)
    if(draw<0)return byNote.get(sceneId(id,1))
  }
}
export function validSerial(book:Daybook,p:Page,late:number){
  const part=chapter(p)
  if(!part)return true
  const v=serialAt(book,p.week,late)
  return v?.kind==='start'?part.step===1&&!v.seen.includes(part.person):v?.kind==='turn'&&v.next===p.id
}
