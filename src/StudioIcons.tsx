import {useId} from 'react'

/** A square die with the same oscilloscope trace as the sign above the desks. */
export function CircuitSeal({className=''}:{className?:string}){
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden className={'circuit-seal '+className}>
    <g stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
      <path d="M15 3v5m9-5v5m9-5v5M15 40v5m9-5v5m9-5v5M3 15h5M3 33h5m32-18h5m-5 18h5" strokeWidth="2.4"/>
      <path d="M8 19v-7l4-4h24l4 4v7M8 30v6l4 4h24l4-4v-6" strokeWidth="2.4"/>
      <path d="M13 18v-5h22v5M13 31v4h22v-4" opacity=".6" strokeWidth="1.6"/>
      <path d="M4 25h10l3-5 4 10 5-14 4 12 3-3h11" strokeWidth="2.4"/>
    </g>
    <circle cx="3.6" cy="25" r="2.3" fill="#ffdfa4"/><circle cx="44.4" cy="25" r="2.3" fill="#ffdfa4"/>
  </svg>
}

export type Destination='lab'|'ops'|'city'|'invite'|'evenings'|'archive'
/** Full colour menu miniatures. Kept at a common viewing angle and scale. */
export function Miniature({id}:{id:Destination}){
  const ns=useId(),fill=(s:string)=>'url(#'+ns+s+')'
  const ramps=[
    ['copper','#fff2b9','#ef9855','#a74c40'],
    ['mint','#dffff3','#65ccbe','#22657b'],
    ['blue','#92caff','#557ab0','#2e435a'],
    ['red','#ffdeb2','#fa8e83','#b43a58'],
    ['card','#fff9dc','#f4d1b0','#d38f70']
  ]
  return <svg aria-hidden="true" className={'miniature mini-'+id} viewBox="0 0 52 52" strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.85" stroke="#183344">
    <defs>{ramps.map(([name,hi,mid,lo])=><linearGradient id={ns+name} key={name} x2=".36" y2="1">
      <stop stopColor={hi}/><stop offset=".62" stopColor={mid}/><stop offset="1" stopColor={lo}/>
    </linearGradient>)}</defs>
    {id==='lab'&&<g>
      {[0,90,180,270].map(r=><g key={r} transform={'rotate('+r+' 26 26)'}>
        <path d="M13 11V5h4v6m7 0V5h4v6m7 0V5h4v6" fill={fill('copper')} strokeWidth="1"/>
        <path d="M15 11V5m11 6V5m11 6V5" stroke="#ffe7aa" strokeWidth="2"/>
      </g>)}
      <path d="M8 14l6-6h26l4 4v27l-5 5H12l-4-4z" fill={fill('mint')}/>
      <rect x="12" y="12" width="28" height="28" rx="3.3" fill="#203d59" stroke="#c1ffe2" strokeWidth="1.6"/>
      <path d="M15 26h6l3-7 4 14 3-7h6" fill="none" stroke="#8fffe3" strokeWidth="2.6"/>
      <circle cx="17" cy="17" r="2" fill="#ffcb81" stroke="none"/>
      <path d="M12 10h24" stroke="white" opacity=".7"/>
    </g>}
    {id==='ops'&&<g transform="rotate(-6 26 26)">
      <path d="M17 16l1-7q0-2 3-2h11q3 0 3 2l1 7h-5v-5h-9v5z" fill={fill('copper')}/>
      <rect x="6" y="15" width="40" height="29" rx="4" fill={fill('copper')}/>
      <path d="M10 37h34" stroke="#f5bc79" strokeDasharray="2 3"/>
      <path d="M5 18q0-4 5-4h32q5 0 5 4v9l-17 4h-8L5 27z" fill="#ae5b4b"/>
      <path d="M6 26l17 4h6l17-4M8 16h36" fill="none" stroke="#ffd995" strokeWidth="1.65"/>
      <path d="M13 16v10m26-10v10" stroke="#673b47" strokeWidth="3.4"/>
      <rect x="21.5" y="25" width="9" height="9" rx="2" fill={fill('copper')} stroke="#744040"/>
      <path d="M24 29h4" stroke="#744040"/>
    </g>}
    {id==='city'&&<g>
      <path d="M5 22l13-5 14 5 13-5 3 22-15 6-15-5-15 5z" fill={fill('card')}/>
      <path d="M6 28l10-5-1 15-11 4zm28 1 10-7 2 16-11 4z" fill={fill('mint')} stroke="none"/>
      <path d="M18 20v19m14-16 1 20" stroke="#b7765e" strokeWidth="1.2"/>
      <path d="M9 37l8-7 5 4 5 1 13-6" stroke="#456375" strokeDasharray="2.7 3" fill="none"/>
      <path d="M27 34C23 28 15 21 15 14c0-14.4 24-14.4 24 0 0 7-8 14-12 20z" fill={fill('red')}/>
      <circle cx="27" cy="15" r="5" fill="#fff4d4" stroke="#b65e60"/>
    </g>}
    {id==='invite'&&<g transform="rotate(7 26 27)">
      <path d="M5 20L25 6q1-1 3 0l19 14v23H5z" fill={fill('red')}/>
      <path d="M9 31V13h34v18L27 41z" fill="#fff1d5"/>
      <path d="M5 19l21 13 21-13v22l-2 3H7l-2-3z" fill={fill('card')}/>
      <path d="M6 42l16-13m8 0 16 13" stroke="#b37668"/>
      <path d="M26 35C22 32 15 28 15 22c0-6 8-7 11-2 3-5 11-4 11 2 0 6-7 10-11 13z" fill={fill('red')} stroke="#a94258"/>
      <path d="M18 23q0-3 3-3" stroke="white" fill="none"/>
    </g>}
    {id==='evenings'&&<g>
      <path d="M23 5C3 10-1 38 21 45c11 3 22-3 26-13C30 40 14 21 23 5z" fill={fill('copper')} stroke="#c97953" strokeWidth="1.1"/>
      <path d="M17 11C3 24 14 43 28 43" fill="none" stroke="#fff2bf"/>
      <path d="M35 6l2.5 8.5L46 17l-8.5 2.5L35 28l-2.5-8.5L24 17l8.5-2.5z" fill="#fff4c4" stroke="#ffc184" strokeWidth=".9"/>
      <circle cx="28" cy="7" r="1.8" fill="#abf1f1" stroke="none"/>
      <path d="M44 23v6m-3-3h6" stroke="#97e6e7"/>
    </g>}
    {id==='archive'&&<g transform="rotate(-6 26 26)">
      <path d="M5 38V11q0-3 3-3h12l5 5h18q3 0 3 3v24H7z" fill={fill('blue')} />
      <path d="M10 36V11h27l6 6v20" fill="#fff4d9"/>
      <path d="M16 16h14m-14 4h19" stroke="#94a4a5"/>
      <path d="M4 20h16l5 4h23l-3 18q0 2-3 2H8q-2 0-2-2z" fill={fill('mint')}/>
      <path d="M7 22h12l5 4h21" fill="none" stroke="#dcffe5" strokeWidth="1.5"/>
      <path d="M29 32h11v5H29z" fill="#ffecbd" stroke="#3e7174" strokeWidth="1"/>
    </g>}
  </svg>
}

