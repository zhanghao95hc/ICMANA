import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Building2, Expand, Moon, Sun, X } from 'lucide-react'
import { campuses, count, departments, deptIds } from './venture.ts'
import type { Campus, Crew, Site } from './venture.ts'
import { useUI } from './ui.tsx'
import { CrewStripe, CrewTag } from './firmUI.tsx'
import { siteLevels, visibleFloors } from './district.ts'
import type { SiteLevels } from './district.ts'
import { districtSky, districtMotion, cityWidth, cityHeight } from './districtSky.ts'
import { estate } from './districtArt.ts'

type View={site:Site,park:Campus,seats:number,draft?:Crew}
type Picture={site:Site,rows:SiteLevels,night:boolean,proposed?:boolean,focus?:number,caption:string,still?:boolean}
function Picture({site,rows,night,proposed,focus,caption,still}:Picture){
  const canvas=useRef<HTMLCanvasElement>(null)
  const {library:{settings},layer}=useUI()
  const fixed=still||settings.reduce||layer!=='firm'
  const sky=useMemo(()=>districtSky(site,night),[site,night])
  useLayoutEffect(()=>{
    const el=canvas.current!,c=el.getContext('2d')!
    const layer=estate({night,site,rows,proposed,focus})
    let timer=0,visible=false
    function draw(t:number){
      c.drawImage(sky,0,0)
      districtMotion(c,site,night,t)
      c.drawImage(layer,0,0)
    }
    draw(0)
    if(fixed)return
    function refresh(){
      if(visible&&!document.hidden)draw(performance.now()/1000)
    }
    const watch=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      window.clearInterval(timer)
      if(visible){refresh();timer=window.setInterval(refresh,60)}
    })
    watch.observe(el)
    return ()=>{watch.disconnect();window.clearInterval(timer)}
  },[site,rows,night,fixed,sky,proposed,focus])
  return <canvas role="img" aria-label={caption} width={cityWidth} height={cityHeight} ref={canvas}/>
}

