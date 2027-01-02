// Compare the same 24 W23 companies under three launch policies.
// Only use game actions to advance. A solved dial is a separate player action.
import assert from 'node:assert/strict'
import {start,advance,nextWeek,playWeek,projectAccounts} from '../src/engine.ts'
import {suggest} from '../src/agenda.ts'
import {currentAdvice} from '../src/coach.ts'
import {sail} from '../src/voyage.ts'
import {buildingWindow} from '../src/coastWindow.ts'
import {targetMet,allClips,station,settleCoast,sites} from '../src/coast.ts'
import {isGame} from '../src/storage.ts'

function read(g,index){
  const seed=61784355+index
  while(g.phase==='read'){
    const options=g.script[0].options
    let choice
    if(options){
      const bit=index===0?0:((Math.imul((Math.imul(seed,2654435761)^Math.imul(g.week,2246822519))>>>0,3266489917)>>>30)%options.length)
      choice=options.some(o=>o.effect?.route)?1:options.some(x=>x.effect?.flag==='closed'||x.effect?.partner)?0:bit
    }
    g=advance(g,choice)
  }
  return g
}
function week(g,index){
  const plan=suggest(g,'goal')
  assert.equal(plan.length,2)
  const r=read(playWeek({...g,plan}),index)
  assert.equal(r.phase,'report')
  return read(nextWeek(r),index)
}
function forecast(g){
  const copy=structuredClone(g)
  const q=buildingWindow(g)
  assert.deepEqual(g,copy)
  assert.equal(q.id,'pier')
  const order={kind:'erect',id:q.id}
  for(const [quote,from] of [[q.now,g],[q.later,{...projectAccounts(g),week:24,plan:[],company:{...g.company,spent:0}}]]){
    const real=sail(from,order)
    if(quote.lock){assert.equal(real,from);continue}
    assert.notEqual(real,from)
    assert.equal(real.cash,from.cash-q.cash)
    assert.equal(real.stock,from.stock-q.parts)
    for(;real.week<=32;real.week++)settleCoast(real)
    assert.equal(allClips(real),quote.clips)
  }
}
function run(g,first,limit,index){
  for(;g.phase==='plan';g=week(g,index)){
    if(g.week<first)continue
    for(let j=0;j<8;j++){
      const t=currentAdvice(g)
      const a=t.site?{kind:'erect',id:t.site}:t.reserve!==undefined?{kind:'reserve',value:t.reserve}:t.mode?{kind:'mode',value:t.mode}:null
      if(!a)break
      const n=sail(g,a)
      if(n===g)break
      g=n
      if(a.kind==='erect'&&g.isles.stations.length<=limit){
        const k=sites.indexOf(a.id)
        const dial={center:15-[4,10,7,5,9,8][k],width:[3,3,5,5,7,7][k],gain:[3,4,3,4,4,3][k]}
        g=sail(g,{kind:'tune',id:a.id,dial})
        assert.ok(station(g,a.id).tuned)
      }
    }
  }
  assert.ok(g.phase==='end'&&isGame(g))
  return Number(targetMet(g))
}
const cases=[[23,0],[24,0],[24,2],[25,2],[27,5]]
const passed=cases.map(()=>0)
for(let i=0;i<12;i++)for(const challenge of [false,true]){
  let g=read(start(challenge,61784355+i),i)
  while(g.week<23){assert.equal(g.phase,'plan');g=week(g,i)}
  assert.equal(g.route,'ocean')
  forecast(g)
  for(const [j,[w,limit]] of cases.entries())passed[j]+=run(g,w,limit,i)
}
console.log('W23 outer chart, 24 matched campaigns',cases.map(([w,n],i)=>[w,n,passed[i]]))
assert.deepEqual(passed,[24,3,24,7,0])
