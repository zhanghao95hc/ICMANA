import type {Either} from './dateTime.ts'
import type {Lead} from './model.ts'
import type {Animate} from './roomProps.ts'
import {leads} from './model.ts'
import {drawLayer} from './pixelRoom.ts'
import {finishMacro,makeMacro} from './macroInk.ts'
import {airParts} from './onAirProps.ts'
import {bikeParts} from './bikeProps.ts'
import {recordParts} from './recordProps.ts'
import {floraParts} from './floraProps.ts'
import {glassParts} from './glassProps.ts'
import {filmParts} from './filmProps.ts'

const studies={shen:airParts,xia:bikeParts,xu:recordParts,lin:floraParts,chi:glassParts,tao:filmParts}

// Print, thumbnail and live scene share one plate. Grain and tiny markings
// are tied to the object, never to the save or the simulation's seed.
export function study(id:Lead,part:number,object:Either):Animate{
  const b=makeMacro(leads.indexOf(id)*10+part*2+object)
  const move=studies[id][object](b,part)
  finishMacro(b,id==='chi')
  return (c,t)=>{drawLayer(c,b);move(c,t)}
}
