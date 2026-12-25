import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Activity, CirclePause, CirclePlay, EyeOff, FastForward, List, MapPin, NotebookPen, Save, Settings } from 'lucide-react'
import { advance } from './engine.ts'
import { limited } from './rules.ts'
import { effectsText, speaker } from './model.ts'
import { Backdrop, IconButton, Modal, useArt, useGame, useUI } from './ui.tsx'

export function Reader(){
  const game=useGame()
  const image=useArt()
  const {play,open,layer,library:{settings:o}}=useUI()
  const [hidden,hide]=useState(false)
  const [auto,setAuto]=useState(false)
  const line=game.script[0]
  const token=game.history.length+'-'+line.text
  const [printing,setPrinting]=useState({token:'',n:0})
  const delay=([0,36,62,19][o.speed]??36)
  const chars=Array.from(line.text)
  const length=chars.length
  const n=delay&&!o.reduce?(printing.token===token?printing.n:0):length
  const done=n>=length
  const choices=line.options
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
    const id=window.setTimeout(()=>play(advance(game)),Math.max(o.interval*1000,o.speed===0?length*85:0))
    return()=>clearTimeout(id)
  },[auto,game,done,layer,hidden,o,choices,play,length])
  function step(){
    if(hidden){hide(false);return}
    if(!done){setPrinting({token,n:length});return}
    if(!choices)play(advance(game))
  }
  function skip(){
    setAuto(false)
    let next=game
    for(let i=0;i<200&&next.phase==='read'&&!next.script[0].options;i++)next=advance(next)
    if(next!==game)play(next)
    if(next.phase==='read'){
      const text=next.script[0].text
      setPrinting({token:next.history.length+'-'+text,n:Array.from(text).length})
    }
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(layer||e.ctrlKey||e.altKey||e.metaKey)return
      if(e.code==='KeyH'){hide(v=>!v);return}
      if(e.code==='KeyL'&&!hidden){open('history');return}
      if(e.code==='KeyF'&&!hidden){skip();return}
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
  return <section className={'screen reading '+(hidden?'hidden-scene':choices&&done?'deciding':'')} aria-label="剧情">
    <Backdrop art={line.art}/>
    <button className="advance-area" aria-label={hidden?'恢复界面':done?'下一句':'显示完整对白'} onClick={step} tabIndex={-1}/>
    {!hidden&&<>
      <div className="read-shade"/>
      <div className="place"><MapPin/>{line.place}</div>
      <div className="read-tools">
        <IconButton label="隐藏界面" onClick={()=>hide(true)}><EyeOff/></IconButton>
        <IconButton label="阅读记录" onClick={()=>open('history')}><NotebookPen/></IconButton>
        <IconButton label="菜单" onClick={()=>open('menu')}><List/></IconButton>
      </div>
      <div className="speech" aria-live="polite">
        <div className="speaker" key={line.who}>{speaker(line.who)}{line.who!=='narrator'&&<i/>}</div>
        <p className={line.who==='narrator'?'aside':''} aria-label={line.text}>{chars.slice(0,n).join('')}{!done&&<span className="pending" aria-hidden="true">{chars.slice(n).join('')}</span>}</p>
      </div>
      {choices&&done&&<div className="choices">
        {choices.map((choice,i)=>{
          const effect=choice.effect
          const showHint=choice.note || (effect&&((effect.cash??0)<0||/-(cover|work)$/.test(line.art)&&!effect.meeting)?effectsText(limited(game,effect)):'')
          return <button key={choice.label} onClick={()=>play(advance(game,i))}>
            <span className="choice-diamond"/><span>{choice.label}{showHint&&<small>{showHint}</small>}</span>
          </button>
        })}
        {choices.some(c=>c.effect?.flag==='fix')&&<button className="compare-scope" onClick={()=>open('scope')}><Activity/>打开示波器，对照四条线索</button>}
      </div>}
      {done&&!choices&&<span className="next-mark"/>}
      <div className="read-footer">
        <button aria-pressed={auto} onClick={()=>setAuto(!auto)}>{auto?<CirclePause/>:<CirclePlay/>}自动</button>
        <button onClick={skip} disabled={!!choices&&done} title="快进到下一个选项或结算"><FastForward/>快进</button>
        <button onClick={()=>open('save')}><Save/>存档</button>
        <button onClick={()=>open('settings')}><Settings/>设置</button>
      </div>
    </>}
  </section>
}

export function History(){
  const g=useGame()
  const end=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{const box=end.current;if(box)box.scrollTop=box.scrollHeight},[])
  return <Modal title="阅读记录" wide>
    <div className="scroll transcript" ref={end}>
      {g.history.map((line,i)=><div key={i}>
        {g.history[i-1]?.place!==line.place&&<h4>{line.place}</h4>}
        <p><b>{speaker(line.who)||'旁白'}</b><span>{line.text}</span></p>
      </div>)}
    </div>
  </Modal>
}
