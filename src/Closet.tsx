import {useEffect,useState} from 'react'
import {Check,ChevronLeft,ChevronRight,LockKeyhole,Shirt,X} from 'lucide-react'
import {cast, featured, freeLook, isLead, looksFor, moments, outfitArt, profiles} from './model.ts'
import type {Featured, Look} from './model.ts'
import {Backdrop, cycles, IconButton, useArt, useUI} from './ui.tsx'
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
export function Closet(){
  const {library,back,setOptions,update,toast}=useUI()
  const {album,settings}=library
  const image=useArt()
  const [p,set]=useState<Featured>(album.pinned??'shen')
  const [m,preview]=useState<Look>(album.wardrobe?.[p]??'cover')
  const [all,expand]=useState(false)
  useEffect(()=>{
    if(!all)return
    const escape=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.stopImmediatePropagation();expand(false)}
    }
    window.addEventListener('keydown',escape,true)
    return ()=>window.removeEventListener('keydown',escape,true)
  },[all])
  const cycle=(q:Featured)=>{set(q);preview(album.wardrobe?.[q]??'cover')}
  const looks=looksFor(p)
  const order=[...first.filter(k=>looks.includes(k)),...looks.filter(k=>!first.includes(k))]
  function apply(){
    update({...library,album:{...album,pinned:p,wardrobe:{...album.wardrobe,[p]:m}}})
    back()
    toast('已设置 '+profiles[p].name+' · '+lookTitle(p,m))
  }
  return <section className="fullscreen-layer closet" role="dialog" aria-modal="true" aria-label="角色衣橱">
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
      <nav className="look-cast" aria-label="选择试装角色">{featured.map(id=>
        <button key={id} aria-label={profiles[id].name} title={profiles[id].name} aria-pressed={id===p} onClick={()=>cycle(id)}>
          <img alt="" src={image(id+'-cover')} style={{objectPosition:profiles[id].focus+'% top'}}/>
        </button>)}</nav>
      <div className="scroll outfit-tiles" key={p}>
        {order.map(s=>{
          const id=outfitArt(p,s)
          const visible=freeLook(s)||album.unlocked.includes(id)
          return <button key={s} disabled={!visible} aria-pressed={m===s} onClick={()=>preview(s)} title={lookTitle(p,s)}>
            {visible?<><img src={image(id)} alt=""/><span>{labels[s]}</span>{s===(album.wardrobe?.[p]??'cover')&&<Check/>}</>:<><LockKeyhole/><small>{isLead(p)&&s!=='evening'?unlockHint(p,s):profiles[p].name+'来信'}</small></>}
          </button>
        })}
      </div>
      <div className="outfit-set"><span>{lookTitle(p,m)}</span><button className="primary" onClick={apply}>设为主视觉</button></div>
      <small>下班以后、港口灯会均可直接试穿。赴约后在相册回看故事。</small>
    </div>
    <IconButton label="关闭" onClick={back} className="closet-close"><X/></IconButton>
    <button className="soft closet-view" onClick={()=>expand(true)}>看原图</button>
    {all&&<button className="closet-full" onClick={()=>expand(false)} aria-label="返回衣橱"><img src={image(outfitArt(p,m))} alt=""/></button>}
  </section>
}
