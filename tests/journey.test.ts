import {test} from 'node:test'
import assert from 'node:assert/strict'
import {featured,has,outfitArt,people,emptyAlbum} from '../src/model.ts'
import type {Game,Action,Featured,ActionId} from '../src/model.ts'
import {advance,nextWeek,remember,resume,schedule,start,projectAccounts} from '../src/engine.ts'
import {read,week,reportWeek,desk,build,post,survey} from './play.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {nightFlag,nightLock,fairPlan,moveStall,upcoming} from '../src/lantern.ts'
import {eveningScript,souvenirLine,spendNight} from '../src/afterHours.ts'
import {companyResult,futures} from '../src/journey.ts'
import {coastForecast,sites,station,targetMet} from '../src/coast.ts'
import {storage,currentFloor} from '../src/workplace.ts'
import {sail,sailLock} from '../src/voyage.ts'
import {solveClock,shiftClock} from '../src/management.ts'
import {clockOffset,expectedIncome} from '../src/enterprise.ts'
import {forecastCash,waferInput} from '../src/rules.ts'
import {propose} from '../src/advisor.ts'
import {changePolicy,getProduct,lifetimeSales,weekShipments,policyForecast,serviceIncome,qualified} from '../src/service.ts'
import {invest,investment} from '../src/serviceOrders.ts'
import {verdict} from '../src/story.ts'
import {ticketInfo,ticketPhotos} from '../src/ticket.ts'

