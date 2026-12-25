import { test } from 'node:test'
import assert from 'node:assert/strict'
import {bridgeSample} from './checkpoints.ts'
import { start, schedule } from '../src/engine.ts'
import { has, newCompany, people } from '../src/model.ts'
import type { Game, Staff, Town } from '../src/model.ts'
import { chats, chatFlag, chatStatus, conversations, listen } from '../src/neighbours.ts'
import { condition, cost, currentFloor, deskFor, desks, entrance, fitOut, layoutProblem, moveIn, nextId, obstruction, occupied, preset, rapport, refit, relation, resetRoom, routeTo, same, shape, stateOf, storage, teamAt, coord, tiles, workplace } from '../src/workplace.ts'
import type { Floor, Kind, Piece } from '../src/workplace.ts'
import { conversation, Workday, pose } from '../src/walk.ts'
import { build, desk, post, read, week } from './play.ts'
import { manage, officeQuote, viewRoom } from '../src/management.ts'
import { forecastCash, plannedEffect, preview } from '../src/rules.ts'
import { fresh, isGame, parseLibrary, serialize } from '../src/storage.ts'
import { iso, tileAt } from '../src/isometric.ts'

const first=()=>read(start())
const fur=(f:Floor,kind:Kind,x:number,y:number,dir=0):Piece=>({kind,x,y,dir,id:nextId(f)})
const add=(f:Floor,kind:Kind,x:number,y:number,dir=0)=>refit(f,fur(f,kind,x,y,dir))
const remove=(f:Floor,id:number)=>({...f,items:f.items.filter(i=>i.id!==id)})
const place=(g:Game,f:Floor)=>{
  const n=fitOut(g,f)
  assert.notEqual(n,g)
  assert.ok(isGame(n))
  return n
}
test('all floor cells project into the expected isometric tile, including annex and river extensions',()=>{
  for(const town of ['bay','river'] as const)for(const large of [false,true]){
    const c=newCompany()
    if(large)c.built=['branch','annex','workshop']
    const f=preset(c,town),size=shape(c,town)
    assert.equal(obstruction(c,town,f),'')
    assert.equal(desks(f).length,town==='river'?large?3:2:large?7:5)
    for(let x=0;x<size.w;x++)for(let y=0;y<size.h;y++){
      assert.deepEqual(tileAt(...iso(x,y)),{x,y})
      assert.deepEqual(tileAt(...iso(x+.49,y-.48)),{x,y})
    }
    for(const p of desks(f)){
      const route=routeTo(size,occupied(f),entrance(town),p)
      assert.ok(route.length>1)
      assert.ok(same(route.at(-1)!,p))
      assert.ok(route.slice(0,-1).every(v=>!occupied(f).has(coord(v))))
    }
  }
})
test('solid footprints, rotation, doorway, seat access, floor coverings, private seats and dedicated inventory',()=>{
  const g=first(),c=g.company,f=currentFloor(c)
  for(const trial of [add(f,'plant',0,5),add(f,'sofa',9,7),add(f,'plant',2,1),add(f,'plant',2,2),add(f,'plant',-1,3),add(f,'rug',2,1)]){
    assert.ok(obstruction(c,'bay',trial))
    assert.equal(fitOut(g,trial),g)
  }
  const blocked=add(add(add(f,'partition',1,1),'plant',3,1),'lamp',2,0)
  assert.match(obstruction(c,'bay',blocked),/挡住|走道/)
  const current=deskFor(f,'shen')!
  assert.ok(layoutProblem(c,'bay',remove(f,current.id)))
  const rotated=refit(f,{...current,dir:2})
  assert.equal(layoutProblem(c,'bay',rotated),'')
  assert.deepEqual(tiles(deskFor(rotated,'shen')!)[1],{x:1,y:1})
  assert.match(obstruction(c,'bay',add(rotated,'lamp',3,1)),/走道/)
  const paid=place(g,add(rotated,'lamp',3,2))
  assert.equal(paid.cash,g.cash-3)
  assert.equal(paid.company.spent,0)
  const room=currentFloor(paid.company)
  const moved=refit(room,{...room.items.at(-1)!,x:1,y:4,tint:2})
  assert.equal(cost(moved),0)
  const inc=place(paid,moved)
  assert.equal(inc.cash,paid.cash)
  const stored=place(inc,remove(moved,moved.items.at(-1)!.id))
  const next=currentFloor(stored.company)
  assert.equal(storage(next,'lamp'),1)
  const recovered=place(stored,add(next,'lamp',1,4))
  assert.equal(recovered.cash,paid.cash)
  assert.equal(fitOut({...g,cash:1},add(f,'coffee',4,4)).cash,1)
  assert.equal(obstruction(c,'bay',add(add(f,'rug',3,1),'lamp',3,1)),'')
})
test('putting an empty desk into storage blocks hires until a real desk is restored. No free extra desk can be made',()=>{
  const g=first(),f=currentFloor(g.company),empty=desks(f).find(p=>!p.owner)!
  const absent=place(g,remove(f,empty.id))
  const d={kind:'post' as const,id:'chi' as const,town:'bay' as const}
  assert.equal(officeQuote(absent,d).reason,'请在装修中放回空工位')
  assert.equal(manage(absent,d),absent)
  assert.equal(officeQuote(place(absent,f),d).reason,'')
  assert.equal(fitOut(g,add(f,'desk',3,1)),g)
})
test('workplace choices change immediate output, weekly mood and later productivity; identical plants do not stack',()=>{
  const g=first(),f=currentFloor(g.company)
  const lit=place(g,add(f,'lamp',1,1)),loud=place(g,add(f,'coffee',1,1))
  const a=condition(lit.company,'shen'),b=condition(loud.company,'shen')
  assert.equal(a.focus-b.focus,24)
  assert.equal(a.bonus,3)
  assert.equal(plannedEffect(lit,{id:'design'}).design,plannedEffect(g,{id:'design'}).design!+3)
  assert.equal(preview(schedule(lit,{id:'design'})).design,g.design+34)
  const plant=add(f,'plant',1,4)
  const happy=place(g,plant)
  assert.ok(condition(happy.company,'lin').comfort>condition(g.company,'lin').comfort)
  assert.equal(condition(g.company,'lin',plant).comfort,condition(g.company,'lin',add(plant,'flowers',2,5)).comfort)
  const cycle=(g:Game)=>week(g,'design','layout')
  const yes=cycle(happy),no=cycle(g)
  assert.equal(stateOf(yes.company,'lin')-stateOf(no.company,'lin'),4)
  assert.equal(yes.morale,no.morale+1)
  assert.ok(condition(yes.company,'lin').focus>condition(no.company,'lin').focus)
  assert.ok(yes.reports[0].entries.some(t=>t.includes('工位反馈')))
  assert.equal(currentFloor(g.company).items.length,f.items.length)
})
test('moving a specialist into a productive workstation changes the quoted Friday account and the real settlement equally',()=>{
  const g=post(first(),'gao')
  let f=currentFloor(g.company)
  const bad=add(add(add(f,'lamp',4,5),'bench',6,5),'partition',5,4)
  assert.match(obstruction(g.company,'bay',bad),/高谨/)
  f=add(add(add(f,'lamp',4,5),'bench',6,5),'partition',4,4)
  const next=place(g,f),bonus=condition(next.company,'gao').bonus
  assert.ok(bonus>0)
  assert.equal(forecastCash(next).focus,bonus)
  const a=week(next),b=week(g)
  assert.equal((a.cash-next.cash)-(b.cash-g.cash),bonus)
  assert.ok(a.reports[0].entries.some(t=>t.includes('专员工位产出')))
})
test('seat swaps change both participants, a divider limits a nearby pair and mismatched neighbours can lose rapport',()=>{
  const g=first(),c=g.company,f=currentFloor(c)
  const shifted=moveIn(f,'xu',deskFor(f,'lin')!.id)
  assert.equal(deskFor(shifted,'lin')?.id,deskFor(f,'xu')?.id)
  assert.equal(relation(c,'shen','lin',f).shift,5)
  assert.equal(relation(c,'shen','lin',shifted).shift,0)
  const barrier=add(f,'partition',2,3)
  assert.equal(relation(c,'shen','lin',barrier).shift,1)
  const conflict=refit(f,{...deskFor(f,'xu')!,x:3,y:1,dir:0})
  const seated=place(g,conflict)
  assert.equal(relation(c,'shen','xu',conflict).shift,-3)
  assert.equal(rapport(week(seated).company,'shen','xu'),17)
  assert.equal(rapport(week(place(g,barrier)).company,'shen','lin'),21)
  assert.equal(rapport(week(g).company,'shen','lin'),25)
  const reserve=moveIn(f,'lin',desks(f).find(p=>!p.owner)!.id)
  assert.equal(desks(reserve).find(p=>!p.owner)?.id,deskFor(f,'lin')?.id)
})
test('an actual workweek relationship unlocks an optional one-time chat without time cost, duplicated rewards or accidental dates',()=>{
  let g=first()
  assert.equal(listen(g,0),g)
  for(let i=0;i<3;i++)g=week(g,'consult','rest')
  assert.equal(rapport(g.company,'shen','lin'),35)
  assert.ok(conversations(g,'shen').includes(0))
  const n=read(listen(g,0),{pick:1})
  assert.equal(n.company.brand,g.company.brand+5)
  assert.equal(n.week,g.week);assert.equal(n.company.spent,g.company.spent)
  assert.ok(has(n,chatFlag(0)))
  assert.equal(listen(n,0),n)
  assert.equal(n.meetings.shen,0);assert.equal(n.partner,null)
  for(let i=0;i<5;i++)g=week(g,'consult','rest')
  assert.equal(g.company.workplace?.memories.filter(k=>k==='lin.shen').length,1)
  assert.ok(g.reports.flatMap(r=>r.entries).some(t=>t.includes('首次默契合作')))
})
test('all authored coworker stories can be earned by recruiting and arranging seats with normal costs',()=>{
  for(let i=0;i<chats.length;i++){
    const {a,b}=chats[i]
    let g=first()
    const recruits=[a,b].filter(id=>!people.some(k=>k===id)) as Staff[]
    if(recruits.length===2)g=build(g,'annex')
    for(const staff of recruits){
      if(g.company.spent>=2)g=week(g,'consult','rest')
      g=post(g,staff)
    }
    let f=currentFloor(g.company)
    f=moveIn(f,a,1);f=moveIn(f,b,4)
    g=place(g,f)
    for(let j=0;j<5&&chatStatus(g,i);j++)g=week(g,'consult','rest')
    assert.equal(chatStatus(g,i),'',chats[i].title)
    for(const pick of [0,1])assert.ok(has(read(listen(g,i),{pick}),chatFlag(i)))
  }
})
test('both leases keep custom furniture and ownership through transfer, expansion, reduction and save reload',()=>{
  let g=read(bridgeSample())
  g=place(g,{...add(currentFloor(g.company),'lamp',1,1),wall:'peach'})
  g=build(g,'annex')
  assert.equal(currentFloor(g.company).wall,'peach')
  assert.ok(currentFloor(g.company).items.some(p=>p.kind==='lamp'&&p.x===1&&p.y===1))
  g=build(g,'branch')
  g=post(g,'su','river')
  g=place(g,{...currentFloor(g.company),material:'walnut'})
  g=week(g,'consult','rest')
  g=post(g,'su','bay')
  assert.equal(currentFloor(g.company).wall,'peach')
  assert.equal(currentFloor(g.company,'river').material,'walnut')
  assert.ok(deskFor(currentFloor(g.company),'su'))
  assert.equal(deskFor(currentFloor(g.company,'river'),'su'),undefined)
  g=desk(g,{kind:'leave',id:'annex'})
  assert.equal(storage(currentFloor(g.company),'lamp'),1)
  const old=g
  g=viewRoom(g,'branch')
  assert.equal(g.company.spent,old.company.spent)
  assert.equal(currentFloor(g.company).material,'walnut')
  const lib=fresh()
  lib.auto={at:123,game:g}
  lib.manual[1]={at:124,game:viewRoom(g,'office')}
  lib.settings.edition='original'
  assert.deepEqual(parseLibrary(serialize(lib)),lib)
  const restored=resetRoom(g.company,'bay',currentFloor(g.company,'bay'))
  assert.equal(restored.owned.lamp,2)
})

