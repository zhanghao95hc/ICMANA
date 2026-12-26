import {comparePlan} from './agenda.ts'
import {schedule} from './engine.ts'
import {reason} from './rules.ts'
import {coast,sequel} from './model.ts'
import type {ActionId,Game} from './model.ts'

// A single row is a hypothetical addition to the existing plan. Use the
// same accounts as A/B planning, including the reserve for island sensors.
export function actionReadout(g:Game,id:ActionId){
  const chosen=schedule(g,{id})
  if(chosen===g)return
  const {closing,ships,goals,tape,next,ready}=comparePlan(g,chosen.plan)
  const cash=closing.cash
  const flag=(text:string,tone:'warn'|'met'|'plain'='plain')=>({cash,text,tone})
  if(cash<0)return flag('周转有风险','warn')
  if(tape?.ready)return flag('可签流片','met')
  if(tape&&ready&&tape.balance<0)return flag('流片款差 '+(-tape.balance)+' 万','warn')
  if(next?.by===id&&!g.plan.some(a=>a.id===id))return flag('符合结对试作','met')
  if(!g.tapeWeek){
    if(g.design<30&&chosen.plan.length===1&&!reason(chosen,{id:'layout'}))return flag('可接版图实现','met')
    if(goals.length&&ready)return flag(tape?'研发已达标':'授权进度达标','met')
    if(goals.length&&g.week>=7){
      const behind=goals.filter(k=>k.next<k.goal).sort((a,b)=>(b.goal-b.next)-(a.goal-a.next))[0]
      if(behind)return flag(behind.name+'差 '+(behind.goal-behind.next)+'%')
    }
  }else{
    if(ready)return flag('交付目标已达','met')
    if(coast(closing)&&!ships&&closing.stock&&closing.isles.reserve)return flag('留货 '+Math.min(closing.stock,closing.isles.reserve)+' 批')
    if(ships)return flag((coast(g)?'外售 ':'交付 ')+ships+' 批')
    if(sequel(g)&&!coast(g)&&closing.company.quality<goals[0].goal)return flag('认证 '+closing.company.quality+'%')
    if(closing.stock&&!closing.orders)return flag('待接单 '+closing.stock+' 批')
    if(closing.orders&&!closing.stock)return flag('待生产 '+closing.orders+' 批')
  }
  return flag('士气 '+closing.morale,closing.morale<40?'warn':'plain')
}
