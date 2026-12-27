import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeftRight, Box, Check, ChevronRight, Cpu, Eye, Layers, LockKeyhole, Orbit, RotateCcw} from 'lucide-react'
import type {Town} from './model.ts'
import {townName} from './enterprise.ts'
import {drawProduct} from './productModel.ts'
import {packages} from './packageSurface.ts'
import {catalogue} from './venture.ts'
import type {Sku,Variant} from './venture.ts'
import {drawModel} from './chipModel.ts'
import {attraction,exhibitAt,exhibitInfo,exhibitText,hasChip,lastChip,parts,placedCase,selectExhibit} from './exhibit.ts'
import type {Specimen} from './exhibit.ts'
import {Modal,css,useGame,useUI} from './ui.tsx'

const states=['封装','开盖','分层']
const captions={
  shell:['陶瓷空壳','金属底座',''],
  tide:['前端芯片','对称输入阵列','裸片与引线框架'],
  rail:['双通道封装','并排的两个采集通道','裸片与引线框架'],
  bird:['声纹唤醒芯片','中央检测区和四周的缓存','裸片与引线框架']
}
function product(k:Specimen|Sku):k is Sku{return k in catalogue}

export function SampleView({model,revision,variant}:{model:Specimen|Sku,revision?:number,variant?:Variant}){
  const design=product(model)?packages[model]:undefined
  const info=product(model)?catalogue[model]:exhibitInfo[model]
  const initial=design?.angle??-.45
  const notes=product(model)?[packages[model].glance,packages[model].section,'裸片与封装基板']:captions[model]
  const {library}=useUI(),reduce=library.settings.reduce
  const [mode,choose]=useState(design?0:1),[auto,move]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const pose=useRef({angle:initial,tilt:.794,lid:design?1:0,explode:0,mode,auto:false})
  const refresh=useRef(()=>{})
  useLayoutEffect(()=>{
    pose.current.mode=mode;pose.current.auto=auto;refresh.current()
  },[mode,auto])
  function reset(){
    move(false);Object.assign(pose.current,{angle:initial,tilt:.794,auto:false})
    refresh.current()
  }
  useLayoutEffect(()=>{
    const el=canvas.current!,c=el.getContext('2d')!
    const a=pose.current
    let handle=0,prev=0
    function update(){
      if(!handle&&!document.hidden)handle=requestAnimationFrame(paint)
    }
    function paint(ms:number){
      handle=0
      if(document.hidden)return
      if(ms-prev<25&&a.auto){update();return}
      const dt=Math.min(50,Math.max(1,ms-prev))/1000
      prev=ms
      if(a.auto)a.angle+=dt*.39
      const to=(v:number,target:number)=>{
        if(reduce||Math.abs(v-target)<.006)return target
        return v+(target-v)*(1-Math.exp(-12*dt))
      }
      a.lid=to(a.lid,Number(a.mode===0))
      a.explode=to(a.explode,Number(a.mode===2))
      if(product(model))drawProduct(c,model,a.angle,a.tilt,a.lid,a.explode,{revision,variant})
      else drawModel(c,model,a.angle,a.tilt,a.lid,a.explode)
      if(a.auto||a.lid!==Number(a.mode===0)||a.explode!==Number(a.mode===2))update()
    }
    const resize=()=>{
      const dpr=Math.max(1,Math.min(2,devicePixelRatio||1))
      el.width=Math.max(1,Math.round(el.clientWidth*dpr))
      el.height=Math.max(1,Math.round(el.clientHeight*dpr))
      update()
    }
    const observer=new ResizeObserver(resize)
    observer.observe(el);resize()
    refresh.current=update
    let grip:{x:number,y:number,id:number,angle:number,tilt:number}|undefined
    function grab(e:PointerEvent){
      if(grip||e.button!==0)return
      a.auto=false;move(false);el.setPointerCapture(e.pointerId)
      grip={x:e.clientX,y:e.clientY,id:e.pointerId,angle:a.angle,tilt:a.tilt}
    }
    const pitch=(angle:number)=>Math.max(.37,Math.min(1.36,angle))
    function drag(e:PointerEvent){
      if(grip?.id!==e.pointerId)return
      a.angle=grip.angle+(e.clientX-grip.x)*5/el.clientWidth
      a.tilt=pitch(grip.tilt+(e.clientY-grip.y)*1.7/el.clientHeight)
      update()
    }
    function keys(e:KeyboardEvent){
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return
      e.preventDefault();e.stopPropagation();move(false);a.auto=false
      if(e.key==='Home')reset()
      else if(e.key==='ArrowLeft'||e.key==='ArrowRight')a.angle+=(e.key==='ArrowLeft'?-1:1)*Math.PI/12
      else a.tilt=pitch(a.tilt+(e.key==='ArrowUp'?1:-1)*.11)
      update()
    }
    function release(e:PointerEvent){if(grip?.id===e.pointerId)grip=undefined}
    el.addEventListener('keydown',keys)
    el.addEventListener('pointerdown',grab);el.addEventListener('pointermove',drag)
    el.addEventListener('lostpointercapture',release)
    document.addEventListener('visibilitychange',update)
    return ()=>{
      observer.disconnect();cancelAnimationFrame(handle)
      el.removeEventListener('keydown',keys)
      el.removeEventListener('pointerdown',grab);el.removeEventListener('pointermove',drag)
      el.removeEventListener('lostpointercapture',release)
      document.removeEventListener('visibilitychange',update)
    }
  },[model,reduce,variant,revision])
  return <div className="sample-view">
    <div className="sample-stamp"><span>XG　/　{info.code}</span><small>{notes[mode]}</small></div>
    <div className="sample-board">
      <canvas tabIndex={0} ref={canvas} role="img" aria-label={info.name+' · '+states[mode]+'模型，拖动或按方向键旋转'}/>
    </div>
    <div className="sample-controls">
      <div>{[Box,Eye,Layers].map((Icon,i)=>model==='shell'&&i===2?null:
        <button key={i} aria-pressed={mode===i} onClick={()=>choose(i)}><Icon/>{states[i]}</button>)}</div>
      <button aria-label="自动旋转" title="自动旋转" aria-pressed={auto} onClick={()=>move(!auto)}><Orbit/></button>
      <button aria-label="复位视角" title="复位视角" onClick={reset}><RotateCcw/></button>
    </div>
  </div>
}

