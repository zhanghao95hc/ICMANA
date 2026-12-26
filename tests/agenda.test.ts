import test from 'node:test'
import assert from 'node:assert/strict'
import { actionReadout } from '../src/actionReadout.ts'
import { adoptPlan, agendaLock, choices, comparePlan, samePlan, signals, suggest } from '../src/agenda.ts'
import { deskAdvice, propose } from '../src/advisor.ts'
import { jobs, signAgreement } from '../src/commissions.ts'
import { advance, nextWeek, playWeek, schedule, start } from '../src/engine.ts'
import { choosePayment } from '../src/finance.ts'
import type { Action, Game, Report } from '../src/model.ts'
import { availablePlan, forecastCash, preview, reason, tapeCost } from '../src/rules.ts'
import { budgetAtCommit, budgetValid, compareCash } from '../src/settlement.ts'
import { fresh, isGame, parseLibrary, saveTurn, serialize } from '../src/storage.ts'
import { chooseTrial } from '../src/trials.ts'
import { read, reportWeek, week } from './play.ts'

const open=(challenge=false,route:0|1=0)=>read(start(challenge,2),{route})
const advanceTo=(g:Game,n:number)=>{
  while(g.week<n){
    assert.equal(g.phase,'plan')
    g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  }
  return g
}
const restored=(g:Game)=>parseLibrary(serialize({...fresh(),auto:saveTurn(g)}))?.auto?.game
const verify=(r:Report)=>{
  const b=r.budget!
  assert.ok(budgetValid(b,true))
  const receipt=compareCash(r)!
  assert.equal(r.before.cash+receipt.prepared+b.scheduled+receipt.operating,b.balance)
  assert.equal(b.balance+receipt.changes.reduce((sum,x)=>sum+x.amount,0),r.after.cash)
  assert.equal(receipt.diff,r.after.cash-b.balance)
  assert.ok(receipt.changes.every(c=>c.amount!==0))
  return receipt
}

test('first week. Schedule order is real and the adviser sees passive progress',()=>{
  const g=open(),copy=structuredClone(g)
  const a=suggest(g,'goal')
  assert.deepEqual(a,[{id:'design'},{id:'layout'}])
  const bad=[...a].reverse()
  assert.match(deskAdvice(g).tips[0].title,/先做电路设计/)
  assert.match(agendaLock(g,bad),/设计 30%/)
  assert.equal(adoptPlan(g,bad),g)
  assert.equal(adoptPlan(g,[]),g)
  assert.equal(adoptPlan(g,[...a,...a]),g)
  assert.equal(adoptPlan(g,[{id:'survey',person:'shen'}]),g)
  assert.equal(adoptPlan(g,[{id:'explore',person:'chi'}]),g)
  assert.equal(adoptPlan(g,[{id:'design',person:'shen'}]),g)
  const chosen=adoptPlan(g,a)
  const c=comparePlan(g,a)
  assert.equal(c.closing.design,preview(chosen).design+3)
  assert.deepEqual(c.goals.map(k=>k.next),[50,38,12])
  assert.equal(c.closing.cash,289)
  assert.equal(comparePlan(g,suggest(g,'cash')).closing.cash,396)
  assert.equal(adoptPlan(chosen,a),chosen)
  assert.equal(samePlan(chosen.plan,a),true)
  assert.equal(samePlan([{id:'visit',person:'shen'}],[{id:'visit',person:'lin'}]),false)
  assert.deepEqual(availablePlan(g,[a[1]]),[])
  a.shift()
  assert.equal(chosen.plan.length,2)
  assert.deepEqual(g,copy)
})

test('single-card readouts quote the same known expenses as the full plan, without touching the office',()=>{
  const intro=open()
  assert.equal(actionReadout(intro,'layout'),undefined)
  assert.match(actionReadout(intro,'design')!.text,/可接版图/)
  for(const challenge of [false,true])for(const route of [0,1] as const){
    let g=open(challenge,route)
    for(const w of [1,5,8,11,14,21,23,30,32]){
      g=advanceTo(g,w)
      const proposal=propose(g).plan
      for(const cursor of [g,schedule(g,proposal[0])]){
        const before=structuredClone(cursor)
        for(const a of choices(cursor).slice(0,2).flat()){
          const row=actionReadout(cursor,a.id)
          const chosen=schedule(cursor,a)
          if(chosen===cursor){assert.equal(row,undefined);continue}
          assert.ok(row)
          assert.equal(row.cash,comparePlan(cursor,chosen.plan).closing.cash)
          assert.equal(row.cash,forecastCash(chosen).amount)
          if(row.cash<0)assert.equal(row.tone,'warn')
        }
        assert.deepEqual(cursor,before)
      }
      assert.equal(actionReadout({...g,plan:proposal},'consult'),undefined)
    }
  }
})

