import {BookCopy, ChevronDown, Copy, Save} from 'lucide-react'
import {useGame,useUI} from './ui.tsx'
import {townName} from './enterprise.ts'
import {fromSketch,saveSketch} from './interiorPlans.ts'
import type {Sketch} from './interiorPlans.ts'
import {carpet,desks,furnishings,materials,tiles} from './workplace.ts'
import type {Floor} from './workplace.ts'

function MiniPlan({s}:{s:Sketch}){
  return <svg className="mini-plan" viewBox={'-2 -2 '+(s.w*10+4)+' '+(s.h*10+4)} aria-hidden="true">
    <rect x="-1" y="-1" width={s.w*10+2} height={s.h*10+2} fill="#13263c" stroke="#86d2da"/>
    <path d={Array.from({length:s.w},(_,i)=>'M'+(10*i)+' 0v'+s.h*10).join('')+Array.from({length:s.h},(_,i)=>'M0 '+(10*i)+'h'+s.w*10).join('')} stroke="#80a1bf42" strokeWidth=".6"/>
    {[...s.items].sort((a,b)=>Number(carpet(b.kind))-Number(carpet(a.kind))).map(p=>
      <g key={p.id}>{tiles(p).map((t,i)=>{
        const x=t.x*10+5,y=t.y*10+5
        if(p.kind==='desk'&&!i)return <circle key={i} cx={x} cy={y} r="3" stroke="#ffe3aa" fill={p.owner?'#ffc696':'none'}/>
        const color=p.kind==='desk'?'#e7b786':carpet(p.kind)?'#b7847f57':furnishings[p.kind].cat==='绿植'?'#8bce97':'#84cbd8'
        return <rect key={i} x={x-4} y={y-4} width="8" height="8" rx="1.4" fill={color}/>
      })}</g>)}
  </svg>
}
export function Sketchbook({floor,load}:{floor:Floor,load:(f:Floor)=>void}){
  const {library,update,toast,ask}=useUI()
  const g=useGame(),c=g.company,town=g.company.town
  const pages=library.layouts?.[town]
  function write(i:number){
    const run=async()=>{
      if(!await update({...library,layouts:saveSketch(library.layouts,c,floor,i)},'layout'))return
      toast(townName[town]+'图纸 '+(i+1)+' 已保存')
    }
    if(pages?.[i])ask({title:'替换图纸 '+(i+1),body:'用当前试摆方案覆盖这张图纸。已应用的办公室布局不受影响。',ok:'确认替换',run})
    else run()
  }
  return <details className="sketchbook">
    <summary><BookCopy/>我的布局图纸<small>{pages?.filter(Boolean).length??0} / 3</small><ChevronDown/></summary>
    <p>图纸跨周目保留。试摆会按在岗名单重新配座，沿用现有库存。可以撤销，应用时再付款。</p>
    {[0,1,2].map(i=>{
      const s=pages?.[i]
      const trial=s&&fromSketch(c,floor,s)
      return <section key={i}>
        {s?<MiniPlan s={s}/>:<span className="empty-plan">{i+1}</span>}
        <article>
          <b>图纸 {i+1}　{s?s.w+' × '+s.h:'空白'}</b>
          {s&&trial&&<small className={trial.reason?'bad':''}>{trial.reason||materials[s.material].name+' · '+desks(trial.proposed).length+' 工位 · '+trial.cost+' 万'}</small>}
          {!!trial?.omitted&&<small>略过 {trial.omitted} 件未解锁摆件</small>}
          <footer>
            {trial&&<button aria-label={'试摆图纸 '+(i+1)} disabled={!!trial.reason} onClick={()=>{
              load(trial.proposed);toast('已试摆图纸 '+(i+1)+' · 可撤销或继续调整')
            }}><Copy/>试摆</button>}
            <button aria-label={'保存图纸 '+(i+1)} onClick={()=>write(i)}><Save/>{s?'替换':'保存当前布局'}</button>
          </footer>
        </article>
      </section>
    })}
  </details>
}
