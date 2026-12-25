import {test} from 'node:test'
import assert from 'node:assert/strict'
import {advance, start, nextWeek, playWeek, schedule, cancel, circuit} from '../src/engine.ts'
import {actions, people, has, makeArt, moments, cast, epilogueTitle, numeric} from '../src/model.ts'
import type {Action, ActionId, Game, Person, Choice} from '../src/model.ts'
import {enact, flag, limited, preview, reason, retestLots, goal, tapeCost} from '../src/rules.ts'
import {isGame} from '../src/storage.ts'
import {capture, sample, ticks} from '../src/scope.ts'
import {budgetAdvice, verdicts} from '../src/story.ts'
import {allVerdicts} from '../src/sequel.ts'
import {investigate} from '../src/adventure.ts'

type Picker=(options:Choice[],g:Game)=>number
function resolve(g:Game,pick:Picker){
  for(let i=0;i<150&&g.phase==='read';i++){
    const c=g.script[0].options
    const next=advance(g,c?pick(c,g):undefined)
    assert.notEqual(next,g,'Invalid storyline choice')
    g=next
  }
  assert.notEqual(g.phase,'read')
  assert.ok(isGame(g))
  return g
}
const field=(person:Person):Action=>({id:'explore',person})
const invite=(person:Person):Action=>({id:'visit',person})
function week(g:Game,steps:(ActionId|Action)[],choose:Picker){
  assert.equal(g.phase,'plan')
  for(const step of steps){
    const a:Action=typeof step==='string'?{id:step}:step
    assert.equal(reason(g,a),'','w'+g.week+' '+a.id+': '+reason(g,a))
    g=schedule(g,a)
  }
  assert.equal(g.plan.length,2)
  const report=resolve(playWeek(g),choose)
  assert.equal(report.phase,'report')
  assert.equal(report.reports.length,report.week)
  const r=report.reports.at(-1)!
  for(const stat of numeric){
    assert.equal(report[stat],r.after[stat])
    assert.ok(Number.isSafeInteger(report[stat]))
  }
  if(g.week===13||g.week===23){
    const last=g.reports.at(-1)!.after
    for(const k of ['cash','rep','morale','design','layout','verify'] as const)assert.equal(r.before[k],last[k])
    assert.equal(r.before.stock,g.week===23?24:0)
    assert.equal(r.before.shipped,0)
  }else if(g.week>1)assert.deepEqual(r.before,g.reports.at(-1)!.after)
  return resolve(nextWeek(report),choose)
}
const rest=['rest','rest'] as const
function run(steps:Record<number,(Action|ActionId)[]>,choose:Picker){
  let g=resolve(start(),choose)
  while(g.phase!=='end')g=week(g,steps[g.week]||[...rest],choose)
  assert.ok(g.ending)
  return g
}
const normal:Picker=options=>Math.max(0,options.findIndex(o=>o.effect?.flag==='fix'))
const ocean:Picker=options=>Math.max(0,options.findIndex(o=>o.effect?.route==='ocean'))
const tape:Record<number,ActionId[]>={1:['design','layout'],2:['verify','design'],3:['layout','rest'],4:['review','rest']}
const supply:Record<number,ActionId[]>={...tape,9:['trim','produce'],10:['order','produce']}
test('each of eight business endings can be reached from an unmodified opening',()=>{
  const scenarios:Record<string,Game>={
    '搁浅的样片':run({},normal),
    '另一条航线':run({11:['design','layout']},normal),
    '留在实验室':run(tape,normal),
    '小批试航':run({...tape,9:['rest','produce']},normal),
    '灯火入港':run(supply,normal),
    '驶向远海':run(supply,ocean),
    '听见潮汐':run({...supply,5:[field('shen'),field('xia')],6:[field('lin'),field('xu')],7:['outing','pitch']},normal),
    '散场之后':run({1:['hire','license'],2:['review','outing'],3:['review','outing'],4:['review','outing'],5:['outing','rest'],6:['outing','rest'],7:['outing','rest']},
      (options,g)=>options.some(c=>c.effect?.flag==='closed')?1:[2,6].includes(g.week)?1:0)
  }
  assert.deepEqual(Object.keys(scenarios).sort(),Object.keys(verdicts).sort())
  for(const [outcome,g] of Object.entries(scenarios)){
    assert.equal(g.company.initialEnding??g.ending,outcome)
    assert.equal(g.phase,'end')
    assert.ok(isGame(g))
  }
})
test('each of four partners remembers the chosen fourth date a year later',()=>{
  for(const id of people){
    const stories=[0,1].map(n=>{
      const choose:Picker=(options,game)=>options.some(c=>c.effect?.flag?.includes('-memory-'))?n:normal(options,game)
      const g=run({...supply,3:['layout',invite(id)],4:['review',invite(id)],7:['outing','pitch'],8:['rest',invite(id)],11:[invite(id),'rest']},choose)
      assert.equal(g.partner,id)
      assert.equal(g.meetings[id],4)
      assert.ok(has(g,id+'-memory-'+n))
      assert.ok(g.history.filter(f=>f.art===makeArt(id,'together')).length>=8)
      assert.equal(cast[id].cuts.length,moments.length)
      assert.equal(epilogueTitle(id),cast[id].cuts.at(-1))
      return g.history.filter(f=>f.art===makeArt(id,'end')).map(f=>f.text)
    })
    assert.notDeepEqual(stories[0],stories[1])
  }
})
test('the four evidence channels agree on the 32-second pulse before and after a repair',()=>{
  const mode={load:false,separate:false,reworked:false}
  for(const t of ticks){
    const v=sample(t,mode)
    assert.ok(v.led&&v.voltage>.65)
    assert.equal(sample(t-1,mode).led,false)
    assert.equal(sample(t+1,mode).led,false)
    assert.ok(sample(t,{...mode,load:true}).voltage>.85)
  }
  assert.ok(capture({...mode,separate:true}).peak<.35)
  assert.ok(capture({...mode,reworked:true}).peak<.35)
  assert.ok(capture({...mode,load:true,separate:true}).peak<=.02)
})
test('retest consumes one lot at a time and minted inventory cannot exceed wafer input',()=>{
  for(const hire of [true,false]){
    const input=hire?68:60
    for(let yieldPct=45;yieldPct<=99;yieldPct++){
      const g=resolve(start(),normal)
      g.tapeWeek=8;g.week=9;g.yield=yieldPct
      if(hire)flag(g,'hire')
      assert.ok(reason(g,{id:'screen'}))
      const simulated=preview(g,[{id:'produce'},{id:'produce'}])
      assert.equal(retestLots(g).length,0)
      assert.equal(retestLots(simulated).length,2)
      enact(simulated,{id:'screen'})
      assert.equal(retestLots(simulated).length,1)
      assert.equal(reason(simulated,{id:'screen'}),'')
      enact(simulated,{id:'screen'})
      assert.equal(retestLots(simulated).length,0)
      assert.ok(reason(simulated,{id:'screen'}))
      assert.ok(simulated.stock<=input*2)
      if(yieldPct===99)assert.equal(simulated.stock,input*2)
    }
  }
})
test('forecast and posted changes agree near each cap',()=>{
  const g=resolve(start(),normal)
  g.yield=98;g.rep=99;g.morale=3;g.design=93;g.bond.shen=98
  const effect={cash:-31,yield:12,morale:-5,design:24,rep:5,bonds:{shen:8}}
  assert.deepEqual(limited(g,effect),{cash:-31,yield:1,morale:-3,design:7,rep:1,bonds:{shen:2}})
  assert.equal(g.design,93)
  assert.equal(enact(g,{id:'design'}).design,7)
  assert.equal(g.design,100)
})
test('fab discount and fallback licensing hints follow plans and the signing deadline',()=>{
  let g=resolve(start(),normal)
  g.week=8
  assert.equal(tapeCost(g),68)
  g=schedule(g,field('xia'))
  assert.match(budgetAdvice(g),/58 万/)
  assert.equal(tapeCost(preview(g)),58)
  const report=resolve(playWeek(schedule(g,{id:'rest'})),normal)
  assert.match(goal(report),/补投.*80 万/)
  assert.equal(tapeCost(nextWeek(report)),80)
  report.week=10
  assert.match(goal(report),/授权/)
  assert.doesNotMatch(budgetAdvice(report),/另留/)
  assert.match(JSON.stringify(investigate(g,'xia')),/谈下来十万/)
  assert.doesNotMatch(JSON.stringify(investigate({...g,tapeWeek:8},'xia')),/谈下来十万/)
  assert.doesNotMatch(JSON.stringify(investigate({...g,week:11},'xia')),/谈下来十万/)
})
test('randomized complete games remain playable across dependency changes and loads',()=>{
  let seed=12345678
  const rand=(count:number)=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*count/4294967296)}
  const choose:Picker=options=>rand(options.length)
  const candidates:Action[]=actions.filter(id=>!['visit','explore'].includes(id)).map(id=>({id}))
  candidates.push(...people.map(field),...people.map(invite))
  for(let sample=0;sample<128;sample++){
    let g=resolve(start(),choose)
    for(let i=0;i<32&&g.phase==='plan';i++){
      g=JSON.parse(JSON.stringify(g))
      assert.ok(isGame(g))
      if(rand(3)===0){
        const level=rand(3)
        for(let j=0;j<16;j++)g=circuit(g,level,rand(3)===0?rand(20):'hint')
      }
      const pair:Action[]=[]
      for(let k=0;k<2;k++){
        const allowed=candidates.filter(a=>!reason(g,a,pair))
        assert.ok(allowed.length>0)
        pair.push(allowed[rand(allowed.length)])
      }
      const planned=preview(g,pair)
      assert.ok(planned.cash>=0)
      const second=cancel(schedule(schedule(g,pair[0]),pair[1]),0)
      assert.ok(second.plan.every(a=>!reason(g,a)))
      g=week(g,pair,choose)
      for(const p of people){
        assert.ok(g.bond[p]>=0&&g.bond[p]<=100)
        assert.ok(g.meetings[p]<=4)
      }
    }
    assert.equal(g.phase,'end')
    assert.ok(Object.hasOwn(allVerdicts,g.ending))
  }
})
