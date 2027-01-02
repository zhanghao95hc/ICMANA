import test from 'node:test'
import assert from 'node:assert/strict'
import {companyCase} from './companyCase.ts'
import {build,desk,meet,post,read,week} from './play.ts'
import {suggestMask,trimLimit,pilotBid} from '../src/foundry.ts'
import {decide,recipeOf} from '../src/board.ts'
import {caseResult,letterLeads} from '../src/deskCases.ts'
import {answerNote,echoAt,noteFor,openDaybook,pageAt,pageKey,unavailable} from '../src/daybook.ts'
import {invitePlan} from '../src/invitePlan.ts'
import {keepDate,nextLetter,replyTo,setEvening} from '../src/dates.ts'
import {reserved} from '../src/dateTime.ts'
import {leads} from '../src/model.ts'
import type {Game} from '../src/model.ts'
import {fresh,saveTurn,serialize,parseLibrary,isGame} from '../src/storage.ts'
import {schedule,start} from '../src/engine.ts'
import {committed} from '../src/market.ts'

function round(g:Game,first?:Game){
  const slot=saveTurn(g,first?saveTurn(first):undefined)
  const parsed=parseLibrary(serialize({...fresh(),auto:slot}))
  assert.ok(parsed?.auto)
  return parsed.auto
}
function reply(g:Game,i:number){
  const p=pageAt(g)!,copy=structuredClone(g)
  const result=answerNote(g,pageKey(g,p),i)
  assert.notEqual(result,g)
  assert.equal(result.cash,g.cash)
  assert.equal(result.company.spent,g.company.spent)
  assert.deepEqual(result.growth,g.growth)
  assert.deepEqual(result.plan,g.plan)
  assert.deepEqual(g,copy)
  assert.equal(answerNote(result,pageKey(g,p),1-i),result)
  return round(result,g)
}
function sunday(g:Game){
  const copy=structuredClone(g)
  openDaybook(copy)
  assert.deepEqual(copy.daybook,g.daybook)
  return copy
}
const root=companyCase('mint',4)
const signed=decide(root,{kind:'supply',id:'mint',deal:'local'})
const stop=(g:Game,pace:number)=>decide(g,{kind:'tune',id:'mint',recipe:{...recipeOf(g.growth!.projects[0]),pace}})
const issue=week(stop(signed,0))
const rig=(g:Game)=>decide(g,{kind:'fit',site:'bay',tool:'probe',sku:'mint'})
const inquiry=week(week(rig(post(root,'chi'))))
test('Xu flags an actual contract gap. Refusal, fixing pace, actual fines, reload and rewinding a Friday cannot create a second settlement',()=>{
  assert.equal(pageAt(week(root))?.field,undefined)
  assert.equal(pageAt(week(signed))?.field,undefined)
  assert.equal(noteFor(pageAt(issue)!).title,'被划掉的周五')
  assert.equal(pageAt(sunday(issue))?.field?.ready,0)
  assert.equal(pageAt(issue)?.field?.qty,7)
  for(const i of [0,1])for(const pace of [0,9]){
    const answered=reply(issue,i)
    assert.deepEqual(answered.weekStart?.daybook,issue.daybook)
    const g=round(week(stop(answered.game,pace))).game
    const control=week(stop(issue,pace))
    const p=pageAt(g,5)!
    const receipt=committed(g.growth!.history.at(-1)!.lines[0])
    assert.equal(receipt.fine>0,!pace)
    assert.equal(p.field!.answer!.fine,receipt.fine)
    assert.equal(p.field!.answer!.sent,receipt.direct)
    assert.equal(g.cash,control.cash)
    assert.deepEqual(g.growth,control.growth)
    assert.match(caseResult(p)!.figures,new RegExp('赔付 '+receipt.fine+' 万'))
    assert.match(caseResult(pageAt(control,5)!)!.line,/没有写答复/)
    assert.equal(echoAt(g),undefined)
    const next=week(g)
    assert.match(echoAt(next)!.text,pace?/擦干净/:/红线/)
    assert.equal(echoAt(week(control)),undefined)
    assert.equal(new Set(next.daybook!.pages.map(p=>p.week)).size,next.daybook!.pages.length)
  }
})
test('Chi needs a real machine or pilot, can be hired late and receives a distinct reply and a quiet-week coda',()=>{
  const absent=week(week(rig(root)))
  assert.equal(pageAt(absent)?.field,undefined)
  const late=week(post(absent,'chi'))
  assert.equal(pageAt(late)?.field?.kind,'probe')
  assert.equal(pageAt(week(week(post(root,'chi'))))?.field,undefined)
  assert.equal(pageAt(inquiry)!.field!.kind,'probe')
  for(const i of [0,1]){
    const a=reply(inquiry,i)
    assert.deepEqual(pageAt(a.weekStart!)?.field,pageAt(inquiry)?.field)
    const b=week(a.game),c=week(b)
    assert.match(caseResult(pageAt(b,6)!)!.line,i?/现场|出库/:/复核条/)
    assert.equal(pageAt(c),undefined)
    assert.match(echoAt(round(c).game)!.text,i?/关机/:/铅笔/)
    assert.equal(pageAt(c,6)!.field!.answer!.pair,false)
  }
  const removed=desk(inquiry,{kind:'release',id:'chi'})
  assert.match(unavailable(removed,pageAt(removed)!),/离职/)
  const a=reply(inquiry,0).game,b=desk(a,{kind:'release',id:'chi'})
  const c=week(b),d=week(c)
  assert.match(caseResult(pageAt(c,6)!)!.line,/离开/)
  assert.match(echoAt(d)!.text,/交接册/)
  const next=post(build(a,'branch'),'chi','river')
  assert.equal(week(next).company.team.chi!.town,'river')
  const forgery=structuredClone(inquiry)
  pageAt(forgery)!.field!.source=25
  assert.equal(isGame(forgery),false)
})
test('a single calendar explains six people, first encounters, free rebooking, competing nights and reply-specific recollections',()=>{
  let g=companyCase('plain',6)
  for(const id of leads){
    if(id==='chi'||id==='tao')assert.match(invitePlan(g,id).day,/招募/)
    else assert.ok(invitePlan(g,id).available.includes(id))
  }
  const a=replyTo(g,'xia',0,0),b=replyTo(a,'lin',0,1)
  assert.equal(nextLetter(b,'lin').open?.reply,1)
  const c=setEvening(b,'xia',0,g.week)
  assert.match(invitePlan(c,'lin').night,/夏岚/)
  assert.equal(setEvening(c,'lin',0,g.week),c)
  const d=setEvening(c,'xia',0,7)
  const ui=invitePlan(d,'xia')
  assert.equal(ui.free,true)
  assert.equal(ui.promised[0].booked,7)
  assert.ok(!ui.available.includes('xia'))
  assert.equal(d.cash,g.cash)
  assert.equal(reserved(d,7)!.reply,0)
  const results=[0,1].map(n=>invitePlan(week(keepDate(d,'lin',0,n as 0|1,1)),'lin').echo)
  assert.ok(results[0]&&results[1]&&results[0]!==results[1])
  g=schedule(g,meet('lin'))
  assert.match(invitePlan(g,'lin').day,/留出半周/)
})
test('friendship and partner variants are stamped at the week of the actual letter, never inferred from a newer relationship',()=>{
  for(const id of ['xu','chi'] as const)for(const friend of [true,false]){
    let g=build(read(start(false,8)),'studio')
    if(id==='chi')g=post(g,id)
    g=week(g,'consult',meet(id))
    if(id==='chi')g=desk(g,{kind:'note',id})
    g=desk(g,{kind:'media',id:'release',face:id})
    for(let w=2;w<10;w++){
      if(w===5)g=desk(g,{kind:'holiday',id})
      if(w===4||w===8||w===9&&!friend)g=week(g,'consult',meet(id),{friend})
      else g=week(g,'consult',w<8?'outing':'rest')
    }
    assert.equal(g.partner,friend?null:id)
    assert.equal(g.meetings[id],friend?3:4)
    assert.equal(!!invitePlan(g,id).ongoing,!friend)
    g=decide(g,{kind:'start',id:'mint',withTeam:true})
    while(g.week<16)g=week(g,'consult','rest')
    const when=g.week
    if(id==='xu'){
      g=stop(g,0)
      while(g.growth!.projects[0].stock||g.week===when)g=week(g,'consult','rest')
      g=decide(g,{kind:'supply',id:'mint',deal:'local'})
    }else g=rig(g)
    while(g.week<31&&!pageAt(g)?.field)g=week(g,'consult','rest')
    assert.ok(pageAt(g)?.field,'no case '+id+' '+g.week)
    const one=week(reply(g,0).game),two=week(one)
    assert.equal(pageAt(two,g.week)?.field?.answer?.pair,!friend)
    assert.equal(pageAt(two,g.week)?.field?.returning?.pair,!friend)
    assert.match(echoAt(two)!.text,id==='xu'?friend?/工作群/:/靠窗/:friend?/下一班/:/吹吹风/)
  }
})

