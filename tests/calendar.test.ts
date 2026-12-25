import test from 'node:test'
import assert from 'node:assert/strict'
import { datesFor, outlook, comparePlan, signals, suggest } from '../src/agenda.ts'
import { start } from '../src/engine.ts'
import { fresh, isGame, parseLibrary, saveTurn, serialize } from '../src/storage.ts'
import { rememberWeek, validReminders } from '../src/weekNotes.ts'
import { signAgreement } from '../src/commissions.ts'
import { boardQuote } from '../src/board.ts'
import { suggestMask, trimLimit } from '../src/foundry.ts'
import { forecastCash } from '../src/rules.ts'
import { termsFor } from '../src/market.ts'
import { desk, post, read, week } from './play.ts'

test('notes are local to this campaign, persist on the right Monday, and never spend or schedule',()=>{
  const monday=read(start(false,9))
  const n=rememberWeek(monday,2,'   等沈知微回信 <48> & 报价  ')
  assert.equal(n.reminders?.[2],'等沈知微回信 <48> & 报价')
  assert.equal(monday.reminders,undefined)
  assert.equal(n.company,monday.company)
  assert.equal(n.plan,monday.plan)
  assert.equal(n.cash,monday.cash)
  assert.equal(rememberWeek(n,2,n.reminders![2]),n)
  assert.ok(!rememberWeek(n,2,'').reminders)
  for(const w of [-1,0,1.5,33])assert.equal(rememberWeek(n,w,'a'),n)
  assert.equal(rememberWeek(n,1,'a'.repeat(49)),n)
  const save=saveTurn(n,saveTurn(monday))
  const file=parseLibrary(serialize({...fresh(),auto:save}))
  assert.equal(file?.auto?.weekStart?.reminders,undefined)
  const after=week(file!.auto!.game)
  assert.equal(after.reminders?.[2],n.reminders![2])
  assert.equal(rememberWeek(after,1,'不能改昨天'),after)
  assert.equal(outlook(after)[0].facts[0],after.reminders![2])
  assert.equal(rememberWeek(start(),1,'a').reminders,undefined)
  assert.equal(outlook({...n,week:32}).length,1)
  assert.equal(outlook({...n,week:31}).length,2)
  for(const invalid of [null,[],{'0':'a'},{'08':'a'},{'5':''},{'1':'\n标题'},{'32':true},{'33':'a'},{'11':'a'.repeat(49)},{'1':' a'}]){
    assert.equal(validReminders(invalid),false)
    assert.equal(isGame({...n,reminders:invalid}),false)
  }
})

test('calendar reflects outreach, appointments, real order dates and the last payment week',()=>{
  const g=post(read(start(false,4)),'chi')
  const a=desk(g,{kind:'media',id:'journal',face:'shen'})
  const rows=datesFor(a)
  assert.ok(rows.some(d=>d.week===2&&d.summary==='工程手记签约'))
  assert.ok(rows.some(d=>d.week===5&&d.summary.includes('池晚晴')))
  assert.equal(outlook(a).length,4)
  assert.equal(outlook(a)[1].facts[0],'工程手记签约')
  const b=signAgreement(week(a),0,0)
  assert.ok(datesFor(b).some(d=>d.week===3&&d.summary==='委托验收'))
  const hard=read(start(true,2))
  hard.ledger!.due=17
  assert.ok(datesFor(hard).some(d=>d.week===1&&d.detail==='本周收回 17 万'))
})

test('a foundry batch and a multi-week supply agreement are visible and isolated from A/B trials',()=>{
  let g=boardQuote(read(start(false,3)),{kind:'start',id:'mint',withTeam:true}).next
  for(let i=0;i<3;i++)g=week(g,'consult','rest')
  const agreement=boardQuote(g,{kind:'supply',id:'mint',deal:'local'})
  assert.equal(agreement.reason,'')
  g=agreement.next
  const mask=suggestMask([{id:'mint',need:5}],g.week,'night',trimLimit(g.growth!))
  const batch=boardQuote(g,{kind:'book',run:'night',mask})
  assert.equal(batch.reason,'')
  g=batch.next
  const copy=structuredClone(g)
  const contract=termsFor('mint',g.growth!.projects[0].supply!)
  const rows=datesFor(g)
  const due=rows.filter(r=>r.summary.includes('长单'))
  assert.equal(due.length,contract.span)
  assert.ok(due[1].detail.includes(String(contract.quota)+' 批'))
  assert.ok(due[1].detail.includes('末次'))
  assert.ok(rows.some(d=>d.week===6&&d.summary==='拼片到货'))
  const selection=suggest(g,'cash',[])
  const projection=comparePlan(g,selection)
  assert.equal(projection.closing.cash,forecastCash({...g,plan:selection}).amount)
  assert.ok(signals(g,projection).some(s=>s.where==='foundry'))
  assert.deepEqual(g,copy)
  assert.ok(isGame(g))
})
