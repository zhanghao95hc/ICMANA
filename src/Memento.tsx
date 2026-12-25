import {useId} from 'react'
import type {Sketch} from './breakroom.ts'

// Ten little things left on the desk. Drawn on a common 64-unit grid so they
// work as both a tab on the paper and a larger print in the journal.
export function Memento({kind}:{kind:Sketch}){
  const id=useId(),ink=(name:string)=>'url(#'+id+name+')'
  const edge='#26354c',gold='#ffe4a3',glint='#fffbda',mint='#98ffdb'
  const roll=[
    ['cream','#fffee9','#ffe5b3','#dd9269'],
    ['brass','#fff7a3','#ffb85a','#bc574a'],
    ['pool','#dafff2','#6bc5bd','#246385'],
    ['sea','#92e2e2','#507d9d','#2d475e'],
    ['coral','#ffd197','#fe7e5e','#a14250'],
    ['glass','#ffd4a5','#74efd3','#c999df','#6386d2']
  ]
  return <svg aria-hidden="true" className={'jot-art art-'+kind} viewBox="0 0 64 64" fill="none" stroke={edge} strokeLinejoin="round" strokeLinecap="round" strokeWidth="2.1">
    <defs>{roll.map(([name,...colors])=><linearGradient key={name} id={id+name} x1=".15" y1="0" x2=".72" y2="1">
      {colors.map((v,i)=><stop key={i} stopColor={v} offset={i/(colors.length-1)}/>)}
    </linearGradient>)}<clipPath id={id+'cut'}><circle r="22" cx="31" cy="30"/></clipPath></defs>
    <ellipse cx="32" cy="55" rx="24" ry="4" stroke="none" fill="#342e4929"/>
    {kind==='scope'&&<g>
      <path d="M16 18l5-9h21l4 9" strokeWidth="6"/><path d="M16 18l5-9h21l4 9" stroke={gold} strokeWidth="2"/>
      <path d="M13 49v5h8v-5m19 0v5h8v-5" fill={edge}/>
      <path d="M6 20l7-6h40l6 6v26l-6 5H10l-4-4z" fill={ink('sea')}/>
      <rect x="5" y="18" width="49" height="33" rx="4" fill={ink('cream')}/>
      <rect x="9" y="22" width="29" height="24" rx="3" fill="#254157"/>
      <path d="M12 29h23M12 38h23M19 24v20m10 0V24" stroke="#458193" strokeWidth="1.3"/>
      <path d="M11 35h5l4-8 5 14 5-10 3 4h3" stroke={mint} strokeWidth="2.5"/>
      <circle cx="46" cy="28" r="4" fill={ink('coral')}/><path d="M46 28l1-3" stroke={glint}/>
      <circle cx="46" cy="39" r="3.8" fill={ink('pool')}/><path d="M44 46h4" stroke="#944550"/>
    </g>}
    {kind==='notes'&&<g transform="rotate(-9 31 32)">
      <rect x="12" y="8" width="36" height="47" rx="3" fill={ink('sea')}/>
      <path d="M16 11h33v36l-7 5H16z" fill={ink('cream')}/>
      <path d="M23 9q0-4 3-4h12q3 0 3 4v5H23z" fill={ink('brass')}/>
      <path d="M22 21h20M22 26h10m-10 6h15m-15 6h7" stroke="#56857b"/>
      <path d="M26 44l2-2 3 3 5-5" stroke="#bb674d" strokeWidth="2.5"/>
      <path d="M11 18h7m-7 10h7m-7 10h7m-7 10h7" strokeWidth="3.5"/>
      <path d="M38 44l17-20 5 5-17 20-8 3z" fill={ink('coral')}/>
      <path d="M38 44l5 5-8 3zM51 29l5 4" fill={glint}/>
    </g>}
    {kind==='carton'&&<g>
      <path d="M6 21L30 9l27 10-25 15z" fill={ink('cream')}/>
      <path d="M6 21l26 11v26L6 46z" fill={ink('brass')}/>
      <path d="M32 32l25-13v25L32 58z" fill="#c37354"/>
      <path d="M16 16l25 11v10l7-4V24L23 12z" fill="#79cec0" strokeWidth="1.7"/>
      <path d="M18 26v8l6 3v-8l26-13-7-2z" fill={glint} strokeWidth="1.3"/>
      <path d="M10 37l14 6v7l-14-6z" fill="#fff7da" strokeWidth="1.4"/>
      <path d="M13 40v3m3-2v3m4-1v3m20 2v-6l-2 3m10-2v-6l-2 3" strokeWidth="1.6"/>
    </g>}
    {kind==='wafer'&&<g>
      <path d="M14 52l17-9 19 7 2 5-19 5-19-5z" fill={ink('brass')}/>
      <circle r="24" cx="31" cy="30" fill={ink('sea')}/>
      <circle r="22" cx="31" cy="30" fill={ink('glass')}/>
      <g clipPath={ink('cut')} transform="rotate(-17 31 30)" strokeWidth="1.3">
        {[15,23,31,39,47].map(v=><path key={v} d={'M'+v+' 6v48M7 '+v+'h48'} opacity=".74"/>)}
        <path d="M12 36L34 5h11L13 48zm26 20 18-27" fill="#fff9c06c" stroke={glint}/>
      </g>
      <path d="M18 48l9 5m9 0 8-5" stroke={gold} strokeWidth="3"/>
      <path d="M50 8v11m-5-5h11" stroke={glint} strokeWidth="3"/>
    </g>}
    {kind==='tea'&&<g>
      <path d="M42 25c23-7 18 17-1 18" strokeWidth="9"/><path d="M42 25c23-7 18 17-1 18" stroke={gold} strokeWidth="5"/>
      <ellipse cx="29" cy="50" rx="25" ry="6.7" fill={ink('cream')}/>
      <path d="M11 23q1 28 17 28 18 0 19-28z" fill={ink('pool')}/>
      <ellipse cx="29" cy="23" rx="18.1" ry="6.6" fill={ink('cream')}/>
      <ellipse cx="29" cy="24" rx="14" ry="4" fill="#994f36" strokeWidth="1.1"/>
      <path d="M22 23q9-4 13 1-6-2-6 2" stroke={glint}/>
      <path d="M15 31q1 8 5 11" stroke={glint} strokeWidth="2.7"/>
      <path d="M29 17q-8-5 0-13M38 18q-5-3 0-9m-17 8q-6-4 0-10" stroke="#fff3cb" strokeWidth="3.2"/>
    </g>}
    {kind==='train'&&<g>
      <path d="M8 57l14-13m7 12 13-13m-25 4 19 2M11 53l17 2" strokeWidth="3"/>
      <path d="M10 44V20l5-6 25-8 10 1 7 6v23L36 49z" fill={ink('pool')}/>
      <path d="M33 34l24-11v7L33 42z" fill={ink('coral')}/>
      <path d="M41 19l5-2v8l-5 2zm9-4 4-2v8l-4 2z" fill={edge} strokeWidth="1"/>
      <rect x="8" y="14" width="30" height="35" rx="8" fill={ink('cream')}/>
      <rect x="12" y="20" width="22" height="14" rx="3" fill={ink('sea')}/>
      <path d="M23 20v14m-13 9h26"/><path d="M15 30l5-6m5 6 4-6" stroke="#c3faff"/>
      <circle cx="15" cy="39" r="2.6" fill={gold}/><circle cx="31" cy="39" r="2.6" fill={gold}/>
      <path d="M20 46h6" strokeWidth="4"/>
    </g>}
    {kind==='tape'&&<g transform="rotate(-10 32 31)">
      <rect x="6" y="17" width="53" height="36" rx="4" fill={ink('sea')}/>
      <rect x="5" y="13" width="53" height="37" rx="4" fill={ink('coral')}/>
      <rect x="9" y="17" width="45" height="22" rx="3" fill={ink('cream')}/>
      <path d="M13 22h23m4 0h8" stroke="#b15d54"/>
      <rect x="13" y="26" width="37" height="10" rx="5" fill="#43607b"/>
      {[19,44].map(x=><g key={x}><circle cx={x} cy="31" r="5" fill={glint}/><circle cx={x} cy="31" r="1" fill={edge}/></g>)}
      <path d="M28 31h7" stroke={mint}/>
      <path d="M14 50l4-8h28l4 8z" fill={ink('cream')}/><path d="M24 46h.1m14 0h.1" strokeWidth="3"/>
    </g>}
    {kind==='boat'&&<g>
      <path d="M29 27V9l13 4-13 4" fill={ink('coral')}/>
      <path d="M13 37v-8h10v-9h19l6 17z" fill={ink('cream')}/>
      <path d="M18 30h5v4h-5zm9-5h5v5h-5zm9 0h5v5h-5z" fill="#375b6e" strokeWidth="1.3"/>
      <path d="M6 34q26 5 52-4l-9 18-22 3-14-3z" fill={ink('coral')}/>
      <path d="M11 41q25 5 42-3" stroke={glint} strokeWidth="3.5"/>
      <path d="M5 50q6-6 13 0t13 0 13 0 13 0" stroke="#338794" strokeWidth="5"/>
      <path d="M5 49q6-6 13 0t13 0 13 0 13 0" stroke={mint}/>
      <path d="M12 55h11m12 1h12" stroke="#376b91"/>
    </g>}
    {kind==='sprout'&&<g>
      <path d="M31 39C29 26 27 17 39 8m-8 22 13-10m-13 7L17 16" stroke="#337261" strokeWidth="4"/>
      <path d="M30 24Q12 27 9 9q22-3 21 15zm4-6Q30 5 46 4q2 12-12 14zm2 12q3-18 21-15-2 18-21 15z" fill="#87bf69"/>
      <path d="M32 32q-10-16-26-7 9 15 26 7" fill="#469b7b"/>
      <path d="M15 13l9 6m26 1-10 6m-27 2 9 2" stroke="#d7f89b"/>
      <path d="M15 36h33l-5 19q-10 6-23 0z" fill={ink('coral')}/>
      <rect x="13" y="33" width="37" height="8" rx="2" fill={ink('brass')}/>
      <path d="M22 44l2 8" stroke={glint} strokeWidth="3"/><path d="M33 46h8v6h-8z" fill={glint} strokeWidth="1.5"/>
    </g>}
    {kind==='camera'&&<g>
      <rect x="11" y="14" width="10" height="7" rx="1" fill={ink('coral')}/>
      <path d="M24 19l5-8h13l4 8" fill={ink('sea')}/>
      <rect x="5" y="18" width="54" height="33" rx="6" fill={ink('cream')}/>
      <path d="M5 27h54v17H5z" fill={ink('pool')}/>
      <path d="M9 28h8v18H9z" fill={edge}/>
      <circle cx="36" cy="35" r="15" fill={ink('brass')}/>
      <circle cx="36" cy="35" r="11" fill={ink('sea')}/>
      <circle cx="36" cy="35" r="6" fill="#253960"/>
      <path d="M30 33l4-4m4 13 3-2" stroke={glint} strokeWidth="2.6"/>
      <path d="M50 23h4" strokeWidth="3"/>
    </g>}
  </svg>
}
