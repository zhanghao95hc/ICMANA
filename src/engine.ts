import { promiseName } from './keepsake.ts'
import { collect, newLedger } from './finance.ts'
import { checkDesks, deliverRewards } from './wishes.ts'
import { settleJob } from './commissions.ts'
import { shoreFinale, shoreOpening, shoreVerdict, shoreWeek } from './shoreStory.ts'
import { initialIsles, settleCoast, stockForSale } from './coast.ts'
import { coast, cast, effectsText, epilogueTitle, frame, has, isFounder, lastWeek, leads, makeArt, newCompany, photoArt, sequel, snapshot } from './model.ts'
import type { Action, Album, Beat, Frame, Game, Job, Snapshot } from './model.ts'
import { applyEffect, availablePlan, deltas, enact, flag, limited, payroll, preview, reason, scheduleLabel } from './rules.ts'
import { baseWages, entRent, lodgings, postOffice, salaries } from './enterprise.ts'
import { bridgeFinale, bridgeOpening, bridgeStory, bridgeVerdict, surveyVisit } from './sequel.ts'
import { afterHoliday } from './officeStories.ts'
import { credit, finale, opening, signing, verdict, weeklyStory } from './story.ts'
import { epilogue, visit } from './romance.ts'
import { investigate, solveMystery } from './adventure.ts'
import { createBoard, levels, nextHint, reward, rotate, trace } from './circuit.ts'

