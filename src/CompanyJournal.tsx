import { BookOpen, Check, ChevronLeft, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { Face } from './ui.tsx'
import { useFirm, money, change, tone, Panorama, Value } from './firmUI.tsx'
import { markIds, stories } from './highlights.ts'
import type { Mark } from './highlights.ts'
import { profiles } from './model.ts'

export function JournalLink(){
  const {b,go}=useFirm()
  const n=b.record?Object.keys(b.record.stamps).length:0
  return <button className="v-journal-link" onClick={()=>go('journal')}><BookOpen/>公司大事记　{n} / {markIds.length}</button>
}
export function CompanyJournal(){
  const {b,go,mark,editable}=useFirm()
  const marks=b.record?.stamps??{}
  const unlocked=markIds.filter(k=>marks[k]).sort((a,b)=>marks[b]!-marks[a]!)
  const [selected,choose]=useState<Mark>(mark??unlocked[0]??'sale')
  const s=stories[selected],speaker=profiles[s.speaker]
  const peak=b.record?.bestReceipts
  return <div className="v-column">
    <div className="v-title"><button className="v-link" onClick={()=>go(editable?'overview':'sales')}><ChevronLeft/>{editable?'返回总览':'返回市场反馈'}</button><small>每周结算时记录，保留首次达成的周次</small></div>
    <Panorama art={b.capital.listing?'bell':'campus'}>
      <div className="v-scene-label">弦光微电　/　{unlocked.length} 份短笺</div>
      <h3>公司大事记</h3>
      <div className="v-stats">
        <Value caption="自研累计营收">{money(b.receipts)}</Value>
        <Value caption="累计经营净额" highlight={tone(b.net)}>{change(b.net)} 万</Value>
        <Value caption="部门人数峰值">{b.record?.peakTeam??0} 人</Value>
        <Value caption={peak?'周营收纪录 · 第 '+b.record?.bestWeek+' 周':'周营收纪录'}>{peak?money(peak):'—'}</Value>
      </div>
    </Panorama>
    <div className="v-almanac">
      <div className="v-pages" role="group" aria-label="经营纪念">
        {[...unlocked,...markIds.filter(k=>!marks[k])].map(k=>{
          const week=marks[k]
          return <button key={k} aria-pressed={selected===k} onClick={event=>{
            choose(k)
            const page=event.currentTarget.closest('.v-almanac')
            if(page&&page.clientWidth<740)page.querySelector('.v-letter')?.scrollIntoView({block:'nearest'})
          }}>
            {week?<Check/>:<LockKeyhole/>}<span>{stories[k].name}</span><small>{week?'第 '+week+' 周':'待收录'}</small>
          </button>
        })}
      </div>
      <section className="v-letter v-block" aria-live="polite">
        <div className="v-title"><small>{marks[selected]?'第 '+marks[selected]+' 周':'收录条件'}</small><BookOpen/></div>
        <h3>{s.name}</h3>
        <small>{s.goal}</small>
        {marks[selected]?<>
          <p>{s.note}</p>
          <div className="v-row"><Face id={s.speaker}/><div><strong>{speaker.name}</strong><small>{speaker.role}</small></div></div>
        </>:<p>这一页还空着。达到上面的条件后，{speaker.name}会在周末捎来一张短笺。</p>}
      </section>
    </div>
  </div>
}
