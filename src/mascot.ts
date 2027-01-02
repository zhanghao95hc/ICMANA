import type {Advice} from './coach.ts'
import type {Guide} from './guidance.ts'
import type {Game} from './model.ts'
import {contracts,has} from './model.ts'
import {certified,deliveryGoal} from './enterprise.ts'
import {targetMet} from './coast.ts'
import {achieved} from './mandates.ts'

// Poses are derived from what is actually on screen. No animation state is
// persisted, and showing a preview never calls the weekly planner.
export const motions={
  idle:['待机','我在。需要帮忙，点一下我就好。'],
  wave:['招手','初次见面，我是小芯！第一周我们一起排。'],
  point:['指路','看这边，点「带我去」就能找到这一步。'],
  teach:['讲解','看这条线。先看目标，再看还差多少。'],
  think:['试算','让我算算，换一下顺序，周末能多交几批？'],
  alert:['提醒','先停一下，看看账上还剩多少，哪天要交货。'],
  nod:['确认','两格都排好了。推进前，还能再改。'],
  heart:['比心','留个晚上给想见的人吧。'],
  cheer:['庆祝','做到了！这一刻值得记下来。']
} as const
export type Motion=keyof typeof motions
export const motionIds=Object.keys(motions) as Motion[]

const alerts=new Set(['lowCash','cashReset','choiceRisk','credit','close','retry','clientDue','orderShort',
  'finalSites','siteLock','shortClips','futureCash','teamGap'])
const warm=new Set(['moments','post','fair','serial'])

// A two-slot plan or a forecast is not a receipt. Only celebrate a
// milestone after settlement, using the actual contract and company ledger.
function settled(g:Game):Motion{
  if(g.cash<0||has(g,'closed'))return 'alert'
  if(g.week===g.tapeWeek&&g.week<=10)return 'cheer'
  if(g.week===12){
    const c=contracts[g.route]
    const pass=g.tapeWeek?g.shipped>=c.goal&&g.yield>=c.yieldGoal:
      has(g,'ip')&&Math.min(g.design,g.layout,g.verify)>=65
    return pass?'cheer':'teach'
  }
  if(g.week===22)return certified(g)&&g.shipped>=deliveryGoal(g)?'cheer':'teach'
  if(g.week===32)return targetMet(g)?'cheer':'teach'
  return 'teach'
}

export function motionFor(g:Game|null,a:Advice,plan?:Guide['plan']):Motion{
  const id=a.id.replace(/^page-/,'')
  if(alerts.has(id)||plan?.cashRisk||plan?.saving||plan?.missed||
    id.startsWith('signCash')||id.startsWith('futureGoal-')&&a.notice==='milestones')return 'alert'
  if(id==='hello'||id==='firstSlot'||id==='start'||id==='continue')return 'wave'
  if(id==='futureLetter'){
    const last=g?.growth?.after?.goals?.archive.at(-1)
    return last&&achieved(last)?'cheer':'heart'
  }
  if(warm.has(a.topic))return 'heart'
  if(a.id.startsWith('page-'))return id==='draftB'||id==='compare'?'think':'teach'
  if(g?.phase==='report')return settled(g)
  if(a.advance)return 'nod'
  if(plan?.changesBooked||a.topic==='draft'||id==='compare'||id==='tapeSign'||id==='licenseChoice')return 'think'
  if(a.action||a.site||a.tune||a.mode||a.reserve!==undefined||a.link&&g?.phase==='plan')return 'point'
  return 'teach'
}
