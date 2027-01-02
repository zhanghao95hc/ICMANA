import {ChevronRight,Heart,Shirt} from 'lucide-react'
import {isLead,profiles} from './model.ts'
import type {Featured} from './model.ts'
import {catalogue,collection,dressName,lookOn,wallet} from './wardrobe.ts'
import {balanceText,Locket,SeasonMark} from './SeasonArt.tsx'
import {seasons,seasonInk} from './seasons.ts'
import {css,useUI} from './ui.tsx'
import {proof} from './sound.ts'

// One unobtrusive settlement row. A wish is a shortcut, never an order.
export function ClosetLink({company=false}:{company?:boolean}){
  const {library,open,wardrobeGain,wardrobeRefund}=useUI()
  const {balance}=wallet(library)
  const {wanted,affordable,total,count}=collection(library)
  const wish=wanted.find(w=>w.cost<=balance)??wanted[0]
  const enough=!!wish&&wish.cost<=balance
  const message=wish?profiles[wish.p].name+' · '+dressName(wish.p,wish.m)+(balance>=wish.cost?' 可以购买':' 还差 '+(wish.cost-balance)):
    count===total?'本版本衣装已集齐':affordable?'可选 '+affordable+' 套 · 购买不动用公司现金':'每到账 1 万经营回款，得 1 衣橱金'
  return <button className={'closet-link'+(company?' firm-closet':'')+(enough||wardrobeRefund?' wish-made':'')} aria-label="前往角色衣橱"
    onClick={()=>open('closet',wish?catalogue.indexOf(wish):undefined)}>
    <span><Locket/>衣橱金 <b>{balanceText(balance)}</b>{!!wardrobeGain&&<em>+{balanceText(wardrobeGain)}</em>}</span>
    <small>{wardrobeRefund?'剧情返还 +'+wardrobeRefund+' · ':''}{wish&&<Heart fill="currentColor"/>}{message}</small>
    <strong><Shirt/>衣橱<ChevronRight/></strong>
  </button>
}

export function EditionPrints({p}:{p:Featured}){
  const {library:{settings:{edition}}}=useUI()
  return <span className="edition-prints" aria-hidden="true">
    {seasons.map((s,i)=><i key={s} style={css({'--shade':seasonInk[s]})}>
      <img alt="" src={proof(p+'-'+(edition==='original'?s:['cover','after',isLead(p)?'gala':'after','festival'][i]),edition)}/>
      <SeasonMark season={s}/>
    </i>)}
  </span>
}
export function GuideCloset(){
  const {library,open}=useUI()
  const p=library.album.pinned??'shen'
  const {count,total}=collection(library)
  return <button className="guide-closet" aria-label="打开角色衣橱" onClick={()=>open('closet')}>
    <EditionPrints p={p}/>
    <span><small>3.12.0　/　四季衣橱</small><strong>春夏秋冬，都有你的份。</strong>
      <span><Locket/>{balanceText(wallet(library).balance)} 衣橱金 · 已拥有 {count} / {total}</span></span>
    <ChevronRight/>
  </button>
}
export function AlbumCloset({p}:{p:Featured}){
  const {library,open}=useUI()
  const target=catalogue.findIndex(c=>c.p===p&&c.m===lookOn(library,p))
  return <button aria-label={'查看'+profiles[p].name+'的衣橱'} className="album-closet" onClick={()=>open('closet',target)}><Shirt/>衣橱</button>
}

export function WardrobeDoor(){
  const {library,open}=useUI()
  const balance=wallet(library).balance
  return <button className="wardrobe-door" aria-label="角色衣橱" title={'角色衣橱 (I) · '+balance+' 衣橱金'} aria-keyshortcuts="I" onClick={()=>open('closet')}>
    <Shirt/><span>衣橱</span>{balance>0&&<b><Locket/>{balanceText(balance)}</b>}
  </button>
}