function Observatory({site,park,seats,draft,close}:{close:()=>void}&View){
  const [night,darken]=useState(site==='island')
  const [proposed,add]=useState(false)
  const [offset,page]=useState(0)
  const [focus,mark]=useState<number>()
  const root=useRef<HTMLDialogElement>(null)
  const spec=campuses[site]
  const crew=draft??park.crew
  const total=seats+(proposed?spec.seats:0)
  const rows=useMemo(()=>siteLevels(site,{floors:park.floors+Number(proposed),crew},total,offset),[site,park.floors,proposed,crew,total,offset])
  const summary=(draft?'人员预览 · ':'')+count(crew)+' 人 / '+total+' 席'
  const maxOffset=Math.max(0,rows.levels-visibleFloors)
  const selected=rows.floors.find(f=>f.index===focus)
  const shown=selected?.crew??crew,capacity=selected?.seats??total
  const used=count(shown)
  useLayoutEffect(()=>{
    const dialog=root.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  function step(n:number){mark(undefined);page(Math.max(0,Math.min(maxOffset,offset+n)))}
  return <dialog className="park-sheet" ref={root} aria-label="园区楼层导览"
    onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation()}}
    onClose={close} onClick={e=>{
      if(e.target!==e.currentTarget)return
      const b=e.currentTarget.getBoundingClientRect()
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)root.current?.close()
    }}>
    <div className="park-head">
      <div><h3>{spec.place}</h3><small>{summary}　/　{proposed?'加租后周租':'周租'} {(park.floors+Number(proposed))*spec.rent} 万</small></div>
      <button className="soft" aria-pressed={night} onClick={()=>darken(!night)}>{night?<Sun/>:<Moon/>}{night?'日间':'夜景'}</button>
      <button className="soft" disabled={park.floors>=100000} aria-pressed={proposed} onClick={()=>{add(!proposed);step(-offset)}}><Building2/>{proposed?'还原楼层':'扩租预览'}</button>
      <button className="icon-button" aria-label="关闭楼层导览" onClick={()=>root.current?.close()}><X/></button>
    </div>
    <div className="park-main scroll">
      <div>
        <div className="park-pan"><Picture site={site} rows={rows} night={night} proposed={proposed} focus={focus} caption={spec.place+' · '+summary}/></div>
        <div className="park-colors">{deptIds.map(k=><span key={k}><CrewTag k={k}/> {crew[k]}</span>)}<span>空位 {total-count(crew)}</span></div>
        <p>{proposed?'预览多租一层，增加 '+spec.seats+' 席，每周多付 '+spec.rent+' 万。返回园区扩招签约后生效。':draft?'楼窗按待确认的人员安排点亮。确认人事调整后生效。':'每格亮窗代表一名普通员工，颜色对应部门。选择楼层可单独高亮。'}</p>
      </div>
      <div className="park-levels">
        <div className="park-occupancy">
          <svg viewBox="-39 -39 78 78" aria-hidden>
            <circle r="31" stroke="#2d4056"/>
            {deptIds.map((id,i)=>{
              const offset=deptIds.slice(0,i).reduce((v,k)=>v+shown[k],0)
              const part=(n:number)=>n*100/(capacity||1)
              return <circle r="31" pathLength="100" key={id} stroke={departments[id].color}
                strokeDasharray={part(shown[id])+' 100'} strokeDashoffset={-part(offset)} transform="rotate(-90)"/>
            })}
            <text textAnchor="middle" y="5">{capacity?Math.round(used*100/capacity)+'%':'—'}</text>
          </svg>
          <div><strong>{selected?selected.shared?'共享层':selected.index+' 层':'全园区'} · 空余 {capacity-used} 席</strong>
            <div>{deptIds.map(k=><span key={k}><CrewTag k={k}/> {shown[k]}</span>)}</div>
          </div>
        </div>
        <div className="v-title"><strong>楼层分布</strong><small>已用 / 总工位</small></div>
        {maxOffset>0&&<div className="park-pages">
          <button className="soft" aria-label="更高楼层" disabled={!offset} onClick={()=>step(-visibleFloors)}><ArrowUp/></button>
          <input aria-label="楼层范围" type="range" min={0} max={maxOffset} value={maxOffset-offset} onChange={e=>step(maxOffset-Number(e.target.value)-offset)}/>
          <button className="soft" aria-label="更低楼层" disabled={offset>=maxOffset} onClick={()=>step(visibleFloors)}><ArrowDown/></button>
        </div>}
        {rows.floors.slice().reverse().map(f=><button key={f.index} aria-pressed={focus===f.index}
          title={deptIds.map(k=>departments[k].name+' '+f.crew[k]).join(' · ')} onClick={()=>mark(focus===f.index?undefined:f.index)}>
          <span>{f.shared?'共享层':f.index+' 层'}{proposed&&f.index===park.floors+1&&<em>预览</em>}</span>
          <CrewStripe crew={f.crew} capacity={f.seats}/><span>{f.seats-f.free} / {f.seats}</span>
        </button>)}
        {!rows.floors.length&&<p>尚未进驻。选择「扩租预览」查看首层布局。</p>}

      </div>
    </div>
  </dialog>
}

export function ParkView({site,park,seats,draft}:View){
  const [open,show]=useState(false)
  const crew=draft??park.crew
  const rows=useMemo(()=>siteLevels(site,{floors:park.floors,crew},seats),[site,park.floors,crew,seats])
  const caption=campuses[site].place+'，'+park.floors+' 个租赁楼层，'+(draft?'预计使用 ':'已用 ')+count(crew)+' 个工位'
  return <figure className="v-park">
    <button aria-label="园区楼层导览" title="放大查看楼层与工位" onClick={()=>show(true)}>
      <Picture rows={rows} site={site} night={site==='island'} caption={caption} still={open}/>
      <span><Expand/>楼层</span>
    </button>
    <figcaption>{draft?'人数预览　'+count(crew)+' / '+seats+' 席':(rows.shared>0?'共享 '+rows.shared+' 席':'独立园区')+'　/　'+(park.floors?'租用 '+park.floors+' 层':'尚未扩租')}{rows.start>0?' · 顶层':''}</figcaption>
    {open&&<Observatory site={site} park={park} seats={seats} draft={draft} close={()=>show(false)}/>}
  </figure>
}
