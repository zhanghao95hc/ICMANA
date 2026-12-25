import { campaignWeeks, isNewcomer, leads } from './model.ts'
import type { Game, Lead } from './model.ts'
import { onBoard } from './enterprise.ts'
import { calibrated } from './sampleCalibration.ts'
import { scheduleLabel } from './rules.ts'
import { designs, sampleAt, trialEntry } from './trials.ts'

export function validTrials(g:Game){
  const t=g.trials
  if(t===undefined)return true
  if(!t||typeof t!=='object'||Array.isArray(t)||!t.records||typeof t.records!=='object'||Array.isArray(t.records))return false
  const ids=Object.keys(t.records) as Lead[]
  if(!ids.length||!ids.every(id=>leads.includes(id)))return false
  if(t.active!==undefined&&(!ids.includes(t.active)||t.records[t.active]?.done||!onBoard(g,t.active)))return false
  const weeks=new Set<number>()
  const record=(week:number)=>g.reports.find(r=>r.week===week)
  let opened=0
  for(const id of ids){
    const s=t.records[id]
    if(!s||s.path!=='send'&&s.path!=='keep'||!Number.isInteger(s.start)||s.start<1||s.start>Math.min(g.week,campaignWeeks-1))return false
    if(s.done!==undefined&&!s.first||s.partner!==undefined&&(!s.done||s.partner!==true||g.partner!==id))return false
    if(s.proof!==undefined&&(!s.proof||!Number.isInteger(s.proof.week)||s.proof.week<s.start||
      s.proof.week>(s.done?.week??g.week)||!calibrated(id,s.proof.value)))return false
    if(isNewcomer(id)&&!onBoard(g,id)&&!g.company.alumni[id])return false
    const entries=s.start===g.week?g.entries:record(s.start)?.entries
    if(!entries?.includes(trialEntry(id)))return false
    if(s.start===g.week)opened++
    for(const i of [0,1] as const){
      const step=i===0?s.first:s.done
      if(step===undefined)continue
      const earliest=i===0?s.start:s.first!.week+1
      if(!step||!Number.isInteger(step.week)||step.week<earliest||step.week>g.week||(!i&&step.week>=campaignWeeks)||weeks.has(step.week)||
        !designs[id].rounds[i].actions.includes(step.by))return false
      // A completed step needs a matching half-week, either in the archive
      // or in a Friday in progress, after accounts and before the recap.
      const friday=step.week===g.week&&g.phase==='read'&&g.queue.some(j=>j.kind==='recap')&&!g.queue.some(j=>j.kind==='accounts')
      if(step.week===g.week&&g.phase==='plan')return false
      const actions=friday?g.plan.map(scheduleLabel):record(step.week)?.actions
      if(!actions?.includes(scheduleLabel({id:step.by,person:id})))return false
      weeks.add(step.week)
    }
  }
  return opened<=g.company.spent
}

// Only this week's work may disappear when a user restores Monday.
// Destination or active partner may have changed on an unfinished piece.
export function matchesTrials(g:Game,monday:Game){
  for(const id of leads){
    const old=sampleAt(monday,id),now=sampleAt(g,id)
    if(!old){if(now&&now.start!==g.week)return false;continue}
    if(!now||old.start!==now.start||old.start>=g.week)return false
    if(old.done&&(now.path!==old.path||now.partner!==old.partner))return false
    if(old.proof?old.proof.week!==now.proof?.week||old.proof.value!==now.proof?.value:
      now.proof&&(old.done||now.proof.week!==g.week))return false
    for(const key of ['first','done'] as const){
      const step=old[key],result=now[key]
      if(step?step.week!==result?.week||step.by!==result?.by:result&&result.week!==g.week)return false
    }
  }
  return true
}
