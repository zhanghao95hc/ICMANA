import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build, desk, meet, post, read, week, reportWeek } from './play.ts'
import {bridgeSample,islandSample} from './checkpoints.ts'
import {bridgeVerdict} from '../src/sequel.ts'
import { resume, nextWeek, playWeek, remember, schedule, start } from '../src/engine.ts'
import { coast, emptyAlbum, has, leads, makeArt, productName } from '../src/model.ts'
import type { Game, Route } from '../src/model.ts'
import { allClips, baseDial, coastForecast, gains, islands, linked, outputAt, receive, sites, station, stationCost, stockForSale, tunedCount, widths } from '../src/coast.ts'
import type { Dial, Site } from '../src/coast.ts'
import { sail, sailLock } from '../src/voyage.ts'
import { promiseName, revisit, keepsakes } from '../src/keepsake.ts'
import { shoreEndings, shoreVerdict } from '../src/shoreStory.ts'
import { forecastCash, reason } from '../src/rules.ts'
import { fresh, isGame, parseLibrary, serialize } from '../src/storage.ts'
import { manage, shiftClock, solveClock } from '../src/management.ts'

function solve(site:Site,route:Route){
  const wins:Dial[]=[]
  for(let center=1;center<=14;center++)for(const width of widths)for(const gain of gains){
    const dial={center,width,gain}
    if(receive(site,route,dial).pass)wins.push(dial)
  }
  assert.equal(wins.length,1,site+' '+route)
  return wins[0]
}
const third=(route:0|1=0)=>read(islandSample(),{route})
function equip(g:Game,id:Site){
  const a={kind:'erect' as const,id}
  assert.equal(sailLock(g,a),'',id+' W'+g.week)
  let n=sail(g,a)
  n=sail(n,{kind:'tune',id,dial:solve(id,n.route)})
  assert.ok(isGame(n))
  return n
}

