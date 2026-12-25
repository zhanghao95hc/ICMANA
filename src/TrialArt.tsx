import { useId } from 'react'
import type { Lead } from './model.ts'

// Vector keepsakes share the palette of the copper traces in the workshop.
// Every copy has local gradient IDs so a page of six samples can be printed.
export function TrialArt({person:p}:{person:Lead}){
  const uid=useId()
  const color=(key:string)=>'url(#'+uid+key+')'
  const ink='#182a42',gleam='#fffce6',edge='#192738'
  const hues={
    milk:['#fffcda','#f1d0a0','#cb8260'],steel:['#d5eeee','#789baf','#3d536c'],
    glass:['#9bf6ff','#7abade','#565282'],navy:['#4f718e','#244566','#12263e'],
    teal:['#a3fff0','#35baa7','#306182'],coral:['#ffce88','#ec8259','#9e4e55'],
    gold:['#fff6b0','#ffc760','#b55f39'],light:['#ffffdd','#ffe17e','#ff9850']
  }
  const bolt=(x:number,y:number)=><g key={x+','+y} transform={'translate('+x+' '+y+')'} strokeWidth="1">
    <circle r="2.1" fill={color('steel')}/><path d="M-1.4 1L1.4-1" stroke={ink}/>
  </g>
  return <svg viewBox="0 0 176 132" aria-hidden="true" className={'trial-art trial-'+p} fill="none" stroke={ink} strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
    <defs>
      {Object.entries(hues).map(([name,colors])=><linearGradient key={name} id={uid+name} x1=".12" y1=".04" x2=".56" y2="1">
        {colors.map((c,i)=><stop key={c} stopColor={c} offset={i*.5}/>)}
      </linearGradient>)}
      <radialGradient id={uid+'jewel'} cx=".34" cy=".25" r=".8">
        <stop stopColor="#f5ffff"/><stop offset=".3" stopColor="#a1f6ed"/><stop offset=".68" stopColor="#63bdda"/><stop offset=".89" stopColor="#597fb1"/><stop offset="1" stopColor="#57528f"/>
      </radialGradient>
      <radialGradient id={uid+'lamp'}>
        <stop stopColor="#ffed9a" stopOpacity=".85"/><stop offset="1" stopColor="#ffcc56" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="90" cy="113" rx="66" ry="10" fill="#0b2139" stroke="none" opacity=".23"/>
    {p==='shen'&&<g>
      <path d="M136 93C160 92 176 80 158 65S161 23 136 26L124 29" stroke={edge} strokeWidth="5"/>
      <path d="M143 91Q169 88 160 69M155 55Q161 23 138 25" stroke="#97b5b4" strokeWidth="1.2"/>
      <path d="M128 32H110v-8h18z" fill={color('gold')}/><rect x="122" y="21" width="14" height="14" rx="3" fill={color('teal')}/>
      <rect x="27" y="55" width="119" height="57" rx="12" fill={color('navy')}/>
      <rect x="24" y="49" width="120" height="57" rx="12" fill={color('milk')}/>
      <rect x="31" y="57" width="88" height="39" rx="6" fill={color('navy')}/>
      <path d="M37 71h76m-76 9h76" stroke="#95bdca" strokeWidth="1" opacity=".38"/>
      {[0,1,2].map(i=><g key={i} className={'trial-flash flash-'+i}>
        <rect x={38+26*i} y={78-i*7} width="21" height={12+i*7} rx="3" fill={color('light')} stroke="#ffd58b" strokeWidth="1.2"/>
        <circle cx={48+26*i} cy={84-i*3} r={17+i*3} stroke="none" fill={color('lamp')}/>
        <path d={'M'+(42+26*i)+' '+(81-i*7)+'h13'} stroke={gleam} strokeWidth="1.8"/>
      </g>)}
      <circle cx="131" cy="70" r="7" fill={color('coral')}/><path d="M131 65v4" stroke={gleam}/>
      <path d="M126 85h10m-10 4h10m-10 4h10" strokeWidth="1.6"/>
      <path d="M28 60Q30 52 38 52h88" stroke={gleam}/>
      <path d="M26 32h9l4-5 5 9 6-18 6 24 5-12 5 4 6-11 5 9h16" stroke="#f09c62" strokeWidth="2.8"/>
    </g>}
    {p==='xia'&&<g>
      <path d="M36 86C-9 54 42 11 62 32S82 66 95 33C111-3 173 24 144 72" strokeWidth="8" stroke={edge}/>
      <path d="M36 86C-9 54 42 11 62 32S82 66 95 33C111-3 173 24 144 72" strokeWidth="4" stroke="#7adfd4" strokeDasharray="7 3"/>
      <path d="M24 89v9c5 26 124 28 129-2v-9" fill={color('navy')}/>
      <ellipse cx="88" cy="88" rx="65" ry="21" fill={color('steel')}/>
      <path d="M38 79l6-25h88l7 25c0 19-96 21-101 0Z" fill={color('coral')}/>
      <ellipse cx="88" cy="54" rx="44" ry="15" fill={color('coral')}/>
      <path d="M51 54C59 42 115 42 124 52" stroke={gleam} strokeWidth="3"/>
      <path d="M84 45l-7 11h12l-2 6 15-12H90l3-5" fill={gleam} stroke="none"/>
      <rect x="64" y="93" width="48" height="21" rx="3" fill={ink}/>
      <g stroke="#a2ffdd" strokeWidth="1.9" className="trial-flash"><path d="M72 98h6v10h-6zM87 98h6v10h-6zM98 98h6l-6 10m-16-1v1"/></g>
      {bolt(43,93)}{bolt(134,93)}
    </g>}
    {p==='xu'&&<g transform="rotate(-7 88 66)">
      <rect x="22" y="32" width="132" height="81" rx="8" fill={color('coral')}/>
      <rect x="20" y="24" width="132" height="81" rx="8" fill={color('milk')}/>
      <rect x="24" y="28" width="122" height="70" rx="6" fill="#bb684b" stroke="none"/>
      <rect x="26" y="29" width="119" height="66" rx="5" fill={color('teal')}/>
      <g className="trial-record">
        <circle cx="68" cy="62" r="35" fill={color('navy')}/>
        {[29,25,19].map(r=><circle key={r} cx="68" cy="62" r={r} stroke="#83a2b3" strokeOpacity=".65" strokeWidth=".9"/>)}
        <path d="M68 62l-32-5 6-13zm0 0 29 11-9 14z" stroke="none" fill="#fff" opacity=".24"/>
        <circle cx="68" cy="62" r="13" fill={color('coral')}/><circle cx="68" cy="62" r="3" fill={gleam}/>
      </g>
      <circle cx="124" cy="42" r="8" fill={color('steel')}/>
      <path d="M124 43l-9 23-28 8" strokeWidth="7"/><path d="M124 43l-9 23-28 8" stroke={gleam} strokeWidth="3"/>
      <path d="M82 72l10-3 3 8-11 3z" fill={color('navy')}/>
      <circle cx="128" cy="71" r="3.6" fill={color('gold')}/>
      <path d="M114 86h28l-4-6q-1-8-10-8t-10 8Z" fill={color('gold')}/>
      <circle cx="128" cy="90" r="2.6" fill={color('milk')}/>
    </g>}
    {p==='lin'&&<g>
      <path d="M59 115l-6-6 30-14h40l11 8-15 14Z" fill={color('navy')}/>
      <path d="M70 106L87 97h37" stroke={gleam} strokeWidth="1.8"/>
      <path d="M88 107V66" strokeWidth="12"/><path d="M88 107V66" stroke={color('milk')} strokeWidth="7"/>
      <path d="M87 91C66 76 53 61 22 58q-10-12 7-19 3-16 16-11 10-19 23-6l17 26 7-24q9-19 24-7 13-2 15 10 21-3 18 15 15 0 8 16Q117 68 87 91Z" fill={color('gold')}/>
      <path d="M88 90 55 36M88 90l25-62M88 90l42-54M88 90l57-41M88 90 36 47" stroke="#91554e" strokeWidth="1.2"/>
      <path d="M88 89 73 61 53 57 36 47M88 89l12-30 22-1 23-9M100 59l13-31M122 58l8-22M73 61 55 36" stroke={gleam} strokeWidth="3"/>
      {[[55,36],[36,47],[73,61],[100,59],[113,28],[122,58],[130,36],[145,49]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4" strokeWidth="1.7" fill={i%3?'#45bab8':gleam} className={i%3?'':'trial-flash'}/>)}
      <circle cx="88" cy="89" r="6" fill={color('coral')}/>
    </g>}
    {p==='chi'&&<g>
      <path d="M32 88v10c2 25 112 27 114-1V85" fill={color('navy')}/>
      <ellipse cx="89" cy="86" rx="57" ry="20" fill={color('gold')}/>
      <ellipse cx="89" cy="85" rx="48" ry="16" fill={color('navy')}/>
      <path d="M46 82C39 59 53 20 86 16c29-4 55 39 46 64-8 23-81 22-86 2Z" fill={color('jewel')}/>
      <path d="M53 63q8-34 31-38M94 26l7 3" stroke={gleam} strokeWidth="5" opacity=".88"/>
      <path d="M52 75Q65 47 105 56t0 29Q65 96 52 75Z" stroke="#b2fff5" strokeWidth="3" className="trial-flash"/>
      <circle cx="107" cy="53" r="12" fill="#94dfea" stroke="#44899f"/><path d="M99 51q1-7 9-6" stroke={gleam} strokeWidth="3.4"/>
      <circle cx="111" cy="58" r="3" fill={gleam} stroke="none"/>
      <circle cx="77" cy="69" r="5" stroke="#5d9eb4" fill={gleam}/>
      <path d="M124 18v20m-10-10h20M30 46v13m-7-6h14" stroke="#ffda93" strokeWidth="2.8"/>
      <path d="M66 108q19 4 45 0" stroke="#a3fff0" strokeWidth="2.4"/>
    </g>}
    {p==='tao'&&<g transform="rotate(4 88 66)">
      <path d="M38 51v44q0 17 13 17h82q11 0 11-10V47z" fill={color('coral')}/>
      <rect x="32" y="43" width="106" height="61" rx="5" fill={color('navy')}/>
      <path d="M33 48l4-10 103-6 1 16z" fill={color('milk')}/>
      <path d="M33 39 27 25l98-17 4 15Z" fill={color('milk')}/>
      <path d="M38 24l13-2 12 12-13 2zm29-5 13-2 12 12-13 2zm29-5 13-2 12 12-13 2zM58 38l-9 10H36l9-10zm29-2L77 48H64l10-12zm29-2-9 14H94l9-14z" fill={ink} strokeWidth="1"/>
      <path d="M31 34h12l12 18H31Z" fill={color('steel')}/>{bolt(37,40)}
      <rect x="39" y="59" width="91" height="23" rx="4" fill={edge}/>
      {Array.from({length:10},(_,i)=><rect key={i} x={44+i*8.4} y="64" width="6" height="13" rx="2" stroke="none" fill={i<8?color('light'):'#7694a7'} className={i>5?'trial-flash flash-'+(i%3):''}/>)}
      <path d="M45 92h42m10 0h10" stroke="#c5eee9" strokeWidth="2.6"/>
      <circle cx="122" cy="92" r="5" fill={color('coral')}/>
    </g>}
  </svg>
}
