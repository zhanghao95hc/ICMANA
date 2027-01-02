import {useMemo} from 'react'
import type {Game,Staff,Town} from './model.ts'
import {constraint,offerSeats,roomNotes,workforce} from './teamBudget.ts'
import {signed} from './model.ts'
import {townName} from './enterprise.ts'
import {useGame} from './ui.tsx'
import {change,tone,useFirm} from './firmUI.tsx'

export function SeatCounts({id,town}:{id:Staff,town:Town}){
  const g=useGame()
  const {wages,rent,taken,seats}=useMemo(()=>workforce(g),[g])
  return <div className="seat-counts">
    <b>专员工位</b>
    {offerSeats(g,id,town).map(s=><span key={s.place}>{townName[s.place]} {s.used}{s.after!==s.used&&' → '+s.after} / {s.limit}</span>)}
    <small>普通员工另占 {taken} / {seats} 席。部门周薪 {wages} 万，园区周租 {rent} 万。</small>
  </div>
}
export function RoomNotes(){
  const rows=roomNotes(useGame())
  if(!rows.length)return null
  return <details className="seat-counts last-room"><summary>上周工位反馈</summary>
    {rows.map((s,i)=><small key={i}>{s}</small>)}
    <small>以上是上周整间办公室的实际记录。周末心情会带到本周，工位专注会再按现有同事与环境计算。</small>
  </details>
}
export function StaffEstimate({after,reason}:{after:Game,reason:string}){
  const {g}=useFirm()
  const a=useMemo(()=>workforce(g),[g])
  const b=useMemo(()=>after===g?a:workforce(after),[a,after,g])
  const row=(title:string,left:number,right:number,unit:string)=><span>{title} <b>{left}{left!==right?' → '+right:''} {unit}</b></span>
  const active=!reason&&after!==g
  const main=a.named
  return <div className="staff-estimate" tabIndex={-1} role="group" aria-label="团队成本与瓶颈">
    <div><strong>普通员工 {a.taken}{active&&' → '+b.taken} / {b.seats} 席</strong>
      <span>周薪 {a.wages}{active?' → '+b.wages:''} 万 · 园区周租 {b.rent} 万</span></div>
    <div className="staff-parks">{a.parks.map((city,i)=><span key={city.site}>{city.name} {city.filled}{city.filled!==b.parks[i].filled?' → '+b.parks[i].filled:''} / {city.total}</span>)}</div>
    <div>{row('制造产能',a.capacity,b.capacity,'批')}{row('预计售出',a.deliver,b.deliver,'批')}{row('自研净额',a.net,b.net,'万')}</div>
    <p>{constraint(a,b)}</p>
    {active&&<small className={tone(b.net-a.net)}>本周净额变化 {change(b.net-a.net)} 万，已扣工资和租金，另列一次性费用。</small>}
    <small>专员单独安排工位 · 临津 {main.bay.filled}/{main.bay.total}　栖川 {main.river.filled}/{main.river.total}。含住宿周薪 {main.wages} 万，两地周租 {main.rent} 万。{g.growth?.after?'原业务已承担这部分费用。':'本周工位产出 '+signed(main.output)+' 万。'}</small>
  </div>
}
