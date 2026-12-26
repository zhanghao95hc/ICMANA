import {memo,useLayoutEffect,useRef} from 'react'
import {filmFor} from './chipSurface.ts'
import type {Chip} from './exhibit.ts'
import {coast,labStats,sequel,statLabel} from './model.ts'
import type {Game} from './model.ts'
import {certGoal} from './enterprise.ts'
import {efficiency,forecastCash,payroll,researchTargets} from './rules.ts'
import {Miniature} from './StudioIcons.tsx'

// The three die drawings are shared with the inspection microscope. This
// top view is a design drawing. It never unlocks the physical exhibit.
const BondMap=memo(function BondMap({id}:{id:Chip}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const c=ref.current!.getContext('2d')!
    c.imageSmoothingQuality='high'
    c.drawImage(filmFor(id),0,0,144,144)
  },[id])
  return <div className="bond-map" aria-hidden="true">
    <svg viewBox="0 0 110 90" fill="none" stroke="currentColor" strokeWidth="1.4">
      {[0,1,2,3].map(i=><g key={i} transform={'rotate('+i*90+' 55 45)'}>
        <path d="M32 18L19 5V-10 M40 18L31 9V0 M48 18V3 M55 17V6 M62 18V0 M70 18L79 9V-8 M78 18L91 5V-10"/>
        <circle cx="48" cy="3" r="1.8"/><circle cx="55" cy="5" r="2.4"/>
      </g>)}
    </svg>
    <canvas width="144" height="144" ref={ref}/>
  </div>
})

type Gauge={label:string,value:number,unit?:string,goal?:number,max?:number}
export function WorkGauge({g,staged:s,lab}:{g:Game,staged:Game,lab:boolean}){
  const family=coast(g)?'bird':sequel(g)?'rail':'tide'
  const targets=researchTargets(g)
  const gauges:Gauge[]=!lab?[
    {label:'可用资金',value:s.cash,unit:'万'},
    {label:'每周固定',value:payroll(s),unit:'万'},
    {label:'士气',value:s.morale,max:100},
    {label:'口碑',value:s.rep,max:100}
  ]:!g.tapeWeek?[
    {label:'研发效率',value:Math.round(efficiency(s)*100),unit:'%'},
    ...labStats.map((k,i)=>({label:statLabel[k],value:s[k],goal:targets?.[i],unit:'%',max:100}))
  ]:[
    {label:'预计良率',value:s.yield,unit:'%',max:99},
    {label:'库存',value:s.stock,unit:'批'},
    {label:'在手订单',value:s.orders,unit:'批'},
    ...(coast(g)?[{label:'建站留货',value:g.isles.reserve,unit:'批'},{label:'预计外售',value:forecastCash(g).ships,unit:'批'}]:
      sequel(g)?[{label:'认证',value:s.company.quality,goal:certGoal(g),max:100,unit:'%'}]:
      [{label:'预计交付',value:forecastCash(g).ships,unit:'批'}])
  ]
  return <div className="work-meter" data-run={lab?family:'ops'} role="group" aria-label="已排日程的进度与库存">
    {lab?<BondMap id={family}/>:<Miniature id="ops"/>}
    {gauges.map(({label,value,unit,goal,max})=><div className="work-value" key={label}>
      <span>{label}</span>
      <b className={goal&&value>=goal?'good':''}>{value}<small>{goal?' / '+goal:''}{unit}</small></b>
      {max&&<div aria-hidden="true" className="work-progress">
        <i style={{width:Math.min(100,100*value/max)+'%'}}/>{goal&&<b style={{left:100*goal/max+'%'}}/>}
      </div>}
    </div>)}
  </div>
}
