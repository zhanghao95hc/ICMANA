import {memo,useId} from 'react'
import type {Motion} from './mascot.ts'

// A 200-unit paper rig. All joints have local pivots, including the LED,
// wrists and feet. The smaller HUD mark crops to the same chip package.
const rim='#10283f'
const star='M0-10 Q1-1 9 0 Q1 1 0 10 Q-1 1-9 0 Q-1-1 0-10'
const heart='M0 9C-4 6-13 0-11-6C-9-12-3-11 0-7C3-11 9-12 11-6C13 0 4 6 0 9Z'
type Paint=(id:string)=>string

function Paints({base}:{base:string}){
  return <defs>
    <linearGradient id={base+'shell'} x1="28%" y1="0%" x2="66%" y2="100%">
      <stop stopColor="#ffffed"/><stop offset=".4" stopColor="#ecfffa"/><stop offset=".73" stopColor="#bceee9"/><stop offset="1" stopColor="#73b7c8"/>
    </linearGradient>
    <linearGradient id={base+'mint'} x2=".28" y2="1">
      <stop stopColor="#b8ffec"/><stop offset=".4" stopColor="#54e3c6"/><stop offset=".78" stopColor="#22aca8"/><stop offset="1" stopColor="#127185"/>
    </linearGradient>
    <linearGradient id={base+'amber'} x2=".32" y2="1">
      <stop stopColor="#ffe7a0"/><stop offset=".4" stopColor="#ffb253"/><stop offset="1" stopColor="#e55c43"/>
    </linearGradient>
    <linearGradient id={base+'glass'} x2=".25" y2="1">
      <stop stopColor="#24506c"/><stop offset=".53" stopColor="#11263f"/><stop offset="1" stopColor="#143957"/>
    </linearGradient>
    <linearGradient id={base+'iris'} x2="0" y2="1">
      <stop stopColor="#f4fff5"/><stop offset=".57" stopColor="#9affeb"/><stop offset="1" stopColor="#41dddc"/>
    </linearGradient>
    <radialGradient id={base+'bulb'} cx=".32" cy=".23" r=".82">
      <stop stopColor="#fffbd9"/><stop offset=".38" stopColor="#ffd066"/><stop offset="1" stopColor="#ff8152"/>
    </radialGradient>
  </defs>
}

function Face({pose,fill}:{pose:Motion,fill:Paint}){
  const watch=pose==='alert'
  const smile=pose==='cheer'||pose==='heart'
  const talking=pose==='teach'||pose==='point'||pose==='wave'
  const color=watch?'#ffcd79':fill('iris')
  const look=pose==='point'?5:pose==='think'?-3:0
  return <>
    <path d="M66 45Q100 41 134 45C146 46 152 55 152 75C152 97 146 104 129 106Q100 109 71 106C53 105 46 98 46 76Q46 47 66 45Z"
      fill={fill('glass')} stroke="#0b1f36" strokeWidth="4.4"/>
    <path d="M54 66Q55 50 71 50L98 48L78 67L53 79Z" fill="#bff9ff" opacity=".095"/>
    <path d="M59 51Q69 46 109 47M126 104Q144 104 147 92" fill="none" stroke="#9cece9" strokeOpacity=".36" strokeWidth="1.6"/>
    <g transform={'translate('+look+' '+(pose==='think'?-4:0)+')'}>
      {[-1,1].map(side=>{
        const wink=side===1&&(pose==='wave'||pose==='nod')
        const x=100+side*23
        return <g key={side} transform={'translate('+x+' 73)'}>
          <ellipse cy="15" cx={side*8} rx={smile?9:7} ry="3.6" fill="#ff8b86" opacity={smile ? .99 : .78}/>
          <g className="xin-eyelid">
            {smile||wink?
              <path d={wink?'M-8 3 Q-3-4 7-4':'M-8 3Q0-11 8 3'} stroke="#a2ffed" fill="none" strokeWidth="5.4"/>:
              <>
                <rect x="-8.8" y="-13" width="17.6" height="26.5" rx="9" fill="#6ffbe2" opacity=".13"/>
                <rect x="-6.75" y="-10.8" width="13.5" height="21.6" rx="7" fill={color}/>
                <ellipse cx="-1.8" cy="-6" rx="3.1" ry="2.65" fill="white"/>
                <path d="M-2 7Q0 8 3 6" fill="none" stroke="white" strokeWidth="1.5" opacity=".53"/>
              </>}
          </g>
          {watch&&<path d={side<0?'M-8-13Q0-13 5-18':'M8-13Q0-13-5-18'} fill="none" stroke="#ffcb88" strokeWidth="3.2"/>}
          {pose==='think'&&<path d={side<0?'M-6-14L5-14':'M-5-12L5-15'} fill="none" stroke="#a1f9e8" strokeWidth="2.2"/>}
        </g>
      })}
      <g transform="translate(100 86)">
        {talking||pose==='cheer'?<g className={talking?'xin-talk':''}>
          <path d="M-8-2Q0 0 8-2Q7 8 0 8Q-7 8-8-2Z" stroke="#071c34" strokeWidth="2" fill="#ce4b56"/>
          <path d="M-5 4Q0 0 5 4Q0 11-5 4Z" fill="#ffb899"/>
          <path d="M-7-2Q0 1 7-2" stroke="#ffe7d6" strokeWidth="1.6" fill="none"/>
        </g>:watch?<ellipse cy="1" rx="4.5" ry="5.5" fill="#ffd59a"/>:
          <path d={pose==='think'?'M-4 1H3':'M-6-2Q0 5 6-2'} fill="none" stroke="#cefff1" strokeWidth="3.4"/>}
      </g>
    </g>
  </>
}

