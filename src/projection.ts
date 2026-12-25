import {horizon,measure} from './benchmark.ts'
import type {Benchmark} from './benchmark.ts'
import {creditLimit,settleIndustry} from './industry.ts'
import {campaignWeeks} from './model.ts'
import type {Game} from './model.ts'
import {preview} from './rules.ts'
import {business,turn} from './venture.ts'

export function trajectory(initial:Game){
  // No story is chosen here. Keep the current appointments in the first
  // estimate, then roll only the venture ledger, using real settlement code.
  const g={...(initial.phase==='plan'?preview(initial):initial),growth:structuredClone(business(initial)),entries:[] as string[]}
  const b=g.growth
  const rows=[]
  let net=0,receipts=0,short=0,channel=0,fines=0,waste=0,stock=0
  let blocked:number|undefined
  for(let i=0;i<horizon;i++){
    const forecast=settleIndustry(g)
    if(!forecast)break
    const {closing:r,change}=forecast
    const {short:gap,channel:excess,fines:fine,waste:scrap,stock:end}=measure(r)
    stock=end
    net+=r.net
    receipts+=r.receipts
    short+=gap
    channel+=excess
    fines+=fine
    waste+=scrap
    rows.push({r,short:gap,channel:excess,fines:fine,waste:scrap,stock})
    if(b.after){
      if(b.after.cash< -creditLimit&&change<=0)blocked??=r.week
      b.after.week++
      b.after.spent=0
      b.after.notes=[]
    }else if(g.week===campaignWeeks){
      b.after={week:campaignWeeks+1,cash:g.cash,spent:0,mode:'service',notes:[]}
    }else g.week++
    g.entries=[]
  }
  return {net,receipts,short,channel,stock,fines,waste,blocked,rows}
}
export type Outlook=ReturnType<typeof trajectory>
export function benchmark(g:Game):Benchmark{
  const products=business(g).projects.filter(p=>!p.paused).map(p=>p.id)
  return {week:turn(g),products,expected:trajectory(g).rows.map(({r})=>measure(r)),actual:[]}
}
