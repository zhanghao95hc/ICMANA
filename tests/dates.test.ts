import {test} from 'node:test'
import assert from 'node:assert/strict'
import {nextWeek,start} from '../src/engine.ts'
import {inbox,pinNight,keepDate,matchesDates,nextLetter,replyTo,setEvening,timeConflict,validDates} from '../src/dates.ts'
import {frameTarget,nightTarget,onDisplay,reserved,targetVisit,visited,withHer} from '../src/dateTime.ts'
import {nightTaken,nightLock} from '../src/lantern.ts'
import {spendNight} from '../src/afterHours.ts'
import {fresh,isGame,parseLibrary,serialize,saveTurn} from '../src/storage.ts'
import {leads} from '../src/model.ts'
import type {Game} from '../src/model.ts'
import {read,week,meet,reportWeek,build,desk,post} from './play.ts'

import {letters,morningAfter,signedCard} from '../src/letters.ts'
import {duetLock} from '../src/duet.ts'
import {envelope,postscript,projected} from '../src/postscript.ts'
import {currentFloor,fitOut,nextId,refit,condition} from '../src/workplace.ts'
import {officeAction} from '../src/officeActions.ts'
import {officeSignals} from '../src/officeSignals.ts'
import {outlook} from '../src/agenda.ts'
import {chosenDetail,longLetter} from '../src/longLetter.ts'
import type {Visit} from '../src/dateTime.ts'
import {rememberWeek} from '../src/weekNotes.ts'

function first(){
  const g=week(read(start(false,0)),'consult',meet('xia'))
  assert.equal(g.week,2)
  assert.equal(nextLetter(g,'shen').locked,'')
  assert.equal(nextLetter(g,'xia').locked,'')
  return g
}
test('the inbox keeps a real night free, does not consume work, and tolerates rescheduling',()=>{
  const g=first(),before=JSON.stringify(g)
  const a=replyTo(g,'shen',0,1),b=replyTo(a,'xia',0,0)
  const future=setEvening(b,'shen',0,4),today=setEvening(future,'xia',0,2)
  assert.equal(JSON.stringify(g),before)
  assert.equal(nightLock(future,'shen','after'),'')
  assert.equal(inbox(today)[0],'xia')
  assert.ok(nightLock(today,'shen','after'))
  assert.equal(spendNight(today,'shen','after'),today)
  assert.equal(keepDate(today,'shen',0,1,1),today)
  assert.equal(setEvening(today,'shen',0,2),today)
  assert.equal(setEvening(today,'xia',0,4),today)
  assert.equal(setEvening(today,'xia',0,33),today)
  assert.deepEqual(setEvening(today,'xia',0),future)
  assert.equal(reserved(today)?.id,'xia')
  assert.ok(matchesDates(today,g))
  const late=week(today,'rest','consult')
  assert.equal(reserved(late),undefined)
  assert.ok(!timeConflict(late,'xia',3))
  const kept=keepDate(late,'xia',0,1,3)
  assert.equal(visited(kept)?.found,3)
  assert.equal(nightTaken(kept)?.kind,'message')
  assert.equal(kept.bond.xia,late.bond.xia+1)
  assert.equal(keepDate(kept,'xia',0,1,3),kept)
  assert.equal(replyTo(kept,'xia',1,1),kept)
  assert.equal(spendNight(kept,'shen','after'),kept)
  assert.equal(late.cash,kept.cash)
  assert.deepEqual(late.plan,kept.plan)
  assert.equal(late.company.spent,kept.company.spent)
  assert.deepEqual(late.bond.shen,kept.bond.shen)
  const due=week(kept,'consult','rest')
  assert.equal(reserved(due)?.id,'shen')
  assert.ok(isGame(keepDate(due,'shen',0,0,0)))
})
test('appointments and missed dates survive serialization and week start, edited past answers do not',()=>{
  const a=first()
  const b=setEvening(replyTo(a,'shen',0,1),'shen',0,3)
  const c=week(b),d=keepDate(c,'shen',0,0,2)
  const lib=fresh()
  lib.auto=saveTurn(d,saveTurn(c))
  const saved=parseLibrary(serialize(lib))
  assert.deepEqual(saved?.auto?.weekStart,c)
  assert.deepEqual(saved?.auto?.game,d)
  const row=visited(d)!
  row.reply=0
  assert.equal(parseLibrary(serialize(lib)),null)
  row.reply=1
  const e=week(d)
  assert.ok(matchesDates(e,e))
  const f=structuredClone(e)
  visited(f,3)!.answer=1
  assert.ok(!matchesDates(f,e))
  for(const fields of [{week:2.5},{week:7},{sent:4},{id:'du'},{found:4},{part:3},{pair:true},{answer:9}]){
    const g=structuredClone(e)
    Object.assign(visited(g,3)!,fields)
    assert.equal(validDates(g),false,JSON.stringify(fields))
    assert.equal(isGame(g),false)
  }
  const bad=structuredClone(e)
  bad.dates!.open=[{id:'xia',sent:2,part:0,reply:0,booked:3}]
  assert.ok(!isGame(bad))
  for(const p of leads)assert.equal(withHer(e,p).length,p==='shen'?1:0)
})

