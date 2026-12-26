import {useCallback,useMemo,useState} from 'react'
import {ArrowRight,Check,ChevronLeft,Download,LockKeyhole,Mail,MapPin,Pause,Play,RadioTower,Store} from 'lucide-react'
import {boardQuote} from './board.ts'
import {followAt,followChoices,followEffect,followLock,followName,followSpan,letters,nextInvitation,replies} from './fieldNotes.ts'
import type {FieldNote,Follow} from './fieldNotes.ts'
import {motion,photoBase,printFieldNote} from './fieldPhoto.ts'
import {change,Chip,LinkTo,money,tone,useFirm} from './firmUI.tsx'
import {dies,pilotBid} from './foundry.ts'
import {committed} from './market.ts'
import {height,width} from './photoInk.ts'
import {trajectory} from './projection.ts'
import {css,useUI} from './ui.tsx'
import {useArtClock} from './useArtClock.ts'
import {catalogue,skus} from './venture.ts'
import type {Sku} from './venture.ts'

export function MailLink({compact=false,received}:{compact?:boolean,received?:number}){
  const {b,go,pick}=useFirm()
  const all=letters(b)
  const latest=all.find(id=>b.fieldNotes![id]!.received===received)
  if(!compact&&!all.length)return null
  const open=latest??all[0]??pick
  return <button className={'v-link sample-link'+(latest?' incoming':'')} onClick={()=>go('clients',open)}>
    <Mail/>{latest?'试用回信 · '+replies[latest].title:'试用回信'} <small>{all.length} / {skus.length}</small>{!compact&&<ArrowRight/>}
  </button>
}
export function FollowBadge({id,at}:{id:Sku,at?:number}){
  const {b,week,go}=useFirm(),effect=followAt(b,id,at??week)
  if(!effect)return null
  return <button className="v-link sample-current" onClick={()=>go('clients',id)}>
    <Mail/>{followName[effect.kind]} · {followEffect(id,effect.kind)}，至第 {effect.through} 周<ArrowRight/>
  </button>
}
function Photo({id,note}:{id:Sku,note:FieldNote}){
  const {library:{settings},toast}=useUI()
  const [paused,setPaused]=useState(settings.reduce)
  const plate=useMemo(()=>photoBase(id),[id])
  const frame=useArtClock(useCallback((c,t)=>{
    c.drawImage(plate,0,0)
    motion(c,id,t)
  },[plate,id]),paused)
  function save(){
    printFieldNote(id,note).toBlob(blob=>{
      if(!blob){toast('保存失败，请重试');return}
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='心动阈值-'+catalogue[id].name+'-'+replies[id].title+'.png'
      a.click()
      window.setTimeout(()=>URL.revokeObjectURL(a.href),15000)
    },'image/png')
  }
  return <div className="field-print">
    <canvas ref={frame} role="img" width={width} height={height} aria-label={replies[id].alt}/>
    <div>
      <small><MapPin/>{replies[id].place}</small>
      <button aria-label={paused?'播放照片动效':'暂停照片动效'} onClick={()=>setPaused(v=>!v)}>{paused?<Play/>:<Pause/>}</button>
      <button onClick={save}><Download/>保存回信</button>
    </div>
  </div>
}

