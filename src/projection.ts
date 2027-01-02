import {horizon,measure} from './benchmark.ts'
import type {Benchmark} from './benchmark.ts'
import {creditLimit,settleIndustry} from './industry.ts'
import {campaignWeeks} from './model.ts'
import type {Game} from './model.ts'
import {forecastCash,preview} from './rules.ts'
import {coreExpenses} from './enterprise.ts'
import {business,turn} from './venture.ts'
import type {Sku} from './venture.ts'
import {workingOn} from './departments.ts'

function* projectWeeks(initial:Game,limit:number){
  // No story is chosen here. Keep the current appointments in the first
  // estimate, then roll only the venture ledger, using real settlement code.
  const g={...(initial.phase==='plan'?preview(initial):initial),growth:structuredClone(business(initial)),entries:[] as string[]}
  const b=g.growth
  for(let i=0;i<limit;i++){
    const forecast=settleIndustry(g)
    if(!forecast)break
    // The first week retains planned actions and known receipts. In a later
    // story week carry the fixed office costs alongside the actual new venture
    // close. When crossing week 32 use that same cash for overdraft checks.
    if(!b.after&&initial.phase==='plan'){
      if(i===0)g.cash=forecastCash(initial).amount
      else g.cash-=coreExpenses(g)
    }
    yield {forecast,balance:b.after?.cash,cash:b.after?.cash??g.cash}
    if(b.after){
      b.after.week++
      b.after.spent=0
      b.after.notes=[]
    }else if(g.week===campaignWeeks){
      b.after={week:campaignWeeks+1,cash:g.cash,spent:0,mode:'service',notes:[]}
    }else g.week++
    g.entries=[]
  }
}

// Projected deliveries and dates use exactly the same closes. This keeps
// one-off lab support, shifts, experience, wear and automatic service in sync.
export function weeksToLaunch(g:Game){
  const eta:Partial<Record<Sku,number>>={}
  const waiting=new Set(business(g).projects.filter(p=>workingOn(p)&&!p.paused).map(p=>p.id))
  if(!waiting.size)return eta
  let w=0
  for(const {forecast} of projectWeeks(g,24)){
    w++
    for(const f of forecast.lines)if(f.lab.finish){
      eta[f.next.id]=w
      waiting.delete(f.next.id)
    }
    if(!waiting.size)break
  }
  return eta
}
export function trajectory(initial:Game){
  const rows=[]
  let net=0,receipts=0,short=0,channel=0,fines=0,waste=0,stock=0
  let blocked:number|undefined
  for(const {forecast,balance,cash} of projectWeeks(initial,horizon)){
    const {closing:r,change}=forecast
    const {short:gap,channel:excess,fines:fine,waste:scrap,stock:end}=measure(r)
    stock=end
    net+=r.net
    receipts+=r.receipts
    short+=gap
    channel+=excess
    fines+=fine
    waste+=scrap
    rows.push({r,cash,short:gap,channel:excess,fines:fine,waste:scrap,stock})
    if(balance!==undefined&&balance< -creditLimit&&change<=0)blocked??=r.week
  }
  return {net,receipts,short,channel,stock,fines,waste,blocked,rows}
}
export type Outlook=ReturnType<typeof trajectory>
export function benchmark(g:Game):Benchmark{
  const products=business(g).projects.filter(p=>!p.paused).map(p=>p.id)
  return {week:turn(g),products,expected:trajectory(g).rows.map(({r})=>measure(r)),actual:[]}
}
