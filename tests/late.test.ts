import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bookRelay,booked,callAt,coverage,deal,relayFee,settleRelay} from '../src/relay.ts'
import {matchPlan} from '../src/relayPlan.ts'
import {leads,storySeed} from '../src/model.ts'
import type {Game} from '../src/model.ts'
import {advance,start,playWeek,projectAccounts,nextWeek} from '../src/engine.ts'
import {nightTaken} from '../src/lantern.ts'
import {reserved} from '../src/dateTime.ts'
import {recollect,shareSupper,stories,supperCoda,supperLock} from '../src/supper.ts'
import {spendNight} from '../src/afterHours.ts'
import {isGame,saveTurn,serialize,parseLibrary,fresh} from '../src/storage.ts'
import {propose} from '../src/advisor.ts'
import {adoptPlan} from '../src/agenda.ts'
import {weeklyReceipts} from '../src/operatingIncome.ts'
import {forecastCash} from '../src/rules.ts'
import {continueCompany,runCompanyWeek} from '../src/industry.ts'
import {read,post,week,build} from './play.ts'
import {shiftFor} from '../src/officeSignals.ts'
import {aside} from '../src/officeShift.ts'
import {nightNotes} from '../src/nightNotes.ts'
import {answerNote,openDaybook,pageAt,pageKey,noteQuote} from '../src/daybook.ts'