test('all six people have complete, distinct friendship and partner nights in real campaigns',()=>{
  const titles=new Set<string>(),closings=new Set<string>()
  for(const id of leads){
    for(const n of letters[id].nights){
      titles.add(n.title)
      assert.notEqual(n.asFriends,n.asLovers)
      assert.notEqual(n.answers[0][2],n.answers[1][2])
    }
    for(const friend of [true,false]){
      let g:Game=build(read(start(false,8)),'studio')
      if(id==='chi'||id==='tao')g=post(g,id)
      g=week(g,'consult',meet(id))
      if(id==='chi'||id==='tao')g=desk(g,{kind:'note',id})
      g=desk(g,{kind:'media',id:'release',face:id})
      for(let w=2;w<=24;w++){
        assert.equal(g.week,w)
        if(w===5)g=desk(g,{kind:'holiday',id})
        const part=[2,5,9,16,23].indexOf(w)
        if(part!==-1){
          const row=nextLetter(g,id)
          assert.equal(row.part,part)
          assert.equal(row.locked,'')
          const sent=replyTo(g,id,part,friend?0:1)
          const today=setEvening(sent,id,part,w)
          if(w===16&&!friend)assert.match(duetLock(today),/短讯/)
          const kept=keepDate(today,id,part,friend?1:0,part%4)
          assert.ok(validDates(kept)&&isGame(kept)&&matchesDates(kept,g))
          const v=visited(kept)!
          assert.equal(v.pair,!friend&&part>=2)
          assert.ok(morningAfter(v)&&signedCard(v))
          assert.equal(v.reply,friend?0:1)
          g=kept
        }
        if(w===4||w===8||w===9&&!friend)g=week(g,'consult',meet(id),{friend})
        else g=week(g,'consult',w<8?'outing':'rest')
      }
      assert.equal(g.partner,friend?null:id)
      assert.equal(nextLetter(g,id).locked,'五晚已齐')
      assert.equal(withHer(g,id).length,5)
      while(g.week<32)g=week(g,'consult','rest')
      const report=reportWeek(g,'consult','rest')
      const end=read(nextWeek(report))
      assert.equal(end.phase,'end')
      const later=postscript(end)
      assert.equal(later.length,2)
      assert.deepEqual(end.history.filter(v=>v.place===envelope(id)),later)
      assert.equal(later[1].text,signedCard(withHer(g,id)[4]))
      assert.equal(projected(end,later[0].place)?.week,23)
      assert.equal(postscript({...end,cash:-1}).length,0)
      closings.add(later[0].text)
    }
  }
  assert.equal(titles.size,30)
  assert.equal(closings.size,12)
})

test('souvenir goes to both inventories once. Its image follows pinning, moving and loading, without public dialogue',()=>{
  const g=first()
  const early=currentFloor(g.company)
  const picture={kind:'nightFrame' as const,dir:0,id:nextId(early),x:3,y:1}
  assert.equal(fitOut(g,refit(early,picture)),g)
  const n=setEvening(replyTo(g,'xia',0,1),'xia',0,2)
  assert.equal(officeSignals(n,0).shift.meeting,'xia')
  const a=keepDate(n,'xia',0,1,2)
  assert.equal(onDisplay(a)?.id,'xia')
  const b=week(a)
  assert.equal(officeSignals(b,0).shift.morning,'xia')
  for(const f of Object.values(b.company.workplace!.floors))assert.equal(f.owned.nightFrame,1)
  const placed=fitOut(b,refit(currentFloor(b.company),picture))
  assert.notEqual(placed,b)
  assert.equal(placed.cash,b.cash)
  assert.equal(placed.company.spent,b.company.spent)
  assert.ok(condition(placed.company,'shen').nearby.includes('nightFrame'))
  assert.equal(officeAction(placed,'nightFrame')![0],'post')
  const other=keepDate(replyTo(placed,'shen',0,1),'shen',0,1,0)
  assert.equal(onDisplay(other)?.id,'shen')
  const fixed=pinNight(other,2)
  assert.equal(onDisplay(fixed)?.id,'xia')
  assert.deepEqual(pinNight(fixed),other)
  assert.equal(pinNight(other,1),other)
  const current=week(fixed)
  assert.equal(officeSignals(current,2).display?.id,'xia')
  assert.ok(isGame(current))
  assert.equal(current.flags.filter(f=>f==='collection-nightFrame').length,1)
  const saved=parseLibrary(serialize({...fresh(),auto:saveTurn(fixed,saveTurn(b))}))
  assert.deepEqual(saved?.auto?.game,fixed)
  assert.deepEqual(saved?.auto?.weekStart,b)
  current.dates!.pin=18
  assert.ok(!isGame(current))
})