test('both acoustic surveys and all six tuners have one true non-default passband',()=>{
  for(const k of sites)for(const r of ['harbor','ocean'] as Route[]){
    const dial=solve(k,r)
    assert.notDeepEqual(dial,baseDial())
    const {levels}=receive(k,r,dial)
    assert.deepEqual(levels.filter(b=>b.value>=8).map(b=>b.target),[true,true])
    assert.equal(receive(k,r,{...dial,gain:1}).pass,false)
    assert.equal(receive(k,r,{...dial,center:3.5}).pass,false)
    assert.equal(receive(k,r,{...dial,width:4}).pass,false)
  }
})
test('station network, purchasing, staffing and planning cannot overbook cash, inventory or actions',()=>{
  let g=third()
  assert.equal(g.cash,208)
  assert.equal(g.stock,24)
  assert.equal(g.week,23)
  assert.equal(productName(g),'候鸟 03')
  assert.equal(reason(g,{id:'survey',person:'xia'}),'仅第 13 至 22 周开放')
  assert.ok(reason(g,{id:'explore',person:'lin'}))
  assert.equal(shiftClock(g,-12),g)
  assert.equal(solveClock(g),g)
  assert.equal(sail(g,{kind:'reserve',value:14}),g)
  assert.equal(sail(g,{kind:'erect',id:'arch'}),g)
  assert.equal(sail(g,{kind:'mystery'}),g)
  assert.equal(sail(g,{kind:'story',id:'pier'}),g)
  assert.equal(sail(g,{kind:'tune',id:'pier',dial:solve('pier','harbor')}),g)
  const poor=schedule({...g,cash:34},{id:'produce'})
  assert.equal(sail(poor,{kind:'erect',id:'pier'}),poor)
  const snap=structuredClone(g)
  const h=equip(g,'pier')
  assert.deepEqual(snap,g)
  assert.equal(h.stock,14)
  assert.equal(h.company.spent,1)
  assert.equal(sail(h,{kind:'erect',id:'pier'}),h)
  assert.equal(sail(h,{kind:'service'}),h)
  assert.equal(sail(h,{kind:'tune',id:'pier',dial:solve('pier',h.route)}),h)
  g=equip(h,'reed')
  assert.equal(g.company.spent,2)
  assert.equal(g.stock,2)
  assert.equal(g.shipped,0)
  assert.ok(linked(g,'tower'))
  assert.ok(!linked(g,'arch'))
  assert.equal(sail(g,{kind:'story',id:'reed'}),g)
  assert.equal(sail(g,{kind:'erect',id:'pan'}),g)
  assert.equal(g.company.team.tao,undefined)
})
test('storm cells, wind, mains, service and three acquisition modes are resolved before delivery',()=>{
  let g=equip(third(),'pier')
  g.week=27
  const s={...station(g,'pier')!,power:0}
  assert.equal(outputAt(g,s).online,true)
  const hill={...s,site:'tower' as const}
  assert.equal(outputAt(g,hill).online,false)
  assert.equal(outputAt(g,{...hill,power:1},'save').online,true)
  assert.equal(outputAt(g,{...hill,power:2},'boost').online,false)
  assert.equal(outputAt(g,{...hill,site:'mill'},'boost').online,true)
  g.flags.push('stormCells')
  assert.equal(outputAt(g,hill).online,true)
  g.week=28
  assert.equal(outputAt(g,hill).online,false)
  g.isles!.stations[0].power=1
  const n=sail(g,{kind:'service'})
  assert.equal(n.cash,g.cash-14)
  assert.equal(station(n,'pier')?.power,6)
  assert.equal(sail(n,{kind:'service'}),n)
  g=sail(n,{kind:'mode',value:'boost'})
  assert.equal(coastForecast(g).clips,5)
})
test('sale hold, order income, sampling fees and actual report agree on the last week',()=>{
  let g=equip(third(),'pier')
  g.week=31
  g.company.spent=0
  g=desk(g,{kind:'media',id:'journal',face:'shen'})
  g=week(g,'produce','order')
  assert.equal(g.week,32)
  assert.ok(g.stock>=15)
  assert.equal(manage(g,{kind:'media',id:'fair',face:'lin'}),g)
  assert.equal(stockForSale(g),g.stock-15)
  for(const value of [0,15,30,45]){
    const withHold=sail(g,{kind:'reserve',value})
    const staged=schedule(schedule(withHold,{id:'produce'}),{id:'order'})
    const f=forecastCash(staged)
    const report=read(playWeek(staged))
    assert.equal(report.phase,'report')
    assert.equal(report.shipped,g.shipped+f.ships)
    assert.equal(report.cash,f.amount)
    assert.equal(allClips(report),allClips(g)+coastForecast(staged).clips)
    assert.ok(report.stock>=value)
    assert.equal(sail(report,{kind:'service'}),report)
  }
})
test('a surviving W22 company retains both offices, staff, girlfriend and finances when the sound season opens',()=>{
  let g=read(bridgeSample())
  assert.equal(resume(g),g)
  g=post(build(g,'branch'),'tao','river')
  g=week(g,meet('shen'),'harden')
  g=week(g,meet('shen'),'fieldTest')
  g=week(g,'produce','order')
  g=week(g,meet('shen'),'harden')
  g=week(g,'produce','fieldTest')
  while(g.week<22)g=week(g,'consult','rest')
  g=reportWeek(g,'consult','rest')
  assert.equal(g.partner,'shen')
  assert.equal(resume(g),g)
  const before=structuredClone(g),n=read(nextWeek(g),{route:1})
  assert.deepEqual(g,before)
  assert.equal(n.route,'ocean')
  assert.equal(n.cash,g.cash+96)
  assert.equal(n.isles?.previous,bridgeVerdict(g))
  assert.deepEqual(n.company.workplace,g.company.workplace)
  assert.deepEqual(n.company.team,g.company.team)
  assert.equal(n.shipped,0)
  assert.equal(n.partner,g.partner)
  assert.equal(n.reports.length,10)
  const legacy={...g,phase:'end' as const,ending:bridgeVerdict(g)}
  assert.deepEqual(read(resume(legacy),{route:1}),n)
  for(const denied of [{...legacy,cash:-1},{...legacy,flags:['closed']}])assert.equal(resume(denied),denied)
  assert.equal(stationCost(n,'pier').cash,8)
})
function playShore(route:0|1,extras:boolean){
  let g=third(route)
  const dayList=extras?sites:sites.slice(0,3)
  g=sail(g,{kind:'reserve',value:45})
  if(extras){
    g=post(g,'tao')
    g=build(g,'annex')
  }
  while(g.phase==='plan'){
    if(extras&&g.week===24)g=post(g,'chi')
    for(const id of dayList){
      if(!station(g,id)&&!sailLock(g,{kind:'erect',id})){
        g=equip(g,id)
        g=read(sail(g,{kind:'story',id}),{pick:route})
        assert.equal(sail(g,{kind:'story',id}),g)
      }
    }
    if(extras&&!sailLock(g,{kind:'mystery'}))g=read(sail(g,{kind:'mystery'}),{pick:route})
    if(g.isles?.stations.length===dayList.length)g=sail(g,{kind:'reserve',value:0})
    if(g.week===23)g=week(g,'trim','produce')
    else if([24,25,26,29].includes(g.week))g=week(g,'order','produce')
    else g=week(g,'rest','consult')
  }
  return g
}
test('both contracts can finish. All six landings and both branches of the tape survive a full album backup',()=>{
  const solo=playShore(0,false)
  assert.equal(solo.ending,'潮汐年鉴')
  assert.equal(solo.company.built.length,0)
  assert.equal(Object.keys(solo.company.team).length,0)
  for(const route of [0,1] as const){
    const g=playShore(route,true)
    assert.equal(g.ending,'候鸟归航')
    assert.equal(g.week,32)
    assert.equal(g.reports.length,10)
    assert.equal(tunedCount(g),6)
    assert.ok(has(g,route?'reunion':'bedside'))
    let album=emptyAlbum()
    for(let i=0;i<g.history.length;i++)album=remember(album,{...g,history:g.history.slice(0,i+1)})
    for(const k of leads){
      assert.ok(album.unlocked.includes(makeArt(k,'isle')))
      assert.ok(has(g,(route?'islandB-':'islandA-')+k))
      assert.ok(g.history.some(b=>b.art===makeArt(k,'isle')&&b.place.startsWith('后来')))
    }
    assert.ok(album.outcomes.includes('四点十七分'))
    const l=fresh()
    l.auto={at:1,game:g}
    l.manual.fill(l.auto)
    l.album=album
    assert.deepEqual(parseLibrary(serialize(l))?.auto?.game,g)
    assert.equal(nextWeek(g),g)
  }
})
test('unreachable stations, malformed report numbers and cross-chapter island data cannot corrupt a library',()=>{
  const g=equip(third(),'pier')
  assert.ok(coast(g))
  const s=g.isles
  const p=station(g,'pier')!
  for(const isles of [{...s,stations:[p,p]},{...s,mode:'broken'},{...s,reserve:12},{...s,previous:'候鸟归航'},
    ...[{site:'tower'},{site:'none'},{power:7},{power:-1},{week:24},{recorded:17},{tuned:4}].map(ch=>({...s,stations:[{...p,...ch}]}))])
    assert.ok(!isGame({...g,isles}))
  assert.ok(!isGame({...g,isles:undefined}))
  assert.ok(!isGame({...g,week:33}))
  assert.ok(!isGame({...start(),isles:s}))
  assert.ok(!isGame({...g,flags:['oldTape']}))
  assert.equal(new Set(sites.map(k=>islands[k].lead)).size,6)
})
test('ending priority is solvency, coverage, recordings, shipment and personal decisions',()=>{
  const g=playShore(1,true)
  assert.equal(Object.keys(shoreEndings).length,9)
  assert.equal(shoreVerdict({...g,cash:-1}),'留给下一班船')
  assert.equal(shoreVerdict({...g,shipped:1}),'最后一箱')
  assert.equal(shoreVerdict({...g,morale:15}),'重新点名')
  assert.equal(shoreVerdict({...g,flags:['oldTape','bedside'],morale:4}),'四点二十二分')
  assert.equal(shoreVerdict({...g,flags:[]}),'风过双拱')
  for(const site of g.isles!.stations)site.recorded=0
  assert.equal(shoreVerdict(g),'空着的两格')
  assert.equal(shoreVerdict(third()),'散落的绿灯')
})

