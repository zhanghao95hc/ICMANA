// Verify the optional journal walkthrough using real quotes and posted receipts.
// Both runs use the same weekly choices. The inventory path never misses a payment.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {read,post} from '../play.ts'
import {boardQuote,recipeOf} from '../../src/board.ts'
import {start,playWeek,nextWeek} from '../../src/engine.ts'
import {isGame} from '../../src/storage.ts'
import {propose} from '../../src/advisor.ts'
import {answerNote,pageKey,pageAt} from '../../src/daybook.ts'
import {committed} from '../../src/market.ts'
import {compareResponse} from '../../src/marketChoices.ts'
import {industryForecast} from '../../src/industry.ts'

function apply(g,order){
  const q=boardQuote(g,order)
  assert.ok(!q.reason,'W'+g.week+' '+order.kind+' '+q.reason)
  return q.next
}
function tune(g,change){
  const project=g.growth.projects.find(p=>p.id==='mint')
  return apply(g,{kind:'tune',id:'mint',recipe:{...recipeOf(project),...change}})
}
function advance(g){
  const report=read(playWeek({...g,plan:propose(g).plan}))
  assert.equal(report.phase,'report')
  return read(nextWeek(report))
}
function buildTeam(seed){
  let g=read(start(false,seed))
  g=apply(g,{kind:'start',id:'mint',withTeam:true})
  g=apply(post(advance(g),'chi'),{kind:'invest',share:15})
  return apply(advance(g),{kind:'fit',site:'bay',tool:'probe',sku:'mint'})
}
function owed(g){
  return committed(industryForecast(g).closing.lines.find(line=>line.id==='mint'))
}
function posted(g,week){
  const line=g.growth.history.find(d=>d.week===week).lines.find(r=>r.id==='mint')
  const account=committed(line)
  return [line.price,line.made,line.sold,line.stock,account.direct,account.fine]
}
function respond(g,choice){
  const note=pageAt(g)
  const next=answerNote(g,pageKey(g,note),choice)
  assert.notEqual(next,g)
  return next
}
function run(initial,reserve){
  let g=reserve?tune(initial,{price:8}):initial
  g=advance(g)
  assert.deepEqual(posted(g,3),reserve?[8,7,5,2,0,0]:[5,7,7,0,0,0])
  g=apply(g,{kind:'supply',id:'mint',deal:'local'})
  g=tune(g,reserve?{price:5,pace:6}:{pace:0})
  g=advance(g)
  assert.deepEqual(posted(g,4),reserve?[5,6,8,0,7,0]:[5,0,0,0,0,14])
  assert.equal(pageAt(g).id,'erased-friday')
  const warning=owed(g)
  assert.equal(warning.fine,reserve?2:14)
  g=respond(g,0)
  assert.deepEqual(owed(g),warning)
  // A conversation alone leaves the line unchanged. Compare the actual weekend.
  const held=advance(g)
  const mail=held.daybook.pages.find(page=>page.id==='erased-friday').field
  assert.equal(mail.answer.fine,warning.fine)
  assert.equal(mail.answer.sent,warning.direct)
  const previous=g.growth.history.at(-1).lines[0]
  const pick=compareResponse(g,previous)
  assert.equal(pick.recipe.policy,'demand')
  assert.equal(pick.alt.fines,0)
  g=apply(g,{kind:'batch',updates:[{id:'mint',recipe:pick.recipe}]})
  assert.equal(owed(g).fine,0)
  g=advance(g)
  assert.deepEqual(posted(g,5),[5,7,7,0,7,0])
  const cash=g.cash
  while(g.week<13){
    if(pageAt(g)?.id==='reference-die')g=respond(g,1)
    g=advance(g)
  }
  const fields=g.daybook.pages.filter(p=>p.field)
  assert.deepEqual(fields.map(p=>[p.id,p.decision.option]),[['erased-friday',0],['reference-die',1]])
  const [order,die]=fields
  assert.equal(order.field.answer.sent,7)
  assert.equal(order.field.answer.fine,0)
  assert.equal(die.field.kind,'probe')
  assert.equal(die.field.source,die.week-1)
  assert.ok(die.field.qty>0)
  assert.ok(fields.every(p=>p.field.answer&&p.field.returning))
  assert.ok(isGame(g))
  return {cash,order:order.week,sample:die.week,unadjustedFine:warning.fine}
}

export {apply,tune,advance,buildTeam,posted,respond}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const totals={}
  for(let seed=46623;seed<46687;seed++){
    const team=buildTeam(seed),frozen=structuredClone(team)
    for(const reserve of [true,false]){
      const row=run(team,reserve)
      const key=reserve?'inventory':'halt'
      const stats=totals[key]??={seeds:0,samples:{},cashW6:[],orderW5:0,unadjustedFine:row.unadjustedFine}
      stats.seeds++
      stats.samples[row.sample]=(stats.samples[row.sample]??0)+1
      if(!stats.cashW6.includes(row.cash))stats.cashW6.push(row.cash)
      if(row.order===5)stats.orderW5++
      assert.equal(stats.unadjustedFine,row.unadjustedFine)
      assert.deepEqual(team,frozen)
    }
  }
  console.log('PASS',JSON.stringify(totals))
}
