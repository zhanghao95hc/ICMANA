import {memo,useLayoutEffect,useRef,useState} from 'react'
import type {KeyboardEvent,PointerEvent} from 'react'
import {cellCount,coordinate,dies,dieSize,fieldHeight,fieldWidth,occupant,placementIssue,reticle} from './foundry.ts'
import type {Die,WaferOrder} from './foundry.ts'
import {catalogue} from './venture.ts'
import {drawReticle,master,plateHeight,plateWidth} from './reticleArt.ts'
import type {Sku} from './venture.ts'

export const DieIcon=memo(function DieIcon({id}:{id:Sku}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const el=ref.current!,img=master(id)
    el.width=img.width;el.height=img.height
    el.getContext('2d')!.drawImage(img,0,0)
  },[id])
  return <span className="die-preview" aria-hidden><canvas ref={ref}/></span>
})
export const Plate=memo(function Plate({order,held=-1}:{order:WaferOrder,held?:number}){
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{drawReticle(ref.current!.getContext('2d')!,order,true,held)},[order,held])
  return <canvas aria-hidden width={plateWidth} height={plateHeight} ref={ref}/>
})
export type Tool='place'|'trim'|'erase'
type Drag={index:number,at:number,base:number,dx:number,dy:number}
type BoardProps={
  order:WaferOrder,ink:Sku,rotated:boolean,tool:Tool,held:number,locked:boolean,
  onCell:(at:number,dragIndex?:number)=>void,remove:(index:number)=>void,rotate:()=>void,
  cancel:()=>void
}
const cells=Array.from({length:cellCount},(_,i)=>i)
const col=(at:number)=>at%fieldWidth
const row=(at:number)=>Math.floor(at/fieldWidth)
export function MaskBoard({order,ink,rotated,tool,held,locked,onCell,remove,rotate,cancel}:BoardProps){
  const pad=useRef<HTMLDivElement>(null)
  const [cursor,point]=useState(0)
  const [hover,mark]=useState<number>()
  const drag=useRef<Drag|null>(null)
  const [moving,move]=useState(-1)
  const tiles=order.tiles,q=reticle(order)
  const locate=(e:PointerEvent)=>{
    const box=pad.current!.getBoundingClientRect()
    const x=Math.floor((e.clientX-box.left)*fieldWidth/box.width)
    const y=Math.floor((e.clientY-box.top)*fieldHeight/box.height)
    return x>=0&&x<fieldWidth&&y>=0&&y<fieldHeight?y*fieldWidth+x:-1
  }
  function down(e:PointerEvent<HTMLButtonElement>,at:number){
    if(locked||e.button!==0||!e.isPrimary)return
    e.currentTarget.setPointerCapture(e.pointerId)
    point(at)
    const index=tool==='place'?occupant(tiles,at):-1
    const base=index<0?at:tiles[index].at
    drag.current={at,index,base,dx:col(at)-col(base),dy:row(at)-row(base)}
    mark(at)
  }
  function offset(at:number,d:Drag){
    if(at<0||col(at)<d.dx||row(at)<d.dy)return -1
    return at-d.dx-fieldWidth*d.dy
  }
  function motion(e:PointerEvent){
    if(locked||!e.isPrimary)return
    const at=locate(e),d=drag.current
    if(d&&d.index>=0&&d.at!==at){move(d.index);mark(offset(at,d))}
    else {move(-1);mark(at)}
  }
  function clear(){
    drag.current=null
    mark(undefined)
    move(-1)
  }
  function up(e:PointerEvent<HTMLButtonElement>){
    if(!e.isPrimary||!drag.current||e.button!==0)return
    const d=drag.current,at=locate(e)
    clear()
    if(at<0)return
    if(d.index>=0&&at!==d.at){
      const to=offset(at,d)
      if(to>=0&&to!==d.base)onCell(to,d.index)
    }else onCell(at)
  }
  function key(e:KeyboardEvent,at:number){
    if(locked)return
    const arrows:Record<string,number>={
      ArrowRight:Math.min(at+1,row(at)*fieldWidth+fieldWidth-1),
      ArrowLeft:Math.max(at-1,row(at)*fieldWidth),
      ArrowUp:Math.max(at-fieldWidth,col(at)),
      ArrowDown:Math.min(at+fieldWidth,cellCount-fieldWidth+col(at))
    }
    if(Object.hasOwn(arrows,e.key)){
      const next=arrows[e.key]
      point(next)
      mark(next)
      pad.current?.querySelectorAll('button')[next].focus({preventScroll:true})
    }else if(e.key.toLowerCase()==='r')rotate()
    else if(e.key==='Delete'||e.key==='Backspace')remove(held>=0?held:occupant(tiles,at))
    else if(e.key==='Escape'&&(held>=0||tool!=='place'))cancel()
    else return
    e.stopPropagation()
    e.preventDefault()
  }
  const active=moving>=0?moving:held
  const ghost:Die=moving>=0?{...tiles[moving],at:hover??0}:{id:ink,at:hover??0,rotated}
  const size=dieSize(ghost.id,ghost.rotated)
  const visible=hover!==undefined&&hover>=0&&tool==='place'&&!locked&&(active>=0||occupant(tiles,hover)<0)
  const error=visible?placementIssue(tiles,ghost,active):''
  const percent=(n:number,m:number)=>100*n/m+'%'
  return <div className="mask-frame">
    <div className="mask-columns" aria-hidden>{cells.slice(0,fieldWidth).map(i=><span key={i}>{coordinate(i)[0]}</span>)}</div>
    <div className="mask-rows" aria-hidden>{cells.slice(0,fieldHeight).map(i=><span key={i}>{i+1}</span>)}</div>
    <div ref={pad} className={'mask-board tool-'+(locked?'locked':tool)} role="group" aria-label="光罩排版，方向键移动，回车放置，R 旋转，删除键移除"
      onPointerMove={motion} onPointerLeave={()=>{if(!drag.current)mark(undefined)}} onPointerCancel={clear}
      onBlur={e=>{if(!pad.current?.contains(e.relatedTarget))mark(undefined)}}>
      <Plate order={order} held={active}/>
      {visible&&<i aria-hidden className={'mask-ghost'+(error?' invalid':'')} style={{
        left:percent(col(ghost.at),fieldWidth),top:percent(row(ghost.at),fieldHeight),
        width:percent(size.w,fieldWidth),height:percent(size.h,fieldHeight),color:error?'#ff9e91':dies[ghost.id].ink
      }}/>}
      {cells.map(at=>{
        const index=q.blocks.findIndex(t=>t.cells.includes(at)),block=q.blocks[index]
        const content=block?catalogue[block.id].name+' · 合格 '+block.good+' 批':'空位'
        const risk=order.trim.includes(at)?' · 已校准':q.weak.includes(at)?' · 弱点':''
        const descr='光罩 '+coordinate(at)+' · '+content+risk
        return <button type="button" key={at} aria-label={descr} title={error||descr}
          tabIndex={!locked&&cursor===at?0:-1} disabled={locked} data-filled={!!block} data-weak={!!risk}
          onPointerDown={e=>down(e,at)} onPointerUp={up} onClick={e=>{if(e.detail===0)onCell(at)}}
          onKeyDown={e=>key(e,at)} onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))mark(at)}}
          onContextMenu={e=>{e.preventDefault();if(!locked&&index>=0)remove(index)}}/>
      })}
    </div>
  </div>
}
