import assert from 'node:assert/strict'
import { test } from 'node:test'
import { read, post, build, desk, week, reportWeek, meet, survey } from './play.ts'
import {bridgeSample} from './checkpoints.ts'
import {verdict} from '../src/story.ts'
import { advance, nextWeek, resume, schedule, start, remember } from '../src/engine.ts'
import { emptyAlbum, has, leads, newcomers, people, photoArt, staffIds, totalPhotos } from '../src/model.ts'
import type { Action, ActionId, Game, Lead } from '../src/model.ts'
import { activeRiver, capacity, certGoal, channels, clockOffset, deliveryGoal, employed, entRent, expectedIncome, hired, lodgings, projection, rank, remaining, senior, staff, tasks, workingLine } from '../src/enterprise.ts'
import { manage, noteLock, officeQuote, shiftClock, solveClock, unread, viewRoom } from '../src/management.ts'
import { forecastCash, office, payroll, plannedEffect, preview, reason, waferInput } from '../src/rules.ts'
import { fresh, parseLibrary, serialize } from '../src/storage.ts'
import { bridgeVerdict, secondEndings } from '../src/sequel.ts'
import { currentFloor, deskFor, desks, fitOut, moveIn, workplace } from '../src/workplace.ts'
import { readFileSync } from 'node:fs'

