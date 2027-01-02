import {boardQuote,recipeOf} from './board.ts'
import {shortfall,unreachable} from './benchmark.ts'
import {qualifies} from './foundry.ts'
import {committed,maxPrice,minPrice,paceLimit} from './market.ts'
import {sameRecipe} from './outlook.ts'
import {trajectory} from './projection.ts'
import type {Outlook} from './projection.ts'
import type {Game} from './model.ts'
import {business,clamp,funds,policies} from './venture.ts'
import type {LineResult,Recipe} from './venture.ts'

export function liquidity(g:Game,trial:Outlook){
  const live=!!g.growth?.after
  let balance=funds(g)
  let minimum=trial.rows.length?Infinity:balance,at=trial.rows[0]?.r.week??g.week
  // Never reconstruct a trial week from the current, unapplied recipe.
  const rows=trial.rows.map(({r,cash})=>{
    balance=cash
    if(balance<minimum){minimum=balance;at=r.week}
    return {week:r.week,balance}
  })
  return {rows,minimum,at,live,ending:balance}
}

export function diagnosis(line:LineResult){
  const deal=committed(line)
  const gap=shortfall(line),channel=unreachable(line)
  if(!line.edition||!line.cap)return
  if(deal.fine)return {type:'penalty',title:'直供还欠 '+(deal.quota-deal.direct)+' 批',detail:'本期赔付 '+deal.fine+' 万。先看可交数量和制造人手。'}
  if(gap)return {type:'short',title:'缺货 '+gap+' 批',detail:'这部分有渠道能接。'+(channel?'另有 '+channel+' 批询价受渠道限制。':'先看生产上限和可用制造人手。')}
  if(channel)return {type:'reach',title:'渠道少覆盖 '+channel+' 批',detail:'在现有报价和渠道下，多投产也无法接住这些询价。'}
  if(line.stock)return {type:'stock',title:'库存 '+line.stock+' 批',detail:'这批货的仓储费为 '+Math.ceil(line.stock/8)+' 万。随单和备货策略只在实际投产时收调度费。'}
  if(line.demand===0)return {type:'price',title:'没有询价',detail:'对照同行价格和当前行业行情。'}
  return
}

export function compareResponse(g:Game,line:LineResult){
  const problem=diagnosis(line)
  const p=business(g).projects.find(x=>x.id===line.id)
  if(!p||!qualifies(p)||!problem)return
  const base=recipeOf(p)
  const next:Recipe[]=[]
  const tryRecipe=(patch:Partial<Recipe>)=>{
    const recipe={...base,...patch}
    if(!sameRecipe(recipe,base)&&!next.some(item=>sameRecipe(item,recipe)))next.push(recipe)
  }
  const shortage=problem.type==='short'||problem.type==='penalty'
  if(shortage){
    for(const policy of ['buffer','demand','fixed'] as const){
      tryRecipe({pace:paceLimit(p),policy})
      tryRecipe({pace:paceLimit(p),priority:3,policy})
    }
  }else if(problem.type==='reach'){
    tryRecipe({priority:3})
    tryRecipe({price:Math.min(p.price+1,maxPrice(p)),policy:'demand'})
    tryRecipe({policy:'buffer'})
  }else{
    tryRecipe({policy:'demand'})
    tryRecipe({policy:'buffer'})
    tryRecipe({policy:'demand',price:clamp(line.rival,minPrice(p),maxPrice(p))})
    if(problem.type==='price')tryRecipe({price:Math.max(p.price-1,minPrice(p))})
  }
  const current=trajectory(g),currentFloor=liquidity(g,current)
  const options=next.flatMap(recipe=>{
    const q=boardQuote(g,{kind:'batch',updates:[{id:p.id,recipe}]})
    if(q.reason)return []
    const alt=trajectory(q.next)
    const floor=liquidity(q.next,alt)
    const detail=[
      recipe.policy!==base.policy?policies[recipe.policy??'fixed'].name:'',
      recipe.pace!==base.pace?'上限 '+recipe.pace+' 批':'',
      recipe.priority!==base.priority?'调度优先 '+recipe.priority:'',
      recipe.price!==base.price?'每批 '+recipe.price+' 万':''
    ].filter(Boolean).join(' · ')
    return [{recipe,alt,floor,detail}]
  })
  options.sort((a,b)=>Number(!!a.alt.blocked)-Number(!!b.alt.blocked)||
    a.alt.fines-b.alt.fines||(shortage?a.alt.short-b.alt.short:0)||b.alt.net-a.alt.net||b.floor.minimum-a.floor.minimum)
  const best=options[0]
  if(!best)return
  return {current,currentFloor,problem,base,...best}
}