test('committed budget survives a mid-story save and reconciles a real decision',()=>{
  const g=open(),chosen=adoptPlan(g,suggest(g,'goal'))
  const b=budgetAtCommit(chosen)
  assert.equal(b.balance,289)
  assert.equal(b.scheduled,-19)
  const cut=playWeek(chosen)
  assert.deepEqual(cut.budget,b)
  const after=read(restored(cut)!)
  assert.deepEqual(after,read(cut))
  assert.equal(after.cash,282)
  assert.equal(after.budget,undefined)
  const r=after.reports[0],receipt=verify(r)
  assert.equal(receipt.diff,-7)
  assert.equal(receipt.prepared,0)
  assert.equal(receipt.operating,-12)
  assert.equal(receipt.changes.length,1)
  assert.equal(receipt.changes[0].amount,-7)
  assert.equal(agendaLock(after,[]),'只能在办公室安排')
  assert.equal(adoptPlan(after,chosen.plan),after)
  const next=read(nextWeek(after))
  assert.deepEqual(restored(next)?.reports[0],r)
  const legacy=structuredClone(after)
  delete legacy.reports[0].budget
  assert.equal(compareCash(legacy.reports[0]),undefined)
  assert.ok(restored(legacy))
  const oldCut=structuredClone(cut)
  delete oldCut.budget
  assert.equal(compareCash(read(restored(oldCut)!).reports[0]),undefined)
})

test('tape-out, premium packaging, a signed job and emergency credit have separate receipts',()=>{
  const week8=advanceTo(open(),8)
  assert.equal(week8.tapeWeek,0)
  const a=adoptPlan(week8,propose(week8).plan)
  for(const premium of [false,true]){
    let n=playWeek(a)
    while(n.phase==='read'){
      assert.ok(isGame(n))
      const o=n.script[0].options
      if(o?.some(c=>c.effect?.tape)){
        assert.equal(o.length,2)
        assert.deepEqual(restored(n),n)
        n=advance(n,Number(premium))
      }else n=advance(n,o?0:undefined)
    }
    const r=n.reports.at(-1)!
    assert.equal(r.budget?.tape,-tapeCost(week8)-(premium?32:0))
    assert.ok(verify(r).changes.some(q=>q.label==='签字流片'))
  }
  const signed=signAgreement(open(),0,0)
  const r=reportWeek(signed,'design','verify').reports[0]
  assert.equal(verify(r).prepared,-jobs[0].choices[0].cost)
  const third=advanceTo(signed,3)
  const chosen=suggest(third,'goal')
  const comparison=comparePlan(third,chosen)
  assert.ok(comparison.job?.passes)
  assert.ok(signals(third,comparison).some(n=>n.title.includes(jobs[0].choices[0].name)))
  const paid=read(playWeek(adoptPlan(third,chosen))).reports.at(-1)!
  assert.equal(paid.budget?.job,jobs[0].choices[0].pay)
  assert.equal(verify(paid).changes.filter(c=>c.label==='委托验收').length,1)
  const poor=reportWeek({...open(),cash:0},'rest','rest')
  assert.equal(poor.reports[0].budget?.credit,90)
  assert.ok(verify(poor.reports[0]).changes.some(q=>q.label==='紧急周转'))
})

test('A/B forecasts and recommendations work without mutating either difficulty or timeline',()=>{
  for(const challenge of [false,true])for(const route of [0,1] as const){
    let g=open(challenge,route)
    for(let w=1;w<=32;w++){
      assert.equal(g.week,w)
      if(challenge&&g.tapeWeek)g=choosePayment(g,w%2?'spot':'term')
      if(w===1)g=chooseTrial(g,'shen','send')
      const copy=structuredClone(g)
      const p=suggest(g,'goal'),c=comparePlan(g,p)
      const all=choices(g).flat()
      for(const a of all)assert.equal(!!agendaLock(g,[a]),!!reason(g,a,[]))
      for(const kind of ['goal','team','cash'] as const){
        const plan=suggest(g,kind,[])
        assert.equal(plan.length,2)
        assert.equal(agendaLock(g,plan),'')
        const comp=comparePlan(g,plan)
        assert.equal(comp.closing.cash,forecastCash({...g,plan}).amount,'known cash in week '+w)
        assert.equal(comp.ships,forecastCash({...g,plan}).ships)
        assert.ok(!plan.some(a=>a.id==='visit'))
        assert.ok(signals(g,comp).length>0)
        const one=schedule(g,plan[0])
        assert.deepEqual(suggest(one,kind)[0],plan[0])
      }
      if(w===26)assert.ok(signals(g,c).some(s=>s.where==='chart'&&s.risk))
      assert.deepEqual(g,copy)
      const r=read(playWeek(adoptPlan(g,p)))
      assert.equal(r.phase,'report')
      const latest=r.reports.at(-1)!
      assert.equal(latest.budget?.balance,c.closing.cash)
      const receipt=verify(latest)
      if(w===13||w===23)assert.equal(receipt.prepared,w===13?120:96)
      g=read(nextWeek(r))
    }
    assert.equal(g.phase,'end')
    assert.equal(g.reports.length,32)
    assert.ok(restored(g))
  }
})

test('forged receipt fields cannot crash the report. Old budgets are optional',()=>{
  const sample=week(open(),'design','verify')
  const b=sample.reports[0].budget!
  for(const bad of [null,{...b,choices:null},{...b,choices:[null]},{...b,choices:[{amount:NaN,label:''}]},{...b,received:undefined},
    {...b,shipped:-1},{...b,start:1e9},{...b,tape:4},{...b,job:-1},{...b,credit:'cash'},{...b,balance:.5}]){
    assert.equal(budgetValid(bad,true),false)
    assert.equal(restored({...sample,reports:[{...sample.reports[0],budget:bad} as Report]}),undefined)
  }
  assert.equal(isGame({...sample,budget:b}),false)
  const unknown:Action[]=[{id:'visit',person:'tao'}]
  assert.ok(agendaLock(open(),unknown))
})
