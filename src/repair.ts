import {deskPayment} from './operatingIncome.ts'
import {available,currentLines,designs,fixCount,managed,pending,projects,samples} from './arrayLab.ts'
import type {Axis,Design,Lines} from './arrayLab.ts'
import type {Game} from './model.ts'
import {signed} from './model.ts'
import {availablePlan,flag} from './rules.ts'
import {remaining} from './enterprise.ts'
import {deskScene} from './management.ts'
import {aside,scene} from './scenes.ts'

export type Decision='retain'|'license'
export type Operation={axis:Axis,index:number}|'reset'|'submit'
export function repair(g:Game,id:number,act:Operation){
  if(g.phase!=='plan'||!available(g,id))return g
  const prev=currentLines(g,id)
  if(prev.sealed)return g
  let next:Lines
  if(act==='submit'){
    if(pending(prev,id).length)return g
    next={...prev,sealed:true}
  }else if(act==='reset'){
    if(!prev.rows.length&&!prev.cols.length)return g
    next={rows:[],cols:[]}
  }else{
    const {axis,index}=act
    if(!['rows','cols'].includes(axis)||!Number.isInteger(index)||index<0||index>7)return g
    const taken=prev[axis]
    const removing=taken.includes(index)
    if(!removing&&taken.length>=samples[id][axis])return g
    next={...prev,[axis]:removing?taken.filter(i=>i!==index):[...taken,index].sort((a,b)=>a-b)}
  }
  return {...g,repairs:{...g.repairs,[id]:next}}
}
export function projectQuote(g:Game,p:Design,choice:Decision){
  const d=designs[p],retain=choice==='retain'
  const cash=retain?-d.cost:d.fee
  const reason=g.phase!=='plan'?'请返回工作室':g.week<d.open?'第 '+d.open+' 周开放':
    managed(g,p)?'已结项':fixCount(g,p)<3?'完成三块样片后选择':
    !remaining(g)?'本周事务已用完':g.cash+cash<0?'资金不足':
    retain&&availablePlan({...g,cash:g.cash+cash}).length!==g.plan.length?'为已排日程预留资金':''
  return {cash,reason}
}
export const nextDesign=(g:Game)=>projects.find(p=>available(g,p*3)&&!managed(g,p))??projects.filter(p=>available(g,p*3)).at(-1)??0
export function releaseDesign(g:Game,p:Design,choice:Decision):Game{
  if(!projects.includes(p)||(choice!=='retain'&&choice!=='license'))return g
  const q=projectQuote(g,p,choice)
  if(q.reason)return g
  const n=structuredClone(g)
  const live=choice==='retain'
  const d=designs[p]
  flag(n,choice+'-'+p)
  n.cash+=q.cash
  deskPayment(n,q.cash)
  n.company.spent++
  n.entries.push('晶圆修复 · '+d.name+'　'+(live?'自研投用':'授权转让')+' '+signed(q.cash)+' 万'+(live?' · '+d.effect:''))
  return deskScene(n,scene(p===0?'chip':p===1?'bridge':'beacon',d.owner,{
    place:d.name+' · 三张修复图',
    lines:[aside([
      '印在纸上的坏点，正跟窗外浮标闪烁的红光叠在一起。沈知微把最后一张图夹上灯箱。',
      '时标一条条排进缓冲区。夏岚在本子上划掉了最后一个没抄完的时间。',
      '纸带从桌沿垂下来，林听雨剪走画着鸟的一小截，贴在自己的笔记本上。'
    ][p]),live?d.kept:d.sold]
  }))
}
