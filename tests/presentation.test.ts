import test from 'node:test'
import assert from 'node:assert/strict'
import { start } from '../src/engine.ts'
import { seatsIn } from '../src/departments.ts'
import { campuses, count, deptIds, emptyCrew, newGrowth, sites, skus } from '../src/venture.ts'
import { deskDepartment, siteLevels, visibleFloors } from '../src/district.ts'
import { packages } from '../src/packageSurface.ts'
import { initialIsles } from '../src/coast.ts'
import { officeAction } from '../src/officeActions.ts'
import { souvenirs } from '../src/tokens.ts'
import type { Token } from '../src/tokens.ts'

test('总部共享工位、分部厂房和租赁楼层分别计数',()=>{
  const g=start(),company=newGrowth()
  for(const site of sites){
    const before=siteLevels(site,company.sites[site],seatsIn(g,site,company))
    assert.equal(before.levels,Number(site==='bay'))
    assert.equal(before.shared,site==='bay'?6:0)
    if(site==='bay')assert.equal(before.floors[0].free,6)
  }
  g.company.built.push('annex','branch','workshop')
  for(const site of sites){
    const park=company.sites[site]
    park.floors=2
    const view=siteLevels(site,park,seatsIn(g,site,company))
    assert.equal(view.shared,site==='bay'?10:site==='river'?8:0)
    assert.deepEqual(view.floors.map(f=>f.index),view.shared?[0,1,2]:[1,2])
    assert.deepEqual(view.floors.map(f=>f.seats),[...(view.shared?[view.shared]:[]),campuses[site].seats,campuses[site].seats])
  }
})

test('每个亮窗对应一名员工，人员跨层后没有遗漏或重复',()=>{
  const crew={rd:7,qa:0,fab:10,sales:4}
  const park={floors:2,crew}
  const before=structuredClone(park)
  const {floors}=siteLevels('bay',park,26)
  assert.deepEqual(floors.map(f=>f.free),[0,0,5])
  assert.deepEqual(floors[1].crew,{rd:1,qa:0,fab:9,sales:0})
  const list=floors.flatMap(f=>f.jobs)
  const expected=deptIds.flatMap(k=>Array.from({length:crew[k]},()=>k))
  assert.deepEqual(list.slice(0,expected.length),expected)
  assert.ok(list.slice(expected.length).every(v=>v===null))
  assert.ok(list.every((v,i)=>v===deskDepartment(crew,i)))
  assert.deepEqual(park,before)
})

test('园区增租预览仅增加可用席位，不改现有工位',()=>{
  for(const site of sites){
    const spec=campuses[site],crew={rd:2,qa:3,fab:1,sales:2}
    const single=siteLevels(site,{floors:1,crew},spec.seats)
    const double=siteLevels(site,{floors:2,crew},spec.seats*2)
    assert.deepEqual(single.floors[0],double.floors[0])
    assert.equal(double.floors[1].free,spec.seats)
    assert.deepEqual(double.floors[1].crew,emptyCrew())
    assert.equal(double.floors.reduce((n,f)=>n+count(f.crew),0),count(crew))
  }
})

test('十万层园区只生成视野中的楼层，首尾与中段按真实楼层定位',()=>{
  const crew={rd:490001,qa:299999,fab:210000,sales:1}
  const park={floors:100000,crew}
  const top=siteLevels('bay',park,1000006)
  assert.equal(top.floors.length,visibleFloors)
  assert.equal(top.floors.at(-1)!.index,100000)
  assert.equal(top.floors.at(-1)!.free,5)
  const bottom=siteLevels('bay',park,1000006,Number.MAX_SAFE_INTEGER)
  assert.equal(bottom.floors.length,visibleFloors)
  assert.equal(bottom.floors[0].shared,true)
  assert.equal(bottom.floors[0].crew.rd,6)
  const middle=siteLevels('bay',park,1000006,51000)
  assert.equal(middle.floors.at(-1)!.index,49000)
  assert.deepEqual(middle.floors.at(-1)!.crew,{rd:5,qa:5,fab:0,sales:0})
  assert.deepEqual(siteLevels('bay',park,1000006,-9),top)
})

test('办公室设备提示与对应入口在流片、标定和群岛联测时保持一致',()=>{
  const g=start()
  assert.deepEqual(officeAction(g,'bench'),['lab','研发中心'])
  assert.deepEqual(officeAction(g,'signal'),['lab','研发中心'])
  assert.equal(officeAction(g,'lighthouse'),undefined)
  g.tapeWeek=8
  assert.deepEqual(officeAction(g,'oven'),['lab','量产中心'])
  assert.deepEqual(officeAction(g,'signal'),['lab','量产中心'])
  g.week=13
  assert.deepEqual(officeAction(g,'signal'),['clock','标定'])
  g.week=23
  g.isles=initialIsles()
  assert.deepEqual(officeAction(g,'signal'),['chart','群岛海图'])
  assert.deepEqual(officeAction(g,'lighthouse'),['chart','群岛海图'])
  assert.deepEqual(officeAction(g,'showcase'),['showroom','查看样片'])
  for(const k of Object.keys(souvenirs) as Token[])assert.deepEqual(officeAction(g,k),['duet','双人纪念'])
})

test('八款自研芯片各有独立封装、顶标与裸片布局',()=>{
  assert.deepEqual(Object.keys(packages).sort(),[...skus].sort())
  assert.equal(new Set(skus.map(k=>packages[k].mark)).size,skus.length)
  assert.equal(new Set(skus.map(k=>JSON.stringify(packages[k].blocks))).size,skus.length)
  for(const k of skus){
    const part=packages[k]
    assert.ok(part.die>0&&part.die<Math.min(part.w,part.h)-part.cap,k)
    assert.ok(part.pins>0&&part.rise>0&&part.blocks.length>1,k)
    assert.ok(part.blocks.every(([x,y,w,h])=>x>=0&&y>=0&&w>0&&h>0),k)
  }
})
