import { useLayoutEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, Check, ChevronRight, CirclePause, Flag, UsersRound } from 'lucide-react'
import { onBoard, remaining } from './enterprise.ts'
import { cast, leads, makeArt, pad } from './model.ts'
import type { Game, Lead } from './model.ts'
import { scheduleLabel } from './rules.ts'
import { chooseTrial, currentTrial, designs, pauseTrial, sampleAt, sampleAtWeek, stageOfSample, trialCount, trialLock, trialOptions, trialProgress, trialReply } from './trials.ts'
import type { Destination } from './trials.ts'
import { css, Face, Modal, useArt, useGame, useUI } from './ui.tsx'
import { TrialArt } from './TrialArt.tsx'
import { TrialLab } from './TrialLab.tsx'
import { benches } from './sampleCalibration.ts'

const forPerson=(g:Game,id:Lead)=>{
  const s=sampleAt(g,id)
  return s?.done?'已完成':!onBoard(g,id)?'待聘':currentTrial(g)===id?s?.first?'待完工':'首测中':s?'已暂搁':'提案'
}

function ChoiceRow({selected,pick,readOnly=false}:{selected:Lead,pick:(id:Lead)=>void,readOnly?:boolean}){
  const g=useGame()
  return <nav className="trial-people" aria-label="试作搭档">
    {leads.filter(k=>!readOnly||sampleAt(g,k)).map(k=>
      <button key={k} style={css({'--accent':cast[k].color})} aria-label={cast[k].name+'的试作'} aria-pressed={selected===k} onClick={()=>pick(k)}>
        <Face id={k}/><span><strong>{cast[k].name}</strong><small>{forPerson(g,k)}</small></span>
      </button>)}
  </nav>
}

function Specimen({id,until}:{id:Lead,until?:number}){
  const g=useGame(),src=useArt()
  const s=sampleAt(g,id),d=designs[id]
  return <aside className="trial-artboard">
    <div className="trial-shot">
      <img src={src(makeArt(id,s?.done&&(!until||s.done.week<=until)?'after':'work'))} alt={cast[id].name} style={{objectPosition:cast[id].focus+'% 15%'}}/>
      <div><small>{cast[id].role}</small><strong>{cast[id].name}</strong></div>
    </div>
    <div className="trial-sheet">
      <div className="trial-pins" aria-hidden="true"/>
      <TrialArt person={id}/>
      <small><span>弦光微电　 /　</span>{d.code}</small>
      <h3>{d.name}</h3>
      <p>{d.sketch}</p>
    </div>
  </aside>
}

function Postscript({id,until}:{id:Lead,until?:number}){
  const g=useGame(),s=sampleAt(g,id),d=designs[id]
  const first=s?.first&&(!until||s.first.week<=until)?s.first:null
  const done=s?.done&&(!until||s.done.week<=until)?s.done:null
  const reply=done&&done.week<(until??g.week)?trialReply(g,done.week+1):undefined
  return <div className="trial-letters">
    <section><small>第 {pad(s?.start??g.week)} 周 · {cast[id].name}的提案</small><p>{d.brief}</p></section>
    {s?.proof&&(!until||s.proof.week<=until)&&<section className="trial-stamp">
      <small><Activity/>第 {pad(s.proof.week)} 周 · {benches[id].name} {s.proof.value} {benches[id].unit}</small><p>{benches[id].reply}</p>
    </section>}
    {first&&<section><small>第 {pad(first.week)} 周 · {d.rounds[0].title}</small><p>{d.first}</p></section>}
    {done&&s&&<section className="trial-done"><small>第 {pad(done.week)} 周 · {s.path==='send'?'交给'+d.client:'留在办公室'}</small><p>{d[s.path]}</p>{s.partner&&<p>{d.together}</p>}</section>}
    {reply&&done&&<section><small>第 {pad(done.week+1)} 周 · {reply.from}的回音</small><p>{reply.note}</p></section>}
  </div>
}

