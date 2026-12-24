import type { BenchSetting, Game, Route } from './model.ts'
import { has, effectsText } from './model.ts'
import { applyEffect, availablePlan, limited } from './rules.ts'

// Fictional operating points of the WL-01. Units are µA, pF, µW, kHz and
// µV RMS. These constraints and curves serve the game, not a PDK or SPICE.
export const capacitors=[1,1.5,2.2,3.3,4.7]
export const baseSetting:BenchSetting={bias:60,cap:1.5,chop:false}
export const requirements={
  harbor:{power:128,band:5,noise:17,fee:18},
  ocean:{power:216,band:6,noise:10,fee:26}
} as const
export function validSetting(v:unknown):v is BenchSetting{
  if(!v||typeof v!=='object'||Array.isArray(v))return false
  const s=v as BenchSetting
  return Number.isInteger(s.bias)&&s.bias>=20&&s.bias<=100&&s.bias%10===0&&capacitors.includes(s.cap)&&typeof s.chop==='boolean'
}
const decimal=(n:number)=>Math.round(n*10)/10
export function measure({bias,cap,chop}:BenchSetting){
  const power=Math.round(28+1.8*bias+(chop?36:0))
  const band=(4.8+.15*bias)/cap*(chop?.89:1)
  const noise=Math.sqrt(band*(1200/bias+5)+(chop?4:64))*(chop?.79:1)
  return {power,band:decimal(band),noise:decimal(noise)}
}
export type Reading=ReturnType<typeof measure>
export function assess(route:Route,reading:Reading) {
  const need=requirements[route]
  const power=reading.power<=need.power
  const band=reading.band>=need.band
  const noise=reading.noise<=need.noise
  return {power,band,noise,pass:power&&band&&noise}
}
export function attenuation(freq:number,band:number){
  return -10*Math.log10(1+(freq/band)**2)
}
export function adjust(g:Game,s:BenchSetting):Game{
  if(g.phase!=='plan'||has(g,'bench')||!validSetting(s))return g
  return {...g,bench:{...s}}
}
export function acceptBench(g:Game):Game{
  if(g.phase!=='plan'||has(g,'bench')||!validSetting(g.bench)||!assess(g.route,measure(g.bench)).pass)return g
  const out=structuredClone(g)
  const e=limited(out,{flag:'bench',cash:requirements[g.route].fee,rep:4,...(g.tapeWeek?{yield:3}:{})})
  applyEffect(out,e)
  out.plan=availablePlan(out)
  out.entries.push('前端调试验收　'+effectsText(e)+(g.tapeWeek?'':'  ·  首批良率+3%'))
  return out
}

export function recommendation(route:Route,s:BenchSetting){
  // Offer a single change toward the nearest feasible operating point.
  let best=s
  let cost=Infinity
  for(let bias=20;bias<=100;bias+=10)for(const cap of capacitors)for(const chop of [false,true]){
    const trial={bias,cap,chop}
    if(!assess(route,measure(trial)).pass)continue
    const d=Math.abs(bias-s.bias)/10+Math.abs(capacitors.indexOf(cap)-capacitors.indexOf(s.cap))+(chop!==s.chop?1:0)
    if(d<cost){best=trial;cost=d}
  }
  if(best.chop!==s.chop)return {id:'xia' as const,change:{chop:best.chop},text:best.chop?'把斩波稳零打开，再看噪声那一栏。电池多耗一点，我来替你盯着。':'关掉斩波试试。少了这部分开销，咱们就能多留一点电流给前端。'}
  if(best.bias!==s.bias)return {id:'shen' as const,change:{bias:best.bias},text:'偏置电流先'+(s.bias>best.bias?'降':'升')+'到 '+best.bias+' µA。看，曲线转弯的位置也跟着动了。'}
  if(best.cap!==s.cap)return {id:'lin' as const,change:{cap:best.cap},text:'试一下 '+best.cap+' pF 的反馈电容。'+(s.cap<best.cap?'带宽收窄一点，带内噪声也会小些。':'把拐点往右推一推，别把客户要的频率也滤掉了。')}
  return {id:'xu' as const,change:{},text:'三栏全都过线了。你点一下提交，验收款我来催。'}
}
