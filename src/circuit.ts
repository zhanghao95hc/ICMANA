import type { Effect } from './model.ts'

// N E S W use one bit each. The board always takes a signal from the left of
// the first tile and delivers it on the right of the bottom-right tile.
export const cols=5, rows=4
export const dirs=[1,2,4,8]
export function rotate(mask:number){ return ((mask<<1)&15)|(mask>>3) }
export function neighbor(i:number,dir:number){
  if(dir===1)return i>=cols?i-cols:-1
  if(dir===2)return i%cols<cols-1?i+1:-1
  if(dir===4)return i<cols*(rows-1)?i+cols:-1
  return i%cols>0?i-1:-1
}
export const levels = [
  {name:'前置放大',week:1,path:[0,1,6,7,8,13,18,19], reward:{design:12,rep:2}},
  {name:'差分采样',week:4,path:[0,5,10,11,6,1,2,3,8,7,12,17,18,19],reward:{layout:12,verify:9}},
  {name:'回流通道',week:8,path:[0,1,2,7,6,5,10,15,16,11,12,17,18,13,8,3,4,9,14,19],reward:{verify:10,rep:6}}
] as const
export function reward(level:number,taped:boolean):Effect{
  return taped?{yield:level===2?8:4,rep:3}:levels[level].reward
}
export function circuitFor(index:number){
  const route:readonly number[]=levels[index].path
  const answer = Array.from({length:rows*cols},()=>0)
  route.forEach((i,k)=>{
    let bits= (k===0?8:0) | (k===route.length-1?2:0)
    for(const d of dirs){
      const j=neighbor(i,d)
      if(j>=0 && (route[k-1]===j || route[k+1]===j))bits|=d
    }
    answer[i]=bits
  })
  return answer
}
export function createBoard(level:number){
  const solved=circuitFor(level)
  return solved.map((v,i)=>{
    if(!v)return (i*3+level)%5===1?0:[9,5,6,12,3,10][(i*7+level)%6]
    let mask=v
    const offset=(i*i+level+i*5)%3===1&&i!==0?0:(i+level)%2?3:1
    for(let k=0;k<offset;k++)mask=rotate(mask)
    return mask
  })
}
export function trace(masks:readonly number[]){
  const visit=new Set<number>()
  const stack=masks[0]&8?[0]:[]
  while(stack.length){
    const i=stack.pop()!
    if(visit.has(i))continue
    visit.add(i)
    for(const d of dirs){
      const j=neighbor(i,d)
      if(j>=0 && (masks[i]&d) && (masks[j]&rotate(rotate(d))))stack.push(j)
    }
  }
  const end=rows*cols-1
  return {visit,on:visit.has(end)&&Boolean(masks[end]&2)}
}
export function nextHint(level:number, masks:number[]){
  const answer=circuitFor(level)
  return levels[level].path.find(i=>masks[i]!==answer[i])
}
