import {useEffect,useRef,useState} from 'react'
import {track} from './diagnostics.ts'
import {readArea,trialRecord} from './trialMode.ts'
import {fresh} from './storage.ts'
import type {Library} from './storage.ts'
import {inspectRecord,problems,Vault} from './vault.ts'
import type {Result,SaveKind} from './vault.ts'

function session(trial:boolean){
  const initial=readArea(trial)
  if(trial&&!trialRecord(initial.library)){
    initial.error='该备份含第 12 周以后的记录，请先导出原始记录，在完整模式导入。'
    initial.library=fresh()
  }
  const broken=initial.error&&typeof initial.raw==='string'
  return {
    key:initial.key,active:initial.library,vault:new Vault(initial),strict:false,dirty:false,
    rescue:broken?{raw:initial.raw!,...inspectRecord(initial.raw!)}:undefined,
    error:(broken?'blocked':initial.error?'unavailable':'saved') as Result,
  }
}
type RecordState={condition:Result,dirty:boolean}
export function useVault(toast:(message:string)=>void,trial=false){
  const [entry]=useState(()=>session(trial))
  const [library,setLibrary]=useState(entry.active)
  const [status,setStatus]=useState<RecordState>({condition:entry.error,dirty:false})
  const activeLibrary=useRef(library)
  const [waiting,showWait]=useState('')
  async function strictWrite(message:string,job:()=>Promise<Result>){
    entry.strict=true
    const timer=window.setTimeout(()=>showWait(message),250)
    try{return await job()}
    finally{
      window.clearTimeout(timer)
      entry.strict=false
      showWait('')
    }
  }
  function display(next:Library){
    entry.active=next
    activeLibrary.current=next
    setLibrary(next)
  }
  useEffect(()=>{
    track('boot',entry.error)
    const check=()=>{
      const v=entry.vault.check()
      if(v!=='saved'){track('save',v);setStatus({condition:v,dirty:entry.dirty})}
    }
    const elsewhere=(e:StorageEvent)=>{if(e.key===null||e.key===entry.key)check()}
    const protect=(e:BeforeUnloadEvent)=>{
      if(entry.dirty||entry.strict||entry.vault.pending){e.preventDefault();e.returnValue=true}
    }
    window.addEventListener('beforeunload',protect)
    window.addEventListener('storage',elsewhere)
    window.addEventListener('pageshow',check)
    window.addEventListener('focus',check)
    document.addEventListener('visibilitychange',check)
    check()
    return()=>{
      window.removeEventListener('beforeunload',protect)
      window.removeEventListener('storage',elsewhere)
      window.removeEventListener('pageshow',check)
      window.removeEventListener('focus',check)
      document.removeEventListener('visibilitychange',check)
    }
  },[entry])
  async function update(next:Library,kind:SaveKind='preference'){
    if(entry.strict){toast(problems.busy);return false}
    if(trial&&!trialRecord(next)){
      track('import','invalid')
      toast('这份记录超过第 12 周，请在完整模式导入。')
      return false
    }
    // Gameplay and display preferences can continue in a private branch.
    // Never spend, replace a slot, change companies or confirm an import
    // until the current on-disk value has been read back under the lock.
    const optimistic=kind==='auto'||kind==='preference'
    if(!optimistic&&entry.vault.awaitingReview){
      toast(problems.unverified)
      return false
    }
    if(optimistic){
      entry.dirty=true
      display(next)
    }
    const save=()=>entry.vault.commit(next,kind)
    const result=optimistic?await save():await strictWrite(
      kind==='import'?'正在导入备份，请先别刷新':kind==='recover'?'正在恢复进度，请先别刷新':
      kind==='load'?'正在核对进度，请稍候':'正在保存，请先别刷新',save)
    track(kind==='import'||kind==='recover'?kind:'save',result)
    if(result==='saved'){
      if(!optimistic)display(next)
      if(kind==='import'||kind==='recover')entry.rescue=undefined
      if(activeLibrary.current===next){
        entry.dirty=false
        setStatus(prev=>prev.condition==='saved'&&!prev.dirty?prev:{condition:'saved',dirty:false})
      }
      return true
    }
    setStatus({condition:result,dirty:entry.dirty})
    if(!optimistic){
      if(result==='unverified'){
        toast(kind==='purchase'?'购买结果待核对。请核对存档后再查看余额。':problems[result])
      }else{
        const op=kind==='purchase'?'本次未扣衣橱金':kind==='import'?'导入失败，当前进度未切换':kind==='load'?'未切换读档':'未保存到本机'
        toast(op+'。'+problems[result])
      }
    }
    return false
  }
  function review(){
    const check=entry.strict?undefined:entry.vault.review()
    if(!check){toast(problems.busy);return}
    if(check.kind==='unavailable'){toast('暂时读不到本机记录。请保留本页备份，稍后再核对。');return}
    if(check.kind==='unchanged'){
      setStatus({condition:check.state,dirty:entry.dirty})
      toast('本机记录仍与操作前一致。'+(entry.dirty?'本页改动尚未保存。':''))
      return
    }
    return check
  }
  function reload(expected?:string|null){
    if(entry.strict||entry.vault.pending){toast(problems.busy);return}
    if(expected!==undefined&&!entry.vault.matches(expected)){
      toast('无法确认刚才核对的记录，请重新核对。')
      return
    }
    entry.dirty=false
    track('reload','request')
    location.reload()
  }
  const blocked=status.condition==='saved'?'':problems[status.condition]
  return {activeLibrary,library,update,entry,blocked,status,review,reload,waiting,strictWrite}
}
