import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {Costume,CostumeFace} from './Costume.tsx'
import {sceneLook} from './storyLooks.ts'
import {NightView} from './NightView.tsx'
import {projected} from './postscript.ts'
import { StoryCoach } from './Coach.tsx'
import { Activity, ChevronRight, Feather, Search, UserRound, X, CirclePause, CirclePlay, EyeOff, FastForward, List, MapPin, NotebookPen, Save, Settings } from 'lucide-react'
import { turn } from './venture.ts'
import {paragraph,fastRead} from './readMarks.ts'
import { advance } from './engine.ts'
import { limited } from './rules.ts'
import { effectsText, pad, speaker } from './model.ts'
import { Backdrop, SceneInk, css, Face, inkOf, IconButton, Modal, useArt, useGame, useUI } from './ui.tsx'

// Keep a cost or a target with its unit, especially in the narrow choice cards.
function choiceNote(text:string){
  return text.split(/([+−-]?\d+(?:\.\d+)? *(?:万|批|%|周|人|元))/).map((segment,i)=>
    i%2?<span className="read-unit" key={i}>{segment}</span>:segment)
}

export function Reader(){
  const game=useGame()
  const image=useArt()
  const {play,open,layer,library:{settings:o,read}}=useUI()
  const keyOfLine=paragraph(game)
  const known=!!keyOfLine&&!!read?.includes(keyOfLine)
  const [hidden,hide]=useState(false)
  const [auto,setAuto]=useState(false)
  const line=game.script[0]
  const supper=line.art==='noodles'||line.art==='rooftop'
  const look=sceneLook(game,line)
  const card=projected(game,line.place)
  const token=game.history.length+'-'+line.text
  const [printing,setPrinting]=useState({token:'',n:0})
  const delay=([0,36,62,19][o.speed]??36)
  const chars=Array.from(line.text)
  const length=chars.length
  const n=delay&&!o.reduce?(printing.token===token?printing.n:0):length
  const done=n>=length
  const choices=line.options
  const autoDelay=Math.max(o.interval*1000,o.speed===0?length*85:0)
  useEffect(()=>{
    const art=game.script[1]?.art
    if(art&&art!==line.art){const img=new Image();img.src=image(art)}
  },[game.script,line.art,image])
  useEffect(()=>{
    if(done||layer||hidden)return
    const id=window.setTimeout(()=>setPrinting({token,n:n+1}),/[。？！…]/.test(chars[n-1])?delay*3:delay)
    return()=>clearTimeout(id)
  },[done,n,token,delay,layer,hidden])
  useEffect(()=>{
    if(!auto||layer||!done||hidden||choices)return
    const id=window.setTimeout(()=>play(advance(game),undefined,true),autoDelay)
    return()=>clearTimeout(id)
  },[auto,game,done,layer,hidden,o,choices,play,autoDelay])
  function step(){
    if(hidden){hide(false);return}
    if(!done){setPrinting({token,n:length});return}
    if(!choices)play(advance(game),undefined,true)
  }
  function skip(onlyRead=false){
    setAuto(false)
    const next=fastRead(game,onlyRead?read??[]:undefined)
    if(next!==game)play(next)
    if(next.phase==='read'&&(!onlyRead||next.script[0].options)){
      const text=next.script[0].text
      setPrinting({token:next.history.length+'-'+text,n:Array.from(text).length})
    }
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(layer||e.ctrlKey||e.altKey||e.metaKey)return
      if(e.code==='KeyH'){hide(v=>!v);return}
      if(e.code==='KeyL'&&!hidden){open('history');return}
      if(e.code==='KeyF'&&!hidden){if(!e.repeat)skip(e.shiftKey);return}
      if(e.code==='Space'||e.code==='Enter'){
        if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&!e.target.classList.contains('advance-area'))return
        e.preventDefault()
        if(!e.repeat)step()
      }
      if(!hidden&&choices&&done&&/^[1-5]$/.test(e.key)&&choices[+e.key-1])play(advance(game,+e.key-1))
    }
    document.addEventListener('keydown',key)
    return()=>document.removeEventListener('keydown',key)
  })
  return <section className={'screen reading '+(hidden?'hidden-scene':choices&&done?'deciding':'')} aria-label="剧情" data-late={supper?line.art:undefined} style={css({'--speaker':inkOf(line.who)})}>
    {card?<div className="post-projection" data-night={card.id}><NightView id={card.id} part={card.part} reply={card.reply} ambient still={!!layer}/></div>:<Backdrop art={line.art}/>}
    {look&&<Costume {...look} className="story-costume"/>}
    <button className="advance-area" aria-label={hidden?'恢复界面':done?'下一句':'显示完整对白'} onClick={step} tabIndex={-1}/>
    {!hidden&&<>
      <div className="read-shade"/>
      <StoryCoach ready={done}/>
      <div className="place"><b>第 {pad(turn(game))} 周</b><MapPin/><span>{line.place}</span></div>
      <div className="read-tools">
        <IconButton label="隐藏界面" onClick={()=>hide(true)}><EyeOff/></IconButton>
        <IconButton label="阅读记录" onClick={()=>open('history')}><NotebookPen/></IconButton>
        <IconButton label="菜单" onClick={()=>open('menu')}><List/></IconButton>
      </div>
      <div className="read-copy">
        <div className="speech" aria-live="polite">
          <div className="speaker" key={line.who}>
            {supper&&line.who!=='me'&&line.who!=='narrator'&&(look?.id===line.who?<CostumeFace {...look}/>:<Face id={line.who}/>)}
            {speaker(line.who)}
            <svg viewBox="0 0 258 24" fill="none" aria-hidden="true">
              <path fill="currentColor" d="M5 7l5 5-5 5-5-5z"/>
              <path d="M6 12H34l4-5 6 14 7-19 6 12 3-2h198" stroke="currentColor" strokeWidth="1.25"/>
            </svg>
          </div>
          <p className={line.who==='narrator'?'aside':''} aria-label={line.text}>{chars.slice(0,n).join('')}{!done&&<span className="pending" aria-hidden="true">{chars.slice(n).join('')}</span>}</p>
        </div>
        {choices&&done&&<div className="choices">
          {choices.map((choice,i)=>{
            const effect=choice.effect
            const showHint=choice.note || (effect&&((effect.cash??0)<0||/-(cover|work)$/.test(line.art)&&!effect.meeting)?effectsText(limited(game,effect)):'')
            return <button key={choice.label} data-route={effect?.route} onClick={()=>play(advance(game,i))} aria-keyshortcuts={String(i+1)}>
              {effect?.route&&<SceneInk scene={effect.route==='harbor'?'city':'beacon'}/>}
              <span className="choice-number" aria-hidden="true">{pad(i+1)}</span>
              <span>{choice.label}{showHint&&<small>{choiceNote(showHint)}</small>}</span>
              <ChevronRight aria-hidden="true"/>
            </button>
          })}
          {choices.some(c=>c.effect?.flag==='fix')&&<button className="compare-scope" onClick={()=>open('scope')}><Activity/>打开示波器，对照四条线索</button>}
        </div>}
      </div>
      {done&&!choices&&<span className="next-mark"/>}
      <div className="read-footer">
        <button aria-pressed={auto} onClick={()=>setAuto(!auto)}>{auto?<CirclePause/>:<CirclePlay/>}自动
          {auto&&done&&!choices&&!layer&&!o.reduce&&<i className="auto-progress" key={token} style={{animationDuration:autoDelay+'ms'}}/>}
        </button>
        <button className="skip-known" onClick={()=>skip(true)} disabled={!known} title={known?'只跳过读过的台词，遇新内容立即停下（Shift + F）':'当前是未读台词或选项'} aria-keyshortcuts="Shift+F"><Feather/>仅跳已读</button>
        <button onClick={()=>skip()} disabled={!!choices&&done} title="快进到下一个选项或结算"><FastForward/>快进</button>
        <button onClick={()=>open('save')}><Save/>存档</button>
        <button onClick={()=>open('settings')}><Settings/>设置</button>
      </div>
    </>}
  </section>
}

