import { useMemo } from 'react'
import { ChevronRight, Wallet } from 'lucide-react'
import { bankAtClose, boardQuote } from './board.ts'
import { departments, deptIds, catalogue, funds } from './venture.ts'
import { change, LinkTo, money, tone, useFirm, Value } from './firmUI.tsx'
import { creditBlocked, creditLimit } from './industry.ts'
import { floors, seatsTaken } from './departments.ts'
import { payroll } from './rules.ts'

export function Treasury(){
  const {g,b,f,act}=useFirm()
  const {closing:r}=f
  const projected=bankAtClose(g)
  const warning=projected<payroll(g)||funds(g)<0
  const blocked=creditBlocked(g,f)
  const risk=b.after&&(blocked||funds(g)<0)&&b.after.reorganized!==b.after.week
  const detail='将 '+seatsTaken(b)+' 名普通员工、'+floors(b)+' 层租约、库存和未完长单移交给代工方。自研项目全部封存，研发进度保留，普通员工撤出后部门技能清零。客户信任 −15，上市公司投资人信心 −30。资金和债务保持原值，合伙人转去维保，之后按空位逐款启封。'
  const q=useMemo(()=>boardQuote(g,{kind:'conserve'}),[g])
  const adjusted=q.next.growth, increase=bankAtClose(q.next)-projected
  const measures:string[]=[]
  if(adjusted){
    if(adjusted.after?.mode!==b.after?.mode)measures.push('续签维保')
    if(adjusted.capital.listing?.payout!==b.capital.listing?.payout)measures.push('暂停分红')
    for(const k of deptIds)if(b.teams[k].shift!==adjusted.teams[k].shift)measures.push(departments[k].name+'恢复常规')
    for(const [i,p] of b.projects.entries()){
      const proposal=adjusted.projects[i]
      if(p.ads!==proposal.ads)measures.push(catalogue[p.id].name+'停止推广')
      if(p.pace!==proposal.pace)measures.push(catalogue[p.id].name+'周投产改为 '+proposal.pace+' 批')
    }
  }
  // The forecast includes planned contract work, not just product sales.
  const net=f.change-f.core.net
  const core=projected-funds(g)-net
  const summary=measures.join('、')
  const past=b.history.slice(-4)
  const average=past.length?Math.round(past.reduce((n,t)=>n+t.net,0)/past.length):0
  return <details className={'v-treasury'+(warning?' alert':'')} open={warning||undefined}>
    <summary><Wallet/><strong>{blocked?'超出透支额度':warning?'现金预警':'现金计划'}</strong>
      <span>近四周自主业务周均 {past.length?change(average)+' 万':'—'}</span>
      <span className={increase>0?'good':''}>{increase>0?'可减支 '+money(increase):'查看收支'}</span><ChevronRight/>
    </summary>
    <div className="v-column">
      <div className="v-stats">
        <Value caption="当前资金">{money(funds(g))}</Value>
        <Value caption="原有业务净变动" highlight={tone(core)}>{change(core)} 万</Value>
        <Value caption="自主业务净额" highlight={tone(r.net)}>{change(r.net)} 万</Value>
        <Value caption="分红与透支费">{money(r.dividend+(r.interest??0))}</Value>
        <Value caption="预计余额" highlight={projected<0?'bad':'good'}>{money(projected)}</Value>
      </div>
      {b.after&&<p>长期经营的透支额度为 {creditLimit} 万。结算前余额为负时，暂停分红，另付欠款的 4%，向上取整且每周最多 8 万。可缩编或退租以减少后续固定开支。</p>}
      {risk&&<div className="v-alert">
        <strong className="bad">{blocked?'超过透支额度，需先改善预计余额':'备选方案 · 自愿重整'}</strong>
        <p>{detail}</p>
        <button className="soft" onClick={()=>act({kind:'reorganize'},{detail:detail+'移交无法撤销。',confirm:'确认移交并封存'})}>申请业务重整</button>
      </div>}
      {b.after?.reorganized===b.after?.week&&b.after&&<p>已移交业务。项目封存期间不占席位，原有技术与版本保留。下一步可选择项目并重新组建部门。</p>}
      {warning&&!b.after&&<p>预计余额已不足一周固定支出。请检查排程、工资和产量，留意流片签字与合同交付。</p>}
      {summary&&<p>可选减支方案　{summary}。设置会持续到再次调整，可能影响产能、成长和复购。</p>}
      <div className="v-row">
        {summary&&<button className="soft" onClick={()=>act({kind:'conserve'},{detail:summary+'。本周预计多留 '+money(increase)+'，设置持续有效。',confirm:'应用减支方案'})}>减支试算 · +{money(increase)}</button>}
        <LinkTo page="campus">调整人数与楼层</LinkTo>
        <LinkTo page="capital">检查融资进度</LinkTo>
      </div>
    </div>
  </details>
}
