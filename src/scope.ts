// Deliberately small fictional recordings for the case notebook. The two
// channels have one time base. View options never change the campaign state.
export const ticks=[16,48,80]
export const timeSpan=96
export type TestMode={load:boolean,separate:boolean,reworked:boolean}
export function sample(t:number,mode:TestMode){
  const age=(t-ticks[0]+32)%32
  const led=age>=0&&age<1
  const sea=mode.load?0:(Math.sin(t*4.01)+.42*Math.sin(t*14.1)+.82*Math.sin(t*2.82))*(.075+.037*Math.cos(t*.72))
  const noise=.012*Math.cos(t*23.7)+.008*Math.sin(t*37.71)
  const transient=mode.reworked||mode.separate?0:.93*Math.exp(-age*3.3)*Math.cos(age*5.4)
  return {voltage:Math.round((sea+noise+transient)*100)/100,led}
}
export function capture(mode:TestMode){
  const points=Array.from({length:timeSpan*12+1},(_,i)=>sample(i/12,mode))
  return {points,peak:Math.max(...points.map(x=>Math.abs(x.voltage)))}
}
