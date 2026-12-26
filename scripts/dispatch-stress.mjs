import assert from 'node:assert/strict'
import {bankAtClose,recipeOf} from '../src/board.ts'
import {dispatchNotice} from '../src/delivery.ts'
import {creditBlocked,industryForecast,runCompanyWeek} from '../src/industry.ts'
import {channelsFor,marketReaction,maxPrice,minPrice,paceLimit,rivalPrice,termsFor} from '../src/market.ts'
import {compareSchedules} from '../src/orderPreview.ts'
import {changes} from '../src/outlook.ts'
import {spotOpportunity,spotModes} from '../src/spot.ts'
import {clamp,funds,loadPlans,returnPlans,skus,turn} from '../src/venture.ts'

// Use only normal management actions, including the same counteroffers the
// player sees. Each path spans repeated turnover of the 12-week sales ledger.
export function exerciseDispatch({story,expand,act,checkWeek,checkpoint}){
  const totals={weeks:0,products:0,orders:0,loads:{},returns:{},spot:{},quotes:0,overlap:0,signals:0,misses:0,checks:0}
  const customers=new Set(),products=new Set()
  const count=(group,k)=>{group[k]=(group[k]??0)+1}
  for(let i=0;i<4;i++){
    let g=story(16+i)
    const original=JSON.stringify([g.reports,g.cash,g.daybook,g.growth.after.delivery])
    for(let w=33;w<=44;w++)g=runCompanyWeek(expand(g,w))
    assert.equal(turn(g),45)
    for(let week=45;week<=156;week++){
      const plan={}
      for(const [n,p] of g.growth.projects.entries()){
        const r=week+3*n+i
        plan[p.id]={...recipeOf(p),policy:r%3===0?'demand':'buffer',
          pace:r%11===0?0:paceLimit(p),price:clamp(rivalPrice(p,week,g.growth)+r%3-1,minPrice(p),maxPrice(p))}
      }
      const updates=changes(g,plan)
      if(updates.length)g=act(g,{kind:'batch',updates},true)
      const ask=spotOpportunity(g)
      if(ask){
        customers.add(ask.buyer.name)
        const mode=spotModes[Math.floor(week/4+i)%2]
        for(const how of [mode,...spotModes.filter(k=>k!==mode)]){
          const cmd={kind:'spot',id:ask.id,week,mode:how}
          const next=act(g,cmd)
          if(next===g)continue
          g=next
          assert.equal(act(g,cmd),g)
          count(totals.spot,how)
          break
        }
      }
      const visits=dispatchNotice(g).visits
      const start=(week+i)%skus.length
      const free=[...skus.slice(start),...skus.slice(0,start)].filter(id=>!g.growth.projects.find(p=>p.id===id).supply)
      const offerFirst=ask&&free.includes(ask.id)?[ask.id]:[]
      const order=new Set([...offerFirst,...visits.map(v=>v.id),...free])
      let placed=0
      for(const id of order){
        if(placed>=2)break
        const v=visits.find(v=>v.id===id)?.visit
        const loads=loadPlans[(week+i+placed)%3]
        const renewal=v?{source:v.deal.signed,plan:v.plans[(week+placed+i)%v.plans.length]}:undefined
        const bid={kind:'supply',id,deal:v?.deal.kind??(week%4===0?'group':'local'),renewal,loads}
        const next=act(g,bid)
        if(next===g)continue
        if((week+placed)%7===0){
          const p=g.growth.projects.find(p=>p.id===id)
          const prediction=compareSchedules(g,p,bid)[loads].rows[0]
          const line=industryForecast(next).lines.find(l=>l.record.id===id)
          assert.equal(line.deal.quota,prediction.quota)
          assert.equal(line.deal.direct,prediction.direct)
          assert.equal(line.deal.fine,prediction.fine)
          assert.equal(line.record.stock,prediction.stock)
          totals.quotes++
        }
        products.add(id)
        count(totals.loads,loads)
        if(renewal)count(totals.returns,renewal.plan)
        totals.orders++
        g=next
        placed++
      }
      if(week%8===0||ask){g=checkpoint(g);totals.checks++}
      if(creditBlocked(g))g=act(g,{kind:'reorganize'},true)
      const expected=industryForecast(g),balance=bankAtClose(g)
      for(const [n,line] of expected.lines.entries()){
        const r=line.record,p=g.growth.projects[n]
        const {deal,spot,spotCash,retail,retailCash,needed}=channelsFor(r)
        assert.equal(r.id,p.id)
        assert.equal(r.stock+r.sold,p.stock+r.made)
        assert.ok(retail>=0&&retail<=needed)
        assert.equal(r.sold,spot+deal.direct+retail)
        assert.equal(r.receipts,spotCash+retailCash+deal.revenue)
        assert.deepEqual(r.reaction,marketReaction(r.id,week,g.growth.history))
        if(r.supply){
          const t=termsFor(r.id,r.supply)
          assert.equal(deal.quota,t.loads[week-r.supply.signed])
          assert.equal(deal.fine,(deal.quota-deal.direct)*t.penalty)
        }
        if(r.spot&&r.supply)totals.overlap++
        if(deal.fine)totals.misses++
        if(r.reaction)totals.signals++
        totals.products++
      }
      g=runCompanyWeek(g)
      assert.equal(turn(g),week+1)
      assert.equal(balance,funds(g))
      assert.deepEqual(g.growth.history.at(-1),expected.closing)
      assert.ok(g.growth.projects.every(p=>!p.spot))
      checkWeek(g)
      totals.weeks++
    }
    g=checkpoint(g)
    assert.equal(JSON.stringify([g.reports,g.cash,g.daybook,g.growth.after.delivery]),original)
  }
  console.log('Order books',JSON.stringify({...totals,buyers:customers.size,lines:products.size}))
  assert.equal(products.size,skus.length)
  assert.ok(totals.overlap&&totals.misses&&totals.signals&&totals.quotes)
  for(const k of loadPlans)assert.ok(totals.loads[k],k)
  for(const k of returnPlans)assert.ok(totals.returns[k],k)
  for(const k of spotModes)assert.ok(totals.spot[k],k)
}