function highlight(text:string,query:string){
  if(!query)return text
  const chunks=text.toLowerCase().split(query)
  let offset=0
  return chunks.map((chunk,i)=>{
    const from=offset
    offset+=chunk.length+query.length
    return <Fragment key={i}>{text.slice(from,from+chunk.length)}{i<chunks.length-1&&<mark>{text.slice(from+chunk.length,offset)}</mark>}</Fragment>
  })
}

export function History(){
  const g=useGame()
  const [input,setInput]=useState('')
  const end=useRef<HTMLDivElement>(null)
  const field=useRef<HTMLInputElement>(null)
  const query=input.trim().toLowerCase()
  const entries=g.history.map((line,i)=>({...line,i,look:sceneLook(g,line),name:speaker(line.who)||'旁白'}))
    .filter(line=>!query||[line.name,line.place,line.text].some(s=>s.toLowerCase().includes(query)))
  useLayoutEffect(()=>{const box=end.current;if(box)box.scrollTop=box.scrollHeight},[query])
  return <Modal title="阅读记录" wide scene="negatives" classes="script-log">
    <label className="history-search">
      <Search/><input ref={field} aria-label="搜索阅读记录" placeholder="搜索人物、地点或对白" value={input} onChange={e=>setInput(e.target.value)} maxLength={80}/>
      <small aria-live="polite">{entries.length} 句</small>
      {input&&<IconButton label="清空搜索" onClick={()=>{setInput('');field.current?.focus()}}><X/></IconButton>}
    </label>
    <div className="scroll transcript" ref={end}>
      {!entries.length&&<div className="empty-log">没有找到相关对白</div>}
      {entries.map((line,i)=><div key={line.i} style={css({'--speaker':inkOf(line.who)})}>
        {entries[i-1]?.place!==line.place&&<h4><MapPin/><span>{highlight(line.place,query)}</span></h4>}
        <div className="history-line">
          <div className="history-by">{line.who!=='me'&&line.who!=='narrator'?(line.look?.id===line.who?<CostumeFace {...line.look}/>:<Face id={line.who}/>):<i aria-hidden="true">{line.who==='me'?<UserRound/>:<Feather/>}</i>}
            <b>{highlight(line.name,query)}</b>
          </div>
          <p>{highlight(line.text,query)}</p>
        </div>
      </div>)}
    </div>
  </Modal>
}