function arrive(seed=42,hard=false,route:0|1=0){
  return week(week(read(start(hard,seed),{route}),'design','layout'),'verify','review')
}
function saved(g:Game,base?:Game){
  const auto=saveTurn(g,base?saveTurn(base):undefined)
  const save=parseLibrary(serialize({...fresh(),auto}))?.auto
  assert.ok(save,'W'+g.week+' '+g.phase+' '+g.script[0]?.place)
  assert.deepEqual(save.game,JSON.parse(JSON.stringify(g)))
  return save
}
test('联测窗口按产品抽取，旧档可加入，预览、重复签字和撤回不重复占用事务',()=>{
  const g=arrive(),clone=structuredClone(g),job=callAt(g)!
  const set=new Set([3,6,9,11,14,17,20,23,26,29,31].map(w=>{
    assert.equal(callAt(g,w)!.title,callAt(g,w+1)!.title)
    return callAt(g,w)!.title
  }))
  assert.equal(set.size,11)
  const all=new Set<string>()
  for(const seed of [0,1,512,262144]){
    const session={...g,daybook:{seed,pages:[]}}
    for(let w=3;w<=32;w++){
      const job=callAt(session,w)
      if(job)all.add(job.cut)
    }
  }
  assert.equal(all.size,13)
  assert.equal(callAt(g,5),undefined)
  const old=structuredClone(g)
  delete old.daybook
  assert.equal(callAt(saved(old).game)!.title,callAt(old)!.title)
  assert.equal(bookRelay(g,'expired','rent'),g)
  const rent=bookRelay(g,job.key,'rent')
  assert.equal(rent.cash,g.cash)
  assert.equal(rent.company.spent,1)
  assert.equal(bookRelay(rent,job.key,'rent'),rent)
  assert.equal(relayFee(rent),job.rent)
  assert.equal(forecastCash(rent).amount,forecastCash(g).amount+job.rent)
  const test=bookRelay(rent,job.key,'joint')
  assert.equal(test.company.spent,1)
  assert.equal(relayFee(test),0)
  assert.deepEqual(bookRelay(test,job.key,'cancel'),g)
  assert.deepEqual(saved(test,g).weekStart,g)
  const none={...g,company:{...g.company,spent:2}}
  assert.equal(bookRelay(none,job.key,'rent'),none)
  assert.equal(matchPlan(none),undefined)
  assert.deepEqual(g,clone)
})
test('联测按实际两格结算，预估、周报、衣橱收入、连单均只算一笔',()=>{
  assert.equal(coverage(['bench','circuit'],[{id:'review'}]),1)
  assert.equal(coverage(['bench','circuit'],[{id:'review'},{id:'verify'}]),3)
  assert.equal(coverage(['bench','circuit'],[{id:'verify'},{id:'verify'}]),1)
  const g=arrive(),job=callAt(g)!,a=bookRelay(g,job.key,'joint')
  const alt=matchPlan(a)!
  assert.equal(alt.plan.length,2)
  const partial=adoptPlan(a,alt.plan.slice(0,1))
  assert.deepEqual(matchPlan(partial)?.plan[0],partial.plan[0])
  const plan=adoptPlan(a,alt.plan),baseline=adoptPlan(g,alt.plan)
  const before=structuredClone(plan)
  const projected=projectAccounts(plan)
  assert.deepEqual(plan,before)
  assert.equal(alt.cash,forecastCash(plan).amount)
  assert.equal(alt.cash,projected.cash)
  assert.equal(projected.cash-projectAccounts(baseline).cash,job.rate*2)
  const report=read(playWeek(plan))
  const ordinary=read(playWeek(baseline))
  assert.equal(weeklyReceipts(report.reports[2])-weeklyReceipts(ordinary.reports[2]),job.rate*2)
  assert.equal(report.cash-ordinary.cash,job.rate*2)
  const repeat=structuredClone(report)
  settleRelay(repeat)
  assert.deepEqual(repeat,report)
  assert.equal(booked(report)?.mask,3)
  assert.equal(callAt(report,6)?.rate,job.rate+1)
  saved(report,g)
  const next=read(nextWeek(report))
  assert.equal(bookRelay(next,callAt(next)!.key,'rent'),next)
  assert.equal(bookRelay(next,job.key,'cancel'),next)
  assert.equal(matchPlan(next),undefined)
  assert.ok(!isGame({...report,relays:undefined}))
  const broken=structuredClone(report)
  broken.relays![0].mask=1
  assert.ok(!isGame(broken))
})
test('散场以后 · 六个人的两次见面、两种回答、朋友与恋人分开，赴约与快进不挤占另一晚',()=>{
  for(const id of leads)for(const pick of [0,1]){
    let g=arrive()
    if(id==='tao'||id==='chi'){
      assert.equal(shareSupper(g,id,g.week),g)
      g=post(g,id)
    }
    assert.equal(reserved(g),undefined)
    g={...g,bond:{...g.bond,[id]:34}}
    assert.equal(shareSupper(g,id,2),g)
    const began=shareSupper(g,id,3)
    assert.equal(nightTaken(began)?.kind,'supper')
    let n=began
    while(!n.script[0].options)n=advance(n)
    n=saved(n,g).game
    const first=read(n,{pick})
    assert.equal(first.cash,g.cash)
    assert.equal(first.company.spent,g.company.spent)
    assert.deepEqual(first.plan,g.plan)
    assert.equal(spendNight(first,'xia','after'),first)
    const reply=stories[id].meal.choices[pick]
    assert.deepEqual(recollect(first,first.suppers![0]),reply)
    assert.ok(supperLock(first,id))
    const between=week(first)
    assert.equal(aside(shiftFor(between,0),id,3,2),reply[3])
    assert.equal(shareSupper(between,id,4),between)
    const before=week(between)
    const film=shareSupper(before,id,5)
    assert.ok(film.script.some(s=>s.text===reply[2]))
    const friend=read(film,{pick})
    assert.equal(friend.history.at(-1)?.text,stories[id].apart)
    assert.deepEqual(supperCoda(friend),[])
    const close=read(shareSupper({...before,partner:id},id,5),{pick})
    assert.equal(close.history.at(-1)?.text,stories[id].near)
    assert.equal(supperCoda(close)[0].text,stories[id].film.choices[pick][2])
    assert.equal(shareSupper(friend,id,5),friend)
    const bad=structuredClone(friend)
    bad.suppers![1].week=4
    assert.ok(!isGame(bad))
    assert.ok(!isGame({...friend,suppers:undefined}))
  }
})
test('联测、散场和随机回音随主线跨越两次交接，直至第 32 周和继续经营',()=>{
  const observed=new Set<string>()
  for(let seed=11;seed<15;seed++){
    let g=read(start(seed%2===0,seed),{route:seed>=13?1:0})
    while(g.week<=32&&g.phase==='plan'){
      const old=structuredClone(g)
      const job=callAt(g)
      if(job&&!booked(g))g=bookRelay(g,job.key,seed%2===0?'joint':'rent')
      if(g.week===3||g.week===6)g=read(shareSupper(g,'shen',g.week))
      const p=pageAt(g)
      if(p?.id.startsWith('late-return-')){
        observed.add(p.id)
        const q=noteQuote(g,p,0),key=pageKey(g,p)
        if(!q.reason){
          g=answerNote(g,key,0)
          assert.equal(answerNote(g,key,1),g)
        }
      }
      g={...g,plan:propose(g).plan}
      if(job&&booked(g)&&booked(g)?.mask===undefined)assert.equal(relayFee(g),deal(g,booked(g)!).fee)
      const r=read(playWeek(g))
      assert.equal(r.phase,'report')
      if([3,12,22,32].includes(r.week))saved(r,old)
      if(r.week===32)assert.equal(r.relays?.length,11)
      g=read(nextWeek(r))
    }
    assert.equal(g.week,32)
    g=continueCompany(g)
    assert.ok(g.growth?.after)
    for(let i=0;i<12;i++)g=runCompanyWeek(g)
    saved(g)
    assert.equal(storySeed(g),seed)
  }
  assert.ok(observed.size>=3)
})
test('随机小事只在触发后入池，同一周的历史状态不能替换或重复结算',()=>{
  const seed=arrive()
  const n=read(shareSupper(seed,'lin',3))
  const g=week(n)
  const prior=structuredClone(g.daybook)
  openDaybook(g)
  assert.deepEqual(g.daybook,prior)
  const edit=structuredClone(g)
  edit.flags=edit.flags.map(f=>f==='late-table-lin-0-0'?'late-table-lin-0-1':f)
  assert.ok(!parseLibrary(serialize({...fresh(),auto:{at:1,game:edit,weekStart:g}})))
})