function first(){return read(start())}
function second(route:0|1=0){return read(bridgeSample(),{route})}
function cloneSave(g:Game){
  const l=fresh()
  l.auto={at:Date.now(),game:g}
  const backup=serialize(l)
  const lib=parseLibrary(backup)
  assert.ok(lib)
  assert.deepEqual(lib.auto?.game,g)
  return lib.auto!.game
}
test('opening and legacy imports default to all-ages, no hidden recruit or lease',()=>{
  const g=first()
  assert.equal(g.cash,320)
  assert.equal(payroll(g),12)
  assert.equal(tasks(g),2)
  assert.deepEqual(g.company.built,[])
  assert.deepEqual(employed(g),[])
  assert.ok(!office.includes('hire'))
  assert.equal(capacity(g,'bay'),1)
  assert.equal(capacity(g,'river'),0)
  assert.equal(fresh().settings.edition,'family')
  const legacy=JSON.parse(serialize({...fresh(),auto:{game:g,at:1}}))
  delete legacy.auto.game.company
  for(const k of newcomers){
    delete legacy.auto.game.bond[k];delete legacy.auto.game.meetings[k]
  }
  legacy.album.unlocked=legacy.album.unlocked.filter((id:string)=>!id.startsWith('chi-')&&!id.startsWith('tao-'))
  delete legacy.settings.edition
  const updated=parseLibrary(JSON.stringify(legacy))
  assert.deepEqual(updated?.auto?.game,g)
  assert.equal(updated?.album.unlocked.length,6)
  assert.equal(updated?.settings.edition,'family')
})
test('six different contracts apply their actual payroll, desk occupancy, trial period, skills and seniority',()=>{
  const source=first()
  assert.equal(new Set(staffIds.map(s=>staff[s].wage)).size,6)
  assert.equal(new Set(staffIds.map(s=>staff[s].fee)).size,6)
  for(const id of staffIds){
    const quote=officeQuote(source,{kind:'post',id,town:'bay'})
    const joined=post(source,id)
    assert.equal(source.cash,320)
    assert.ok(!hired(source,id))
    assert.equal(joined.cash,source.cash-staff[id].fee)
    assert.equal(payroll(joined),12+staff[id].wage)
    assert.equal(quote.next,payroll(joined))
    assert.equal(quote.balance,joined.cash)
    assert.equal(quote.net,forecastCash(joined).amount)
    assert.ok(deskFor(currentFloor(joined.company),id))
    assert.equal(joined.plan.length,0)
    assert.equal(remaining(joined),1)
    assert.equal(rank(joined,id),1)
    assert.ok(officeQuote(joined,{kind:'post',id,town:'bay'}).reason)
    assert.ok(officeQuote(joined,{kind:'post',id:id==='su'?'du':'su',town:'bay'}).reason)
    assert.ok(officeQuote(joined,{kind:'release',id}).reason)
    const n=plannedEffect(source,{id:'design'})
    if(id==='gao')assert.equal(plannedEffect(joined,{id:'design'}).design,n.design!+10)
    if(id==='chi')assert.equal(plannedEffect(joined,{id:'verify'}).verify,plannedEffect(source,{id:'verify'}).verify!+6)
    if(id==='tao')assert.equal(projection(joined,'journal','shen').reach,13)
    if(id==='du')assert.equal(plannedEffect(joined,{id:'produce'}).cash,-25)
    if(id==='cheng')assert.equal(plannedEffect(joined,{id:'order'}).orders,plannedEffect(source,{id:'order'}).orders!+12)
    if(id==='su')assert.equal(plannedEffect(joined,{id:'overtime'}).morale,-15)
    let g=joined
    for(let i=0;i<4;i++)g=week(g,'consult','rest')
    assert.ok(senior(g,id))
    assert.ok(g.reports.at(-1)?.entries.some(s=>s.includes('转正')))
    const left=desk(g,{kind:'release',id})
    assert.equal(payroll(left),12)
    assert.equal(g.cash-left.cash,staff[id].wage*2)
    assert.equal(manage(left,{kind:'post',id,town:'bay'}),left)
    assert.equal(deskFor(currentFloor(left.company),id),undefined)
    const rehired=post(week(left,'consult','rest'),id)
    assert.equal(rehired.company.team[id]?.experience,4)
    cloneSave(rehired)
  }
})
test('the annex, branch and pilot line expand the actual floor. Retreat and transfers observe seats, rent, stipend and costs',()=>{
  let g=first()
  assert.ok(officeQuote(g,{kind:'build',id:'branch'}).reason)
  assert.ok(officeQuote(g,{kind:'build',id:'chamber'}).reason)
  g=build(g,'annex')
  assert.equal(desks(currentFloor(g.company)).length,7)
  assert.equal(g.cash,294)
  assert.equal(payroll(g),14)
  g=post(g,'du')
  assert.equal(remaining(g),0)
  assert.equal(manage(g,{kind:'post',id:'cheng',town:'bay'}),g)
  g=week(g,'consult','rest')
  g=post(g,'cheng')
  assert.ok(officeQuote(g,{kind:'leave',id:'annex'}).reason)
  g=week(g,'consult','rest')
  g=build(g,'branch')
  assert.equal(tasks(g),3)
  assert.equal(remaining(g),2)
  assert.equal(entRent(g),6)
  assert.equal(activeRiver(g),false)
  assert.equal(desks(currentFloor(g.company)).length,2)
  assert.ok(officeQuote(g,{kind:'build',id:'workshop'}).reason)
  const prior=g.cash
  g=post(g,'du','river')
  assert.equal(g.cash,prior-2)
  assert.equal(lodgings(g),1)
  assert.equal(officeQuote(g,{kind:'post',id:'du',town:'bay'}).reason,'本周已调动')
  assert.ok(deskFor(currentFloor(g.company,'river'),'du'))
  assert.equal(deskFor(currentFloor(g.company,'bay'),'du'),undefined)
  assert.ok(officeQuote(g,{kind:'leave',id:'branch'}).reason)
  g=build(g,'loft')
  assert.equal(lodgings(g),0)
  g=week(g,'consult','rest')
  const cost=g.cash
  g=post(g,'cheng','river')
  assert.equal(g.cash,cost)
  g=build(g,'workshop')
  assert.equal(workingLine(g),true)
  assert.equal(capacity(g,'river'),3)
  assert.equal(waferInput(g),74)
  g=post(g,'gao','river')
  assert.ok(officeQuote(g,{kind:'leave',id:'workshop'}).reason)
  g=week(g,'consult','rest')
  g=post(g,'su')
  g=post(g,'chi')
  g=post(g,'tao')
  assert.equal(employed(g).length,6)
  assert.equal(remaining(g),0)
  cloneSave(viewRoom(g,'branch'))
  g=week(g,'consult','rest')
  g=desk(g,{kind:'release',id:'du'})
  g=desk(g,{kind:'leave',id:'workshop'})
  assert.equal(capacity(g,'river'),2)
  assert.equal(desks(currentFloor(g.company,'river')).length,2)
  cloneSave(g)
})
test('retreat from both locations is optional, purchased costs are sunk, removed facilities stop billing immediately',()=>{
  let g=second()
  g=build(build(g,'annex'),'branch')
  assert.equal(remaining(g),1)
  g=week(g,'rest','rest')
  const old=g.cash
  g=desk(g,{kind:'leave',id:'branch'})
  assert.equal(g.cash,old)
  assert.equal(g.company.town,'bay')
  assert.equal(remaining(g),1)
  g=desk(g,{kind:'leave',id:'annex'})
  assert.equal(entRent(g),0)
  assert.equal(desks(currentFloor(g.company)).length,5)
  cloneSave(g)
})
test('garden recovery, chamber R&D benefit, branded studio and inactive river lab are independent decisions',()=>{
  let g=first()
  const garden=build(g,'garden')
  const p=week(g,'consult','design'),q=week(garden,'consult','design')
  assert.equal(q.morale-p.morale,5)
  assert.equal(plannedEffect(garden,{id:'outing'}).cash,-6)
  g=build(build(g,'annex'),'chamber')
  assert.equal(plannedEffect(g,{id:'verify'}).verify,plannedEffect(first(),{id:'verify'}).verify!+9)
  const a=build(build(second(),'branch'),'fieldlab')
  const b=post(a,'su','river')
  assert.equal(week(b).company.quality-week(a).company.quality,5)
  const studio=build(first(),'studio')
  assert.equal(projection(studio,'journal','shen').cost,channels.journal.cost-4)
})
test('planned actions, full schedules, low cash and failed hires cannot be overwritten by spending',()=>{
  let g=schedule(schedule(first(),{id:'design'}),{id:'layout'})
  g={...g,cash:25}
  assert.equal(officeQuote(g,{kind:'build',id:'annex'}).reason,'资金不足')
  assert.equal(officeQuote(g,{kind:'post',id:'chi',town:'bay'}).reason,'请先调整冲突日程')
  assert.equal(manage(g,{kind:'build',id:'annex'}),g)
  assert.equal(manage(g,{kind:'post',id:'chi',town:'bay'}),g)
  assert.equal(remaining(g),2)
  const h=post(g,'su')
  assert.equal(h.plan.length,2)
  assert.equal(preview(h).cash,0)
})
test('marketing snapshots terms, pays only once, reserves orders before tapeout and honors timing and channel fatigue',()=>{
  let g=first()
  assert.ok(officeQuote(g,{kind:'media',id:'release',face:'shen'}).reason)
  assert.ok(officeQuote(g,{kind:'media',id:'roadshow',face:'shen'}).reason)
  assert.ok(officeQuote(g,{kind:'media',id:'fair',face:'chi'}).reason)
  const before=projection(g,'fair','shen')
  const expected=expectedIncome(before)
  g=desk(g,{kind:'media',id:'fair',face:'shen'})
  assert.equal(g.company.brand,before.reach)
  assert.equal(g.company.media[0].orders,undefined)
  assert.equal(officeQuote(g,{kind:'media',id:'journal',face:'xu'}).reason,'本周已投放')
  assert.ok(projection(g,'fair','shen').reach<before.reach)
  g=week(g,'design','layout')
  assert.equal(g.company.reserved,0)
  assert.equal(forecastCash(g).income,expected.fee)
  g=week(g,'verify','design')
  assert.equal(forecastCash(g).income,0)
  assert.equal(g.company.reserved,expected.orders)
  g=week(g,'layout','verify')
  g=week(g,'review','consult')
  for(let i=0;i<4;i++)g=week(g,'consult','rest')
  assert.equal(g.tapeWeek,8)
  assert.equal(g.company.reserved,0)
  assert.ok(g.orders>=52+expected.orders)
  assert.equal(g.reports.flatMap(r=>r.entries).filter(t=>t.includes('行业展位 签约')).length,1)
  g=week(g,'order','produce');g=week(g);g=week(g)
  assert.equal(officeQuote(g,{kind:'media',id:'fair',face:'xu'}).reason,'')
  cloneSave(g)
})

