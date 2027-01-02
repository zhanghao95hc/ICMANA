import type { Mask, Shuttle } from './foundry.ts'
import type { Plan } from './outlook.ts'
import { packages } from './packageSurface.ts'
import { drawProduct } from './productModel.ts'
import { canvas } from './isometric.ts'
import { createContext, memo, useContext, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import { boardQuote } from './board.ts'
import type { Decision } from './board.ts'
import type { Game, World } from './model.ts'
import type { Mark } from './highlights.ts'
import type { Industry } from './industry.ts'
import { useArt } from './ui.tsx'
import { clamp, departments, deptIds } from './venture.ts'
import type { Crew, Dept, Growth, Sector, Sku } from './venture.ts'

export type Page='cell'|'phone'|'spot'|'orders'|'overview'|'campus'|'teams'|'projects'|'sales'|'capital'|'journal'|'fab'|'outlook'|'review'|'clients'
export type RequestOptions={detail?:string,confirm?:string,then?:()=>void}
export type Workpad={week:number,layout?:{run:Shuttle,mask:Mask},trial?:Plan,trigger?:{id:Sku,week:number,title:string}}
export type Management = {
  pad:Workpad,stash:(part:Partial<Workpad>)=>void,
  g:Game,b:Growth,f:Industry,editable:boolean,week:number,pick:Sku,
  mark?:Mark,go:(page:Page,id?:Sku,mark?:Mark)=>void,select:(id:Sku)=>void,act:(d:Decision,options?:RequestOptions)=>void
}
export const Firm=createContext<Management|null>(null)
export const useFirm=()=>useContext(Firm)!
export const money=(n:number)=>n.toLocaleString('zh-CN')+' 万'
export const change=(n:number)=>n===0?'0':(n>0?'+':'−')+Math.abs(n).toLocaleString('zh-CN')
export const tone=(n:number)=>n>0?'good':n<0?'bad':''
export const colors:Record<Sector,string>={wear:'#8de3cb',plant:'#ffbe91',drive:'#b9baff',edge:'#87c9fb'}
export function Value({caption,children,highlight=''}:{caption:string,children:ReactNode,highlight?:string}){
  return <div className="v-number"><small>{caption}</small><strong className={highlight}>{children}</strong></div>
}
export function Meter({value,max=100,color,label}:{value:number,max?:number,color?:string,label:string}){
  return <span className="v-meter" role="meter" aria-label={label} aria-valuenow={clamp(value,0,max)} aria-valuemax={max}>
    <i style={{width:clamp(value/(max||1)*100,0,100)+'%',background:color}}/>
  </span>
}
export function Stepper({label,value,set,min=0,max=999}:{label:string,value:number,set:(v:number)=>void,min?:number,max?:number}){
  // Entering 14 with a minimum of 8 must allow the intermediate "1".
  const [draft,edit]=useState<string|null>(null)
  const commit=(raw:string)=>{
    const v=+raw
    if(raw&&Number.isFinite(v))set(clamp(Math.trunc(v),min,max))
    edit(null)
  }
  return <div className="v-step">
    <button aria-label={'减少'+label} disabled={value<=min} onClick={()=>set(Math.max(min,value-1))}><Minus/></button>
    <input type="number" min={min} max={max} step={1} inputMode="numeric" aria-label={label} value={draft??value}
      onFocus={e=>e.target.select()} onChange={e=>{
        const raw=e.target.value,n=e.target.valueAsNumber
        edit(raw)
        if(Number.isInteger(n)&&n>=min&&n<=max)set(n)
      }} onBlur={e=>commit(e.target.value)}
      onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}}}/>
    <button aria-label={'增加'+label} disabled={value>=max} onClick={()=>set(Math.min(max,value+1))}><Plus/></button>
  </div>
}
export function CrewTag({k}:{k:Dept}){
  return <span className="v-tag"><i style={{background:departments[k].color}}/>{departments[k].name}</span>
}
export function CrewStripe({crew,capacity}:{crew:Crew,capacity:number}){
  return <span className="v-stripe">{deptIds.map(k=><i key={k} style={{width:crew[k]/(capacity||1)*100+'%',background:departments[k].color}}/>)}</span>
}
export function DecisionButton({d,options,children,kind='primary',lockText=false}:{d:Decision,options?:RequestOptions,children:ReactNode,kind?:string,lockText?:boolean}){
  const {g,act}=useFirm()
  const {reason}=boardQuote(g,d)
  return <button className={kind} title={reason||undefined} disabled={!!reason} onClick={()=>act(d,options)}>
    {lockText&&reason?reason:children}
  </button>
}
export function LinkTo({page,id,children}:{page:Page,id?:Sku,children:ReactNode}){
  const {go}=useFirm()
  return <button className="v-link" onClick={()=>go(page,id)}>{children}<ArrowRight/></button>
}
export function Panorama({art,children,variant=''}:{art:World,children:ReactNode,variant?:string}){
  const image=useArt()
  return <div className={'v-scene '+variant}><img src={image(art)} alt=""/><div>{children}</div></div>
}
const smallChips=new Map<Sku,HTMLCanvasElement>()
export const Chip=memo(function Chip({id,large=false}:{id:Sku,large?:boolean}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const el=ref.current!,c=el.getContext('2d')!
    const draw=(ctx:CanvasRenderingContext2D)=>drawProduct(ctx,id,packages[id].angle,large?.79:.88,1,0,{},true)
    if(large)draw(c)
    else{
      let plate=smallChips.get(id)
      if(!plate){
        plate=canvas(el.width,el.height)
        draw(plate.getContext('2d')!)
        smallChips.set(id,plate)
      }
      c.clearRect(0,0,el.width,el.height)
      c.drawImage(plate,0,0)
    }
  },[id,large])
  return <canvas aria-hidden className="v-chip" ref={ref} width={large?672:240} height={large?490:192}/>
})

export function Spark({values,color,description,forecast=false}:{values:number[],color:string,description:string,forecast?:boolean}){
  const id=useId()
  const low=Math.min(...values),high=Math.max(...values),len=values.length
  if(len<2)return <span className="v-new-line">积累两周后绘制走势</span>
  const x=(i:number)=>2+i*156/(len-1)
  const y=(v:number)=>high===low?22:38-(v-low)/(high-low)*32
  const points=values.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1))
  const path=points.join('')
  const end=forecast?len-2:len-1
  return <svg className="v-spark" viewBox="0 0 160 44" role="img" aria-label={description}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity=".32"/><stop offset="100%" stopColor={color} stopOpacity=".01"/></linearGradient></defs>
    <path fill={'url(#'+id+')'} d={path+'V44H2Z'}/>
    <path stroke={color} strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.8" fill="none" d={points.slice(0,end+1).join('')}/>
    {forecast&&<>
      <circle cx={x(end)} cy={y(values[end])} r="2.8" fill={color}/>
      <path d={'M'+x(end)+' '+y(values[end])+points.at(-1)} stroke={color} strokeDasharray="3 3" fill="none" strokeWidth="1.7"/>
    </>}
    <circle cx={158} cy={y(values[len-1])} r="2" fill={color}/>
  </svg>
}
