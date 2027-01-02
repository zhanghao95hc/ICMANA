import {SupperMenu} from './SupperMenu.tsx'
import {PostLink} from './NightView.tsx'
import {reserved} from './dateTime.ts'
import {DuetMenu} from './DuetMenu.tsx'
import { FeatureHint } from './Coach.tsx'
import {useState} from 'react'
import {ArrowRight, Check, ChevronRight, Clock3, Lamp, LockKeyhole, Mic2, MoonStar, Sun, Waves} from 'lucide-react'
import { featured, outfitArt, pad, profiles } from './model.ts'
import type { Featured } from './model.ts'
import { fairPlan, firstFair, moveStall, nightDone, nightLock, nightTaken, signName, soundSide, stalls } from './lantern.ts'
import type { NightKind } from './lantern.ts'
import { destination, spendNight } from './afterHours.ts'
import { Modal, useArt, useGame, useUI } from './ui.tsx'

const coords=[[17,17],[50,17],[83,17],[83,50],[83,83],[50,83],[17,83],[17,50]]
function Pavilion(){
  const g=useGame(),{play,toast}=useUI()
  const [from,choose]=useState<number>()
  const [target,hover]=useState<number>()
  const f=fairPlan(g)
  const image=useArt()
  const preview=from!==undefined&&target!==undefined?fairPlan(moveStall(g,from,target)):f
  const focus=from===undefined?null:f.slots[from]
  function swap(i:number){
    if(from===undefined){if(f.slots[i])choose(i);return}
    const result=moveStall(g,from,i)
    if(g!==result){
      play(result)
      toast('摊位已调整，点亮 '+fairPlan(result).count+' 段灯路')
    }
    choose(undefined);hover(undefined)
  }
  return <div className="fair-floor">
    <section className="fair-map" aria-label="港口灯会摊位图">
      <img alt="" src={image('lanterns')}/>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {coords.map(([x,y],i)=>{
          const [u,v]=coords[(i+1)%8]
          return <line key={i} x1={x} y1={y} x2={u} y2={v} className={preview.links[i]?'powered':''}/>
        })}
      </svg>
      {coords.map(([x,y],i)=>{
        const p=f.slots[i]
        return <button key={i} aria-label={i+1+' 号摊位 · '+(p?profiles[p].name:'空位')} aria-pressed={from===i}
          className={p?soundSide(p)?'recorder':'emitter':'vacant'} style={{left:x+'%',top:y+'%'}}
          onPointerEnter={()=>hover(i)} onPointerLeave={()=>hover(undefined)}
          onFocus={()=>hover(i)} onBlur={()=>hover(undefined)} onClick={()=>swap(i)} disabled={!p&&from===undefined}>
          {p?<><img src={image(outfitArt(p,'festival'))} alt=""/><b>{soundSide(p)?<Mic2/>:<Sun/>}{profiles[p].name}</b></>:<span>{pad(i+1)}</span>}
        </button>
      })}
      <output aria-live="polite"><Lamp/><strong>{preview.count} <small>/ 8</small></strong><span>{from!==undefined&&target!==undefined&&from!==target?'试排灯路':'点亮灯路'}</span></output>
    </section>
    <aside>
      <h3>环港栈道</h3>
      <p>让相邻的 <b className="sound-ink">拾音</b> 和 <b className="light-ink">映光</b> 摊位相连。八号与一号也相邻。颜色相同或隔着空位，灯就不会亮。</p>
      <div className="fair-count">
        <span>已开摊 <b>{f.open} / 8</b></span>
        <span>每周合作费 <b>{preview.income} 万</b></span>
        <span>周末口碑 <b>+{preview.rep}</b></span>
      </div>
      <p className="fair-how">{focus?'已选「'+stalls[focus]+'」。点空位移动，点其他摊位互换，再点原位取消。':f.open?'先点摊位，再点去处。调整免费，周末按最终布局结算。全景中可切到灯会夜。':'先约同伴下班见面。第 13 周起到「港口灯会」帮她开摊，再来安排位置。'}</p>
      <div className="fair-prizes">
        <div><Lamp/>2 段　星鱼灯送到两地仓库</div>
        <div><Waves/>4 段　每周口碑 +1</div>
        <div><MoonStar/>8 段　留下一段特别的归港回忆</div>
      </div>
      {focus&&<button className="quiet" onClick={()=>choose(undefined)}>取消选中</button>}
    </aside>
  </div>
}

