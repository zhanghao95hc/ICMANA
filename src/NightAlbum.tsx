import {useState} from 'react'
import {ChevronLeft,ChevronRight,Factory,MapPin,MoonStar} from 'lucide-react'
import {cast,leads,pad} from './model.ts'
import {letters} from './letters.ts'
import {NightView} from './NightView.tsx'
import {Machine} from './Workcell.tsx'
import {toolKeys,tools} from './workcell.ts'
import {css,Face,useUI} from './ui.tsx'

export function NightAlbum(){
  const {library:{album}}=useUI()
  const snapshots=[...leads,...toolKeys]
  const [index,pick]=useState(()=>album.pinned==='du'?leads.length:album.pinned==='su'?snapshots.length-1:Math.max(0,leads.findIndex(id=>id===album.pinned)))
  const id=leads.at(index)
  const tool=toolKeys[index-leads.length]
  const line=id?letters[id]:undefined
  const label=id?cast[id].name:tools[tool].code
  const motif=id?cast[id].color:'#75e6d1'
  const name=line?line.title:tools[tool].name
  function walk(n:number){pick(i=>(i+snapshots.length+n)%snapshots.length)}
  return <section className="night-album" aria-label="等你下班 · 场景预览" style={css({'--tone':motif})}>
    <div className="na-scene" key={snapshots[index]}>
      {id?<NightView id={id} part={0} ambient/>:<Machine site="bay" tool={tool} live/>}
      <span><MapPin/>{line?line.place:'临津 · 封测工坊'}</span>
    </div>
    <div className="na-copy">
      <div className="na-top"><small>等你下班　/　3.11.0</small><button onClick={()=>pick(id?leads.length:0)}>
        {id?<><Factory/>看工坊</>:<><MoonStar/>看夜景</>}</button></div>
      <div className="na-title" aria-live="polite">
        {id&&<Face id={id}/>}<div><span>{label}</span><h3>{name}</h3></div>
      </div>
      <p>{line?'“'+line.nights[0].sms+'”':tools[tool].desc}</p>
      <nav aria-label="切换场景">
        <button aria-label="上一张预览" onClick={()=>walk(-1)}><ChevronLeft/></button>
        <span>{pad(index+1)} <i/> {pad(snapshots.length)}</span>
        <button aria-label="下一张预览" onClick={()=>walk(1)}><ChevronRight/></button>
      </nav>
    </div>
  </section>
}
