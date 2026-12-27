import {useLayoutEffect,useRef,useState} from 'react'
import {Focus,ScanSearch,Monitor,ArrowLeft,CalendarDays,Check,ChevronRight,Download,Heart,Image,Mail,MapPin,MessageCircle,Moon,RotateCcw,Search,Send,Ticket} from 'lucide-react'
import {cast,leads,makeArt,pad,campaignWeeks} from './model.ts'
import type {Edition,Lead,Moment} from './model.ts'
import {pinNight,timeConflict,keepDate,nextLetter,inbox,dateBlocked,replyTo,setEvening,visitEffect} from './dates.ts'
import {targetVisit,reserved,withHer} from './dateTime.ts'
import type {Either,Invitation,Visit} from './dateTime.ts'
import {letters,morningAfter,signedCard,lastTime} from './letters.ts'
import {lastLetter} from './postscript.ts'
import {markers} from './afterLight.ts'
import {W,H} from './pixelRoom.ts'
import {downloadCard} from './letterCard.ts'
import {NightView,mailStatus} from './NightView.tsx'
import {Modal,css,useArt,useGame,useUI} from './ui.tsx'
import {LetterDesk,Study} from './LetterDesk.tsx'
import {longLetter} from './longLetter.ts'

// A narrow portrait crops more of the prop than a dialogue background.
// Measure the face in the wide still. Some outfits have different poses.
type Focus=number|[family:number,original:number]
const portraits:Record<Lead,Record<Moment,Focus>>={
  shen:{cover:65,work:65,field:60,date:66,crisis:60,night:60,together:61,gala:[68,65],trip:64,holiday:[66,70],isle:61,after:60,festival:62,end:[70,63]},
  xia:{cover:68,work:63,field:[68,64],date:[70,65],crisis:66,night:67,together:59,gala:64,trip:[65,60],holiday:[71,64],isle:62,after:61,festival:62,end:63},
  xu:{cover:68,work:72,field:63,date:[75,59],crisis:62,night:[65,61],together:[72,61],gala:[72,66],trip:71,holiday:[73,67],isle:58,after:[63,59],festival:59,end:[78,69]},
  lin:{cover:67,work:63,field:61,date:62,crisis:66,night:61,together:63,gala:63,trip:[73,68],holiday:67,isle:61,after:60,festival:61,end:[75,64]},
  chi:{cover:65,work:64,field:[71,65],date:70,crisis:67,night:65,together:66,gala:66,trip:[76,69],holiday:67,isle:58,after:61,festival:62,end:[74,66]},
  tao:{cover:66,work:66,field:71,date:65,crisis:69,night:65,together:[72,66],gala:66,trip:[72,68],holiday:70,isle:59,after:[62,58],festival:62,end:60}
}
function faceFocus(id:Lead,look:Moment,edition:Edition){
  const focus=portraits[id][look]
  const x=typeof focus==='number'?focus:focus[edition==='family'?0:1]
  return Math.round(x+(x-55)*.57)
}
const options=[0,1] as const
type ReadMode='letter'|'inbox'|'arrive'|'talk'|'pick'
function MeetingTime({row,enter}:{row:Invitation,enter:()=>void}){
  const g=useGame(),{play,toast}=useUI()
  const [dates,show]=useState(false)
  const {id,part,booked}=row
  const reason=dateBlocked(g,id,part)
  const tomorrow=g.week+1
  function reserve(week?:number){
    const n=setEvening(g,id,part,week)
    if(n!==g){
      play(n)
      toast(week?'与'+cast[id].name+'约在第 '+week+' 周晚上':'已腾出夜晚，回复仍保留')
    }
    show(false)
  }
  const missed=booked!==undefined&&booked<g.week
  const canChange=!!booked&&!missed
  return <div className="post-time">
    {dates?<><div className="post-time-intro"><b><CalendarDays/>约在哪一周</b>
      <button type="button" onClick={()=>show(false)}><ArrowLeft/>返回</button></div>
      <div className="post-weeks">{Array.from({length:campaignWeeks+1-g.week},(_,i)=>{
        const w=g.week+i,block=timeConflict(g,id,w)
        return <button key={w} disabled={!!block} title={block||'约在第 '+w+' 周'} aria-label={'约在第 '+w+' 周'+(block?' · '+block:'')}
          aria-pressed={booked===w} onClick={()=>reserve(w)}>{i?pad(w):'今晚'}</button>
      })}</div>
      <small>每周只能留一晚，临时有事可以改期。第 32 周结束后只可回看。</small></>:<>
      <p className="post-hint">{reason||(
        missed?'上次没赶上，今晚还能去。':canChange?'她在等你。':'看完现场故事、选了回答，才会用掉今晚。')}</p>
      <div className="post-times">
        <button className="primary" disabled={!!reason} onClick={enter}><Moon/>今晚赴约</button>
        {!canChange&&tomorrow<=campaignWeeks&&!timeConflict(g,id,tomorrow)&&
          <button className="soft" onClick={()=>reserve(tomorrow)}>约在下周</button>}
        <button className="soft" aria-expanded={dates} onClick={()=>show(true)}><CalendarDays/>{canChange?'改期':'选日期'}</button>
        {booked!==undefined&&<button className="quiet" onClick={()=>reserve()}>先不约</button>}
      </div>
    </>}
  </div>
}
function MemorySlip({row,replay,show,unfold}:{row:Visit,unfold:()=>void,replay:()=>void,show:(k:Either)=>void}){
  const {toast,play}=useUI(),g=useGame()
  const pinned=g.dates?.pin===row.week
  const delivered=g.week>row.week||g.phase==='end'
  const final=g.phase==='end'&&row.part===4
  const n=letters[row.id].nights[row.part]
  const [saving,set]=useState(false)
  async function save(finale=false,details=false){
    set(true)
    try{await downloadCard(row,delivered,finale,details);toast(details?'特写已冲印':'明信片已生成')}
    catch{toast('图片生成失败，请重试')}
    finally{set(false)}
  }
  return <div className="post-memory">
    <p><b>那晚我说</b>{n.answers[row.answer][0]}</p>
    <blockquote>{n.answers[row.answer][1]}</blockquote>
    {delivered&&<p className="post-next"><Mail/><b>次日回信</b>{morningAfter(row)}</p>}
    {final&&<p className="post-next last"><Heart/><b>季末寄语</b>{signedCard(row)}</p>}
    <div className="post-times">
      {row.part===4&&delivered&&<button className="primary" onClick={unfold}><Mail/>拆开长信</button>}
      <button className="soft" onClick={replay}><RotateCcw/>重温当晚</button>
      <button className="soft" onClick={()=>save()} disabled={saving}><Download/>保存明信片</button>
      {g.phase==='plan'&&<button className="soft" onClick={()=>{
        play(pinNight(g,pinned?undefined:row.week))
        toast(pinned?'灯箱将随最新一次赴约更新':g.flags.includes('collection-nightFrame')?
          '灯箱已换成第 '+row.week+' 周的夜景':'周末会收到夜景灯箱，到装修仓库摆放')
      }} aria-pressed={pinned}><Monitor/>{pinned?'恢复最新夜景':'设为灯箱夜景'}</button>}
      {final&&<button className="soft" onClick={()=>save(true)} disabled={saving}>收藏寄语</button>}
      {!delivered&&<small>{row.part===4?'明早来拆五晚长信':'明早再来收信'}</small>}
    </div>
    {row.found>0&&<div className="post-studies">
      {options.filter(k=>row.found&(1<<k)).map(k=><button key={k} onClick={()=>show(k)} aria-label={'重看'+letters[row.id].objects[k]}>
        <Study id={row.id} part={row.part} k={k} still/>
        <span>{letters[row.id].objects[k]}</span><ScanSearch/>
      </button>)}
      <button disabled={saving} onClick={()=>save(false,true)}><Download/>保存特写</button>
    </div>}
  </div>
}