const saved=(game:Game)=>serialize({...fresh(),auto:{at:1,game}})
function roundTrip(g:Game){
  const copy=parseLibrary(saved(g))?.auto
  assert.ok(copy,'save failed W'+g.week+' '+g.phase)
  assert.equal(serialize({...fresh(),auto:copy}),saved(g))
  return copy.game
}
function until(g:Game,weekEnd:number){
  for(let i=0;i<32&&g.week<weekEnd;i++){
    const [a,b]=propose(g).plan
    g=week(g,a,b)
  }
  assert.equal(g.week,weekEnd)
  return g
}
function allNights(pick:0|1){
  let g=read(start())
  assert.equal(spendNight(g,'du','after'),g)
  assert.equal(spendNight(g,'shen','festival'),g)
  let album=emptyAlbum()
  for(const kind of ['after','festival'] as const){
    if(kind==='festival')while(g.week<13)g=week(g,'consult','rest')
    for(const id of featured){
      const day=g.week
      if(day===1)g=post(build(g,'annex'),'chi')
      if(day===2)g=post(post(g,'tao'),'du')
      if(day===3)g=post(build(g,'branch'),'su','river')
      const origin=structuredClone(g)
      const monday=saveTurn(g)
      assert.equal(nightLock(g,id,kind),'')
      let n=spendNight(g,id,kind)
      assert.equal(n.phase,'read')
      assert.deepEqual(g,origin)
      assert.deepEqual(n.plan,g.plan)
      assert.equal(n.company.spent,g.company.spent)
      assert.equal(n.script[0].art,outfitArt(id,kind))
      assert.equal(n.cash,g.cash)
      assert.ok(!upcoming(n).length)
      assert.equal(spendNight(n,id,kind),n)
      if(monday.weekStart)assert.equal(saveTurn(n,monday).weekStart,monday.weekStart)
      while(n.phase==='read'){
        n=roundTrip(n)
        album=remember(album,n)
        if(n.script[0].options){
          assert.equal(advance(n),n)
          assert.equal(advance(n,2),n)
          assert.equal(parseLibrary(saved({...n,script:[]})),null)
          assert.equal(isGame({...n,script:null}),false)
          n=advance(n,pick)
        }else n=advance(n)
      }
      assert.equal(n.phase,'plan')
      assert.equal(n.week,day)
      assert.equal(n.evenings?.length,(kind==='festival'?8:0)+featured.indexOf(id)+1)
      assert.ok(has(n,nightFlag(kind,id,pick)))
      assert.equal(spendNight(n,id,kind),n)
      assert.equal(upcoming(n).length,0)
      assert.deepEqual(n.meetings,g.meetings)
      assert.ok(album.unlocked.includes(outfitArt(id,kind)))
      g=week(n,'consult','rest')
    }
  }
  assert.equal(g.week,21)
  assert.equal(g.partner,null)
  assert.equal(g.evenings?.length,16)
  for(const id of featured)assert.notEqual(souvenirLine(g,id),'')
  return g
}
test('eight characters can each meet twice, remember either branch and join a movable eight-stall circuit',()=>{
  let g=allNights(0)
  const other=allNights(1)
  for(const id of featured){
    assert.notEqual(souvenirLine(g,id),souvenirLine(other,id))
    assert.notEqual(eveningScript(g,id,'festival')[2].text,eveningScript(other,id,'festival')[2].text)
  }
  assert.equal(fairPlan(g).open,8)
  assert.equal(fairPlan(g).count,6)
  for(const [from,to] of [[0,-1],[.5,0],[8,0],[1,1]])assert.equal(moveStall(g,from,to),g)
  const before=structuredClone(g)
  const lit=moveStall(g,5,6)
  assert.deepEqual(g,before)
  assert.deepEqual(fairPlan(lit).links,Array(8).fill(true))
  assert.equal(fairPlan(lit).income,4)
  assert.equal(fairPlan(lit).rep,1)
  assert.equal(forecastCash(lit).fair,4)
  assert.ok(!has(g,'lights-8'))
  g=week(roundTrip(lit),'rest','rest')
  assert.ok(has(g,'lights-8'))
  assert.ok(g.reports.at(-1)!.entries.some(x=>x.includes('8 段灯路')))
  for(const town of ['bay','river'] as const)assert.equal(storage(currentFloor(g.company,town),'starfish'),1)
  for(const broken of [
    {lights:[]},{lights:[...featured,'su']},{lights:featured.map(()=>null)},
    {lights:featured.map(()=>featured[0])},{evenings:null},{evenings:g.evenings!.slice().reverse()},
    {evenings:g.evenings!.slice(1)},{flags:g.flags.concat('after-du-1')},{evenings:[...g.evenings!,g.evenings![0]]}
  ])assert.equal(parseLibrary(saved({...g,...broken} as Game)),null)
  while(g.phase==='plan')g=week(g,'consult','rest')
  assert.ok(g.history.some(f=>f.text===souvenirLine(g,'su')))
  assert.equal(ticketPhotos(g).length,5)
  assert.equal(g.reports.flatMap(r=>r.entries).filter(x=>x.includes('收藏 · 星鱼灯')).length,1)
})
test('first and second receipts move to the same balance sheet without paying deposits twice',()=>{
  for(const challenge of [false,true]){
    let g=read(start(challenge))
    for(const split of [12,22]){
      g=until(g,split)
      g=desk(g,{kind:'media',id:'fair',face:'shen'})
      const report=reportWeek(g,'order','produce')
      assert.ok(report.shipped>0)
      const ad=expectedIncome(report.company.media.at(-1)!)
      const due=report.ledger?.due??0
      if(challenge)assert.ok(due>0)
      const before=structuredClone(report)
      const inbound=nextWeek(report)
      assert.equal(report,resume(report))
      assert.deepEqual(report,before)
      assert.equal(inbound.phase,'read')
      assert.equal(inbound.week,split+1)
      assert.equal(inbound.ending,'')
      assert.equal(inbound.tapeWeek,g.tapeWeek)
      assert.equal(inbound.cash,report.cash+(split===12?120:96))
      assert.equal(inbound.before.cash,report.cash)
      assert.equal(inbound.ledger?.due??0,due)
      assert.equal(resume(inbound),inbound)
      assert.equal(nextWeek(inbound),inbound)
      const legacy={...before,phase:'end' as const,ending:inbound.products!.at(-1)!.result}
      assert.deepEqual(resume(roundTrip(legacy)),inbound)
      for(const row of [{...legacy,cash:-1},{...legacy,flags:[...legacy.flags,'closed']}])assert.equal(resume(row),row)
      g=read(roundTrip(inbound),{route:1})
      assert.ok(!g.history.some(f=>f.place.includes('一年后')))
      assert.deepEqual(saveTurn(g,saveTurn(inbound)).weekStart,g)
      assert.equal(g.shipped,0)
      assert.equal(g.products!.at(-1)!.shipped,report.shipped)
      assert.equal(g.products!.at(-1)!.stock,report.stock)
      assert.equal(g.products!.at(-1)!.orders,report.orders)
      assert.equal(g.route,'ocean')
      assert.ok(remember(emptyAlbum(),g).outcomes.includes(legacy.ending))
      assert.equal(forecastCash(g).income,ad.fee)
      assert.equal(projectAccounts(g).cash,forecastCash(g).amount)
      g=week(g,'produce','order')
      const receipt=g.reports.at(-1)!
      assert.equal(receipt.before.cash,report.cash)
      assert.equal(receipt.entries.filter(t=>t.includes('预付款')).length,1)
      assert.equal(receipt.entries.filter(t=>t.includes('行业展位 签约')).length,1)
      assert.equal(receipt.entries.filter(t=>t.includes('上周尾款到账')).length,Number(challenge))
      assert.equal(g.company.media.at(-1)!.fee,ad.fee)
      assert.equal(forecastCash(g).income,0)
    }
    const stripped=structuredClone(g)
    delete stripped.products
    const rebuilt=parseLibrary(saved(stripped))!.auto!.game
    assert.equal(rebuilt.products?.length,2)
    assert.equal(rebuilt.cash,g.cash)
    assert.ok(rebuilt.products!.every(p=>p.earned===0&&p.late===0))
    roundTrip(rebuilt)
  }
})
test('spares, service visits, upgrades and protected action budgets are calculated per product',()=>{
  let g=until(read(start()),12)
  const last=reportWeek(g,'rest','rest')
  g=read(nextWeek(last))
  const p=g.products![0]
  assert.equal(p.result,verdict(last))
  assert.ok(qualified(p))
  assert.equal(p.policy,'license')
  assert.equal(qualified({...p,result:'小批试航'}),false)
  assert.equal(changePolicy(g,'rail','care'),g)
  const before=structuredClone(g)
  const cash=g.cash
  const lot=investment(g,p,'lot')
  const withSpare=invest(g,'tide','lot')
  assert.equal(withSpare.cash,cash-lot.cost)
  assert.equal(invest(withSpare,'tide','lot'),withSpare)
  assert.equal(withSpare.products![0].stock,p.stock+lot.units)
  const plan=changePolicy(withSpare,'tide','care')
  assert.equal(policyForecast(plan,plan.products![0]).morale,-2)
  assert.equal(policyForecast(plan,plan.products![0]).cash,4)
  const help=post(plan,'cheng')
  assert.equal(policyForecast(help,help.products![0]).morale,0)
  assert.equal(policyForecast(help,help.products![0]).cash,5)
  const ready=investment(plan,plan.products![0],'upgrade')
  const v=invest(plan,'tide','upgrade')
  assert.equal(v.cash,plan.cash-ready.cost)
  assert.equal(waferInput(v),waferInput(g)+6)
  assert.equal(invest(v,'tide','upgrade'),v)
  assert.equal(ready.use,4)
  assert.equal(serviceIncome(v),5)
  assert.deepEqual(g,before)
  assert.equal(waferInput(g),waferInput(plan))
  assert.equal(projectAccounts(v).cash,forecastCash(v).amount)
  const after=week(roundTrip(v))
  assert.equal(after.products![0].visits,1)
  assert.equal(after.products![0].earned,5)
  assert.equal(after.products![0].stock,p.stock+lot.units-ready.use-1)
  assert.equal(after.products![0].result,p.result)
  const scheduled=schedule({...g,cash:44},{id:'produce'})
  assert.equal(scheduled.plan.length,1)
  assert.equal(investment(scheduled,p,'upgrade').reason,'为日程预留资金')
  assert.equal(invest(scheduled,'tide','upgrade'),scheduled)
  assert.equal(invest({...g,cash:0},'tide','lot').cash,0)
  assert.equal(invest(last,'tide','lot'),last)
  const delayed=read(nextWeek(reportWeek(until(read(start()),12),'order','rest')))
  const supplied=changePolicy(invest(delayed,'tide','lot'),'tide','supply')
  const item=supplied.products![0],q=policyForecast(supplied,item)
  assert.ok(item.orders>0)
  assert.equal(q.sold,Math.min(12,item.orders))
  assert.equal(forecastCash(supplied).service,q.cash)
  const report=reportWeek(supplied)
  const now=report.products![0]
  assert.equal(now.late,q.sold)
  assert.equal(now.earned,q.cash)
  assert.equal(now.stock,item.stock-q.sold)
  assert.equal(now.orders,item.orders-q.sold)
  assert.equal(lifetimeSales(report),report.shipped+item.shipped+now.late)
  assert.equal(report.shipped,0)
  assert.equal(weekShipments(report.reports.at(-1)!),q.sold)
  assert.equal(report.reports.reduce((s,r)=>s+weekShipments(r),0),lifetimeSales(report))
  const following=reportWeek(read(nextWeek(roundTrip(report))),'produce','rest')
  assert.equal(following.reports.reduce((s,r)=>s+weekShipments(r),0),lifetimeSales(following))
  const invalid=structuredClone(report)
  invalid.reports.at(-1)!.oldOrdersFilled=19
  assert.equal(parseLibrary(saved(invalid)),null)
  for(const wrong of [{line:'rail'},{policy:'none'},{rate:0},{stock:100000},{visits:4},{late:19},{result:'另一条航线'},{upgrade:7},{earned:99},{shipped:0},{route:'all'}])
    assert.equal(parseLibrary(saved({...report,products:[{...now,...wrong} as typeof now]})),null)
  for(const products of [[],[now,now]])assert.equal(parseLibrary(saved({...report,products})),null)
})
type Plan=[Action|ActionId,Action|ActionId]
function run(id:number){
  let g=read(start())
  const explore=(person:typeof people[number]):Action=>({id:'explore',person})
  const lightOrder:Featured[]=['shen','xia','xu','lin','chi']
  if(id===0)g=post(g,'chi')
  const wash=id===3||id===5
  const bridgeMiss=id===2||id===5
  const islandMiss=id===2||id===4||id===5
  const launch:Plan[]=[['design','layout'],['verify','design'],['layout','rest'],['review','rest'],
    [explore('shen'),explore('xia')],[explore('lin'),explore('xu')],['outing','pitch'],['consult','rest'],
    ['trim','produce'],['order','produce'],['consult','rest'],['order','produce']]
  for(let i=1;i<=32;i++){
    assert.equal(g.phase,'plan')
    assert.equal(g.week,i)
    if(id===0&&(i<=5||i>=13&&i<=17))g=read(spendNight(g,lightOrder[i<=5?i-1:i-13],i<=5?'after':'festival'))
    if(id===2&&i===13)g=changePolicy(g,'tide','care')
    let pair:Plan=['consult','rest']
    if(!wash&&i<=12)pair=launch[i-1]
    if(!bridgeMiss&&i>=13&&i<=22){
      if(i===13)pair=[survey('shen'),survey('xia')]
      else{
        if(i===14)g=read(solveClock(shiftClock(g,-clockOffset(g))))
        pair=propose(g).plan as Plan
      }
    }
    if(!islandMiss&&i>=23){
      if(i===23)g=invest(g,'rail','upgrade')
      g=sail(g,{kind:'reserve',value:i<27?45:0})
      for(const [k,s] of sites.entries()){
        if(station(g,s)||sailLock(g,{kind:'erect',id:s}))continue
        g=sail(g,{kind:'erect',id:s})
        g=sail(g,{kind:'tune',id:s,dial:{center:[4,10,7,5,9,8][k],width:[3,3,5,5,7,7][k] as 3|5|7,gain:[3,4,3,4,4,3][k] as 3|4}})
      }
      if(i===24){
        const without={...g,products:g.products!.map(p=>({...p,upgrade:undefined}))}
        assert.equal(coastForecast(g).clips,coastForecast(without).clips+3)
      }
      if(i===29)g=read(sail(g,{kind:'mystery'}))
      if(i<28)pair=['produce','order']
    }
    g=week(g,pair[0],pair[1])
    if(i<32)assert.equal(g.ending,'')
    if(i===12||i===22)assert.equal(g.history.filter(f=>f.art==='exhibit').length,0)
  }
  return g
}
test('all six company futures are reached by genuine decisions from a fresh start',()=>{
  for(const [i,row] of futures.entries()){
    const g=run(i)
    assert.equal(g.phase,'end')
    assert.equal(g.reports.length,32)
    assert.equal(g.reports.reduce((s,r)=>s+weekShipments(r),0),lifetimeSales(g))
    assert.equal(companyResult(g).title,row.title,JSON.stringify([i,g.products,g.ending,targetMet(g),g.flags]))
    assert.equal(g.history.filter(h=>h.art==='exhibit').length,5)
    assert.ok(g.history.some(h=>h.text===row.text))
    assert.equal(ticketInfo(g).balance.length,33)
    assert.ok(remember(emptyAlbum(),g).outcomes.includes(row.title))
    roundTrip(g)
    if(i===5){
      assert.equal(getProduct(g,'tide')?.result,'搁浅的样片')
      assert.equal(g.tapeWeek,13)
    }
  }
})
