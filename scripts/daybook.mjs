// Reproducible 32-week companies. Spend, defer and ignore notes at different
// points in the turn. Never synthesize a page or grant money to unlock a visit.
import assert from 'node:assert/strict'
import { advance, nextWeek, playWeek, projectAccounts, start } from '../src/engine.ts'
import { bookRelay, booked, callAt } from '../src/relay.ts'
import { shareSupper, supperLock } from '../src/supper.ts'
import { keepDate, replyTo, setEvening } from '../src/dates.ts'
import { shiftCall } from '../src/switchboard.ts'
import { toolKeys } from '../src/workcell.ts'
import { propose } from '../src/advisor.ts'
import { decide, recipeOf } from '../src/board.ts'
import { deskCases } from '../src/deskCases.ts'
import { stages, vignettes } from '../src/breakroom.ts'
import { answerNote, connectedPage, echoAt, noteFor, noteQuote, pageAt, pageKey, unavailable } from '../src/daybook.ts'
import { suggestMask, trimLimit } from '../src/foundry.ts'
import { manage, viewRoom } from '../src/management.ts'
import { profiles, staffIds } from '../src/model.ts'
import { availablePlan, estimates, forecastCash, preview } from '../src/rules.ts'
import { fresh, isGame, parseLibrary, saveTurn, serialize } from '../src/storage.ts'
import { sail } from '../src/voyage.ts'
import { stationedAt } from '../src/workplace.ts'

