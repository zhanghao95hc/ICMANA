import {collectNote,extraOutlets,followAt,letters,nextInvitation} from '../src/fieldNotes.ts'
import {dieLabel,pitch} from '../src/reticleArt.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {condition,currentFloor,fitOut,nextId,refit,storage} from '../src/workplace.ts'
import {officeAction} from '../src/officeActions.ts'
import {aggregate,measure,operating} from '../src/benchmark.ts'
import {people} from '../src/model.ts'
import {lampMemory,lampReady,lampTalk} from '../src/lampStories.ts'
import {propose} from '../src/advisor.ts'
import {boardQuote,decide,recipeOf} from '../src/board.ts'
import type {Decision} from '../src/board.ts'
import {nextWeek,projectAccounts,start} from '../src/engine.ts'
import {blankMask,cellCount,coordinate,dies,footprint,keepTrim,occupant,orderIssue,pilotBid,placementIssue,receiptTotals,reticle,shuttleIds,shuttles,suggestMask,trialLayout,trimLimit,weakSites} from '../src/foundry.ts'
import type {Die,Shuttle} from '../src/foundry.ts'
import {continueCompany,industryForecast,runCompanyWeek,settleIndustry} from '../src/industry.ts'
import {committed,marketReaction,maxStock,termsFor} from '../src/market.ts'
import type {Game} from '../src/model.ts'
import {comparePrices,presetIds,proposal,scenario,shortfall,trajectory,unreachable} from '../src/outlook.ts'
import {forecastCash} from '../src/rules.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {business,byDept,catalogue,freshProject,funds,newGrowth,skus,turn} from '../src/venture.ts'
import type {Sku} from '../src/venture.ts'
import {read,reportWeek,week} from './play.ts'

const mint=(at:number,rotated=false):Die=>({id:'mint',at,rotated})
const roundTrip=(g:Game)=>{
  const x=parseLibrary(serialize({...fresh(),auto:saveTurn(g)}))?.auto?.game
  assert.ok(x,'load W'+turn(g)+' '+g.phase)
  assert.deepEqual(x,g)
  return x
}
function act(g:Game,d:Decision){
  const initial=structuredClone(g)
  const q=boardQuote(g,d)
  assert.equal(q.reason,'','W'+turn(g)+' '+d.kind+' '+q.reason)
  assert.deepEqual(g,initial)
  assert.ok(isGame(q.next),'invalid W'+turn(g)+' '+d.kind)
  return q.next
}
const startTeam=()=>act(read(start()),{kind:'start',id:'mint',withTeam:true})
const active=()=>week(week(startTeam()))
const auto=(g:Game,run:Shuttle,need=6)=>suggestMask([{id:'mint',need}],turn(g),run,trimLimit(business(g)))
const book=(g:Game,run:Shuttle,mask=auto(g,run))=>act(g,{kind:'book',run,mask})