test('Chi reads the actual pilot pickup, and ledger-backed fields reject invented quantities or receipts',()=>{
  const g=post(companyCase('mint',3),'chi')
  const need=pilotBid(3,'mint')!.qty
  const mask={...suggestMask([{id:'mint',need}],3,'shared',trimLimit(g.growth!)),pilot:'mint' as const}
  const chosen=decide(g,{kind:'book',run:'shared',mask})
  const p=week(week(chosen))
  assert.deepEqual(pageAt(p)!.field,{kind:'pilot',sku:'mint',source:4,qty:need,ready:need})
  const a=reply(p,1).game
  const b=round(week(a)).game
  assert.match(caseResult(pageAt(b,5)!)!.line,/上电和断电/)
  const c=round(week(b)).game
  assert.match(echoAt(c)!.text,/关机/)
  pageAt(p)!.field!.qty++
  assert.equal(isGame(p),false)
  pageAt(b,5)!.field!.answer!.sold++
  assert.equal(isGame(b),false)
  const receipt=week(reply(issue,1).game)
  pageAt(receipt,5)!.field!.answer!.fine++
  assert.equal(isGame(receipt),false)
})

test('read-only letter leads cover new, signed, hired, historical and completed companies',()=>{
  const brand=companyCase('plain',1)
  const hire=post(root,'chi')
  const expected=[
    [brand,['expand','hire']],[root,['orders','hire']],[signed,['orders','hire']],
    [hire,['orders','cell']],[issue,['hire']],[inquiry,['orders']],
    [companyCase('mint',30),[]],[companyCase('public',33),[]]
  ] as const
  for(const [game,topics] of expected){
    const before=structuredClone(game)
    const hints=letterLeads(game)
    assert.deepEqual(hints.leads.map(row=>row.topic),topics)
    assert.deepEqual(letterLeads(round(game).game),hints)
    assert.deepEqual(before,game)
  }
  assert.match(letterLeads(signed).leads[0].line,/薄荷.+直供/)
  assert.match(letterLeads(hire).leads[1].line,/入职满一周/)
  const old=structuredClone(root)
  delete old.daybook
  assert.equal(letterLeads(old).leads.length,2)
  assert.equal(old.daybook,undefined)
})
