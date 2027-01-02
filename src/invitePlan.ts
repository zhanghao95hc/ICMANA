import {cast,leads,profiles,featured} from './model.ts'
import type {Game,Lead} from './model.ts'
import {nightLock,nightTaken} from './lantern.ts'
import {reserved} from './dateTime.ts'
import {nextLetter} from './dates.ts'
import {letters,morningAfter} from './letters.ts'
import {duetLock} from './duet.ts'
import {reason} from './rules.ts'

export function invitePlan(g:Game,id:Lead){
  const hold=reserved(g),used=nightTaken(g)
  const available=leads.filter(person=>{
    const thread=nextLetter(g,person)
    return !thread.locked&&(!thread.open?.booked||thread.open.booked<=g.week)
  })
  const street=featured.filter(person=>!nightLock(g,person,'after')||!nightLock(g,person,'festival'))
  const promised=(g.dates?.open??[]).filter(t=>t.booked!==undefined)
    .map(t=>({id:t.id,booked:t.booked!,missed:t.booked!<g.week})).sort((a,b)=>a.booked-b.booked)
  const {last}=nextLetter(g,id)
  const selected=g.plan.filter(a=>a.id==='visit'&&a.person===id)
  const day=selected.length?'已为'+cast[id].name+'留出半周':reason(g,{id:'visit',person:id})||'可以发出邀约'
  const night=used?'已和'+profiles[used.id].name+'见面':hold?'已约'+cast[hold.id].name:'今晚有空'
  const ongoing=g.partner===id?duetLock(g):undefined
  const echo=last?(last.week===g.week&&g.phase!=='end'?letters[id].nights[last.part].answers[last.answer][1]:morningAfter(last)):''
  return {promised,day,night,free:!hold&&!used,available,street,last,echo,ongoing}
}
