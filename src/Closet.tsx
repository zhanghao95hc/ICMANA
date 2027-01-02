import {CostumeBook} from './CostumeBook.tsx'
import {DressIndex,firstPage} from './DressIndex.tsx'
import {PrintViewer} from './PrintViewer.tsx'
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Check,Clapperboard,ChevronLeft,ChevronRight,Heart,LayoutGrid,LockKeyhole,MailOpen,Maximize,Shirt,X} from 'lucide-react'
import {isLead,pad,profiles} from './model.ts'
import type {Edition,Featured} from './model.ts'
import {CastStrip,css,cycles,IconButton,inkOf,useArt,useUI} from './ui.tsx'
import {usePhotoSwipe} from './usePhotoSwipe.ts'
import {albumHints,unlockHint} from './Library.tsx'
import {catalogue,dressArt,dressName,equipDress,favoriteDress,isAvailable,lookOn,priceOf,stylesFor,wallet} from './wardrobe.ts'
import type {Dress} from './wardrobe.ts'
import {isSeason,seasonInk,seasonsOf} from './seasons.ts'
import {balanceText,Locket,SeasonLight,SeasonMark,SeasonsStamp} from './SeasonArt.tsx'
import {CoinBalance,ClosetNotes} from './ClosetNotes.tsx'
import type {Note} from './ClosetNotes.tsx'
import {proof} from './sound.ts'
import {portraitX} from './portrait.ts'

const labels={...albumHints,cover:'日常',gala:'发布会',holiday:'假日',trip:'出差',evening:'晚间来信',isle:'岛上之约'}
const filters={all:'全部',season:'四季',owned:'可试穿',shop:'待购',saved:'收藏'}
type Filter=keyof typeof filters

function availability(p:Featured,m:Dress){
  if(isSeason(m))return '原版四季特辑 · 仅在衣橱购买'
  if(!isLead(p)||m==='evening')return profiles[p].name+'的来信'
  const ways={work:'与她一起工作',field:'陪她去实地调查',date:'第一次私人邀约',crisis:'与她交心',night:'向她告白',together:'恋人邀约',holiday:'与她共度假日',end:'读完她的后日谈',trip:'邀请她去栖川踏查'}
  return m in ways?ways[m as keyof typeof ways]:unlockHint(p,m)
}

function Portrait({p,m,owned,step,view}:{p:Featured,m:Dress,owned:boolean,step:(n:number)=>void,view:()=>void}){
  const image=useArt()
  const {library:{settings:{edition,reduce}}}=useUI()
  const focus=portraitX(p,m,edition)
  const swipe=usePhotoSwipe(true,step,()=>{if(owned)view()})
  const art=dressArt(p,m)
  return <button {...swipe} className={'closet-photo'+(owned?'':' sample')} aria-label={owned?'放大立绘':'衣装试样，左右滑动切换'} aria-disabled={!owned} style={css({'--centre':focus+'%','--anchor':focus*16/9+'cqh'})}>
    <img key={edition+art} src={image(art)} alt={profiles[p].name+' · '+dressName(p,m)} fetchPriority="high"/>
    {!reduce&&<SeasonLight key={m} look={m}/>}
  </button>
}