function Thread({id,initial}:{id:Lead,initial?:number}){
  const g=useGame(),{library,play,open,toast,select}=useUI(),photo=useArt()
  const here=useRef<HTMLDivElement>(null)
  const {part,locked,open:row,last}=nextLetter(g,id),collection=withHer(g,id)
  const existing=collection.length
  const [index,turn]=useState(initial??(locked&&last?last.part:Math.min(part,4)))
  const [mode,read]=useState<ReadMode>('inbox')
  const [selected,look]=useState<Either>()
  const [found,inspect]=useState(0)
  const script=letters[id],letter=script.nights[index]
  const v=collection[index],response=v??row
  const reply=response?.reply??0
  const today=g.phase==='plan'
  const pair=v?.pair??(g.partner===id)
  const live=mode!=='inbox'
  const complete=!!v&&!live
  const ready=!locked
  const latest=existing<5&&index===part
  const post=letter.texts[reply]
  const seen=(v?.found??0)|found
  const previous=collection[index-1]
  const arriving=mode==='arrive'
  const scroll=()=>{if(here.current)here.current.scrollTop=0}
  useLayoutEffect(scroll,[index,mode,selected])
  function go(n:number){
    turn(n);read('inbox');look(undefined);inspect(0)
  }
  function browse(){
    inspect(0);look(undefined);read('arrive')
  }
  function examine(k:Either){
    inspect(prev=>prev|(1<<k))
    look(k)
  }
  function choose(k:Either){
    if(!v){
      const n=keepDate(g,id,index,k,found)
      if(n===g)return
      const effect=visitEffect(g,id,k,found)
      play(n)
      toast('已赴约 · '+effect.text)
    }
    go(index)
  }
  function advance(){
    look(undefined)
    read(arriving?'talk':'pick')
  }
  const book=mode==='letter'&&longLetter(collection)
  if(book)return <LetterDesk book={book} go={go}/>
  const place=script.place.split(' · ')
  const third=library.album.unlocked.includes(makeArt(id,'together'))?'together':'after'
  const looks=['after','cover',third,'gala','festival'] as const
  const lookAt=library.album.wardrobe?.[id]??looks[index]
  const other=selected===0?1:0
  const skip=()=>{select(id);open(!locked.includes('招募')?'invite':'recruit')}
  return <section className="post-body scroll" ref={here} data-coach-topic="post" style={css({'--tone':cast[id].color})}>
    <div className="post-title">
      <h3>{script.title}<small>{pair?'恋人':v||g.meetings[id]>=3?'朋友':cast[id].name}</small></h3>
      <div className="post-strip" aria-label="五晚留影">
        {script.nights.map((n,i)=>{
          const photo=collection[i],label=photo?n.title+' · 第 '+photo.week+' 周':i===part?locked||n.title:'完成上一晚后解锁'
          return <button key={n.title} title={label} disabled={!photo&&i!==part} aria-pressed={i===index}
            aria-label={'第 '+(i+1)+' 晚 · '+label} onClick={()=>go(i)}>
            {photo?<Check/>:null}{pad(i+1)}
          </button>
        })}
      </div>
    </div>
    <div className="post-art">
      <div className="post-scene">
        {selected!==undefined?<button className="post-study" onClick={()=>look(undefined)} aria-label="返回夜景">
          <Study id={id} part={index} k={selected}/>
          <span className="post-address"><Focus/>特写 {pad(selected+1)}</span>
        </button>:<>
          <NightView id={id} part={index} reply={reply}/>
          <span className="post-address"><MapPin/>{place[1]}</span>
          {live&&options.map(k=><button key={k} className={'post-target'+(seen&1<<k?' found':'')}
            aria-label={'查看'+script.objects[k]} title={script.objects[k]} onClick={()=>examine(k)}
            style={{left:markers[id][k][0]*100/W+'%',top:markers[id][k][1]*100/H+'%'}}>
              {seen&1<<k?<Check/>:<Search/>}
            </button>)}
          <span className="post-caption">{v?'第 '+pad(v.week)+' 周':'第 '+pad(index+1)+' 晚'}<b>{!ready&&!v?'待寄出':letter.title}</b></span>
        </>}
      </div>
      <div className="post-photo">
        <img alt="" src={photo(makeArt(id,lookAt))} style={{objectPosition:faceFocus(id,lookAt,library.settings.edition)+'% top'}}/>
        <span><b>{cast[id].name}</b><small><Heart/>{g.bond[id]}</small></span>
      </div>
    </div>
    <div className="post-dialogue" key={mode+index} aria-live="polite">
      {live||selected!==undefined?<div className="post-conversation">
        <div className="post-time-intro">
          {live?<button onClick={()=>go(index)}><ArrowLeft/>{v?'回到留影':'返回短讯'}</button>:<b><Image/>第 {pad(v!.week)} 周留影</b>}
          <span><Search/>{v?(live?'重温 · 不占夜晚':'当晚找到'):seen===3?'已看完两处细节':selected!==undefined?'细节':'点画面找细节'}　{Number(!!(seen&1))+Number(!!(seen&2))} / 2</span>
        </div>
        {selected!==undefined?<><p className="post-object"><b>{script.objects[selected]}</b>{letter.objects[selected]}</p>
          <div className="post-times studied">
            {(live||!!(seen&1<<other))&&<button className="soft" onClick={()=>examine(other)}><Search/>再看{script.objects[other]}</button>}
            <button className="primary" onClick={()=>look(undefined)}>{live?'回到对话':'回到相册'}<ChevronRight/></button>
          </div></>:
          mode==='pick'?<>
            <blockquote>{letter.ask}</blockquote>
            <div className="post-options">{options.filter(k=>!v||v.answer===k).map(k=>
              <button key={k} onClick={()=>choose(k)}><span>{letter.answers[k][0]}
                <small>{v?'当时的回答':'用掉今晚 · '+visitEffect(g,id,k,found).text}</small></span><ChevronRight/></button>)}</div>
          </>:<>
            <p className="post-action">{arriving?letter.room:previous?lastTime(previous):'我在短讯里回她，「'+post[0]+'」'}</p>
            <blockquote>{arriving?post[2]:pair?letter.asLovers:letter.asFriends}</blockquote>
            <button className="primary" onClick={advance}>{arriving?'听她说':'回应她'}<ChevronRight/></button>
          </>}
      </div>:complete?<MemorySlip row={v} replay={browse} show={examine} unfold={()=>read('letter')}/>:ready&&latest&&today?<div className="post-notes">
        {previous&&!row&&<p className="post-recall"><Mail/><b>上次的回信</b>{morningAfter(previous)}</p>}
        {!row?<><blockquote>{letter.sms}</blockquote>
          <div className="post-options">{options.map(k=>
            <button key={k} onClick={()=>{play(replyTo(g,id,index,k));scroll()}}><Send/>{letter.texts[k][0]}</button>)}</div>
          <p className="post-hint">回复后再约时间 · 不花资金，不占周计划和公司事务</p></>:
          <><p><b>我的回复</b>{post[0]}</p><blockquote>{post[1]}</blockquote>
            <MeetingTime row={row} enter={browse}/></>}
      </div>:<div className="post-locked">
        <MessageCircle/><h4>{locked||'回到工作室后可以答复'}</h4>
        <p>{g.phase==='end'?'本季已经落幕，这里保留了你们见过的夜晚。':row?'今天先读信，回到工作室后再安排时间。':'不必一直等在这里。一起工作、私人邀约、去街角碰面，她会再联系你。'}</p>
        {today&&<button className="soft" onClick={skip}>{locked.includes('招募')?'前往招聘':'私人邀约'}<ChevronRight/></button>}
      </div>}
    </div>
  </section>
}

