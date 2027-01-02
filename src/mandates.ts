import {seatsTaken} from './departments.ts'
import {committed,bufferStock} from './market.ts'
import {sites,skus,catalogue} from './venture.ts'
import type {Close,Growth,Sku} from './venture.ts'
import type {Game} from './model.ts'

export const targetNames={care:'把电话留在临津',stock:'空出一层货架',floor:'原班厂房',listed:'给股东的第二封信'} as const
export type Target=keyof typeof targetNames
export type Challenge={
  kind:Target,sku?:Sku,start:number,initial:number,target:number,team:number,floors:number,
  elapsed:number,maintenance:number,negative:number,net:number,fines:number,units:number,working:number,
  stock:number,maxFloors:number,crew:number,pay:number,loss?:true,leader?:Sku
}
export type Commitments={active?:Challenge,quiet?:true,archive:Challenge[]}
const totalFloors=(b:Growth)=>sites.reduce((n,k)=>n+b.sites[k].floors,0)
const sales=(close:Close)=>close.lines.reduce((n,l)=>n+l.sold,0)

function prepare(b:Growth,kind:Target,target:number,initial=0,sku?:Sku):Challenge{
  const team=seatsTaken(b),floors=totalFloors(b)
  return {kind,start:b.after!.week,target,initial,team,floors,elapsed:0,maintenance:0,negative:0,
    net:0,fines:0,units:0,working:0,stock:initial,maxFloors:floors,crew:team,pay:0,...(sku?{sku}:{})}
}
export function offers(b:Growth){
  if(!b.after)return []
  const a=b.capital.listing
  const rows:Challenge[]=a?[prepare(b,'listed',a.target)]:[]
  rows.push(prepare(b,'care',2))
  for(const p of b.projects){
    if(!p.shelved&&p.edition&&p.stock>0)rows.push(prepare(b,'stock',Math.min(p.stock-1,bufferStock(p)),p.stock,p.id))
  }
  const sold=b.history.slice(-4).reduce((n,r)=>n+sales(r),0)
  if(sold&&b.projects.some(p=>!p.shelved&&p.edition))rows.push(prepare(b,'floor',sold))
  return rows
}
export function chooseTarget(g:Game,kind:Target|'skip'|'resume',sku?:Sku){
  const b=g.growth,a=b?.after
  if(!b||!a||g.phase!=='end')return g
  const goals=a.goals
  const archive=goals?.archive??[]
  let next:Commitments
  if(kind==='skip'){
    if(goals?.quiet)return g
    next={quiet:true,archive}
  }else if(kind==='resume'){
    if(!goals?.quiet)return g
    next={archive}
  }else{
    const active=offers(b).find(row=>row.kind===kind&&sku===row.sku)
    if(!active||goals?.active||goals?.quiet)return g
    next={active,archive}
  }
  return {...g,growth:{...b,after:{...a,goals:next}}}
}
export function challengeTitle(t:Challenge){
  return (t.sku?catalogue[t.sku].name+' · ':'')+targetNames[t.kind]
}
export function requirement(t:Challenge){
  switch(t.kind){
    case 'care':return '至少 2 周续签维保，每个周末公司余额均不为负。'
    case 'stock':return '这款至少卖出 3 周，余货从 '+t.initial+' 批减至 '+t.target+' 批以内，期间该款长单零赔付。'
    case 'floor':return '自研销量不低于此前 4 周的 '+t.target+' 批，每周结算园区不超过 '+t.floors+' 层。'
    case 'listed':return '自研净额合计达到 '+t.target+' 万，长单零赔付。单独记录选定时的目标，不改变股东考核周期。'
  }
}
export function achieved(t:Challenge){
  if(t.elapsed!==4||t.loss)return false
  switch(t.kind){
    case 'care':return t.maintenance>=t.target&&!t.negative
    case 'stock':return t.stock<=t.target&&t.working>=3&&!t.fines
    case 'floor':return t.maxFloors<=t.floors&&t.units>=t.target
    case 'listed':return t.net>=t.target&&!t.fines
  }
}
export function statusLine(t:Challenge){
  switch(t.kind){
    case 'care':return '维保 '+t.maintenance+' 周（至少 2 周），周末透支 '+t.negative+' 周'
    case 'stock':return '有销量 '+t.working+' 周（至少 3 周），余货 '+t.stock+' 批，赔付 '+t.fines+' 万'
    case 'floor':return '出货 '+t.units+' / '+t.target+' 批，园区最多 '+t.maxFloors+' 层'
    case 'listed':return '净额 '+t.net+' / '+t.target+' 万，赔付 '+t.fines+' 万'
  }
}
// Only called on the cloned ledger after a real or simulated close. Settling
// twice cannot increment a goal twice. No points, cash or ending flags change.
export function recordTarget(b:Growth,r:Close){
  const a=b.after,goals=a?.goals,t=goals?.active
  if(!goals||!t||!a||t.start+t.elapsed!==r.week||r.week!==a.week)return
  t.elapsed++
  t.maintenance+=Number(a.mode==='service')
  t.negative+=Number(a.cash<0)
  t.net+=r.net
  t.maxFloors=Math.max(totalFloors(b),t.maxFloors)
  t.crew=seatsTaken(b)
  t.pay+=r.wages
  if(a.reorganized===r.week&&t.kind!=='care')t.loss=true
  const lines=t.sku?r.lines.filter(l=>l.id===t.sku):r.lines
  const sold=lines.reduce((n,l)=>n+l.sold,0)
  t.units+=sold
  t.working+=Number(sold>0)
  t.fines+=lines.reduce((n,l)=>n+committed(l).fine,0)
  if(t.sku){
    const project=b.projects.find(p=>p.id===t.sku)
    if(!project||project.shelved)t.loss=true
    else t.stock=project.stock
  }
  if(t.elapsed!==4)return
  const top=skus.map(id=>({id,n:b.history.slice(-4).reduce((v,w)=>v+(w.lines.find(l=>l.id===id)?.sold??0),0)}))
    .sort((x,y)=>y.n-x.n)[0]
  if(top.n)t.leader=top.id
  goals.archive=[...goals.archive.slice(-3),t]
  delete goals.active
}
export function letter(t:Challenge){
  const hit=achieved(t)
  if(t.loss)return '许曼宁 · 业务移交那天，我在旧单上划了一道。那批货跟着库房走了，不能算进我们的成绩。等手头宽裕些，再接一张自己能做完的单。'
  const name=t.sku?catalogue[t.sku].name:''
  switch(t.kind){
    case 'care':return hit?'沈知微 · 以前有人问我，过几年板子坏了怎么办。我总说，再想办法。这次，我把公司的电话号码写给他了。':
      t.negative?'沈知微 · 我在值班表旁边补了张工资表。等货款的那几天，才发现两张表得摆在一起看。':'沈知微 · 值班表上还有空。下回留两周接电话吧，做研究的事我往后排。'
    case 'stock':return hit?'林听雨 · '+name+'那层架子空出了一截。谁都没往里塞东西。我把我们第一张手写的出库单摆了进去。':
      t.fines?'林听雨 · '+name+'的赔付单压在货架上。下一轮先把要交的几箱拨出来，别跟零售混在一起。':
      t.working<3?'林听雨 · '+name+'出库的几天，我都在架子上贴了日期。下次别只赶一趟，留几箱分着走。':'林听雨 · '+name+'的箱子在原地又过了个周末。先随单补货吧，我想看一回货架后面那扇窗。'
    case 'floor':return hit?'夏岚 · 窗外那栋楼又多了一层。我们还在这儿，送去客户手里的货，一批也没少。':
      t.maxFloors>t.floors?'夏岚 · 多租的楼面也有用处。把这几周的出货和租金抄下来，下一轮咱们看看划不划算。':'夏岚 · 先别急着签租约。看看究竟是机器等人，还是做完的货在等车。'
    case 'listed':return hit?'许曼宁 · 我把回信写了两份。给股东的那份有利润表，给客户的那份，附了发货记录。':
      t.fines?'许曼宁 · 我把赔付单订在第一张。等把欠过的货讲明白了，再谈报表上的数字。':'许曼宁 · 我把融资那栏遮上了。靠我们自己做出来的芯片，离上回许的数还差一点。'
  }
}

