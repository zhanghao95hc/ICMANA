import { createContext, useContext, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import { boardQuote } from './board.ts'
import type { Decision } from './board.ts'
import type { Game, World } from './model.ts'
import type { Mark } from './highlights.ts'
import type { Industry } from './industry.ts'
import { css, useArt } from './ui.tsx'
import { catalogue, clamp, departments, deptIds } from './venture.ts'
import type { Crew, Dept, Growth, Sector, Sku } from './venture.ts'

export type Page='overview'|'campus'|'teams'|'projects'|'sales'|'capital'|'journal'
export type RequestOptions={detail?:string,confirm?:string,then?:()=>void}
export type Management = {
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
const pins=Array.from({length:9},(_,i)=>i)
const traces=['M0 8H10L16 14H24','M0 18H9L16 25H22','M0 33H18','M0 42H14L20 36H25','M3 62L19 46H25','M12 70L30 52V43']
export function Chip({id}:{id:Sku}){
  const spec=catalogue[id], tint=colors[spec.sector]
  return <svg className="v-chip" viewBox="0 0 88 70" aria-hidden="true" style={css({'--tr':tint})}>
    <rect width="88" height="70" rx="5" fill="#0c1625"/>
    <rect width="88" height="70" rx="5" fill={tint} opacity=".093"/>
    {[0,180].map(rot=><g key={rot} transform={'rotate('+rot+' 44 35)'} stroke={tint}>
      {traces.map(path=><path key={path} d={path} opacity=".4" fill="none" strokeWidth=".9"/>)}
      {[4,14,32,52].map((y,i)=><circle key={y} cx={i%2?9:16} cy={y} r="1.4" opacity=".6"/>)}
    </g>)}
    {[0,90,180,270].map(rot=><g key={rot} transform={'rotate('+rot+' 44 35)'} fill="#decbb4">{pins.map(i=><rect key={i} x={27+i*4} y={8} width="2" height="8" rx=".8"/>)}</g>)}
    <rect x="22" y="13" width="44" height="44" fill="#101725" stroke="#777e85" rx="3"/>
    <path d="M25 25V16H63M25 52H63V43" fill="none" stroke={tint} opacity=".5" strokeWidth=".65"/>
    <circle cx="29" cy="20" r="1.6" fill={tint}/>
    <text x="44" y="39" fill={tint} fontSize="13" fontWeight="600" fontFamily="monospace" textAnchor="middle">{spec.code}</text>
    <path d="M34 44H54" stroke="#90989e" strokeWidth="1.3"/>
  </svg>
}

export function Spark({values,color,description}:{values:number[],color:string,description:string}){
  const id=useId()
  const low=Math.min(...values),high=Math.max(...values),len=values.length
  if(len<2)return <span className="v-new-line">积累两周后绘制走势</span>
  const x=(i:number)=>2+i*156/(len-1)
  const y=(v:number)=>high===low?22:38-(v-low)/(high-low)*32
  const path=values.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('')
  return <svg className="v-spark" viewBox="0 0 160 44" role="img" aria-label={description}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity=".32"/><stop offset="100%" stopColor={color} stopOpacity=".01"/></linearGradient></defs>
    <path fill={'url(#'+id+')'} d={path+'V44H2Z'}/>
    <path stroke={color} strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.8" fill="none" d={path}/>
    <circle cx={158} cy={y(values[len-1])} r="2" fill={color}/>
  </svg>
}