export function Showroom({start,part}:{start?:Town,part?:Specimen}){
  const g=useGame(),{play,toast}=useUI()
  const [town,set]=useState(start??g.company.town)
  const [which,look]=useState<Specimen>(()=>part?hasChip(g,part)?part:'shell':exhibitAt(g,town))
  const shown=exhibitAt(g,town)
  const active=g.company.exhibits?.[town]
  const data=exhibitInfo[which]
  const installed=placedCase(g,town)
  const end=g.phase==='end'
  function choose(city:Town){set(city);look(exhibitAt(g,city))}
  function pin(k:Specimen|'auto'){
    if(k==='shell')return
    const n=selectExhibit(g,town,k)
    if(n!==g){
      play(n)
      look(exhibitAt(n,town))
      toast(townName[town]+' · '+(installed?'陈列':'预选')+exhibitInfo[exhibitAt(n,town)].name)
    }
  }
  const price=attraction(g,which)
  return <Modal title="样片展柜" wide scene="exhibit" classes="showroom" aside={<small>弦光微电　/　产品实物档案</small>}>
    <div className="scroll">
      <nav className="sample-tabs" aria-label="选择样片">
        {(['shell',...parts] as const).map((k,i)=>{
          const ok=hasChip(g,k)
          return <button key={k} disabled={!ok} aria-pressed={which===k} onClick={()=>look(k)}>
            {ok?shown===k&&installed?<Check/>:<Cpu/>:<LockKeyhole/>}{exhibitInfo[k].name}
            {!ok&&<small>{g.week>[0,12,22,32][i]?'未留样':['','流片后','第 13 周','第 23 周'][i]}</small>}
          </button>
        })}
      </nav>
      <div className="sample-layout" style={css({'--sample':data.accent})}>
        <SampleView key={which} model={which}/>
        <article>
          <nav className="sample-towns" aria-label="陈列地点">{(['bay','river'] as Town[]).map(t=>
            <button key={t} aria-pressed={town===t} disabled={t==='river'&&!g.company.built.includes('branch')} onClick={()=>choose(t)}>{townName[t]}</button>)}</nav>
          <div className="sample-info">
            <small>{data.part}</small>
            <h3>{data.name}</h3>
            <p>{part&&which==='shell'&&!hasChip(g,part)?exhibitInfo[part].name+' 当时没有留样。':''}{data.role}</p>
            {which!=='shell'&&<>
              <h4>当地宣发　·　{exhibitText(g,which)}</h4>
              <p>{which==='bird'?'基础意向 3 批，每座已调谐站另加 2 批。':which==='tide'?'基础意向 6 批，通过验收后增至 10 批。':'每场节约 4 万，通过验收后节约 7 万，最多抵扣到零。'}
                {price.brand?'知名度最高 100。':''}</p>
            </>}
          </div>
          <div className="sample-booking">
            <b>{installed?'本地陈列':lastChip(g)==='shell'?'等待首片':'预选样片'}　{exhibitInfo[shown].name}{!active?' · 跟随最新':''}</b>
            <small>{installed?'同城多柜只计一次。已投放的场次沿用原报价。':'在「装修布置 → 装饰」放置样片展柜后，当地宣发生效。'}</small>
            {!end&&lastChip(g)!=='shell'&&<div>{which!=='shell'&&<button className="primary" disabled={active===which} onClick={()=>pin(which)}>{active===which?'已选定':(installed?'展出':'预选')+data.name}<ChevronRight/></button>}
              <button className="soft" disabled={!active} onClick={()=>pin('auto')} title={'最新 · '+exhibitInfo[lastChip(g)].name}><ArrowLeftRight/>跟随最新</button></div>}
          </div>
        </article>
      </div>
    </div>
    <p className="sample-note">拖动模型改变视角，方向键微调。图中为虚构样片的结构示意。</p>
  </Modal>
}
