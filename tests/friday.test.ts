import test from 'node:test'
import assert from 'node:assert/strict'
import {companyCase} from './companyCase.ts'
import {boardQuote,decide,recipeOf} from '../src/board.ts'
import {closingStory} from '../src/companyPortrait.ts'
import {continueCompany,industryForecast,runCompanyWeek} from '../src/industry.ts'
import {achieved,chooseTarget,letter,offers} from '../src/mandates.ts'
import {compareResponse,diagnosis,liquidity} from '../src/marketChoices.ts'
import {earnings,receipt,reconcile} from '../src/marketBook.ts'
import {trajectory} from '../src/projection.ts'
import {funds,turn} from '../src/venture.ts'
import {companyResult} from '../src/journey.ts'
import {forecastCash} from '../src/rules.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {constraint,offerSeats,workforce} from '../src/teamBudget.ts'
import type {Game} from '../src/model.ts'
import {proposal} from '../src/outlook.ts'
import {post,week} from './play.ts'

const end=companyCase(),base=continueCompany(end)
function round(g:Game){
  const l=fresh()
  l.auto=saveTurn(g)
  l.manual[1]=l.auto
  const parsed=parseLibrary(serialize(l))
  assert.ok(parsed?.auto)
  assert.deepEqual(parsed.auto.game.growth?.after,g.growth?.after)
  return parsed.auto.game
}
function close(g:Game,n=4){
  while(n-->0)g=round(runCompanyWeek(g))
  return g
}

