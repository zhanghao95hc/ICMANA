import assert from 'node:assert/strict'
import test from 'node:test'
import { nextWeek, playWeek, projectAccounts, schedule, start } from '../src/engine.ts'
import type { ActionId, Game, Lead } from '../src/model.ts'
import { isNewcomer, leads } from '../src/model.ts'
import { fresh, isGame, parseLibrary, saveTurn, serialize } from '../src/storage.ts'
import { forecastCash } from '../src/rules.ts'
import { chooseTrial, currentTrial, designs, matchesRound, pauseTrial, sampleAt, sampleAtWeek, settleTrial, trialCount, trialLock, trialOptions, trialProgress, trialReply } from '../src/trials.ts'
import { officeSignals, shiftFor } from '../src/officeSignals.ts'
import { currentTask } from '../src/officeShift.ts'
import { deskFor, currentFloor } from '../src/workplace.ts'
import { build, desk, post, read, reportWeek, week } from './play.ts'
import { propose } from '../src/advisor.ts'
import { suggest } from '../src/agenda.ts'

const monday=()=>read(start(false,101))
const plan=(g:Game,a:ActionId,b:ActionId='rest')=>schedule(schedule(g,{id:a}),{id:b})
const tasks:Record<Lead,[ActionId,ActionId]>={
  shen:['design','verify'],xia:['verify','review'],lin:['review','verify'],
  xu:['design','pitch'],chi:['design','verify'],tao:['review','consult']
}
const library=(g:Game,base?:Game)=>serialize({...fresh(),auto:saveTurn(g,base?saveTurn(base):null)})

test('six proposals × two outcomes. The archive, receipt, payment and desk all agree',()=>{
  for(const id of leads)for(const dest of ['keep','send'] as const){
    const opening=monday(),d=designs[id]
    let g=opening
    if(isNewcomer(id)){
      assert.equal(chooseTrial(g,id,dest),g)
      g=post(g,id)
    }
    const [a,b]=tasks[id]
    const first=chooseTrial(g,id,dest)
    assert.equal(first.company.spent,g.company.spent+1)
    assert.equal(first.cash,g.cash)
    assert.equal(g.trials,undefined)
    assert.equal(chooseTrial(first,id,dest),first)
    assert.equal(pauseTrial(first).company.spent,first.company.spent)
    assert.equal(trialProgress(plan(first,a,b))?.by,a)
    assert.equal(trialProgress(plan(first,a,b))?.cash,0)
    const r1=reportWeek(first,a,b)
    assert.equal(sampleAtWeek(r1,1),id)
    assert.equal(sampleAt(r1,id)?.done,undefined)
    assert.equal(trialCount(r1),0)
    assert.equal(trialReply(r1),undefined)
    assert.ok(parseLibrary(library(r1,opening)))
    const next=read(nextWeek(r1))
    const arranged=plan(next,b)
    const copy=structuredClone(arranged)
    const projected=projectAccounts(arranged)
    const normal=projectAccounts(pauseTrial(arranged))
    assert.equal(forecastCash(arranged).trial,dest==='send'?d.cash:0)
    assert.equal(projected.cash,normal.cash+(dest==='send'?d.cash:0))
    assert.equal(projected.morale,Math.min(100,normal.morale+(dest==='send'?0:d.spirit)))
    assert.equal(projected.rep,Math.min(100,normal.rep+(dest==='send'?2:0)))
    assert.equal(projected.bond[id],Math.min(100,normal.bond[id]+(dest==='send'?2:5)))
    assert.deepEqual(arranged,copy)
    const r=read(playWeek(arranged))
    assert.equal(trialCount(r),1)
    assert.equal(sampleAt(r,id)?.done?.week,2)
    assert.equal(currentTrial(r),undefined)
    assert.equal(r.reports.at(-1)?.entries.filter(s=>s.includes('结对试作')).length,1)
    assert.equal(trialReply(r),undefined)
    const loaded=parseLibrary(library(r,next))?.auto
    assert.ok(loaded?.weekStart)
    assert.deepEqual(loaded.weekStart.trials,next.trials)
    assert.equal(trialCount(loaded.weekStart),0)
    assert.deepEqual(reportWeek(loaded.weekStart,b),r)
    const again=read(nextWeek(loaded.game))
    assert.equal(trialReply(again)?.id,id)
    assert.deepEqual(officeSignals(again,0).kept,dest==='keep'?[id]:[])
    assert.equal(chooseTrial(again,id,dest),again)
    assert.equal(trialProgress(plan(again,b)),undefined)
    const after=week(again)
    assert.equal(trialReply(after),undefined)
    assert.equal(trialCount(after),1)
    assert.equal(trialReply(after,3)?.id,id)
  }
})

test('switching, suspending and editing the destination preserve spent transactions and timing',()=>{
  const base=monday()
  const first=chooseTrial(base,'shen','keep')
  const second=chooseTrial(first,'xia','send')
  assert.equal(second.company.spent,2)
  assert.ok(trialLock(second,'lin'))
  assert.equal(chooseTrial(second,'lin','send'),second)
  const back=chooseTrial(pauseTrial(second),'shen','send')
  assert.equal(back.company.spent,2)
  assert.equal(sampleAt(second,'shen')?.path,'keep')
  assert.equal(sampleAt(back,'shen')?.path,'send')
  assert.equal(sampleAt(back,'xia')?.path,'send')
  const r=week(back,'design','verify')
  assert.equal(sampleAt(r,'shen')?.first?.week,1)
  assert.equal(sampleAt(r,'xia')?.first,undefined)
  const delay=week(pauseTrial(r),'verify','consult')
  assert.equal(trialProgress(delay),undefined)
  const live=chooseTrial(delay,'shen','keep')
  assert.equal(live.company.spent,0)
  const last=week(live,'pitch')
  assert.equal(sampleAt(last,'shen')?.done?.week,3)
  assert.equal(chooseTrial(last,'xia','keep').company.spent,0)
  assert.equal(trialCount(last),1)
  assert.equal(chooseTrial(last,'shen','send'),last)
  assert.equal(matchesRound('shen',1,{id:'visit',person:'lin'}),false)
  assert.equal(matchesRound('shen',1,{id:'visit'}),false)
  assert.equal(matchesRound('shen',1,{id:'visit',person:'shen'}),true)
  assert.equal(matchesRound('shen',0,{id:'design',person:'shen'}),false)
})

