import { FeatureHint } from './Coach.tsx'
import { designs, sampleAt } from './trials.ts'
import {lampNames,lampStatus,lampTalk} from './lampStories.ts'
import { Sketchbook } from './Sketchbook.tsx'
import { tryWish } from './interiorPlans.ts'
import { wishState, thank } from './wishes.ts'
import { chats, conversations, listen } from './neighbours.ts'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Armchair, ArrowLeft, ArrowLeftRight, Boxes, Check, Crosshair, Heart, Info, Maximize2, Move, Paintbrush, Package, Redo2, RotateCw, Undo2, Users, X } from 'lucide-react'
import { isFounder, leads, profiles, signed } from './model.ts'
import type { Game, Identity, Lead } from './model.ts'
import { activeRiver, built, townName } from './enterprise.ts'
import { useGame, useUI, Face, IconButton, css } from './ui.tsx'
import { availablePlan, forecastCash } from './rules.ts'
import { staffIncome,carpet, coatings, condition, cost, currentFloor, deskFor, desks, facilityMorale, fitOut, furnishings, inBounds, kinds, layoutProblem, materials, moodName, moveIn, nextId, obstruction, paint, preferences, refit, relationName, resetRoom, same, shape, square, storage, teamAt, tiles, workplace } from './workplace.ts'
import type { Cell, Floor, Kind, Piece } from './workplace.ts'
import {PostLink} from './NightView.tsx'
import { giftKind } from './workplace.ts'
import { sprite } from './furniture.ts'
import { FloorView } from './FloorView.tsx'
import type { Pick } from './FloorView.tsx'

