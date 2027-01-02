import {CalendarDays,Moon,ArrowUpRight,MailOpen} from 'lucide-react'
import {cast,leads,profiles} from './model.ts'
import type {Lead} from './model.ts'
import {noteKeys,noteLock} from './management.ts'
import {visitFee} from './rules.ts'
import {pastSupper,supperLock} from './supper.ts'
import {invitePlan} from './invitePlan.ts'
import {useGame,useUI} from './ui.tsx'

export function TimeTogether({id}:{id:Lead}){
  const g=useGame(),{open}=useUI()
  const t=invitePlan(g,id),canMeet=!supperLock(g,id)
  const post=(p:Lead)=>open('post',leads.indexOf(p))
  return <section className="time-together" aria-label="本周的邀约与约定">
    <div className="time-lanes">
      <div><CalendarDays/><b>白天 · 半周 / {visitFee} 万</b><span>还剩 {2-g.plan.length} 格　{t.day}</span></div>
      <button onClick={()=>open('evenings')}><Moon/><b>夜晚 · {t.night}</b><span>短讯、街角、散场、灯会和两人计划共用一晚</span><ArrowUpRight/></button>
    </div>
    {!!t.promised.length&&<div className="time-names holds"><span>短讯约定 · 可免费改期</span>
      {t.promised.map(r=><button key={r.id} onClick={()=>post(r.id)}>{cast[r.id].name} · {r.missed?'错过，可重约':r.booked===g.week?'今晚':'第 '+r.booked+' 周'}</button>)}</div>}
    {t.free&&(!!t.street.length||!!t.available.length||canMeet)&&<div className="time-names">
      {!!t.available.length&&<><span>今晚可约 · 短讯</span>{t.available.map(p=><button key={p} aria-label={'读'+cast[p].name+'的短讯'} onClick={()=>post(p)}>{cast[p].name}</button>)}</>}
      {canMeet&&<button className="night-window" onClick={()=>open('supper')}>散场以后 · 约{cast[id].name}{pastSupper(g,id,0)?'看电影':'吃面'}<ArrowUpRight/></button>}
      {!!t.street.length&&<button className="night-window" onClick={()=>open('evenings')}>街角与灯会 · {t.street.length} 人可见<ArrowUpRight/></button>}
    </div>}
    {t.ongoing!==undefined&&<button className="duet-window" onClick={()=>open('duet')}>两人计划 · {t.ongoing||'今晚可一起做'}<ArrowUpRight/></button>}
    {t.last&&<p>第 {t.last.week} 周的回音　{t.echo}</p>}
  </section>
}

export function EmployeeThreads(){
  const g=useGame(),{open}=useUI()
  return <section className="staff-stories">
    <span><MailOpen/>员工故事<small>来信、街角与灯会 · 无恋爱分支</small></span>
    {(['du','su'] as const).map(id=><button key={id} onClick={()=>open('mail',noteKeys.indexOf(id))}>
      <b>{profiles[id].name}</b>{noteLock(g,id)||'有新来信'}<ArrowUpRight/>
    </button>)}
  </section>
}
