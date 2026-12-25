import {useId} from 'react'
import type {ActionId} from './model.ts'
import {Miniature} from './StudioIcons.tsx'

// Small inventory illustrations shared by the schedule and weekly suggestions.
const ramps={
  copper:['#fff2bc','#ef9e54','#ad4740'],
  mint:['#efffed','#77d7c4','#297993'],
  blue:['#abdafe','#6395c8','#354776'],
  red:['#ffe0a5','#fe9480','#a53950'],
  paper:['#fffef1','#f7d6ad','#cd8966'],
  shell:['#d4ede9','#819ba8','#44506b']
}
type Ink=keyof typeof ramps

function Drawing({id,fill}:{id:ActionId,fill:(color:Ink)=>string}){
  const mint=fill('mint'),blue=fill('blue'),copper=fill('copper'),paper=fill('paper'),red=fill('red'),shell=fill('shell')
  const gold='#ffe3a0',sea='#183b51'
  switch(id){
    case 'design':
      return <g transform="rotate(-8 26 26)">
        <rect x="5" y="6" width="39" height="40" rx="3" fill={blue}/>
        <rect x="6" y="5" width="37" height="36" rx="2" fill="#285783"/>
        <path d="M11 13h10l4 4v10m-14-3h7v-5h-3m-4 14h11l5-5v-5h8m-4-13v6l4 3" stroke="#a7f6ec" fill="none"/>
        {[[11,13],[11,24],[11,33],[35,23],[31,10]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="2.2" fill={gold} stroke="none"/>)}
        <path d="M5 39h37v7H7c-4 0-4-8 0-8" fill={shell}/>
        <g transform="rotate(38 37 29)">
          <path d="M33 14h8v25l-4 8-4-8z" fill={copper}/>
          <path d="M33 37h8l-4 10z" fill={paper}/><path d="M33 15v-4h8v4z" fill={red}/>
          <path d="M35 18v17" stroke={gold} strokeWidth="2"/>
        </g>
      </g>
    case 'layout':
      return <g>
        {(['red','copper','mint'] as Ink[]).map((ink,i)=><g key={ink} transform={'translate(0 '+(16-i*8)+')'}>
          <path d="M3 17 25 5 49 17v3L27 32 3 20Z" fill={sea}/>
          <path d="M3 17 25 5 49 17 27 29Z" fill={fill(ink)}/>
        </g>)}
        <path d="M14 17l11-6 12 6-11 6zM23 17l4-2 4 2-4 2z" fill={blue}/>
        <path d="M9 19l6-3 8 4m7 5 7-4-4-2M19 11l5 3" stroke="#f8efc5" fill="none"/>
      </g>
    case 'verify':
    case 'fieldTest':
      return <g>
        {id==='fieldTest'&&<path d="M8 24 15 5h5l4 9h7l4-8h4l5 16" stroke={gold} fill="none"/>}
        <rect x="5" y={id==='fieldTest'?16:8} width="43" height={id==='fieldTest'?26:34} rx="5" fill={id==='fieldTest'?copper:shell}/>
        <rect x="8" y={id==='fieldTest'?19:11} width="29" height={id==='fieldTest'?19:27} rx="3" fill={sea}/>
        <path d="M11 23h23m-23 8h23M17 20v15m10-15v15" fill="none" opacity=".5" stroke="#6696a9" strokeWidth="1.1"/>
        <path d={id==='fieldTest'?'M11 30h4l2-5 3 10 5-13 4 9 2-4h3':'M10 29c4 0 4-12 7-12s5 16 8 16 4-13 9-13'} stroke="#8efad4" strokeWidth="2.6" fill="none"/>
        <circle cx="42" cy="25" r="3.3" fill={red}/><circle cx="42" cy="34.5" r="2.4" fill={gold}/>
        <path d="M11 43v2h5v-2m20 0v2h5v-2" stroke={sea} strokeWidth="3"/>
      </g>
    case 'review':
    case 'consult':
      return <g>
        <path d="M8 14 32 7l8 33-25 7z" fill={blue}/>
        <g transform="rotate(6 28 25)">
          <rect x="12" y="7" width="29" height="38" rx="2" fill={paper}/>
          <rect x="19" y="4" width="16" height="7" rx="2" fill={shell}/>
          <path d="M18 17h15M18 22h10M18 28h8M18 34h8" stroke="#996048"/>
        </g>
        <circle cx="37" cy="34" r="11" fill={id==='review'?mint:copper}/>
        {id==='review'?<path d="M31 34l4 5 8-10" stroke="#214e53" strokeWidth="3.2" fill="none"/>:
          <path d="M31 30h12m-12 5h12m-6-2v8m-5-15 5 6 5-6" fill="none" stroke="#974430" strokeWidth="2.3"/>}
      </g>
    case 'overtime':
      return <g>
        <circle cx="25" cy="28" r="18" fill={red}/>
        <circle cx="25" cy="28" r="14" fill={paper}/>
        <path d="M7 18C-1 9 10 1 17 8ZM33 8c10-8 19 3 10 11Z" fill={copper}/>
        <path d="M10 43l-2 4m33-4 2 4M25 18v10l-7 3" stroke={sea} strokeWidth="3" fill="none"/>
        <path d="M39 19 26 34l7 1-4 13 16-19-8-1z" fill={copper}/>
      </g>
    case 'produce':
    case 'screen':{
      const square=Array.from({length:5},(_,i)=>i*7+12)
      return <g>
        <ellipse cx="25" cy="30" rx="20" ry="16" fill={blue}/>
        <ellipse cx="25" cy="26" rx="20" ry="16" fill={shell}/>
        <ellipse cx="25" cy="22" rx="20" ry="16" fill={mint}/>
        <g transform="rotate(-18 25 22)" opacity=".74" stroke="#216c8a" strokeWidth="1.1">
          {square.map((x,i)=><path d={'M'+x+' '+(i%4===0?13:8)+'V'+(i%4===0?30:36)} key={i}/>)}
          <path d="M10 14h30M6 21h38M8 28h34"/>
        </g>
        <path d="M16 31 27 9m-4 22 8-16" stroke="#fff7c8" strokeWidth="3.2" opacity=".75"/>
        {id==='screen'&&<g><path d="M38 36l9 10" stroke={sea} strokeWidth="7"/><path d="M38 36l9 10" stroke={gold} strokeWidth="3"/><circle cx="32" cy="29" r="11" fill={copper}/><circle cx="32" cy="29" r="7.8" fill={blue}/><path d="M29 30l2 2 5-6" fill="none" stroke={gold}/></g>}
      </g>
    }
    case 'trim':
    case 'license':
      return <g>
        <rect x="5" y="8" width="41" height="34" rx="4" fill={id==='trim'?blue:mint}/>
        <rect x="9" y="12" width="33" height="22" rx="2" fill={sea}/>
        <path d="M12 38h11m12 0h4" stroke={gold}/>
        {id==='trim'?<>
          <path d="M16 16v14m9-14v14m9-14v14" stroke="#88b7c5" strokeWidth="2.8"/>
          {[16,25,34].map((x,i)=><rect key={x} x={x-3.5} y={[18,24,16][i]} width="7" height="6" rx="1" fill={i===1?red:gold} strokeWidth="1"/>)}
        </>:<><path d="m19 18-5 5 5 4m6-9 5 5-5 4" stroke={gold} fill="none"/><path d="M33 36v8h-5v-4h-4v-4l9-9c-1-10 14-10 14 0q0 7-8 8l-2 2Z" fill={copper}/><circle cx="40" cy="26" r="2.5" fill={gold}/></>}
      </g>
    case 'harden':
      return <g>
        <path d="M8 11 26 4l18 7v13c0 11-13 20-18 23C19 43 8 35 8 24Z" fill={copper}/>
        <path d="M13 15 26 10l13 5v8q0 9-13 18Q13 31 13 23Z" fill={blue}/>
        <rect x="18" y="17" width="16" height="14" rx="2" fill={mint}/>
        <path d="M22 22h5v-2m4 7h-6v-2" fill="none" stroke="#31536d"/>
      </g>
    case 'order':
      return <g>
        <path d="M6 17 25 8l20 9v20l-20 10L6 37Z" fill={copper}/>
        <path d="M6 17 25 26l20-9m-20 9v21" fill="none"/>
        <path d="M14 13 33 22v10l5-2V20L19 11Z" fill={paper}/>
        <path d="M8 26l9 5v5l-9-5Z" fill={paper}/>
        <circle cx="39" cy="14" r="10" fill={mint}/>
        <path d="M34 14h10m-5-5v10" stroke="#195560" strokeWidth="2.7"/>
      </g>
    case 'pilotRun':
      return <g>
        <path d="M5 38q8-5 14 0t13 0 15 0l-2 6-11 2-12-1-11 2-6-2Z" fill={mint}/>
        <path d="M11 36V9h5v28Zm25 1V9h5v27Z" fill={red}/>
        <path d="M4 29q8-7 10-18c7 19 20 19 24 0 4 11 6 13 11 18" stroke={gold} fill="none"/>
        <path d="M3 27h46v6H3z" fill={shell}/>
      </g>
    case 'pitch':
      return <g>
        <path d="M17 26 27 8m1 18 10 20m-16-18L13 46" stroke={sea} strokeWidth="5"/>
        <rect x="8" y="11" width="36" height="26" rx="2" fill={paper}/>
        <path d="M13 31h6v-7h-6zm9 0h6V20h-6zm9 0h6V15h-6z" fill={mint} strokeWidth="1.25"/>
        <rect x="5" y="6" width="42" height="6" rx="2" fill={red}/>
        <path d="m10 26 12-10 4 2 8-8m-6-1 8-1-2 7" fill="none" stroke="#dd6743" strokeWidth="2.8"/>
      </g>
    case 'outing':
      return <g>
        <path d="M15 22 32 4m-8 17L44 5" fill="none" stroke={gold} strokeWidth="3"/>
        <path d="M5 24q3 15 16 17v4h10v-4q14-6 16-17Z" fill={red}/>
        <ellipse cx="26" cy="24" rx="21" ry="8.5" fill={paper}/>
        <ellipse cx="26" cy="25" rx="17.5" ry="5.6" fill={copper} strokeWidth="1"/>
        <ellipse cx="30" cy="22" rx="8" ry="5.5" fill="#fff4d1" strokeWidth="1.1"/>
        <ellipse cx="31" cy="22" rx="4" ry="3" fill="#ffaf4e" stroke="none"/>
        <path d="M16 22q-6-1-3-5t6 1q2-8 6-3t-9 7Z" fill={mint}/>
      </g>
    case 'rest':
      return <g>
        <ellipse cx="24" cy="38" rx="21" ry="7" fill={mint}/>
        <path d="M33 20c19-4 18 15 0 14" stroke={gold} strokeWidth="4" fill="none"/>
        <path d="M7 19q1 21 15 21t15-21Z" fill={paper}/>
        <ellipse cx="22" cy="19" rx="15" ry="6" fill="#7b4848" stroke="#fff0c1" strokeWidth="2.5"/>
        <path d="M16 12q4-3 0-8m8 9q5-4 0-9" fill="none" stroke="#fce3bc" strokeWidth="2.4"/>
        <path d="M25 27q4-4 6 0t-6 8q-8-4-6-8t6 0Z" fill={red} stroke="none"/>
      </g>
  }
}

export function ActionArt({id}:{id:ActionId}){
  const ns=useId()
  if(id==='visit'||id==='survey'||id==='explore'||id==='hire')
    return <Miniature id={id==='visit'?'invite':id==='hire'?'ops':'city'}/>
  return <svg viewBox="0 0 52 52" className="action-art" aria-hidden="true" stroke="#17293f" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    <defs>{Object.entries(ramps).map(([name,colors])=><linearGradient id={ns+name} key={name} x2=".38" y2="1">
      {colors.map((c,i)=><stop key={c} offset={i*.5} stopColor={c}/>)}
    </linearGradient>)}</defs>
    <Drawing id={id} fill={ink=>'url(#'+ns+ink+')'}/>
  </svg>
}