test('both fully occupied rooms avoid desks, fixtures and peers while every worker returns to their own chair',()=>{
  for(const town of ['bay','river'] as Town[]){
    const c=newCompany()
    c.built=['branch','annex','workshop']
    for(const id of ['cheng','gao','su'] as const)c.team[id]={town,joined:1,experience:0}
    const f=preset(c,town),sim=new Workday(c,town,f)
    const poses=new Set<number>()
    const trips=new Map(sim.staff.map(a=>[a.id,0]))
    const lines=new Set<string>()
    let conflicts=0
    assert.equal(teamAt(c,town).length,sim.staff.length)
    for(let i=0;i<4800;i++){
      const atDesk=sim.staff.map(w=>w.seat)
      sim.tick(.1)
      const seen=new Set<number>()
      for(const [j,w] of sim.staff.entries()){
        assert.ok(w.dir>=0&&w.dir<=3)
        poses.add(pose(w))
        if(!atDesk[j]&&w.seat)trips.set(w.id,trips.get(w.id)!+1)
        const speech=conversation(w)
        if(speech){
          assert.ok(speech.speaker===w.peer||speech.speaker===w.id)
          assert.ok(sim.staff.some(p=>p.id===w.peer&&p.seat))
          lines.add(speech.speaker===w.id?'visit':'reply')
        }
        if(w.seat)assert.ok(same(w.current,w.desk))
        assert.ok(same(w.current,w.desk)||!sim.solid.has(coord(w.current)))
        const pos=coord(w.current)
        if(seen.has(pos))conflicts++
        seen.add(pos)
        if(w.path.length){
          const next=coord(w.path[0])
          assert.ok(!seen.has(next))
          seen.add(next)
        }
      }
    }
    assert.equal(conflicts,0)
    assert.deepEqual(lines,new Set(['visit','reply']))
    assert.ok([...trips.values()].every(n=>n>=8))
    assert.ok(sim.staff.every(a=>a.turn>8&&a.walk>100))
    assert.deepEqual([...poses].sort(),[0,1,2,3,4,5,6,7,8])
    assert.equal(c.workplace,undefined)
    assert.equal(c.spent,0)
  }
})
test('corrupt layouts are refused without mutating the original library',()=>{
  const g=first()
  g.company.workplace=workplace(g.company)
  const firstDesk=(g:Game)=>g.company.workplace!.floors.bay.items[0]
  const bad:((g:Game)=>void)[]=[
    g=>{firstDesk(g).x=999},g=>{firstDesk(g).dir=-2},g=>{firstDesk(g).owner='lin'},
    g=>{firstDesk(g).id=2},g=>{firstDesk(g).x=0;firstDesk(g).y=5},
    g=>{g.company.workplace!.floors.bay.owned.desk=20},
    g=>{g.company.workplace!.ties['lin.shen']=101},
    g=>{g.company.workplace!.mood.su=-1},
    g=>{g.company.workplace!.floors.bay.items[6].kind='desk'}
  ]
  const lib=fresh();lib.auto={at:0,game:g}
  for(const change of bad){
    const copy=structuredClone(lib)
    change(copy.auto!.game)
    assert.equal(parseLibrary(serialize(copy)),null)
    assert.ok(isGame(g))
  }
})


