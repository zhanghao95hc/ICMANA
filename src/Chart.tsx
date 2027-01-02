import { useEffect, useLayoutEffect,useMemo, useRef, useState } from 'react'
import { FeatureHint } from './Coach.tsx'
import { guideFor } from './guidance.ts'
import { shouldTeach } from './tutorialSettings.ts'
import { Anchor, AudioLines, BatteryCharging, Bird, BookOpen, Boxes, CassetteTape, Check,
  ChevronLeft, ChevronRight, ArrowUp, ArrowDown, CloudFog, CloudRain, Coins, Compass, Factory, Lightbulb, LockKeyhole, MapPin,
  RadioTower, Sailboat, SlidersHorizontal, Sun, Waves, Wind, X } from 'lucide-react'
import { cast, coast, has, pad, signed } from './model.ts'
import { remaining } from './enterprise.ts'
import { forecastCash } from './rules.ts'
import { allClips, baseDial, bins, capacity, coastForecast, conditions, gains, islands, linked, modes, objective,
  outputAt, receive, serviceCost, sites, station, stationCost, stationModes, tunedCount, weather, widths } from './coast.ts'
import type { Site, Dial } from './coast.ts'
import { nextStation, scenarios } from './coastPlan.ts'
import { ListeningAlternatives, ListeningWindow } from './ListeningWindow.tsx'
import { sail, sailLock } from './voyage.ts'
import type { IslandOrder } from './voyage.ts'
import { css, Face, IconButton, useArt, useGame, useUI } from './ui.tsx'

const weatherIcons={sun:Sun,wind:Wind,mist:CloudFog,rain:CloudRain}
const markers={pier:Anchor,reed:Bird,pan:Waves,tower:RadioTower,mill:Wind,arch:Sailboat}

function DialPanel({id,leave}:{id:Site,leave:()=>void}){
  const [d,adjust]=useState<Dial>(baseDial)
  const [help,assist]=useState(false)
  const {play,toast}=useUI()
  const g=useGame()
  const {levels,reason,pass}=receive(id,g.route,d)
  const focus=useRef<HTMLDivElement>(null)
  const l=islands[id]
  const targets=levels.filter(b=>b.target)
  useEffect(()=>{
    focus.current?.focus()
    const exit=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();leave()}
    }
    window.addEventListener('keydown',exit,true)
    return ()=>window.removeEventListener('keydown',exit,true)
  },[leave])
  const setCenter=(n:number)=>adjust({...d,center:Math.max(1,Math.min(bins,n))})
  const submit=()=>{
    const next=sail(g,{kind:'tune',id,dial:d})
    if(next===g)return
    play(next)
    leave()
    toast(l.name+'已调谐 · 资金 +6 万 · 口碑至多 +2')
  }
  return <div className="veil">
    <div className="receiver" role="dialog" aria-modal="true" aria-label="拾音调谐" ref={focus} tabIndex={-1}>
      <header><div><small>候鸟 03　/　{l.name}</small><h2>拾音调谐</h2></div>
        <button className="soft" onClick={()=>assist(!help)} aria-pressed={help}><Lightbulb/>提示</button>
        <IconButton label="返回海图" onClick={leave}><X/></IconButton></header>
      <p>点频格移动中心，把两道<span className="good">青色鸟鸣</span>都框进通带，避开<span className="accent">橙色杂音</span>。增益放大后，两道峰值都要落在 8 至 12 之间。</p>
      <div className="signal-window" aria-label="频带输入与输出">
        <div className="good-zone"/><span className="max-tick">12</span><span className="min-tick">8</span>
        {levels.map(b=><button key={b.f} className={'band-bin '+(b.inside?'lit ':'')+(b.target?'song':b.a===9?'noise':'floor')}
          aria-label={'频格 '+b.f+'，'+(b.target?'鸟鸣':b.a===9?'杂音':'底噪')+'，输入 '+b.a+'，输出 '+b.value}
          aria-pressed={b.f===d.center} onClick={()=>setCenter(b.f)}>
          <i style={css({'--input':b.a/16*100+'%','--output':Math.min(14,b.value)/16*100+'%'})}>
            {b.a>1&&<em>{b.inside?b.value:b.a}</em>}
          </i>
          <b>{b.f}</b>
        </button>)}
      </div>
      <div className="dial-controls">
        <div><small>中心频格</small><section>
          <button aria-label="中心左移" disabled={d.center===1} onClick={()=>setCenter(d.center-1)}><ChevronLeft/></button><b>{d.center}</b>
          <button aria-label="中心右移" disabled={d.center===bins} onClick={()=>setCenter(d.center+1)}><ChevronRight/></button>
        </section></div>
        <div><small>带宽 · 格</small><section>{widths.map(width=><button key={width} aria-label={'带宽 '+width} aria-pressed={d.width===width} onClick={()=>adjust({...d,width})}>{width}</button>)}</section></div>
        <div><small>增益</small><section>{gains.map(gain=><button key={gain} aria-label={'增益 '+gain} aria-pressed={d.gain===gain} onClick={()=>adjust({...d,gain})}>×{gain}</button>)}</section></div>
      </div>
      {help&&<aside>两道鸟鸣在第 {targets[0].f}、{targets[1].f} 格。先选正中间，再把带宽收至刚好包住两道峰。原始幅度 {targets[0].a} 和 {targets[1].a} 要乘上同一个增益。</aside>}
      <footer><div><b className={pass?'good':'accent'}>{pass?'两道鸟鸣都清晰可辨':reason}</b>
        <small>首次验收 +6 万 · 口碑 +2 · 本站开机每周多收录 {id==='arch'?3:1} 段</small></div>
        <button className="primary" disabled={!pass} onClick={submit}><Check/>写入芯片</button></footer>
    </div>
  </div>
}