function log(g:Game,line:Frame){
  const {who,art,place,text}=line
  g.history.push({who,art,place,text})
}
export function start(challenge=false):Game{
  const initial:Snapshot={cash:challenge?248:320,morale:78,rep:20,design:12,layout:0,verify:5,yield:0,stock:0,orders:0,shipped:0}
  const game:Game={...initial,...(challenge?{ledger:newLedger()}:{}),version:1,week:1,route:'harbor',phase:'read',plan:[],flags:[],
    bond:{shen:12,xia:12,xu:12,lin:12,chi:12,tao:12},meetings:{shen:0,xia:0,xu:0,lin:0,chi:0,tao:0},company:newCompany(),clues:[],partner:null,tapeWeek:0,
    queue:[],script:opening(challenge),history:[],reports:[],entries:[],before:initial,ending:'',turns:levels.map((_,i)=>createBoard(i))}
  log(game,game.script[0])
  return game
}
export function canContinue(g:Game){
  return g.phase==='end'&&g.week===12&&g.cash>=0&&!has(g,'closed')
}
// Keep the founding team's relationships, staff contracts and buildings.
// The new sensor has its own stock, orders, yield and qualification ledger.
export function continueRun(previous?:Game,challenge=false):Game{
  if(previous&&!canContinue(previous))return previous
  const g=previous?structuredClone(previous):start(challenge)
  if(previous){
    g.company.initialEnding=previous.ending
    if(g.partner)flag(g,'continuedLove')
    g.cash+=120
  }else{
    g.history=[]
    g.cash=challenge?166:228
    g.rep=38
    g.morale=74
  }
  g.week=13
  g.company.spent=0
  g.company.quality=0
  g.company.reserved=0
  g.company.clock=0
  g.phase='read'
  g.ending=''
  g.flags=g.flags.filter(k=>!['bins','credit','bench'].includes(k))
  delete g.bench
  g.retest=[]
  g.orders=0
  g.shipped=0
  g.stock=0
  g.yield=previous?.tapeWeek?Math.max(76,Math.min(90,previous.yield)):76
  g.tapeWeek=g.tapeWeek||8
  g.plan=[]
  g.queue=[]
  g.entries=[]
  g.script=bridgeOpening(g)
  g.before=snapshot(g)
  log(g,g.script[0])
  return g
}
export function canSail(g:Game){
  return g.phase==='end'&&g.week===22&&g.cash>=0&&!has(g,'closed')
}
export function depart(previous?:Game,challenge=false):Game{
  if(previous&&!canSail(previous))return previous
  const g=previous?structuredClone(previous):start(challenge)
  g.isles=initialIsles()
  if(previous){
    g.isles.previous=previous.ending
    g.cash+=96
    if(g.partner)flag(g,'continuedLove')
  }else{
    g.history=[]
    g.cash=challenge?150:208
    g.rep=35
    g.morale=76
  }
  g.week=23
  g.phase='read'
  g.ending=''
  g.flags=g.flags.filter(k=>!['bins','credit','bench'].includes(k))
  delete g.bench
  g.company.spent=0
  g.company.reserved=0
  g.retest=[]
  g.orders=0
  g.shipped=0
  g.stock=24
  g.yield=previous?Math.max(80,Math.min(90,previous.yield)):80
  g.tapeWeek=g.tapeWeek||8
  g.plan=[]
  g.queue=[]
  g.entries=[]
  g.script=shoreOpening(g)
  g.before=snapshot(g)
  log(g,g.script[0])
  return g
}
export function schedule(g:Game,a:Action):Game{
  if(g.phase!=='plan'||reason(g,a))return g
  return {...g,plan:[...g.plan,a]}
}
export function cancel(g:Game,index:number):Game{
  if(g.phase!=='plan'||!g.plan[index])return g
  // Remove dependants too, e.g. layout in slot two when only slot one
  // would have brought design above 30 percent.
  return {...g,plan:availablePlan(g,g.plan.filter((_,i)=>i!==index))}
}
function playAction(g:Game,a:Action):Beat[]{
  const e=enact(g,a)
  g.entries.push(scheduleLabel(a)+'　'+(effectsText(e)||'本次没有数值变动'))
  if(a.id==='visit'&&a.person){
    const id=a.person
    if(g.meetings[id]>=3){
      flag(g,id+'-after')
      if(g.partner===id&&has(g,'continuedLove'))flag(g,'continuedDate')
    }
    return visit(g,id)
  }
  if(a.id==='explore'&&a.person&&isFounder(a.person))return investigate(g,a.person)
  if(a.id==='survey'&&a.person)return surveyVisit(g,a.person)
  return []
}
function accounts(g:Game){
  checkDesks(g)
  postOffice(g)
  settleCoast(g)
  if(g.tapeWeek){
    if(has(g,'license')&&g.yield<99){
      const diff=Math.min(99-g.yield,2)
      applyEffect(g,{yield:diff})
      g.entries.push('工具修正　良率 +'+diff+'%')
    }
    const n=Math.min(stockForSale(g),g.orders)
    collect(g,n)
    if(n)applyEffect(g,{stock:-n,orders:-n,shipped:n,rep:Math.ceil(n/9)})
    else g.entries.push(g.stock?(g.orders?'库存已预留给监测站，本周未外售':'没有在手订单，成品暂存仓库'):'无库存，本周未发货')
  }else{
    const d=has(g,'license')?6:3
    const bonus=limited(g,{design:d,layout:d,verify:d})
    applyEffect(g,bonus)
    g.entries.push('团队日常推进　'+(effectsText(bonus)||'三项研发已全部完成'))
  }
  const salary=payroll(g)
  applyEffect(g,{cash:-salary})
  const rent=entRent(g),pay=salaries(g)
  g.entries.push('工资、租金及日常开支　−'+salary+' 万'+(pay||rent?'（基础 '+(salary-pay-rent)+' · 专员薪资 '+baseWages(g)+' · 住宿 '+lodgings(g)+' · 新租金 '+rent+'）':''))
}
// Reuse the real week-end processing for the client preview. Keep its nested
// staff, stations and pending contracts isolated. Stories and signing remain
// player decisions and are intentionally not simulated here.
export function projectAccounts(g:Game){
  const draft=preview(structuredClone({...g,history:[],reports:[],entries:[]}))
  accounts(draft)
  return draft
}
function job(g:Game,j:Job):Beat[]{
  switch(j.kind){
    case 'action': return playAction(g,j.action)
    case 'desk':{
      const kept=availablePlan(g)
      if(kept.length!==g.plan.length)g.entries.push('日程调整　已移除达标或无法执行的安排，格子已腾空')
      g.plan=kept
      g.phase='plan'
      return []
    }
    case 'incident':return coast(g)?shoreWeek(g):sequel(g)?bridgeStory(g):weeklyStory(g)
    case 'mystery':
      if(g.week<=12&&g.clues.length===4&&!has(g,'fix')&&!has(g,'detour'))return solveMystery(g)
      return []
    case 'accounts':accounts(g);return []
    case 'sign':return g.week>=8&&g.week<=10&&!g.tapeWeek?signing(g):[]
    case 'credit':settleJob(g);deliverRewards(g);return credit(g)
    case 'recap':
      g.reports.push({week:g.week,before:g.before,after:snapshot(g),entries:[...g.entries],actions:g.plan.map(scheduleLabel)})
      g.phase='report'
      return []
    case 'wrap':
      g.ending=coast(g)?shoreVerdict(g):sequel(g)?bridgeVerdict(g):verdict(g)
      return [...(coast(g)?shoreFinale(g):sequel(g)?bridgeFinale(g):finale(g)),
        ...(!coast(g)&&g.partner&&(!has(g,'continuedLove')||has(g,'secondHoliday-'+g.partner))?afterHoliday(g,g.partner):[]),
        ...(g.partner&&!has(g,'continuedLove')?epilogue(g.partner,g):[])]
    case 'finish':g.phase='end';return []
  }
}
function pump(g:Game){
  while(g.phase==='read'&&!g.script.length){
    const j=g.queue.shift()
    if(!j){
      g.phase='plan'
      g.before=snapshot(g)
      break
    }
    g.script=job(g,j)
  }
  if(g.script.length)log(g,g.script[0])
  return g
}
export function advance(g:Game,choice?:number):Game{
  if(g.phase!=='read')return g
  const line=g.script[0]
  const selected=choice===undefined?undefined:line.options?.[choice]
  if(line.options&&!selected||!line.options&&choice!==undefined)return g
  const next=structuredClone(g)
  next.script.shift()
  if(selected){
    log(next,frame(line.art,line.place,'me',selected.label))
    if(selected.effect){
      const prev=snapshot(next)
      applyEffect(next,selected.effect)
      const diff=deltas(prev,next)
      if(selected.effect.bonds)for(const p of leads){
        const change=next.bond[p]-g.bond[p]
        if(change)diff.push(cast[p].name+' +'+change)
      }
      const brand=next.company.brand-g.company.brand,quality=next.company.quality-g.company.quality
      if(brand)diff.push('知名度 +'+brand)
      if(quality)diff.push('认证 +'+quality+'%')
      if(diff.length)next.entries.push((selected.effect.tape?'签字流片':selected.label)+'　'+diff.join('  ·  '))
      if(selected.effect.partner)next.entries.push('与'+cast[selected.effect.partner].name+'确定恋爱关系')
      if(selected.effect.flag==='fix')next.entries.push('解开了三十二秒的谜团，找到指示灯回流干扰')
    }
    if(selected.answer)next.script.unshift(...structuredClone(selected.answer))
  }
  return pump(next)
}
export function playWeek(g:Game):Game{
  if(g.phase!=='plan'||g.plan.length!==2||g.plan.some((a,i)=>!!reason(g,a,g.plan.slice(0,i))))return g
  const n=structuredClone(g)
  n.phase='read'
  n.queue=[...n.plan.map(action=>({kind:'action' as const,action})),{kind:'mystery'},{kind:'incident'},{kind:'accounts'},{kind:'sign'},{kind:'credit'},{kind:'recap'}]
  return pump(n)
}
export function over(g:Game){return g.week===lastWeek(g)||g.cash<0||has(g,'closed')}
export function nextWeek(g:Game):Game{
  if(g.phase!=='report')return g
  const n=structuredClone(g)
  n.phase='read'
  if(over(n)){
    n.queue=[{kind:'wrap'},{kind:'finish'}]
  }else{
    n.week++
    n.company.spent=0
    n.plan=[]
    n.entries=[]
  }
  return pump(n)
}
export function circuit(g:Game,level:number,action:'reset'|'hint'|number):Game{
  if(g.phase!=='plan'||!levels[level]||g.week<levels[level].week||has(g,'board'+level))return g
  const n=structuredClone(g)
  const bits=n.turns[level]
  if(action==='reset')n.turns[level]=createBoard(level)
  else{
    if(action==='hint'){
      const i=nextHint(level,bits)
      if(i===undefined)return g
      // A hint only fixes the requested segment, never the whole board.
      let count=0
      do{bits[i]=rotate(bits[i]);count++}while(nextHint(level,bits)===i&&count<4)
    }else{
      if(!Number.isInteger(action)||!bits[action])return g
      bits[action]=rotate(bits[action])
    }
    if(trace(bits).on){
      flag(n,'board'+level)
      const benefit=limited(n,reward(level,!!n.tapeWeek))
      applyEffect(n,benefit)
      n.entries.push('接通信号 · '+levels[level].name+'　'+(effectsText(benefit)||'进度已达上限'))
      n.plan=availablePlan(n)
    }
  }
  return n
}
// Only frames already seen are persisted. Replaying a photograph uses a
// frozen transcript, never a second run through the effect interpreter.
export function remember(album:Album,game:Game):Album{
  const latest=game.history.at(-1)
  let out=album
  if(latest){
    const art=latest.art
    if(photoArt.includes(art)){
      let i=game.history.length-1
      while(i>0&&game.history[i-1].art===art&&game.history[i-1].place===latest.place)i--
      const block=game.history.slice(i)
      const old=album.frames[art]
      if(!old||block.length>=old.length && old.at(-1)?.text!==latest.text){
        out={...album,frames:{...album.frames,[art]:block},unlocked:album.unlocked.includes(art)?album.unlocked:[...album.unlocked,art]}
      }
    }
  }
  if(game.phase==='end'){
    const titles=[game.ending]
    if(game.partner){
      titles.push(epilogueTitle(game.partner))
      for(const n of [0,1] as const)if(has(game,'promise-'+game.partner+'-'+n))titles.push(promiseName(game.partner,n))
    }
    if(has(game,'fix'))titles.push('三十二秒')
    if(has(game,'carriage'))titles.push('两个人的末班车')
    if(has(game,'friendsRail'))titles.push('知己同行')
    if(has(game,'synced'))titles.push('八毫秒')
    if(has(game,'oldTape'))titles.push('四点十七分')
    const outcomes=[...new Set([...out.outcomes,...titles])]
    if(outcomes.length!==out.outcomes.length)out={...out,outcomes}
  }
  return out
}
export function finaleArt(g:Game){
  if(coast(g))return g.partner&&(has(g,'islandA-'+g.partner)||has(g,'islandB-'+g.partner))?makeArt(g.partner,'isle'):g.week===32?'homeward':'squall'
  return g.partner?makeArt(g.partner,'end'):sequel(g)?'qichuan':g.tapeWeek?'chip':'city'
}