test('six partners can each send either of two cards from a played island date, with both cards preserved',()=>{
  let album=emptyAlbum()
  const allCards=new Set<string>()
  for(const person of leads){
    let g=third()
    if(person==='tao'||person==='chi')g=post(g,person)
    g=sail(g,{kind:'reserve',value:45})
    let base:Game|undefined
    while(g.phase==='plan'){
      for(const k of sites)if(!station(g,k)&&!sailLock(g,{kind:'erect',id:k}))g=equip(g,k)
      if(g.week===28){
        assert.equal(g.partner,person)
        const id=sites.find(k=>islands[k].lead===person)!
        assert.ok(station(g,id))
        g=read(sail(g,{kind:'story',id}))
        assert.ok(has(g,'islandA-'+person))
        g=sail(g,{kind:'reserve',value:0})
      }
      const plan=schedule(schedule(g,g.week<=26?meet(person):{id:'consult'}),{id:g.week<=27?'produce':'rest'})
      assert.equal(plan.plan.length,2)
      const r=read(playWeek(plan))
      if(g.week===32){base=r;break}
      g=read(nextWeek(r))
    }
    assert.ok(base)
    const earlier={...g,flags:[...g.flags,'thanks-'+person,'memory-'+person]}
    const callbacks=revisit(earlier,person,true)
    assert.deepEqual(callbacks[1],['narrator',keepsakes[person].remembered])
    assert.deepEqual(callbacks[2],['narrator',keepsakes[person].wish])
    for(const pick of [0,1] as const){
      const last=read(nextWeek(base),{pick})
      const title=promiseName(person,pick)
      allCards.add(title)
      assert.equal(last.phase,'end')
      assert.ok(last.history.some(k=>k.place.startsWith('靠岸以前')&&k.text.includes(title)))
      album=remember(album,last)
      assert.ok(album.outcomes.includes(title))
    }
  }
  assert.equal(allCards.size,12)
  assert.ok([...allCards].every(c=>album.outcomes.includes(c)))
  assert.ok(parseLibrary(serialize({...fresh(),album})))
})
