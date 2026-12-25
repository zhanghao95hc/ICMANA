import assert from 'node:assert/strict'
import { advance, nextWeek, playWeek, schedule } from '../src/engine.ts'
import type { Action, ActionId, Game, Lead, Staff, Town, Building } from '../src/model.ts'
import { manage, officeQuote } from '../src/management.ts'
import type { Directive } from '../src/management.ts'
import { reason } from '../src/rules.ts'
import { isGame } from '../src/storage.ts'

export type Choices={route?:0|1,friend?:boolean,close?:boolean,pick?:number}
export function read(g:Game,o:Choices={}){
  let n=0
  while(g.phase==='read'){
    assert.ok(isGame(g),'unreadable save before '+g.week+' '+g.script[0]?.place)
    assert.ok(n++<150)
    const options=g.script[0].options
    let index
    if(options){
      const at=options.findIndex(x=>x.effect?.flag==='fix')
      index=at>=0?at:options.some(x=>x.effect?.route)?o.route??0:options.some(x=>x.effect?.partner)&&o.friend||options.some(x=>x.effect?.flag==='closed')&&o.close?1:o.pick??0
    }
    g=advance(g,index)
  }
  assert.ok(isGame(g),'unreadable save after '+g.week+' '+g.phase)
  return g
}
export function desk(g:Game,d:Directive,o:Choices={}){
  assert.equal(officeQuote(g,d).reason,'','W'+g.week+' '+d.kind+'/'+d.id+' '+officeQuote(g,d).reason)
  return read(manage(g,d),o)
}
export const post=(g:Game,id:Staff,town:Town='bay')=>desk(g,{kind:'post',id,town})
export const build=(g:Game,id:Building)=>desk(g,{kind:'build',id})
export const meet=(person:Lead):Action=>({id:'visit',person})
export const survey=(person:Lead):Action=>({id:'survey',person})
export function reportWeek(g:Game,a:Action|ActionId='rest',b:Action|ActionId='rest',o:Choices={}){
  for(const task of [a,b]){
    const action=typeof task==='string'?{id:task}:task
    assert.equal(reason(g,action),'','W'+g.week+' '+action.id+' '+reason(g,action))
    g=schedule(g,action)
  }
  const report=read(playWeek(g),o)
  assert.equal(report.phase,'report')
  return report
}
export function week(g:Game,a:Action|ActionId='rest',b:Action|ActionId='rest',o:Choices={}){
  return read(nextWeek(reportWeek(g,a,b,o)),o)
}