test('the desk selected before recruitment and transfers is used by the quote, payroll and saved office',()=>{
  const g=build(first(),'annex')
  const floor=currentFloor(g.company)
  const vacancies=desks(floor).filter(p=>!p.owner)
  assert.equal(vacancies.length,3)
  const offer={kind:'post',id:'chi',town:'bay',desk:vacancies[2].id} as const
  for(const invalid of [0,986,desks(floor)[0].id,floor.items.find(p=>p.kind==='shelf')!.id]){
    assert.equal(manage(g,{...offer,desk:invalid}),g)
  }
  const quote=officeQuote(g,offer)
  const accepted=desk(g,offer)
  assert.equal(quote.reason,'')
  assert.equal(quote.seat?.seat?.id,offer.desk)
  assert.equal(quote.net,forecastCash(accepted).amount)
  assert.deepEqual(condition(accepted.company,'chi'),quote.seat)
  assert.equal(desks(floor).filter(p=>!p.owner).length,3)
  assert.equal(manage(accepted,{...offer,id:'tao'}),accepted)
  const moved=desk(build(week(week(accepted)),'branch'),{...offer,town:'river',desk:2})
  assert.equal(deskFor(currentFloor(moved.company),'chi')?.id,2)
  assert.equal(deskFor(currentFloor(moved.company,'bay'),'chi'),undefined)
  assert.equal(moved.company.team.chi?.experience,2)
})


