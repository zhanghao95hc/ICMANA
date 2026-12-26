import {MailLink} from './FieldBook.tsx'
import {useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowRight,ArrowUpRight,Check,ChevronRight,Crosshair,Eraser,Info,LockKeyhole,Redo2,RotateCw,ScanLine,Trash2,Undo2,WandSparkles} from 'lucide-react'
import {TrackButton,ReviewLink} from './BusinessReview.tsx'
import {LotPrint} from './LotPrint.tsx'
import {FabAdvice} from './FabAdvice.tsx'
import {FabVisit} from './FabVisit.tsx'
import {boardQuote} from './board.ts'
import {blankMask,calibrationAdvice,cellCount,coordinate,dies,dieSize,keepTrim,occupant,perProduct,placementIssue,pilotBid,qualifies,receiptTotals,reticle,shuttleIds,shuttles,suggestMask,trialLayout,trimLimit,weakSites} from './foundry.ts'
import type {Die,Mask,Shuttle,WaferOrder} from './foundry.ts'
import {change,LinkTo,money,tone,useFirm,Value} from './firmUI.tsx'
import {DieIcon,MaskBoard,Plate} from './MaskBoard.tsx'
import type {Tool} from './MaskBoard.tsx'
import {shortfall,trajectory,unreachable} from './outlook.ts'
import {css} from './ui.tsx'
import {catalogue} from './venture.ts'
import type {Sku} from './venture.ts'

