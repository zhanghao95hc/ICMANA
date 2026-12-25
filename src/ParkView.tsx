import { useId } from 'react'
import { campuses, count } from './venture.ts'
import type { Campus, Site } from './venture.ts'
import { departments, deptIds } from './venture.ts'

const skies={
  bay:    ['#315e88','#e79474','#edcbb0','#6b9ec6'],
  river:  ['#273c64','#7377ad','#d6b6df','#7d86c9'],
  reef:   ['#23445e','#568896','#c0dfce','#5da598'],
  island: ['#5b425e','#d1776a','#ffd3a1','#d69170']
} as const
const range=(n:number)=>Array.from({length:n},(_,i)=>i)
const town=range(25).map(i=>({x:i*24,h:26+(i*7+3)%9*6,w:18+i%4*6}))
const trees=[[91,177],[119,188],[145,198],[332,210],[357,198],[382,186],[410,174]]
// This is a live isometric massing diagram. The four lit facade colours are
// the actual seats for each level, in the same order as the hiring controls.
export function ParkView({site,park,seats}:{site:Site,park:Campus,seats:number}){
  const uid=useId()
  const [top,haze,light,blue]=skies[site]
  const shared=seats-park.floors*campuses[site].seats
  const levels=park.floors+Number(shared>0)
  const height=Math.min(7,levels),start=levels-height
  const scale=height>4?.82:1
  const rose=count(park.crew)
  function lamp(n:number){
    let offset=n
    for(const k of deptIds){
      if(offset<park.crew[k])return departments[k].color
      offset-=park.crew[k]
    }
    return '#273855'
  }
  return <figure className="v-park">
    <svg viewBox="0 0 500 254" role="img" aria-label={campuses[site].place+'，'+park.floors+' 个租赁楼层，已用 '+rose+' 个工位'}>
      <defs>
        <linearGradient id={uid+'sky'} x1="0" x2="0" y1="0" y2="1"><stop stopColor={top}/><stop offset=".47" stopColor={haze}/><stop offset=".66" stopColor={light}/><stop offset="1" stopColor={blue}/></linearGradient>
        <linearGradient id={uid+'ground'} x1="0" x2="0" y1="0" y2="1"><stop stopColor={blue}/><stop offset="1" stopColor="#132940"/></linearGradient>
        <radialGradient id={uid+'sun'}><stop stopColor={light} stopOpacity=".95"/><stop offset="1" stopColor={light} stopOpacity="0"/></radialGradient>
        <pattern id={uid+'city'} width="7" height="9" patternUnits="userSpaceOnUse"><rect x="2" y="3" width="2.5" height="4" fill="#ffe1ad"/></pattern>
      </defs>
      <rect width="500" height="254" fill={'url(#'+uid+'sky)'}/>
      <circle cx="411" cy="87" r="78" fill={'url(#'+uid+'sun)'}/>
      <circle cx="411" cy="87" r="17" fill="#ffedd0"/>
      {range(12).map(i=><path key={i} d={'M'+(i*37-30)+' '+(21+(i*23)%56)+'h'+(i%4*27+42)} stroke={light} opacity=".24" strokeWidth={i%3+1}/>)}
      {town.map(({x,h,w},i)=><g key={x} opacity={.42+i%3*.13}>
        <rect x={x} width={w} y={144-h} height={h} fill={i%2?'#354964':'#283959'}/>
        <rect x={x+2} width={w-5} y={147-h} height={h-3} fill={'url(#'+uid+'city)'} opacity={i%3?.36:.15}/>
        {i%3===1&&<path d={'M'+(x+10)+' '+(144-h)+'v-20'} stroke="#273d57"/>}
      </g>)}
      <rect y="142" width="500" height="112" fill={'url(#'+uid+'ground)'}/>
      {range(30).map(i=><rect key={i} y={146+i*3} x={365+(i*49)%72} width={19+i%4*15} height="2" fill={light} opacity={.45-i*.012}/>)}
      <path d="M0 169L69 142L276 226L362 189L500 237V254H0Z" fill="#263750" opacity=".84"/>
      <path d="M0 186L125 236L198 207M385 159L500 205" stroke="#8ba3b4" strokeWidth="4" fill="none" opacity=".52"/>
      <g transform={'translate(248 229) scale('+scale+')'}>
        <path d="M-175 -44L0 25L181 -48V-57L-175 -54Z" fill="#13263a"/>
        <path d="M-175 -54L0 -126L181 -56L0 15Z" fill="#7f96a0" stroke={light} strokeWidth="2"/>
        <path d="M-153 -53L1 -116L162 -55L0 6Z" fill="#536f7b" stroke="#384e66" strokeWidth="2"/>
        <path d="M-112 -53L10 -90L134 -48L4 0Z" fill="#1b3447" opacity=".52"/>
        {range(height).map(i=>{
          const index=start+i, base=index===0&&shared>0
          const size=base?shared:campuses[site].seats
          const first=index===0?0:shared+(index-Number(shared>0))*campuses[site].seats
          const west=Math.ceil(size*.585)
          return <g key={index} transform={'translate(0 '+(-9-i*21)+')'}>
            <g transform="skewY(21.8)">
              <rect x="-115" y="-22" width="115" height="22" fill="#2b4157"/>
              <rect x="-115" y="-20" width="115" height="4" fill="#7096ac"/>
              {range(west).map(n=><g key={n} transform={'translate('+(-111+n*108/west)+' -15)'}>
                <rect width={108/west-3} height="12" fill={lamp(first+n)}/>
                <path d="M0 7H11M5 0V12" stroke="#2d415c" strokeOpacity=".48"/>
              </g>)}
              <rect x="-118" width="118" height="2" fill="#132235"/>
            </g>
            <g transform="skewY(-21.8)">
              <rect y="-22" width="94" height="22" fill="#182942"/>
              <rect y="-20" width="94" height="3" fill="#526582"/>
              {range(size-west).map(n=><g key={n} transform={'translate('+(5+n*84/(size-west))+' -15)'}>
                <rect width={84/(size-west)-3} height="12" fill={lamp(first+west+n)}/>
                <path d="M0 6H11M6 0V12" stroke="#1e354b" strokeOpacity=".55"/>
              </g>)}
              <rect width="97" height="2" fill="#101f32"/>
            </g>
          </g>
        })}
        {height>0?<g transform={'translate(0 '+(-height*21-8)+')'}>
          <path d="M-119 -46V-42L0 5L98 -34V-39" fill="#324357"/>
          <path d="M-119 -46L-20 -86L98 -39L0 0Z" fill="#8aa7b4" stroke={light} strokeWidth="2"/>
          <path d="M-103 -46L-20 -79L83 -39L0 -6Z" fill="#566c80" stroke="#465565" strokeWidth="2"/>
          {range(4).map(i=><g key={i} transform={'translate('+(-83+i*15)+' '+(-42+i*6)+')'}>
            <path d="M0 0l30 -12 12 4 -30 12z" fill="#1b3b58" stroke="#80b9cd"/>
            <path d="M15 -6l12 4" stroke="#67a2bf"/>
          </g>)}
          <path d="M-22 -61v-14l45 17v15z" fill="#b5c3c6"/>
          <path d="M23 -43v-15l24 -10v15z" fill="#3d586e"/>
          <path d="M-22 -75L2 -85L47 -68L23 -58Z" fill="#e6cfb8"/>
          <path d="M-10 -75l10 -4 19 7 -10 4zM16 -65l10 -4 9 4 -9 4z" fill="#51657a"/>
          <path d="M-39 -62v-27M-42 -81h9" stroke="#182836" strokeWidth="2"/>
          <circle cx="-39" cy="-90" r="2.2" fill="#ffcc95"/>
        </g>:<path d="M-118 -51L0 -5L99 -45L-20 -91Z" fill="none" stroke="#ffe5c4" strokeWidth="2" strokeDasharray="9 6"/>}
      </g>
      {trees.map(([x,y],i)=><g key={i} transform={'translate('+x+' '+y+')'}>
        <ellipse rx="11" ry="4" fill="#1a3649" opacity=".55"/><path d="M0 0V-20" stroke="#453638" strokeWidth="3"/>
        <path d="M-9 -12l2 -12 7 -8 8 5 4 16 -9 4z" fill="#326565"/><path d="M-9 -12l2 -12 7 -8 4 5 -2 13z" fill="#719886"/>
      </g>)}
    </svg>
    <figcaption>{shared>0?'共享 '+shared+' 席':'独立园区'}　/　{park.floors?'租用 '+park.floors+' 层':'尚未扩租'}{start>0?' · 俯瞰顶层':''}</figcaption>
  </figure>
}
