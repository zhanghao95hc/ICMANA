import {fresh,KEY,TRIAL_KEY,readStorage} from './storage.ts'
import {over} from './engine.ts'
import type {Library} from './storage.ts'
import {Vault} from './vault.ts'
import type {Result} from './vault.ts'

// A never-used area starts with the same audio and accessibility choices.
// Do not import outfits, challenges, the guide history or a company here.
export function readArea(trial:boolean){
  const entry=readStorage(trial?TRIAL_KEY:KEY)
  if(entry.raw===null){
    const other=readStorage(trial?KEY:TRIAL_KEY)
    if(other.raw&&!other.error){
      const {muted,music,effects,room,size,businessSize,reduce}=other.library.settings
      Object.assign(entry.library.settings,{muted,music,effects,room,size,businessSize,reduce})
    }
  }
  return entry
}
export function trialRecord(lib:Library){
  return [lib.auto,...lib.manual].every(row=>!row||row.game.week<=12&&!row.game.growth?.after&&
    (!row.weekStart||row.weekStart.week<=12&&!row.weekStart.growth?.after))
}
export function emptyShelf(lib:Library){
  return !lib.auto&&!lib.manual.some(Boolean)&&!lib.closet&&!lib.layouts&&!lib.read?.length&&
    JSON.stringify(lib.album)===JSON.stringify(fresh().album)
}
// Prepare against the actual full library at confirmation time. Cross-profile
// transfer is strictly additive. Existing progress requires a normal manual
// export/import, including a review of exactly which record gets replaced.
export function prepareTransfer(lib:Library){
  const current=readStorage()
  if(current.error||!emptyShelf(current.library)||!trialRecord(lib)||
     lib.auto?.game.phase!=='report'||lib.auto.game.week!==12||over(lib.auto.game))return
  // Pin the original empty snapshot, including for repeated confirmations.
  const record=current.raw===null?lib:{...lib,settings:current.library.settings}
  return (source:Vault):Promise<Result>=>new Vault(current,source.exclusive).commit(record,'import',source)
}
export function rememberArea(trial:boolean){
  // A fragment keeps the origin and file path unchanged. No network reload.
  const url=new URL(location.href)
  if(!trial&&url.hash!=='#trial-12')return
  url.hash=trial?'trial-12':''
  try{history.replaceState(history.state,'',url)}catch{ /* optional bookmark */ }
}