const playNew=(p:Lead,friend=false)=>{
  let g=build(first(),'studio')
  if(p==='chi'||p==='tao')g=post(g,p)
  g=week(g,'consult',meet(p))
  if(p==='chi'||p==='tao')g=desk(g,{kind:'note',id:p})
  g=desk(g,{kind:'media',id:'release',face:p})
  g=week(g,'consult','outing')
  g=week(g,'consult','outing')
  if(p==='chi'||p==='tao')g=desk(g,{kind:'note',id:p+'-field' as 'chi-field'|'tao-field'})
  g=week(g,'consult',meet(p))
  g=desk(g,{kind:'holiday',id:p})
  assert.ok(officeQuote(g,{kind:'holiday',id:p}).reason)
  for(let i=0;i<3;i++)g=week(g,'consult','outing')
  g=week(g,meet(p),'rest',{friend})
  if(!friend)g=week(g,meet(p),'rest')
  while(g.phase==='plan')g=week(g,'consult','rest')
  return g
}
for(const id of newcomers)test(id+' recruitment to confession and fourth date or friendship, postscript and downloadable save',()=>{
  assert.equal(reason(first(),meet(id)),'先在办公室招募')
  const yes=playNew(id)
  assert.equal(yes.partner,id)
  assert.equal(yes.meetings[id],4)
  assert.ok(has(yes,id+'-memory-0'))
  assert.ok(yes.history.some(h=>h.art===id+'-end'))
  assert.ok(yes.history.some(h=>h.art===id+'-holiday'))
  cloneSave(yes)
  const no=playNew(id,true)
  assert.equal(no.partner,null)
  assert.equal(no.meetings[id],3)
  assert.equal(no.history.some(h=>h.art===id+'-end'),false)
  cloneSave(no)
})
test('in-office dialogue is resumable at every choice, and has no implicit calendar action',()=>{
  let g=manage(first(),{kind:'post',id:'chi',town:'bay'})
  assert.equal(g.phase,'read')
  while(g.phase==='read'){
    g=cloneSave(g)
    g=advance(g,g.script[0].options?0:undefined)
  }
  assert.equal(g.week,1)
  assert.equal(g.plan.length,0)
  assert.equal(remaining(g),1)
  assert.equal(unread(g).length,0)
  g=week(g,'consult','design')
  assert.deepEqual(unread(g),['chi'])
  const opened=desk(g,{kind:'note',id:'chi'})
  assert.equal(remaining(g),remaining(opened))
  assert.ok(noteLock(opened,'chi'))
  assert.equal(manage(opened,{kind:'note',id:'chi'}),opened)
})
function duo(near:boolean){
  let g=post(build(first(),'annex'),'du')
  g=week(g,'consult','rest')
  g=post(g,'cheng')
  if(near){
    const f=currentFloor(g.company)
    const target=deskFor(f,'xu')!
    assert.ok(target)
    g=fitOut(g,moveIn(f,'cheng',target.id))
  }
  g=week(g,'consult','rest')
  g=week(g,'consult','rest')
  g=desk(g,{kind:'note',id:'du'})
  return desk(g,{kind:'note',id:'cheng'})
}
test('the late train is reached earlier by desk neighbours. Both the friendship and romantic paths persist',()=>{
  const n=duo(true),f=duo(false)
  assert.equal(n.company.connection,6)
  assert.equal(f.company.connection,4)
  assert.ok(noteLock(f,'pair'))
  assert.equal(noteLock(week(f),'pair'),'')
  assert.equal(noteLock(n,'pair'),'')
  const warm=desk(n,{kind:'note',id:'pair'})
  assert.ok(has(warm,'carriage'))
  assert.ok(warm.history.some(l=>l.art==='crew-pair'))
  const apart=desk(n,{kind:'note',id:'pair'},{pick:1})
  assert.ok(has(apart,'friendsRail'))
  assert.equal(apart.history.some(l=>l.art==='crew-pair'),false)
  cloneSave(warm);cloneSave(apart)
})
test('field evidence and clock calibration require two distinct visits, either contract offset, no repeat rewards',()=>{
  for(const route of [0,1] as const){
    let g=second(route)
    const raw=clockOffset(g)
    assert.equal(shiftClock(g,33),g)
    assert.equal(shiftClock(g,-5),g)
    assert.equal(solveClock(g),g)
    g=shiftClock(g,-raw)
    assert.equal(solveClock(g),g)
    const scheduled=schedule(g,survey('shen'))
    assert.ok(reason(scheduled,survey('shen')))
    assert.equal(g.company.heard.length,0)
    g=week(g,survey('shen'),survey('xia'))
    const wrong=shiftClock(g,-raw-8)
    assert.equal(solveClock(wrong),wrong)
    const solved=read(solveClock(g))
    assert.equal(solved.cash,g.cash+28)
    assert.equal(solved.company.quality,g.company.quality+15)
    assert.equal(solveClock(solved),solved)
    assert.equal(shiftClock(solved,0),solved)
    assert.ok(has(solved,'synced'))
    assert.ok(reason(solved,survey('xia')))
    cloneSave(solved)
  }
})
type Strategy='small'|'rent'|'grow'|'skip'
function bridgeTurn(g:Game,a:ActionId,b:ActionId,o={}){
  if(g.week<22)return week(g,a,b,o)
  return reportWeek(g,a,b,o)
}
function finishSecond(type:Strategy,route:0|1=0){
  let g=second(route)
  if(type==='grow'||type==='rent')g=build(g,'branch')
  if(type==='grow')g=build(post(g,'tao','river'),'fieldlab')
  g=week(g,'produce','order')
  if(type==='grow')g=desk(g,{kind:'media',id:'fair',face:'tao'})
  g=week(g,survey('shen'),survey('xia'))
  if(type!=='skip')g=read(solveClock(shiftClock(g,-clockOffset(g))))
  if(type==='grow')g=desk(g,{kind:'media',id:'roadshow',face:'tao'})
  g=week(g,'produce','harden')
  if(type==='grow')g=desk(g,{kind:'media',id:'journal',face:'tao'})
  g=week(g,'order','produce')
  g=week(g,'harden','produce')
  while(g.phase==='plan'){
    if(g.week===20)g=bridgeTurn(g,'order','produce')
    else if(g.company.quality<certGoal(g))g=bridgeTurn(g,'fieldTest','rest')
    else g=bridgeTurn(g,'rest','rest')
  }
  return g
}
test('unassisted end-to-end runs let both contracts succeed with no hires, with just a lease, or with a staffed marketing branch',()=>{
  for(const route of [0,1] as const){
    const alone=finishSecond('small',route)
    const growing=finishSecond('grow',route)
    const rented=finishSecond('rent',route)
    for(const g of [alone,growing,rented]){
      assert.equal(g.reports.length,10)
      assert.ok(g.company.quality>=certGoal(g))
      assert.ok(g.shipped>=deliveryGoal(g))
      assert.ok(g.cash>=0)
      cloneSave(g)
    }
    assert.equal(bridgeVerdict(alone),'一间办公室')
    assert.equal(bridgeVerdict(growing),'双城来信')
    assert.equal(bridgeVerdict(rented),'江畔开窗')
    assert.ok(alone.cash>growing.cash)
    assert.equal(payroll(alone),12)
    assert.equal(payroll(growing),23)
    assert.equal(alone.company.built.length,0)
    assert.equal(resume(growing),growing)
  }
})
test('all nine railway verdicts are achievable through player decisions',()=>{
  const endings:Game[]=[finishSecond('small'),finishSecond('grow'),finishSecond('rent'),finishSecond('skip'),finishSecond('skip',1)]
  for(const type of ['zero','late','notready','closed']){
    let g=second()
    if(type==='closed')g=build(build(build(g,'annex'),'branch'),'chamber')
    while(g.phase==='plan'){
      if(type==='closed'){
        if(g.week===14)g=build(post(g,'gao','river'),'workshop')
        g=bridgeTurn(g,'rest','rest',{close:true})
      }else if(type==='late'&&g.company.quality<80)g=bridgeTurn(g,'fieldTest','rest')
      else if(type!=='zero'&&!g.shipped)g=bridgeTurn(g,'produce','rest')
      else g=bridgeTurn(g,'rest','rest')
    }
    endings.push(g)
  }
  assert.equal(endings.length,9)
  assert.deepEqual(endings.map(bridgeVerdict).sort(),Object.keys(secondEndings).sort())
  for(const g of endings){
    if(g.phase==='end')assert.equal(bridgeVerdict(g),g.ending)
    else assert.equal(nextWeek(g).isles?.previous,bridgeVerdict(g))
  }
})
test('campaign transition preserves lease, layout, prior date choices and history through W22',()=>{
  let g=post(build(first(),'annex'),'chi')
  g=fitOut(g,{...currentFloor(g.company),material:'ash'})
  const schedule:(ActionId|Action)[][]=[['design','layout'],['verify','design'],['layout',meet('shen')],['review',meet('shen')],[{id:'explore',person:'shen'},'consult'],['consult','rest'],['outing','consult'],['consult',meet('shen')],['trim','produce'],['order','produce'],[meet('shen'),'rest'],['order','produce']]
  const beforeFourth=g
  for(const [a,b] of schedule)g=g.week===12?reportWeek(g,a,b):week(g,a,b)
  assert.equal(g.phase,'report')
  const continued=read(nextWeek(cloneSave(g)))
  assert.equal(continued.cash,g.cash+120)
  assert.equal(continued.partner,'shen')
  assert.deepEqual(continued.meetings,g.meetings)
  assert.equal(continued.company.initialEnding,verdict(g))
  assert.deepEqual(continued.company.team,g.company.team)
  assert.deepEqual(workplace(continued.company),workplace(g.company))
  g=continued
  while(g.week<=22)g=week(g,'consult','rest')
  assert.equal(g.reports.length,22)
  assert.equal(g.history.filter(h=>h.place==='渡口 · 没贴邮票的信').length,3)
  assert.ok(!g.history.some(h=>h.place==='一年后 · 新家'))
  cloneSave(g)
  let later=beforeFourth
  for(const [a,b] of schedule.slice(0,10))later=week(later,a,b)
  later=week(week(later),'order','produce')
  assert.equal(later.meetings.shen,3)
  later=week(later,meet('shen'),'rest',{pick:1})
  while(later.phase==='plan')later=week(later,'consult','rest')
  assert.ok(later.history.some(h=>h.place==='一年后 · 新家'&&h.text.includes('榴莲')))
  cloneSave(later)
})
test('all 97 paired photos have two distinct sets, all pre-island scenes have a playable trigger',()=>{
  const manifest=JSON.parse(readFileSync('design/art-manifest.json','utf-8')) as {id:string,sha256:string}[]
  const pics=new Set<string>()
  let album=emptyAlbum()
  const collect=(g:Game)=>{
    for(let i=0;i<g.history.length;i++){
      const photo=g.history[i].art
      pics.add(photo)
      if(!album.unlocked.includes(photo))album=remember(album,{...g,history:g.history.slice(0,i+1)})
    }
  }
  assert.equal(photoArt.length,97);assert.equal(totalPhotos,97)
  assert.equal(manifest.length,223+32+8+4)
  assert.equal(new Set(manifest.map(m=>m.sha256)).size,manifest.length)
  for(const id of ['campus','bell','prototype','relay','noodles','rooftop','firstboat'])assert.ok(manifest.some(m=>m.id===id))
  for(const id of photoArt){
    assert.ok(manifest.some(m=>m.id===id))
    assert.ok(manifest.some(m=>m.id==='family-'+id))
  }
  for(const lead of leads)collect(playNew(lead))
  let g=post(build(second(),'annex'),'tao')
  g=week(g,survey('tao'),survey('shen'))
  g=post(g,'chi')
  g=week(g,survey('xu'),survey('lin'))
  g=week(g,survey('chi'),survey('xia'))
  collect(g)
  for(const k of ['gao','su'] as const){
    const h=week(week(post(first(),k)))
    collect(desk(h,{kind:'note',id:k}))
  }
  collect(desk(duo(true),{kind:'note',id:'pair'}))
  for(const k of people){
    g=first()
    g=week(g,{id:'explore',person:k},'rest')
    for(let i=1;i<12;i++)g=week(g,'consult','rest')
    collect(g)
  }
  assert.deepEqual(photoArt.filter(art=>!pics.has(art)&&!art.endsWith('-cover')&&!/-isle$|-after$|-festival$/.test(art)),[])
  assert.equal(album.unlocked.length,75)
})

