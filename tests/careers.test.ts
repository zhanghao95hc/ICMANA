import {test} from 'node:test'
import assert from 'node:assert/strict'
import {staffIds} from '../src/model.ts'
import type {Career,Game,Staff} from '../src/model.ts'
import {nextWeek,projectAccounts,start} from '../src/engine.ts'
import {expert,basePay,projection,commuteGrant} from '../src/enterprise.ts'
import {manage,officeQuote} from '../src/management.ts'
import {enact,forecastCash,lotsReady,plannedEffect,payroll,retestLots,waferInput} from '../src/rules.ts'
import {nearTrainees,trainingFee} from '../src/careers.ts'
import {condition,currentFloor,refit} from '../src/workplace.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {investment} from '../src/serviceOrders.ts'
import {policyForecast} from '../src/service.ts'
import {build,desk,read,post,week,reportWeek} from './play.ts'

function prepare(id:Staff){
  const candidate=post(read(start()),id)
  const appoint={kind:'appoint',id,track:'expert'} as const
  assert.equal(manage(candidate,appoint),candidate)
  let g=candidate
  for(let i=1;i<=4;i++)g=week(g,i%2?'pitch':'consult','rest')
  assert.equal(g.company.team[id]!.experience,4)
  return g
}
const appoint=(g:Game,id:Staff,track:Career='expert')=>desk(g,{kind:'appoint',id,track})

test('all twelve appointments: salary, dialogue, career lock, mood discount and save boundaries',()=>{
  const scenes=new Set()
  for(const id of staffIds){
    const g=prepare(id)
    for(const track of ['expert','mentor'] as const){
      const d={kind:'appoint',id,track} as const
      const before=structuredClone(g)
      const quote=officeQuote(g,d)
      assert.deepEqual(g,before)
      const poor={...g,cash:0}
      assert.equal(manage(poor,d),poor)
      const h=manage(g,d)
      assert.equal(h.phase,'read')
      assert.equal(h.script[1].who,id)
      scenes.add(h.script[1].text)
      const file=serialize({...fresh(),auto:saveTurn(h,saveTurn(g))})
      const slot=parseLibrary(file)?.auto
      assert.ok(slot)
      assert.ok(!slot.weekStart!.company.appointments)
      const n=read(slot.game)
      assert.equal(expert(n,id),track==='expert')
      assert.equal(n.cash,quote.balance)
      assert.equal(n.company.spent,g.company.spent+1)
      assert.equal(payroll(n),quote.next)
      assert.equal(quote.net,forecastCash(n).amount)
      assert.equal(quote.net,projectAccounts(n).cash)
      assert.equal(basePay(n,id),basePay(g,id)+1)
      assert.equal(manage(n,{...d,track:track==='expert'?'mentor':'expert'}),n)
      const bad=structuredClone(n)
      bad.company.appointments![id]!.week=6
      assert.equal(isGame(bad as unknown),false)
      bad.company.appointments![id]!.week=4
      assert.equal(isGame(bad as unknown),false)
      const m=structuredClone(before)
      m.company.workplace!.mood[id]=79
      const fee=trainingFee(m,id,track)
      m.company.workplace!.mood[id]=80
      assert.equal(trainingFee(m,id,track),fee-8)
    }
  }
  assert.equal(scenes.size,12)
})

test('specialties affect production, recover only real rejects, outreach and recurring costs',()=>{
  for(const id of staffIds){
    const b=prepare(id),g=appoint(b,id)
    const stock=(g:Game)=>plannedEffect(g,{id:'produce'})
    switch(id){
      case 'chi':{
        for(const rate of [61,89,99]){
          g.yield=b.yield=rate
          const loss=waferInput(b)-lotsReady(b)
          assert.equal(stock(g).stock,lotsReady(b)+Math.min(loss,6))
          const sample=structuredClone(g)
          const recovered=enact(sample,{id:'produce'}).stock!
          const rows=retestLots(sample)
          assert.ok(rows.every(n=>n>0&&n<=12))
          assert.ok(recovered+(rows[0]??0)<=waferInput(sample))
          if(rate===99)assert.equal(rows.length,0)
        }
        break
      }
      case 'gao':
        assert.equal(waferInput(g)-waferInput(b),14)
        assert.equal(plannedEffect(g,{id:'review'}).verify!-plannedEffect(b,{id:'review'}).verify!,5)
        break
      case 'tao':
        assert.equal(projection(g,'release','xu').leads-projection(b,'release','xu').leads,12)
        break
      case 'su':
        assert.equal(commuteGrant(g),1)
        assert.equal(payroll(g),payroll(b))
        assert.equal(commuteGrant(post(week(build(g,'annex')),'cheng')),2)
        break
      case 'du':
      case 'cheng':{
        const item={line:'tide',rate:82,stock:7,orders:10,route:'harbor',shipped:90,policy:'care',result:'灯火入港',late:0,earned:0,visits:0} as const
        if(id==='du'){
          assert.equal(stock(g).cash!-stock(b).cash!,6)
          assert.equal(investment(b,item,'lot').cost-investment(g,item,'lot').cost,4)
        }else{
          assert.equal(plannedEffect(g,{id:'order'}).orders!-plannedEffect(b,{id:'order'}).orders!,12)
          assert.equal(policyForecast(g,item).cash-policyForecast(b,item).cash,3)
        }
      }
    }
  }
})

test('mentorship follows the seat, cannot cross offices and resumes on rehire',()=>{
  const b=prepare('du')
  let g=appoint(b,'du','mentor')
  const nearby=nearTrainees(g,'du')
  assert.ok(nearby.length)
  const room=currentFloor(g.company)
  const peer=condition(g.company,'du').coworkers.find(x=>x.range<=3)!.other
  const trained=condition(g.company,peer),base=condition(b.company,peer)
  assert.equal(trained.focus,Math.min(base.focus+12,100))
  assert.equal(trained.comfort,Math.min(base.comfort+5,100))
  const mentor=room.items.find(p=>p.owner==='du')!
  const distant=refit(room,{...mentor,x:9,y:7})
  assert.ok(!condition(g.company,peer,distant).reasons.some(m=>m.name.includes('带教')))
  g=build(g,'branch')
  g=post(g,'du','river')
  assert.equal(nearTrainees(g,'du').length,0)
  assert.ok(!condition(g.company,peer).reasons.some(m=>m.name.includes('带教')))
  const r=reportWeek(g)
  assert.ok(isGame(r))
  g=read(nextWeek(r))
  const q=officeQuote(g,{kind:'release',id:'du'})
  assert.equal(q.price,basePay(g,'du')*2)
  g=desk(g,{kind:'release',id:'du'})
  assert.ok(isGame(g))
  g=post(week(g),'du')
  assert.equal(g.company.appointments?.du?.track,'mentor')
  assert.ok(nearTrainees(g,'du').length)
  assert.ok(!expert(g,'du'))
})