test('8 × 6 die layout respects boundaries, rotation, occupancy, picking up and four copies',()=>{
  assert.deepEqual(footprint(mint(7)),[])
  assert.deepEqual(footprint(mint(7,true)),[7,15])
  assert.deepEqual(footprint(mint(46)),[46,47])
  assert.deepEqual(footprint(mint(40,true)),[])
  for(const at of [-1,.1,48,NaN,Infinity])assert.deepEqual(footprint(mint(at)),[])
  const tiles=[mint(0),mint(3,true),mint(8),mint(16)]
  assert.equal(occupant(tiles,11),1)
  assert.equal(occupant(tiles,18),-1)
  assert.match(placementIssue(tiles,mint(30)),/最多/)
  assert.match(placementIssue(tiles,mint(9),0),/重叠/)
  assert.equal(placementIssue(tiles,mint(1),0),'')
  assert.equal(coordinate(47),'H6')
  for(const id of skus)assert.equal(footprint({id,at:0,rotated:true}).length,dies[id].w*dies[id].h)
})
test('editor and receipt labels leave every occupied defect and calibration marker visible',()=>{
  for(const id of skus)for(const rotated of [false,true])for(let at=0;at<cellCount;at++){
    const tile={id,rotated,at},cells=footprint(tile)
    if(!cells.length)continue
    const {w,h}=dies[id],width=(rotated?h:w)*pitch,height=(rotated?w:h)*pitch
    for(const weak of [[],cells,...cells.map(c=>[c])]){
      const label=dieLabel(tile,weak)
      assert.ok(label.x>=label.width/2&&label.x+label.width/2<=width)
      assert.ok(label.y>=label.height/2&&label.y+label.height/2<=height)
      if(!weak.length)assert.deepEqual([label.x,label.y],[width/2,height/2])
      for(const cell of weak){
        const x=(cell%8-at%8+1)*pitch-23
        const y=(Math.floor(cell/8)-Math.floor(at/8))*pitch+23
        assert.ok(Math.abs(x-label.x)>=label.width/2+27||Math.abs(y-label.y)>=label.height/2+27)
      }
    }
  }
})
test('metrology, packing and integer cost apportionment are stable across 120 mixed masks',()=>{
  for(let w=20;w<60;w++)for(const run of shuttleIds){
    const weak=weakSites(w,run)
    assert.deepEqual(weakSites(w,run),weak)
    assert.equal(new Set(weak).size,shuttles[run].marks)
    assert.ok(weak.every(c=>c>=0&&c<cellCount))
    const list=skus.map((id,i)=>({id,need:1+(w+i)%9}))
    const mask=suggestMask(list,w,run,w%4)
    const o={...mask,week:w,run}
    assert.equal(orderIssue(o),'')
    assert.deepEqual(mask,suggestMask(list,w,run,w%4))
    const q=reticle(o)
    assert.equal(q.lines.reduce((n,l)=>n+l.fee,0),q.fee)
    assert.equal(q.area,new Set(q.blocks.flatMap(t=>t.cells)).size)
    assert.equal(q.good+q.loss,q.total)
    assert.ok(q.area<=48&&q.area>=23&&mask.trim.length<=w%4)
    assert.ok(q.lines.every(l=>l.count>0&&l.count<=4&&l.good>0))
  }
})
test('QA corrects only covered defects, removes stale patches and locks the original sign-off',()=>{
  const g=active(),b=g.growth!
  const dummy=newGrowth()
  assert.equal(trimLimit(dummy),0)
  dummy.sites.bay.crew.qa=1
  assert.equal(trimLimit(dummy),1)
  dummy.sites.bay.crew.qa=4
  assert.equal(trimLimit(dummy),2)
  dummy.sites.reef.crew.qa=1
  assert.equal(trimLimit(dummy),3)
  const weak=weakSites(3,'shared'),at=weak[0]
  const tiles=[mint(at%8===7?at-1:at)]
  const o={tiles,week:3,run:'shared' as const,trim:[at]}
  assert.equal(orderIssue(o,b),'')
  assert.equal(reticle(o).good,reticle({...o,trim:[]}).good+1)
  assert.deepEqual(keepTrim({...o,tiles:[]},weak).trim,[])
  assert.match(orderIssue({...o,trim:[weak.at(-1)!]},b),/覆盖/)
  assert.match(orderIssue({...o,trim:[at,at]},b),/校准/)
  assert.equal(orderIssue({...o,trim:[at]},dummy).length>0,true)
  const n=book(g,'shared',o)
  tiles[0].at=99
  assert.notEqual(n.growth!.wafer!.tiles[0].at,99)
  n.growth!.sites.bay.crew.qa=0
  roundTrip(n)
})
test('unavailable, forged and unaffordable orders are side-effect free',()=>{
  const first=startTeam()
  assert.match(boardQuote(first,{kind:'book',run:'shared',mask:{tiles:[mint(0)],trim:[]}}).reason,/第 3 周/)
  const g=active(),original=structuredClone(g)
  const bad=[blankMask(),{tiles:[mint(0),mint(1)],trim:[]},{tiles:[mint(7)],trim:[]},
    {tiles:[{...mint(0),id:'basalt' as const}],trim:[]},{tiles:[mint(0)],trim:[47]}]
  for(const mask of bad)assert.equal(decide(g,{kind:'book',run:'rush',mask}),g)
  const order={kind:'book' as const,run:'rush' as const,mask:auto(g,'rush')}
  assert.match(boardQuote({...g,cash:1},order).reason,/代工/)
  assert.deepEqual(g,original)
  const n=book(g,'night')
  for(const edit of [(o:typeof n)=>o.growth!.wafer!.tiles.push(mint(47)),(o:typeof n)=>o.growth!.wafer!.week++,
    (o:typeof n)=>o.growth!.wafer!.trim.push(-1),(o:typeof n)=>o.company.spent=0]){
    const f=structuredClone(n)
    edit(f)
    assert.ok(!isGame(f))
  }
})
test('one reservation, free cancellation in signing week, no in-transit retirement or duplicate bills',()=>{
  const g=active()
  const n=book(g,'night'),o=n.growth!.wafer!,q=reticle(o)
  assert.equal(n.company.spent,g.company.spent+1)
  assert.equal(n.cash,g.cash)
  assert.deepEqual(act(n,{kind:'unbook'}),g)
  assert.equal(decide(n,{kind:'book',run:'rush',mask:auto(n,'rush')}),n)
  for(const kind of ['stop','retire'] as const)assert.equal(decide(n,{kind,id:'mint'}),n)
  const project=projectAccounts(n)
  assert.equal(project.cash,forecastCash(n).amount)
  assert.equal(forecastCash(n).amount,forecastCash(g).amount-q.fee)
  const predicted=trajectory(n)
  const w3=roundTrip(reportWeek(n))
  assert.equal(w3.growth!.history.at(-1)!.direct,predicted.rows[0].r.direct)
  assert.equal(w3.growth!.history.at(-1)!.lines[0].wafer!.fee,q.fee)
  assert.equal(w3.growth!.record!.stamps.shuttle,undefined)
  const once=structuredClone(w3)
  settleIndustry(w3)
  assert.deepEqual(w3,once)
  const w4=roundTrip(read(nextWeek(w3)))
  assert.equal(decide(w4,{kind:'unbook'}),w4)
  assert.equal(industryForecast(w4).closing.lines[0].wafer,undefined)
  const w5=roundTrip(week(w4)),row=industryForecast(w5).closing.lines[0]
  assert.deepEqual(row.wafer,{fee:0,received:q.good,waste:0})
  assert.equal(w5.growth!.projects[0].stock+row.made+q.good,row.sold+row.stock)
  const w6=roundTrip(week(w5))
  assert.equal(w6.growth!.wafer,undefined)
  assert.equal(w6.growth!.record!.stamps.shuttle,5)
  assert.equal(receiptTotals(w6.growth!.lastWafer!).received,q.good)
  const forged=structuredClone(w6)
  forged.growth!.lastWafer!.waste.mint=1
  assert.ok(!isGame(forged))
  assert.ok(book(w6,'rush').growth!.wafer)
})
test('rush lots fill contracts before retail, reduce flexible production and expose excess inventory',()=>{
  const g=week(active()),p=g.growth!.projects[0]
  p.supply={kind:'local',signed:4}
  p.pace=0
  p.stock=0
  const shortage=industryForecast(g).lines[0]
  assert.ok(shortage.deal.fine>0)
  const mask=auto(g,'rush',12)
  const ready=book(g,'rush',mask),f=industryForecast(ready).lines[0]
  assert.equal(f.deal.direct,termsFor(p.id,p.supply).quota)
  assert.equal(f.deal.fine,0)
  assert.equal(f.record.receipts,f.deal.revenue+(f.record.sold-f.deal.direct)*p.price)
  const report=roundTrip(reportWeek(ready))
  assert.match(report.entries.join(' '),/拼片签收/)
  assert.equal(report.growth!.record!.stamps.shuttle,4)
  p.pace=15
  p.policy='demand'
  const old=industryForecast(g).lines[0]
  assert.ok(industryForecast(book(g,'rush',mask)).lines[0].record.made<old.record.made)
  p.stock=maxStock(p)-1
  const full=book(g,'rush',mask),r=industryForecast(full).lines[0].record
  assert.equal(r.made,0)
  assert.equal(r.wafer!.received,1)
  assert.equal(r.wafer!.waste,reticle(full.growth!.wafer!).good-1)
  assert.equal(receiptTotals(roundTrip(reportWeek(full)).growth!.lastWafer!).waste,r.wafer!.waste)
})
test('price comparison and batch edits are isolated and applied atomically',()=>{
  const g=active()
  const p=g.growth!.projects[0],recipe={...recipeOf(p),price:p.price+1}
  const initial=structuredClone(g)
  for(const k of presetIds){
    const candidate=proposal(g,scenario(g,k))
    assert.equal(candidate.points,0)
    const forecast=trajectory(candidate.next)
    assert.equal(forecast.rows.length,4)
    assert.deepEqual(forecast.rows[0].r,industryForecast(candidate.next).closing)
    for(const {r} of forecast.rows)for(const row of r.lines){
      assert.equal(shortfall(row)+unreachable(row),row.demand-row.sold)
    }
  }
  const options=comparePrices(g,p,{mint:recipe})
  assert.equal(options.length,5)
  for(const option of options)assert.equal(option.net,trajectory(proposal(g,{mint:option.recipe}).next).net)
  assert.deepEqual(g,initial)
  const bad=proposal(g,{mint:{...recipe,pace:-5}})
  assert.equal(bad.next,g)
  const change={id:p.id,recipe}
  assert.equal(decide(g,{kind:'batch',updates:[change,change]}),g)
  const updated=roundTrip(act(g,{kind:'batch',updates:[change]}))
  assert.equal(updated.company.spent,g.company.spent)
  assert.equal(updated.growth!.projects[0].price,recipe.price)
})
test('dense mixed layouts unlock only on receipt and apportion every cost across SKUs',()=>{
  const g=active(),b=g.growth!
  g.week=28
  g.cash=999
  b.sites.reef.crew=byDept(()=>4)
  const add=(id:Sku)=>({...freshProject(id,catalogue[id].week),edition:1,design:catalogue[id].design,test:catalogue[id].test})
  b.projects=skus.map(add)
  const list=skus.map(id=>({id,need:3}))
  const mask=suggestMask(list,28,'rush',3)
  const batch=reticle({...mask,run:'rush',week:28})
  assert.ok(batch.area>=36&&!batch.loss&&batch.lines.length>=3,JSON.stringify(batch.lines))
  assert.equal(orderIssue({...mask,run:'rush',week:28},b),'')
  b.wafer={...mask,run:'rush',week:28}
  const {closing:r}=settleIndustry(g)!
  assert.equal(r.lines.reduce((n,l)=>n+(l.wafer?.fee??0),0),batch.fee)
  assert.equal(b.record!.stamps.precise,28)
  assert.equal(b.record!.stamps.mixed,28)
})
test('W32 to W33 handoff keeps paid orders, rolling forecast matches real W33+ closes and old receipts survive history expiry',()=>{
  let g=startTeam()
  for(let w=1;w<=32;w++){
    if(w===2)g=act(g,{kind:'invest',share:15})
    if(w===32){
      g=act(book(g,'night'),{kind:'track'})
      assert.deepEqual(trajectory(g).rows.map(x=>x.r.week),[32,33,34,35])
    }
    const [a,b]=propose(g).plan
    g=week(g,a,b)
  }
  assert.equal(g.phase,'end')
  const ending=roundTrip(g)
  let n=roundTrip(continueCompany(ending))
  const crisis=structuredClone(n)
  crisis.growth!.after!.cash=-1
  const rescue=roundTrip(act(crisis,{kind:'reorganize'}))
  assert.equal(rescue.growth!.wafer,undefined)
  assert.equal(rescue.growth!.after!.cash,-1)
  assert.match(rescue.growth!.after!.notes.join(' '),/已付费用不退/)
  const reopened=roundTrip(runCompanyWeek(rescue))
  assert.equal(reopened.growth!.lastWafer,undefined)
  assert.equal(reopened.growth!.benchmark!.actual.length,2)
  const forecast=trajectory(n)
  for(const {r} of forecast.rows){
    n=roundTrip(runCompanyWeek(n))
    assert.deepEqual(n.growth!.history.at(-1),r)
  }
  assert.equal(n.growth!.record!.stamps.shuttle,34)
  assert.equal(n.growth!.lastWafer!.order.week,32)
  const mark=n.growth!.benchmark!
  assert.equal(mark.week,32)
  assert.deepEqual(mark.actual,n.growth!.history.filter(t=>t.week>=32&&t.week<=35).map(measure))
  const earlier=funds(n)
  const rush=book(n,'rush')
  assert.deepEqual(act(rush,{kind:'unbook'}),n)
  n=roundTrip(runCompanyWeek(rush))
  assert.equal(funds(n),earlier+industryForecast(rush).change)
  for(let w=0;w<15;w++)n=roundTrip(runCompanyWeek(n))
  assert.equal(n.growth!.lastWafer!.order.week,37)
  assert.deepEqual(n.growth!.benchmark,mark)
  assert.equal(n.growth!.history.some(t=>t.week<=35),false)
  assert.equal(n.growth!.record!.stamps.shuttle,34)
  assert.equal(n.cash,ending.cash)
  assert.deepEqual(n.reports,ending.reports)
})