test('four-week balances for a 32-lot backlog are read-only and match every real Friday, including the cash low',()=>{
  const before=structuredClone(base)
  const r=base.growth!.history.at(-1)!
  const line=r.lines[0]
  assert.equal(line.stock,32)
  const proposal=compareResponse(base,line)!
  assert.equal(proposal.problem.type,'stock')
  assert.equal(proposal.recipe.policy,'demand')
  assert.deepEqual(base,before)
  const quote=boardQuote(base,{kind:'batch',updates:[{id:'mint',recipe:proposal.recipe}],remember:true})
  assert.equal(quote.reason,'')
  const estimate=quote.next.growth!.estimates![0]
  assert.equal(funds(base),funds(quote.next))
  const ok=industryForecast(quote.next)
  assert.deepEqual(estimate,receipt(ok.closing))
  assert.equal(earnings(estimate),ok.closing.net)
  let g=round(quote.next)
  const balances=[]
  for(let i=0;i<4;i++){
    g=runCompanyWeek(g)
    const c=g.growth!.history.at(-1)!
    assert.equal(c.net,proposal.alt.rows[i].r.net)
    if(i===0)assert.equal(reconcile(estimate,c).delta,0)
    balances.push(funds(g))
  }
  assert.deepEqual(balances,proposal.floor.rows.map(s=>s.balance))
  assert.equal(proposal.floor.minimum,Math.min(...balances))
  const changed=decide(quote.next,{kind:'space',site:'bay',change:1})
  const actual=runCompanyWeek(round(changed)).growth!.history.at(-1)!
  const cmp=reconcile(estimate,actual)
  assert.equal(cmp.delta,-4)
  assert.equal(cmp.main?.label,'工资、租金与披露')
  assert.equal(diagnosis({...line,demand:16,cap:8,sold:6})?.type,'short')
  assert.equal(diagnosis({...line,demand:16,cap:8,sold:8})?.type,'reach')
  const first=companyCase('mint',6)
  assert.equal(liquidity(first,trajectory(first)).rows[0].balance,forecastCash(first).amount)
})
test('uninterrupted one-year control, demand and buffer paths retain real receipts, costs and distinct margins',()=>{
  const values=[]
  for(const policy of ['fixed','demand','buffer'] as const){
    const recipe={...recipeOf(base.growth!.projects[0]),policy}
    let g=policy==='fixed'?base:decide(base,{kind:'tune',id:'mint',recipe})
    let total=0
    for(let n=0;n<52;n++){
      const prev=g.growth!.history.at(-1)!
      g=runCompanyWeek(g)
      const r=g.growth!.history.at(-1)!
      const cmp=reconcile(receipt(prev),r)
      assert.equal(cmp.delta,r.net-prev.net)
      assert.equal(cmp.rows.reduce((s,x)=>s+x.amount,0),cmp.delta)
      total+=r.net
    }
    assert.equal(turn(g),85)
    assert.ok(isGame(g))
    values.push([total,g.growth!.projects[0].stock])
  }
  assert.deepEqual(values,[[102,57],[393,0],[436,3]])
})
test('staff quote and specialist desks stay separate, including sunk rent and a production constraint',()=>{
  const g=companyCase('mint',6)
  const before=structuredClone(g)
  const space=decide(g,{kind:'space',site:'bay',change:1})
  const q=boardQuote(space,{kind:'crew',site:'bay',crew:{rd:2,qa:1,fab:4,sales:1}})
  assert.equal(q.reason,'')
  const a=workforce(g),b=workforce(space),c=workforce(q.next)
  assert.deepEqual([a.taken,b.seats,c.taken,q.cost,b.rent-a.rent,c.wages-b.wages],[6,16,8,4,4,2])
  assert.equal(c.net,industryForecast(q.next).closing.net)
  assert.deepEqual(g,before)
  const quoted=offerSeats(g,'chi','bay')
  const hired=workforce(post(g,'chi'))
  assert.equal(quoted[0].after,hired.named.bay.filled)
  assert.equal(hired.taken,6)
  assert.equal(hired.named.wages,5)
  assert.match(constraint(b,{...c,live:true,stock:0,short:0,fines:0,channels:6}),/渠道少覆盖 6/)
  assert.match(constraint(b,{...c,live:true,short:4,fines:0}),/仍缺 4/)
  assert.match(constraint(a,a),/销量|已|渠道|缺|货|售/)
})
test('three handovers with three passed contracts have separate traceable portraits and immutable ticket identities',()=>{
  const branch=companyCase('expanded'),ipo=companyCase('public')
  for(const [g,title] of [[end,'精品小队'],[branch,'履约扩张'],[ipo,'敲钟以后']] as const){
    const story=closingStory(g)!
    assert.equal(story.passed,3)
    assert.equal(story.title,title)
    const live=continueCompany(g)
    assert.deepEqual(closingStory(live),story)
    const later=runCompanyWeek(decide(live,{kind:'space',site:'bay',change:1}))
    assert.deepEqual(closingStory(round(later)),story)
    assert.deepEqual(companyResult(later),companyResult(g))
  }
  assert.ok(closingStory(branch)!.record!.direct>0)
  assert.equal(closingStory(ipo)!.record!.share,69.7)
  const no=closingStory(companyCase('idle'))!
  assert.equal(no.passed,0)
  assert.match(no.verdict,/都没能/)
  const legacy=structuredClone(base)
  delete legacy.growth!.after!.footprint
  assert.equal(closingStory(round(legacy))?.record,undefined)
})
test('W33 care, W37 extension, skip and restart are optional, free and not triggered by previews',()=>{
  const choosing=chooseTarget(base,'care')
  assert.equal(chooseTarget(end,'care'),end)
  assert.equal(chooseTarget(choosing,'floor'),choosing)
  assert.equal(choosing.growth!.after!.spent,base.growth!.after!.spent)
  trajectory(choosing)
  assert.equal(choosing.growth!.after!.goals!.active!.elapsed,0)
  const a=close(choosing)
  const row=a.growth!.after!.goals!.archive[0]
  assert.equal(row.start+3,36)
  assert.ok(achieved(row))
  assert.equal(funds(a),funds(close(base)))
  assert.match(letter(row),/沈知微/)
  const b=close(chooseTarget(a,'floor'))
  assert.equal(turn(b),41)
  assert.equal(b.growth!.after!.goals!.archive.at(-1)?.start,37)
  const skip=round(chooseTarget(runCompanyWeek(chooseTarget(b,'care')),'skip'))
  assert.ok(skip.growth!.after!.goals!.quiet)
  assert.equal(chooseTarget(skip,'care'),skip)
  const again=chooseTarget(chooseTarget(skip,'resume'),'care')
  assert.equal(again.growth!.after!.goals!.active!.start,42)
  const miss=close(decide(again,{kind:'mode',mode:'research'}))
  assert.ok(!achieved(miss.growth!.after!.goals!.archive.at(-1)!))
  assert.deepEqual(companyResult(miss),companyResult(end))
})
test('inventory and listing goals keep the initial horizon even through an investor reset, validate the archive and refuse duplicates',()=>{
  assert.equal(chooseTarget(base,'listed'),base)
  const proposal=compareResponse(base,base.growth!.history.at(-1)!.lines[0])!
  const quote=decide(base,{kind:'tune',id:'mint',recipe:proposal.recipe})
  const result=close(chooseTarget(quote,'stock','mint'))
  const inventory=result.growth!.after!.goals!.archive[0]
  assert.equal(inventory.stock,result.growth!.projects[0].stock)
  assert.equal(inventory.initial,32)
  assert.ok(achieved(inventory))
  const ipo=continueCompany(companyCase('public'))
  assert.equal(offers(ipo.growth!)[0].kind,'listed')
  const done=close(chooseTarget(ipo,'listed'))
  const row=done.growth!.after!.goals!.archive[0]
  assert.equal(row.target,ipo.growth!.capital.listing!.target)
  assert.equal(row.net,done.growth!.history.slice(-4).reduce((n,r)=>n+r.net,0))
  assert.deepEqual(done.growth!.capital,close(ipo).growth!.capital)
  const bad=structuredClone(done)
  bad.growth!.after!.goals!.archive.push(row)
  assert.equal(isGame(bad),false)
  const broken=structuredClone(quote)
  broken.growth!.after!.footprint!.from=41
  assert.equal(isGame(broken),false)
})
test('handing over inventory does not satisfy a sell-through goal or alter historical stock',()=>{
  const g=structuredClone(chooseTarget(base,'stock','mint'))
  g.growth!.after!.cash=-10
  const reorganized=decide(g,{kind:'reorganize'})
  const result=close(reorganized)
  const row=result.growth!.after!.goals!.archive[0]
  assert.equal(achieved(row),false)
  assert.match(letter(row),/移交/)
  assert.equal(closingStory(result)!.record!.focus!.stock,32)
})