function WeatherRow(){
  const g=useGame()
  return <div className="marine-sky">{[0,1,2].filter(i=>g.week+i<=32).map(i=>{
    const w=weather(g.week+i),a=conditions[w],Icon=weatherIcons[w]
    return <div key={i} title={a.desc} className={w}><Icon/><div>
      <b>{!i?'本周':(g.week+i)+' 周'} · {a.label}</b><small>日照补电 +{a.solar}{!i&&has(g,'stormCells')&&g.week===27?'，备用 +2':''}</small>
    </div></div>
  })}</div>
}

function ListeningForecast({apply}:{apply:(a:IslandOrder)=>void}){
  const g=useGame()
  const {selected,plans}=useMemo(()=>scenarios(g),[g])
  if(!g.isles?.stations.length)return null
  const need=selected.need
  return <details className="sea-comparison">
    <summary>过境前预计 {selected.clips} 段 <span className={need?'accent':'good'}>{need?'预计差 '+need+' 段':allClips(g)>=objective(g).clips?'已达标':'预计达标'}</span><ChevronRight/></summary>
    <p>按当前站点、人员和海况逐周计算。未计后续选择、补能和调谐。切档立即生效，可随时切回。</p>
    <div className="mode-comparison">
      {plans.map(p=><button key={p.mode} aria-label={'切换为'+stationModes[p.mode].name+'档'} aria-pressed={p===selected}
        onClick={()=>{if(p!==selected)apply({kind:'mode',value:p.mode})}}>
        {stationModes[p.mode].name}<b>{p.clips} 段</b>
      </button>)}
    </div>
    <div className="listening-weeks">
      {selected.weeks.map(w=>{
        const Sky=weatherIcons[w.sky],down=g.isles!.stations.length-w.active
        return <div key={w.week} className={down?'low':''} aria-label={'第 '+w.week+' 周'+conditions[w.sky].label+'，预计 '+w.clips+' 段，停采 '+down+' 站'}>
          <small>{pad(w.week)} 周</small><Sky/><b>{w.clips} 段</b>{down>0&&<small>停 {down} 站</small>}
        </div>
      })}
    </div>
  </details>
}

