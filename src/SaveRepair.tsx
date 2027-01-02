import {AlertTriangle,ArchiveRestore,Download,RotateCcw} from 'lucide-react'
import {downloadSave,exportLibrary,serialize} from './storage.ts'
import type {Library} from './storage.ts'
import type {Rescue} from './vault.ts'
import {useUI} from './ui.tsx'
import {turn} from './venture.ts'
import {dressName,styleFor,validDress,wallet} from './wardrobe.ts'
import {profiles} from './model.ts'

export function recordFields(library:Library){
  const {auto,manual,album}=library
  return [auto?'第 '+turn(auto.game)+' 周':'无自动档','手动 '+manual.filter(Boolean).length+' 份',
    '相册 '+album.unlocked.length+' 张','衣橱金 '+wallet(library).balance]
}
export const description=(library:Library)=>recordFields(library).join(' · ')
// Both panes describe complete libraries. Never compare only the active week:
// importing also replaces manual positions, albums and the shared wallet.
export function CompareRecords({current,incoming,label,notice}:{current:Library,incoming:Library,label:'本机'|'导入',notice:string}){
  const pinned=(current.album.pinned??'shen')!==(incoming.album.pinned??'shen')
  const extra=incoming.closet?.paid.filter(id=>!current.closet?.paid.includes(id))??[]
  const dress=extra.length===1?styleFor(extra[0]):undefined
  const visible=dress&&validDress(dress.p,dress.m,current.settings.edition)&&validDress(dress.p,dress.m,incoming.settings.edition)
  const note=label==='本机'&&visible?'本机已收录「'+dressName(dress.p,dress.m)+'」':''
  const rows=[current,incoming].map(recordFields)
  return <span className="compare-records">
    <span className="record-notice">{notice}</span>
    <span className="record-pair">
      {[current,incoming].map((item,i)=><span className="record-column" key={i}>
        <b>{i?label:'本页'}</b>
        {rows[i].map((value,index)=><span data-change={rows[1-i][index]!==value||undefined} key={index}>{value}</span>)}
        {pinned&&<span data-change>主视觉 {profiles[item.album.pinned??'shen'].name}</span>}
      </span>)}
    </span>
    {note&&<span className="record-note">{note}</span>}
  </span>
}

export function SaveRepair({file,clear}:{file?:Rescue,clear:()=>void}){
  const {blocked,library,storage:{status,rescue,review,reload},ask,update,home,toast}=useUI()
  const item=file??rescue
  const conflict=status.condition==='conflict'
  const pending=status.condition==='unverified'
  if(!blocked&&!item)return null
  const replace=(copy:Library)=>ask({
    title:'恢复可用进度',ok:'确认恢复',
    body:description(copy)+'。将用副本替换本机全部记录，损坏位置会留空。请先把原件下载到安全的位置。'+(status.dirty?'本页未保存的改动也将丢弃。':''),
    backup:rescue?()=>downloadSave(rescue.raw,'原始记录'):()=>exportLibrary(library),
    run:async()=>{if(await update(copy,'recover')){home();toast('已恢复可用进度，请从主菜单读取')}}
  })
  function reconcile(){
    const check=review()
    if(!check)return
    const {kind,raw,disk}=check
    const source=raw===null?'本机记录已清空。':disk.error?'本机记录需要修复。':kind==='present'?'已找到刚才写入的记录。':'本机有另一份记录。'
    const note=source+'载入前请先导出需保留的进度。'
    ask({
      title:'核对本机记录',
      body:disk.error||raw===null?note:<CompareRecords current={library} incoming={disk.library} label="本机" notice={note}/>,
      backupLabel:rescue&&!status.dirty?'下载原始记录':'导出本页副本',
      ok:'载入本机记录',
      backup:rescue&&!status.dirty?()=>downloadSave(rescue.raw,'原始记录'):()=>exportLibrary(library),
      alternative:raw===null?undefined:{label:'下载本机副本',run:()=>downloadSave(disk.error?raw:serialize(disk.library),'本机副本')},
      run:()=>reload(raw)
    })
  }
  function refresh(){
    if(!status.dirty){reload();return}
    ask({title:'载入本机记录',body:'此窗口的改动还没有保存。如果希望保留这条路线，请先导出本页备份。重新载入会回到主菜单。',ok:'放弃本页更改',backup:()=>exportLibrary(library),run:reload})
  }
  return <section className="save-repair" aria-label="存档检查">
    <h3><AlertTriangle/>{pending?'核对写入结果':file?'导入文件需要检查':item?'保护原始记录':conflict?'本机记录已更新':'检查本机存储'}</h3>
    {blocked&&<p role="alert">{blocked}{status.dirty&&' 新进度仅在此窗口，关闭前请导出备份。'}</p>}
    {item&&<>
      <p>{item.summary}</p>
      {!!item.slots.length&&<ul>{item.slots.map(s=><li key={s} className={/损坏|过新/.test(s)?'bad':''}>{s}</li>)}</ul>}
    </>}
    <div className="restore-actions">
      {pending&&<button className="primary" onClick={reconcile}><RotateCcw/>核对本机记录</button>}
      {rescue&&<button className="soft" onClick={()=>downloadSave(rescue.raw,'原始记录')}><Download/>下载原始记录</button>}
      {item?.copy&&<>
        <button className="soft" onClick={()=>downloadSave(serialize(item.copy!),'可恢复副本')}><Download/>导出可恢复副本</button>
        {!conflict&&!pending&&<button className="primary" onClick={()=>replace(item.copy!)}><ArchiveRestore/>恢复可用进度</button>}
      </>}
      {file&&<button className="quiet" onClick={clear}>放弃导入</button>}
      {conflict&&<button className="soft" onClick={refresh}><RotateCcw/>载入本机记录</button>}
      {status.dirty&&!conflict&&!pending&&!rescue&&<button className="soft" onClick={async()=>{
        if(await update(library,'retry'))toast('已保存本页进度')
      }}><RotateCcw/>重试保存</button>}
    </div>
  </section>
}