test('trial pickup prepays no revenue, reserves good dies, and never consumes a contract or a retail sale',()=>{
  const g=active()
  const bid=pilotBid(3,'mint')!
  assert.equal(bid.until,4)
  assert.equal(pilotBid(4,'mint'),undefined)
  const mask={...auto(g,'shared',bid.qty),pilot:'mint' as const}
  assert.match(boardQuote(g,{kind:'book',run:'night',mask}).reason,/最迟/)
  assert.match(boardQuote(g,{kind:'book',run:'shared',mask:{...mask,tiles:mask.tiles.slice(1)}}).reason,/试单需要/)
  assert.match(boardQuote(g,{kind:'book',run:'shared',mask:{...mask,pilot:'basalt'}}).reason,/试单/)
  const signed=book(g,'shared',mask)
  assert.equal(industryForecast(signed).closing.receipts,industryForecast(g).closing.receipts)
  assert.deepEqual(act(signed,{kind:'unbook'}),g)
  const next=roundTrip(week(signed))
  const p=next.growth!.projects[0]
  p.pace=0
  p.stock=0
  p.supply={kind:'local',signed:4}
  const f=industryForecast(next).lines[0]
  assert.equal(f.record.sold,bid.qty)
  assert.equal(f.record.receipts,bid.total)
  assert.equal(f.record.stock,0)
  assert.equal(f.deal.direct,0)
  assert.ok(f.deal.fine>0)
  assert.equal(committed(f.record).fine,f.deal.fine)
  const h=[{week:3,lines:[f.record]},{week:4,lines:[f.record]}]
  assert.equal(marketReaction('mint',5,h)?.flow,-15)
  const r=roundTrip(reportWeek(next))
  assert.match(r.entries.join(' '),/试单.*出厂自提/)
  assert.equal(r.growth!.history.at(-1)!.receipts,bid.total)
  const bad=structuredClone(r)
  delete bad.growth!.lastWafer!.order.pilot
  assert.ok(!isGame(bad))
  const wrong=structuredClone(r)
  wrong.growth!.history.at(-1)!.lines[0].wafer!.pilotWeek=4
  assert.ok(!isGame(wrong))
})
test('a full warehouse is bypassed only for confirmed factory pickup lots',()=>{
  const g=active()
  const p=g.growth!.projects[0]
  p.stock=maxStock(p)
  const bid=pilotBid(3,'mint')!
  const mask={...auto(g,'rush',12),pilot:'mint' as const}
  const n=book(g,'rush',mask),q=reticle(n.growth!.wafer!)
  const r=industryForecast(n).closing.lines[0]
  assert.equal(r.wafer!.waste,q.good-bid.qty)
  assert.equal(r.wafer!.received,bid.qty)
  assert.equal(r.made,0)
  assert.equal(p.stock+bid.qty,r.stock+r.sold)
  assert.equal(r.receipts,industryForecast(g).closing.receipts+bid.total)
  roundTrip(reportWeek(n))
})
test('each type of chip has recurring time-limited prototype buyers and consistent settlement terms',()=>{
  let offers=0,layouts=0
  for(const id of skus)for(let w=21;w<=80;w++){
    const bid=pilotBid(w,id)
    if(!bid)continue
    offers++
    for(const preferred of shuttleIds){
      const best=trialLayout(id,w,preferred,3)!
      assert.equal(best.short,0)
      assert.equal(orderIssue({...best.mask,run:best.run,week:w}),'')
    }
    assert.equal(bid.total,bid.qty*bid.price)
    assert.ok(bid.qty>=3&&bid.qty<=dies[id].batches*3)
    for(const run of shuttleIds){
      const mask=suggestMask([{id,need:bid.qty}],w,run,3)
      const o={...mask,run,week:w,pilot:id}
      const why=orderIssue(o)
      if(shuttles[run].delay>bid.delay)assert.match(why,/最迟/)
      else if(reticle(o).good<bid.qty)assert.match(why,/需要/)
      else{assert.equal(why,'');layouts++}
    }
  }
  assert.equal(offers,160)
  assert.ok(layouts>270)
})

