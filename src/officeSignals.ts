import {recollect} from './supper.ts'
import {activeCall,deal} from './relay.ts'
import {qualified} from './service.ts'
import {onDisplay,reserved,visited} from './dateTime.ts'
import {shiftCall} from './switchboard.ts'
import {sites} from './venture.ts'
import {glowScreen} from './officeScreens.ts'
import { currentTrial, designs, sampleAt, trialProgress } from './trials.ts'
import { teamAt } from './workplace.ts'
import { miniature } from './deskSamples.ts'
import { contracts, labStats, coast, leads, sequel } from './model.ts'
import type { Game, Identity } from './model.ts'
import type { Piece } from './workplace.ts'
import { allClips, objective } from './coast.ts'
import { certGoal, deliveryGoal } from './enterprise.ts'
import { connectedPage, pageAt, noteFor, unavailable, milestone } from './daybook.ts'
import { dot, gradient, halo, iso, oval, pen, pen3, poly } from './isometric.ts'
import type { Ink, Point } from './isometric.ts'
import { officeTime } from './officeTime.ts'
import { lightBase } from './officeWeather.ts'
import type { Shift } from './officeShift.ts'

const cream='#ffefbb',gold='#ffb05b',mint='#8affdb',dusk='#132d46',cyan='#71c9ed'
const ratio=(n:number,total:number)=>Math.min(1,Math.max(0,n/total))
export function shiftFor(g:Game,scene:number):Shift{
  const p=pageAt(g)
  const note=p?.town===g.company.town&&(p.decision||!unavailable(g,p))?noteFor(p):undefined
  const by=note?.by
  const lead=currentTrial(g)
  const trial=lead&&teamAt(g.company,g.company.town).includes(lead)?
    {by:lead,task:designs[lead].rounds[sampleAt(g,lead)?.first?1:0].title,booked:!!trialProgress(g)}:undefined
  const parting=p?.decision&&note?.replies[p.decision.option].parting
  const meeting=reserved(g),past=visited(g,g.week-1)
  const after=g.suppers?.find(r=>r.week===g.week-1)
  return {week:g.week,town:g.company.town,stage:milestone(g),scene,trial,
    ...(after?{after:{id:after.id,part:after.part,line:recollect(g,after)?.[3]}}:{}),...(activeCall(g)?{relay:true}:{}),
    ...(meeting?{meeting:meeting.id}:{}),...(past?{morning:past.id}:{}),
    ...(by&&note?{note:{by,sketch:note.sketch,answered:!!p?.decision,parting}}:{})}
}

export function officeSignals(g:Game,scene:number){
  const d=contracts[g.route],deadline=!g.tapeWeek&&g.week>10
  const progress=coast(g)?[ratio(g.isles.stations.length,objective(g).sites),ratio(allClips(g),objective(g).clips),ratio(g.shipped,objective(g).ship)]:
    sequel(g)?[ratio(g.company.quality,certGoal(g)),ratio(g.shipped,deliveryGoal(g)),ratio(g.orders,deliveryGoal(g))]:
    g.tapeWeek?[ratio(g.yield,d.yieldGoal),ratio(g.shipped,d.goal),ratio(g.orders,d.goal)]:
    labStats.map((k,i)=>ratio(g[k],deadline?65:d.thresholds[i]))
  const project=coast(g)?'coast':sequel(g)?'rail':g.tapeWeek?'lot':progress.every(n=>n===1)&&!deadline?'mask':'design'
  const shift=shiftFor(g,scene)
  const first=g.company.town==='bay'?pageAt(g,1):undefined
  const keepsake=first?.decision?{id:first.id,option:first.decision.option,paired:!!connectedPage(g,first)?.decision}:undefined
  const kept=leads.filter(id=>{
    const s=sampleAt(g,id)
    return s?.done&&s.path==='keep'
  })
  const rigs=g.growth?.rigs
  const job=g.growth?.history.at(-1)?.lines.find(r=>r.cell?.site===g.company.town)?.cell??
    g.growth?.history.at(-1)?.lines.find(r=>r.cell)?.cell
  const site=rigs&&(rigs[g.company.town]?g.company.town:job&&rigs[job.site]?job.site:sites.find(s=>rigs[s]))
  const rig=site&&rigs?.[site]
  const consoleView=site&&rig?{site,tool:rig.tool,call:!g.growth?.onCall&&!!shiftCall(g),active:site===job?.site&&job?.tool===rig.tool}:undefined
  const accepted=g.products?.map(qualified)??[]
  // A licensed design at the week-13 handover is not a tape-out.
  const prototype=g.tapeWeek>0&&g.tapeWeek<=10
  const call=activeCall(g)
  const testLights:number|'rent'|undefined=call?.terms==='joint'?deal(g,call).mask:call?'rent':undefined
  return {project,progress,shift,scene,testLights,keepsake,kept,consoleView,accepted,prototype,display:onDisplay(g),day:lightBase(scene),clock:officeTime(g,scene).minute,
    bell:shift.note&&!shift.note.answered?shift.note.by:undefined,
    stations:g.isles?.stations.map(s=>s.site)??[],power:g.isles?.stations.map(s=>s.power)??[]}
}
export type Signals=ReturnType<typeof officeSignals>
export const panelAt=(w:number)=>iso(Math.floor(w/2)-.5,-.5,80)