function Package({pose,fill}:{pose:Motion,fill:Paint}){
  return <g className="xin-head">
    <g className="xin-aerial">
      <path d="M117 36L128 17H140" stroke={rim} strokeWidth="8" fill="none"/>
      <path d="M117 36L128 17H140" stroke="#97ded4" strokeWidth="3.4" fill="none"/>
      <circle cx="141" cy="17" r="14" className="xin-light" fill="#ffbd67" opacity=".25"/>
      <circle cx="141" cy="17" r="10.3" stroke={rim} strokeWidth="3.6" fill={fill('bulb')}/>
      <circle cx="138" cy="14" r="3.1" fill="#fffde1"/>
    </g>
    {[-1,1].map(side=><g key={side} transform={'translate(98 0) scale('+side+' 1)'}>
      {[56,72,88].map(y=><rect key={y} x="58" y={y} width="18" height="9.5" rx="3" stroke={rim} strokeWidth="3.4" fill={fill('amber')}/>)}
      <rect x="49" y="49" width="18.5" height="53" rx="9" fill={fill('mint')} stroke={rim} strokeWidth="4"/>
      <path d="M63 61V72" stroke="#d6fff8" strokeWidth="2.8"/>
    </g>)}
    <path d="M37 66C37 42 51 32 70 30Q99 27 127 30C149 32 159 44 159 65V84Q159 114 132 117Q103 121 65 117Q37 114 37 85Z"
      fill={fill('shell')} stroke={rim} strokeWidth="4.3"/>
    <path d="M41 88Q47 108 71 110Q106 114 136 109Q149 107 154 94Q150 113 129 115Q99 119 65 115Q45 113 41 88Z" fill="#61b5be"/>
    <path d="M45 57Q48 37 72 35L108 33" fill="none" stroke="white" strokeWidth="4"/>
    <path d="M54 38L61 44L73 41L66 33Z" fill={fill('amber')}/>
    <path d="M78 31L85 39H104L111 31" fill={fill('mint')} stroke="#249995" strokeWidth="1.35"/>
    <circle cx="95" cy="34.8" r="2.25" fill="#edfffa"/>
    <path d="M131 35Q144 36 150 47" stroke="#64c6c3" strokeWidth="2.15" fill="none"/>
    <Face pose={pose} fill={fill}/>
  </g>
}

type Wrist=[number,number,number]
const rest:[Wrist,Wrist]=[[53,149,19],[144,147,-15]]
const hands:Record<Motion,[Wrist,Wrist]>={
  idle:rest, wave:[[53,145,26],[168,100,18]], point:[[62,146,5],[157,127,-6]],
  teach:[[56,146,10],[149,131,6]], think:[[70,148,8],[114,117,-21]],
  nod:[[54,145,18],[151,123,7]], alert:[[51,145,13],[149,123,-14]],
  cheer:[[27,97,-27],[170,97,25]], heart:[[75,144,-38],[124,144,38]]
}

