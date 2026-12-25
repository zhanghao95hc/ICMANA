import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Check,ChevronLeft,ChevronRight,EyeOff,ListFilter,LockKeyhole,Maximize,Shirt,X} from 'lucide-react'
import {cast, freeLook, isLead, looksFor, moments, outfitArt, pad, profiles} from './model.ts'
import type {Featured, Look} from './model.ts'
import {Backdrop, CastStrip, css, cycles, IconButton, inkOf, useArt, useUI} from './ui.tsx'
import {usePhotoSwipe} from './usePhotoSwipe.ts'
import {albumHints,unlockHint} from './Library.tsx'

function lookTitle(p:Featured,m:Look){
  if(isLead(p))return m==='evening'?'':cast[p].cuts[moments.indexOf(m)]
  if(m==='cover')return '初次报到'
  if(m==='evening')return p==='du'?'第十九班车':'天台的夜宵'
  if(m==='after')return p==='du'?'两碗面':'杯子借我一下'
  return p==='du'?'末班小火车':'瓶子里的岛'
}
const labels={...albumHints,cover:'日常',gala:'发布会',holiday:'假日',trip:'出差',evening:'晚间来信',isle:'岛上之约'}
const first:Look[]=['cover','after','festival','gala']

function FittingRoom({p,m,owned,preview,close}:{p:Featured,m:Look,owned:Look[],preview:(s:Look)=>void,close:()=>void}){
  const image=useArt()
  const ref=useRef<HTMLDialogElement>(null)
  const [hidden,hide]=useState(false)
  const index=owned.indexOf(m)
  function step(n:number){preview(owned[(index+n+owned.length)%owned.length])}
  const swipe=usePhotoSwipe(true,step,()=>hidden?hide(false):close())
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return
      if(e.key==='Escape')hidden?hide(false):close()
      else if(e.key.toLowerCase()==='h')hide(!hidden)
      else if(e.key==='ArrowRight'||e.key==='ArrowLeft')step(e.key==='ArrowRight'?1:-1)
      else return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  })
  return <dialog ref={ref} className="closet-viewer" aria-label="原图欣赏" onCancel={e=>{e.preventDefault();close()}}>
    <button className="closet-full" aria-label={hidden?'恢复界面':'返回衣橱'}
      {...swipe}>
      <img src={image(outfitArt(p,m))} alt={profiles[p].name+' · '+lookTitle(p,m)}/>
    </button>
    {!hidden&&<>
      <div className="fitting-tools">
        <IconButton label="隐藏界面" onClick={()=>hide(true)}><EyeOff/></IconButton>
        <IconButton label="退出原图" onClick={close}><X/></IconButton>
      </div>
      <div className="fitting-info">
        <IconButton label="上一套" onClick={()=>step(-1)}><ChevronLeft/></IconButton>
        <span aria-live="polite">{profiles[p].name} · {lookTitle(p,m)}</span>
        <small>{pad(index+1)} / {pad(owned.length)}</small>
        <IconButton label="下一套" onClick={()=>step(1)}><ChevronRight/></IconButton>
      </div>
    </>}
  </dialog>
}

export function Closet(){
  const {library,back,setOptions,update,toast}=useUI()
  const {album,settings}=library
  const image=useArt()
  const [p,set]=useState<Featured>(album.pinned??'shen')
  const [m,preview]=useState<Look>(album.wardrobe?.[p]??'cover')
  const [all,expand]=useState(false)
  const [filtered,filter]=useState(false)
  const grid=useRef<HTMLDivElement>(null)
  const cycle=(q:Featured)=>{set(q);preview(album.wardrobe?.[q]??'cover')}
  const looks=looksFor(p)
  const order=[...first.filter(k=>looks.includes(k)),...looks.filter(k=>!first.includes(k))]
  const owned=order.filter(s=>freeLook(s)||album.unlocked.includes(outfitArt(p,s)))
  useLayoutEffect(()=>{
    if(!all)grid.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
  },[all,p,m,filtered])
  function apply(){
    update({...library,album:{...album,pinned:p,wardrobe:{...album.wardrobe,[p]:m}}})
    back()
    toast('已设置 '+profiles[p].name+' · '+lookTitle(p,m))
  }
  return <section className="fullscreen-layer closet" role="dialog" aria-modal="true" aria-label="角色衣橱" style={css({'--tone':inkOf(p)})}>
    <Backdrop art={outfitArt(p,m)}/>
    <div className="outfit-selector">
      <div className="closet-heading"><Shirt/>角色衣橱
        <div className="tabs" role="group" aria-label="人物美术">
          <button aria-pressed={settings.edition==='family'} onClick={()=>setOptions({edition:'family'})}>全年龄版</button>
          <button aria-pressed={settings.edition==='original'} onClick={()=>setOptions({edition:'original'})}>原版</button>
        </div>
      </div>
      <div className="outfit-who">
        <IconButton label="上一位角色" onClick={()=>cycle(cycles(p,-1))}><ChevronLeft/></IconButton>
        <h2>{profiles[p].name}</h2>
        <IconButton label="下一位角色" onClick={()=>cycle(cycles(p,1))}><ChevronRight/></IconButton>
      </div>
      <CastStrip p={p} change={cycle} closet/>
      <div className="outfit-count">
        <span>可试穿 <b>{pad(owned.length)}</b> / {pad(order.length)}</span>
        <i aria-hidden="true"><i style={{width:100*owned.length/order.length+'%'}}/></i>
        <button aria-pressed={filtered} onClick={()=>filter(!filtered)}><ListFilter/>只看可试穿</button>
      </div>
      <div className="scroll outfit-tiles" key={p} ref={grid}>
        {(filtered?owned:order).map((s,i)=>{
          const id=outfitArt(p,s)
          const visible=owned.includes(s)
          const hint=isLead(p)&&s!=='evening'?unlockHint(p,s):profiles[p].name+'来信'
          return <button key={s} disabled={!visible} aria-pressed={m===s} onClick={()=>preview(s)} title={visible?lookTitle(p,s):hint}>
            {visible?<><img src={image(id)} alt=""/><span>{labels[s]}</span>{s===(album.wardrobe?.[p]??'cover')&&<Check/>}</>:
              <><i aria-hidden="true">{pad(i+1)}</i><LockKeyhole/><small>{hint}</small></>}
          </button>
        })}
      </div>
      <div className="outfit-set"><span>{lookTitle(p,m)}</span><button className="primary" onClick={apply}>设为主视觉</button></div>
      <small>下班以后、港口灯会均可直接试穿。赴约后在相册回看故事。</small>
    </div>
    <IconButton label="关闭" onClick={back} className="closet-close"><X/></IconButton>
    <button className="soft closet-view" onClick={()=>expand(true)}><Maximize/>看原图</button>
    {all&&<FittingRoom p={p} m={m} owned={owned} preview={preview} close={()=>expand(false)}/>}
  </section>
}
