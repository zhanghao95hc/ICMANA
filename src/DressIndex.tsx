import {useLayoutEffect,useRef,useState} from 'react'
import {PrintViewer} from './PrintViewer.tsx'
import {portraitX} from './portrait.ts'
import {ArrowDownWideNarrow,ArrowUpNarrowWide,Check,Heart,Images,LayoutGrid,Shirt,X} from 'lucide-react'
import {profiles} from './model.ts'
import {css,IconButton,inkOf,SceneInk,useUI} from './ui.tsx'
import {catalogue,dressName,isAvailable,validDress,wallet} from './wardrobe.ts'
import type {StyleId} from './wardrobe.ts'
import {proof} from './sound.ts'
import {isSeason,seasonInk} from './seasons.ts'
import {balanceText,Locket,SeasonMark} from './SeasonArt.tsx'

const groups={all:'全部',afford:'买得起',saved:'收藏',new:'待购',owned:'已拥有',season:'四季'}
type Group=keyof typeof groups
const orderNames=['按角色','价格从低到高','价格从高到低']
export type IndexState={group:Group,order:number}
export const firstPage:IndexState={group:'all',order:0}
type Props={
  id:StyleId
  state:IndexState
  change:(state:IndexState)=>void
  close:()=>void
  select:(item:typeof catalogue[number])=>void
}

// The index only ever uses edition-specific proofs. Following a thumbnail
// takes the player to the portrait preview, never to an implicit purchase.
export function DressIndex({id,state,change,close,select}:Props){
  const {library}=useUI()
  const {settings:{edition},closet}=library
  const {balance}=wallet(library)
  const {order}=state
  const [slide,setSlide]=useState<number>()
  const dialog=useRef<HTMLDialogElement>(null)
  const grid=useRef<HTMLDivElement>(null)
  const list=catalogue.filter(c=>validDress(c.p,c.m,edition)).map(c=>({
    ...c,owned:isAvailable(library,c.p,c.m),saved:closet?.favorites.includes(c.id)
  }))
  const owned=list.filter(c=>c.owned)
  const locked=list.filter(c=>!c.owned)
  const entries={
    all:list,afford:locked.filter(c=>c.cost<=balance),saved:list.filter(c=>c.saved),new:locked,owned,season:list.filter(c=>isSeason(c.m))
  }
  const group=state.group==='season'&&edition==='family'?'all':state.group
  const shown=entries[group]
  if(order)shown.sort((a,b)=>((a.owned?0:a.cost)-(b.owned?0:b.cost))*(order===1?1:-1))
  const reel=shown.filter(c=>c.owned)
  const current=slide===undefined?undefined:reel[slide]
  const Sort=order===1?ArrowUpNarrowWide:order===2?ArrowDownWideNarrow:LayoutGrid
  const lowest=Math.min(...locked.map(c=>c.cost))
  useLayoutEffect(()=>{
    const el=dialog.current!
    el.showModal()
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}
    }
    el.addEventListener('keydown',key)
    return ()=>{el.close();el.removeEventListener('keydown',key)}
  },[close])
  useLayoutEffect(()=>{
    const area=grid.current
    const selected=area?.querySelector('[aria-current=true]')
    // In a price sort the first item is the point of comparison. Jumping
    // to the previewed outfit can hide the most affordable ones offscreen.
    if(!order&&selected)selected.scrollIntoView({block:'nearest'})
    else area?.scrollTo(0,0)
  },[id,group,order])
  return <><dialog className="dress-index" ref={dialog} aria-label="全员图鉴" onCancel={e=>{e.preventDefault();close()}}>
    <header>
      <SceneInk scene="negatives"/>
      <h2>全员图鉴</h2>
      <small>{edition==='family'?'全年龄版':'原版'}　·　已拥有 {owned.length} / {list.length}</small>
      <strong><Locket/>{balanceText(balance)}</strong>
      <IconButton label="退出图鉴" onClick={close}><X/></IconButton>
    </header>
    <div className="index-tools">
      <nav aria-label="图鉴分类">
        {(Object.keys(groups) as Group[]).filter(k=>k!=='season'||edition==='original').map(k=>
          <button key={k} aria-label={groups[k]} aria-pressed={k===group} onClick={()=>change({group:k,order})}>{groups[k]}<sup>{entries[k].length}</sup></button>)}
      </nav>
      <button className="index-sort" aria-label="切换排序" title={orderNames[order]} onClick={()=>change({group,order:(order+1)%3})}>
        <Sort/><span>{orderNames[order]}</span>
      </button>
    </div>
    {shown.length?<div className="scroll index-grid" ref={grid}>
      {shown.map((c,i)=>{
        const {p,m}=c,name=profiles[p].name,title=dressName(p,m)
        return <button key={c.id} aria-current={c.id===id} onClick={()=>select(c)} aria-label={name+' · '+title}
          style={css({'--ink-color':isSeason(m)?seasonInk[m]:inkOf(p)})}>
          <span className="index-photo">
            <img src={proof(c.id,edition)} loading={i<25?'eager':'lazy'} alt="" decoding="async"/>
            {c.saved&&<Heart fill="currentColor"/>}
            {c.owned?<em><Check/>已有</em>:<b data-afford={c.cost<=balance}><Locket/>{c.cost}</b>}
          </span>
          <span className="index-name"><small>{name}</small><strong>{isSeason(m)&&<SeasonMark season={m}/>}{title}</strong></span>
        </button>
      })}
    </div>:<div className="empty-index">
      <Shirt/>
      <h3>{group==='saved'?'还没有收藏衣装':lowest===Infinity?'本版本的衣装已收齐':'再攒 '+(lowest-balance)+' 衣橱金，就能选购新装'}</h3>
      <p>{group==='saved'?'在试衣时点爱心，就能把她们的衣装放在一起看。':lowest===Infinity?'换上喜欢的一套，试试设为主视觉。':'安排技术外包或客户路演，周末拿到回款后再来看看。'}</p>
      <button className="soft" onClick={()=>change(firstPage)}>查看全部衣装</button>
    </div>}
    <footer><span>共 {shown.length} 套</span>
      <span className="index-help">点选试样查看详情，确认购买才会扣除衣橱金</span>
      {reel.length>0&&<button className="index-open" aria-label="欣赏已拥有的立绘"
        onClick={()=>setSlide(Math.max(0,reel.findIndex(c=>c.id===id)))}><Images/>欣赏已拥有 · {reel.length}</button>}
    </footer>
  </dialog>
  {current&&<PrintViewer art={current.id} title={profiles[current.p].name+' · '+dressName(current.p,current.m)}
    index={slide!} count={reel.length} focus={portraitX(current.p,current.m,edition)} returnTo="返回全员图鉴"
    step={delta=>setSlide((slide!+delta+reel.length)%reel.length)} close={()=>setSlide(undefined)}/>}
  </>
}
