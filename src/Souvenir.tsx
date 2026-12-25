import { companyResult } from './journey.ts'
import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { drawTicket, ticketPhotos } from './ticket.ts'
import { Modal, useArt, useGame, useUI } from './ui.tsx'

export function Souvenir(){
  const g=useGame()
  const {toast}=useUI()
  const image=useArt()
  const sheet=useRef<HTMLCanvasElement>(null)
  const [variant,set]=useState(0)
  const [state,status]=useState<'loading'|'updating'|'ready'|'failed'>('loading')
  // Keep the previous print on screen until the next photo has decoded.
  const requestPrint=()=>status(s=>s==='ready'||s==='updating'?'updating':'loading')
  const photos=ticketPhotos(g)
  const art=photos[variant].art
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    const photo=new Image(),logo=new Image()
    photo.src=image(art)
    logo.src=image('title')
    requestPrint()
    Promise.all([photo.decode(),logo.decode(),document.fonts.load('600 32px Silicon','心动阈值')])
      .then(()=>{
        const ctx=sheet.current?.getContext('2d')
        if(!active)return
        if(!ctx)throw Error('canvas')
        drawTicket(ctx,g,photo,logo,art)
        status('ready')
      }).catch(()=>{if(active)status('failed')})
    return ()=>{active=false}
  },[art,attempt,g,image])
  function save(){
    if(!sheet.current||state!=='ready')return
    sheet.current.toBlob(blob=>{
      if(!blob){toast('未能保存纪念票，可再次尝试');return}
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='心动阈值-第'+g.week+'周-'+companyResult(g).title+'-'+photos[variant].label+'.png'
      a.click()
      window.setTimeout(()=>URL.revokeObjectURL(a.href),15000)
    },'image/png')
  }
  return <Modal wide title="通关纪念票" classes="ticket-panel">
    <div className="ticket-view" aria-busy={state==='loading'||state==='updating'}>
      <canvas ref={sheet} width={1920} height={1080} aria-label={companyResult(g).title+'纪念票'} hidden={state==='loading'||state==='failed'}/>
      {state==='loading'&&<p role="status">正在冲印照片…</p>}
      {state==='failed'&&<button className="soft" onClick={()=>retry(i=>i+1)}>重新冲印</button>}
    </div>
    <div className="ticket-footer">
      <div className="ticket-choice">{photos.map(({art,label},i)=><button key={art} aria-pressed={variant===i} onClick={()=>{
        if(i!==variant){requestPrint();set(i)}
      }}>{label}</button>)}</div>
      <button className="primary" onClick={save} disabled={state!=='ready'}><Download/>保存纪念票</button>
    </div>
  </Modal>
}