function FollowOffer({id,choice,base}:{id:Sku,choice:Follow,base:ReturnType<typeof trajectory>}){
  const {g,week,act}=useFirm()
  const test=useMemo(()=>{
    const decision={kind:'follow' as const,id,choice}
    const q=boardQuote(g,decision)
    const trial=q.reason?undefined:trajectory(q.next)
    const before=base.rows[0].r.lines.find(l=>l.id===id)!
    const after=trial?.rows[0].r.lines.find(l=>l.id===id)
    const metric=choice==='exhibit'?'demand':'cap'
    function retail(r:typeof before){
      const {quota,trial}=committed(r)
      return r[metric]-quota-trial-(r.spot?.qty??0)
    }
    const diff=after&&trial?{
      weekly:'本周'+(metric==='cap'?'渠道':'询价')+' '+retail(before)+' → '+retail(after)+' 批，售出 '+before.sold+' → '+after.sold+' 批',
      net:trial.net-base.net
    }:undefined
    return {decision,diff,reason:q.reason}
  },[id,choice,base,g])
  const {decision,diff,reason}=test
  const effect=followEffect(id,choice)
  const label=followName[choice]
  const choose=()=>act(decision,{
    detail:'第 '+week+' 至 '+(week+followSpan-1)+' 周，'+catalogue[id].name+effect+'。'+(diff?diff.weekly+'。':'')+'每款只能回访一次，暂停期间也会计时。',
    confirm:'确认'+label
  })
  return <div className="follow-offer">
    <div className="v-title"><strong>{choice==='exhibit'?<RadioTower/>:<Store/>}{label}</strong>
      <small>{effect}</small>
    </div>
    {diff&&<small>{diff.weekly}　四周净额变化 <b className={tone(diff.net)}>{change(diff.net)} 万</b></small>}
    <button className="soft" disabled={!!reason} onClick={choose}>选择{label}<ArrowRight/></button>
    {reason&&<small>{reason}</small>}
  </div>
}
function FollowUp({id,note}:{id:Sku,note:FieldNote}){
  const {g,b,week,editable}=useFirm()
  const lock=followLock(b,id,week)
  const base=useMemo(()=>editable&&!lock?trajectory(g):null,[g,editable,lock])
  if(note.plan){
    const {kind,week:start}=note.plan
    const through=start+followSpan-1
    return <div className="answered">
      <h3><Check/>{followName[kind]} · {week<=through?'进行中':'已结束'}</h3>
      <p>第 {start} 至 {through} 周　{followEffect(id,kind)}</p>
      {editable&&<LinkTo page="outlook" id={id}>查看四周推演</LinkTo>}
    </div>
  }
  if(!base)return <p className="field-wait">{editable?lock:'本周已经结算，下周可在公司管理中回访。'}</p>
  return <div className="follow">
    <div className="v-title"><h3>回访方式</h3><small>选一项 · 1 事务 · 含本周共 {followSpan} 周</small></div>
    {followChoices.map(choice=><FollowOffer key={choice} id={id} choice={choice} base={base}/>)}
    <small>也可以等备好货再回访。每款限一次。询价增量向上取整，零询价时可先调整报价。</small>
  </div>
}

export function FieldBook(){
  const {b,editable,week,go,pick,select}=useFirm()
  const note=b.fieldNotes?.[pick]
  const spec=catalogue[pick]
  const unlocked=letters(b)
  const next=nextInvitation(week,pick)
  const offer=pilotBid(note?.signed??next,pick)!
  const reply=replies[pick]
  return <div className="field-album v-column">
    <div className="v-title field-heading">
      <button className="v-link" onClick={()=>go('sales')}><ChevronLeft/>市场反馈</button>
      <h3>试用回信　{unlocked.length} / {skus.length}</h3>
      {editable?<LinkTo page="fab" id={pick}>晶圆拼片</LinkTo>:<span/>}
    </div>
    <div className="field-list" role="group" aria-label="查看客户回信">
      {skus.map((id,i)=>{
        const found=b.fieldNotes?.[id]
        return <button key={id} onClick={()=>select(id)} aria-pressed={id===pick}
          style={css({'--ink':dies[id].ink})} aria-label={catalogue[id].name+(found?'回信':'未收录')}>
          <i>0{i+1}</i>
          <span>{catalogue[id].name}</span>
          {found?found.plan?<Check/>:<Mail/>:<LockKeyhole/>}
        </button>
      })}
    </div>
    {note?<div className="field-spread">
      <div className="field-stationery" key={pick}>
        <Photo id={pick} note={note}/>
        <article>
          <div><h3>{reply.title}</h3><small>第 {note.received} 周</small></div>
          <p>{reply.letter}</p>
          <footer><small>{spec.name} {spec.code}　提货 {offer.qty} 批 · {money(offer.total)}</small><strong>{offer.client}</strong></footer>
        </article>
      </div>
      <FollowUp id={pick} note={note}/>
    </div>:<div className="field-locked v-block">
      <Chip id={pick} large/>
      <small>{spec.code}　/　{spec.type}</small>
      <h3>{offer.client}　·　{spec.name}</h3>
      <p>“{offer.brief}”</p>
      <p>在「晶圆拼片」完成一次{spec.name}的客户试单，提货后即可读到这封回信。</p>
      <small>{b.wafer?.pilot===pick?'试单已签，正在等客户提货。':'下次询单在第 '+next+' 周，此后每三周一次。需先让产品通过验证并上架。'}</small>
      {editable&&<div className="v-row"><LinkTo page="projects" id={pick}>自主项目</LinkTo><LinkTo page="fab" id={pick}>去拼片台</LinkTo></div>}
    </div>}
  </div>
}