function chipScreen(c:Ink,t:number){
  for(const sign of [-1,1]){
    for(let i=-1;i<=1;i++){
      const x=32*sign,y=i*9-4
      pen(c,[[x,y],[x*.77,y],[sign*19,i*5-4],[sign*13,i*5-4]],'#438fa0',1.5)
      oval(c,[x,y],1.7,1.7,i===0?gold:mint)
      const f=(t*.69+i*.31+2)%1
      if(f>.04)dot(c,(32-18*f)*sign-1,i*(9-4*f)-5,2,2,cream)
    }
  }
  for(let x=-10;x<=10;x+=5)for(const z of [-19,7])dot(c,x-1,z,2,5,cream)
  dot(c,-13,-16,26,24,mint)
  dot(c,-11,-14,22,20,'#235570')
  dot(c,-9,-12,2,2,cream)
  pen(c,[[-9,-3],[-6,-3],[-3,-9],[1,1],[4,-6],[6,-3],[9,-3]],'#bdfaca',2.4)
}

function waferScreen(c:Ink,t:number,lot:boolean){
  const x=lot?-18:-14
  c.save();c.translate(x,-4)
  oval(c,[0,0],16.5,16.5,'#6be4d0')
  oval(c,[0,0],15.3,15.3,gradient(c,-15,30,'#7281bc','#55ebd3','#facf83'))
  c.beginPath();c.arc(0,0,15.7,0,Math.PI*2);c.clip()
  for(let i=-13;i<16;i+=5){
    dot(c,-18,i,36,1,'#225474');dot(c,i,-18,1,36,'#225474')
  }
  const u=38*(t*.28%1)-18
  pen(c,[[u-6,16],[u+6,-16]],'#ffffdfb0',4)
  c.restore()
  if(lot){
    for(let i=0;i<3;i++){
      const sx=2+((i*10+t*6)%31)
      dot(c,sx,-6,7,9,cream);dot(c,sx+1,-5,5,6,'#63737b')
    }
    dot(c,2,6,33,2,cyan)
    for(let i=0;i<5;i++)oval(c,[6+i*6,10],1,1,mint)
    pen(c,[[5,-12],[5,-17],[27,-17],[27,-12]],gold,2)
    dot(c,13,-17,7,6,gold)
  }else{
    for(let i=0;i<3;i++){
      dot(c,8,-14+9*i,24,3,'#397990')
      dot(c,8,-14+9*i,17+i*3,3,i===0?gold:mint)
      dot(c,4,-14+9*i,2,3,cream)
    }
  }
}