test('a released partner returns to a reserved sample. Work and keepsake follow the employee across cities',()=>{
  let g=chooseTrial(post(monday(),'chi'),'chi','keep')
  const a=plan(g,'design')
  assert.equal(shiftFor(g,2).trial?.booked,false)
  assert.equal(currentTask(shiftFor(a,2),'chi'),designs.chi.rounds[0].title)
  g=week(g,'design')
  const suspended=desk(g,{kind:'release',id:'chi'})
  assert.equal(currentTrial(suspended),undefined)
  assert.equal(chooseTrial(suspended,'chi','keep'),suspended)
  g=week(suspended,'verify','consult')
  assert.equal(trialCount(g),0)
  const remote=post(build(g,'branch'),'chi','river')
  const ready=chooseTrial(remote,'chi','keep')
  assert.equal(ready.company.spent,remote.company.spent)
  assert.equal(shiftFor(ready,3).trial?.by,'chi')
  const done=week(ready,'pitch','rest')
  assert.deepEqual(officeSignals(done,3).kept,['chi'])
  assert.ok(deskFor(currentFloor(done.company,'river'),'chi'))
  assert.ok(!deskFor(currentFloor(done.company,'bay'),'chi'))
  const back=post(done,'chi','bay')
  assert.ok(deskFor(currentFloor(back.company),'chi'))
  assert.deepEqual(officeSignals(back,5).kept,['chi'])
})

test('caps, rehearsal with a partner and idempotent settlement',()=>{
  let g=week(chooseTrial(monday(),'shen','keep'),'design')
  g=plan({...g,partner:'shen',morale:99,bond:{...g.bond,shen:98}},'pitch')
  settleTrial(g)
  assert.equal(g.morale,100)
  assert.equal(g.bond.shen,100)
  assert.ok(sampleAt(g,'shen')?.partner)
  const receipt=structuredClone(g)
  settleTrial(g)
  assert.deepEqual(g,receipt)
})

test('the same project can carry over week 12, 22 and finish on the last working Friday',()=>{
  let g=monday()
  for(const w of [12,22,31]){
    while(g.week<w){
      assert.equal(g.phase,'plan')
      g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
    }
    const id=w===12?'shen':w===22?'xu':'chi'
    if(id==='chi')g=post(g,id)
    const r=reportWeek(chooseTrial(g,id,'send'),'consult','rest')
    assert.equal(sampleAt(r,id)?.first?.week,w)
    const next=read(nextWeek(r))
    if(w===31){
      assert.ok(trialLock(next,'xia').includes('两个工作周'))
      assert.equal(chooseTrial(next,'xia','keep'),next)
    }
    assert.ok(!trialLock(next,id))
    const r2=reportWeek(next,'pitch','rest')
    assert.equal(sampleAt(r2,id)?.done?.week,w+1)
    g=read(nextWeek(r2))
    assert.equal(g.phase,w===31?'end':'plan')
    assert.ok(parseLibrary(library(g)))
  }
  assert.equal(trialCount(g),3)
})

test('invalid steps, nonexistent receipts, mismatched checkpoints and duplicate work are rejected',()=>{
  const base=chooseTrial(monday(),'shen','keep')
  const first=week(base,'design','verify')
  const done=reportWeek(first,'pitch','rest')
  assert.ok(isGame(done))
  const corrupt=(change:(g:Game)=>void)=>{
    const copy=structuredClone(done)
    change(copy)
    assert.equal(isGame(copy),false)
    assert.equal(parseLibrary(library(copy)),null)
  }
  corrupt(g=>{g.trials!.active='shen'})
  corrupt(g=>{g.trials!.records.shen!.first!.by='consult'})
  corrupt(g=>{g.trials!.records.shen!.done!.week=1})
  corrupt(g=>{g.trials!.records.shen!.partner=true})
  corrupt(g=>{g.trials!.records.shen!.start=3})
  corrupt(g=>{g.trials!.records.shen!.first=undefined})
  corrupt(g=>{g.trials!.records.lin={start:1,path:'keep',first:{week:1,by:'layout'}}})
  const other=week(monday(),'design','verify')
  assert.equal(parseLibrary(library(done,other)),null)
  const redirect=chooseTrial(first,'shen','send')
  assert.ok(parseLibrary(library(redirect,first)))
  assert.equal(currentTrial(parseLibrary(library(redirect,first))!.auto!.game),'shen')
})

test('a recommendation respects the chosen partner and never auto-books a date',()=>{
  for(const id of leads){
    const g=chooseTrial(isNewcomer(id)?post(monday(),id):monday(),id,'keep')
    assert.ok(trialOptions(g,id,0).length)
    const plan=suggest(g,'team',[])
    assert.ok(!plan.some(k=>k.id==='visit'))
    assert.ok(trialProgress(g,plan))
  }
})