test('a personal invitation accepted before a transfer survives contract termination, but new ones wait for rehiring',()=>{
  let g=post(read(start(false,1)),'chi')
  g=week(g,meet('chi'),'consult')
  const a=setEvening(replyTo(g,'chi',0,0),'chi',0,3)
  const departed=week(desk(a,{kind:'release',id:'chi'}))
  const played=keepDate(departed,'chi',0,0,2)
  assert.ok(isGame(played))
  assert.equal(withHer(played,'chi').length,1)
  assert.notEqual(played,departed)
  assert.equal(nextLetter(week(week(played)),'chi').locked,'先在办公室招募')
  assert.ok(!officeSignals(played,0).shift.meeting)
})

test('the calendar follows a rescheduled invitation and opens a specific evening independently of the frame',()=>{
  const g=first()
  let n=setEvening(replyTo(g,'shen',0,0),'shen',0,3)
  n=rememberWeek(n,3,'送样')
  assert.deepEqual(outlook(n)[1].facts.slice(0,2),['送样','约了沈知微'])
  n=setEvening(n,'shen',0,4)
  assert.ok(!outlook(n)[1].facts.some(f=>f.includes('沈知微')))
  assert.equal(outlook(n)[2].facts[0],'约了沈知微')
  n=keepDate(replyTo(n,'xia',0,1),'xia',0,0,3)
  assert.equal(outlook(n)[0].facts[0],'已赴约 · 夏岚')
  n=week(week(n))
  n=keepDate(n,'shen',0,0,1)
  assert.ok(isGame(n))
  assert.equal(targetVisit(n,frameTarget)?.id,'shen')
  assert.equal(targetVisit(n,nightTarget(2))?.id,'xia')
  assert.equal(targetVisit(n,nightTarget(3)),undefined)
  const v=pinNight(n,2)
  assert.equal(targetVisit(v,frameTarget)?.id,'xia')
  assert.equal(targetVisit(v,nightTarget(4))?.id,'shen')
  assert.equal(targetVisit(v,0),undefined)
})

test('five-night letters reflect the first reply, the third decision and when the relationship changed',()=>{
  assert.equal(longLetter([]),undefined)
  const texts=new Set<string>(),all=new Set<string>()
  for(const id of leads){
    const history:Visit[]=[9,12,16,20,23].map((week,part)=>({
      id,week,part,sent:week,reply:0,answer:0,found:0,pair:false
    }))
    assert.equal(longLetter(history.slice(0,4)),undefined)
    assert.equal(longLetter([...history].reverse()),undefined)
    for(const reply of [0,1] as const)for(const decision of [0,1] as const){
      for(const firstPair of [0,2,5]){
        const rows=history.map(v=>({...v,reply:v.part===0?reply:v.reply,answer:v.part===2?decision:v.answer,pair:v.part>=firstPair}))
        const prev=JSON.stringify(rows),letter=longLetter(rows)!
        assert.equal(letter.id,id)
        assert.equal(JSON.stringify(rows),prev)
        assert.ok(letter.caption.includes(firstPair===5?'一起度过':'第 '+rows[firstPair].week+' 周'))
        assert.equal(chosenDetail(rows[2]),undefined)
        for(const found of [1,2,3])assert.equal(chosenDetail({...rows[2],found}),found===3?decision:found-1)
        letter.paragraphs.forEach(p=>texts.add(p))
        all.add(letter.paragraphs.join(''))
      }
    }
  }
  assert.equal(texts.size,42)
  assert.equal(all.size,72)
})