// A miniature chip package for each generation. Drop shadows and bond pads
// snap to a 32-unit grid, including the light shining on the leftmost leads.
export function ProjectPin({family}:{family:'tide'|'rail'|'bird'}){
  const [pins,die,field,light]=family==='tide'?['#ffc384','#73c7c0','#20465b','#afffec']:
    family==='rail'?['#b2dfe4','#fab383','#6f3846','#ffe6a5']:['#ffd398','#a7bffc','#3c4779','#ebf8ff']
  return <svg className="project-pin" aria-hidden="true" viewBox="0 0 32 32" shapeRendering="crispEdges">
    {[0,90,180,270].map(angle=><g key={angle} transform={'rotate('+angle+' 16 16)'}>
      <path fill={pins} d="M7 1h2v6H7zm4 0h2v6h-2zm4 0h2v6h-2zm4 0h2v6h-2zm4 0h2v6h-2z"/>
      <path fill="#ffecca" d="M7 1h2v1H7zm4 0h2v1h-2zm4 0h2v1h-2zm4 0h2v1h-2zm4 0h2v1h-2z"/>
    </g>)}
    <path fill="#0d1a32" d="M6 4h20v2h2v20h-2v2H6v-2H4V6h2z"/>
    <path fill={die} d="M6 5h20v1h1v19h-1v1H6v-1H5V6h1z"/>
    <path fill={field} d="M7 7h18v17H7z"/>
    <path fill="#fff" opacity=".4" d="M6 5h19v1H6zM5 7h1v14H5z"/>
    <path fill="#070f23" opacity=".28" d="M26 7h1v18H6v-1h20z"/>
    <path fill={light} d={family==='tide'?'M8 15h4v-4h3v4h2v4h1v-5h6v2h-4v5h-4v-4h-3v-3h-1v3H8z':
      family==='rail'?'M8 17h2v-5h2v-2h1v3h2v1h2v-1h2v-3h1v2h2v5h2v2h-2v2h-2v-2h-8v2h-2v-2H8zm4 0h8v-3h-2v1h-4v-1h-2z':
      'M8 11h4v1h2v2h2v1h1v-2h2v-2h2v-1h3v2h-2v2h-2v2h-2v3h-3v-2h-2v-2h-2v-2H8z'}/>
    {family==='bird'&&<path fill={pins} d="M8 18h2v2H8zm2 2h4v2h-4zm10-11h2v2h-2z"/>}
    <path fill={light} d="M5 5h3v3H5z"/>
  </svg>
}
