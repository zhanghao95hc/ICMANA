import {useState} from 'react'
import {BookOpen,ChevronRight,Clapperboard,Heart,MoonStar,Soup} from 'lucide-react'
import {cast,leads,pad} from './model.ts'
import type {Lead} from './model.ts'
import {SceneCostumeLink} from './CostumeBook.tsx'
import {Costume,CostumeFace} from './Costume.tsx'
import {useArt,useGame,useUI} from './ui.tsx'
import {nextSupper,pastSupper,recollect,shareSupper,supperLock,supperPage} from './supper.ts'
import {atWork} from './lantern.ts'
import {RelayLink} from './RelayDesk.tsx'

export function SupperMenu({fromInvite}:{fromInvite:boolean}){
  const g=useGame(),image=useArt(),{play,close,chosen}=useUI()
  const [id,pick]=useState<Lead>(()=>fromInvite?chosen:g.partner??leads.find(k=>pastSupper(g,k,0)&&!supperLock(g,k))??leads.find(k=>!supperLock(g,k))??'shen')
  const row=nextSupper(g,id),meal=pastSupper(g,id,0),film=pastSupper(g,id,1)
  const card=supperPage(row),person=cast[id],lock=supperLock(g,id)
  const reply=meal&&recollect(g,meal)
  const [show,toggle]=useState(false)
  function attend(){
    const next=shareSupper(g,id,row.week)
    if(next!==g){close();play(next)}
  }
  return <div className="supper-wrap">
    <div className="supper-select" role="group" aria-label="今晚和谁见面">
      {leads.map(k=>{
        const n=g.suppers?.filter(s=>s.id===k).length??0
        const step=n===2?'已留念':!atWork(g,k)?'待招聘':n?'天台放映':'临街面馆'
        return <button key={k} aria-description={step} aria-label={cast[k].name} aria-pressed={k===id} onClick={()=>{pick(k);toggle(false)}}>
          <CostumeFace id={k} part={n?1:0}/><span>{cast[k].name}<small>{step}</small></span>
          {g.partner===k&&<Heart/>}
        </button>
      })}
    </div>
    <section className="supper-scene">
      <img className="supper-place" alt="" src={image(row.part?'rooftop':'noodles')}/>
      <SceneCostumeLink look={row}>
        <Costume id={id} part={row.part}/>
        <small><Heart/>{person.name}　{g.bond[id]}</small>
      </SceneCostumeLink>
      <div className="supper-text">
        <small>{row.part?<Clapperboard/>:<Soup/>}{row.part?'第二晚　/　天台放映':'第一晚　/　临街面馆'}</small>
        <h3>{card.title}</h3>
        <p>{film?recollect(g,film)?.[2]:card.entry}</p>
        {reply&&<p className="supper-last">上次你说　「{reply[0]}」</p>}
        <div className="supper-actions">
          {!film&&<button className="primary" disabled={!!lock} onClick={attend}><MoonStar/>{lock||(meal?'一起去天台':'一起吃碗面')}</button>}
          {meal&&<button className="soft" aria-expanded={show} onClick={()=>toggle(!show)}><BookOpen/>{show?'收起':'回看我们的话'}</button>}
        </div>
      </div>
    </section>
    {show&&<div className="supper-memory">
      {[meal,film].map((v,i)=>{
        if(!v)return null
        const choice=recollect(g,v)!
        return <section key={i}><Costume id={id} part={v.part} decorative/><small>第 {pad(v.week)} 周　·　{supperPage(v).title}</small>
          <p>我　{choice[0]}</p><p>{person.name}　{choice[1]}</p></section>
      })}
    </div>}
    <p className="supper-rule"><ChevronRight/> {film?'两晚都已留在这里。回看不占用夜晚。':
      meal?'吃面两周后，好感达到 28 或完成一次私人邀约即可看电影。':'只占一晚，不花钱。两周后，好感达 28 或已私人邀约过，就能再约天台电影。'}{!film&&g.week>=31&&!meal?' 余下时间只够第一晚。':''}</p>
    <RelayLink small/>
  </div>
}