function Glove({pose,fill,side}:{pose:Motion,fill:Paint,side:number}){
  const raise=pose==='cheer'||side===1&&(pose==='wave'||pose==='alert')
  const thumb=side===1&&pose==='nod'
  const point=side===1&&pose==='point'
  const outline=raise?
    'M-10 10Q-18 3-17-5Q-15-10-10-5L-10-14Q-9-21-4-17Q-1-24 4-17Q11-20 11-12Q17-13 15-2L13 6Q10 13 1 13Z':
    point?'M-10-9L-5-15Q0-17 3-12L5-9H19Q28-9 26-3Q25 1 20 1H11Q12 5 9 7Q8 13 1 13L-10 11Q-16 2-10-9Z':
    thumb?'M-13-4Q-6-6-4-16Q-2-26 5-21Q9-17 5-9H12Q20-8 16-1Q19 3 14 7Q15 14 7 14H-10Q-18 8-13-4Z':
    'M-12 4Q-14-7-6-11Q3-15 10-9Q16-4 11 6Q8 14-2 13Q-9 13-12 4Z'
  return <>
    <path d={outline} stroke={rim} strokeWidth="3.4" fill={fill('shell')}/>
    <path d={raise?'M-10-4Q-4-2-5 4M-4-16V-10M4-16V-11M11-11V-7':
      thumb?'M9-2H15M8 5H13M-8-2V8':point?'M4 2H10M3 7H8':'M-11-1Q-3-3-4 5M2 8L5 7'}
      stroke="#67afb5" strokeWidth="2" fill="none"/>
    {raise&&<circle cx="3" cy="1" r="4.5" fill={fill('mint')}/>}
  </>
}

function Arm({pose,fill,side}:{pose:Motion,fill:Paint,side:number}){
  const [x,y,angle]=hands[pose][side<0?0:1]
  const sx=99+side*24
  const curve=pose==='heart'||pose==='think'?19:pose==='point'&&side===1?2:8
  const wire='M'+sx+' 130 Q'+((sx+x)/2+side*10)+' '+((y+130)/2+curve)+' '+x+' '+y
  return <g transform={'translate('+sx+' 130)'}>
    <g className={side===1?'xin-arm-r':'xin-arm-l'}>
      <g transform={'translate('+-sx+' -130)'}>
        <path d={wire} stroke={rim} strokeWidth="18" fill="none"/>
        <path d={wire} stroke={fill('mint')} strokeWidth="10" fill="none"/>
        <g transform={'translate('+x+' '+y+') rotate('+angle+')'}>
          <g className={side===1?'xin-hand-r':'xin-hand-l'}>
            {pose==='teach'&&side===1&&<g transform="rotate(29)">
              <path stroke={rim} strokeWidth="9" d="M0 14V-42"/>
              <path stroke="#ffc078" strokeWidth="4" d="M0 12V-40"/>
              <path d={star} transform="translate(0 -44)" fill="#fff097" stroke="#faab48" strokeWidth="1.5"/>
            </g>}
            <g transform={'scale('+side+' 1)'}><Glove pose={pose} side={side} fill={fill}/></g>
          </g>
        </g>
      </g>
    </g>
  </g>
}

function Chassis({fill}:{fill:Paint}){
  return <>
    {[-1,1].map(side=><g key={side} transform={'translate('+(98+side*14)+' 155) scale('+side+' 1)'}>
      <g className={side===1?'xin-boot-r':'xin-boot-l'}>
        <path d="M-9-3H9L10 13H-8Z" stroke={rim} strokeWidth="3.8" fill="#427084"/>
        <path d="M-9 8Q0 3 11 6Q23 11 17 20Q12 25-7 20Q-13 17-9 8Z" stroke={rim} strokeWidth="3.7" fill={fill('shell')}/>
        <path d="M-9 14Q3 18 17 15Q19 23 2 21Q-11 20-9 14" fill={fill('mint')} stroke={rim} strokeWidth="2"/>
      </g>
    </g>)}
    <g transform="translate(79 117)">
      <g className="xin-tails">
        <path d="M6-4C-12 8-30-4-49 12L-38 14L-41 23Q-26 17-17 21Q-1 24 8 9Z" stroke={rim} strokeWidth="3.4" fill={fill('amber')}/>
        <path d="M-33 7L-30 18" stroke="#fff1ac" strokeWidth="3.4"/>
      </g>
    </g>
    <path d="M72 123Q77 110 99 110Q126 110 129 140Q131 162 109 164H87Q62 162 68 138Z" stroke={rim} strokeWidth="4" fill={fill('mint')}/>
    <path d="M78 126H120L117 147Q113 159 99 158Q81 159 80 144Z" fill={fill('shell')} stroke="#207786" strokeWidth="2"/>
    <path d="M66 112Q99 117 128 110L127 120Q108 128 92 126Q72 126 66 120Z" fill={fill('amber')} stroke={rim} strokeWidth="3.2"/>
    <path d="M75 117Q95 122 117 117" stroke="#ffe69c" strokeWidth="2.5" fill="none"/>
    <g transform="translate(100 141)">
      <rect x="-10.5" y="-10.5" width="21" height="21" rx="6" fill="#12334d" stroke="#569aa3" strokeWidth="1.9"/>
      <path d="M-13 0H-7L-4-4L0 5L4-3L6 0H13" fill="none" stroke="#8fffe1" strokeWidth="2.6"/>
    </g>
  </>
}

