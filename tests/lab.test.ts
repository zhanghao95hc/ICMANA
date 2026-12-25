import test from 'node:test'
import assert from 'node:assert/strict'
import { calibrated, benches, measureSample } from '../src/sampleCalibration.ts'
import { cast, leads, isNewcomer } from '../src/model.ts'
import { start } from '../src/engine.ts'
import { chooseTrial, pauseTrial, sampleAt, stampSample, trialCount } from '../src/trials.ts'
import { fresh, isGame, parseLibrary, saveTurn, serialize } from '../src/storage.ts'
import { post, read, week } from './play.ts'
import { matchesTrials } from '../src/trialSave.ts'

test('every sample can be calibrated. Signals at all dial positions match the specification',()=>{
  const accepted={shen:[10,14],xia:[8,23],xu:[2,2],lin:[45,65],chi:[3,5],tao:[1000,1000]}
  for(const id of leads){
    const b=benches[id],range=accepted[id]
    assert.equal(calibrated(id,b.initial),false)
    assert.equal(calibrated(id,range[0]+.1),false)
    assert.equal(calibrated(id,b.min-1),false)
    assert.equal(calibrated(id,b.max+1),false)
    if(b.step!==1)assert.equal(calibrated(id,range[0]+1),false)
    let solved=0
    for(let value=b.min;value<=b.max;value+=b.step){
      const reading=measureSample(id,value)
      assert.equal(reading.source.length,reading.output.length)
      assert.ok([...reading.source,...reading.output].every(Number.isFinite))
      const pass=value>=range[0]&&value<=range[1]
      assert.equal(reading.pass,pass,cast[id].name+' '+value)
      assert.equal(calibrated(id,value),pass)
      if(pass)solved++
    }
    assert.ok(solved)
  }
})

test('engraving is optional, saved once, never advances play and cannot be forged on a past Monday',()=>{
  for(const id of leads){
    const b=benches[id]
    const base=read(start(false,8))
    assert.equal(stampSample(base,id,b.initial),base)
    const g=chooseTrial(isNewcomer(id)?post(base,id):base,id,'send')
    const copy=structuredClone(g)
    let v=b.min
    while(v<=b.max&&!calibrated(id,v))v+=b.step
    assert.equal(stampSample(g,id,b.initial),g)
    const paused=pauseTrial(g)
    assert.equal(stampSample(paused,id,v),paused)
    const stamped=stampSample(g,id,v)
    assert.deepEqual(g,copy)
    assert.equal(stamped.company,g.company)
    assert.equal(stamped.cash,g.cash)
    assert.equal(stamped.bond,g.bond)
    assert.deepEqual(stamped.plan,[])
    assert.equal(stampSample(stamped,id,v),stamped)
    assert.equal(trialCount(stamped),0)
    assert.equal(sampleAt(stamped,id)?.proof?.value,v)
    assert.ok(isGame(stamped))
    assert.ok(parseLibrary(serialize({...fresh(),auto:saveTurn(stamped,saveTurn(base))})))
    const next=week(stamped,id==='tao'?'pitch':'consult')
    const changed=structuredClone(next)
    delete changed.trials!.records[id]!.proof
    assert.ok(!matchesTrials(changed,next))
    const bad=structuredClone(stamped)
    bad.trials!.records[id]!.proof!.value=b.initial
    assert.equal(isGame(bad),false)
    bad.trials!.records[id]!.proof={week:2,value:v}
    assert.equal(isGame(bad),false)
    const done=week(next,id==='xia'||id==='lin'?'outing':id==='tao'?'consult':'pitch')
    assert.equal(trialCount(done),1)
    assert.equal(sampleAt(done,id)?.proof?.week,1)
    assert.equal(stampSample(done,id,v),done)
  }
})
