import {start} from '../src/engine.ts'
import {initialIsles} from '../src/coast.ts'
import {snapshot} from '../src/model.ts'
import {bridgeOpening} from '../src/sequel.ts'
import {shoreOpening} from '../src/shoreStory.ts'

// Legacy saves for isolated contract tests. New campaigns always start in week one.
function oldSave(week:13|23,challenge:boolean){
  const g=start(challenge)
  const rail=week===13
  Object.assign(g,{week,tapeWeek:8,yield:rail?76:80,stock:rail?0:24,rep:rail?38:35,
    cash:rail?(challenge?166:228):(challenge?150:208),morale:rail?74:76})
  if(!rail)g.isles=initialIsles()
  g.script=rail?bridgeOpening(g):shoreOpening(g)
  g.before=snapshot(g)
  const {who,art,place,text}=g.script[0]
  g.history=[{who,art,place,text}]
  return g
}
export const bridgeSample=(challenge=false)=>oldSave(13,challenge)
export const islandSample=(challenge=false)=>oldSave(23,challenge)
