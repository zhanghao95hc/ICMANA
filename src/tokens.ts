import type {Lead} from './model.ts'

// A physical memento can be displayed in either office. The owner benefits
// most when the player arranges the piece near her actual seat.
export const tokens={
  shen:{key:'reels',name:'双盘录音机'},
  xia:{key:'bicycle',name:'柠檬单车'},
  xu:{key:'jukebox',name:'街角点唱机'},
  lin:{key:'cyanotype',name:'蓝晒画架'},
  chi:{key:'lagoon',name:'玻璃潮汐灯'},
  tao:{key:'cinema',name:'袖珍放映机'}
} as const
export const forPair=(id:Lead)=>({
  name:tokens[id].name,cost:0,cat:'装饰',info:'两人计划的纪念品。三格内舒适 +6，制作者的工位在附近时，她的专注再加 9。点击回看计划。'
}) as const
export const souvenirs={
  reels:forPair('shen'),bicycle:forPair('xia'),jukebox:forPair('xu'),
  cyanotype:forPair('lin'),lagoon:forPair('chi'),cinema:forPair('tao')
} as const
export type Token=keyof typeof souvenirs
export function isToken(v:string):v is Token{return Object.hasOwn(souvenirs,v)}