function bridgeScreen(c:Ink,t:number){
  const top=-14
  for(const k of [-18,18]){
    dot(c,k-1,top,3,25,cyan)
    dot(c,k-1,top-3,3,2,cream)
    for(let j=-2;j<=2;j++)pen(c,[[k,top+2],[k+j*7,1]],'#84d1cf')
  }
  dot(c,-34,2,68,2,mint)
  const x=Math.round((t*11+26)%98)-52
  for(let j=0;j<6;j++){
    const u=x+j*4
    if(u>=-34&&u<32)dot(c,u,-2,3,3,cream)
  }
  for(let i=0;i<7;i++)dot(c,((i*13+t*2)%62)-33,7+(i%3)*2,5,1,'#8fceda')
  oval(c,[7,-13],4,4,gold)
}

function coastScreen(c:Ink,a:Signals,t:number){
  const names=['pier','reed','pan','tower','mill','arch']
  const pts:Point[]=[[-27,5],[-16,-13],[-8,7],[3,-8],[17,4],[27,-14]]
  pen(c,[pts[1],pts[0],pts[2],pts[3],pts[1]],'#418a98',1.4)
  pen(c,[pts[2],pts[4],pts[5],pts[3],pts[4]],'#418a98',1.4)
  for(let i=0;i<pts.length;i++){
    const k=a.stations.indexOf(names[i] as typeof a.stations[number])
    const on=k!==-1
    const pos=pts[i]
    oval(c,pos,4,3,on?mint:'#4b7088')
    oval(c,pos,2,1.7,on?a.power[k]?cream:gold:dusk)
    if(on){
      const radius=3+(t*5+i*2)%7
      c.beginPath();c.arc(...pos,radius,0,Math.PI*2);c.strokeStyle='#7dedcf80';c.lineWidth=.9;c.stroke()
    }
  }
}

// Large illuminated wall sign, with the same three readings as the project
// card. Nothing here predicts work the player has not actually finished.
export function projectSign(c:Ink,w:number,a:Signals,t:number){
  c.save()
  c.translate(...panelAt(w));c.transform(1,.5,0,1,0,0)
  dot(c,-40,-32,80,63,'#26314a');dot(c,-39,-31,78,61,'#bfad93')
  dot(c,-38,-30,76,59,gradient(c,-30,59,'#1d4561','#163950','#122a43'))
  for(let i=0;i<10;i++)dot(c,-36,-26+i*5,72,1,'#78b2c91a')
  for(let i=0;i<14;i++)dot(c,-33+i*5,-26,1,46,'#78b2c91a')
  dot(c,-34,-26,13,2,cyan)
  if(a.testLights!==undefined){
    // Two small status lamps above the main project gauges track the plan.
    for(let i=0;i<2;i++){
      const lit=a.testLights==='rent'||!!(a.testLights&(1<<i))
      const col=a.testLights==='rent'?gold:lit?mint:'#6f8593'
      const x=-13+i*12
      if(lit)halo(c,[x+4,-25],7,col+'60')
      dot(c,x,-27,8,4,col)
      if(lit)dot(c,x+1,-27,5,1,cream)
    }
  }
  for(let i=0;i<a.accepted.length;i++){
    const x=-33+23*i,col=a.accepted[i]?mint:'#ff967e'
    dot(c,x,24,14,2,col)
    if(a.accepted[i])pen(c,[[x+15,25],[x+17,27],[x+20,23]],col,1.6)
    else{
      pen(c,[[x+16,23],[x+20,27]],col,1.6)
      pen(c,[[x+16,27],[x+20,23]],col,1.6)
    }
  }
  for(let i=0;i<3;i++)dot(c,22+i*5,-26,3,2,i<=(a.project==='coast'?2:a.project==='rail'?1:0)?gold:'#577283')
  if(a.project==='coast')coastScreen(c,a,t)
  else if(a.project==='rail')bridgeScreen(c,t)
  else if(a.project==='mask'||a.project==='lot')waferScreen(c,t,a.project==='lot')
  else chipScreen(c,t)
  for(let i=0;i<3;i++){
    dot(c,-33+23*i,18,19,4,'#3a5967')
    dot(c,-33+23*i,18,19*a.progress[i],4,a.progress[i]>=1?mint:gold)
  }
  c.restore()
}