export function Postbox(){
  const g=useGame(),{postTarget,library}=useUI(),image=useArt()
  const [order]=useState(()=>inbox(g))
  const [picture]=useState(()=>targetVisit(g,postTarget))
  const [id,view]=useState<Lead>(picture?.id??(postTarget===undefined?undefined:leads[postTarget])??(g.phase==='end'?lastLetter(g)?.id:undefined)??order[0])
  const active=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{active.current?.scrollIntoView({block:'nearest',inline:'nearest'})},[id])
  const hold=reserved(g)
  return <Modal title="下班短讯" wide classes="post-panel"
      aside={<small className="post-aside">{g.phase==='end'?<><Image/>本季留影</>:hold?<><Ticket/>今晚约了{cast[hold.id].name}</>:<><Moon/>第 {pad(g.week)} 周 · 每周一晚</>}</small>}>
    <div className="post-layout">
      <nav className="post-nav" aria-label="短讯联系人">
        {order.map(k=>{
          const state=mailStatus(g,k)
          return <button key={k} ref={k===id?active:undefined} aria-pressed={k===id} aria-label={'查看'+cast[k].name+'的短讯'} onClick={()=>view(k)} style={css({'--tone':cast[k].color})}>
            <img src={image(makeArt(k,library.album.wardrobe?.[k]??'cover'))} alt="" style={{objectPosition:faceFocus(k,library.album.wardrobe?.[k]??'cover',library.settings.edition)+'% 12%'}}/>
            <span>{cast[k].name}<small>{state.label}</small></span>
            {state.newMail&&<i/>}
          </button>
        })}
      </nav>
      <Thread key={id} id={id} initial={picture?.id===id?picture.part:undefined}/>
    </div>
  </Modal>
}
