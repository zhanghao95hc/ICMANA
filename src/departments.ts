import { built, employed, hired, senior, tasks } from './enterprise.ts'
import { profiles } from './model.ts'
import type { Building, Game, Staff } from './model.ts'
import { business, byDept, campuses, catalogue, clamp, count, departments, deptIds, emptyCrew, shifts, sites, turn, variants } from './venture.ts'
import type { Crew, Dept, Growth, Project, Site, Sku } from './venture.ts'

export const seatsIn = (g:Game,k:Site,b=business(g)) => {
  const shared=k==='bay'?6+4*Number(built(g,'annex')):k==='river'?4*Number(built(g,'branch'))+4*Number(built(g,'workshop')):0
  return shared+campuses[k].seats*b.sites[k].floors
}
export const capacityLock = (g:Game,id:Building) => {
  if(!g.growth||!['branch','annex','workshop'].includes(id))return ''
  const site=id==='annex'?'bay':'river'
  const next={...g,company:{...g.company,built:g.company.built.filter(k=>k!==id)}}
  if(site==='river'&&id==='branch'&&g.growth.sites.river.floors)return '先退租栖川试制港的楼层'
  return count(g.growth.sites[site].crew)>seatsIn(next,site)?'先在公司管理中调走超额的普通员工':''
}
export function campusLock(g:Game,id:Site){
  const place=campuses[id]
  if(turn(g)<place.week)return '第 '+place.week+' 周起可进驻'
  if(id==='river'&&!built(g,'branch')&&!g.growth?.after)return '先在办公室开设栖川分部'
  return ''
}
export const floorPrice = (b:Growth,k:Site) => campuses[k].fee+4*b.sites[k].floors
export const floors = (b:Growth) => sites.reduce((s,k)=>s+b.sites[k].floors,0)
export const rent = (b:Growth) => sites.reduce((s,k)=>s+b.sites[k].floors*campuses[k].rent,0)
export const capacity = (g:Game) => sites.reduce((s,k)=>s+seatsIn(g,k),0)
export const headcount = (b:Growth) => byDept(k=>sites.reduce((n,site)=>n+b.sites[site].crew[k],0))
export const seatsTaken = (b:Growth) => count(headcount(b))
export const companySize = (g:Game) => 4+employed(g).length+seatsTaken(business(g))
export const projectSeats = (b:Growth) => b.projects.filter(p=>!p.shelved).length
export const projectLimit = (b:Growth) => Math.min(8,2+floors(b))
export const boardActions = (g:Game) => g.growth?.after?Math.max(tasks(g),4):tasks(g)
export const leftToDo = (g:Game) => boardActions(g)-(g.growth?.after?.spent??g.company.spent)
export const degree = (xp:number) => Math.min(4,Math.floor(xp/8))
export const supervisor = (g:Game,k:Dept) => {
  const lead=g.growth?.teams[k].lead
  return lead&&hired(g,lead)?lead:departments[k].founder
}
export const supervisorName = (g:Game,k:Dept) => profiles[supervisor(g,k)].name
export function supervisors(g:Game,k:Dept):Staff[]{
  return employed(g).filter(id=>id===departments[k].specialist||id==='su'||k==='sales'&&id==='cheng')
}
export const wageCost = (b:Growth,k:Dept,n=headcount(b)[k]) => {
  const basic=n*departments[k].pay
  const extra=Math.ceil(basic*shifts[b.teams[k].shift].extra/100)
  return {basic,extra,total:basic+extra}
}
export const wageBill = (b:Growth) => {
  const c=headcount(b)
  return deptIds.reduce((s,k)=>s+wageCost(b,k,c[k]).total,0)
}
// Count only experienced employees already on the team. A new recruit
// carries no prior workload or training. An internal transfer retains both.
export function mixCrew(b:Growth,previous:Crew){
  const now=headcount(b)
  for(const k of deptIds){
    const t=b.teams[k]
    if(!now[k]){t.xp=0;t.stress=0}
    else if(now[k]>previous[k]){
      t.xp=Math.floor(t.xp*previous[k]/now[k])
      t.stress=Math.round(t.stress*previous[k]/now[k])
    }
  }
}
export const filingFee=8
export const disclosures = (b:Growth) => b.capital.listing?filingFee:0
export const overhead = (b:Growth) => wageBill(b)+rent(b)+disclosures(b)
export function efficiencyOf(g:Game,k:Dept,b=business(g)){
  const team=b.teams[k], schedule=shifts[team.shift], n=headcount(b)[k]
  const native=sites.reduce((s,t)=>s+(campuses[t].special===k?b.sites[t].crew[k]:0),0)
  const local=n?Math.round(24*native/n):0
  const chief=team.lead&&hired(g,team.lead)?team.lead:undefined
  const guide=chief&&chief!=='su'?senior(g,chief)?22:14:0
  const experience=degree(team.xp)*8
  const support=b.after?.mode==='research'&&(k==='rd'||k==='qa')?25:0
  const strain=Math.max(0,team.stress-25)
  const rate=Math.max(24,Math.round((100+local+guide+experience+support)*schedule.effort/100*(100-strain)/100))
  const nextStress=n?clamp(team.stress+schedule.stress-(chief==='su'?14:0),0,100):0
  const nextXp=n?Math.min(32,team.xp+schedule.xp):0
  return {n,rate,local,guide,experience,support,stress:team.stress,nextStress,nextXp}
}