function badge(c:Ink,p:Piece,id:Identity,t:number,alert:boolean){
  const {point,face,line}=pen3(c,p.dir)
  const scheme={
    shen:'#72e0c5',xia:'#ffac63',lin:'#96d783',xu:'#ff94a0',chi:'#7adfff',tao:'#ffdd7d',
    du:'#a992ca',su:'#efa6b4',cheng:'#9ed3d2',gao:'#afbbdf'
  }[id]
  if(p.dir>=2){
    face(.076,.05,.72,45,20,'#15364c')
    face(.075,.05,.71,63,1.7,scheme)
    for(let i=0;i<4;i++){
      face(.071,-.237,.078,47+i*4,.9,i===1?cream:'#579aa9')
      line([.066,-.14,48+i*4],[.066,.36,48+i*4],'#305269')
    }
    const wave=[]
    if(id==='xu'||id==='tao'||id==='du'||id==='su'){
      for(let n=0;n<5;n++){
        const m=4+(n*3+p.id*19)%9
        face(.064,-.085+n*.098,.062,47,m,n===3?gold:scheme)
      }
    }else if(id==='lin'||id==='gao'){
      for(const n of [0,1,2]){
        line([.064,-.104+n*.04,48],[.064,-.104+n*.04,59-n*3],scheme,1.7)
        line([.064,-.104+n*.04,59-n*3],[.064,.288-n*.05,59-n*3],n===1?gold:mint,1.4)
        line([.064,.288-n*.05,59-n*3],[.064,.288-n*.05,48],n===1?gold:mint,1.4)
      }
    }else{
      for(let j=0;j<23;j++)wave.push(point(.06,-.12+.46*j/22,54+4.6*Math.sin(j*.64+t*2.3)))
      pen(c,wave,scheme,1.6)
    }
    const v=-.126+(t*.157% .49)
    line([.064,v,46],[.064,v,61],'#e8fff97d',1)
  }else{
    // Back-facing monitors have cable ties, a small ID tab and a taped sketch.
    face(.209,.31,.154,49,11,scheme)
    face(.21,.31,.16,58,2,cream)
    for(let i=0;i<2;i++)face(.21,.306,.102,52+i*2.4,.88,'#37526b')
    face(.21,-.185,.077,48,3,gold)
    pen(c,[point(.229,0,47),point(.284,-.075,38),point(.435,-.16,34),point(.435,-.14,27)],'#28324a',1.4)
    dot(c,...point(.35,-.105,37),2.6,2,scheme)
  }
  if(alert){
    const s=point(p.dir<2?.21:.061,.185,64)
    oval(c,s,3.2,3.2,dusk);oval(c,s,2.4,2.4,'#ffa053')
    halo(c,s,12+2*Math.sin(t*1.85),'#ffbe5c9e')
  }
}

function aquarium(c:Ink,dir:number,t:number,night:boolean){
  const mid=dir%2?6.72:-6.72
  const base=(x:number)=>19-Math.abs(mid-x)*.5
  const outline=(z:number):Point[]=>[-37.8,mid,37.8].map(x=>[x,base(x)-z])
  c.save()
  poly(c,[...outline(54),...outline(27).reverse()],gradient(c,-56,47,night?'#236387':'#479da9','#2391a3','#0c596c'))
  c.clip()
  for(let i=0;i<30;i++){
    const x=-38+i*2.67,y=base(x)-27
    dot(c,x,y-2-i%3,3,5,i%2?'#d8d393':'#b2a978')
    if(i%3===1){
      const a=3*Math.sin(t*1.6+i)
      pen(c,[[x,y],[x-2,y-6],[x+a,y-10-i%7]],'#278072',3)
      pen(c,[[x+2,y],[x+3,y-6],[x+3+a,y-11-i%6]],i%2?'#69c889':'#85e8b0',1.7)
    }
  }
  for(let i=0;i<4;i++){
    const a=t*(.39+i*.039)+i*1.73
    const x=Math.sin(a)*(28-i*2)
    const y=base(x)-40-4.7*Math.cos(i*4+t*.9)
    const front=Math.cos(a)>0?1:-1
    const tail=x-front*(6.3+.72*Math.sin(t*10+i))
    const color=['#ffd974','#ff8866','#f5ffe0','#9beaff'][i]
    poly(c,[[x-front*2,y],[tail,y-3.4],[tail,y+3.4]],color)
    oval(c,[x,y],4.35,2.65,color)
    dot(c,x+front*2,y-1.4,1.5,1.5,'#183949')
    dot(c,x-front,y-1,1.2,3.2,'#ffefd7')
  }
  for(let i=0;i<6;i++){
    const step=(i*4+t*6.7)%23
    const x=22+Math.sin(i+step*.54)*2
    oval(c,[x,base(x)-30-step],1,1,'#ebffffbd')
  }
  for(let i=0;i<4;i++){
    const k=-37+i*21+1.4*Math.cos(t+i)
    pen(c,[[k,-16],[k+10,-59]],'#d8fffc29',4)
  }
  pen(c,outline(53),'#adffed',2)
  pen(c,[[mid,-34],[mid,-8]],'#dbffff99',1.5)
  c.restore()
  if(night)halo(c,[0,-33],40,'#62fde63d')
}

