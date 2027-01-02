import type {Game,Frame} from './model.ts'
import {advance} from './engine.ts'

// Versioned, local paragraph identity. A scene image or an entry in the
// transcript does not prove that a player stayed to read it. Unknown = unread.
export const markLimit=4096
const signature=(f:Frame)=>[f.place,f.art,f.who,f.text]
export function paragraph(g:Game){
  if(g.phase!=='read'||!g.script[0]||g.script[0].options)return
  const line=g.script[0],history=g.history
  const prior=history.at(-2)
  let start=history.length-1,branch:Frame|undefined
  for(let j=start-1;j>=0&&history[j].place===line.place;j--){
    if(!branch&&history[j].who==='me')branch=history[j]
    start=j
  }
  const value=JSON.stringify([1,!!g.ledger,g.route,g.partner,signature(line),history.length-start,
    branch&&signature(branch),prior?.place===line.place?signature(prior):undefined])
  // Compact two independent 32-bit string checksums for bounded save size.
  let a=2166136261,b=5381
  for(let i=0;i<value.length;i++){
    const c=value.charCodeAt(i)
    a=Math.imul(a^c,16777619)
    b=Math.imul(b,33)^c
  }
  return 'a'+[a,b].map(x=>(x>>>0).toString(36).padStart(7,'0')).join('')
}
export function markRead(old:string[]|undefined,g:Game){
  const id=paragraph(g)
  if(!id||old?.includes(id))return old
  return [...(old??[]).slice(1-markLimit),id]
}
export function readList(data:unknown):string[]|undefined{
  if(!Array.isArray(data)||!data.length||data.length>markLimit||!data.every(id=>typeof id==='string'&&/^a[a-z0-9]{14}$/.test(id)))return
  return [...new Set(data)]
}
export function fastRead(g:Game,marks?:readonly string[]){
  const seen=marks&&new Set(marks)
  let n=g
  for(let i=0;i<200&&n.phase==='read'&&!n.script[0].options;i++){
    if(seen&&!seen.has(paragraph(n)!))break
    n=advance(n)
  }
  return n
}
