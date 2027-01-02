import assert from 'node:assert/strict'
import {advance,start,nextWeek,playWeek} from '../src/engine.ts'
import type {Game} from '../src/model.ts'
import {boardQuote,decide} from '../src/board.ts'
import type {Decision} from '../src/board.ts'
import {suggest} from '../src/agenda.ts'
import {propose} from '../src/advisor.ts'
import {currentAdvice} from '../src/coach.ts'
import {sail} from '../src/voyage.ts'
import {isGame} from '../src/storage.ts'

export function settleText(g:Game){
  while(g.phase==='read')g=advance(g,g.script[0].options?0:undefined)
  return g
}
const growthPlan:Record<number,Decision[]>={
  2:[{kind:'invest',share:15}],
  4:[{kind:'space',site:'bay',change:1},{kind:'crew',site:'bay',crew:{rd:3,qa:2,fab:5,sales:3}}],
  5:[{kind:'start',id:'basalt'}],9:[{kind:'revise',id:'mint'}],13:[{kind:'revise',id:'basalt'}],
  17:[{kind:'revise',id:'mint'}],20:[{kind:'audit'}],22:[{kind:'ipo',share:18}],23:[{kind:'payout',rate:15}]
}
// Real play including the island desk. No stamped achievements or adjusted funds.
export function companyCase(path:'expanded'|'mint'|'public'|'idle'|'plain'='mint',week=33){
  let g=settleText(start(false,61784355))
  if(path==='mint'||path==='public'||path==='expanded')g=decide(g,{kind:'start',id:'mint',withTeam:true})
  for(;g.phase==='plan'&&g.week<week;){
    if(path==='public')for(const d of growthPlan[g.week]??[]){
      const q=boardQuote(g,d)
      assert.equal(q.reason,'')
      g=q.next
    }
    if(path==='expanded'){
      if(g.week===25)g=decide(g,{kind:'space',site:'bay',change:1})
      if(g.week===26)g=decide(g,{kind:'crew',site:'bay',crew:{rd:2,qa:2,fab:4,sales:2}})
      if(g.week===29)g=decide(g,{kind:'supply',id:'mint',deal:'local'})
    }
    if(g.week>=23&&path!=='idle'){
      for(let n=0;n<8;n++){
        const a=currentAdvice(g)
        const h=a.site?sail(g,{kind:'erect',id:a.site}):a.reserve!==undefined?sail(g,{kind:'reserve',value:a.reserve}):a.mode?sail(g,{kind:'mode',value:a.mode}):g
        if(h===g)break
        g=h
      }
    }
    const plan=path==='public'?propose(g).plan:path==='idle'?[{id:'rest' as const},{id:'rest' as const}]:suggest(g,'goal')
    const r=settleText(playWeek({...g,plan}))
    assert.equal(r.phase,'report')
    g=settleText(nextWeek(r))
  }
  assert.equal(g.phase,week===33?'end':'plan')
  assert.ok(isGame(g))
  return g
}
