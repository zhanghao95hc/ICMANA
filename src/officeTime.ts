import { pad } from './model.ts'
import type { Game } from './model.ts'

// A scene time, never real time. Planning changes the light and the hands
// on the wall clock without ticking a bill or advancing the simulation.
export function officeTime(g:Game,day:number){
  const start=[13*60,17*60,20*60,15*60,19*60,7*60,16*60][day]
  const minute=start+(g.week*7%12)*5+g.plan.length*15
  return {minute,label:pad(Math.floor(minute/60))+':'+pad(minute%60)}
}
export function milestoneClock(g:Game){
  const week=g.week
  const [label,target]=week>=23?['过境',32] as const:week>=13?['验收',22] as const:g.tapeWeek?['交付',12] as const:
    week>10?['归档',12] as const:week>8?['补投',10] as const:['流片',8] as const
  const left=target-week
  return {label,target,left,text:left?label+'前 '+left+' 周':'本周'+label}
}
