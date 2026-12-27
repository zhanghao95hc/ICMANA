import {test} from 'node:test'
import assert from 'node:assert/strict'
import { byNote, stages, vignettes } from '../src/breakroom.ts'
import { answerNote, changeText, echoAt, milestone, noteFor, noteLine, noteQuote, openDaybook, pageAt, pageKey, unavailable } from '../src/daybook.ts'
import { nextWeek, playWeek, projectAccounts, schedule, start } from '../src/engine.ts'
import { certGoal } from '../src/enterprise.ts'
import { viewRoom } from '../src/management.ts'
import { profiles, snapshot } from '../src/model.ts'
import type { Game } from '../src/model.ts'
import { propose } from '../src/advisor.ts'
import { signing } from '../src/story.ts'
import { applyEffect, availablePlan, canSign, estimates, firstBonuses, forecastCash, preview, tapeCost } from '../src/rules.ts'
import { fresh, isGame, parseLibrary, saveTurn, serialize } from '../src/storage.ts'
import { stateOf } from '../src/workplace.ts'
import { build, desk, post, read, reportWeek, week } from './play.ts'

const page=(g:Game)=>pageAt(g)!
const key=(g:Game)=>pageKey(g,page(g))
function want(id:string,base=read(start(false,0))){
  for(let seed=0;seed<3000;seed++){
    const g:Game={...base,daybook:{seed,pages:[]}}
    openDaybook(g)
    if(page(g)?.id===id)return g
  }
  throw new Error('unreachable '+id)
}
const encode=(game:Game,start?:Game)=>serialize({...fresh(),auto:saveTurn(game,start?{at:100,game:start,weekStart:start}:null)})
function reload(game:Game,start?:Game){
  const raw=encode(game,start)
  const next=parseLibrary(raw)
  assert.ok(next?.auto)
  assert.equal(serialize(next),raw)
  return next.auto
}
test('小事只在周初抽取。换办公室、改日程、剧情返回、同一旧档继续都不会重抽',()=>{
  assert.equal(byNote.size,vignettes.length)
  const first=read(start(true,951753))
  assert.deepEqual(first,read(start(true,951753)))
  assert.equal(page(first).stage,'opening')
  const second=week(first,'design','layout')
  let g=week(second,'verify','review')
  const before=structuredClone(g.daybook)
  const other=build(g,'branch')
  g=viewRoom(other,'office')
  g=post(g,'su')
  g=schedule(g,{id:'verify'})
  openDaybook(g)
  assert.deepEqual(g.daybook,before)
  assert.deepEqual(reload(g).game.daybook,before)
  g=schedule(second,{id:'verify'})
  delete g.daybook
  const original=reload(g)
  assert.equal(original.game.daybook,undefined)
  const next=read(nextWeek(read(playWeek(schedule(original.game,{id:'rest'})))))
  const again=read(nextWeek(read(playWeek(schedule(g,{id:'rest'})))))
  assert.deepEqual(next,again)
  assert.equal(page(next).week,3)
  assert.equal(next.daybook!.pages.length,1)
})
test('翻页、报价与回音只读。手动存档、周初与周报之间的同一回应只结算一次',()=>{
  const g=want('first-key')
  const before=structuredClone(g)
  const p=page(g),id=key(g)
  const q=noteQuote(g,p,0)
  assert.equal(q.reason,'')
  assert.equal(q.balance,forecastCash(g).amount-1)
  assert.deepEqual(g,before)
  for(const n of [-1,.5,2,NaN])assert.equal(answerNote(g,id,n),g)
  assert.equal(answerNote(g,id+'x',1),g)
  const n=answerNote(g,id,0)
  assert.equal(n.cash,g.cash-1)
  assert.equal(n.morale,g.morale+3)
  assert.deepEqual(g,before)
  assert.deepEqual(n.plan,g.plan)
  assert.deepEqual(n.company,g.company)
  assert.deepEqual(n.flags,g.flags)
  assert.equal(n.entries[0],noteLine(page(n)))
  assert.equal(answerNote(n,id,1),n)
  const loaded=reload(n,g)
  assert.equal(answerNote(loaded.game,id,0),loaded.game)
  const report=reportWeek(n,'design','layout')
  const rest=reload(report,g)
  assert.deepEqual(rest.weekStart,g)
  assert.deepEqual(answerNote(rest.weekStart!,id,0),n)
  const other=answerNote(rest.weekStart!,id,1)
  assert.equal(other.cash,g.cash)
  assert.equal(other.bond.lin,g.bond.lin+2)
  assert.equal(other.entries.length,1)
  assert.equal(report.reports[0].entries.filter(s=>s.includes('钥匙')).length,1)
  const next=read(nextWeek(rest.game))
  assert.equal(echoAt(next),undefined)
  assert.equal(answerNote(next,id,1),next)
  const follow=week(next)
  assert.match(echoAt(reload(follow).game)!.text,/第四把钥匙/)
  assert.equal(echoAt(week(follow)),undefined)
  assert.equal(pageAt(follow,1)?.decision?.option,0)
})
test('工位准备从六种选择累积到首批预测，两种封装都只在签字时生效一次',()=>{
  for(const seed of [4,48]){
    let g=read(start(false,seed))
    for(let w=1;w<=7;w++){
      const p=pageAt(g)
      if(p){
        const option=seed===4&&w>=5&&w!==6||w===1?0:1
        const q=noteQuote(g,p,option)
        const n=answerNote(g,key(g),option)
        assert.equal(q.reason,'')
        assert.equal(n.cash,g.cash+(q.change.cash??0))
        assert.equal(g.yield,n.yield)
        assert.equal(g.orders,n.orders)
        if(w>=5){
          assert.ok(q.first)
          assert.deepEqual(q.first,estimates(preview(n)))
          const saved=reload(n,g)
          assert.equal(answerNote(saved.game,key(n),option),saved.game)
          assert.deepEqual(firstBonuses(saved.weekStart!),firstBonuses(g))
          assert.deepEqual(firstBonuses(saved.game),firstBonuses(n))
          const invalid=structuredClone(n)
          const delta=page(invalid).decision!.change
          if(delta.firstYield)delta.firstYield=0
          else delta.firstOrders=0
          invalid.entries[invalid.entries.length-1]=noteLine(page(invalid))
          assert.ok(!isGame(invalid))
        }
        g=n
      }
      g=week(g,...propose(g).plan)
    }
    const prep=firstBonuses(g)
    assert.deepEqual(prep,seed===4?{yield:3,orders:0}:{yield:0,orders:6})
    for(const premium of [false,true]){
      const cost=tapeCost(g)+(premium?32:0)
      const base=estimates({...g,daybook:undefined},premium)
      const quoted=estimates(g,premium)
      assert.equal(quoted.yield,Math.min(99,base.yield+prep.yield))
      assert.equal(quoted.orders,base.orders+prep.orders)
      const order=signing(g)[0].options![Number(premium)]
      assert.ok(order.note!.includes(quoted.yield+'%')&&order.note!.includes(quoted.orders+' 批'))
      const copy=structuredClone(g)
      applyEffect(copy,order.effect!)
      assert.equal(copy.cash,g.cash-cost)
      assert.equal(copy.yield,quoted.yield)
      assert.equal(copy.orders,quoted.orders)
      assert.equal(canSign(copy),false)
    }
    const signed=reportWeek(g)
    assert.equal(signed.tapeWeek,8)
    assert.equal(signed.yield,estimates(g).yield)
    assert.equal(signed.orders,estimates(g).orders)
    const next=read(nextWeek(reload(signed,g).game))
    assert.equal(next.orders,signed.orders)
    assert.equal(next.yield,signed.yield)
    const capped={...g,design:100,layout:100,verify:100,flags:[...g.flags,'fix','shield','bench']}
    assert.ok(estimates(capped,true).yield<=99)
    const late={...g,week:10}
    assert.equal(estimates(late).orders,estimates(g).orders)
    assert.equal(canSign({...late,week:11}),false)
  }
})
test('不回应不改账，不占用剧情，不影响按建议走主线的结果',()=>{
  const first=read(start(false,205))
  const legacy=structuredClone(first)
  delete legacy.daybook
  const a=reportWeek(first,'design','layout'),b=reportWeek(legacy,'design','layout')
  assert.deepEqual(a.reports,b.reports)
  assert.deepEqual(a.history,b.history)
  assert.deepEqual(snapshot(a),snapshot(b))
  assert.equal(answerNote(a,key(a),0),a)
  assert.equal(echoAt(week(week(first))),undefined)
})
test('低现金、流片预留、已满收益和排期冲突都会在确认前拒绝，不撤销已排日程',()=>{
  const g=want('first-key')
  for(const [cash,reason] of [[0,'资金不足'],[tapeCost(g),'标准流片款']] as const){
    const n={...g,cash}
    assert.match(noteQuote(n,page(n),0).reason,new RegExp(reason))
    assert.equal(answerNote(n,key(n),0),n)
    assert.notEqual(answerNote(n,key(n),1),n)
  }
  const cap={...g,morale:100}
  assert.match(noteQuote(cap,page(cap),0).reason,/上限/)
  assert.equal(answerNote(cap,key(cap),0),cap)
  const almost={...g,morale:99}
  assert.equal(noteQuote(almost,page(almost),0).change.morale,1)
  const b=want('soda')
  const scheduled=schedule({...b,verify:98},{id:'verify'})
  assert.equal(scheduled.plan.length,1)
  assert.match(noteQuote(scheduled,page(scheduled),1).reason,/冲突/)
  assert.equal(answerNote(scheduled,key(scheduled),1),scheduled)
  const q=answerNote({...b,verify:99},key(b),1)
  assert.equal(q.verify,100)
  assert.equal(changeText(page(q),page(q).decision!.change),'验证+1%')
  assert.deepEqual(availablePlan(q),q.plan)
})
test('员工按周初派驻出场。调离、解约后本周不能冒名结算，回顾仍保留原城市',()=>{
  const g=want('soup',week(week(post(build(week(week(read(start(false,42)))),'branch'),'su','river'))))
  assert.equal(page(g).town,'river')
  for(const n of [post(g,'su','bay'),desk(g,{kind:'release',id:'su'})]){
    assert.match(unavailable(n,page(n)),/离职|调往/)
    assert.equal(answerNote(n,key(n),0),n)
  }
  const q=noteQuote(g,page(g),0)
  const n=answerNote(g,key(g),0)
  assert.equal(n.company.spent,g.company.spent)
  assert.equal(stateOf(n.company,'su'),stateOf(g.company,'su')+q.change.mood!)
  assert.equal(projectAccounts(n).cash,q.balance)
  assert.equal(reload(desk(n,{kind:'release',id:'su'}),g).game.daybook!.pages[0].town,'river')
})
test('阶段与项目状态决定题库，延期补投与无回片授权不会触发成品场景',()=>{
  const now=read(start(true,81))
  const draw=(g:Game)=>{
    const n={...g,daybook:{seed:81,pages:[]}}
    openDaybook(n)
    return page(n)
  }
  const specs={...now,week:5}
  assert.equal(draw(specs).stage,'research')
  assert.equal(draw({...specs,layout:100,verify:100,design:100}).stage,'shuttle')
  for(const w of [9,10,11]){
    const p=draw({...now,week:w})
    assert.equal(p.stage,w===11?'rights':'retry')
    assert.ok(!noteFor(p).replies.some(o=>o.change.orders||o.change.yield))
    assert.equal(draw({...now,week:w,tapeWeek:8}).stage,'first')
  }
  for(const quality of [0,certGoal(now),100]){
    const rail={...now,week:14,tapeWeek:8,company:{...now.company,quality}}
    assert.equal(milestone(rail),quality<certGoal(rail)?'test':'rail')
  }
  const available=new Set<string>(),partings=new Set<string>()
  for(const note of vignettes){
    assert.ok(profiles[note.by])
    for(const {parting} of note.replies){
      assert.ok(parting.length>0&&parting.length<=12)
      assert.ok(!partings.has(parting))
      partings.add(parting)
    }
    assert.notEqual(note.replies[0].label,note.replies[1].label)
    assert.ok(note.replies.some(r=>(r.change.cash??0)>=0))
    for(const k of note.during){
      assert.ok(stages[k]);available.add(k)
      for(const {change} of note.replies){
        if(change.qualification)assert.equal(k,'test')
        if(change.design||change.layout||change.verify)assert.ok(['opening','research','shuttle','retry','rights'].includes(k))
        if(change.firstOrders||change.firstYield)assert.equal(k,'shuttle')
        if(change.orders||change.yield)assert.ok(['first','test','rail','coast'].includes(k))
      }
    }
  }
  assert.equal(available.size,Object.keys(stages).length)
})
test('拒绝伪造的回音、超额收益、同周重复、错人、缺页或来自其他公司的周初',()=>{
  const g=want('first-key')
  const replied=answerNote(g,key(g),0)
  assert.ok(isGame(replied))
  for(const corrupt of [
    (v:Game)=>{v.daybook!.seed=1.5},(v:Game)=>{v.daybook!.pages.push(page(v))},
    (v:Game)=>{page(v).town='river'},(v:Game)=>{page(v).stage='rail'},
    (v:Game)=>{page(v).id='__proto__'},(v:Game)=>{page(v).decision!.option=1},
    (v:Game)=>{page(v).decision!.change.cash=999},(v:Game)=>{page(v).decision!.change.morale=30},
    (v:Game)=>{page(v).decision!.change.outreach=1},(v:Game)=>{delete page(v).decision},
    (v:Game)=>{delete v.daybook},(v:Game)=>{v.entries=[]},(v:Game)=>{page(v).week=2}
  ]){
    const n=structuredClone(replied)
    corrupt(n)
    assert.equal(isGame(n),false)
    assert.equal(parseLibrary(encode(n)),null)
  }
  assert.equal(parseLibrary(encode(replied,replied)),null)
  assert.equal(parseLibrary(encode(replied,want('logo'))),null)
  assert.equal(parseLibrary(encode(replied,{...g,daybook:{...g.daybook!,seed:0xffffffff}})),null)
})
