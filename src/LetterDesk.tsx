import {memo,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,Download,MailOpen} from 'lucide-react'
import {cast,pad} from './model.ts'
import type {Lead} from './model.ts'
import type {Either} from './dateTime.ts'
import {letters} from './letters.ts'
import {chosenDetail} from './longLetter.ts'
import type {PersonalLetter} from './longLetter.ts'
import {downloadLetter} from './letterPrint.ts'
import {study} from './detailArt.ts'
import {closeW,closeH} from './macroInk.ts'
import {useArtClock} from './useArtClock.ts'
import {NightView} from './NightView.tsx'
import {css,useUI} from './ui.tsx'

export const Study=memo(function Study({id,part,k,still=false}:{id:Lead,part:number,k:Either,still?:boolean}){
  const {library,layer}=useUI()
  const render=useMemo(()=>study(id,part,k),[id,part,k])
  const ref=useArtClock(render,still||library.settings.reduce||layer!=='post')
  return <canvas ref={ref} className="after-picture" width={closeW} height={closeH} aria-label={letters[id].objects[k]+'特写'} role="img"/>
})

export function LetterDesk({book,go}:{book:PersonalLetter,go:(part:number)=>void}){
  const {toast}=useUI()
  const {id,paragraphs,history,caption,to,ink}=book
  const album=letters[id],last=history[4]
  const [saving,set]=useState(false)
  const back=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{back.current?.focus({preventScroll:true})},[])
  async function keep(){
    set(true)
    try{await downloadLetter(book);toast('已印好'+cast[id].name+'的五晚长信')}
    catch{toast('生成图片失败，请重试')}
    finally{set(false)}
  }
  return <section className="post-body scroll letter-desk" aria-label="五晚长信" data-coach-topic="post"
    style={css({'--tone':cast[id].color,'--letter-ink':ink})}>
    <div className="letter-bar">
      <button ref={back} onClick={()=>go(4)}><ArrowLeft/>回到留影</button>
      <small>{album.title}　/　五晚长信</small>
      <button className="soft" onClick={keep} disabled={saving}><Download/>{saving?'冲印中':'保存长信'}</button>
    </div>
    <div className="open-letter">
      <article>
        <div className="letter-window">
          <NightView id={id} part={4} reply={last.reply}/>
          <span>{album.place}</span>
        </div>
        <div className="letter-paper">
          <header><h3>{to}</h3><b><MailOpen/>五晚长信</b></header>
          {paragraphs.map(s=><p key={s}>{s}</p>)}
          <footer><small>{caption}</small><strong>{cast[id].name}</strong></footer>
        </div>
      </article>
      <nav aria-label="长信里的五晚">
        {history.map(v=>{
          const k=chosenDetail(v)
          const title=album.nights[v.part].title
          return <button key={v.week} aria-label={'重看第 '+v.week+' 周 · '+title} onClick={()=>go(v.part)}>
            {k===undefined?<NightView id={id} part={v.part} reply={v.reply} still/>:<Study id={id} part={v.part} k={k} still/>}
            <span><b>{pad(v.week)} 周</b><small>{title}</small></span>
          </button>
        })}
      </nav>
    </div>
  </section>
}
