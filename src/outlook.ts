import {boardQuote,recipeOf} from './board.ts'
import {qualifies} from './foundry.ts'
import {trajectory} from './projection.ts'
import {maxPrice,minPrice,paceLimit,rivalPrice} from './market.ts'
import type {Game} from './model.ts'
import {business,clamp,policyIds,turn} from './venture.ts'
import type {Project,Recipe,Sku} from './venture.ts'

export {trajectory}
export type {Outlook} from './projection.ts'
export {shortfall,unreachable} from './benchmark.ts'
export type Plan=Partial<Record<Sku,Recipe>>
export const sameRecipe=(a:Recipe,b:Recipe)=>a.ads===b.ads&&a.price===b.price&&a.priority===b.priority&&a.pace===b.pace&&(a.policy??'fixed')===(b.policy??'fixed')
export function changes(g:Game,plan:Plan){
  return business(g).projects.filter(qualifies).flatMap(p=>{
    const recipe=plan[p.id]
    return recipe&&!sameRecipe(p,recipe)?[{id:p.id,recipe}]:[]
  })
}
export function proposal(g:Game,plan:Plan){
  const updates=changes(g,plan)
  return boardQuote(g,{kind:'batch',updates})
}
export const presets={
  match:{name:'跟随同行',detail:'将各款零售价调到本周同行价，之后保持不变。'},
  lean:{name:'消化库存',detail:'各款改为随单投产。先用库存，补齐能成交的缺口，保留现有上限。'},
  fill:{name:'优先交付',detail:'各款上限放开并保留备货，优先调度有长单的项目。'}
} as const
export type Preset=keyof typeof presets
export const presetIds=Object.keys(presets) as Preset[]
export function scenario(g:Game,key:Preset):Plan{
  const b=business(g),plan:Plan={}
  for(const p of b.projects.filter(qualifies)){
    const r=recipeOf(p)
    if(key==='match')r.price=clamp(rivalPrice(p,turn(g),b),minPrice(p),maxPrice(p))
    if(key==='lean')r.policy='demand'
    if(key==='fill'){
      r.policy='buffer'
      r.priority=p.supply?3:2
      r.pace=paceLimit(p)
    }
    plan[p.id]=r
  }
  return plan
}
// Explore only nearby prices for one chip. Keep the proposed budget, cap,
// staffing and other chips fixed. A tie never forces an unnecessary change.
export function comparePrices(g:Game,p:Project,plan:Plan){
  const base=plan[p.id]??recipeOf(p)
  const options=[]
  for(let price=Math.max(minPrice(p),base.price-2);price<=Math.min(maxPrice(p),base.price+2);price++){
    let best
    for(const policy of policyIds){
      const recipe={...base,price,policy}
      const {net,fines,short,stock,blocked}=trajectory(proposal(g,{...plan,[p.id]:recipe}).next)
      const candidate={recipe,net,fines,short,stock,blocked}
      if(!best||best.blocked&&!blocked||!!blocked===!!best.blocked&&(net>best.net||net===best.net&&policy===(base.policy??'fixed')))best=candidate
    }
    if(best)options.push(best)
  }
  return options
}