const counts={bookings:0,meals:0,films:0,games:0,weeks:0,pages:0,answers:0,skips:0,links:0,echoes:0,checks:0,restores:0,river:0,charges:0,preparations:0,spent:0,earned:0,maxIncome:0,repeat:0,stage:{},speaker:{},reach:{}}
const runs=Number(process.argv[2]||192)
const count=(map,key)=>map[key]=(map[key]??0)+1
function read(g,route){
  for(let i=0;g.phase==='read';i++){
    assert.ok(i<140)
    const choices=g.script[0].options
    g=advance(g,choices?choices.some(c=>c.effect?.route)?route:0:undefined)
  }
  return g
}
// Spread the short run over the same 192 starts, preserving both contracts,
// each hire profile, each production line and both difficulty settings.
for(let index=0;index<runs;index++){
  const trial=Math.floor(index/192)*192+(index*37)%192
  const route=trial%2,hard=(trial>>1)%2===1,delay=trial%11<2
  const finish=g=>read(g,route)
  let g=finish(start(hard,Math.imul(trial+124,2654435761)))
  const ids=new Set()
  let income=0,streak=0
  for(let w=1;w<=32;w++){
    assert.equal(g.week,w)
    assert.equal(g.phase,'plan')
    const monday=g,p=pageAt(g)
    if(p){
      const note=noteFor(p)
      if(note.follows){
        const earlier=connectedPage(g,p)
        assert.equal(earlier?.id,note.follows.id)
        assert.equal(earlier?.decision?.option,note.follows.option)
        assert.equal(connectedPage(g,earlier),p)
        counts.links++
      }
      count(counts.reach,note.id)
      count(counts.stage,p.stage)
      count(counts.speaker,note.by)
      assert.ok(note.during.includes(p.stage))
      assert.equal(note.from??stationedAt(g.company,note.by),p.town)
      assert.equal(unavailable(g,p),'')
      assert.ok(!ids.has(p.id))
      ids.add(p.id)
      counts.pages++
      counts.river+=Number(p.town==='river')
      if(pageAt(g,w-1)&&noteFor(pageAt(g,w-1)).by===note.by)counts.repeat++
      assert.ok(++streak<=3)
    }else streak=0
    if(echoAt(g))counts.echoes++
    if(w===1&&trial%5===1)g=decide(g,{kind:'start',id:'mint',withTeam:true})
    if(w===1&&trial%5>=2)g=finish(manage(g,{kind:'post',id:staffIds[Math.floor(trial/3)%6],town:'bay'}))
    if(w===2&&trial%8===3)g=finish(manage(g,{kind:'build',id:'garden'}))
    if(w===3&&trial%3===1)g=finish(manage(g,{kind:'build',id:'branch'}))
    if(w===3&&g.company.built.includes('branch'))g=finish(manage(g,{kind:'post',id:staffIds[Math.floor(trial/3+3)%6],town:'river'}))
    // Exercise the narrow late-shift pages via real hires, bookings and
    // production. Keep some routes entirely free of the optional systems.
    if(w===2&&trial%15===1)g=finish(manage(g,{kind:'post',id:'su',town:'bay'}))
    if(trial%4!==0&&w>=2&&w<=12){
      const id=['chi','tao'].find(k=>stationedAt(g.company,k))??['shen','xia','xu','lin'][Math.floor(trial/4)%4]
      g=replyTo(g,id,0,trial%2)
      if(trial%4===1&&w<=5)g=setEvening(g,id,0,6)
      else if(trial%4!==1||(trial%3>0&&w>=6))g=keepDate(g,id,0,trial%2,w%4)
    }
    if(trial%5===1){
      const tool=toolKeys[Math.floor(trial/5)%toolKeys.length]
      if(w===4)g=decide(g,{kind:'fit',site:'bay',tool,sku:'mint'})
      if(w===5&&g.growth?.projects.length)g=decide(g,{kind:'tune',id:'mint',recipe:{...recipeOf(g.growth.projects[0]),price:4,pace:tool==='sort'?14:10}})
      const c=shiftCall(g)
      if(c)g=decide(g,{kind:'answerCall',id:c.id,code:c.ring.code,week:w,pick:(trial+w)%2})
    }
    if(w%2===0)g=viewRoom(g,w%4===2?'branch':'office')
    if(g.growth?.projects[0]?.edition&&w%6===3&&g.cash>170){
      const mask=suggestMask([{id:'mint',need:6}],w,'night',trimLimit(g.growth))
      g=decide(g,{kind:'book',run:'night',mask})
    }
    const project=g.growth?.projects[0]
    if(project?.edition&&[8,14,20,25].includes(w)){
      if(trial%10===1&&w===8)g=decide(g,{kind:'tune',id:'mint',recipe:{...recipeOf(project),pace:0}})
      const loads=['even','front','back'][(trial+w)%3]
      g=decide(g,{kind:'supply',id:'mint',deal:'local',loads})
    }
    if(w===23&&trial%3!==0){
      g=finish(sail(g,{kind:'erect',id:'pier'}))
      if(trial%3===2){
        g=finish(sail(g,{kind:'erect',id:'reed'}))
        g=sail(g,{kind:'mode',value:'boost'})
      }
    }
    // Some companies opt into both new systems. Only use available staff,
    // nights and transactions, and test the outcome of the normal schedule.
    if(trial%5===2||trial%5===3){
      const job=callAt(g)
      if(job&&!booked(g)){
        const next=bookRelay(g,job.key,(trial+w)%3?'joint':'rent')
        counts.bookings+=Number(next!==g)
        g=next
      }
      const person=['shen','xia','xu','lin','tao','chi'].find(id=>!supperLock(g,id))
      if(person){
        g=finish(shareSupper(g,person,w))
        assert.equal(g.suppers.at(-1).week,w)
        if(g.suppers.at(-1).part)counts.films++
        else counts.meals++
      }
    }
    const plan=g=>delay&&w<=10?[{id:'consult'},{id:'rest'}]:propose(g).plan
    if((trial+w)%2)g={...g,plan:plan(g)}
    assert.deepEqual(pageAt(g),p)
    if(p){
      const id=pageKey(g,p)
      const valid=[]
      for(const n of [0,1]){
        const q=noteQuote(g,p,n)
        const next=answerNote(g,id,n)
        if(q.reason){assert.equal(next,g);continue}
        assert.ok(isGame(next))
        assert.equal(next.cash,q.cash)
        if(q.first){
          assert.deepEqual(q.first,estimates(preview(next)))
          assert.equal(next.orders,g.orders)
          assert.equal(next.yield,g.yield)
          counts.preparations++
        }
        assert.equal(next.company.spent,g.company.spent)
        assert.deepEqual(next.plan,g.plan)
        assert.deepEqual(availablePlan(next),g.plan)
        assert.equal(forecastCash(next).amount,q.balance)
        assert.equal(projectAccounts(next).cash,q.balance)
        assert.equal(answerNote(next,id,1-n),next)
        assert.equal(pageAt(g).decision,undefined)
        valid.push(next)
        counts.checks++
      }
      if(!valid.length||(trial+w)%7===0)counts.skips++
      else{
        const next=valid[(trial+w*3+Math.floor(trial/4))%valid.length]
        const delta=next.cash-g.cash
        counts.charges+=Number(delta<0)
        counts.earned+=Math.max(0,delta)
        counts.spent+=Math.max(0,-delta)
        income+=Math.max(0,delta)
        g=next
        counts.answers++
      }
    }
    if(!g.plan.length)g={...g,plan:plan(g)}
    assert.equal(g.plan.length,2)
    const report=finish(playWeek(g))
    assert.equal(report.phase,'report')
    assert.ok(isGame(report))
    const lines=report.reports.at(-1).entries.filter(s=>s.startsWith('工位之间 · '))
    assert.equal(lines.length,Number(!!pageAt(g)?.decision))
    if((trial+w)%4===0||w===32){
      const auto=saveTurn(report,{game:monday,weekStart:monday,at:0})
      const saved=parseLibrary(serialize({...fresh(),auto}))
      assert.ok(saved?.auto,'reload '+w+' '+trial)
      assert.deepEqual(saved.auto.weekStart,monday)
      assert.deepEqual(saved.auto.game,report)
      assert.deepEqual(finish(nextWeek(saved.auto.game)),finish(nextWeek(report)))
      counts.restores++
    }
    g=finish(nextWeek(report))
    counts.weeks++
  }
  assert.equal(g.phase,'end')
  assert.ok(isGame(g))
  assert.equal(g.daybook.pages.filter(x=>noteFor(x).follows).length,Number(!!pageAt(g,1)?.decision))
  counts.games++
  counts.maxIncome=Math.max(counts.maxIncome,income)
  if(index%24===23)console.log('companies',counts.games,'weeks',counts.weeks)
}
const {reach,...metrics}=counts
const expected=[...vignettes.map(v=>v.id),...deskCases.keys()]
assert.equal(new Set(expected).size,expected.length)
console.log(JSON.stringify({...metrics,distinct:Object.keys(reach).length,cases:Object.fromEntries([...deskCases.keys()].map(id=>[id,reach[id]??0])),unseen:expected.filter(id=>!reach[id])}))
if(runs>=96){
  assert.ok(metrics.bookings&&metrics.meals&&metrics.films)
  for(const stage in stages)assert.ok(metrics.stage[stage],stage)
  for(const name in profiles)assert.ok(metrics.speaker[name],name)
  assert.ok(metrics.river>0&&metrics.charges>0&&metrics.echoes>0)
  assert.deepEqual(Object.keys(reach).sort(),expected.sort())
  assert.ok(metrics.repeat*10<metrics.pages)
  assert.ok(metrics.maxIncome<=25)
  assert.ok(metrics.preparations>0)
  compareNotes(32)
}
console.log('PASS')

