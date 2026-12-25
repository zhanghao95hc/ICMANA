import { campaignWeeks } from './model.ts'
import type { Game } from './model.ts'

export const maxNoteLength=48
const weekOK=(n:number)=>Number.isInteger(n)&&n>=1&&n<=campaignWeeks
const plain=(s:unknown):s is string=>typeof s==='string'&&s.length<=maxNoteLength&&!/[\u0000-\u001f\u007f]/.test(s)
export function validReminders(value:unknown){
  if(value===undefined)return true
  if(!value||typeof value!=='object'||Array.isArray(value))return false
  return Object.entries(value).every(([w,s])=>weekOK(Number(w))&&w===String(Number(w))&&plain(s)&&s.trim()===s&&s.length>0)
}

// A note is just text in this campaign. It never queues or spends an action.
export function rememberWeek(g:Game,week:number,note:string):Game{
  if(g.phase!=='plan'||!weekOK(week)||week<g.week||!plain(note))return g
  const value=note.trim()
  if(value===(g.reminders?.[week]??''))return g
  const reminders={...g.reminders}
  if(value)reminders[week]=value
  else delete reminders[week]
  const next:Game={...g,reminders}
  if(!Object.keys(reminders).length)delete next.reminders
  return next
}