test('a missed delivery uses the edited first week cash in both the market card and the unsaved projection',()=>{
  const root=companyCase('mint',4)
  const signed=decide(root,{kind:'supply',id:'mint',deal:'local'})
  const g=week(decide(signed,{kind:'tune',id:'mint',recipe:{...recipeOf(root.growth!.projects[0]),pace:0}}))
  const frozen=structuredClone(g)
  const suggestion=compareResponse(g,g.growth!.history.at(-1)!.lines[0])!
  assert.equal(suggestion.problem.type,'penalty')
  const q=proposal(g,{mint:suggestion.recipe})
  assert.equal(q.reason,'')
  const draft=trajectory(q.next)
  const cash=liquidity(g,draft)
  assert.deepEqual(cash,suggestion.floor)
  assert.equal(cash.rows[0].balance,forecastCash(q.next).amount)
  assert.deepEqual([suggestion.currentFloor.minimum,cash.minimum,cash.rows[0].balance,cash.at],[57,136,154,8])
  assert.deepEqual([suggestion.current.fines,draft.fines],[14,0])
  assert.deepEqual(g,frozen)
})
test('weekly cash is carried through week 32, deducting the office once and preserving live dividends and overdraft fees',()=>{
  for(const path of ['idle','mint','public'] as const)for(const week of [29,30,31,32]){
    const game=companyCase(path,week)
    const g={...game,cash:0}
    const results=trajectory(g)
    const first=forecastCash(g).amount
    assert.equal(results.rows[0].cash,first)
    assert.equal(liquidity(g,results).minimum,Math.min(...results.rows.map(row=>row.cash)))
    let prev=first
    for(const {r,cash} of results.rows.slice(1)){
      const interest=prev<0&&r.week>32?Math.min(8,Math.ceil(-prev*.04)):0
      assert.equal(r.interest??0,interest)
      if(interest)assert.equal(r.dividend,0)
      else if(path==='public')assert.equal(r.dividend,Math.floor(Math.max(0,r.net)*.15))
      assert.equal(cash,prev+r.net+r.core-r.dividend-interest-(r.week<=32?12:0))
      prev=cash
    }
  }
})