test('同周接单和见面，第二晚只会插入当时的客户短片或留票',()=>{
  const seed=arrive(),job=callAt(seed)!
  for(const terms of ['rent','joint'] as const){
    const g=read(shareSupper(bookRelay({...seed,bond:{...seed.bond,shen:36}},job.key,terms),'shen',3))
    const [a,b]=matchPlan(g)!.plan
    const r=week(g,a,b)
    const film=shareSupper(week(r),'shen',5)
    assert.ok(film.script.some(v=>v.text.includes(job.client)))
    assert.equal(film.script.some(v=>v.text.includes(job.cut)),terms==='joint')
    assert.equal(film.script.some(v=>v.text.includes('电影票')),terms==='rent')
  }
})
test('八件新小事都能按条件进入随机池，签约方式决定回音，每条回应只扣款一次',()=>{
  const notes=nightNotes.filter(n=>n.id.startsWith('late-return-'))
  assert.equal(notes.length,8)
  const base=post(week(post(build(arrive(),'annex'),'chi')),'tao')
  const pending=new Set(notes.map(n=>n.id))
  for(const n of notes)assert.equal(n.requires?.(base),false)
  for(const outcome of ['rent','one','two'] as const){
    const terms=outcome==='rent'?'rent':'joint',mask=outcome==='rent'?0:outcome==='one'?1:3
    for(let seed=1;seed<=320&&pending.size;seed++){
      const g:Game={...base,week:20,tapeWeek:8,daybook:{seed,pages:[]},relays:[{week:18,terms,mask}],
        suppers:[{id:'shen',week:16,part:0},{id:'shen',week:19,part:1}]}
      openDaybook(g)
      const p=pageAt(g)
      if(!p||!pending.delete(p.id))continue
      if(p.id==='late-return-seat')assert.equal(outcome,'rent')
      if(p.id==='late-return-half')assert.equal(outcome,'one')
      if(p.id==='late-return-full')assert.equal(outcome,'two')
      for(const i of [0,1] as const){
        const quote=noteQuote(g,p,i)
        assert.equal(quote.reason,'')
        const key=pageKey(g,p),done=answerNote(g,key,i)
        assert.equal(done.cash,g.cash-quote.cost)
        assert.equal(pageAt(done)?.decision?.option,i)
        assert.equal(answerNote(done,key,1-i),done)
      }
    }
  }
  assert.deepEqual([...pending],[])
})