export function Closet(){
  const {library,back,setOptions,update,toast,closetTarget,purchase,layer,storage,open}=useUI()
  const {album,settings:{edition},closet}=library
  const initial=closetTarget===undefined?undefined:catalogue[closetTarget]
  const [p,set]=useState<Featured>(initial?.p??album.pinned??'shen')
  const [m,preview]=useState<Dress>(initial&&(!isSeason(initial.m)||edition==='original')?initial.m:lookOn(library,p))
  const [all,expand]=useState(false)
  const [note,show]=useState<Note>()
  const [story,showStory]=useState(false)
  const closeStory=useCallback(()=>showStory(false),[])
  const [browsing,browse]=useState(false)
  const [page,setPage]=useState(firstPage)
  const closeIndex=useCallback(()=>browse(false),[])
  const closeNote=useCallback(()=>show(undefined),[])
  const [filter,filterBy]=useState<Filter>('all')
  const [bought,shine]=useState<string>()
  const grid=useRef<HTMLDivElement>(null)
  const order=stylesFor(p,edition)
  const owned=order.filter(s=>isAvailable(library,p,s))
  const favorites=order.filter(s=>closet?.favorites.includes(dressArt(p,s)))
  const {balance}=wallet(library)
  const id=dressArt(p,m)
  const available=owned.includes(m)
  const title=dressName(p,m)
  const chosen=lookOn(library,p)
  const cost=priceOf(m)
  const favorite=favorites.includes(m)
  const season=isSeason(m)?seasonsOf[p][m]:undefined
  const count=owned.filter(isSeason).length
  const tone=isSeason(m)?seasonInk[m]:inkOf(p)
  const sets:Record<Filter,Dress[]>={all:order,season:order.filter(isSeason),owned,shop:order.filter(s=>!owned.includes(s)),saved:favorites}
  const visible=sets[filter]
  const reel=visible.filter(s=>owned.includes(s))
  const name=profiles[p].name
  const view=()=>expand(true)
  function focus(s:Dress){preview(s);shine(undefined)}
  function cycle(q:Featured){
    set(q)
    const target=lookOn(library,q)
    if(filter==='season')focus(isSeason(target)?target:'spring')
    else {focus(target);filterBy(filter==='owned'?'owned':'all')}
  }
  function changeEdition(next:Edition){
    if(edition===next)return
    const target=isSeason(m)||m===chosen?lookOn({...library,settings:{...library.settings,edition:next}},p):m
    filterBy('all')
    setPage(firstPage)
    focus(target)
    setOptions({edition:next})
  }
  function switchTab(k:Filter){
    const next=k===filter?'all':k
    if(!sets[next].length)return
    filterBy(next)
    if(!sets[next].includes(m))focus(sets[next][0])
  }
  function step(n:number){
    focus(visible[(visible.indexOf(m)+n+visible.length)%visible.length])
  }
  async function like(){
    if(!await update(favoriteDress(library,p,m),'manual'))return
    if(favorite&&filter==='saved'){
      if(visible.length===1)filterBy('all')
      else step(1)
    }
    if(!favorite&&!available)toast('已加入收藏 · 衣橱金足够时，周报会提醒你')
  }
  async function buy(){
    const success=await purchase(p,m)
    show(undefined)
    if(!success)return
    if(filter==='shop')filterBy('all')
    shine(id)
  }
  async function apply(pin:boolean){
    if(!available)return
    if(!await update(equipDress(library,p,m,pin),'manual'))return
    if(pin)back()
    toast((pin?'已设置 ':'已换装 ')+name+' · '+title)
  }

  useLayoutEffect(()=>{
    const box=grid.current
    if(!box||all||layer!=='closet')return
    const reveal=()=>box.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    reveal()
    const observer=new ResizeObserver(reveal)
    observer.observe(box)
    return ()=>observer.disconnect()
  },[all,p,m,filter,edition,layer])
  useEffect(()=>{
    if(all||note||browsing||story||layer!=='closet')return
    const key=(e:KeyboardEvent)=>{
      if(e.metaKey||e.altKey||e.ctrlKey||e.defaultPrevented)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowRight'?1:-1)
      else if(e.key==='PageUp'||e.key==='PageDown')cycle(cycles(p,e.key==='PageDown'?1:-1))
      else if(e.key.toLowerCase()==='h'&&available&&!e.repeat)view()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  return <section className="fullscreen-layer closet" role="dialog" aria-modal="true" aria-label="角色衣橱" style={css({'--tone':tone,'--who':inkOf(p)})} data-look={m}>
    <div className="closet-top">
      <div className="closet-brand"><Shirt/><h2>角色衣橱</h2></div>
      <div className="closet-mode" role="group" aria-label="人物美术">
        <button aria-pressed={edition==='family'} onClick={()=>changeEdition('family')}>全年龄版</button>
        <button aria-label="原版" aria-pressed={edition==='original'} onClick={()=>changeEdition('original')}>原版<span> · 四季</span></button>
      </div>
      <CoinBalance show={()=>show('wallet')}/>
      <IconButton label="关闭" onClick={back} className="closet-close"><X/></IconButton>
    </div>
    <div className="outfit-selector">
      <div className="outfit-who">
        <IconButton label="上一位角色" onClick={()=>cycle(cycles(p,-1))}><ChevronLeft/></IconButton>
        <h2>{name}</h2><span>{profiles[p].role}</span>
        <IconButton label="下一位角色" onClick={()=>cycle(cycles(p,1))}><ChevronRight/></IconButton>
        <small>已拥有 <b>{pad(owned.length)}</b> / {pad(order.length)}</small>
      </div>
      <CastStrip p={p} change={cycle} closet/>
      <div className="outfit-filters" role="group" aria-label="筛选衣装">
        {(Object.keys(filters) as Filter[]).filter(k=>k!=='season'||edition==='original').map(k=>
          <button key={k} aria-pressed={filter===k} aria-label={k==='owned'?'只看可试穿':filters[k]} disabled={!sets[k].length} onClick={()=>switchTab(k)}>{filters[k]}<sup>{sets[k].length}</sup></button>)}
      </div>
      <div className="scroll outfit-tiles" data-four={visible.length===4} key={p+filter} ref={grid}>
        {visible.map(s=>{
          const i=dressArt(p,s),label=isSeason(s)?dressName(p,s):labels[s],can=owned.includes(s)
          const x=portraitX(p,s,edition)
          return <button key={s} className={can?'ready':'for-sale'} aria-pressed={m===s} onClick={()=>focus(s)}
            aria-label={label} title={label+' · '+(can?'已拥有':priceOf(s)+' 衣橱金')} style={css({'--tone':isSeason(s)?seasonInk[s]:inkOf(p)})}>
            <img src={proof(i,edition)} alt="" loading="lazy" style={{objectPosition:Math.min(100,(x-50)*2.9+50)+'% top'}}/>
            <span className="outfit-label">{isSeason(s)&&<SeasonMark season={s}/>}{label}</span>
            {!can?<small className={'outfit-price '+(priceOf(s)<=balance?'can-buy':'')}><LockKeyhole/>{priceOf(s)}</small>:
              chosen===s?<small className="wearing"><Check/>穿着中</small>:null}
            {favorites.includes(s)&&<Heart className="saved-heart" fill="currentColor"/>}
          </button>
        })}
      </div>
      <div className="outfit-footer">
        {edition==='original'?<button className="letter-link" data-ready={count===4} onClick={()=>show('postcard')}>
          <MailOpen/><span>四季明信片</span><b>{count===4?'拆信':count+' / 4'}</b><ChevronRight/>
        </button>:<span className="family-note">原版另有 32 套四季新装</span>}
        <button className="index-open costume-link" onClick={()=>showStory(true)}><Clapperboard/>剧情衣装</button>
        <button className="index-open" onClick={()=>browse(true)} title="浏览全部角色、按预算和收藏筛选"><LayoutGrid/>全员图鉴</button>
      </div>
    </div>
    <div className="closet-stage">
      <Portrait p={p} m={m} owned={available} step={step} view={view}/>
      <div className="closet-tools">
        <button className="heart-toggle" onClick={like} aria-pressed={favorite} aria-label={favorite?'取消收藏':'收藏衣装'}><Heart fill={favorite?'currentColor':'none'}/><span>{favorite?'已收藏':'收藏'}</span></button>
        {available?<button className="closet-view" aria-label="看原图" onClick={view}><Maximize/><span>看原图</span></button>:<span className="sample-label"><LockKeyhole/>局部试样</span>}
      </div>
      <div key={id} className={'outfit-copy'+(bought===id?' newly-bought':'')} aria-live="polite">
        <div className="outfit-title">
          <span>{isSeason(m)?<SeasonsStamp season={m}/>:labels[m]}</span>
          <h3>{title}</h3>
          {chosen===m?<em>穿着中</em>:bought===id?<em role="status"><Check/>已收入衣橱</em>:null}
        </div>
        {season?<p className="outfit-quote">“{season.quote}”</p>:<p>{available?(album.unlocked.some(k=>k===id)?'回忆相册已收录':closet?.paid.includes(id)?'已购买 · 剧情收录后返还衣橱金':'随时可以试穿 · 赴约后再去相册回味故事'):'也可通过剧情解锁 · '+availability(p,m)}</p>}
      </div>
      <div className="outfit-actions">
        <div className="outfit-arrows"><IconButton label="上一件" onClick={()=>step(-1)} disabled={visible.length<2}><ChevronLeft/></IconButton>
          <span>{pad(visible.indexOf(m)+1)} / {pad(visible.length)}</span>
          <IconButton label="下一件" onClick={()=>step(1)} disabled={visible.length<2}><ChevronRight/></IconButton>
        </div>
        {storage.status.condition==='unverified'||storage.status.condition==='conflict'?
          <button className="primary pin-look" onClick={()=>open('load')}>核对存档<ChevronRight/></button>:
          available?<>{chosen!==m&&<button className="soft wear-now" onClick={()=>apply(false)}><Shirt/>换上</button>}
            <button className="primary pin-look" onClick={()=>apply(true)}>设为主视觉<ChevronRight/></button></>:
          <><small className="look-balance">{balance<cost?'还差 '+(cost-balance)+' 衣橱金':'购买后余 '+balanceText(balance-cost)}</small>
            <button className={'primary buy-look'+(balance<cost?' short':'')} aria-label={balance<cost?'如何赚取衣橱金':'购买立绘'} onClick={()=>show(balance<cost?'wallet':'purchase')}>
              {balance<cost?'如何赚取':'购买'}<Locket/>{cost}</button></>}
      </div>
    </div>
    {all&&<PrintViewer art={id} title={name+' · '+title} index={reel.indexOf(m)} count={reel.length} focus={portraitX(p,m,edition)}
      step={delta=>focus(reel[(reel.indexOf(m)+delta+reel.length)%reel.length])} close={()=>expand(false)}/>}
    {story&&<CostumeBook start={p} changeEdition={changeEdition} close={closeStory}/>}
    {browsing&&<DressIndex id={id} state={page} change={setPage} close={closeIndex}
      select={({p,m})=>{set(p);focus(m);filterBy('all');closeIndex()}}/>}
    {note&&<ClosetNotes mode={note} p={p} m={m} close={closeNote} buy={buy}
      inspect={(p,m)=>{closeNote();set(p);focus(m);filterBy('all')}}
      shop={()=>{closeNote();setPage({group:'afford',order:1});browse(true)}}
      pick={s=>{closeNote();filterBy('season');focus(s)}}/>}
  </section>
}