type Mode='seats'|'furniture'|'finish'
const stages=[['furniture','家具',Armchair],['seats','工位',Users],['finish','装修',Paintbrush]] as const
const jobs={shen:'设计和修调',xia:'验证和标定',xu:'接单和路演',lin:'版图和加固'} as const
function Mood({n,label,diff=0}:{n:number,label:string,diff?:number}){
  return <div className="feel-bar"><small>{label}</small><strong>{n}{diff!==0&&<em className={diff>0?'good':'bad'}>{signed(diff)}</em>}</strong>
    <span><i style={{width:n+'%',background:n>=70?'var(--mint)':n<52?'var(--bad)':'var(--peach)'}}/></span>
  </div>
}
function Feelings({g,id,f,short=false}:{g:Game,id:Identity,f:Floor,short?:boolean}){
  const now=condition(g.company,id,f),prev=condition(g.company,id)
  const trait=preferences[id]
  const state=wishState(g,id,f)
  const benefit=Object.hasOwn(jobs,id)?jobs[id as keyof typeof jobs]:'岗位产出'
  return <div className="feelings">
    <div className="feel-head"><b>{moodName(now.score)}</b><small>周末心情 {signed(now.change)}</small></div>
    <div className="feel-gauges"><Mood n={now.score} label="心情"/><Mood n={now.comfort} diff={now.comfort-prev.comfort} label="舒适"/><Mood n={now.focus} diff={now.focus-prev.focus} label="专注"/></div>
    <div className="seat-request"><small>{state.streak===2?'心愿已达成':'心愿 '+state.streak+' / 2 周'}</small>
      {state.requirements.map(r=><span key={r.kind} className={r.ready?'good':'muted'}>{r.ready?'✓ ':''}{r.title}</span>)}</div>
    <p className="feel-trait"><strong>{trait.name}</strong>　{trait.likes}</p>
    <div className="feel-bonuses">{now.reasons.map(r=><span key={r.name} className={r.impact>0?'good':'bad'}>{r.name} · {r.metric}{signed(r.impact)}</span>)}
    </div>
    <small className="feel-effect">{benefit} {signed(now.bonus)}{Object.hasOwn(jobs,id)?' 点':' 万 / 周'}　·　专注 78 起加成，低于 52 受损</small>
    {!short&&<div className="tie-list">
      <h4>同事关系 <small>本周变化</small></h4>
      {!now.coworkers.length&&<small>暂时独自驻场</small>}
      {now.coworkers.map(t=><div key={t.other}>
        <span>{profiles[t.other].name}</span><small>{t.title}</small>
        <b>{relationName(t.prev)} {t.prev}</b><em className={t.shift<0?'bad':'good'}>{signed(t.shift)}</em>
      </div>)}
    </div>}
  </div>
}
export function Colleague({person:id,hide,seat}:{person:Identity,hide:()=>void,seat:()=>void}){
  const g=useGame(),{open,select,layer,play}=useUI()
  const stories=conversations(g,id)
  const f=currentFloor(g.company),desk=deskFor(f,id)
  const lead=leads.find(k=>k===id)
  const isLead=!!lead
  const sample=lead&&sampleAt(g,lead)
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{if(!layer&&e.key==='Escape'){e.stopImmediatePropagation();hide()}}
    window.addEventListener('keydown',escape,true)
    return ()=>window.removeEventListener('keydown',escape,true)
  },[hide,layer])
  return <article className="colleague" aria-label={profiles[id].name+'的工位状态'}>
    <div className="colleague-top">
      <Face id={id}/>
      <div><h3>{profiles[id].name}</h3><small>{desk&&square(desk)}　·　{profiles[id].role}</small></div>
      <IconButton label="收起员工信息" onClick={hide}><X/></IconButton>
    </div>
    <div className="scroll">
      {wishState(g,id).claimable&&<button className="chat-link" onClick={()=>play(thank(g,id))}>心愿已完成 · 收取回礼</button>}
      {isFounder(id)&&!lampStatus(g,id)&&<button className="chat-link" onClick={()=>play(lampTalk(g,id))}>灯下小事 · {lampNames[id]}</button>}
      {stories.map(i=><button className="chat-link" key={i} onClick={()=>play(listen(g,i))}>听听他们在说什么 · {chats[i].title}</button>)}
      {lead&&g.week>=2&&<PostLink small id={lead}/>}
      {lead&&<button className="chat-link" onClick={()=>open('agenda',leads.indexOf(lead))}>{sample?.done?(sample.path==='keep'?'桌上的':'已交付 · ')+designs[lead].name:sample?'结对试作 · '+designs[lead].name:'结对试作 · 看看她的提案'}</button>}
      <Feelings g={g} id={id} f={f}/></div>
    <div className="colleague-actions">
      <button className="soft" onClick={()=>{if(isLead)select(id as Lead);open(isLead?'invite':'mail')}}>{isLead?<><Heart/>私人邀约</>:'员工来信'}</button>
      <button className="primary" onClick={seat}><ArrowLeftRight/>调换工位</button>
    </div>
  </article>
}

