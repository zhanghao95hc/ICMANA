import {has} from './model.ts'
import type {Game} from './model.ts'

// These are stylised SRAM subarrays. A row or column substitution covers every
// bad cell on that line. Sealed samples cannot be counted or sold twice.
export const designs=[
  {name:'浅湾',part:'波形缓存',client:'临津港务所',open:3,cost:36,fee:16,intro:'把浮标听到的水声暂存下来，在它醒来之前也能留下最初的几秒。',effect:'后续每次量产节约 6 万。',
    owner:'shen',kept:'好。这次能听见船头入水，连第一声也没漏。',sold:'港务所想在记录里找老船的汽笛。图纸我寄过去了，咱们等回信。'},
  {name:'长桥',part:'时标队列',client:'栖川桥检班',open:13,cost:76,fee:28,intro:'两端试车常在同一分钟上报。把来电依次排好，再也不用靠人抄第二遍。',effect:'即刻增加 1 次每周公司事务，可与分部叠加。',
    owner:'xia',kept:'试车单自己排队了。今天多出来这点空，你打算怎么花？',sold:'检修班给这套队列起了个外号，叫不打盹的小张。真正的小张下班啦。'},
  {name:'望潮',part:'鸟鸣索引',client:'折青观测站',open:23,cost:105,fee:42,intro:'给每一段鸟鸣打上来源和时间。研究站愿意按开机站点另付检索服务费。',effect:'每个正常采集的站点每周再收 4 万服务费。',
    owner:'lin',kept:'不用从头听上六个小时。轻轻点一下，所有的鸟就排着队飞过来了。',sold:'研究所刚打电话来，说检索回来的第一条记录，是船长在学鸟叫。'}
] as const
export type Design=0|1|2
export const projects=[0,1,2] as const
export type Lines={rows:number[],cols:number[],sealed?:true}
export type Repairs=Partial<Record<number,Lines>>
export const samples=[
  {rows:1,cols:1,faults:[10,26,32,34,39]},
  {rows:2,cols:1,faults:[13,15,16,21,23,42,50]},
  {rows:1,cols:2,faults:[19,27,31,43,52,55,59]},
  {rows:2,cols:2,faults:[4,7,8,38,48,54,58,63]},
  {rows:2,cols:2,faults:[9,12,25,26,36,37,45,52,60]},
  {rows:2,cols:3,faults:[4,6,16,18,20,21,22,37,39,56,63]},
  {rows:3,cols:2,faults:[0,11,14,16,19,22,27,30,52,56,60]},
  {rows:3,cols:3,faults:[8,22,36,38,40,41,44,46,47,49,51,52,57,61]},
  {rows:3,cols:3,faults:[1,6,7,8,9,15,16,21,22,24,27,29,55,62]}
]
export type Axis='rows'|'cols'
export const rowName=(row:number)=>'ABCDEFGH'[row]
export const laneName=(axis:Axis,i:number)=>axis==='rows'?rowName(i)+' 行':(i+1)+' 列'
export const address=(at:number)=>rowName(at>>3)+(at%8+1)
export const currentLines=(g:Game,id:number):Lines=>g.repairs?.[id]??{rows:[],cols:[]}
export const pending=(v:Lines,id:number)=>samples[id].faults.filter(at=>!v.rows.includes(at>>3)&&!v.cols.includes(at%8))
export const fixCount=(g:Game,p:Design)=>[0,1,2].filter(i=>currentLines(g,p*3+i).sealed).length
export const managed=(g:Game,p:Design)=>has(g,'retain-'+p)?'retain':has(g,'license-'+p)?'license':undefined
export const available=(g:Game,id:number)=>Number.isInteger(id)&&id>=0&&id<samples.length&&g.week>=designs[Math.floor(id/3)].open
export function sampleHint(v:Lines,id:number){
  const board=samples[id]
  const left=pending(v,id)
  if(!left.length)return '所有坏点都已覆盖。提交这块样片的修复图。'
  // Each substitution in any complete repair must hit one of the two
  // crossing lines at the next uncovered cell. Try both continuations.
  function finish(a:Lines):Lines|undefined{
    const cell=pending(a,id)[0]
    if(cell===undefined)return a
    if(a.rows.length<board.rows){
      const answer=finish({...a,rows:[...a.rows,cell>>3]})
      if(answer)return answer
    }
    if(a.cols.length<board.cols)return finish({...a,cols:[...a.cols,cell%8]})
  }
  const solution=finish(v)
  if(!solution)return '按现在的分配，余下的备用线不够。再点一次选中的线撤回，或清空重试。'
  const axis=solution.rows.length>v.rows.length?'rows':'cols'
  const index=solution[axis][v[axis].length]
  const saved=left.filter(n=>(axis==='rows'?n>>3:n%8)===index)
  return '可以换掉 '+laneName(axis,index)+'，修好 '+saved.map(address).join('、')+'。现在还剩 '+left.length+' 处。'
}
export function repairOK(g:Game){
  const data=g.repairs
  if(data!==undefined){
    if(!data||typeof data!=='object'||Array.isArray(data))return false
    for(const [key,v] of Object.entries(data)){
      const k=Number(key)
      if(!available(g,k)||String(k)!==key||!v||v.sealed!==undefined&&v.sealed!==true)return false
      for(const axis of ['rows','cols'] as const){
        const a=v[axis]
        if(!Array.isArray(a)||a.length>samples[k][axis]||new Set(a).size!==a.length||!a.every(i=>Number.isInteger(i)&&i>=0&&i<8))return false
      }
      if(v.sealed&&pending(v,k).length)return false
    }
  }
  return projects.every(p=>!managed(g,p)||fixCount(g,p)===3&&!(has(g,'retain-'+p)&&has(g,'license-'+p)))
}
