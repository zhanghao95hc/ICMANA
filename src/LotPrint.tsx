import {useLayoutEffect,useRef,useState} from 'react'
import {Download,GalleryHorizontal,Sun,Moon,X} from 'lucide-react'
import type {Receipt} from './foundry.ts'
import {dueWeek} from './foundry.ts'
import {printLot,proofHeight,proofWidth} from './lotPrint.ts'
import {useUI} from './ui.tsx'

function PrintView({receipt,close}:{receipt:Receipt,close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),page=useRef<HTMLCanvasElement>(null)
  const [night,darken]=useState(false)
  const {toast}=useUI()
  const due=dueWeek(receipt.order)
  useLayoutEffect(()=>{
    const d=dialog.current!
    d.showModal()
    return ()=>d.close()
  },[])
  useLayoutEffect(()=>{
    const c=page.current!.getContext('2d')!
    printLot(c,receipt,night)
  },[receipt,night])
  function save(){
    page.current?.toBlob(blob=>{
      if(!blob){toast('留影卡生成失败，请重试');return}
      const a=document.createElement('a')
      a.download='心动阈值-第'+due+'周-拼片留影-'+(night?'蓝印':'暖白')+'.png'
      a.href=URL.createObjectURL(blob)
      a.click()
      window.setTimeout(()=>URL.revokeObjectURL(a.href),15000)
    },'image/png')
  }
  return <dialog className="lot-print clean-tour" aria-label="拼片留影卡" ref={dialog} onClose={close}
    onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation()}}>
    <div className="clean-top">
      <h3>拼片留影卡</h3>
      <small>第 {due} 周 · 最近一批</small>
      <button aria-label="关闭留影卡" onClick={()=>dialog.current?.close()}><X/></button>
    </div>
    <canvas width={proofWidth} height={proofHeight} ref={page} aria-label={'第 '+due+' 周的晶圆、光罩和交付记录'}/>
    <div className="clean-nav">
      <div className="v-switch">
        <button aria-pressed={!night} onClick={()=>darken(false)}><Sun/>暖白</button>
        <button aria-pressed={night} onClick={()=>darken(true)}><Moon/>蓝印</button>
      </div>
      <button className="primary" onClick={save}><Download/>保存留影卡</button>
    </div>
  </dialog>
}
export function LotPrint({receipt}:{receipt:Receipt}){
  const [open,show]=useState(false)
  return <>
    <button className="v-link" onClick={()=>show(true)}><GalleryHorizontal/>拼片留影卡</button>
    {open&&<PrintView receipt={receipt} close={()=>show(false)}/>}
  </>
}
