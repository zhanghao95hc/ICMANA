import {useMemo} from 'react'
import {ArrowRight,Check,PhoneCall,PhoneIncoming,RadioTower,RotateCcw} from 'lucide-react'
import {rationale,requests,ringOf,shiftCall,shiftResult} from './switchboard.ts'
import type {CallRecord,Intervention} from './switchboard.ts'
import type {Growth,LineResult,Project} from './venture.ts'
import {catalogue,departments} from './venture.ts'
import {profiles} from './model.ts'
import {Face} from './ui.tsx'
import {boardQuote,estimatedIndustry} from './board.ts'
import {channelsFor,maxStock} from './market.ts'
import {goals} from './departments.ts'
import {change,tone,useFirm,LinkTo} from './firmUI.tsx'
import {trajectory} from './projection.ts'
import {toolSummary,tools} from './workcell.ts'

const callList=(b:Growth)=>b.history.flatMap(h=>h.lines.flatMap(l=>l.duty?[l.duty]:[]))
export const latestCall=(b:Growth)=>callList(b).at(-1)
export function LineExtras({r}:{r:LineResult}){
  return <>
    {r.cell&&<small className="good">{tools[r.cell.tool].name}　{toolSummary(r.cell)}</small>}
    {r.duty&&<small className={r.duty.amount?'good':'v-warn'}>值班来电 · {ringOf(r.duty).title}　{shiftResult(r.duty)}</small>}
  </>
}
export function DutyAlert(){
  const {b,g,go,editable,week}=useFirm()
  const call=shiftCall(g),recent=latestCall(b)
  if(!editable||!call&&recent?.week!==week-1)return null
  return <button className="cell-alert" onClick={()=>go('phone')}>
    <PhoneIncoming/><span>{call?'值班来电 · '+call.ring.title:'上周回访 · '+ringOf(recent!).title}</span>
    <strong>{call?b.onCall?'已回复':'去接听':'查看回访'}</strong><ArrowRight/>
  </button>
}
function PastCall({record:d}:{record:CallRecord}){
  const ring=ringOf(d)
  return <li><div><small>第 {d.week} 周 · {catalogue[d.id].name}</small><strong>{ring.title}</strong></div>
    <div><span>{ring.picks[d.pick][1]}</span><p>{d.amount?ring.picks[d.pick][2]:'这班没用上安排，费用也没有入账。'}</p></div>
    <small className={d.amount?'good':''}>{shiftResult(d)}</small></li>
}
function inactive(action:Intervention,p:Project,r:LineResult,staff:number){
  const dept=requests[action].dept
  if(p.paused)return '先恢复项目，再安排值班'
  if(!staff)return '给'+catalogue[p.id].name+'分配'+departments[dept].name+'员工'
  switch(action){
    case 'design':return '本班已有足够设计进度'
    case 'verify':return goals(p).design>p.design?'验证受可测的设计量限制':'本班已有足够验证进度'
    case 'sample':return '库存和本周产量都已排满'
    case 'route':return r.demand<=r.sold?'当前渠道能覆盖全部询价':'还缺可卖的货，先增加排产'
    case 'speed':return r.stock===maxStock(p)?'仓库已满，先消化库存':
      r.made>=p.pace?'已到排产上限，可调高周投产量':'按需排产没有用满现有产能'
    case 'keep':return r.sold?'客户信任预计已满':'需要有实际出货'
    case 'reuse':return r.made<4?'至少生产 4 批才有可用余料':'材料费已降到每批最低值'
  }
}
function channelDelta(base:LineResult,item:LineResult){
  const now=channelsFor(item),was=channelsFor(base)
  const retail=now.retail-was.retail,spot=now.spot-was.spot
  const direct=now.deal.direct-was.deal.direct
  if(!spot&&!retail&&!direct)return ''
  const pieces=['门店 '+change(retail),spot||item.spot?'现货单 '+change(spot):'',direct?'长单 '+change(direct):'']
  return pieces.filter(Boolean).join(' · ')+' · 合计 '+change(item.sold-base.sold)+' 批'
}
function OnAir({call}:{call:NonNullable<ReturnType<typeof shiftCall>>}){
  const {g,b,act}=useFirm()
  const {week,id,ring,line}=call
  const head=b.teams[ring.who].lead??departments[ring.who].founder
  const spec=catalogue[id]
  const owner=profiles[head]
  const audition=useMemo(()=>{
    const d={kind:'answerCall' as const,id,code:ring.code,week}
    const none=boardQuote(g,d).next,base=trajectory(none)
    const normal=base.rows[0].r.lines.find(l=>l.id===id)!
    const staff=estimatedIndustry(none).staff.assignments[id]!
    return {d,plans:([0,1] as const).map(pick=>{
      const action={...d,pick},q=boardQuote(g,action)
      const next=trajectory(q.next)
      const r=next.rows[0].r
      const item=r.lines.find(l=>l.id===id)!
      const diff=r.net-base.rows[0].r.net
      const request=ring.picks[pick][0]
      const idle=item.duty?.amount?'':inactive(request,call.p,item,staff[requests[request].dept])
      return {action,item,diff,total:next.net-base.net,reason:q.reason,idle,shipment:channelDelta(normal,item)}
    })}
  },[g,id,week,ring,call.p])
  return <div className="duty-on">
    <div className="duty-story">
      <div className="duty-speaker"><Face id={head}/><div><span>{owner.name}</span>
        <small>{departments[ring.who].name}组 · 第 {week} 周</small></div>
        <b>{Array.from({length:22},(_,i)=><i key={i} style={{height:8+Math.abs(Math.sin(i*1.42))*16*Math.cos(i*.25)**2}}/>)}</b>
      </div>
      <h3>{ring.title}</h3><p>{ring.body}</p>
      <div className="duty-data">
        <small>上周 · {spec.name} {spec.code}</small>
        <div>{!line.edition?'开发中 · 直接成本 '+line.cost+' 万':'销售 '+line.sold+' / '+line.demand+' 批 · 余货 '+line.stock+' 批'}</div>
        {line.cell&&<small>{tools[line.cell.tool].name} · {toolSummary(line.cell)}</small>}
      </div>
      <div className="v-title"><LinkTo page="projects" id={id}>看{spec.name}排产</LinkTo>
        <LinkTo page="teams" id={id}>查看分工</LinkTo></div>
    </div>
    <div className="duty-options">
      <div className="v-title"><h3>给值班组回话</h3>
        {b.onCall&&<button className="v-link" onClick={()=>act(audition.d)}><RotateCcw/>撤回回复</button>}</div>
      {audition.plans.map(({action,item,diff,total,reason,idle,shipment})=>{
        const index=action.pick,reply=ring.picks[index],active=b.onCall?.pick===index
        return <button key={index} disabled={!active&&!!reason} aria-pressed={active} onClick={()=>!active&&act(action)}>
          <span><strong>{reply[1]}</strong>{active?<Check/>:<ArrowRight/>}</span>
          <small>{rationale(reply)}</small>
          <span className="duty-quote"><span>当周净额 <b className={tone(diff)}>{change(diff)} 万</b></span>
            <span>四周合计 <b className={tone(total)}>{change(total)} 万</b></span></span>
          {shipment&&(active||!reason)&&<small className="duty-flow">{shipment}</small>}
          <small className={item.duty?.amount?'good':'v-warn'}>{!active&&reason?reason:
            item.duty?.amount?'预计 · '+shiftResult(item.duty):'暂不计费 · '+idle}</small>
        </button>
      })}
      <small>只比较回复与不回复的差额。周末前能改选，不占公司事务。生效时才计费，也可以不接。</small>
    </div>
  </div>
}
export function CallDesk(){
  const {g,b}=useFirm()
  const call=shiftCall(g),records=callList(b).reverse()
  return <>
    {call?<OnAir call={call}/>:<div className="duty-quiet">
      <RadioTower/><div><h3>本周线路空闲</h3><p>第 4 周起，研发和出货时偶尔接到来电。电话看上周经营记录，重新读档不会换一批。</p></div></div>}
    <section className="recent-calls">
      <h3><PhoneCall/>交班记录 <small>最近 12 周</small></h3>
      {records.length?<ol>{records.map(d=><PastCall key={d.week} record={d}/>)}</ol>:<p>还没有回访。答应的事结算后，会在这里收到同事的消息。</p>}
    </section>
  </>
}