function Effects({pose,fill}:{pose:Motion,fill:Paint}){
  if(pose==='alert')return <g transform="translate(34 31)">
    <g className="xin-badge">
      <path d="M-5-15Q0-23 5-15L18 8Q22 16 13 16H-14Q-22 16-18 8Z" fill={fill('amber')} stroke={rim} strokeWidth="3.6"/>
      <path d="M0-7V2M0 9V9.1" stroke={rim} strokeWidth="4.8"/>
    </g>
  </g>
  if(pose==='nod')return <g transform="translate(163 41)">
    <g className="xin-badge">
      <circle r="17.5" fill={fill('mint')} stroke={rim} strokeWidth="3.8"/>
      <path className="xin-check" d="M-9-1L-3 6L10-7" stroke={rim} strokeWidth="4.5" fill="none"/>
    </g>
  </g>
  if(pose==='wave')return <g className="xin-hello" fill="none" stroke="#ffd17d" strokeWidth="4">
    <path d="M153 69Q160 60 170 60M182 62Q191 65 193 75"/>
  </g>
  if(pose==='point')return <g className="xin-signal" fill="none" stroke="#acffe6" strokeWidth="3.2">
    <path d="M174 104L184 98M178 113L192 110M179 123L188 125"/>
  </g>
  if(pose==='teach')return <g transform="translate(67 137) rotate(8)">
    <g className="xin-board">
      <rect x="-32" y="-19" rx="6" width="64" height="40" fill="#0f455d" stroke="#99ffea" strokeWidth="2.8"/>
      <path d="M-22-12V14H24M-20-4H22M-20 5H22M-12-12V13M0-12V13M12-12V13" fill="none" stroke="#5bb4b8" strokeWidth="1.6" opacity=".6"/>
      <path d="M-20 7L-11-3L-2 2L10-8H21" className="xin-plot" stroke="#ffe49e" strokeWidth="3" fill="none"/>
      <circle cx="21" cy="-8" r="3.5" fill="#fff7c5"/>
    </g>
  </g>
  if(pose==='think')return <g>
    {[0,1,2].map((i)=><circle key={i} className={'xin-dot xin-dot'+i} cx={25+i*15} cy={32-i*7} r={3+i*1.5} fill={i===2?'#ffcc70':'#affbe2'} stroke={rim} strokeWidth="2"/>)}
  </g>
  if(pose==='heart')return <g transform="translate(99 132)">
    <g className="xin-love">
      <path d={heart} transform="scale(1.96)" stroke="#782e50" strokeWidth="1.6" fill="#ff7383"/>
      <path d="M-14-10Q-12-16-7-13" fill="none" stroke="#ffe3dd" strokeWidth="3.6"/>
    </g>
    <g className="xin-hearts">
      <path d={heart} transform="translate(-63 -100) rotate(-23) scale(.86)" fill="#ff9da2"/>
      <path d={heart} transform="translate(67 -89) rotate(14) scale(.62)" fill="#ffbdaf"/>
    </g>
  </g>
  if(pose==='cheer')return <>
    {[[31,32,1],[171,42,1.1],[53,19,.57],[182,64,.49],[37,151,.72],[156,148,.76]].map(([x,y,s],i)=>
      <g key={i} transform={'translate('+x+' '+y+') scale('+s+')'}>
        <path d={star} className={'xin-star xin-star'+(i%3)} fill={i%3===2?'#b5fff1':'#ffe080'} stroke="#fff6bb" strokeWidth="1.7"/>
      </g>)}
  </>
  return null
}

export const XiaoXin=memo(function XiaoXin({pose='idle',head=false}:{pose?:Motion,head?:boolean}){
  const base='xx'+useId()
  const fill:Paint=id=>'url(#'+base+id+')'
  return <svg aria-hidden="true" focusable="false" className={'coach-chip xin'+(head?' xin-mini':'')} data-motion={pose}
    viewBox={head?'18 1 160 131':'0 0 200 200'} fill="none" strokeLinejoin="round" strokeLinecap="round">
    <Paints base={base}/>
    {!head&&<ellipse cx="98" cy="188" rx="37" ry="5.4" className="xin-shadow" fill="#78f7e8" opacity=".27"/>}
    <g className="xin-drift">
      <g className="xin-gesture">
        {!head&&<Chassis fill={fill}/>}
        <Package fill={fill} pose={pose}/>
        {!head&&<>
          <Arm pose={pose} fill={fill} side={-1}/>
          <Arm pose={pose} fill={fill} side={1}/>
          <Effects pose={pose} fill={fill}/>
        </>}
      </g>
    </g>
  </svg>
})