function scope(c:Ink,p:Piece,t:number,visited:boolean){
  const {face,point}=pen3(c,p.dir),flip=p.dir<2?1:-1
  face(flip*.276,-.18,.394,39,19,'#0f2c48')
  for(let i=0;i<4;i++)face(flip*.283,-.18,.371,41+i*4,1,'#294e5a')
  const curve=[]
  for(let i=0;i<=19;i++){
    const a=i*.81-t*(visited?4.8:2)
    curve.push(point(flip*.3,-.37+i*.0197,48+(visited?6:4.6)*Math.sin(a)))
  }
  pen(c,curve,visited?cream:mint,1.7)
  halo(c,point(flip*.31,-.18,48),visited?29:14,visited?'#ffc8776b':'#83eeff40')
}
// A physical die tray uses the existing memo corner. A player's hand-built
// model always has precedence, and neither prop claims another tile or seat.
function firstDie(c:Ink,dir:number){
  const {point,box,line}=pen3(c,dir)
  const side=dir%2?1:-1,u=dir<2?-.224:.095,v=dir<2?-side*.423:side*.436
  box(u,v,.28,.24,35,3,'#cb9e68','#3c3441')
  box(u,v,.27,.237,38,1.4,'#f9dcab','#765338')
  box(u,v,.225,.19,39.5,.4,'#283a4e','')
  box(u,v,.148,.117,39.9,2,'#65d4d9','#dcf5df')
  line([u-.047,v-.029,42.1],[u+.039,v-.029,42.1],'#ffdd84',1.4)
  const [x,y]=point(u+.045,v+.01,42)
  dot(c,x,y,1.6,1.8,'#ffffdc')
}
function tasks(c:Ink,p:Piece,a:Signals){
  const {face}=pen3(c,p.dir),u=p.dir<2?.065:-.065
  face(u,0,.87,24,34,'#f9f2d9')
  for(let i=0;i<3;i++){
    const v=-.27+i*.27,k=a.progress[i]
    face(u,v,.206,49,5,['#f9ad54','#55aeaa','#ed886d'][i])
    if(k>=1)face(u,v,.14,37,8,'#6cb397')
    else for(let j=0;j<3;j++)face(u,v,(j+i)%2?.19:.13,37+j*3.5,1.25,'#778a97')
    face(u,v,.2,30,3,'#cdc2a8')
    face(u,v-.1+k*.1,.2*k,30,3,k===1?'#299587':'#cc754d')
    if(i<a.accepted.length){
      const {line}=pen3(c,p.dir)
      const ink=a.accepted[i]?'#178c77':'#bf473f'
      face(u,v,.22,44,11,a.accepted[i]?'#c2efdc':'#ffd1ac')
      face(u,v,.045,53,3,ink)
      if(a.accepted[i]){
        line([u,v-.074,50],[u,v-.005,46],ink,1.7)
        line([u,v-.005,46],[u,v+.068,52],ink,1.7)
      }else{
        line([u,v-.064,46],[u,v+.064,52],ink,1.7)
        line([u,v-.064,52],[u,v+.064,46],ink,1.7)
      }
    }
  }
}