test('prototype shortages report the best on-time yield and minimum extra calibrations',()=>{
  for(const w of [38,56]){
    const bid=pilotBid(w,'loom')!
    assert.equal(bid.qty,9)
    for(const slot of shuttleIds)for(let budget=0;budget<=2;budget++){
      const trial=trialLayout('loom',w,slot,budget)!
      const order={...trial.mask,run:trial.run,week:w}
      assert.equal(reticle(order).good,7+budget)
      assert.equal(trial.short,2-budget)
      assert.equal(trial.extra,2-budget)
      assert.equal(order.trim.length,budget)
      assert.equal(orderIssue(order)==='',budget===2)
    }
  }
  for(const id of skus)for(let week=3;week<=360;week++){
    const offer=pilotBid(week,id)
    if(!offer)continue
    const needed=trialLayout(id,week,'shared',0)!.extra
    assert.ok(needed<=3)
    for(let budget=0;budget<=needed;budget++){
      const attempt=trialLayout(id,week,'shared',budget)!
      const order={week,run:attempt.run,...attempt.mask}
      const result=reticle(order)
      assert.ok(result.due<=offer.until)
      assert.ok(order.trim.length<=budget)
      assert.equal(attempt.short,Math.max(0,offer.qty-result.good))
      assert.equal(attempt.extra,needed-budget)
      assert.equal(orderIssue(order)==='',budget===needed)
    }
  }
})

