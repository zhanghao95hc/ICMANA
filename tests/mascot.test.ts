import {test} from 'node:test'
import assert from 'node:assert/strict'
import {motionFor,motionIds} from '../src/mascot.ts'
import {guideFor} from '../src/guidance.ts'
import {cancel,nextWeek,playWeek,schedule,start} from '../src/engine.ts'
import {propose} from '../src/advisor.ts'
import {read} from './play.ts'
import {companyCase} from './companyCase.ts'
import {chooseTarget} from '../src/mandates.ts'
import {continueCompany,runCompanyWeek} from '../src/industry.ts'
import {contracts} from '../src/model.ts'
import type {Game} from '../src/model.ts'
import {certGoal,deliveryGoal} from '../src/enterprise.ts'

function pose(g:Game|null){
  const {lead,plan}=guideFor(g)
  return motionFor(g,lead,plan)
}
function reach(w:number){
  let g=read(start(false,42))
  while(g.week<w)g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  return g
}

test('小芯 · 跟随实际日程和撤销，读档无需保存表情',()=>{
  assert.equal(motionIds.length,9)
  assert.equal(pose(null),'wave')
  const g=reach(1)
  const before=JSON.stringify(g)
  assert.equal(pose(g),'wave')
  const h=schedule(g,{id:'design'})
  assert.equal(pose(h),'point')
  const p=schedule(h,{id:'layout'})
  assert.equal(pose(p),'nod')
  assert.equal(pose(cancel(p,0)),'wave')
  assert.equal(pose(JSON.parse(JSON.stringify(h))),'point')
  assert.equal(JSON.stringify(g),before)
  assert.equal(pose({...reach(3),cash:0}),'alert')
  assert.equal(motionFor(g,{id:'page-teamGap',topic:'expand',title:'',text:'',notice:'guided'}),'alert')
  assert.equal(motionFor(g,{id:'page-visit',topic:'moments',title:'',text:'',notice:'guided'}),'heart')
})

test('小芯 · 预估与实际交付分开，流片、验收和过境按结果庆祝',()=>{
  const w8=reach(8)
  const s={...w8,plan:propose(w8).plan}
  assert.notEqual(pose(s),'cheer')
  assert.equal(pose(read(playWeek(s))),'cheer')
  const w12=reach(12)
  const test:Game={...w12,stock:0,orders:100,shipped:25,yield:91,plan:[{id:'rest'},{id:'rest'}]}
  assert.equal(pose(test),'think')
  const miss=read(playWeek(test))
  assert.equal(pose(miss),'teach')
  const ok={...miss,shipped:contracts[miss.route].goal}
  assert.equal(pose(ok),'cheer')
  assert.equal(pose({...ok,cash:-1}),'alert')
  assert.equal(pose({...ok,tapeWeek:0,flags:['ip'],design:65,layout:65,verify:64}),'teach')
  assert.equal(pose({...ok,tapeWeek:0,flags:['ip'],design:65,layout:65,verify:65}),'cheer')
  const end=reach(22)
  const r=read(playWeek({...end,plan:propose(end).plan}))
  const certified={...r,company:{...r.company,quality:certGoal(r)},shipped:deliveryGoal(r)}
  assert.equal(pose(certified),'cheer')
  assert.equal(pose({...certified,shipped:certified.shipped-1}),'teach')
  const islands=companyCase('plain',32)
  const last=read(playWeek({...islands,plan:propose(islands).plan}))
  assert.equal(pose(last),'cheer')
  assert.equal(pose({...last,shipped:0}),'teach')
})

test('小芯 · 经营回信按四周之约的实绩回应',()=>{
  let g=chooseTarget(continueCompany(companyCase('plain')),'care')
  for(let n=0;n<4;n++)g=runCompanyWeek(g)
  assert.equal(pose(g),'cheer')
  const lost=structuredClone(g)
  lost.growth!.after!.goals!.archive[0].negative=1
  assert.equal(pose(lost),'heart')
})