export function instrument(c:Ink,p:Piece,v:Point,a:Signals,t:number,visited:boolean){
  c.save()
  c.translate(...v)
  switch(p.kind){
    case 'nightFrame':case 'console':glowScreen(c,p.kind,p.dir,t,a.display,a.consoleView);break
    case 'aquarium':aquarium(c,p.dir,t,a.day>=2);break
    case 'desk':
      if(p.owner){
        badge(c,p,p.owner,t,a.bell===p.owner)
        const sample=a.kept.find(id=>id===p.owner)
        if(sample)miniature(c,p.dir,sample,t)
        else if(p.owner==='shen'&&a.prototype)firstDie(c,p.dir)
      }
      break
    case 'bench':scope(c,p,t,visited);break
    case 'board':tasks(c,p,a);break
    case 'copier':{
      const {line,box}=pen3(c,p.dir)
      box(-.086,-.023,.32,.38,58,1,'#ffface')
      for(let j=0;j<4;j++)line([-.18+j*.055,-.151,59],[-.18+j*.055,.09,59],j?'#627b8c':'#bd6351',1.1)
      if(visited){
        const at=-.22+(t*1.13)% .32
        line([at,-.18,60],[at,.15,60],mint,2.7)
      }
      break
    }
    case 'coffee':{
      const {point,face}=pen3(c,p.dir),flip=p.dir<2?1:-1
      const near=p.dir===0||p.dir===3?1:-1
      const [x,y]=point(flip*.305,near*-.105,44)
      if(visited){
        face(flip*.27,near*-.19,.046,54,2.5,Math.sin(t*6)>0?gold:mint)
        const spout=point(flip*.27,near*-.12,45.5)
        pen(c,[spout,[x,y]],'#c47f41',1.6)
        halo(c,spout,16,'#ffe7876b')
      }
      const [hx,hy]=point(flip*.21,near*.33,43)
      for(let i=0;i<3;i++){
        const rise=(t*8+7*i)%21,u=visited?x:hx,v=(visited?y:hy)-rise
        const at=(d:number):Point=>[u+Math.sin((rise+d)*.31+i)*1.8,v-d]
        c.save()
        c.globalAlpha=(1-rise/21)*(visited?.92:.51)
        pen(c,[at(0),at(2),at(4),at(6)],'#fdfbe9',1.6)
        c.restore()
      }
      break
    }
    case 'citrus':case 'plant':case 'flowers':case 'herbs':case 'greenhouse':{
      if(!visited)break
      const top=p.kind==='citrus'?58:p.kind==='herbs'?64:p.kind==='greenhouse'?78:39
      for(let i=0;i<6;i++){
        const x=10*Math.sin(i*2.31),v=(t*34+7*i)%25
        const y=v-top-14
        if(v>18)pen(c,[[x-4,y-1],[x,y+2],[x+3,y-2]],'#aaffffe9',1.6)
        else pen(c,[[x,y-4],[x,y]],'#d3f6fb',1.8)
      }
      break
    }
    case 'water':{
      const {point,face}=pen3(c,p.dir),flip=p.dir<2?1:-1
      face(flip*.239,0,.28,26,1,cream)
      for(let i=0;i<3;i++)oval(c,[-4+3*i,-55-(i*5+t*(visited?9:2))%12],1.23,1.39,'#e1f5ffac')
      if(visited)pen(c,[point(flip*.246,.1,33),point(flip*.246,.1,26)],'#8ee2f3',2)
      break
    }
    case 'vinyl':{
      const x=t*3.4
      oval(c,[11*Math.cos(x),-44+6*Math.sin(x)],1.1,1.3,gold)
      break
    }
    case 'award':{
      const x=13*Math.sin(t*.71)
      halo(c,[x,-57],13,'#fff0bb5a')
      break
    }
  }
  c.restore()
}