test('facility furnishings are real, local, unique and recoverable after moves, closing and rebuilding',()=>{
  let g=build(build(first(),'garden'),'studio')
  const check=(kind:Kind,town:Town='bay',placed=1)=>{
    const f=currentFloor(g.company,town)
    assert.equal(f.owned[kind],1)
    assert.equal(f.items.filter(p=>p.kind===kind).length,placed)
    assert.equal(storage(f,kind),1-placed)
    assert.equal(layoutProblem(g.company,town,f),'')
  }
  check('herbs');check('camera')
  const f=currentFloor(g.company)
  assert.equal(fitOut(g,add(f,'herbs',4,4)),g)
  const position=f.items.find(p=>p.kind==='camera')!
  const n=place(g,remove(f,position.id))
  g=desk(week(n),{kind:'leave',id:'studio'})
  check('camera','bay',0)
  g=build(g,'studio')
  check('camera','bay',0)
  g=build(build(week(g),'annex'),'chamber')
  check('oven')
  g=build(build(build(week(g,'consult'),'branch'),'fieldlab'),'loft')
  check('signal','river');check('rocker','river')
  assert.equal(currentFloor(g.company,'bay').owned.signal,undefined)
  assert.equal(currentFloor(g.company,'river').owned.camera,undefined)
  const base=first()
  g=build(place(base,add(currentFloor(base.company),'lamp',6,7)),'studio')
  check('camera','bay',0)
  assert.ok(currentFloor(g.company).items.some(p=>p.kind==='lamp'&&same(p,{x:6,y:7})))
})


test('successive furnishing receipts are totalled by office without paying for the same inventory again',()=>{
  const start=first()
  let g=place(start,add(currentFloor(start.company),'lamp',1,1))
  g=place(g,add(currentFloor(g.company),'plant',1,4))
  assert.equal(g.cash,start.cash-5)
  assert.deepEqual(g.entries,['总部添置家具　支出 5 万'])
  const f=currentFloor(g.company)
  g=place(g,remove(f,f.items.at(-1)!.id))
  g=place(g,add(currentFloor(g.company),'plant',2,5))
  assert.equal(g.cash,start.cash-5)
  const n=week(g)
  assert.deepEqual(n.reports[0].entries.filter(s=>s.includes('添置家具')),['总部添置家具　支出 5 万'])
})

