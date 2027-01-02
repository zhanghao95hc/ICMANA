import {campaignWeeks,coast} from './model.ts'
import type {Game} from './model.ts'
import {allClips,islands,objective,serviceCost,station,stationCost,stationModes} from './coast.ts'
import type {Site} from './coast.ts'
import {listeningPlan,nextStation,scenarios} from './coastPlan.ts'
import {projectAccounts} from './engine.ts'
import {sail,sailLock} from './voyage.ts'

// Reuse the live settlement for this week, including retained stock and
// staff costs. Never play a story or assume a second build or a puzzle win.
export function buildingWindow(g:Game,id:Site|undefined=nextStation(g)?.id){
  if(!id||!coast(g)||g.phase!=='plan'||station(g,id))return
  const order={kind:'erect',id} as const
  const base=projectAccounts(g)
  const hold=listeningPlan(g,g.isles.mode)
  const price=stationCost(g,id)
  const quote=(state:Game)=>{
    const lock=sailLock(state,order)
    if(lock)return {lock}
    const built=sail(state,order)
    const outcome=listeningPlan(built,g.isles!.mode)
    const s=station(built,id)!
    s.tuned=true // sail produced an independent copy. No tuning payout is booked.
    const tuned=listeningPlan(built,g.isles!.mode)
    s.tuned=false
    return {lock:'',clips:outcome.clips,need:outcome.need,tuned:tuned.clips,close:state===g?projectAccounts(built):base}
  }
  const today=quote(g)
  const delayed=g.week>=campaignWeeks?{lock:'已到验收周'}:base.cash<0?{lock:'预计周末需先周转'}:quote({
    ...base,phase:'plan',week:g.week+1,plan:[],company:{...base.company,spent:0}
  })
  const lost=today.clips!==undefined&&delayed.clips!==undefined?today.clips-delayed.clips:undefined
  return {id,...price,name:islands[id].name,hold:hold.clips,week:g.week,
    now:today,later:delayed,lost,stock:base.stock,balance:base.cash,ships:base.shipped-g.shipped,
    foregone:today.close?base.shipped-today.close.shipped:undefined}
}

export function recoveryOptions(g:Game){
  if(!coast(g)||g.phase!=='plan'||!g.isles.stations.length)return
  const {selected,best}=scenarios(g)
  const target=objective(g)
  const options:{name:string,detail:string,total:number,site?:Site}[]=[]
  if(best.clips>selected.clips)options.push({name:'切到'+stationModes[best.mode].name,detail:'随时可换档',total:best.clips})
  const fill=sail(g,{kind:'service'})
  if(fill!==g){
    const result=listeningPlan(fill,g.isles.mode)
    if(result.clips>selected.clips)options.push({name:'现在补能',detail:serviceCost(g)+' 万 · 1 事务',total:result.clips})
  }
  for(const s of g.isles.stations){
    if(s.tuned)continue
    const updated={...g,isles:{...g.isles,stations:g.isles.stations.map(t=>t===s?{...t,tuned:true}:t)}}
    const total=listeningPlan(updated,g.isles.mode).clips
    if(total>selected.clips)options.push({name:'调谐'+islands[s.site].name,detail:'假设成功 · 不占事务',total,site:s.site})
  }
  const ordered=options.sort((a,b)=>b.total-a.total)
  return {options:ordered,minimum:target.clips,forecast:selected.clips,need:selected.need,actual:allClips(g)}
}