function MapDetail({id,apply,listen,guide,align}:{id:Site,guide:boolean,align:boolean,apply:(a:IslandOrder)=>void,listen:()=>void}){
  const g=useGame(),{open}=useUI()
  const def=islands[id],s=station(g,id)
  const {cash,parts}=stationCost(g,id)
  const source=s?outputAt(g,s):null
  const construct={kind:'erect' as const,id}
  const why=sailLock(g,construct)
  const outing={kind:'story' as const,id}
  const taped=has(g,'island-'+id)
  const mystery=sailLock(g,{kind:'mystery'})
  const story=sailLock(g,outing)
  const Marker=markers[id]
  return <section className="station-content" aria-label={def.name+'站点'} tabIndex={-1} key={id}>
    <header><span><Marker/></span><div><small>观测点 {pad(sites.indexOf(id)+1)}　/　{!s?linked(g,id)?'可抵达':'等待中继':'第 '+s.week+' 周建成'}</small>
      <h2>{def.name}</h2></div></header>
    <p>{def.brief}</p>
    {!s||!source?<div className="station-quote">
      <dl>
        <div><dt>标准收录</dt><dd>每周 {def.base} 段</dd></div>
        <div><dt>建站费</dt><dd className={cash>g.cash?'bad':''}>{cash} 万</dd></div>
        <div><dt>使用现货</dt><dd className={parts>g.stock?'bad':''}>{parts} / {g.stock} 批</dd></div>
        <div><dt>公司事务</dt><dd>1 次</dd></div>
      </dl>
      {linked(g,id)&&<ListeningWindow game={g} id={id}/>}
      <button className="primary" data-coach-glow={guide&&!why||undefined} disabled={!!why} onClick={()=>apply(construct)}><RadioTower/>{why||'在'+def.name+'建站'}</button>
      <small>{g.stock<parts?g.week===32?'已到末周，量产入库晚于建站。可以从周初重排。':'量产在周末入库。记得设好建站留货，再推进本周。':'立即使用现货，不计入外售。新站满电，本周开始收录。'}</small>
      {g.stock<parts&&g.week<32&&<button className="soft" onClick={()=>open('lab')}><Factory/>安排生产</button>}
      <div className="station-companion"><Face id={def.lead}/><span>建成后可与{cast[def.lead].name}在这里见面</span></div>
    </div>:<>
      <div className="station-reading">
        <div><span>电量 {s.power} → {source.power}</span><b className={source.online?'good':'bad'}>{source.online?'预计 +'+source.clips+' 段':'电量不足 · 停采'}</b></div>
        <div className="station-cells">{Array.from({length:capacity},(_,i)=><i key={i} className={i<source.power?'charged':i<s.power?'used':''}/>)}</div>
        <small>周初补电 +{source.solar}，最高 6 格　·　已录 {s.recorded} 段</small>
      </div>
      {s.tuned?<div className="station-memory"><b><AudioLines/>{def.voice}</b><p>{def.after}</p></div>:
        <button className="soft" data-coach-glow={align||undefined} onClick={listen}><SlidersHorizontal/>拾音调谐<small>每周 +{id==='arch'?3:1} 段</small></button>}
      <button className="station-companion" disabled={!!story} onClick={()=>apply(outing)}>
        <Face id={def.lead}/><div><b>{cast[def.lead].name}</b><small>{story||'一起去岛上 · 不占日程'}</small></div>{taped?<Check/>:<ChevronRight/>}
      </button>
      {id==='tower'&&<button className="take-tape soft" disabled={!!mystery} onClick={()=>apply({kind:'mystery'})}><CassetteTape/>{mystery||'找回旧磁带'}</button>}
    </>}
  </section>
}