type Draft={run:Shuttle,mask:Mask}
const copyOrder=({tiles,trim,pilot}:WaferOrder):Mask=>({tiles,trim,...(pilot?{pilot}:{})})
const demo:Sku[]=['mint','basalt','kite','amber']
function sameLayout(a:Draft,b:Draft){
  return a.run===b.run&&JSON.stringify(a.mask)===JSON.stringify(b.mask)
}
function tidy(draft:Draft,week:number,ids:Sku[],budget:number):Draft{
  const {mask,run}=draft
  const legal=keepTrim({tiles:mask.tiles.filter(t=>ids.includes(t.id)),trim:mask.trim},weakSites(week,run))
  return {run,mask:{...legal,trim:legal.trim.slice(0,budget),...(mask.pilot&&ids.includes(mask.pilot)?{pilot:mask.pilot}:{})}}
}
function Instructions(){
  return <section className="fab-help" aria-label="拼片规则">
    <div>
      <p><strong>先看缺口。</strong>验证通过并在售的自研芯片可以合用一张光罩，分摊开版费。代工独立于制造部，适合补货或保长单。渠道不足时，多做芯片也卖不出去。</p>
      <p><strong>排版与校准。</strong>每款最多放 {perProduct} 块，块上标出合格批数。覆盖一个红色弱点少一批，最低为零。验证部有 1 人、达到 4 人、在折青派驻验证人员各增加一次校准。换档后弱点会变。</p>
      <p><strong>费用与交付。</strong>开版费加占用格数乘单价，向上取整，按各款面积分摊。下单当周计入直接成本。试单自提后，余货入库，超仓立即报废。自制完成后先供长单，余下按约定分给零售和现货单。在途产品不能暂停或结项。</p>
      <p><strong>客户试单。</strong>每款产品每三周轮到一次，点击「试排客户单」自动安排档期和版图。每张光罩最多接一单，需满足交期和合格数。出厂自提不占仓储或零售渠道，提货时计入营收，不影响同行跟价。</p>
      <p><strong>操作。</strong>点空格放置，拖动或先点芯片再点目标位置移动。可右键移除。聚焦光罩后用方向键移动、回车放置、R 旋转，Delete 移除。草稿只在这次公司管理中保留。</p>
    </div>
  </section>
}
export function Foundry(){
  const {g,b,week,pick,select,act,go,pad,stash}=useFirm()
  const locked=b.wafer
  const selling=b.projects.filter(qualifies).map(p=>p.id)
  const practice=!selling.length||week<3
  const ids=practice?demo:selling
  const budget=practice?2:trimLimit(b)
  const [help,explain]=useState(false)
  const [past,back]=useState<Draft[]>([]),[future,ahead]=useState<Draft[]>([])
  const [tool,mode]=useState<Tool>('place'),[held,lift]=useState(-1)
  const [rotated,turn]=useState(false),[note,say]=useState('')
  const [draft,update]=useState<Draft>(()=>tidy(locked?{run:locked.run,mask:copyOrder(locked)}:pad.layout??{run:'shared',mask:blankMask()},week,ids,budget))
  const run=locked?.run??draft.run,mask=locked??draft.mask
  const order=useMemo<WaferOrder>(()=>locked??{...mask,week,run},[locked,mask,week,run])
  const q=useMemo(()=>reticle(order),[order])
  const ink=mask.tiles[held]?.id??(ids.includes(pick)?pick:ids[0])
  const picker=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const list=picker.current!
    const current=list.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if(!current)return
    function reveal(){
      if(list.scrollWidth<=list.clientWidth)return
      const rect=list.getBoundingClientRect(),edge=current!.getBoundingClientRect()
      if(edge.left<rect.left||edge.right>rect.right)list.scrollLeft+=edge.left-rect.left-(rect.width-edge.width)/2
    }
    const resize=new ResizeObserver(reveal)
    resize.observe(list)
    reveal()
    return ()=>resize.disconnect()
  },[ink,locked])
  const offers=practice||locked?[]:ids.flatMap(id=>pilotBid(week,id)??[])
  const signed=order.pilot&&pilotBid(order.week,order.pilot)
  const bid=signed||offers.find(o=>o.id===ink)||offers[0]
  const available=signed?q.lines.find(l=>l.id===signed.id)?.good??0:0
  const fixId=!locked&&signed&&(q.due>signed.until||available<signed.qty)?signed.id:undefined
  const retry=useMemo(()=>fixId&&trialLayout(fixId,week,run,budget),[fixId,week,run,budget])
  const choice=dieSize(ink,rotated),desc=catalogue[ink].name
  const base=useMemo(()=>trajectory(g),[g])
  const quote=useMemo(()=>boardQuote(g,{kind:'book',run,mask}),[g,run,mask])
  const trial=useMemo(()=>quote.reason?undefined:trajectory(quote.next),[quote])
  const due=q.due-week,delivery=base.rows[due]
  const requests=ids.map(id=>{
    const line=delivery?.r.lines.find(l=>l.id===id)
    return {id,need:line?shortfall(line):0,channel:line?unreachable(line):0}
  })
  const gaps=requests.reduce((n,r)=>n+r.need,0)
  const channel=requests.reduce((n,r)=>n+r.channel,0)
  const receipt=b.lastWafer,previous=receipt&&receiptTotals(receipt)
  const ready=locked?base:trial,waste=ready?.rows[due]?.waste??0
  const patches=order.trim.length
  const cancel=()=>{mode('place');lift(-1);say('')}
  function load(d:Draft){
    cancel()
    update(d)
    stash({layout:d})
  }
  function changeDraft(mask:Mask,nextRun=run){
    const next=tidy({run:nextRun,mask},week,ids,budget)
    if(!sameLayout(draft,next)){
      back([...past.slice(-39),draft])
      ahead([])
    }
    load(next)
  }
  function remove(index:number){
    if(index<0||locked)return
    const name=catalogue[mask.tiles[index].id].name
    changeDraft({...mask,tiles:mask.tiles.filter((_,i)=>i!==index)})
    mode(tool)
    say('已移除一块'+name)
  }
  function rotate(){
    if(locked)return
    mode('place')
    say('')
    if(choice.w===choice.h){say(desc+'是正方形，无需旋转');return}
    if(held>=0){
      const next={...mask.tiles[held],rotated:!rotated}
      if(!placementIssue(mask.tiles,next,held)){
        changeDraft({...mask,tiles:mask.tiles.map((t,i)=>i===held?next:t)})
        lift(held)
      }else say('原位放不下，选新位置完成旋转')
    }
    turn(!rotated)
  }
  function cell(at:number,dragIndex?:number){
    if(locked)return
    const which=occupant(mask.tiles,at)
    if(tool==='erase'){remove(which);return}
    if(tool==='trim'){
      if(which<0||!q.weak.includes(at)){say('点芯片上的红色弱点，或点绿色标记取消校准');return}
      const undo=mask.trim.includes(at)
      if(!undo&&patches>=budget){say('校准次数已用完，点绿色标记可以取回');return}
      changeDraft({...mask,trim:undo?mask.trim.filter(n=>n!==at):[...mask.trim,at]})
      mode('trim')
      say(coordinate(at)+(undo?' 已取消校准':' 校准完成'))
      return
    }
    if(which>=0&&dragIndex===undefined&&held<0){
      const tile=mask.tiles[which]
      select(tile.id)
      lift(which)
      turn(tile.rotated)
      say('')
      return
    }
    const index=dragIndex??held
    const tile:Die=dragIndex===undefined?{id:ink,at,rotated}:{...mask.tiles[index],at}
    if(dragIndex===undefined&&held>=0&&at===mask.tiles[held].at&&mask.tiles[held].rotated===rotated){cancel();return}
    const error=placementIssue(mask.tiles,tile,index)
    if(error){say(error);return}
    const tiles=index>=0?mask.tiles.map((t,i)=>i===index?tile:t):[...mask.tiles,tile]
    changeDraft({...mask,tiles})
    if(dragIndex!==undefined){select(tile.id);turn(tile.rotated)}
    const loss=reticle({...order,tiles}).blocks[index>=0?index:tiles.length-1].faults.length
    if(loss)say('覆盖 '+loss+' 个弱点，试试校准或挪动芯片')
  }
  function arrange(){
    if(signed){trialRun(signed.id);return}
    const rows=practice?ids.map(id=>({id,need:5})):gaps?requests:[{id:ink,need:dies[ink].batches}]
    changeDraft(suggestMask(rows,week,run,budget))
    say(practice?'试排完成，可以拖动芯片或自己重排':gaps?'已按到货周缺口试排，可继续手动调整':'到货周暂无缺口，先试放一块'+desc)
  }
  function trialRun(id:Sku){
    const plan=trialLayout(id,week,run,budget)
    if(!plan)return
    select(id)
    turn(false)
    changeDraft(plan.mask,plan.run)
    say(plan.short?shuttles[plan.run].name+'档还差 '+plan.short+' 批，可调整验证人手':(run!==plan.run?'试排改用'+shuttles[plan.run].name+'档。':'已排试单。')+'可以加放芯片，委托后才生效。')
  }
  function reuse(){
    if(!receipt)return
    const prior=receipt.order.tiles.filter(t=>ids.includes(t.id))
    changeDraft({tiles:prior,trim:[]})
    say('已沿用仍在售的版图，请重新检查本周弱点')
  }
  function submit(){
    if(locked){
      act({kind:'unbook'},{detail:'本周代工费将从预计成本中删除。原排版保留在本次草稿中。',confirm:'撤回拼片',then:()=>load({run,mask:copyOrder(locked)})})
      return
    }
    const warning=waste?'按当前安排，预计超仓报废 '+waste+' 批。':''
    act({kind:'book',mask,run},{detail:q.lines.map(l=>catalogue[l.id].name+' '+l.good+' 批').join('、')+'，第 '+q.due+' 周签收。'+(signed?signed.client+'自提 '+signed.qty+' 批，回款 '+signed.total+' 万。':'')+'本周末计入代工费 '+money(q.fee)+'，跨周后不能撤回。'+warning,confirm:'确认委托',then:cancel})
  }
  const hint=tool==='erase'?'点击芯片移除，再点移除键退出':tool==='trim'?'点击覆盖的红点校准，点绿标取回次数':held>=0?
    '已选'+desc+'，点新位置移动，点原左上格取消':desc+' '+choice.w+'×'+choice.h+'　点空格放置，拖动芯片换位'
  const totals=<div className="fab-totals">{q.lines.map(l=><div key={l.id}>
    <span><i style={{background:dies[l.id].ink}}/>{catalogue[l.id].name} ×{l.count}</span>
    <strong>{l.good} 批</strong><span>{money(l.fee)}</span>
  </div>)}</div>
  return <div className="fab-desk">
    <header className="fab-header">
      <div className="fab-heading">
        <div>
          <h3><ScanLine/> {locked?'在途光罩':practice?'光罩练习台':'拼片工作台'}<button className="fab-rules" aria-label="拼片规则" aria-expanded={help} onClick={()=>explain(!help)}><Info/>规则</button><MailLink compact/></h3>
          <small>{locked?'第 '+order.week+' 周签单 · '+shuttles[run].name+'档':practice?'试排免费，不会下单':'第 '+q.due+' 周到货 · 每次用 1 事务'}</small>
        </div>
        {locked?<div className="fab-transit"><FabVisit/><LockKeyhole/>{due===0?'本周签收':'还有 '+due+' 周签收'}</div>:
          <div className="fab-runs" aria-label="选择代工档期">{shuttleIds.map(id=>{
            const {name,delay,setup,rate}=shuttles[id]
            return <button key={id} aria-pressed={run===id} onClick={()=>{if(run!==id)changeDraft({...mask,trim:[]},id)}}>
              <strong>{name} <i>{delay?delay===1?'下周':'两周后':'本周'}</i></strong>
              <small>{setup} 万 + {rate/10} 万/格</small>
            </button>
          })}</div>}
      </div>
      {help&&<Instructions/>}
    </header>
    <div className="fab-left">
      <div className="v-title"><h3>{locked?'本次代工':'选芯片'}</h3>{(locked?q.lines:requests).length>2&&<small className="fab-scroll-cue">左右滑动</small>}<small>{locked?'合格 / 额定':practice?'试用型号':'到货周缺口'}</small></div>
      <div ref={picker} className={'fab-picker'+((locked?q.lines:requests).length>5?' dense':'')}>
        {requests.filter(r=>!locked||q.lines.some(l=>l.id===r.id)).map(({id,need,channel})=>{
          const info=catalogue[id],l=q.lines.find(l=>l.id===id),spec=dies[id]
          return <button key={id} style={css({'--die':spec.ink})} aria-label={(locked?'查看':'选择')+info.name+'芯片'} aria-pressed={!locked&&id===ink}
            onClick={()=>{if(locked){go('projects',id);return}cancel();select(id);turn(false)}}>
            <DieIcon id={id}/>
            <span><strong>{info.name} <i>{info.code}</i></strong>
              <small>{locked?l?.count+' 块 · '+l?.fee+' 万':spec.w+'×'+spec.h+' · 每块 '+spec.batches+' 批'}</small></span>
            {locked?<b>{l?.good}/{l?.total}</b>:practice?<ChevronRight/>:
              <b className={need?'v-warn':''} title={channel?'另有 '+channel+' 批受渠道限制':undefined}>{need?need+' 批':'充足'}</b>}
          </button>
        })}
      </div>
      <div className="fab-extra">
        {!locked&&<button className="soft" onClick={arrange}><WandSparkles/>{practice?'示范排版':signed?'重新排试单':gaps?'按缺口排版':'试放一块'}</button>}
        {locked&&(b.benchmark?<ReviewLink/>:<TrackButton/>)}
        {practice?<LinkTo page="projects">查看自研项目</LinkTo>:<LinkTo page="outlook" id={ink}>推演四周供需</LinkTo>}
      </div>
      {(locked?q.lines.length:requests.length)<=3&&<FabAdvice order={order} practice={practice} gap={gaps} channel={channel} waste={waste} delta={trial&&trial.net-base.net} patches={budget-patches}/>}
    </div>
    <div className="fab-work">
      <div className="fab-tools">
        <small>占用 <strong>{q.area}</strong> / {cellCount} 格</small>
        {locked?<small>已校准 {patches} 处</small>:<>
          <button aria-label="旋转芯片" title="旋转芯片 R" onClick={rotate}><RotateCw/>旋转</button>
          <button aria-label="校准弱点" title={budget?'校准芯片上的弱点':'先招聘验证人员'} aria-pressed={tool==='trim'} disabled={!budget} onClick={()=>{cancel();if(tool!=='trim')mode('trim')}}><Crosshair/>校准 {patches}/{budget}</button>
          <button aria-label="移除芯片" title="连续移除" aria-pressed={tool==='erase'} onClick={()=>{if(held>=0){remove(held);return}cancel();if(tool!=='erase')mode('erase')}}><Eraser/></button>
          <button aria-label="撤销排版" title="撤销" disabled={!past.length} onClick={()=>{ahead([draft,...future]);load(past.at(-1)!);back(past.slice(0,-1))}}><Undo2/></button>
          <button aria-label="重做排版" title="重做" disabled={!future.length} onClick={()=>{back([...past,draft]);load(future[0]);ahead(future.slice(1))}}><Redo2/></button>
          <button aria-label="清空光罩" title="清空" disabled={!q.area} onClick={()=>changeDraft(blankMask())}><Trash2/></button>
        </>}
      </div>
      <MaskBoard order={order} ink={ink} rotated={rotated} tool={tool} held={held} locked={!!locked} onCell={cell} rotate={rotate} cancel={cancel} remove={remove}/>
      <div className="fab-hint" role="status">
        {locked?<small>签单时的排版与校准已锁定</small>:<small className={note?'v-warn':''}>{note||hint}</small>}
        <small><i>×</i> 弱点</small>
      </div>
    </div>
    <div className="fab-right">
      {bid&&<div className={'fab-bid'+(signed?' accepted':'')}>
        <div className="v-title"><strong>{signed?locked?'客户自提':'已选试单':'本周试单'} · {bid.client}</strong>
          {!signed&&offers.length>1?<select aria-label="选择试单产品" value={bid.id} onChange={e=>{cancel();select(e.target.value as Sku);turn(false)}}>
            {offers.map(o=><option key={o.id} value={o.id}>{catalogue[o.id].name}</option>)}
          </select>:<span>{catalogue[bid.id].name}</span>}
        </div>
        {!signed&&!q.area&&<p>“{bid.brief}”</p>}
        <small>最晚第 {bid.until} 周 · 自提 {bid.qty} 批 · 回款 {money(bid.total)}</small>
        {!locked&&(signed?<button className="v-link" onClick={()=>changeDraft({tiles:mask.tiles,trim:mask.trim})}>取消试单，保留版图</button>:
          <button className="v-link" title="替换当前排版，可撤销" onClick={()=>trialRun(bid.id)}>试排客户单<ArrowRight/></button>)}
      </div>}
      <div className="fab-cost">
        <div className="v-title"><h3>{locked?'委托单':'代工报价'}</h3><span>{locked&&order.week!==week?'已付':'本周末'} <strong>{money(q.fee)}</strong></span></div>
        <div className="v-stats">
          <Value caption="合格批次" highlight="good">{q.good} / {q.total}</Value>
          <Value caption="弱点损耗" highlight={q.loss?'bad':''}>{q.loss} 批</Value>
          <Value caption="超仓报废" highlight={waste?'bad':''}>{ready?waste+' 批':'—'}</Value>
        </div>
        {q.lines.length>3?<details className="fab-breakdown">
          <summary>查看 {q.lines.length} 款费用分摊</summary>
          {totals}
        </details>:q.lines.length?totals:<p>共用一张光罩，只收一次开版费。选好芯片型号，试着避开红色弱点。</p>}
      </div>
      <div className="fab-bill">
        {practice?<><h3>试排不计费</h3><p>第 3 周起，已有产品通过验证并上架就能委托代工。这里可以先用 4 款样片和 2 次校准练手。</p></>:
          locked?<><h3>预计入库 {q.good-waste-(signed?.qty??0)} 批</h3><p>{order.week===week?'本周结算前可撤回并取回事务。':'代工费已在第 '+order.week+' 周入账，跨周后不能撤回。'}{waste?'请尽快消化库存。':signed?'试单由客户自提，余货再入库。':'到货先入库，再按策略安排自制。'}</p></>:
          retry&&signed?<div className="fab-recovery" role="status">
            <h3>{catalogue[signed.id].name}试单　{available} / {signed.qty} 批</h3>
            {retry.extra?<><strong>还需 {retry.extra} 次校准</strong><p>{calibrationAdvice(b,retry.extra)}</p></>:
              <><strong>{q.due>signed.until?'超过客户提货期限':'试单还差 '+(signed.qty-available)+' 批'}</strong><p>单独排{catalogue[signed.id].name}，用{shuttles[retry.run].name}档可交齐。重排会替换草稿，可撤销。</p></>}
          </div>:
          trial?<><div className="v-title"><h3>四周净额变化</h3><strong className={tone(trial.net-base.net)}>{change(trial.net-base.net)} 万</strong></div>
            <div className="fab-diff"><span>缺货 {base.short} → {trial.short} 批</span><span>赔付 {base.fines} → {trial.fines} 万</span></div>
            <p className={waste||trial.blocked?'v-warn':''}>{waste?'预计有 '+waste+' 批超仓报废，可先减少自制量。':trial.blocked?'第 '+trial.blocked+' 周有透支风险。':trial.net<base.net?'按现有排产，新增回款与节省的成本抵不上代工费。':trial.short<base.short?'缺货减少，预测已计代工费和库存变化。':'按现有方案推演，已计代工费。'}</p>
          </>:<><h3>到货周缺口 {gaps} 批</h3><p>{channel?'另有 '+channel+' 批受渠道限制，增加市场人员可扩大覆盖。':gaps?'补齐缺口有助于履行长单、保住客户信任。':'库存和自制量足够供货，可以先观察市场。'}</p></>}
        {week<=32&&q.due>32&&<small className="v-warn">需在结局后选择继续经营，才能收货。</small>}
        {!practice&&!locked&&!retry&&quote.reason&&q.area>0&&<small className="v-warn">{quote.reason}</small>}
        {practice?<button className="soft" onClick={()=>go('projects')}>选择自主项目<ArrowUpRight/></button>:locked?
          order.week===week?<button className="soft" onClick={submit}>撤回本周委托</button>:<button className="soft" onClick={()=>go('projects',ink)}>调整自制计划<ArrowRight/></button>:
          retry&&signed?retry.extra?<button className="soft" onClick={()=>go('campus',signed.id)}>调整验证人手<ArrowRight/></button>:
            <button className="soft" onClick={()=>trialRun(signed.id)}>重新试排 · {shuttles[retry.run].name}档<WandSparkles/></button>:
          <button className="primary" disabled={!!quote.reason} onClick={submit}>委托拼片{q.area?' · '+money(q.fee):''}<ArrowRight/></button>}
      </div>
    </div>
    {receipt&&previous&&<div className="fab-receipt">
      <div><Plate order={receipt.order}/></div>
      <span><strong><Check/>第 {previous.due} 周签收 · {previous.received} 批{previous.bid?'，其中试单 '+previous.bid.qty+' 批':''}</strong><small>代工费 {money(previous.fee)}　弱点损耗 {previous.loss} 批　超仓 {previous.waste} 批</small></span>
      {!locked&&!practice&&<button className="soft" disabled={!receipt.order.tiles.some(t=>ids.includes(t.id))} onClick={reuse}>沿用上次排版</button>}
      <LotPrint receipt={receipt}/>
      <LinkTo page="journal" id={ink}>公司大事记</LinkTo>
    </div>}
  </div>
}
