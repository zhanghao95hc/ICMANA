import {test} from 'node:test'
import assert from 'node:assert/strict'
import {boardQuote,decide,recipeOf} from '../src/board.ts'
import {continueCompany,industryForecast,runCompanyWeek,settleIndustry} from '../src/industry.ts'
import {trajectory,weeksToLaunch} from '../src/projection.ts'
import {estimateCell} from '../src/machinePlan.ts'
import {datesFor,outlook,signals,comparePlan} from '../src/agenda.ts'
import {toolKeys,validEquipment,validUse,operating} from '../src/workcell.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {start} from '../src/engine.ts'
import {turn} from '../src/venture.ts'
import type {Sku} from '../src/venture.ts'
import type {Game} from '../src/model.ts'
import {incoming,requestOf,ringOf,rings,shiftCall} from '../src/switchboard.ts'
import {read,week} from './play.ts'

function initial(seed=4,sku:Sku='mint'){
  const n=decide(read(start(false,seed)),{kind:'start',id:sku,withTeam:true})
  assert.ok(n.growth?.projects[0])
  return n
}
function till(g:Game,w:number){
  while(g.week<w)g=week(g,'consult','rest')
  return g
}
const offer=(g:Game,extra={})=>decide(g,{kind:'tune',id:'mint',recipe:{...recipeOf(g.growth!.projects[0]),pace:20,price:4,...extra}})
const verify=(g:Game)=>{
  assert.ok(isGame(g),'week '+turn(g))
  const lib=fresh()
  lib.auto=saveTurn(g)
  assert.deepEqual(parseLibrary(serialize(lib))?.auto?.game,JSON.parse(JSON.stringify(g)))
}
test('one capital bill, no extra production while fitting, exact operating cost and no phantom power on idle',()=>{
  const g=till(initial(),4)
  const snap=JSON.stringify(g)
  const install={kind:'fit' as const,site:'bay' as const,tool:'sort' as const,sku:'mint' as const}
  const q=boardQuote(g,install),a=q.next
  assert.equal(q.reason,'')
  assert.equal(q.cost,22)
  assert.equal(a.cash,g.cash-22)
  assert.equal(a.company.spent,g.company.spent+1)
  assert.equal(a.growth!.investment,g.growth!.investment+22)
  assert.deepEqual(industryForecast(a).lines,industryForecast(g).lines)
  assert.equal(decide(a,install),a)
  assert.equal(decide(a,{...install,tool:'probe'}),a)
  const active=offer(week(a)),idle=offer(week(g))
  const line=industryForecast(active).lines[0].record,base=industryForecast(idle).lines[0].record
  assert.equal(line.cell?.made,4)
  assert.equal(line.cell?.energy,1)
  assert.equal(line.made-base.made,4)
  assert.equal(line.cost-base.cost,4*2+Math.ceil(line.stock/8)-Math.ceil(base.stock/8)+1)
  assert.equal(line.receipts,base.receipts)
  const off=decide(active,{kind:'dispatch',site:'bay',mode:'sleep',sku:'mint'})
  assert.equal(off.cash,active.cash)
  assert.equal(off.company.spent,active.company.spent)
  assert.deepEqual(industryForecast(off).lines,industryForecast(idle).lines)
  assert.equal(week(off).growth!.rigs!.bay!.wear,0)
  const noPace=offer(week(a),{pace:0})
  assert.equal(industryForecast(noPace).lines[0].record.cell,undefined)
  verify(noPace)
  const settled=week(active)
  assert.equal(settled.growth!.rigs!.bay!.wear,1)
  assert.equal(JSON.stringify(g),snap)
  const swap=boardQuote(settled,{...install,tool:'probe'})
  assert.equal(swap.cost,13)
  assert.equal(swap.next.growth!.rigs!.bay!.wear,0)
  assert.equal(decide(g,{...install,site:'reef'}),g)
  const retired=decide(active,{kind:'retire',id:'mint'})
  assert.equal(retired.growth!.rigs!.bay!.sku,undefined)
  verify(retired)
})
test('workshop maintenance cycles are forecast exactly, and retire, shortage and tamper paths stay safe',()=>{
  const order={kind:'fit' as const,site:'bay' as const,tool:'sort' as const,sku:'mint' as const}
  assert.equal(boardQuote(initial(),order).reason,'第 3 周开放')
  let g=offer(week(decide(till(initial(),3),order)))
  const boost={kind:'dispatch' as const,site:'bay' as const,mode:'boost' as const,sku:'mint' as const}
  g=decide(g,boost)
  assert.equal(industryForecast(g).lines[0].record.cell?.wear,2)
  const sim=trajectory(g)
  // The projection holds publicity and the main storyline still. Check that
  // exact case separately, then compare each fresh quote to actual accounts.
  const frozen=structuredClone(g)
  for(const item of sim.rows){
    const result=settleIndustry(frozen)
    assert.deepEqual(item.r.lines,result?.closing.lines)
    frozen.week++
  }
  for(let j=0;j<4;j++){
    const f=industryForecast(g)
    assert.deepEqual(sim.rows[j].r.lines[0].cell,f.closing.lines[0].cell)
    assert.equal(f.closing.lines[0].cell?.wear,j<3?2:undefined)
    const next=week(g,'consult','rest')
    assert.equal(next.growth!.rigs!.bay!.wear,(j+1)*2%8)
    assert.equal(next.growth!.history.at(-1)!.net,f.closing.net)
    g=next
  }
  assert.equal(operating({...g.growth!.rigs!.bay!,wear:5}),'normal')
  const bare=decide(g,{kind:'crew',site:'bay',crew:{rd:2,qa:1,fab:1,sales:1}})
  assert.equal(industryForecast(bare).lines[0].record.cell,undefined)
  verify(bare)
  const bad=structuredClone(g.growth!)
  bad.rigs!.bay!.wear=7
  assert.ok(!validEquipment(bad,g.week))
  const row=structuredClone(sim.rows[0].r.lines[0])
  assert.ok(validUse(row,g.week))
  row.cell!.made=40
  assert.ok(!validUse(row,g.week))
  const replay=structuredClone(g)
  settleIndustry(replay)
  const once=JSON.stringify(replay)
  assert.equal(settleIndustry(replay),undefined)
  assert.equal(JSON.stringify(replay),once)
})
test('only assigned staff can run a machine and the same chip cannot occupy two sites',()=>{
  let g=till(initial(),8)
  g=decide(g,{kind:'space',site:'reef',change:1})
  g=decide(g,{kind:'fit',site:'reef',sku:'mint',tool:'probe'})
  g=week(g)
  assert.equal(industryForecast(g).lines[0].record.cell,undefined)
  assert.match(boardQuote(g,{kind:'fit',site:'bay',sku:'mint',tool:'tape'}).reason,/解除/)
  const active=decide(g,{kind:'crew',site:'reef',crew:{qa:1,rd:0,fab:0,sales:0}})
  assert.equal(industryForecast(active).lines[0].record.cell?.saved,2)
  verify(week(active))
  const denied=decide(active,{kind:'allocate',id:'mint',slots:{rd:0,qa:0,fab:2,sales:1}})
  assert.equal(industryForecast(denied).lines[0].record.cell,undefined)
  assert.equal(decide(denied,{kind:'dispatch',site:'bay',mode:'sleep'}),denied)
})
test('date and caller come from the previous close, not from the selected quote or an input edit',()=>{
  let g=till(initial(),4)
  while(!shiftCall(g)&&g.week<15)g=week(g)
  const call=shiftCall(g)!
  assert.ok(call)
  const {id,week:w,ring}=call
  const before=JSON.stringify(g)
  assert.deepEqual(incoming(g.daybook!.seed,w,g.growth!.history.at(-1))?.ring,ring)
  assert.equal(shiftCall(offer(g))?.ring.code,ring.code)
  const job={kind:'answerCall' as const,id,week:w,code:ring.code}
  for(const pick of [0,1] as const){
    const picked=decide(g,{...job,pick})
    assert.equal(picked.cash,g.cash)
    assert.equal(picked.company.spent,g.company.spent)
    assert.equal(decide(picked,{...job,pick}),picked)
    assert.equal(requestOf(picked.growth!.onCall!),ring.picks[pick][0])
    assert.deepEqual(decide(picked,job),g)
    const preview=industryForecast(picked)
    verify(picked)
    const n=week(picked)
    assert.equal(decide(n,{...job,pick}),n)
    assert.equal(n.growth!.onCall,undefined)
    const d=n.growth!.history.at(-1)!.lines[0].duty!
    assert.equal(ringOf(d),ring)
    assert.deepEqual(d,preview.closing.lines[0].duty)
    verify(n)
    const fake=structuredClone(n)
    fake.growth!.history.at(-1)!.lines[0].duty!.fee=999
    assert.ok(!isGame(fake))
    const wrong=structuredClone(picked)
    wrong.growth!.onCall!.week+=3
    assert.ok(!isGame(wrong))
  }
  assert.equal(JSON.stringify(g),before)
})
test('long-running equipment uses real cycles and accounts for every answered call beyond week 32',()=>{
  let g=offer(till(initial(),4),{price:5,pace:11,policy:'demand'})
  g=decide(g,{kind:'fit',site:'bay',sku:'mint',tool:'probe'})
  while(g.phase==='plan')g=week(g,'consult','rest')
  assert.equal(g.week,32)
  g=continueCompany(g)
  const hit=new Set<string>()
  let previous=0
  for(let i=0;i<80;i++){
    if(i%14===0)g=decide(g,{kind:'fit',site:'bay',sku:'mint',tool:toolKeys[Math.floor(i/14)%3]})
    const c=shiftCall(g)
    if(c){
      assert.ok(turn(g)-previous>=2)
      previous=turn(g)
      hit.add(c.ring.code)
      g=decide(g,{kind:'answerCall',id:c.id,code:c.ring.code,week:c.week,pick:i%2===0?1:0})
    }
    const f=industryForecast(g)
    const next=runCompanyWeek(g)
    assert.equal(turn(next),turn(g)+1)
    assert.deepEqual(next.growth!.history.at(-1),f.closing)
    assert.equal(next.growth!.after!.cash,g.growth!.after!.cash+f.change)
    assert.ok(isGame(next))
    g=next
  }
  assert.ok(hit.size>=4)
  verify(g)
  assert.equal(new Set(rings.map(r=>r.code)).size,18)
})