export function Chart(){
  const g=useGame()
  const {play,back,close,toast,open,library:{settings},followTip}=useUI()
  const tip=useMemo(()=>guideFor(g).lead,[g])
  const guiding=followTip===tip.id||shouldTeach(settings.teaching,tip.id,tip.notice)
  const image=useArt()
  const [id,choose]=useState<Site>(()=>(guiding?tip.tune:undefined)??nextStation(g)?.id??sites.find(k=>!station(g,k)&&linked(g,k))??'tower')
  const [receiver,tune]=useState(false)
  const pane=useRef<HTMLDivElement>(null)
  const [away,showReturn]=useState(false)
  // Only scroll on an explicit request. Browsing the chart or returning
  // from an overlay must leave the map at the location the player chose.
  useLayoutEffect(()=>{
    if(followTip!==tip.id)return
    pane.current?.querySelector<HTMLElement>('[data-coach-glow]:not(:disabled)')?.scrollIntoView({block:'nearest'})
  },[followTip,tip.id])
  const jump=()=>{
    const area=pane.current
    if(!area)return
    const marker=area.querySelector<HTMLElement>('.site-point[aria-pressed=true]')
    const stationInfo=area.querySelector<HTMLElement>('.station-content')
    if(!stationInfo||!marker)return
    const next=away?marker:stationInfo
    const start=stationInfo.getBoundingClientRect().top-area.getBoundingClientRect().top+area.scrollTop
    area.scrollTop=away?0:start-6
    next.focus({preventScroll:true})
    if(away)marker.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  if(!coast(g))return null
  const log=g.isles,totals=coastForecast(g),contract=objective(g),cash=forecastCash(g)
  const service={kind:'service' as const}
  const serviceLock=sailLock(g,service)
  const w=weather(g.week)
  const apply=(a:IslandOrder)=>{
    const next=sail(g,a)
    if(next===g){toast(sailLock(g,a));return}
    if(next.phase==='read')close()
    play(next)
    if(a.kind==='erect')toast(islands[id].name+'上线，可调谐或与同伴见面')
    if(a.kind==='service')toast('各站电池已补满')
  }
  return <>
    <div className="chart-layer" role="dialog" aria-modal="true" aria-label="群岛海图" data-coach-topic={tip.topic==='listen'||station(g,id)?'listen':'island'} inert={receiver}>
      <header className="chart-top">
        <IconButton label="返回工作室" onClick={back}><ChevronLeft/></IconButton>
        <h2>折青群岛</h2><span>第 {g.week} / 32 周</span>
        <button className="chart-jump" onClick={jump} aria-label={away?'回海图选址':'看站点 · '+islands[id].name}>
          {away?<><ArrowUp/>回海图</>:<>看站点<ArrowDown/></>}
        </button>
        <div className="ship-budget"><span><Coins/>{g.cash} 万</span><span><Boxes/>库存 {g.stock} 批</span><span>事务 {remaining(g)}</span></div>
        <IconButton label="游戏手册" onClick={()=>open('guide')}><BookOpen/></IconButton>
      </header>
      <div className="chart-body scroll" ref={pane} onScroll={e=>{
        const moved=e.currentTarget.scrollTop>52
        if(moved!==away)showReturn(moved)
      }}>
        <section className="chart-water">
          <div className="marine-map">
            {/* A relative CSS variable would resolve from assets/ in the production stylesheet. */}
            <img className="chart-art" src={image('shoals')} alt="" fetchPriority="high" draggable={false}/>
            <div className={'sea-glow '+w}/>
            <svg className="chart-routes" viewBox="0 0 1600 900" preserveAspectRatio="none">
              {sites.flatMap(k=>islands[k].from.map(from=>{
                const a=islands[from],b=islands[k]
                const state=station(g,k)&&station(g,from)?'on':station(g,from)&&k===id?'next':''
                const cx=(a.x+b.x)*8+(a.x<b.x?50:-30),cy=(a.y+b.y)*4.5+(a.y<b.y?-60:65)
                const d='M'+a.x*16+' '+a.y*9+' Q'+cx+' '+cy+' '+b.x*16+' '+b.y*9
                return <g key={k+from} className={state}><path className="under" d={d}/><path d={d}/></g>
              }))}
            </svg>
            {sites.map(k=>{
              const spot=station(g,k),online=spot&&outputAt(g,spot).online
              const a=islands[k],Marker=spot?online?spot.tuned?AudioLines:RadioTower:BatteryCharging:linked(g,k)?MapPin:LockKeyhole
              return <button key={k} data-coach-glow={guiding&&(tip.site===k||tip.tune===k)&&id!==k||undefined} aria-label={a.name} title={a.name} aria-pressed={id===k} className={'site-point '+(spot?online?'active':'sleeping':linked(g,k)?'open':'waiting')}
                style={{left:a.x+'%',top:a.y+'%'}} onClick={()=>choose(k)}><i><Marker/></i><span>{a.name}{spot&&<em>{online?' +'+outputAt(g,spot).clips:' 停'}</em>}</span></button>
            })}
            <div className="chart-compass"><Compass/>折青海域</div>
          </div>
          <WeatherRow/>
          <div className="chart-config">
            <div><b>全网监听</b><div className="config-row">{modes.map(value=>{
              const m=stationModes[value]
              return <button key={value} aria-label={m.name} data-coach-glow={guiding&&tip.mode===value||undefined} onClick={()=>apply({kind:'mode',value})} aria-pressed={log.mode===value}>{m.name}<small>耗 {m.drain} 格</small></button>
            })}</div><small>{log.mode==='auto'?'每站按标准收录':'每站收录 '+signed(stationModes[log.mode].delta)+' 段'}，缺电时停采蓄电。</small></div>
            <div><b>建站留货</b><div className="config-row">{[0,15,30,45].map(value=>
              <button key={value} aria-label={'留货 '+value+' 批'} data-coach-glow={guiding&&tip.reserve===value||undefined} onClick={()=>apply({kind:'reserve',value})} aria-pressed={log.reserve===value}>{value} 批</button>)}</div>
              <small className={g.week===32&&log.reserve?'accent':''}>{g.week===32&&log.reserve?'末周建议清空留货。':'周末只卖超出部分。'}预计外售 {cash.ships} 批。</small></div>
          </div>
        </section>
        <aside className="station-side">
          <div className="chart-goal">
            <div><b>{contract.label}</b><small>第 32 周验收</small></div>
            <dl>{[['站点',log.stations.length,contract.sites],['录音',allClips(g),contract.clips],['外售',g.shipped,contract.ship]].map(([name,n,m])=>
              <div key={name}><dt>{name}</dt><dd className={n>=m?'good':''}>{n}<small> / {m}</small></dd></div>)}</dl>
          </div>
          {!log.stations.length&&<FeatureHint id="pier" topic="island" title="从燕尾港起步" text="比较现在和下周建站的收录量。建站立即扣现货、资金和一次事务。" notice="milestones"/>}
          {log.stations.length===1&&!tunedCount(g)&&!tip.site&&<FeatureHint id="listen" topic="listen" title="第一站已上线" text="点已建站可调谐。继续扩站前，先在「建站留货」里留下需要的批次。"/>}
          <ListeningForecast apply={apply}/>
          <ListeningAlternatives game={g} choose={choose}/>
          <MapDetail id={id} guide={guiding&&tip.site===id} align={guiding&&tip.tune===id} apply={apply} listen={()=>tune(true)}/>
          <div className="fleet-report">
            <div><b><AudioLines/>预计收录 {totals.clips} 段</b><span>服务费 +{totals.income} 万{totals.indexing?'（含索引 '+totals.indexing+' 万）':''}</span></div>
            <p>{totals.active} / {log.stations.length} 站开机 · {tunedCount(g)} 站调谐{totals.extra?' · 联合分析 +'+totals.extra+' 段':''}</p>
            <button className="soft" disabled={!!serviceLock} onClick={()=>apply(service)}><BatteryCharging/>{serviceLock||'全站补能 · '+serviceCost(g)+' 万 · 1 事务'}</button>
            {!has(g,'oldTape')&&tunedCount(g)>=3&&station(g,'tower')&&id!=='tower'&&<button className="quiet accent" onClick={()=>choose('tower')}><CassetteTape/>灯塔传来奇怪的声音</button>}
          </div>
        </aside>
      </div>
    </div>
    {receiver&&<DialPanel id={id} leave={()=>tune(false)}/>}
  </>
}