test('the first successful delivery grants a reusable office light in each city without placing or charging it',()=>{
  const g=active(),f=currentFloor(g.company)
  assert.equal(storage(f,'waferLamp'),0)
  const trial=refit(f,{id:nextId(f),kind:'waferLamp',x:1,y:1,dir:0})
  assert.equal(fitOut(g,trial),g)
  const after=week(book(g,'rush')),floor=currentFloor(after.company)
  assert.equal(storage(floor,'waferLamp'),1)
  assert.equal(storage(currentFloor(after.company,'river'),'waferLamp'),1)
  const used=roundTrip(fitOut(after,refit(floor,{id:nextId(floor),kind:'waferLamp',x:1,y:1,dir:1})))
  assert.equal(storage(currentFloor(used.company),'waferLamp'),0)
  assert.equal(used.cash,after.cash)
  assert.equal(used.company.spent,after.company.spent)
  assert.equal(condition(used.company,'shen').focus-condition(after.company,'shen').focus,6)
  assert.deepEqual(officeAction(used,'waferLamp'),['foundry','晶圆拼片'])
  assert.equal(currentFloor(week(book(used,'rush')).company).owned.waferLamp,1)
})

test('a pinned outlook is independent from later decisions, records only actual closes, and reconciles variances',()=>{
  let g=act(active(),{kind:'track'})
  const first=roundTrip(g)
  const initial=structuredClone(g.growth!.benchmark!)
  assert.equal(initial.actual.length,0)
  assert.deepEqual(initial.expected,trajectory(g).rows.map(({r})=>measure(r)))
  g=book(g,'rush')
  g=proposal(g,scenario(g,'fill')).next
  for(let i=0;i<4;i++){
    const [a,b]=propose(g).plan
    g=roundTrip(week(g,a,b))
    assert.equal(g.growth!.benchmark!.actual.length,i+1)
    assert.deepEqual(g.growth!.benchmark!.expected,initial.expected)
  }
  const t=g.growth!.benchmark!,actual=aggregate(t.actual),predicted=aggregate(t.expected)
  assert.equal(operating(actual),g.growth!.history.slice(-4).reduce((sum,r)=>sum+r.net,0))
  assert.equal(actual.stock,g.growth!.projects[0].stock)
  assert.ok(actual.fab>0&&!predicted.fab)
  assert.equal(operating(actual)-operating(predicted),actual.receipts-predicted.receipts+predicted.direct-actual.direct+predicted.fixed-actual.fixed)
  assert.deepEqual(first.growth!.benchmark,initial)
  const forged=structuredClone(g)
  forged.growth!.benchmark!.actual[0].short++
  assert.ok(!isGame(forged))
  const replaced=roundTrip(act(g,{kind:'track'}))
  assert.equal(replaced.growth!.benchmark!.week,g.week)
  assert.deepEqual(replaced.growth!.benchmark!.actual,[])
  const tracked=act(first,{kind:'batch',track:true,updates:[{id:'mint',recipe:{...recipeOf(first.growth!.projects[0]),ads:10}}]})
  assert.equal(tracked.growth!.benchmark!.expected[0].direct,initial.expected[0].direct+10)
})
test('the wafer light unlocks four separate desk conversations with two one-time outcomes and a partner reply',()=>{
  const g=week(book(active(),'rush'))
  assert.deepEqual(lampReady(g),[])
  const floor=currentFloor(g.company)
  for(const p of people){
    assert.equal(lampTalk(g,p),g)
    const desk=floor.items.find(t=>t.kind==='desk'&&t.owner===p)!
    let placed=g
    for(let y=0;y<8&&placed===g;y++)for(let x=0;x<10&&placed===g;x++){
      if(Math.abs(x-desk.x)+Math.abs(y-desk.y)>3)continue
      placed=fitOut(g,refit(floor,{id:nextId(floor),kind:'waferLamp',x,y,dir:1}))
    }
    assert.notEqual(placed,g)
    assert.ok(lampReady(placed).includes(p))
    const chat=roundTrip(lampTalk(placed,p))
    assert.equal(chat.phase,'read')
    const options=chat.script.at(-1)!.options!
    assert.equal(options.length,2)
    const couple=lampTalk({...placed,partner:p},p)
    assert.notDeepEqual(couple.script.at(-1)!.options![0].answer,options[0].answer)
    const outcomes=[0,1].map(pick=>roundTrip(read(chat,{pick})))
    assert.equal(outcomes[0].bond[p],placed.bond[p]+4)
    assert.notEqual(lampMemory(outcomes[0],p),lampMemory(outcomes[1],p))
    for(const result of outcomes){
      assert.equal(lampTalk(result,p),result)
      assert.deepEqual(result.plan,placed.plan)
      assert.equal(result.company.spent,placed.company.spent)
      assert.equal(result.partner,placed.partner)
      assert.ok(!lampReady(result).includes(p))
    }
  }
})

