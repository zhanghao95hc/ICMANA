// Executed after the existing mixed-market replays, starting a fresh company.
// Never mutate a fixture to unlock a product or skip delivery.
import assert from 'node:assert/strict'
import {recipeOf,bankAtClose} from '../src/board.ts'
import {letters,followChoices} from '../src/fieldNotes.ts'
import {dueWeek,pilotBid,qualifies,reticle,receiptTotals,shuttleIds,suggestMask,trialLayout,trimLimit} from '../src/foundry.ts'
import {creditBlocked,industryForecast,runCompanyWeek} from '../src/industry.ts'
import {maxPrice,minPrice,paceLimit,rivalPrice} from '../src/market.ts'
import {changes,trajectory} from '../src/outlook.ts'
import {skus,clamp,turn,funds} from '../src/venture.ts'

export function exerciseLots({story,expand,act,checkWeek,checkpoint}){
  let g=story(12)
  const snapshots=JSON.stringify(g.reports),cash=g.cash
  const count={bookings:0,pickups:0,followups:0,received:0,losses:0,fees:0,charged:0,waste:0,closes:0,peak:0,booked:{},visits:0}
  for(let w=33;w<=156;w++){
    if(w<=44)g=expand(g,w)
    else{
      const selling=g.growth.projects.filter(qualifies)
      const plan=Object.fromEntries(selling.map(p=>[p.id,{
        ...recipeOf(p),pace:paceLimit(p),policy:'demand',
        price:clamp(rivalPrice(p,w,g.growth),minPrice(p),maxPrice(p))
      }]))
      const updates=changes(g,plan)
      if(updates.length)g=act(g,{kind:'batch',updates},true)
      if(w%4===1)g=act(g,{kind:'track'},true)
      if(w%5===0)g=act(g,{kind:'supply',id:skus[w%8],deal:'local'})
      if(w%3===2)g=act(g,{kind:'revise',id:skus[w%8],variant:w%2?'eco':'compact'})
      if(w<=153&&!g.growth.wafer){
        const bids=selling.flatMap(p=>pilotBid(w,p.id)??[]).sort((a,b)=>Number(!!g.growth.fieldNotes?.[a.id])-Number(!!g.growth.fieldNotes?.[b.id]))
        const bid=bids.find(b=>!g.growth.fieldNotes?.[b.id])??bids[w%bids.length]
        if(bid){
          const {run,mask:first,short}=trialLayout(bid.id,w,shuttleIds[bid.delay],trimLimit(g.growth))
          assert.equal(short,0,JSON.stringify(bid))
          const offer={id:bid.id,need:bid.qty}
          const spares=selling.filter(p=>p.id!==bid.id).map(p=>({id:p.id,need:3}))
          const mix=suggestMask([offer,...spares],w,run,trimLimit(g.growth))
          const valid=reticle({...mix,run,week:w}).lines.some(l=>l.id===bid.id&&l.good>=bid.qty)
          const mask={...(valid?mix:first),pilot:bid.id}
          const book={kind:'book',run,mask}
          const previous=g
          g=act(g,book,true)
          assert.deepEqual(act(g,{kind:'unbook'},true),previous)
          const result=reticle(g.growth.wafer)
          count.bookings++
          count.fees+=result.fee
          count.losses+=result.loss
          count.peak=Math.max(count.peak,result.area)
          count.booked[run]=(count.booked[run]??0)+1
        }
      }
      for(const id of letters(g.growth)){
        if(g.growth.fieldNotes[id].plan)continue
        const kind=followChoices[skus.indexOf(id)%2]
        const d={kind:'follow',id,choice:kind}
        const changed=act(g,d)
        if(changed!==g){
          count.followups++
          assert.equal(act(changed,d),changed)
          g=changed
        }
      }
    }
    assert.equal(creditBlocked(g),false,'unexpected credit block W'+w)
    const before=g.growth.wafer,hasReceipt=before&&dueWeek(before)===w
    const forecast=industryForecast(g),pred=bankAtClose(g),preview=trajectory(g)
    assert.deepEqual(preview.rows[0].r,forecast.closing)
    for(const [i,f] of forecast.lines.entries()){
      const {record:r,sample,deal,parts,promotion,storage,tools,planning}=f
      const p=g.growth.projects[i]
      const {fee=0,received=0,waste=0}=r.wafer??{}
      assert.equal(r.stock,p.stock+received+r.made-r.sold)
      assert.equal(r.receipts,deal.revenue+(sample?.total??0)+(r.sold-deal.direct-(sample?.qty??0))*r.price)
      assert.equal(r.cost,parts+promotion+storage+tools+planning+deal.fine+fee)
      count.received+=received
      count.charged+=fee
      count.waste+=waste
      if(sample)count.pickups++
    }
    g=runCompanyWeek(g)
    assert.equal(turn(g),w+1)
    assert.equal(funds(g),pred)
    assert.deepEqual(g.growth.history.at(-1),forecast.closing)
    if(hasReceipt){
      const last=g.growth.lastWafer
      assert.deepEqual(last.order,before)
      const result=receiptTotals(last)
      assert.equal(result.received+result.waste+result.loss,result.total)
    }
    if(w%4===0&&w>45)assert.equal(g.growth.benchmark.actual.length,4)
    checkWeek(g)
    if(w%3===0||hasReceipt){g=checkpoint(g);count.visits++}
    count.closes++
  }
  assert.deepEqual(Object.keys(count.booked).sort(),[...shuttleIds].sort())
  assert.ok(count.bookings>=40)
  assert.equal(count.bookings,count.pickups)
  assert.equal(count.fees,count.charged)
  assert.equal(count.followups,8)
  assert.equal(letters(g.growth).length,8)
  assert.equal(g.cash,cash)
  assert.equal(JSON.stringify(g.reports),snapshots)
  console.log('PASS 8 products and prototype buyers',JSON.stringify(count))
  return g
}
