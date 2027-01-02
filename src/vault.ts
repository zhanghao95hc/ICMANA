import {inWriteOrder} from './writeOrder.ts'
import type {Exclusive} from './writeOrder.ts'
import {KEY,maxCharacters,readStorage,restoreLibrary,serialize} from './storage.ts'
import type {Library} from './storage.ts'

export type SaveKind='auto'|'preference'|'manual'|'import'|'recover'|'purchase'|'layout'|'retry'|'load'
export type Result='saved'|'conflict'|'blocked'|'unavailable'|'full'|'unsafe'|'busy'|'tooLarge'|'invalid'|'unverified'
export const problems:Record<Exclude<Result,'saved'>,string>={
  conflict:'其他窗口已操作存档。本页已暂停写入。',
  blocked:'本地记录需要检查，已暂停写入。',
  unavailable:'本地存储不可用，无法保存到本机。',
  full:'本机可用空间不足，没有写入。',
  unsafe:'此环境无法协调多个窗口，已暂停写入。',
  busy:'另一项保存仍在进行，请稍后重试。',
  tooLarge:'记录超出备份容量，没有写入。',
  invalid:'记录未通过完整性检查，没有写入。',
  unverified:'写入结果待核对。已暂停写入，请先备份本页进度。'
}
export type Rescue={summary:string,slots:string[],copy?:Library}
export function inspectRecord(raw:string):Rescue{
  const unreadable={summary:'记录格式不完整。请保留原件，另选一份完整备份。',slots:[]}
  if(raw.length>maxCharacters)return {summary:'记录超过当前容量，请保留原件。',slots:[]}
  try{
    const d=JSON.parse(raw)
    if(d?.v>1)return {summary:'记录来自更新的版本，请用原版本打开。',slots:[]}
    if(d?.v!==1||!Array.isArray(d.manual)||d.manual.length!==6)return unreadable
    const base={...d,auto:null,manual:Array(6).fill(null)}
    if(!restoreLibrary(JSON.stringify(base)))return {summary:'共享记录校验失败。为保护相册、图纸和衣橱余额，请使用完整备份。',slots:[]}
    const slots:string[]=[]
    let valid=0
    for(const [n,s] of [d.auto,...d.manual].entries()){
      const label=n?'位置 '+String(n).padStart(2,'0'):'自动存档'
      if(s===null){slots.push(label+' · 空');continue}
      // Run exactly the same migrations, week-start consistency checks,
      // economic checks and story checks as for a complete import.
      const slot=s!==undefined&&restoreLibrary(JSON.stringify({...base,auto:s,manual:Array(6).fill(null)}))?.auto
      if(!slot){slots.push(label+(s?.game?.version>1?' · 版本过新':' · 损坏'));continue}
      slots.push(label+' · 第 '+(slot.game.growth?.after?.week??slot.game.week)+' 周')
      if(n)base.manual[n-1]=s
      else base.auto=s
      valid++
    }
    const copy=valid?restoreLibrary(JSON.stringify(base)):null
    return copy?{copy,slots,summary:'找到 '+valid+' 份可用进度。仅保留通过校验的位置，空缺不会前移。'}:
      {summary:'未找到可完整恢复的记录，请保留原件。',slots}
  }catch{return unreadable}
}

type Snapshot=ReturnType<typeof readStorage>
export class Vault{
  private key:string
  private expected:string|null|undefined
  private corrupt:boolean
  // If the browser accepted setItem but its readback did not establish which
  // revision is on disk, keep both candidates. Never replay the write.
  private uncertain?:string
  private writer=Math.random().toString(36).slice(2)
  private writes=0
  readonly exclusive:Exclusive
  pending=0
  constructor(initial:Snapshot,exclusive:Exclusive=inWriteOrder){
    this.key=initial.key??KEY
    this.expected=initial.raw
    this.corrupt=!!initial.error&&typeof initial.raw==='string'
    this.exclusive=exclusive
  }
  get awaitingReview(){return this.uncertain!==undefined}
  review(){
    if(this.pending||this.uncertain===undefined)return
    const disk=readStorage(this.key)
    if(disk.raw===undefined)return {kind:'unavailable' as const}
    if(disk.raw===this.expected){
      // No revision change. Any future write still checks inside its lock.
      this.uncertain=undefined
      return {kind:'unchanged' as const,state:this.corrupt?'blocked' as const:'saved' as const}
    }
    const kind=disk.raw===this.uncertain?'present' as const:'other' as const
    // Loading another revision always needs the player's confirmation.
    return {kind,disk,raw:disk.raw} as const
  }
  matches(raw:string|null){
    try{return localStorage.getItem(this.key)===raw}
    catch{return false}
  }
  check():Result{
    if(this.uncertain!==undefined)return 'unverified'
    try{
      if(this.expected===undefined)return 'unavailable'
      if(localStorage.getItem(this.key)!==this.expected)return 'conflict'
      return this.corrupt?'blocked':'saved'
    }catch{return 'unavailable'}
  }
  async commit(library:Library,kind:SaveKind,source?:Vault):Promise<Result>{
    // One short Web Lock per transaction. No writer lease survives a
    // background window, a suspended tab or a closed page. A storage event
    // only signals a change. The compare and write happen inside the lock.
    this.pending++
    try{
      const check=():Result=>{
        // Validate the trial source and full destination on both sides of
        // the reservation. The final validation and write stay synchronous.
        if(source){
          const prior=source.check()
          if(prior!=='saved'||source.pending)return prior==='saved'?'busy':prior
        }
        const state=this.check()
        return state==='blocked'&&(kind==='recover'||kind==='import')?'saved':state
      }
      return await this.exclusive(()=>{
        const state=check()
        if(state!=='saved')return state
        const data=serialize(library)
        // Disk-only stamps prevent ABA even on same-millisecond actions.
        // The v1 export is unchanged and does not disclose writer identity.
        const stamp=JSON.stringify(this.writer+'.'+(++this.writes))
        const raw='{"_revision":'+stamp+','+data.slice(1)
        if(raw.length>maxCharacters)return 'tooLarge'
        if(!restoreLibrary(raw))return 'invalid'
        try{localStorage.setItem(this.key,raw)}
        catch(e){return e instanceof Error&&e.name==='QuotaExceededError'?'full':'unavailable'}
        this.uncertain=raw
        let verified:string|null
        try{verified=localStorage.getItem(this.key)}
        catch{
          // A transient read failure does not mean the purchase failed.
          // One read-only retry under this lock, never a second setItem.
          try{verified=localStorage.getItem(this.key)}
          catch{return 'unverified'}
        }
        if(verified!==raw)return 'unverified'
        this.uncertain=undefined
        this.expected=raw
        this.corrupt=false
        return 'saved'
      },this.key,source?.key,check)
    }catch{return 'unsafe'}
    finally{this.pending--}
  }
}
