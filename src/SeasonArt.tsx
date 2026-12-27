import {useId} from 'react'
import {isSeason,seasonName} from './seasons.ts'
import type {Season} from './seasons.ts'
import type {Dress} from './wardrobe.ts'
import {css} from './ui.tsx'

// A wafer in a copper locket. Keep the rim legible even at icon size.
export function Locket(){
  const tone=useId()
  return <svg aria-hidden="true" className="locket" viewBox="0 0 32 32" fill="none">
    <defs><linearGradient id={tone} x2=".45" y2="1">
      <stop stopColor="#fffce0"/><stop offset=".41" stopColor="#ffd487"/>
      <stop offset=".65" stopColor="#e69049"/><stop offset="1" stopColor="#ffc779"/>
    </linearGradient></defs>
    <circle cx="16" cy="17" r="14" fill="#8b411e"/>
    <circle cx="16" cy="15" r="14" fill={'url(#'+tone+')'}/>
    <circle cx="16" cy="15" r="11" fill="#a44f2c" stroke="#fff2bd" strokeWidth=".8"/>
    <path d="M6 11H26M6 19H26M12 5V25M20 5V25" stroke="#efac60" strokeWidth=".8"/>
    <path d="M16 23 8 15.3C3.7 9.8 11 5.9 15 10.2L16 11.3 17 10.2C21 5.9 28.3 9.8 24 15.3Z" fill={'url(#'+tone+')'} stroke="#9e5123" strokeWidth="1.1"/>
    <path d="m20 6 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#fffde4"/>
  </svg>
}
export const balanceText=(n:number)=>n<1000000?n.toLocaleString('en-US'):(n>=1e8?(n/1e8).toFixed(1)+'亿':Math.floor(n/1e4)+'万')

export function SeasonMark({season:s}:{season:Season}){
  return <svg className="season-mark" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
    {s==='spring'?<>
      {Array.from({length:5},(_,i)=><path key={i} d="M20 20 Q8 11 16 4 L20 6 L24 4 Q32 11 20 20Z" transform={'rotate('+72*i+' 20 20)'} fill="currentColor" fillOpacity=".12"/>)}
      <circle cx="20" cy="20" r="2.6" fill="currentColor"/>
    </>:s==='summer'?<>
      <path d="M10 21a10 10 0 0 1 20 0M20 3v3M9 7l2 3M31 7l-2 3M4 15l2 1M36 15l-2 1"/>
      {[0,6,12].map(y=><path key={y} transform={'translate(0 '+y+')'} d="M4 22q4-4 8 0t8 0 8 0 8 0"/>)}
    </>:s==='autumn'?<>
      <path d="M20 36V9m0 21-12 2 2-5-7-7 6 1 1-5 5 4-1-12 3 2 3-7 3 7 3-2-1 12 5-4 1 5 6-1-7 7 2 5-12-2ZM13 23l7 5 7-5" fill="currentColor" fillOpacity=".12"/>
    </>:Array.from({length:6},(_,i)=><path key={i} d="M20 3v17m-5-14 5 5 5-5m-9 7 4 2 4-2" transform={'rotate('+60*i+' 20 20)'}/> )}
  </svg>
}

export function SeasonsStamp({season}:{season:Season}){
  return <span className="season-stamp"><SeasonMark season={season}/>{seasonName[season]}</span>
}

export function SeasonLight({look}:{look:Dress}){
  if(!isSeason(look))return null
  return <div className={'season-light drift-'+look} aria-hidden="true">
    {Array.from({length:18},(_,i)=><i key={i} style={css({
      '--start':(i*37)%107-4+'%', '--travel':(i%2===0?-1:1)*(3+(i*13)%12)+'vw',
      '--size':.32+((i*19)%8)*.12+'em','--time':11+i%6*2+'s','--delay':-i*3.67+'s'
    })}>{look==='autumn'&&<SeasonMark season={look}/>}</i>)}
  </div>
}
