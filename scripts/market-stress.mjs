// Deterministic whole-company replays. Build each starting state in the same
// action API used by the UI. No browser, network or preloaded save is needed.
import {exerciseDispatch} from './dispatch-stress.mjs'
import {exerciseLots} from './lot-stress.mjs'
import assert from 'node:assert/strict'
import { start,advance,playWeek,nextWeek,projectAccounts } from '../src/engine.ts'
import { answerNote, pageAt, pageKey } from '../src/daybook.ts'
import { propose } from '../src/advisor.ts'
import { forecastCash } from '../src/rules.ts'
import { boardQuote,bankAtClose,recipeOf } from '../src/board.ts'
import { headcount,staffing,seatsTaken,selling } from '../src/departments.ts'
import { continueCompany,creditBlocked,creditLimit,industryForecast,runCompanyWeek } from '../src/industry.ts'
import { minPrice,maxPrice,rivalPrice,paceLimit } from '../src/market.ts'
import { fresh,serialize,parseLibrary,isGame,saveTurn } from '../src/storage.ts'
import { business,byDept,catalogue,clamp,deptIds,emptyCrew,funds,sites,skus,turn,policyIds,variantIds } from '../src/venture.ts'
import { ipoLock } from '../src/capital.ts'

const useJournal=process.argv.includes('--daybook')
let answers=0
let seed=0x54696465
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const pick=arr=>arr[Math.floor(random()*arr.length)]
const counts={companies:0,closes:0,checks:0,saves:0,allLines:0,largest:0,longest:0,shortages:0,review:0,private:0,policies:{},variants:{},responses:0,commands:{}}
const slot=fresh()
const checkpoint=g=>{
  const json=serialize({...slot,auto:saveTurn(g)})
  counts.longest=Math.max(counts.longest,json.length)
  const next=parseLibrary(json)
  assert.ok(next,'load W'+turn(g)+' #'+counts.companies)
  assert.deepEqual(next.auto.game,g)
  counts.saves++
  return next.auto.game
}
const read=(g,route=0)=>{
  for(let i=0;g.phase==='read';i++){
    assert.ok(i<120)
    const options=g.script[0].options
    const n=options?.some(o=>o.effect?.route)?route:0
    g=advance(g,options?n:undefined)
  }
  return g
}
function checkWeek(g){
  const b=business(g)
  const {total,free,assignments}=staffing(g)
  for(const k of deptIds){
    assert.ok(free[k]>=0)
    assert.equal(free[k]+Object.values(assignments).reduce((s,c)=>s+c[k],0),total[k])
  }
  counts.largest=Math.max(counts.largest,seatsTaken(b))
  if(b.projects.length===skus.length)counts.allLines++
  assert.ok(isGame(g),'invalid W'+turn(g))
  counts.checks++
}
function act(g,cmd,require=false){
  const q=boardQuote(g,cmd)
  if(require)assert.equal(q.reason,'','W'+turn(g)+' '+JSON.stringify(cmd)+' '+q.reason)
  if(q.reason){assert.equal(q.next,g);return g}
  assert.equal(funds(q.next),funds(g)-q.cost+q.raised)
  counts.commands[cmd.kind]=(counts.commands[cmd.kind]??0)+1
  checkWeek(q.next)
  return q.next
}
function story(index) {
  let g=read(start(index%2===1,0xab1600+index*185),Math.floor(index/2)%2)
  for(let week=1;week<=32;week++){
    if(week===1)g=act(g,{kind:'start',id:'mint',withTeam:true},true)
    if(week===2)g=act(g,{kind:'invest',share:index%3?15:25},true)
    if(week===4){
      g=act(g,{kind:'space',site:'bay',change:1},true)
      g=act(g,{kind:'crew',site:'bay',crew:{rd:3,qa:2,fab:5,sales:3}},true)
    }
    if(week===5)g=act(g,{kind:'start',id:'basalt'},true)
    if(week===9||week===17)g=act(g,{kind:'revise',id:'mint'},true)
    if(week===13)g=act(g,{kind:'revise',id:'basalt'},true)
    if(index%3!==2&&week>=20&&!g.growth.capital.listing&&!ipoLock(g))
      g=act(g,g.growth.capital.audit?{kind:'ipo',share:pick([10,18,25])}:{kind:'audit'},true)
    if(week===24&&g.growth.capital.listing)g=act(g,{kind:'payout',rate:15})
    if(week>=26&&g.growth.capital.listing&&!g.growth.capital.listing.changed)
      g=act(g,{kind:'issue'})
    if(useJournal&&pageAt(g)){
      const id=pageKey(g,pageAt(g)),n=(index+week)%2
      const first=answerNote(g,id,n)
      const next=first===g?answerNote(g,id,1-n):first
      if(next!==g)answers++
      assert.equal(answerNote(next,id,0),next)
      g=next
    }
    g={...g,plan:propose(g).plan}
    const original=JSON.stringify(g)
    assert.equal(forecastCash(g).amount,projectAccounts(g).cash)
    assert.equal(JSON.stringify(g),original)
    const report=read(playWeek(g))
    assert.equal(report.phase,'report')
    assert.equal(report.growth.history.at(-1).week,week)
    if(week%7===0)slot.manual[week/7]=saveTurn(report)
    g=read(nextWeek(report))
    if(week===12||week===22)g=checkpoint(g)
    counts.closes++
  }
  assert.equal(g.phase,'end')
  if(!g.growth.capital.listing)counts.private++
  const live=continueCompany(g)
  assert.equal(turn(live),33)
  return checkpoint(live)
}
function expand(g,w){
  const moves={
    33:[{kind:'space',site:'river',change:1},{kind:'space',site:'river',change:1},{kind:'crew',site:'river',crew:{rd:3,qa:2,fab:12,sales:5}},{kind:'start',id:'kite'}],
    34:[{kind:'space',site:'reef',change:1},{kind:'crew',site:'reef',crew:{rd:1,qa:8,fab:0,sales:1}},{kind:'start',id:'amber'},{kind:'start',id:'prism'}],
    35:[{kind:'space',site:'island',change:1},{kind:'space',site:'island',change:1},{kind:'crew',site:'island',crew:{rd:2,qa:1,fab:2,sales:16}},{kind:'start',id:'forge'}],
    36:[{kind:'start',id:'loom'},{kind:'start',id:'drift'},{kind:'space',site:'bay',change:1},{kind:'space',site:'river',change:1}],
    37:[{kind:'crew',site:'bay',crew:{rd:12,qa:4,fab:7,sales:3}},{kind:'crew',site:'river',crew:{rd:1,qa:1,fab:32,sales:1}}]
  }
  for(const d of moves[w]??[])g=act(g,d,true)
  if(w===37)assert.ok(seatsTaken(g.growth)>90)
  if(w===41)g=act(g,{kind:'supply',id:'prism',deal:'group'})
  for(const p of g.growth.projects){
    const rate=rivalPrice(p,w,g.growth)
    const pace=Math.ceil(catalogue[p.id].volume*1.15)
    if(w%3===0)g=act(g,{kind:'tune',id:p.id,recipe:{...recipeOf(p),price:rate,pace}})
  }
  return g
}
function mix(g){
  const b=g.growth,k=pick(deptIds),site=pick(sites),p=pick(b.projects)
  const action=pick(['crew','space','dept','dept','move','move','buyback','issue','payout','mode','tune','tune','start','supply','supply','stop','revise','conserve','allocate','retire'])
  const crew={...b.sites[site].crew},head=headcount(b)
  switch(action){
    case 'crew':crew[k]=Math.max(0,crew[k]+pick([-2,1,2,8]));return {kind:'crew',site,crew}
    case 'space':return {kind:'space',site,change:pick([-1,1,1])}
    case 'dept':return {kind:'dept',dept:k,shift:pick(['sprint','normal','learn','off'])}
    case 'move':return {kind:'move',source:pick(sites),site,crew:{...emptyCrew(),[k]:1}}
    case 'payout':return {kind:'payout',rate:pick([0,15,30])}
    case 'mode':return {kind:'mode',mode:pick(['research','road','service'])}
    case 'issue':case 'buyback':case 'conserve':return {kind:action}
    case 'start':return {kind:'start',id:pick(skus)}
  }
  if(!p)return {kind:'start',id:pick(skus)}
  const id=p.id
  if(action==='tune'){
    const price=clamp(rivalPrice(p,turn(g),g.growth)+pick([-2,0,1,3]),minPrice(p),maxPrice(p))
    return {kind:'tune',id,recipe:{price,policy:pick(policyIds),pace:Math.floor(random()*paceLimit(p)*.5),ads:pick([0,4,10,20]),priority:pick([1,2,3])}}
  }
  if(action==='revise')return {kind:action,id,variant:pick(variantIds)}
  if(action==='supply')return {kind:action,id,deal:pick(['local','group'])}
  if(action==='allocate')return {kind:action,id,...(p.slots?{}:{slots:byDept(d=>Math.round(head[d]*random()*.25))})}
  if(action==='stop'&&p.paused)return {kind:'resume',id}
  return {kind:action,id}
}
for(let i=0;i<12;i++){
  counts.companies++
  let g=story(i)
  const pages=structuredClone(g.daybook)
  const snapshot=g.cash
  const weekCount=i===0?360:100
  for(let w=33;w<=weekCount;w++){
    if(w<=44)g=expand(g,w)
    else{
      for(let j=0;j<5;j++)g=act(g,mix(g))
      if(i%2===0&&w%3===0)g=act(g,{kind:'conserve'})
      if(w%5===0)for(const p of g.growth.projects.filter(selling))if(p.age>=11)g=act(g,{kind:'revise',id:p.id,variant:pick(variantIds)})
    }
    if(w===42)slot.manual[5]=saveTurn(g)
    if(w===45)slot.manual[0]=saveTurn(g)
    if(creditBlocked(g)){
      assert.equal(runCompanyWeek(g),g)
      g=act(g,{kind:'reorganize'},true)
      assert.equal(seatsTaken(g.growth),0)
      assert.ok(g.growth.projects.every(p=>p.shelved))
      g=checkpoint(g)
    }
    const q=industryForecast(g), pred=bankAtClose(g)
    if(q.investor){
      const l=g.growth.capital.listing
      const since=l.week+l.reviews*4
      const earned=g.growth.history.filter(t=>t.week>=since).reduce((n,t)=>n+t.net,0)
      assert.equal(q.investor.net,earned+q.closing.net)
      assert.equal(q.investor.review,w===since+3)
    }
    const old=funds(g)
    for(const [n,{record:r,parts,promotion,storage,tools,planning,deal}] of q.lines.entries()){
      const p=g.growth.projects[n]
      assert.equal(r.stock,p.stock+r.made-r.sold)
      assert.equal(r.receipts,deal.revenue+(r.sold-deal.direct)*r.price)
      assert.equal(r.cost,parts+promotion+storage+tools+planning+deal.fine)
      assert.ok(r.sold<=Math.min(r.cap,r.demand)&&r.made<=p.pace)
      if(p.policy==='demand')assert.ok(r.stock===0||r.made===0)
      if(r.reaction)counts.responses++
      if(r.variant)counts.variants[r.variant]=(counts.variants[r.variant]??0)+1
      if(r.made){
        const policy=p.policy??'fixed'
        counts.policies[policy]=(counts.policies[policy]??0)+1
      }
    }
    g=runCompanyWeek(g)
    assert.equal(turn(g),w+1)
    assert.equal(g.cash,snapshot)
    assert.deepEqual(g.daybook,pages)
    assert.equal(funds(g),pred)
    assert.equal(funds(g),old+q.change)
    assert.ok(funds(g)>=-creditLimit)
    assert.deepEqual(g.growth.history.at(-1),q.closing)
    assert.equal(g.growth.history.length,12)
    if(q.lines.some(line=>line.deal.fine))counts.shortages++
    if(q.investor?.review)counts.review++
    if(w%5===0||w===weekCount)g=checkpoint(g)
    checkWeek(g)
    counts.closes++
  }
}
for(const key of ['supply','buyback','issue','reorganize','move','allocate'])assert.ok(counts.commands[key],key+' missing '+JSON.stringify(counts))
assert.ok(counts.allLines&&counts.shortages&&counts.private&&counts.review&&counts.responses)
for(const policy of policyIds)assert.ok(counts.policies[policy])
for(const variant of variantIds)assert.ok(counts.variants[variant])
if(useJournal){
  assert.ok(answers>190)
  console.log('32 周内回应',answers,'次，持续经营未改写手记')
}
console.log('PASS',JSON.stringify(counts))
exerciseLots({story,expand,act,checkWeek,checkpoint})
exerciseDispatch({story,expand,act,checkWeek,checkpoint})