// Replay the recommended schedule with a matched start on both contracts
// and difficulties. No transfers, loans or free actions from the test.
function compareNotes(samples){
  const stats={pairs:0,skipped:0,confirmed:0,sign:{},matched:0,earlier:0,later:0,closures:0,lowest:Infinity,credits:0}
  for(let n=0;n<samples;n++){
    const initial=read(start(n%4>=2,Math.imul(n+17,982451653)),n%2)
    const run=engage=>{
      let g=initial
      for(let w=1;w<=32;w++){
        assert.equal(g.phase,'plan')
        const p=pageAt(g)
        if(p&&engage){
          const id=pageKey(g,p),k=(n>>2)%2
          const answer=answerNote(g,id,k)
          const selected=answer===g?answerNote(g,id,1-k):answer
          if(selected!==g)stats.confirmed++
          g=selected
        }else if(p)stats.skipped++
        const report=read(playWeek({...g,plan:propose(g).plan}),n%2)
        assert.equal(report.phase,'report')
        stats.lowest=Math.min(stats.lowest,report.cash)
        g=read(nextWeek(report),n%2)
        if(g.phase==='end'&&w<32){stats.closures++;break}
      }
      assert.equal(g.phase,'end')
      assert.ok(isGame(g))
      if(g.flags.includes('credit'))stats.credits++
      count(stats.sign,g.tapeWeek)
      return g
    }
    const base=run(false),played=run(true)
    stats.pairs++
    if(played.tapeWeek===base.tapeWeek)stats.matched++
    else if(played.tapeWeek>base.tapeWeek)stats.later++
    else stats.earlier++
  }
  console.log('matched starts',JSON.stringify(stats))
  assert.equal(stats.closures,0)
  assert.equal(stats.later,0)
}
