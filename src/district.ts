import {byDept,campuses,count,deptIds} from './venture.ts'
import type {Campus,Crew,Dept,Site} from './venture.ts'

export const visibleFloors=7
export type Storey={index:number,shared:boolean,seats:number,jobs:(Dept|null)[],crew:Crew,free:number}

// Keep seat order identical in the scene, the occupancy table and the office
// tower. Never allocate a city-sized array for a long-running company.
export function deskDepartment(crew:Crew,index:number):Dept|null{
  for(const id of deptIds){
    if(index<crew[id])return id
    index-=crew[id]
  }
  return null
}
export function siteLevels(site:Site,park:Campus,seats:number,offset=0){
  const per=campuses[site].seats
  const shared=seats-per*park.floors
  const base=Number(shared>0)
  const levels=park.floors+base
  const start=Math.max(0,levels-visibleFloors-Math.max(0,Math.trunc(offset)))
  const end=Math.min(levels,start+visibleFloors)
  const floors:Storey[]=[]
  for(let i=start;i<end;i++){
    const main=i===0&&base===1
    const width=main?shared:per
    const first=main?0:shared+(i-base)*per
    const jobs=Array.from({length:width},(_,n)=>deskDepartment(park.crew,n+first))
    const crew=byDept(k=>jobs.filter(v=>v===k).length)
    floors.push({index:i+1-base,shared:main,seats:width,jobs,crew,free:width-count(crew)})
  }
  return {shared,levels,start,end,floors}
}
export type SiteLevels=ReturnType<typeof siteLevels>