test('field letters are earned on pickup only, survive repeated trials and can be answered once, later',()=>{
  const g=active()
  const first=book(g,'shared',{...auto(g,'shared',9),pilot:'mint'})
  const locked={kind:'follow',id:'mint',choice:'exhibit'} as const
  assert.match(boardQuote(first,locked).reason,/下一周/)
  const w4=roundTrip(week(first))
  assert.equal(w4.growth!.fieldNotes,undefined)
  const idle=roundTrip(week(w4))
  assert.equal(industryForecast(idle).lines[0].record.demand,0)
  assert.equal(industryForecast(act(idle,locked)).lines[0].record.demand,0)
  const w5=act(idle,{kind:'tune',id:'mint',recipe:{...recipeOf(idle.growth!.projects[0]),price:4}})
  assert.deepEqual(letters(w5.growth!),['mint'])
  assert.deepEqual(w5.growth!.fieldNotes!.mint,{signed:3,received:4})
  const open=roundTrip(act(w5,locked))
  const outlets=roundTrip(act(w5,{...locked,choice:'outlets'}))
  assert.equal(open.cash,w5.cash)
  assert.equal(outlets.company.spent,w5.company.spent+1)
  const original=industryForecast(w5).lines[0].record
  const extra=industryForecast(open).lines[0].record
  const reach=industryForecast(outlets).lines[0].record
  assert.equal(extra.cap,original.cap)
  assert.equal(original.demand,2)
  assert.equal(extra.demand,3)
  assert.equal(reach.demand,original.demand)
  assert.equal(reach.cap,original.cap+extraOutlets('mint'))
  assert.match(boardQuote(open,locked).reason,/已选/)
  assert.deepEqual(trajectory(open).rows[0].r.lines[0],extra)
  for(const n of [4,5,6,7,8])assert.equal(!!followAt(open.growth!,'mint',n),n>=5&&n<8)
  const repeat=week(open)
  const again=book(repeat,'rush',{...auto(repeat,'rush',pilotBid(6,'mint')!.qty),pilot:'mint'})
  const w7=roundTrip(week(again))
  assert.deepEqual(w7.growth!.fieldNotes,open.growth!.fieldNotes)
  const faked=structuredClone(w7)
  faked.growth!.fieldNotes!.mint!.plan!.week=4
  assert.equal(isGame(faked),false)
  faked.growth!.fieldNotes!.mint!.plan!.week=5
  faked.growth!.fieldNotes!.mint!.received=3
  assert.equal(isGame(faked),false)
  const bookAll=newGrowth()
  for(const [i,id] of skus.entries()){
    const signed=nextInvitation(20+i*3,id)
    assert.ok(pilotBid(signed,id))
    assert.ok(collectNote(bookAll,id,signed,signed))
    assert.equal(collectNote(bookAll,id,signed+3,signed+3),false)
  }
  assert.deepEqual(letters(bookAll),[...skus].reverse())
})