export function FurnitureIcon({kind,dir=0,tint=0}:{kind:Kind,dir?:number,tint?:number}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=ref.current!.getContext('2d')!
    ctx.clearRect(0,0,124,124)
    const offset=kind==='sofa'||kind==='runner'?[24,-24,-24,24][dir]:0
    ctx.drawImage(sprite(kind,dir,tint),-50-offset,kind==='sofa'||carpet(kind)?-30:-13)
  },[kind,dir,tint])
  return <canvas ref={ref} width={124} height={124} aria-hidden="true"/>
}
function Stock({f,pick,active}:{f:Floor,pick:(k:Kind)=>void,active?:Kind}){
  const [cat,choose]=useState('全部')
  const filters=['全部','专注','休息','绿植','装饰','仓库']
  const shown=kinds.filter(k=>(!giftKind(k)||f.owned[k])&&(cat==='全部'||(cat==='仓库'?storage(f,k)>0:furnishings[k].cat===cat)))
  return <>
    <div className="shop-filter">{filters.map(k=><button onClick={()=>choose(k)} aria-pressed={k===cat} key={k}>{k}</button>)}</div>
    <div className="shop-grid">{shown.map(k=>{
      const {name,cost,info}=furnishings[k],n=storage(f,k)
      return <button key={k} disabled={!cost&&n<=0} onClick={()=>pick(k)} title={info} aria-label={name} aria-pressed={active===k}>
        <FurnitureIcon kind={k}/><span>{name}</span>
        <small className={n>0?'good':''}>{n>0?'库存 ×'+n:k==='desk'?'工位已放满':giftKind(k)?'赠品已放置':cost+' 万'}</small>
      </button>
    })}</div>
    {!shown.length&&<p className="decor-tip">这里还没有收纳的家具。点选房间内的家具后，选择「收纳」。</p>}
  </>
}
const paintColors=['#dbb990','#7fc3de','#ee9a97','#a8c87b','#945952']
type SelectDetail={g:Game,item:Piece,ghost:boolean,invalid:string,act:(k:'move'|'rotate'|'store'|'confirm'|'cancel'|'assign')=>void,paintIt:(n:number)=>void}
function PieceTools({item:p,ghost,invalid,act,paintIt}:SelectDetail){
  const info=furnishings[p.kind]
  return <div className="piece-tools">
    <div className="selection-top"><FurnitureIcon kind={p.kind} dir={p.dir} tint={p.tint}/>
      <div><h3>{info.name} <small>{square(p)}</small></h3><p>{p.owner?profiles[p.owner].name+' · ':''}{info.info}</p></div>
      <IconButton label={ghost?'取消摆放':'取消选择'} onClick={()=>act('cancel')}><X/></IconButton>
    </div>
    <div className="paint-list">{paint.map((caption,i)=><button aria-label={caption} title={caption} onClick={()=>paintIt(i)} key={i} aria-pressed={i===(p.tint??0)} style={css({'--swatch':paintColors[i]})}/>)}</div>
    <div className="piece-cmds">
      {!ghost&&<button onClick={()=>act('move')}><Move/>移动</button>}
      <button onClick={()=>act('rotate')}><RotateCw/>旋转</button>
      {ghost?<button disabled={!!invalid} onClick={()=>act('confirm')}><Check/>放在这里</button>:
        <button onClick={()=>act('store')} disabled={!!p.owner}><Package/>收纳</button>}
      {!ghost&&p.kind==='desk'&&<button onClick={()=>act('assign')}><Users/>换座</button>}
    </div>
    {ghost&&<small className={invalid?'bad':'good'}>{invalid||'点击格子放下，右键取消，R 旋转'}</small>}
  </div>
}
function draftGame(g:Game,f:Floor){
  const home=workplace(g.company)
  return {...g,company:{...g.company,workplace:{...home,floors:{...home.floors,[g.company.town]:f}}}}
}
type Init={first:Mode,startId?:number,person?:Identity,exit:()=>void}
export function Decorate({first,startId,person,exit}:Init){
  const g=useGame()
  const {toast,play,ask,layer}=useUI()
  const c=g.company,town=c.town,size=shape(c,town)
  const start=useMemo(()=>currentFloor(c),[c])
  const [mode,setMode]=useState(first)
  const [past,record]=useState<Floor[]>([start])
  const [at,seek]=useState(0)
  const f=past[at]
  const [selected,mark]=useState<number|undefined>(startId)
  const [ghost,setGhost]=useState<Piece>()
  const [member,choose]=useState<Identity|undefined>(person??teamAt(c,town)[0])
  const [focus,focusOn]=useState<Cell>()
  const [help,explain]=useState(false)
  const [wide,view]=useState(false)
  const invalid=ghost?obstruction(c,town,refit(f,ghost)):''
  const proposal=useMemo(()=>ghost&&!invalid?refit(f,ghost):f,[f,ghost,invalid])
  const price=cost(proposal)
  const diff=JSON.stringify(start)!==JSON.stringify(f)
  const after=useMemo(()=>draftGame(g,proposal),[g,proposal])
  const impacts=teamAt(c,town).flatMap(id=>{
    const next=condition(c,id,proposal),prev=condition(c,id,start)
    const df=next.focus-prev.focus,dc=next.comfort-prev.comfort
    return df||dc?[{id,df,dc}]:[]
  })
  const morale=facilityMorale(after.company)
  const picked=f.items.find(o=>o.id===selected)
  const changed=useMemo(()=>fitOut(g,f),[g,f])
  const lock=layoutProblem(c,town,f)||(price>g.cash?'资金不足':changed===g?'暂时无法施工':availablePlan(changed).length!==g.plan.length?'请先调整冲突日程':'')
  function helpWish(id:Identity){
    const draft=tryWish(g,f,id)
    if(!draft){toast('工位附近没有合适的空地，试试挪动工位或收起家具');return}
    if(draft===f){toast('两件家具都已覆盖座位');return}
    update(draft)
    toast('已试摆'+profiles[id].name+'需要的家具 · 预计新增 '+(cost(draft)-cost(f))+' 万，可撤销')
  }
  function resetSelection(){setGhost(undefined);mark(undefined)}
  function clear(){if(ghost)setGhost(undefined);else mark(undefined)}
  function update(next:Floor,select?:number){
    if(next===f)return
    const why=layoutProblem(c,town,next)
    if(why){toast(why);return}
    const history=[...past.slice(0,at+1),next].slice(-81)
    record(history);seek(history.length-1);setGhost(undefined);mark(select)
  }
  function revert(i:number){resetSelection();seek(Math.min(past.length-1,Math.max(i,0)))}
  function switchTo(name:Mode){
    resetSelection();setMode(name);explain(false);view(false)
    if(name==='seats'&&picked?.owner)choose(picked.owner)
  }
  function finish(){
    if(ghost){toast('请先放下或取消手里的家具');return}
    if(!diff){exit();return}
    if(lock){toast(lock);return}
    const done=()=>{play(changed);exit();toast(townName[town]+'布局已保存'+(price?' · 支出 '+price+' 万':''))}
    if(price){
      const budget=forecastCash(changed)
      const before=staffIncome(c),actual=staffIncome(changed.company)
      const impact='工位对周士气影响 '+signed(facilityMorale(c))+' → '+signed(facilityMorale(changed.company))+'，专员工位产出 '+signed(before)+' → '+signed(actual)+' 万。'
      ask({title:'购入家具并应用',body:'新家具共 '+price+' 万，余额 '+changed.cash+' 万。本周预计结余 '+budget.amount+' 万。'+impact+'周末的心情带到下周，在办公室「收支明细」可回看反馈。已购家具可以免费重放。',ok:'确认应用',run:done})
    }else done()
  }
  function leave(){
    if(!diff&&!ghost){exit();return}
    ask({title:'放弃这次调整',body:'离开后恢复开始布置前的房间和座位，本次试摆不会扣款。',ok:'放弃调整',run:exit})
  }
  function rotate(){
    const p=ghost??picked
    if(!p)return
    const next={...p,dir:(p.dir+1)%4}
    if(ghost||obstruction(c,town,refit(f,next)))setGhost(next)
    else update(refit(f,next),p.id)
  }
  function storePiece(){
    if(!picked||ghost)return
    if(picked.owner){toast('先把这位员工调到空位，再收纳工位');return}
    update({...f,items:f.items.filter(o=>o.id!==picked.id)})
  }
  function place(p:Piece){
    const next=refit(f,p)
    const why=layoutProblem(c,town,next)
    if(why){setGhost(p);toast(why);return}
    update(next,p.id)
  }
  function chooseItem(k:Kind){
    const origin={id:nextId(f),kind:k,x:Math.floor(size.w/2),y:Math.floor(size.h/2),dir:0,tint:0}
    let initial=origin
    outer:for(let d=0;d<size.w+size.h;d++)for(let y=0;y<size.h;y++)for(let x=0;x<size.w;x++){
      const p={...origin,x,y}
      if(Math.abs(x-origin.x)+Math.abs(y-origin.y)!==d||obstruction(c,town,refit(f,p)))continue
      initial=p;break outer
    }
    mark(undefined);setGhost(initial);explain(false)
  }
  function assign(id:number){
    const target=desks(f).find(p=>p.id===id)
    if(!member||!target){toast('点选一张工位，或使用右侧的工位编号');return}
    if(target.owner===member){toast('这是'+profiles[member].name+'现在的工位');return}
    const newLayout=moveIn(f,member,id)
    update(newLayout)
    toast(profiles[member].name+(target.owner?'与'+profiles[target.owner].name+'调换座位':'调至 '+square(target)))
  }
  function click({cell,item}:Pick){
    if(mode==='seats'){if(item?.kind==='desk')assign(item.id);else toast('请点选要去的工位或椅子');return}
    if(mode==='finish')return
    if(ghost){if(!inBounds(cell,size)){toast('请在室内空地上摆放');return}place({...ghost,...cell});return}
    if(!item){mark(undefined);return}
    const under=f.items.find(p=>carpet(p.kind)&&tiles(p).some(c=>same(c,cell)))
    mark(selected===item.id?under?.id:item.id)
    explain(false)
  }
  function preview(cell:Cell){
    setGhost(old=>!old||same(old,cell)||!inBounds(cell,size)?old:{...old,...cell})
  }
  function controls(which:Parameters<SelectDetail['act']>[0]){
    if(which==='rotate')rotate()
    if(which==='move')setGhost(picked)
    if(which==='cancel')clear()
    if(which==='store')storePiece()
    if(which==='confirm'&&ghost)place(ghost)
    if(which==='assign')switchTo('seats')
  }
  function paintIt(tint:number){
    if(ghost)setGhost({...ghost,tint})
    else if(picked)update(refit(f,{...picked,tint}),picked.id)
  }
  function reset(){
    ask({title:'恢复推荐布局',body:'重新摆放工位与家具，恢复初始配色。额外购入的家具会留在仓库。应用前可以撤销。',ok:'恢复布局',run:()=>update(resetRoom(c,town,f))})
  }
  useEffect(()=>{
    function onKey(e:KeyboardEvent){
      if(layer)return
      if(e.key==='Escape'){
        e.stopImmediatePropagation()
        if(ghost||selected!==undefined)clear()
        else if(help)explain(false)
        else if(wide)view(false)
        else leave()
      }
      if(e.key==='r'||e.key==='R')rotate()
      if(e.key==='Delete')storePiece()
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();revert(at+(e.shiftKey?1:-1))}
      if(ghost&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)){
        const next={x:ghost.x+Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),y:ghost.y+Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')}
        e.preventDefault();preview(next)
      }
      if(ghost&&e.key==='Enter'&&!(e.target instanceof HTMLButtonElement))place(ghost)
    }
    window.addEventListener('keydown',onKey,true)
    return ()=>window.removeEventListener('keydown',onKey,true)
  })

  return <section className={'screen decorate'+(wide?' expanded-map':'')} aria-label="办公室布置" data-coach-topic="room">
    <header className="decorate-top">
      <IconButton label="退出布置" onClick={leave}><ArrowLeft/></IconButton>
      <h2>{townName[town]}<small>{size.w} × {size.h} 格</small></h2>
      <nav>{stages.map(([id,title,Icon])=><button key={id} aria-pressed={mode===id} onClick={()=>switchTo(id)}><Icon/>{title}</button>)}</nav>
      <div className="decor-history">
        <IconButton label="撤销调整" disabled={!at} onClick={()=>revert(at-1)}><Undo2/></IconButton>
        <IconButton label="重做调整" disabled={at>=past.length-1} onClick={()=>revert(at+1)}><Redo2/></IconButton>
        <IconButton label="布置说明" active={help} onClick={()=>{explain(!help);view(false)}}><Info/></IconButton>
        <IconButton label={wide?'展开工具栏':'收起工具栏'} onClick={()=>view(!wide)}><Maximize2/></IconButton>
      </div>
    </header>
    <div className="decorate-scene">
      <FloorView g={g} room={f} edit ghost={ghost} invalid={invalid} person={mode==='seats'?member:undefined}
        selected={mode==='seats'&&member?deskFor(f,member)?.id:selected} onHover={preview} onSelect={click} group={mode}
        clear={clear} onDrag={p=>{mark(p.id);setGhost(p)}} focus={focus}/>
      <div className="decor-position">{mode==='seats'?member?profiles[member].name+' → 点击目标工位 · 数字为本周关系变化':'分部还没有派驻员工':ghost?invalid||'点空格放置 · R 旋转':mode==='finish'?'挑选材质，或保存与试摆布局图纸':'点击家具编辑，拖动可移动'}</div>
      {!!impacts.length&&mode==='furniture'&&<div className="layout-compare">
        {impacts.map(({id,df,dc})=><span key={id}>{profiles[id].name} {df!==0&&<em className={df>0?'good':'bad'}>专注{signed(df)}</em>} {dc!==0&&<em className={dc>0?'good':'bad'}>舒适{signed(dc)}</em>}</span>)}
      </div>}
      {wide&&<button className="tools-restore soft" onClick={()=>view(false)}><Boxes/>工具栏</button>}
    </div>
    <aside className="decor-pane">
      {help?<div className="scroll explain-decor">
        <h3>布置手册</h3>
        <p>拖动空地平移，滚轮或双指缩放。点选家具后按「移动」或直接拖动，点地面落位。R 旋转，右键或 Esc 取消，Ctrl + Z 撤销。点地毯外露的一角或再次点击上面的家具，能选到下层。</p>
        <p>沙发和长毯占两格，工位占桌面和椅子两格。椅子是员工的专属目标。门口、走道和需要使用的设备旁要留通路。高亮区域表示家具的作用范围，同类效果不叠加。</p>
        <p>挑一个人，再点目标座位，已有同事时会互换。窗边、设备噪音、植物、合拍的邻座都会改变专注或舒适。专注影响产出，舒适影响每周心情，心情又会改变专注。个人心情变化取平均后计入全员士气。</p>
        <p>两人的距离按椅子横纵格数之和计算。同城三格内更易熟络，喜欢安静和爱聊天的人贴邻时可能疏远。关系达到 33 获得熟悉邻座加成，首次达到 54 另获口碑。杜若和程屿靠近时来信会更早送达。</p>
        <p>「工位 → 试摆心愿」会尝试在空格里添置同事需要的家具。把方案保存在「装修 → 我的布局图纸」，换个周目也能取用。试摆不花钱，确认应用才会付款。</p>
        <p>工位随租约附送。总部扩建、分部及中试车间均可增设工位。收纳空工位后要从仓库重新摆好，才能入职。改色、换座和移动不占事务。</p>
        <button className="soft" onClick={()=>explain(false)}>了解了</button></div>:
      mode==='furniture'?<>
        {(ghost||picked)&&<PieceTools g={g} item={(ghost??picked)!} ghost={!!ghost} invalid={invalid} act={controls} paintIt={paintIt}/>}
        <div className="scroll">
          {!ghost&&!picked&&<div className="shop-intro"><h3>家具清单</h3><button onClick={reset}><RotateCw/>推荐布局</button></div>}
          {!ghost&&!picked&&g.week<=3&&<FeatureHint id="furniture" topic="room" title="先试摆" text="选家具再点空地，给椅子留出走道。应用布置才会扣费。"/>}
          <Stock f={f} pick={chooseItem} active={ghost?.kind??picked?.kind}/>
        </div>
      </>:mode==='seats'?<>
        {!member?<div className="scroll"><h3>等待同事到岗</h3><p className="decor-tip">可先布置好分部。前往招聘页，录用一位员工或将总部专员调来。</p></div>:<>
          <div className="staff-picks">{teamAt(c,town).map(id=><button aria-label={'选中'+profiles[id].name} aria-pressed={member===id} key={id} onClick={()=>choose(id)}><Face id={id}/><small>{profiles[id].name}</small></button>)}</div>
          <div className="scroll" key={member}><div className="seat-title"><h3>{profiles[member].name} <small>{deskFor(f,member)&&square(deskFor(f,member)!)}</small></h3>
            <button onClick={()=>{const p=deskFor(f,member);if(p)focusOn({x:p.x,y:p.y})}}><Crosshair/>定位</button></div>
            {g.week<=3&&<FeatureHint id="seats" topic="room" title="换个邻座" text="先选人再点座位。看看专注、舒适和关系如何变化。"/>}
            {wishState(g,member,f).streak!==2&&<div className="seat-help"><small>{wishState(g,member,f).requirements.map(r=>(r.ready?'✓ ':'')+r.title).join(' · ')}</small>
              {wishState(g,member,f).ready?<span className="good">已覆盖</span>:<button onClick={()=>helpWish(member)}>试摆心愿</button>}</div>}
            <div className="seat-targets">{desks(f).map(p=>{
              const projected=condition(c,member,moveIn(f,member,p.id))
              const title=profiles[member].name+'坐在这里，舒适 '+projected.comfort+'，专注 '+projected.focus+'，周末心情 '+signed(projected.change)
              return <button key={p.id} aria-label={'调至'+square(p)} title={title} onClick={()=>assign(p.id)} disabled={p.owner===member}>
                <b>{square(p)} <span>{p.owner?profiles[p.owner].name:'空位'}</span></b>
                <small>专注 {projected.focus}　舒适 {projected.comfort}</small>
              </button>
            })}</div>
            <Feelings g={g} id={member} f={f}/>
          </div>
        </>}
      </>:<div className="scroll room-mats">
          <Sketchbook floor={f} load={update}/>
          <h3>地板材质</h3>
          <div>{(Object.keys(materials) as (keyof typeof materials)[]).map(k=><button key={k} aria-pressed={f.material===k} onClick={()=>update({...f,material:k})}>
            <i style={css({'--swatch':materials[k].color})}/>{materials[k].name}</button>)}</div>
          <h3>墙面颜色</h3>
          <div>{(Object.keys(coatings) as (keyof typeof coatings)[]).map(k=><button key={k} aria-pressed={f.wall===k} onClick={()=>update({...f,wall:k})}>
            <i style={css({'--swatch':coatings[k].color})}/>{coatings[k].name}</button>)}</div>
          <h3>空间与租约</h3>
          <p className="decor-tip">已摆 {desks(f).length} 张工位，另有 {storage(f,'desk')} 张收在仓库。{town==='bay'?built(g,'annex')?'总部已打通隔壁。':'在办公室打通隔壁，增加 32 格和两张工位。':built(g,'workshop')?'中试车间已投入运营。':activeRiver(g)?'中试车间可增加 14 格与一个工位。':'派驻员工后可建中试车间。'}</p>
          <button className="soft" onClick={reset}><RotateCw/>恢复推荐布局</button>
      </div>}
    </aside>
    <footer className="decor-footer">
      <div><small>{ghost?'含试摆':'装修预算'}</small><b className={price>g.cash?'bad':''}>{price} 万</b></div>
      <div><small>布置后余额</small><b>{g.cash-price} 万</b></div>
      <div><small>周士气</small><b className={morale>=0?'good':'bad'}>{signed(morale)}</b></div>
      <span>{lock||'换座与改色免费 · 不占事务'}</span>
      <button className="primary" disabled={!!lock} onClick={finish}><Check/>{diff||ghost?'应用布置':'完成'}</button>
    </footer>
  </section>
}

