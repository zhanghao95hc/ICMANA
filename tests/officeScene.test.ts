import assert from 'node:assert/strict'
import { test } from 'node:test'
import { propose } from '../src/advisor.ts'
import { stages, vignettes } from '../src/breakroom.ts'
import { timeOfDay } from '../src/cityscape.ts'
import { answerNote, connectedPage, echoAt, noteFor, pageAt, pageKey } from '../src/daybook.ts'
import { start, schedule } from '../src/engine.ts'
import { newCompany } from '../src/model.ts'
import type { Game, Town } from '../src/model.ts'
import { officeSignals, shiftFor } from '../src/officeSignals.ts'
import { currentTask, activityRank, aside, exchange } from '../src/officeShift.ts'
import type { Shift } from '../src/officeShift.ts'
import { officeTime, milestoneClock } from '../src/officeTime.ts'
import { nextSky } from '../src/officeWeather.ts'
import { fresh, isGame, parseLibrary, saveTurn, serialize } from '../src/storage.ts'
import { currentFloor, coord, preset, same } from '../src/workplace.ts'
import { Workday, conversation } from '../src/walk.ts'
import { read, week } from './play.ts'

const react=(g:Game,option:number)=>answerNote(g,pageKey(g,pageAt(g)!),option)

test('开业八个选择在联测周使用已有名额，跳过就不补写，不能读出另一个选择的后续',()=>{
  const links=new Set<string>()
  for(const seed of [0,2,3,5])for(const option of [0,1,2]){
    const first=read(start(false,seed))
    let g=react(first,option),count=0
    assert.equal(!!officeSignals(g,0).keepsake,option<2)
    const pages=new Set<string>()
    for(;g.week<=32;){
      const current=pageAt(g)
      if(current){
        const n=noteFor(current)
        assert.ok(!pages.has(n.id))
        pages.add(n.id)
        if(n.follows){
          count++
          assert.ok(g.week>=25&&g.week<=30)
          assert.equal(n.follows.id,pageAt(first)!.id)
          assert.equal(n.follows.option,option)
          const source=connectedPage(g,current)!
          assert.equal(source.week,1)
          assert.equal(connectedPage(g,source),current)
          const bad=structuredClone(g)
          pageAt(bad)!.id=vignettes.find(x=>x.follows?.id===source.id&&x.follows.option!==option)!.id
          assert.equal(isGame(bad),false)
          links.add(n.id)
          const answered=react(g,option)
          assert.ok(officeSignals(answered,0).keepsake?.paired)
          assert.equal(echoAt(answered,g.week+2),undefined)
          g=answered
        }
      }
      if(g.week===32)break
      g=week(g,...propose(g).plan)
    }
    assert.equal(count,Number(option<2))
    assert.equal(pages.size,21)
    assert.ok(parseLibrary(serialize({...fresh(),auto:saveTurn(g)})))
  }
  assert.equal(links.size,8)
})

test('墙屏、白板的三条进度来自在制项目，切换光照不修改真实周次，排期推进表针',()=>{
  let g=read(start(false,0))
  const clocks=new Set<string>(),skies=new Set<number>(),screens=new Set<string>()
  const initial=officeTime(g,0)
  assert.equal(officeTime(schedule(g,{id:'design'}),0).minute,initial.minute+15)
  for(const withFair of [false,true]){
    const cycle=[0]
    for(let k=0;k<(withFair?7:6);k++)cycle.push(nextSky(cycle.at(-1)!,withFair))
    assert.deepEqual(cycle,withFair?[0,1,2,3,4,5,6,0]:[0,1,2,3,5,6,0])
  }
  for(;;){
    const original=JSON.stringify(g)
    const sky=timeOfDay(g.week),s=officeSignals(g,sky)
    clocks.add(milestoneClock(g).label);skies.add(sky);screens.add(s.project)
    assert.equal(s.progress.length,3)
    assert.ok(s.progress.every(n=>n>=0&&n<=1))
    if(s.project==='coast')assert.deepEqual(s.power,g.isles!.stations.map(i=>i.power))
    if(s.project==='mask')assert.deepEqual(s.progress,[1,1,1])
    if([8,12,22,32].includes(g.week))assert.equal(milestoneClock(g).left,0)
    for(const n of [0,1,2,3,4,5,6])assert.deepEqual(officeSignals(g,n).progress,s.progress)
    assert.equal(JSON.stringify(g),original)
    if(g.week===32)break
    g=week(g,...propose(g).plan)
  }
  assert.deepEqual([...screens],['design','mask','lot','rail','coast'])
  assert.deepEqual([...clocks],['流片','交付','验收','过境'])
  assert.deepEqual([...skies].sort(),[0,1,2,3,5,6])
})

