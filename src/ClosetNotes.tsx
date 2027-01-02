import {useLayoutEffect,useRef,useState} from 'react'
import type {ReactNode} from 'react'
import {ArrowRight,Check,ChevronDown,ChevronRight,Download,Heart,LockKeyhole,MailOpen,Wallet,X} from 'lucide-react'
import {profiles} from './model.ts'
import type {Featured} from './model.ts'
import {operatingIncome} from './operatingIncome.ts'
import {css,IconButton,useUI} from './ui.tsx'
import {balanceText,Locket,SeasonMark} from './SeasonArt.tsx'
import {isSeason,postcards,seasonInk,seasonName,seasons} from './seasons.ts'
import {wishList,collection,creditedTo,dressArt,dressName,isAvailable,priceOf,styleFor,wallet} from './wardrobe.ts'
import type {Dress} from './wardrobe.ts'
import {portraitX} from './portrait.ts'
import {proof} from './sound.ts'
import {hasPostcard,savePostcard} from './seasonCard.ts'

export function CoinBalance({show}:{show:()=>void}){
  const {library}=useUI()
  const {balance}=wallet(library)
  return <button className="coin-balance" onClick={show} aria-label="衣橱金明细" title={balance+' 衣橱金 · 查看来源'}>
    <Locket/><span>衣橱金</span><b>{balanceText(balance)}</b><ChevronRight/>
  </button>
}

type Inspect=(p:Featured,m:Dress)=>void
function Payments({inspect}:{inspect:Inspect}){
  const {library:{album,closet,settings:{edition}}}=useUI()
  const [open,toggle]=useState(false)
  if(!closet?.paid.length)return null
  return <div className="payments">
    <button className="payments-top" aria-expanded={open} onClick={()=>toggle(!open)}>
      购买记录 <span>{closet.paid.length} 笔</span><ChevronDown/>
    </button>
    {open&&<ol>{[...closet.paid].reverse().map(id=>{
      const {p,m,cost}=styleFor(id)!
      const hidden=isSeason(m)&&edition==='family'
      const returned=album.unlocked.some(art=>art===id)
      return <li key={id}><button className="payment" disabled={hidden} onClick={()=>inspect(p,m)}>
        {hidden?<i><LockKeyhole/></i>:<img loading="lazy" src={proof(id,edition)} alt=""/>}
        <span>{profiles[p].name}<strong>{hidden?'原版专属':dressName(p,m)}</strong></span>
        <b>−{cost}<small className={returned?'good':''}>{returned?'已返还 +'+cost:isSeason(m)?'四季特辑':'剧情可返还'}</small></b>
        <ChevronRight/>
      </button></li>
    })}</ol>}
  </div>
}

function Wishes({inspect,p,m}:{inspect:Inspect,p:Featured,m:Dress}){
  const {library}=useUI()
  const items=wishList(library,p,m)
  if(!items.length)return null
  return <section className="wish-lines" aria-label="衣橱愿望">
    {items.map(c=><button key={c.id} onClick={()=>inspect(c.p,c.m)}>
      <small>{c.wanted?'收藏愿望':c.selected?'当前试样':'入门推荐'}　{profiles[c.p].name} · {dressName(c.p,c.m)||'晚间来信'}</small>
      <span>{c.have} / {c.cost} 金　{c.left?'还差 '+c.left:'可以购买'}<ChevronRight/></span>
      <progress aria-label={profiles[c.p].name+'的衣橱金进度'} value={c.have} max={c.cost}/>
    </button>)}
  </section>
}
function Receipt({inspect,p,m}:{inspect:Inspect,p:Featured,m:Dress}){
  const {library}=useUI()
  const {earned,spent,refunds,balance}=wallet(library)
  const game=library.auto?.game,income=game&&operatingIncome(game)
  const peak=game&&creditedTo(library,game)
  const {count,total,affordable}=collection(library)
  return <>
    <div className="closet-account">
      <div><span>可用衣橱金</span><strong><Locket/>{balance.toLocaleString('en-US')}</strong></div>
      <dl><div><dt>结算所得</dt><dd>{earned.toLocaleString('en-US')}</dd></div>
        <div><dt>购买支出</dt><dd>{spent+refunds?'−'+(spent+refunds).toLocaleString('en-US'):'0'}</dd></div>
        <div><dt>剧情返还</dt><dd>{refunds?'+'+refunds.toLocaleString('en-US'):'0'}</dd></div></dl>
    </div>
    <Wishes inspect={inspect} p={p} m={m}/>
    <Payments inspect={inspect}/>
    <h3>每实际收到 1 万经营回款，获得 1 衣橱金。</h3>
    <p>主线交货回款也能攒金。想早点试穿，第一周可留半周给「技术外包」，或安排「客户路演」。周末实收才入账，工资、流片等主线开支不扣衣橱金。融资、预收款、借款与未结算订单不计。</p>
    {game&&income&&<div className="bill-lines">
      <div><strong>本局已结算</strong><b>{income.total.toLocaleString('en-US')} 万</b></div>
      <div><span>交付、委托与服务</span><span>{income.orders.toLocaleString('en-US')} 万</span></div>
      <div><span>自主业务回款</span><span>{income.projects.toLocaleString('en-US')} 万</span></div>
      {game.growth?.after&&<div><span>长期经营 · 维保结余</span><span>{income.ongoing.toLocaleString('en-US')} 万</span></div>}
      <div><span>本局已奖励到</span><b>{peak!.toLocaleString('en-US')} 万</b></div>
    </div>}
    <p>各局共享衣橱。重排或读档后，本局累计回款超过已奖励金额时补发差额。提前购买的剧情衣装，在相册首次收录时全额返还一次。四季特辑无剧情退款。</p>
    <div className="closet-stats">当前版本已拥有 {count} / {total} 套<span>{affordable?'预算内可选 '+affordable+' 套':count===total?'已集齐':'继续经营赚取衣橱金'}</span></div>
  </>
}

