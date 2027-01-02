import {useMemo} from 'react'
import {AudioLines,ChevronDown} from 'lucide-react'
import type {Game} from './model.ts'
import type {Site} from './coast.ts'
import {buildingWindow,recoveryOptions} from './coastWindow.ts'

export function ListeningWindow({game,id,draft=false}:{game:Game,id?:Site,draft?:boolean}){
  const result=useMemo(()=>buildingWindow(game,id),[game,id])
  if(!result)return null
  const {now,later,name,parts,cash,lost,hold,ships,foregone,stock}=result
  const row=(a:typeof now,title:string)=><div><span>{title}</span>
    {a.clips===undefined?<span className="accent">{a.lock}</span>:<>
      <b>{a.clips} 段</b><span>{a.need?'差 '+a.need+' 段':'录音达标'}</span>
    </>}
  </div>
  return <section className="listening-window" aria-label="建站时机对照">
    <strong>{draft?name+' · ':''}过境前累计录音</strong>
    {draft&&<p>用 {parts} 批现货、{cash} 万与 1 次事务</p>}
    {row(now,'现在建')}{row(later,'下周建')}
    <p>{lost!==undefined&&(lost>0?'晚一周少录 '+lost+' 段。':lost===0?'两种时机录音相同。':'下周建可多录 '+(-lost)+' 段。')}
      {now.close?'现在建，周末预计余 '+now.close.cash+' 万，外售 '+(ships-(foregone??0))+' 批'+(foregone?'（少卖 '+foregone+' 批）':'')+'。':'未建站时，预计周末留有 '+stock+' 批。'}</p>
    <details><summary>保持现状 {hold} 段 · 预估条件<ChevronDown/></summary>
      <p>按{draft?'草稿':'已排'}日程结算本周，假设下周事务恢复。当前人员、留货和档位不变，只建这座站。按每周天气和电量计算，不含剧情、补能、调谐及额外调度。站数和外售还要单独验收。</p>
      {now.tuned!==undefined&&now.tuned!==now.clips&&<p>若现在建成并调谐成功，预计共录 {now.tuned} 段。</p>}
      {draft&&<p>仅作试算。应用日程后仍须到海图手动建站。</p>}
    </details>
  </section>
}

export function ListeningAlternatives({game,choose}:{game:Game,choose:(id:Site)=>void}){
  const plan=useMemo(()=>recoveryOptions(game),[game])
  if(!plan||!plan.need)return null
  return <details className="listening-window rescue">
    <summary><AudioLines/>录音差 {plan.need} 段 · 补救试算<ChevronDown/></summary>
    <p>现状 {plan.forecast} / {plan.minimum} 段。以下每次只变一项，其他安排不变。选择站名仅定位，不扣费。</p>
    {plan.options.map(o=>{
      const text=<><span>{o.name}<small>{o.detail}</small></span><b>{o.total} 段</b><span>{o.total>=plan.minimum?'够录音':'差 '+(plan.minimum-o.total)+' 段'}</span></>
      return o.site?<button key={o.name} onClick={()=>choose(o.site!)}>{text}</button>:<div key={o.name}>{text}</div>
    })}
    <p>{plan.options.some(o=>o.total>=plan.minimum)?'仍需核对站数和外售。':'以上单项无法补齐。可点其他岛屿查看建站条件，或从周初重排。'}</p>
  </details>
}
