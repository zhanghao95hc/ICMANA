import {version} from './release.ts'
import type {Result} from './vault.ts'

// Never accept a free-form payload here. Message text, save contents, URLs,
// timestamps, account identifiers and character choices stay out of the log.
export const events={
  boot:'启动',save:'本机写入',reload:'重新载入',import:'导入',recover:'救援',
  backup:'备份下载',switch:'切换存档区',script:'画面脚本',asset:'媒体读取',async:'后台任务',audio:'音频设备'
} as const
type EventKey=keyof typeof events
export const results={
  saved:'已核对',conflict:'其他窗口更新',blocked:'需要恢复',unavailable:'存储不可用',
  full:'空间不足',unsafe:'无法协调写入',busy:'正在保存',tooLarge:'超出容量',invalid:'格式不符',
  unverified:'未能核对',request:'已请求',failure:'异常'
} as const satisfies Record<Result|'request'|'failure',string>
export type Signal={event:EventKey,result:keyof typeof results,count:number}
export const topics=['存档与迁移','第一周操作','经营与市场','故事与邀约','画面与排版','音效','其他'] as const
export const impacts=['无法继续','还能继续','改进建议'] as const
export const regularity=['第一次遇到','有时出现','每次出现','不适用'] as const
export type Feedback={topic:typeof topics[number],impact:typeof impacts[number],frequency:typeof regularity[number]}
export const maxSignals=20
export function recorder(){
  const rows:Signal[]=[]
  function track(event:EventKey,result:Signal['result']){
    if(typeof event!=='string'||typeof result!=='string'||!Object.hasOwn(events,event)||!Object.hasOwn(results,result))return
    // High-volume successful autosaves should not push faults out of view.
    const recent=rows.at(-1)
    if(recent?.event===event&&recent.result===result)recent.count=Math.min(999,recent.count+1)
    else{
      rows.push({event,result,count:1})
      if(rows.length>maxSignals)rows.shift()
    }
  }
  return {track,clear:()=>{rows.length=0},copy:()=>rows.map(s=>({...s}))}
}
export const sessionLog=recorder()
export const {track}=sessionLog
export function listenForFaults(){
  window.addEventListener('error',e=>track(e.target===window?'script':'asset','failure'),true)
  window.addEventListener('unhandledrejection',()=>track('async','failure'))
}
export function environment(ua:string,protocol:string,narrow:boolean,tiny:boolean,locks:boolean){
  const ver=ua.match(/Edg\/(\d{1,3})\b/)??ua.match(/Chrome\/(\d{1,3})\b/)
  return {
    browser:ver?(ver[0].startsWith('Edg')?'Edge ':'Chrome ')+ver[1]:'其他',
    platform:/Windows/i.test(ua)?'Windows':/Android/i.test(ua)?'Android':/iPhone|iPad/i.test(ua)?'iOS':
      /Macintosh/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'其他',
    page:protocol==='file:'?'单文件':/^https?:$/.test(protocol)?'网页':'其他',
    viewport:tiny?'短屏':narrow?'窄屏':'常规',
    locks:!!locks
  }
}
export function report(feedback?:Feedback){
  const trimmed=feedback&&topics.includes(feedback.topic)&&impacts.includes(feedback.impact)&&regularity.includes(feedback.frequency)
    ?{topic:feedback.topic,impact:feedback.impact,frequency:feedback.frequency}:undefined
  const info=environment(navigator.userAgent,location.protocol,innerWidth<920,innerHeight<580,!!navigator.locks)
  return JSON.stringify({kind:'silicon-hearts-diagnostics',format:1,version,environment:info,
    events:sessionLog.copy().map(s=>({event:events[s.event],result:results[s.result],count:s.count})),feedback:trimmed},null,2)
}