function TrialWork({id,toDraft}:{id:Lead,toDraft:()=>void}){
  const g=useGame(),{play,toast,ask,open}=useUI()
  const sample=sampleAt(g,id),active=currentTrial(g),d=designs[id],info=cast[id]
  const [path,setPath]=useState<Destination>(sample?.path??'keep')
  const [testing,test]=useState(false)
  const button=useRef<HTMLButtonElement>(null)
  const resumeFocus=useRef(false)
  useLayoutEffect(()=>{
    if(!testing&&resumeFocus.current)button.current?.focus()
    resumeFocus.current=testing
  },[testing])
  const lock=trialLock(g,id)
  const switched=id===active&&path!==sample?.path
  const stage=stageOfSample(sample)
  const matches=trialProgress(g)?.id===id
  const recruited=onBoard(g,id)
  const start=()=>{
    const next=chooseTrial(g,id,path)
    if(next!==g){
      play(next)
      toast(!sample?'和'+info.name+'开工了 · 事务 −1':switched?'已更改试作去向':'继续做'+d.name)
    }
  }
  function confirm(){
    if(sample&&(!active||active===id)){start();return}
    const paused=active&&active!==id?'「'+designs[active].name+'」会暂时搁下，已完成的步骤保留。':''
    const result=path==='keep'?'留在办公室，士气最高 +'+d.spirit+'、亲密最高 +5。':'交给'+d.client+'，收款 '+d.cash+' 万，口碑与亲密各最多 +2。'
    ask({title:(sample?'继续':'开工')+' · '+d.name,body:paused+(sample?'恢复不花费事务。':'使用 1 次公司事务，余下 '+(remaining(g)-1)+' 次。每周随日程做一步。')+'成品将'+result+'完工前可改去向。',ok:sample?'继续试作':'确认开工',run:start})
  }
  return <div className="trial-main" style={css({'--accent':info.color})}>
    <Specimen id={id}/>
    {testing&&sample?<TrialLab id={id} back={()=>test(false)}/>:<div className="trial-notes">
      <header><h3>{d.name}</h3><small>{sample?.done?'已完工':info.name+'　·　'+stage+' / 2'}</small></header>
      {sample&&<button className="start-test" onClick={()=>test(true)} ref={button}>
        <Activity/><b>试机</b><span>{sample.proof?benches[id].name+' '+sample.proof.value+' '+benches[id].unit:sample.done?'重放测试信号':'调整'+benches[id].name+' · 可选'}</span><ChevronRight/>
      </button>}
      <Postscript id={id}/>
      {!sample?.done&&<>
        <div className="trial-steps">
          {([0,1] as const).map(i=>{
            const round=d.rounds[i],finished=i<stage
            const tasks=trialOptions(g,id,i)
            return <div key={i} className={stage===i?'current':finished?'complete':''}>
              <i>{finished?<Check/>:i+1}</i><div><b>{round.title}</b><p>{finished?'第 '+pad(sample!.first!.week)+' 周已完成':tasks.map(scheduleLabel).join(' / ')}</p></div>
              {active===id&&i===stage&&matches&&<small className="good">已排</small>}
            </div>
          })}
        </div>
        <p className="trial-rule">每步任选一项，分两周做。可跨项目，最晚第 32 周完工。</p>
        <div className="trial-paths" aria-label="选择小样去向">
          {(['keep','send'] as const).map(k=>
            <button key={k} aria-pressed={k===path} disabled={!recruited} onClick={()=>setPath(k)}>
              <b>{k==='keep'?'留在办公室':'交给'+d.client}{k===path&&<Check/>}</b>
              <small>{k==='keep'?'士气 +'+d.spirit+' · 亲密 +5':d.cash+' 万 · 口碑 +2 · 亲密 +2'}</small>
            </button>)}
        </div>
        <div className="trial-controls">
          <span>{lock||(!sample?(path==='keep'?'留用':'交付')+' · 开工 1 次事务':switched?'新去向尚未应用':active!==id?'恢复不消耗事务':matches?'本周末推进一步':'本周还缺对应日程')}</span>
          {!recruited?<button className="soft" onClick={()=>open('recruit')}>前往招聘<ChevronRight/></button>:
            active===id&&!switched?<>
              <button className="quiet" onClick={()=>{play(pauseTrial(g));toast('试作已暂搁，进度保留')}}><CirclePause/>暂搁</button>
              <button className="primary" disabled={!!lock} onClick={toDraft}>去排日程<ArrowRight/></button>
            </>:<button className="primary" disabled={!!lock} onClick={confirm}>{!sample?'一起开工':switched?'应用去向':'继续试作'}<ArrowRight/></button>}
        </div>
      </>}
    </div>}
  </div>
}

export function TrialDesk({id,pick,toDraft}:{id:Lead,pick:(id:Lead)=>void,toDraft:()=>void}){
  const g=useGame()
  return <div className="trial-desk">
    <ChoiceRow selected={id} pick={pick}/>
    <TrialWork key={id} id={id} toDraft={toDraft}/>
    <footer><UsersRound/>试作台 · 已完成 {trialCount(g)} / 6　·　每周一位搭档　·　事务剩余 {remaining(g)} 次</footer>
  </div>
}

export function TrialReceipt({week}:{week:number}){
  const g=useGame(),{open}=useUI()
  const id=sampleAtWeek(g,week)
  if(!id)return null
  const d=designs[id],s=sampleAt(g,id)!,finish=s.done?.week===week
  return <button className="trial-receipt" aria-label={'查看第 '+week+' 周试作'} onClick={()=>open('sampleBook',week)}>
    <TrialArt person={id}/>
    <span><small>{cast[id].name}　/　{finish?s.path==='keep'?'留在办公室':'已交付':'首测记录'}</small>
      <strong>{d.name}</strong><span>{finish?d[s.path]:d.first}</span></span>
    <ChevronRight/>
  </button>
}

export function TrialLetter(){
  const g=useGame(),{open}=useUI()
  const reply=trialReply(g)
  if(!reply)return null
  const {id,from,note}=reply
  return <button className="trial-receipt trial-mail" onClick={()=>open('agenda',leads.indexOf(id))}>
    <TrialArt person={id}/>
    <span><small>{designs[id].name}　/　{from}的回音</small><span>{note}</span></span><ChevronRight/>
  </button>
}

export function SampleBook(){
  const g=useGame(),{sampleWeek:w}=useUI()
  const [id,set]=useState<Lead>(()=>(w?sampleAtWeek(g,w):undefined)??leads.find(k=>sampleAt(g,k)?.done)??leads.find(k=>sampleAt(g,k))??'shen')
  const s=sampleAt(g,id)
  return <Modal wide classes="week-desk sample-book" title="试作留档" aside={<small>{w?'第 '+pad(w)+' 周':'已完成 '+trialCount(g)+' / 6'}</small>}>
    <div className="scroll">
      {!w&&<ChoiceRow selected={id} pick={set} readOnly/>}
      {s&&<div className="trial-main" style={css({'--accent':cast[id].color})}>
        <Specimen id={id} until={w}/><div className="trial-notes">
          <header><h3>{designs[id].name}</h3><small>{designs[id].code}</small></header>
          <Postscript id={id} until={w}/>
          {w!==undefined&&w===s.first?.week&&<p className="trial-rule"><Flag/>下一步 · {designs[id].rounds[1].title}</p>}
        </div>
      </div>}
    </div>
  </Modal>
}