function Invitation({id,kind,show}:{id:Featured,kind:NightKind,show:()=>void}){
  const g=useGame(),image=useArt()
  const {play,close}=useUI()
  const lock=nightLock(g,id,kind),done=nightDone(g,id,kind),market=kind==='festival'
  const mark=market?signName(id):profiles[id].role
  return <button className={'night-invite'+(done?' visited':'')} disabled={!!lock&&!done}
    aria-label={profiles[id].name+' · '+destination(id,kind)+(lock?' · '+lock:'')} onClick={()=>{
      if(done){show();return}
      const n=spendNight(g,id,kind)
      if(n!==g){close();play(n)}
    }}>
    <img alt="" src={image(outfitArt(id,kind))}/>
    <span className={'night-tag '+(market?(soundSide(id)?'aquamarine':'gold'):'')}>{mark}</span>
    <span className="night-cta"><strong>{profiles[id].name}</strong><span>{destination(id,kind)}</span></span>
    <small>{done?<Check/>:lock?<LockKeyhole/>:<ArrowRight/>}{done?market?'已开摊 · 去排摊':'已赴约 · 看灯会':lock||'今晚见'}</small>
  </button>
}
export function Evenings({duet=false,map=false,supper=false}:{duet?:boolean,map?:boolean,supper?:boolean}){
  const g=useGame(),{open}=useUI(),photo=useArt()
  const completed=featured.filter(id=>nightDone(g,id,'after')).length
  const [page,go]=useState<NightKind|'map'|'duet'|'supper'>(supper?'supper':map?'map':duet?'duet':g.week>=firstFair&&completed?'festival':'after')
  const taken=nightTaken(g)
  const booths=fairPlan(g)
  return <Modal title="下班以后" wide scene="cinema" classes="night-panel" aside={<small>第 {pad(g.week)} 周 · {taken?'已赴约':reserved(g)?'短讯有约':'今晚有空'}</small>}>
    <nav className="tabs" aria-label="夜晚安排">
      <button aria-pressed={page==='after'} onClick={()=>go('after')}>街角见面 <small>{completed} / 8</small></button>
      <button aria-pressed={page==='supper'} onClick={()=>go('supper')}>散场以后 <small>{g.suppers?.length??0} / 12</small></button>
      <button aria-pressed={page==='festival'} onClick={()=>go('festival')}>港口灯会 <small>{booths.open} / 8</small></button>
      <button aria-pressed={page==='map'} onClick={()=>go('map')}>排摊点灯 <small>{booths.count} / 8</small></button>
      <button aria-pressed={page==='duet'} onClick={()=>go('duet')}>两人计划 <small>{g.duet?.weeks.length??0} / 3</small></button>
    </nav>
    <div className="scroll" key={page} data-coach-topic={page==='map'||page==='festival'?'fair':'moments'}>
      {(page!=='supper'||reserved(g))&&<PostLink small={page==='map'&&!reserved(g)}/>}
      {page==='map'&&booths.open<=2&&<FeatureHint id="light" topic="fair" title="把两种摊位接起来" text="先和同伴到灯会开摊，再点两格换位。拾音与映光相邻会亮起一段灯。"/>}
      {page==='supper'?<SupperMenu fromInvite={supper}/>:page==='duet'?<DuetMenu/>:page==='map'?<Pavilion/>:<>
        <header className="night-strip">
          <img alt="" src={photo(page==='festival'?'lanterns':'noodles')}/>
          <div><h3>{page==='after'?'路过她的那条街':'栈道尽头，每个周末亮一次灯'}</h3>
          <p>{page==='after'?'每周一晚，不占日程或公司事务。见面让她的心情 +6，今晚的话，她会带到灯会去。':'第 13 周起，约见过的同伴一起开摊。拾音和映光摊位交错排布，周末可收合作费。'}</p></div>
        </header>
        <div className="night-grid">{featured.map(id=><Invitation key={id} id={id} kind={page} show={()=>go(page==='after'?'festival':'map')}/>)}</div>
      </>}
    </div>
    <div className="next-row">
      <small><Clock3/>{taken?'本周已和'+profiles[taken.id].name+'见面':reserved(g)?'有约，可在短讯中改期':g.week<firstFair?'第 13 周开市 · 见面后可开摊':'还有一次夜晚邀约'}</small>
      <button className="quiet" onClick={()=>open('album')}>回忆相册<ChevronRight/></button>
    </div>
  </Modal>
}
