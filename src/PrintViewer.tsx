import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,EyeOff,Pause,Play,X,ZoomIn,ZoomOut} from 'lucide-react'
import {pad} from './model.ts'
import {IconButton,useArt} from './ui.tsx'
import {usePhotoSwipe} from './usePhotoSwipe.ts'

type PrintProps={
  art:string
  title:string
  index:number
  count:number
  focus:number
  step:(delta:number)=>void
  close:()=>void
  returnTo?:string
  caption?:{story:string,place:string,time:string}
}

// The full frame stays intact, including in portrait windows. Detail mode uses
// the same decoded file and centres the subject whenever the window rotates.
function Detail({src,title,focus,portrait,toggle}:{src:string,title:string,focus:number,portrait:boolean,toggle:()=>void}){
  const surface=useRef<HTMLButtonElement>(null)
  const drag=useRef<{x:number,y:number,left:number,top:number}|undefined>(undefined)
  const moved=useRef(false)
  useLayoutEffect(()=>{
    const box=surface.current!
    function centre(){
      box.scrollLeft=box.scrollWidth*focus/100-box.clientWidth/2
      box.scrollTop=box.scrollHeight*(portrait?.31:.54)-box.clientHeight/2
    }
    centre()
    const resize=new ResizeObserver(centre)
    resize.observe(box)
    return ()=>resize.disconnect()
  },[focus,portrait])
  return <button ref={surface} className="print-detail" aria-label="拖动查看细节" title="拖动查看 · 点一下显隐界面"
    onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0)return
      const box=e.currentTarget
      box.setPointerCapture(e.pointerId)
      drag.current={x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop}
      moved.current=false
    }}
    onPointerMove={e=>{
      const start=drag.current
      if(!start||!e.isPrimary)return
      const x=start.x-e.clientX,y=start.y-e.clientY
      if(Math.abs(x)+Math.abs(y)>4)moved.current=true
      e.currentTarget.scrollTo(start.left+x,start.top+y)
    }}
    onLostPointerCapture={()=>{drag.current=undefined}}
    onClick={e=>{if(!e.detail||!moved.current)toggle()}}>
    <img src={src} alt={title} draggable={false}/>
  </button>
}

export function PrintViewer({art,title,focus,step,close,index,count,caption,returnTo}:PrintProps){
  const image=useArt()
  const ref=useRef<HTMLDialogElement>(null)
  const [hidden,hide]=useState(false)
  const [auto,play]=useState(false)
  const [zoom,magnify]=useState(false)
  const toggle=()=>{magnify(!zoom);play(false)}
  const exit=()=>hidden?hide(false):zoom?magnify(false):close()
  const slides=useRef(step)
  useLayoutEffect(()=>{slides.current=step})
  useEffect(()=>{
    if(!auto)return
    const t=window.setTimeout(()=>{if(!document.hidden)slides.current(1);else play(false)},caption?8200:4800)
    return ()=>clearTimeout(t)
  },[auto,art,caption])
  const swipe=usePhotoSwipe(!zoom,step,()=>hidden?hide(false):close())
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return
      if(e.key==='Escape')exit()
      else if(e.code==='KeyH'&&!e.repeat)hide(!hidden)
      else if(e.code==='KeyZ'&&!e.repeat)toggle()
      else if(zoom&&e.key.startsWith('Arrow')){
        const box=ref.current?.querySelector('.print-detail')
        box?.scrollBy(e.key==='ArrowRight'?66:e.key==='ArrowLeft'?-66:0,e.key==='ArrowDown'?66:e.key==='ArrowUp'?-66:0)
      }else if(e.key==='ArrowRight'||e.key==='ArrowLeft')step(e.key==='ArrowRight'?1:-1)
      else return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  })
  const unit=caption?'张':'套'
  return <dialog ref={ref} className="closet-viewer" aria-label={caption?'城市底片欣赏':'原图欣赏'} onCancel={e=>{e.preventDefault();exit()}}>
    {zoom?<Detail key={art} src={image(art)} focus={focus} title={title} portrait={!caption} toggle={()=>hide(!hidden)}/>:
      <button className="closet-full" aria-label={hidden?'恢复界面':returnTo??(caption?'返回城市底片':'返回衣橱')} {...swipe}>
        <img key={art} src={image(art)} alt={title} draggable={false}/>
      </button>}
    {!hidden&&<>
      <div className="fitting-tools">
        <IconButton label={zoom?'恢复全图':'放大细节'} active={zoom} onClick={toggle}>{zoom?<ZoomOut/>:<ZoomIn/>}</IconButton>
        <IconButton label={auto?'暂停轮播':'自动轮播'} active={auto} disabled={count<2} onClick={()=>{magnify(false);play(!auto)}}>{auto?<Pause/>:<Play/>}</IconButton>
        <IconButton label="隐藏界面" onClick={()=>hide(true)}><EyeOff/></IconButton>
        <IconButton label="退出原图" onClick={close}><X/></IconButton>
      </div>
      {zoom?<div className="detail-tips">拖动或按方向键查看　·　Z 恢复全图</div>:<>
        {caption&&<div className="roll-caption" key={art}><small>{caption.place}　/　{caption.time}</small><p>{caption.story}</p></div>}
        <div className="fitting-info">
          <IconButton label={'上一'+unit} disabled={count<2} onClick={()=>step(-1)}><ChevronLeft/></IconButton>
          <span aria-live="polite">{title}</span>
          <small>{pad(index+1)} / {pad(count)}</small>
          <IconButton label={'下一'+unit} disabled={count<2} onClick={()=>step(1)}><ChevronRight/></IconButton>
        </div>
      </>}
    </>}
  </dialog>
}
