import {currentAdvice} from '../src/coach.ts'
import {lessons} from '../src/lessons.ts'
import * as engine from '../src/engine.ts'
import * as model from '../src/model.ts'
import * as advisor from '../src/advisor.ts'
import * as voyage from '../src/voyage.ts'
import * as coast from '../src/coast.ts'
import * as office from '../src/management.ts'
import * as finance from '../src/finance.ts'
import * as jobs from '../src/commissions.ts'
import * as storage from '../src/storage.ts'
import {upcoming,moveStall,fairPlan} from '../src/lantern.ts'
import {spendNight} from '../src/afterHours.ts'
import {invest} from '../src/serviceOrders.ts'
import {policies,changePolicy} from '../src/service.ts'
import {repair,releaseDesign} from '../src/repair.ts'
import {available,projects,managed,currentLines} from '../src/arrayLab.ts'
import {meetTonight,duetLock} from '../src/duet.ts'
import {companyResult} from '../src/journey.ts'
import * as rules from '../src/rules.ts'
import assert from 'node:assert/strict'
// Reproducible mixed decisions and interrupted save paths. No browser state
// or pre-filled checkpoint is required. The adviser fills only empty slots.
let seed=61784355, trial=0, week=0
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const pick=arr=>arr[Math.floor(rand()*arr.length)]
const prefs={chains:0,weeks:0,expansions:0,directives:0,agreements:0,receipts:0,paid:0,ends:{},tuned:0,reloaded:0,dates:0,festival:0,lit:0,invested:0,appointed:0,designs:0,duets:0,balances:0}
// Exercise the tutorial on the same mixed companies as the simulation,
// including partial plans, tight budgets and different team rosters.
const tips=new Set()
function checkTip(g){
  const a=currentAdvice(g)
  assert.ok(lessons[a.topic]&&a.title&&a.text)
  assert.doesNotMatch(a.text,/undefined|NaN/)
  if(g.phase!=='plan')return
  tips.add(a.id)
  if(a.advance)assert.equal(g.plan.length,2,a.id)
  if(a.action){
    const id=a.action
    if(['survey','visit','explore'].includes(id)){
      assert.ok(model.leads.some(person=>!rules.reason(g,{id,person})),a.id+' '+id)
    }else{
      const items=a.link?.to==='ops'?rules.office:model.sequel(g)?rules.bridgeActions:g.tapeWeek?rules.production:rules.preLab
      assert.ok(items.includes(id),a.id+' '+id)
      assert.equal(rules.reason(g,{id}),'',a.id+' '+id)
    }
  }
  if(a.site)assert.equal(voyage.sailLock(g,{kind:'erect',id:a.site}),'',a.id)
  if(a.reserve!==undefined)assert.equal(voyage.sailLock(g,{kind:'reserve',value:a.reserve}),'',a.id)
  if(a.mode)assert.equal(voyage.sailLock(g,{kind:'mode',value:a.mode}),'',a.id)
}
function check(g){
  assert.ok(storage.isGame(g),g.week+' '+g.phase+' '+g.script[0]?.place+' '+g.ending)
  return g
}
function read(g){
  let i=0
  while(g.phase==='read'){
      checkTip(g)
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
  {kind:'appoint',id:pick(model.staffIds),track:pick(['mentor','expert'])},
  {kind:'release',id:pick(model.staffIds)},
  {kind:'note',id:pick(office.noteKeys)},
  {kind:'holiday',id:pick(model.leads)},
  {kind:'media',id:pick(model.campaigns),face:pick(model.leads)}
])
const repairs=[[[4],[2]],[[1,2],[2]],[[6],[7,3]],[[0,7],[0,6]],[[1,3],[4,5]],[[0,2],[0,7,5]],[[3,2,1],[0,4]],[[5,7,6],[6,0,4]],[[1,3,2],[6,1,7]]]
try{
  for(trial=0;trial<120;trial++){
    const hard=trial%2===1
    let opening=engine.start(hard,61784355+trial)
    let g=read(opening)
    let save=storage.fresh()
    for(let j=0;j<32;j++){
      week=g.week
      assert.equal(g.phase,'plan')
      checkTip(g)
      assert.equal(g.reports.length,j)
      assert.equal(g.week,j+1)
      assert.equal(g.products?.length??0,Number(week>12)+Number(week>22))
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
          if(action.kind==='appoint')prefs.appointed++
      }
      for(const p of projects){
        if(!available(g,p*3)||managed(g,p)||rand()<.74)continue
        for(let id=p*3;id<p*3+3;id++){
          if(currentLines(g,id).sealed)continue
          const [rows,cols]=repairs[id]
          for(const index of rows)g=repair(g,id,{axis:'rows',index})
          for(const index of cols)g=repair(g,id,{axis:'cols',index})
          g=check(repair(g,id,'submit'))
          assert.ok(currentLines(g,id).sealed)
          if(rand()<.47)break
        }
        const after=releaseDesign(g,p,g.cash>200&&rand()<.67?'retain':'license')
        if(after!==g){prefs.designs++;g=read(after)}
      }
      if(!rules.reason(g,{id:'visit',person:'shen'})&&trial%6===0)g=engine.schedule(g,{id:'visit',person:'shen'})
      if(!duetLock(g)&&rand()<.71){g=read(meetTonight(g));prefs.duets++}
      const choices=upcoming(g)
      if(choices.length&&rand()<.46){
        const {id,kind}=pick(choices)
        const event=check(spendNight(g,id,kind))
        g=read(event)
        assert.equal(upcoming(g).length,0)
        if(kind==='after')prefs.dates++
        else prefs.festival++
      }
      if(g.lights&&rand()<.63)g=moveStall(g,pick(g.lights.flatMap((id,i)=>id?[i]:[])),Math.floor(rand()*8))
      if(fairPlan(g).count>0)prefs.lit++
      for(const p of g.products??[]){
        if(rand()<.68)g=check(changePolicy(g,p.line,pick(policies)))
        if(rand()<.26){
          const updated=invest(g,p.line,pick(['lot','upgrade']))
          if(g!==updated)prefs.invested++
          g=check(updated)
        }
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
      checkTip(g)
      const {plan}=advisor.propose(g)
      assert.equal(plan.length,2)
      const w=check({...g,plan})
      const before=JSON.stringify(w)
      const next=engine.projectAccounts(w)
      assert.equal(next.cash,rules.forecastCash(w).amount,'cash '+next.cash+' expected '+rules.forecastCash(w).amount)
      advisor.deskAdvice(w);advisor.deadline(w);checkTip(w)
      if(next.cash<0)assert.ok(['lowCash','cashReset'].includes(currentAdvice(w).id),'no advance warning before deficit')
      assert.equal(JSON.stringify(w),before)
      prefs.balances++
      const report=read(engine.playWeek(w))
      assert.equal(report.phase,'report')
      checkTip(report)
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
      opening=engine.nextWeek(report)
      g=read(opening)
      if(opening.phase!=='read')opening=null
      if(g.phase==='end'){
        const name=companyResult(g).title
        prefs.ends[name]=(prefs.ends[name]||0)+1
        if(week===32)prefs.chains++
        else assert.ok(g.cash<0||g.flags.includes('closed'))
        break
      }
    }
    if(trial%40===39)console.log('trials',trial+1,prefs.weeks)
  }
  assert.equal(prefs.agreements,prefs.receipts)
  assert.ok(prefs.paid>0&&prefs.receipts>prefs.paid)
  assert.ok(prefs.chains>0&&prefs.tuned>0&&prefs.expansions>0)
  assert.ok(prefs.appointed&&prefs.designs&&prefs.duets&&prefs.weeks===prefs.balances)
  assert.ok(prefs.invested&&prefs.dates&&prefs.festival&&prefs.lit)
  assert.equal(Object.values(prefs.ends).reduce((a,b)=>a+b,0),120)
  console.log('distinct office tips',tips.size)
  console.log('PASS',JSON.stringify(prefs))
}catch(err){
  console.log({trial,week,seed},err)
  process.exitCode=1
}
