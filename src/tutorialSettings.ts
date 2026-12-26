// Teaching preferences belong to the library, never to a simulation snapshot.
export const teachingModes=['guided','milestones','manual'] as const
export type TeachingMode=typeof teachingModes[number]
export type Teaching={mode:TeachingMode,dismissed:string[]}
export const standardTeaching:Teaching={mode:'guided',dismissed:[]}

export function parseTeaching(value:unknown):Teaching|undefined{
  if(!value||typeof value!=='object'||!('mode' in value))return
  const mode=teachingModes.find(key=>key===value.mode)
  if(!mode)return
  const ids='dismissed' in value&&Array.isArray(value.dismissed)?value.dismissed:[]
  const dismissed=Array.from(new Set(ids.slice(-120).filter((id):id is string=>typeof id==='string'&&/^[a-z][a-zA-Z0-9-]{0,35}$/.test(id))))
  return {mode,dismissed}
}
export function silenceTip(prefs:Teaching,id:string):Teaching{
  return prefs.dismissed.includes(id)?prefs:{...prefs,dismissed:[...prefs.dismissed.slice(-119),id]}
}
export type Notice='guided'|'milestones'|'manual'
export function shouldTeach(prefs:Teaching|undefined,id:string,notice:Notice='guided'){
  const p=prefs??standardTeaching
  return notice!=='manual'&&p.mode!=='manual'&&(p.mode==='guided'||notice==='milestones')&&!p.dismissed.includes(id)
}
