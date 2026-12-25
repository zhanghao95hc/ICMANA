import assert from 'node:assert/strict'
import {test} from 'node:test'
import {allVerdicts} from '../src/sequel.ts'
import {leads,worldArt} from '../src/model.ts'
import {currentVolume,milestones,progress,volumes} from '../src/endings.ts'
import {ticketInfo,ticketPhotos} from '../src/ticket.ts'
import {continueRun,depart,start} from '../src/engine.ts'
import {read,week} from './play.ts'
import {promiseName} from '../src/keepsake.ts'

test('the five pages use unique collectible names and account for every actual ending',()=>{
  const all=milestones.flat()
  assert.deepEqual(milestones.map(m=>m.length),[8,9,9,18,5])
  assert.equal(new Set(all).size,49)
  assert.deepEqual(new Set(milestones.slice(0,3).flat()),new Set(Object.keys(allVerdicts)))
  assert.deepEqual(progress([...all,...all,'older save']),{counts:[8,9,9,18,5],earned:49,total:49})
  assert.deepEqual(progress([]),{counts:[0,0,0,0,0],earned:0,total:49})
  assert.equal(currentVolume(null,['灯火入港','双城来信']),1)
  assert.equal(currentVolume(start(),all),0)
  assert.equal(currentVolume(null,['候鸟归航']),2)
  for(const v of volumes){
    assert.ok(worldArt.includes(v.art))
    assert.equal(new Set(v.rows.map(r=>r.hint)).size,v.rows.length)
  }
})

test('ticket totals follow standalone runs, chapter cutoffs, carried histories and the played promise',()=>{
  for(const [i,open] of [start(),continueRun(),depart()].entries()){
    let g=read(open)
    for(let n=0;n<3;n++)g=week(g)
    const data=ticketInfo(g)
    assert.equal(data.index,i)
    assert.equal(data.first,[1,13,23][i])
    assert.equal(data.balance[0],[320,228,208][i])
    assert.equal(data.balance.at(-1),g.cash)
    assert.equal(data.balance.length,4)
    assert.ok(!data.statistics.some(r=>r[1]==='0 / 0'))
    assert.equal(new Set(ticketPhotos(g).map(p=>p.art)).size,ticketPhotos(g).length)
    assert.ok(ticketPhotos(g).every(p=>worldArt.some(id=>id===p.art)))
  }
  const g=read(depart())
  for(const partner of leads)for(const n of [0,1] as const){
    const withPartner={...g,partner,flags:[...g.flags,'islandB-'+partner,'promise-'+partner+'-'+n]}
    assert.ok(ticketInfo(withPartner).companion.includes(promiseName(partner,n)))
    assert.equal(ticketPhotos(withPartner)[0].art,partner+'-isle')
  }
})
