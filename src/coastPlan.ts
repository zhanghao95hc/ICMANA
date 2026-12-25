import type { Game } from './model.ts'
import { campaignWeeks, coast } from './model.ts'
import { allClips, coastForecast, islands, linked, modes, objective, sites, station, stationCost, weather } from './coast.ts'
import type { Mode, Site } from './coast.ts'
import { sail, sailLock } from './voyage.ts'
import { forecastCash } from './rules.ts'

// Hold current staff, upgrades and stations fixed. The weather calendar and
// spent batteries evolve. No future action, plot bonus or top-up is assumed.
export function listeningPlan(g:Game,mode:Mode){
  const copy={...g,isles:g.isles&&{...g.isles,stations:g.isles.stations.map(s=>({...s}))}}
  const weeks=[]
  const target=objective(g).clips
  let clips=allClips(g)
  if(coast(copy))for(;copy.week<=campaignWeeks;copy.week++){
    const frame=coastForecast(copy,mode)
    for(const [i,r] of frame.readings.entries())copy.isles.stations[i].power=r.power
    clips+=frame.clips
    weeks.push({week:copy.week,sky:weather(copy.week),active:frame.active,clips:frame.clips,total:clips})
  }
  return {mode,clips,need:Math.max(0,target-clips),weeks}
}

export function scenarios(g:Game){
  const plans=modes.map(m=>listeningPlan(g,m))
  const selected=plans.find(s=>s.mode===g.isles?.mode)??plans[0]
  const best=plans.reduce((a,b)=>a.clips>=b.clips?a:b,selected)
  return {plans,selected,best}
}

export function nextStation(g:Game){
  if(!coast(g)||g.isles.stations.length>=objective(g).sites)return
  const id=sites.filter(k=>!station(g,k)&&linked(g,k)).sort((a,b)=>stationCost(g,a).parts-stationCost(g,b).parts)[0]
  if(!id)return
  const {parts,cash}=stationCost(g,id)
  const lock=sailLock(g,{kind:'erect',id})
  const reserve=parts<=15?15:30
  return {id,name:islands[id].name,parts,cash,lock,reserve,can:!lock}
}

export function stationImpact(g:Game,id:Site){
  if(!coast(g))return
  const next=sail(g,{kind:'erect',id})
  if(next===g)return
  const before=forecastCash(g),after=forecastCash(next)
  const current=listeningPlan(g,g.isles.mode),built=listeningPlan(next,g.isles.mode)
  return {
    ships:after.ships,foregone:before.ships-after.ships,cash:after.amount,
    gain:built.clips-current.clips,clips:built.clips,need:built.need
  }
}