const whole=(n:number,low=0,high=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=low&&n<=high
function valid(t:Challenge,week:number,finished:boolean){
  if(!t||typeof t.kind!=='string'||!Object.hasOwn(targetNames,t.kind)||!whole(t.start,33,week)||
    !whole(t.elapsed,0,4)||(t.elapsed===4)!==finished||(finished?t.start+4>week:t.start+t.elapsed!==week)||
    ![t.initial,t.target,t.team,t.floors,t.fines,t.units,t.stock,t.crew,t.pay].every(n=>whole(n))||
    !whole(t.net,Number.MIN_SAFE_INTEGER)||!whole(t.maxFloors,t.floors)||
    ![t.maintenance,t.negative,t.working].every(n=>whole(n,0,t.elapsed))||
    t.leader!==undefined&&(!finished||!skus.includes(t.leader))||t.loss!==undefined&&t.loss!==true)return false
  if(t.kind==='stock')return !!t.sku&&skus.includes(t.sku)&&t.target<t.initial
  return t.sku===undefined&&!t.initial&&!t.stock&&(t.kind==='care'?t.target===2:t.target>0)
}
export function validGoals(b:Growth){
  const a=b.after,v=a?.goals
  if(!a||v===undefined)return true
  if(!v||!Array.isArray(v.archive)||v.archive.length>4||v.quiet!==undefined&&v.quiet!==true||
    v.active!==undefined&&(v.quiet||!valid(v.active,a.week,false)))return false
  return v.archive.every((t,i)=>valid(t,a.week,true)&&t.start+4<=(v.archive[i+1]?.start??v.active?.start??a.week))
}
