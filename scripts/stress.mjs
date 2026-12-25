import * as engine from '../src/engine.ts'
import * as model from '../src/model.ts'
import * as advisor from '../src/advisor.ts'
import * as voyage from '../src/voyage.ts'
import * as coast from '../src/coast.ts'
import * as office from '../src/management.ts'
import * as finance from '../src/finance.ts'
import * as jobs from '../src/commissions.ts'
import * as storage from '../src/storage.ts'
import * as rules from '../src/rules.ts'
import assert from 'node:assert/strict'
// Reproducible mixed decisions and interrupted save paths. No browser state
// or pre-filled checkpoint is required. The adviser fills only empty slots.
let seed=61784355, trial=0, week=0
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const pick=arr=>arr[Math.floor(rand()*arr.length)]
const prefs={chains:0,weeks:0,expansions:0,directives:0,agreements:0,receipts:0,paid:0,ends:{},tuned:0,reloaded:0}
function check(g){
  assert.ok(storage.isGame(g),g.week+' '+g.phase+' '+g.script[0]?.place+' '+g.ending)
  return g
}
function read(g){
  let i=0
  while(g.phase==='read'){
      const opts=g.script[0].options
      if(i++>140)throw Error('stuck')
      const sel=opts?opts.some(x=>x.effect?.flag==='closed')?0:Math.floor(rand()*opts.length):undefined
      g=engine.advance(g,sel)
  }
  return check(g)
}
const weekly=()=>pick([
  {kind:'build',id:pick(model.buildings)},
  {kind:'leave',id:pick(model.buildings)},
  {kind:'post',id:pick(model.staffIds),town:pick(['bay','river'])},
  {kind:'post',id:pick(model.staffIds),town:'bay'},
  {kind:'release',id:pick(model.staffIds)},
  {kind:'note',id:pick(office.noteKeys)},
  {kind:'holiday',id:pick(model.leads)},
  {kind:'media',id:pick(model.campaigns),face:pick(model.leads)}
])
try{
  for(trial=0;trial<120;trial++){
    const hard=trial%2===1
    let opening=trial%5===4?engine.depart(undefined,hard):trial%5===3?engine.continueRun(undefined,hard):engine.start(hard)
    let g=read(opening)
    let save=storage.fresh()
    for(let j=0;j<32;j++){
      week=g.week
      assert.equal(g.phase,'plan')
      const start=storage.saveTurn(g,opening?storage.saveTurn(opening):save.auto)
      opening=null
      assert.equal(start.weekStart?.week,g.week)
      if(rand()<.56){
        let q=jobs.signAgreement(g,jobs.windowAt(g),Math.floor(rand()*2))
        if(q!==g)prefs.agreements++
        g=check(q)
      }
      for(let i=0;i<6;i++){
          const action=weekly()
          if(rand()<.45||office.officeQuote(g,action).reason)continue
          g=read(office.manage(g,action))
          prefs.directives++
          if(action.kind==='build')prefs.expansions++
      }
      if(g.ledger)g=finance.choosePayment(g,pick(['term','spot']))
      if(g.isles){
          g=voyage.sail(g,{kind:'reserve',value:pick([0,15,30,45])})
          g=voyage.sail(g,{kind:'mode',value:pick(coast.modes)})
          let available=coast.sites.filter(id=>!voyage.sailLock(g,{kind:'erect',id}))
          if(available.length){
            const id=pick(available),k=coast.sites.indexOf(id)
            g=check(voyage.sail(g,{kind:'erect',id}))
            const center=[4,10,7,5,9,8][k]
            if(rand()<.8){g=voyage.sail(g,{kind:'tune',id,dial:{center:g.route==='harbor'?center:15-center,width:[3,3,5,5,7,7][k],gain:[3,4,3,4,4,3][k]}});if(coast.station(g,id)?.tuned)prefs.tuned++}
            if(rand()<.7)g=read(voyage.sail(g,{kind:'story',id}))
          }
          if(rand()<.4)g=read(voyage.sail(g,{kind:'mystery'}))
      }
      check(g)
      if(rand()<.54){
        for(let k=0;k<6;k++){
            const id=pick(model.actions.filter(key=>key!=='hire'))
            const action=['survey','visit','explore'].includes(id)?{id,person:pick(model.leads)}:{id}
            if(rules.reason(g,action))continue
            g=engine.schedule(g,action);break
        }
      }
      const {plan}=advisor.propose(g)
      assert.equal(plan.length,2)
      const w=check({...g,plan})
      const before=JSON.stringify(w)
      const next=engine.projectAccounts(w)
      assert.equal(next.cash,rules.forecastCash(w).amount,'cash '+next.cash+' expected '+rules.forecastCash(w).amount)
      advisor.deskAdvice(w);advisor.deadline(w)
      assert.equal(JSON.stringify(w),before)
      const report=read(engine.playWeek(w))
      assert.equal(report.phase,'report')
      if(jobs.signedJob(report)?.result){
          prefs.receipts++
          if(jobs.signedJob(report).result==='paid')prefs.paid++
      }
      prefs.weeks++
      save.auto=storage.saveTurn(report,start)
      if(rand()<.2||week===32){
          save.album=engine.remember(save.album,report)
          const loaded=storage.parseLibrary(storage.serialize(save))
          assert.ok(loaded,'migration W'+week)
          assert.equal(loaded.auto.game.cash,report.cash)
          assert.equal(loaded.auto.weekStart?.cash,start.game.cash)
          prefs.reloaded++
      }
      g=read(engine.nextWeek(report))
      if(g.phase==='end'){
        prefs.ends[g.ending]=(prefs.ends[g.ending]||0)+1
        if(engine.canContinue(g))opening=engine.continueRun(g)
        else if(engine.canSail(g))opening=engine.depart(g)
        else{if(week===32)prefs.chains++;break}
        g=read(opening)
      }
    }
    if(trial%40===39)console.log('trials',trial+1,prefs.weeks)
  }
  assert.equal(prefs.agreements,prefs.receipts)
  assert.ok(prefs.paid>0&&prefs.receipts>prefs.paid)
  assert.ok(prefs.chains>0&&prefs.tuned>0&&prefs.expansions>0)
  console.log('PASS',JSON.stringify(prefs))
}catch(err){
  console.log({trial,week,seed},err)
  process.exitCode=1
}
