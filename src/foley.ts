import type {Game,Options} from './model.ts'

export const soundNames={
  plan:'排入日程',undo:'撤销日程',paid:'收到回款',post:'来信',tape:'流片',bye:'告别'
} as const
export type Cue=keyof typeof soundNames
export type Source=Cue|'room'
export const soundIds=Object.keys(soundNames) as Cue[]
export const levels=(o:Options)=>({
  // Old profiles which set music to zero had no audible output.
  effects:o.effects??(o.music?46:0),room:o.room??0
})
export function changeCue(before:Game|null,next:Game):Cue|undefined{
  if(!before||before===next||next.week<before.week)return
  if(next.phase==='end'&&before.phase!=='end')return 'bye'
  if(next.tapeWeek&&next.tapeWeek<=10&&!before.tapeWeek)return 'tape'
  if(next.phase==='report'&&before.phase!=='report'){
    const b=next.reports.at(-1)?.budget
    if((b?.received??0)+(b?.fees??0)+(b?.job??0)>0||
        next.growth?.history.at(-1)?.week===next.week&&next.growth.history.at(-1)!.receipts>0)return 'paid'
  }
  if(before.growth?.after&&next.growth?.after&&next.growth.after.week>before.growth.after.week){
    const close=next.growth.history.at(-1)
    if(close?.receipts||close?.core)return 'paid'
  }
  if(before.company.mail.length<next.company.mail.length)return 'post'
  if(next.phase==='plan'&&before.phase==='plan'&&before.week===next.week){
    if(next.plan.length<before.plan.length)return 'undo'
    if(next.plan.length>before.plan.length||next.plan.some((a,i)=>a.id!==before.plan[i]?.id||a.person!==before.plan[i]?.person))return 'plan'
  }
}

// Object foley made entirely from filtered noise. [start, duration, attack,
// low-pass frequency, high-pass frequency, level, decay, optional end low-pass].
// The control surfaces use distinct paper, wood and mechanical envelopes.
type Layer=[number,number,number,number,number,number,number,number?]
const sounds:Record<Source,Layer[]>={
  plan:[[0,.056,.002,4200,620,.16,6],[.011,.087,.003,950,90,.32,5],[.061,.043,.001,3200,240,.10,7]],
  undo:[[0,.16,.033,4300,1550,.068,1.4,1100],[.064,.076,.002,1900,280,.22,5]],
  paid:[[0,.148,.02,5600,1200,.046,.6,2400],[.04,.08,.004,1700,240,.14,3],[.156,.103,.001,2100,320,.22,6],
    [.16,.145,.002,630,68,.36,4],[.212,.081,.001,4100,900,.067,4]],
  post:[[0,.17,.082,2500,1110,.065,2.4,6200],[.096,.212,.046,6500,1300,.072,2,1900],
    [.164,.079,.002,3200,520,.115,5],[.228,.102,.004,1070,140,.20,3]],
  tape:[[0,.092,.002,2900,650,.16,7],[.01,.43,.16,470,76,.18,.9,2300],[.29,.20,.11,3900,980,.06,2,820],
    [.411,.085,.001,5200,670,.14,6],[.421,.17,.002,900,90,.34,5]],
  bye:[[0,.68,.28,1500,70,.13,1.4,340],[.23,.405,.17,3600,600,.037,2.8,1300],
    [.47,.094,.004,1760,290,.12,4],[.48,.32,.007,510,70,.27,4],[.62,.16,.013,1250,120,.084,4]],
  room:[[0,10,.01,310,48,.12,0],[0,10,.01,940,440,.026,0],[1.12,.116,.003,2500,340,.021,7],
    [1.26,.085,.002,1400,460,.024,5],[1.34,.088,.003,1900,370,.018,7],[1.8,.091,.002,750,90,.036,5],
    [3.65,1.85,.58,780,160,.034,1.5,440],[6.72,.196,.07,3200,900,.016,2,1350],[8.35,.1,.002,1500,420,.018,6]]
}
export function renderSound(id:Source,rate:number){
  const layers=sounds[id],loop=id==='room'
  const size=Math.ceil(Math.max(...layers.map(l=>l[0]+l[1]))*rate)
  const pcm=new Float32Array(size)
  let rand=937+Object.keys(sounds).indexOf(id)*397
  const coeff=(hz:number)=>1-Math.exp(-2*Math.PI*hz/rate)
  for(const [at,duration,attack,hz,cut,volume,decay,to] of layers){
    let low=0,high=0
    const length=Math.floor(rate*duration),start=Math.floor(rate*at)
    const alpha=coeff(hz),beta=coeff(cut),slope=(coeff(to??hz)-alpha)/length
    for(let i=0;i<length;i++){
      rand=(Math.imul(rand,1664525)+1013904223)|0
      const t=i/length
      low+=(alpha+slope*i)*(rand/2147483648-low)
      high+=beta*(low-high)
      const envelope=decay?Math.min(1,i/(attack*rate))*Math.pow(1-t,decay):1
      pcm[start+i]+=(low-high)*volume*envelope
    }
  }
  if(loop){
    // Fold the tail under the opening, so the air vent never has a seam.
    const overlap=Math.floor(rate*.38)
    for(let i=0;i<overlap;i++){
      const theta=i/overlap*Math.PI/2
      pcm[i]=pcm[size-overlap+i]*Math.cos(theta)+pcm[i]*Math.sin(theta)
    }
    return pcm.slice(0,size-overlap)
  }
  return pcm
}