export const workingOn = (p:Project) => !p.edition||p.revising
export const selling = (p:Project) => !p.paused&&p.edition>0
export const stageOf = (p:Project) => p.shelved?'封存':p.paused?'暂停':p.revising?'在售改版':p.edition?'在售':p.design>=goals(p).design?'验证':'研发'
export function goals(p:Project) {
  const spec=catalogue[p.id]
  const path=variants[p.target??'standard']
  return p.revising?{design:Math.ceil(spec.design*path.design/100),test:Math.ceil(spec.test*path.test/100)}:
    {design:spec.design,test:spec.test}
}
export const progressOf = (p:Project) => {
  const target=goals(p)
  return workingOn(p)?Math.floor(100*(p.design+p.test)/(target.design+target.test)):100
}
export function advanceLab(p:Project,power:Crew,extraTest=0,extraDesign=0){
  if(p.paused||!workingOn(p))return {design:p.design,test:p.test,finish:false}
  const target=goals(p)
  const design=Math.min(target.design,p.design+Math.round(power.rd*5)+extraDesign)
  // Simulation and design can proceed together. A build cannot be signed off
  // before there is matching circuitry to verify.
  const test=Math.min(Math.floor(design*target.test/target.design),p.test+Math.round(power.qa*5)+extraTest)
  return {design,test,finish:design===target.design&&test===target.test}
}
export const channels = (power:Crew,road:boolean) => Math.floor(power.sales*5)+(road?5:2)
const batchesPerWorker = (p:Project) => p.variant==='compact'?4.55:3.5
export const throughput = (power:Crew,p:Project) => Math.floor(power.fab*batchesPerWorker(p))
export const shortlist = (b:Growth) => b.projects.filter(p=>!p.paused)
export const pinned = (b:Growth,skip?:Sku) => byDept(k=>b.projects.reduce((n,p)=>n+(p.id!==skip&&!p.paused&&p.slots?p.slots[k]:0),0))

function wish(p:Project,k:Dept,rate:number,road:boolean){
  const lab=workingOn(p), running=selling(p), target=goals(p)
  if(k==='rd'||k==='qa'){
    const gap=k==='rd'?target.design-p.design:target.test-p.test
    return lab?Math.ceil(gap/Math.max(1,Math.round(rate*5/100))):Number(running&&k==='qa')
  }
  if(!running)return 0
  if(k==='fab')return Math.ceil(p.pace*100/rate/batchesPerWorker(p))
  const potential=Math.min(p.stock+p.pace,Math.ceil(catalogue[p.id].volume*2.4))
  return Math.ceil(Math.max(0,potential-(road?5:2))*100/rate/5)
}
export function staffing(g:Game,b=business(g)){
  const total=headcount(b),free={...total}
  const rates=byDept(k=>efficiencyOf(g,k,b).rate)
  const assignments:Partial<Record<Sku,Crew>>={}
  const auto=shortlist(b).filter(p=>!p.slots)
  for(const p of b.projects){
    const row=assignments[p.id]=p.paused||!p.slots?emptyCrew():{...p.slots}
    for(const k of deptIds)free[k]-=row[k]
  }
  // Largest unmet weighted share gets the next whole person. Pinned teams
  // stay put and never spend the same person on two products.
  for(const k of deptIds){
    const pool=auto.map(p=>({p,row:assignments[p.id]!,cap:wish(p,k,rates[k],b.after?.mode==='road')}))
    while(free[k]>0){
      let pick=undefined, best=0
      for(const item of pool){
        const value=item.p.priority/(item.row[k]+1)
        if(item.row[k]<item.cap&&value>best){pick=item;best=value}
      }
      if(!pick)break
      pick.row[k]++
      free[k]--
    }
  }
  const power=(row:Crew)=>byDept(k=>row[k]*rates[k]/100)
  return {total,free,rates,assignments,power}
}
export function mainSupport(g:Game){
  if(!g.growth||g.growth.after)return emptyCrew()
  const alloc=staffing(g)
  const spare=alloc.power(alloc.free)
  return byDept(k=>Math.min(k==='fab'?16:10,Math.round(spare[k]*(k==='fab'?4:k==='sales'?3:2))))
}