test('launch forecast uses the probe, the actual shift and the remaining test work',()=>{
  let g=decide(till(initial(55),6),{kind:'start',id:'amber'})
  g=decide(g,{kind:'allocate',id:'amber',slots:{rd:2,qa:1,fab:0,sales:0}})
  const original=JSON.stringify(g)
  assert.equal(weeksToLaunch(g).amber,8)
  const plan=estimateCell(g,'bay','probe','normal','amber')
  const normal=plan.quote.next
  assert.equal(weeksToLaunch(normal).amber,5)
  assert.match(plan.hint,/第 10 周末.*提前 3 周/)
  const boost=decide(normal,{kind:'dispatch',site:'bay',sku:'amber',mode:'boost'})
  assert.equal(weeksToLaunch(boost).amber,8)
  for(const [game,weeks] of [[normal,5],[boost,8]] as const){
    let n=game
    for(let i=0;i<weeks;i++){
      assert.equal(weeksToLaunch(n).amber,weeks-i)
      assert.equal(n.growth!.projects[1].edition,0)
      n=week(n,'consult','rest')
    }
    verify(n)
    assert.equal(n.growth!.projects[1].edition,1)
    assert.equal(weeksToLaunch(n).amber,undefined)
  }
  assert.equal(JSON.stringify(g),original)
})
test('service, replacement and a warehouse without a tenant keep a coherent machine history',()=>{
  let g=till(initial(73),8)
  const site='reef',sku='mint'
  const crew={qa:1,rd:0,fab:0,sales:0}
  g=decide(g,{kind:'space',site,change:1})
  g=decide(g,{kind:'crew',site,crew})
  g=week(g,'consult','rest')
  g=decide(g,{kind:'fit',site,sku,tool:'probe'})
  g=week(week(g,'consult','rest'),'consult','rest')
  verify(g)
  assert.equal(g.growth!.rigs!.reef!.wear,1)
  const impossible=structuredClone(g)
  impossible.growth!.rigs!.reef!.wear=0
  assert.ok(!isGame(impossible))
  const rewrite=structuredClone(g)
  rewrite.growth!.rigs!.reef!.tool='tape'
  assert.ok(!isGame(rewrite))
  const empty=structuredClone(g)
  delete empty.growth!.rigs
  assert.ok(!isGame(empty))
  const out=decide(decide(g,{kind:'crew',site,crew:{...crew,qa:0}}),{kind:'space',site,change:-1})
  assert.equal(out.growth!.sites.reef.floors,0)
  assert.equal(industryForecast(out).lines[0].record.cell,undefined)
  const hold=week(out,'consult','rest')
  assert.equal(hold.growth!.rigs!.reef!.wear,1)
  const service=week(decide(hold,{kind:'dispatch',site,sku,mode:'care'}),'consult','rest')
  assert.equal(service.growth!.rigs!.reef!.wear,0)
  verify(service)
  const again=decide(decide(service,{kind:'space',site,change:1}),{kind:'crew',site,crew})
  assert.equal(industryForecast(again).lines[0].record.cell?.tool,'probe')
  verify(week(again,'consult','rest'))
})

test('calendar entries distinguish an installation, the last productive shift and its maintenance week',()=>{
  const monday=till(initial(),3)
  const fit=decide(monday,{kind:'fit',site:'bay',tool:'sort',sku:'mint'})
  assert.ok(outlook(fit)[1].facts.includes('临津高速分选机投用'))
  let g=decide(offer(week(fit)),{kind:'dispatch',site:'bay',mode:'boost',sku:'mint'})
  assert.ok(!datesFor(g).some(d=>d.summary.includes('投用')))
  for(let i=0;i<4;i++){
    const all=signals(g,comparePlan(g,g.plan))
    assert.equal(all.some(s=>s.where==='phone'),!!shiftCall(g))
    assert.equal(all.some(s=>s.where==='cell'),i===2)
    assert.equal(datesFor(g).some(d=>d.summary==='临津高速分选机保养'&&d.week===g.week),i===3)
    g=week(g,'consult','rest')
  }
  assert.ok(!datesFor(g).some(d=>d.summary.endsWith('保养')))
})