function SeasonLetter({p,pick}:{p:Featured,pick:(m:Dress)=>void}){
  const {library}=useUI()
  const owns=seasons.filter(s=>isAvailable(library,p,s))
  const complete=owns.length===4
  const note=postcards[p]
  return <>
    <div className="season-prints">
      {seasons.map(s=><button key={s} onClick={()=>pick(s)} aria-label={'翻到'+seasonName[s]+'装'} style={css({'--accent':seasonInk[s]})} className={owns.includes(s)?'':'unowned'}>
        <img src={proof(dressArt(p,s),library.settings.edition)} alt="" style={{objectPosition:(portraitX(p,s,'original')*1.5-25)+'% top'}}/>
        <span><SeasonMark season={s}/>{seasonName[s]}</span>{!owns.includes(s)&&<LockKeyhole/>}
      </button>)}
    </div>
    {complete?<div className="season-paper">
        <h3>{note.title}</h3>
        <p>{note.body}</p>
        <strong>{profiles[p].name}</strong><MailOpen/>
      </div>:
      <div className="sealed-paper">
        <LockKeyhole/><h3>还差 {4-owns.length} 个季节</h3>
        <p>收齐{profiles[p].name}的春、夏、秋、冬四套原版立绘，就能读到她寄来的明信片。</p>
      </div>}
  </>
}
export type Note='wallet'|'purchase'|'postcard'
export function ClosetNotes({mode,p,m,close,pick,buy,inspect,shop}:{inspect:Inspect,shop:()=>void,mode:Note,p:Featured,m:Dress,close:()=>void,pick:(m:Dress)=>void,buy:()=>Promise<void>}){
  const {library}=useUI(),ref=useRef<HTMLDialogElement>(null)
  const paying=useRef(false)
  const [waiting,wait]=useState(false)
  async function pay(){
    if(paying.current)return
    paying.current=true
    wait(true)
    try{await buy()}finally{paying.current=false;wait(false)}
  }
  const {balance}=wallet(library)
  const [print,status]=useState<'busy'|'ok'|'error'>()
  async function download(){
    if(print==='busy')return
    status('busy')
    try{await savePostcard(library,p);status('ok')}
    catch{status('error')}
  }
  const cost=priceOf(m)
  const title=mode==='wallet'?'衣橱金明细':mode==='purchase'?'购买立绘':'四季明信片'
  useLayoutEffect(()=>{
    const el=ref.current!
    el.showModal()
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!paying.current)close()}
    }
    window.addEventListener('keydown',key,true)
    return ()=>{el.close();window.removeEventListener('keydown',key,true)}
  },[close])
  const layout=(children:ReactNode)=><dialog ref={ref} aria-label={title} className={'closet-notes sheet-'+mode} onCancel={e=>{e.preventDefault();if(!paying.current)close()}}>
    <header>{mode==='wallet'?<Wallet/>:mode==='purchase'?<Locket/>:<MailOpen/>}<h2>{title}</h2>
      <IconButton label="关闭详情" onClick={close} disabled={waiting}><X/></IconButton>
    </header>
    {children}
  </dialog>
  if(mode==='purchase')return layout(<>
    <div className="bill-item">
      <img src={proof(dressArt(p,m),library.settings.edition)} alt=""/>
      <span>{profiles[p].name}<strong>{dressName(p,m)}</strong></span>
      <b><Locket/>{cost}</b>
    </div>
    <div className="bill-balance">衣橱金余额 <b>{balance.toLocaleString('en-US')}</b><ArrowRight/><b>{(balance-cost).toLocaleString('en-US')}</b></div>
    <p>{isSeason(m)?'四季立绘仅在原版显示，切换版本会保留购买记录。':'原版与全年龄版共用。解锁立绘不代替剧情，日后在相册收录时会返还 '+cost+' 衣橱金。'}公司现金不变。</p>
    <footer><button className="soft" disabled={waiting} onClick={close}>取消</button><button className="primary" disabled={waiting||balance<cost} onClick={pay}><Check/>{waiting?'正在保存…':'确认购买'}</button></footer>
  </>)
  if(mode==='wallet')return layout(<><div className="wallet-body scroll"><Receipt inspect={inspect} p={p} m={m}/></div><footer><button className="soft" onClick={close}>返回衣橱</button>
      {collection(library).affordable>0&&<button className="primary" onClick={shop}>按预算选购<ChevronRight/></button>}
    </footer></>)
  return layout(<><SeasonLetter p={p} pick={pick}/><footer>
    <button className="soft" onClick={close}><Heart/>收好明信片</button>
    {hasPostcard(library,p)&&<button className="primary" aria-label="保存明信片" disabled={print==='busy'} onClick={download}>
      {print==='ok'?<Check/>:<Download/>}<span aria-live="polite">{print==='busy'?'冲印中…':print==='error'?'失败，重试':print==='ok'?'再次保存':'保存明信片'}</span>
    </button>}
  </footer></>)
}