test('对话前后保留正在走的路线，切换天气只改变相应的台词与设备动作',()=>{
  const g=read(start(false,0))
  const room=currentFloor(g.company),shift=shiftFor(g,0)
  assert.equal(shift.note?.by,'shen')
  assert.equal(activityRank(shift,'shen','bench',0)>0,true)
  assert.equal(activityRank(shift,'shen','bench',1),0)
  const sim=new Workday(g.company,'bay',room,shift)
  const shen=sim.staff.find(w=>w.id==='shen')!
  assert.match(aside(shift,'shen',0,0),/耳朵/)
  for(let i=0;i<90;i++)sim.tick(1/60)
  assert.ok(shen.trip&&shen.path.length)
  const old=structuredClone(shen)
  const next=react(g,0)
  const rain=shiftFor(next,3)
  sim.update(next.company,rain)
  assert.deepEqual(sim.greeting(),{speaker:'shen',text:'汽笛也录进去了。',until:sim.time+3.8})
  assert.equal(new Workday(next.company,'bay',room,rain).greeting(),undefined)
  assert.equal(officeSignals(next,3).bell,undefined)
  assert.equal(shen.activity,old.activity)
  assert.deepEqual(shen.pos,old.pos)
  assert.deepEqual(shen.trip,old.trip)
  assert.match(aside(rain,'shen',0,1),/留着/)
  assert.match(exchange(rain,0)![0],/伞/)
  assert.notDeepEqual(exchange(rain,0),exchange(shift,0))
  const snapshot=JSON.stringify(next)
  for(let i=0;i<480;i++)sim.tick(.06)
  assert.equal(JSON.stringify(next),snapshot)
  sim.update(next.company,shiftFor(next,2))
  assert.equal(sim.greeting(),undefined)
  sim.update(g.company,shift)
  const other=react(g,1)
  sim.update(other.company,shiftFor(other,2))
  assert.equal(sim.greeting()?.text,'别剪，我喜欢头一遍。')
  sim.update(g.company,shift)
  assert.equal(sim.greeting(),undefined)
})

test('两座满员办公室经过全部九种阶段。员工到设备前再操作，往返时不穿桌、不叠格',()=>{
  const uses=new Set<string>(),lines=new Set<string>()
  for(const town of ['bay','river'] as Town[]){
    const c=newCompany()
    c.built=['branch','annex','workshop']
    for(const id of ['cheng','gao','su'] as const)c.team[id]={town,joined:1,experience:0}
    const f=preset(c,town)
    let n=0
    for(const stage of Object.keys(stages) as Shift['stage'][]){
      const shift={week:++n,stage,scene:n%7,town}
      const sim=new Workday(c,town,f,shift)
      const returned=new Set<string>()
      for(const a of sim.staff)assert.equal(a.activity,currentTask(shift,a.id))
      for(let i=0;i<1800;i++){
        sim.tick(.0625)
        const cells=new Set<number>()
        for(const a of sim.staff){
          if(a.seat&&a.visits)returned.add(a.id)
          if(a.fixture&&!a.path.length){
            assert.equal(a.activity,a.rest)
            assert.ok(a.trip&&sim.time>=a.trip.arrive&&sim.time<a.trip.leave)
            uses.add(a.fixture.kind)
          }
          const chat=conversation(a,shift)
          if(chat)lines.add(chat.text)
          for(const p of [a.current,a.path[0]]){
            if(!p)continue
            const tile=coord(p)
            assert.ok(!cells.has(tile),town+'/'+stage+'/'+i+'/'+a.id)
            cells.add(tile)
            assert.ok(same(p,a.desk)||!sim.solid.has(tile))
          }
        }
      }
      assert.equal(returned.size,sim.staff.length)
    }
  }
  assert.ok(uses.size>=9)
  assert.ok(lines.size>=8)
})
