import {settleRelay} from './relay.ts'
import {supperCoda} from './supper.ts'
import {postFee} from './operatingIncome.ts'
import { openDaybook } from './daybook.ts'
import { budgetAtCommit,lotAt } from './settlement.ts'
import { settleTrial } from './trials.ts'
import { settleIndustry } from './industry.ts'
import {duetEnding, isPersonalBeat, saveBook} from './duet.ts'
import { settleFair } from './lantern.ts'
import { handover, oldOrdersThisWeek, settleService } from './service.ts'
import { companyFinale, companyResult } from './journey.ts'
import { promiseName } from './keepsake.ts'
import { collect, newLedger } from './finance.ts'
import { checkDesks, deliverRewards } from './wishes.ts'
import { settleJob } from './commissions.ts'
import { shoreFinale, shoreOpening, shoreVerdict, shoreWeek } from './shoreStory.ts'
import { initialIsles, settleCoast, stockForSale } from './coast.ts'
import { coast, cast, effectsText, epilogueTitle, frame, has, isFounder, campaignWeeks, leads, makeArt, newCompany, photoArt, sequel, snapshot } from './model.ts'
import type { Action, Album, Beat, Frame, Game, Job, Snapshot } from './model.ts'
import { applyEffect, availablePlan, deltas, enact, flag, limited, preview, reason, scheduleLabel } from './rules.ts'
import { baseWages, commuteGrant, coreExpenses, entRent, lodgings, postOffice, salaries } from './enterprise.ts'
import { bridgeFinale, bridgeLetter, bridgeOpening,  bridgeStory, bridgeVerdict, surveyVisit } from './sequel.ts'
import { afterHoliday } from './officeStories.ts'
import { credit, finale, opening, signing, verdict, weeklyStory } from './story.ts'
import {postscript} from './postscript.ts'
import { epilogue, visit } from './romance.ts'
import { investigate, solveMystery } from './adventure.ts'
import { createBoard, levels, nextHint, reward, rotate, trace } from './circuit.ts'

function log(g:Game,line:Frame){
  const {who,art,place,text}=line
  g.history.push({who,art,place,text})
}
export function start(challenge=false,seed=Math.floor(Math.random()*0x100000000)):Game{
  const initial:Snapshot={cash:challenge?248:320,morale:78,rep:20,design:12,layout:0,verify:5,yield:0,stock:0,orders:0,shipped:0}
  const game:Game={...initial,daybook:{seed:seed>>>0,pages:[]},...(challenge?{ledger:newLedger()}:{}),version:1,week:1,route:'harbor',phase:'read',plan:[],flags:[],
    bond:{shen:12,xia:12,xu:12,lin:12,chi:12,tao:12},meetings:{shen:0,xia:0,xu:0,lin:0,chi:0,tao:0},company:newCompany(),clues:[],partner:null,tapeWeek:0,
    queue:[],script:opening(challenge),history:[],reports:[],entries:[],before:initial,ending:'',turns:levels.map((_,i)=>createBoard(i))}
  log(game,game.script[0])
  return game
}
function movingOn(g:Game){
  return (g.week===12||g.week===22)&&g.cash>=0&&!has(g,'closed')
}

// Both transfers run on the same timeline. Only the device-specific counters
// move to the service ledger. Invoices, team, office and relationships persist.
function delivery(previous:Game):Game{
  const g=structuredClone(previous)
  const bridge=g.week===12
  const outcome=bridge?verdict(g):bridgeVerdict(g)
  handover(g,bridge?'tide':'rail',outcome,g,g.route)
  if(bridge){
    g.company.initialEnding=outcome
    g.company.quality=0
    g.company.clock=0
    // If the prototype missed the shuttle, the railway contributes a qualified
    // design. Do not invent a week-eight tape-out for a failed prototype.
    if(!g.tapeWeek)g.tapeWeek=13
  }else g.isles={...initialIsles(),previous:outcome}
  g.week++
  g.phase='read'
  g.ending=''
  g.company.spent=0
  g.company.reserved=0
  g.flags=g.flags.filter(k=>!['bins','bench'].includes(k))
  delete g.bench
  g.retest=[]
  g.orders=0
  g.shipped=0
  g.stock=bridge?0:24
  g.yield=Math.max(bridge?76:80,g.yield)
  g.plan=[]
  g.queue=[]
  g.before=snapshot(g)
  const deposit=bridge?120:96
  g.cash+=deposit
  g.entries=[(bridge?'栖川桥检':'折青联测')+' · 预付款　+'+deposit+' 万'+(bridge?'':' · 试产现货 24 批')]
  if(g.partner)flag(g,bridge?'harborPair':'railPair')
  g.script=bridge?bridgeOpening(g):[...bridgeLetter(g),...shoreOpening(g)]
  log(g,g.script[0])
  return g
}

// Old backups may stop on the product result or its closing lines.
// Failed companies stay closed.
export function resume(g:Game){
  if(!movingOn(g))return g
  const closing=g.phase==='end'||g.phase==='read'&&g.queue.some(j=>j.kind==='finish'||j.kind==='wrap')
  return closing?delivery(g):g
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
  if(a.id==='produce'&&g.budget)(g.budget.lots??=[]).push(lotAt(g))
  const e=enact(g,a)
  if(a.id==='consult'||a.id==='pitch'||a.id==='pilotRun')postFee(g,e.cash??0)
  g.entries.push(scheduleLabel(a)+'　'+(effectsText(e)||'本次没有数值变动'))
  if(a.id==='visit'&&a.person){
    const id=a.person
    if(g.meetings[id]>=3){
      flag(g,id+'-after')
    }
    return visit(g,id)
  }
  if(a.id==='explore'&&a.person&&isFounder(a.person))return investigate(g,a.person)
  if(a.id==='survey'&&a.person)return surveyVisit(g,a.person)
  return []
}
function accounts(g:Game){
  if(g.budget){g.budget.shipped=0;g.budget.received=0}
  settleIndustry(g)
  checkDesks(g)
  postOffice(g)
  const beforeServices=g.cash
  settleCoast(g)
  settleService(g)
  settleFair(g)
  postFee(g,g.cash-beforeServices)
  if(g.tapeWeek){
    if(has(g,'license')&&g.yield<99){
      const diff=Math.min(99-g.yield,2)
      applyEffect(g,{yield:diff})
      g.entries.push('工具修正　良率 +'+diff+'%')
    }
    const n=Math.min(stockForSale(g),g.orders)
    const before=g.cash
    collect(g,n)
    if(g.budget){g.budget.shipped=n;g.budget.received=g.cash-before}
    if(n)applyEffect(g,{stock:-n,orders:-n,shipped:n,rep:Math.ceil(n/9)})
    else g.entries.push(g.stock?(g.orders?'库存已预留给监测站，本周未外售':'没有在手订单，成品暂存仓库'):'无库存，本周未发货')
  }else{
    const d=has(g,'license')?6:3
    const bonus=limited(g,{design:d,layout:d,verify:d})
    applyEffect(g,bonus)
    g.entries.push('团队日常推进　'+(effectsText(bonus)||'三项研发已全部完成'))
  }
  const beforeTrial=g.cash
  settleTrial(g)
  settleRelay(g)
  postFee(g,g.cash-beforeTrial)
  const salary=coreExpenses(g)
  applyEffect(g,{cash:-salary})
  const rent=entRent(g),pay=salaries(g),grant=commuteGrant(g)
  g.entries.push('工资、租金及日常开支　−'+salary+' 万'+(pay||rent?'（基础 '+(salary-pay-rent+grant)+' · 专员薪资 '+baseWages(g)+' · 住宿 '+lodgings(g)+' · 新租金 '+rent+(grant?' · 通勤补贴 −'+grant:'')+'）':''))
}
// Reuse the real week-end processing for the client preview. Keep its nested
// staff, stations and pending contracts isolated. Stories and signing remain
// player decisions and are intentionally not simulated here.
export function projectAccounts(g:Game){
  const draft=preview(structuredClone({...g,history:[],reports:g.reports.slice(-3),entries:[]}))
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
    case 'credit':{
      const before=g.cash
      settleJob(g)
      if(g.budget&&g.cash!==before)g.budget.job=g.cash-before
      deliverRewards(g)
      return credit(g)
    }
    case 'recap':{
      const oldOrdersFilled=oldOrdersThisWeek(g)
      g.reports.push({week:g.week,before:g.before,after:snapshot(g),entries:[...g.entries],actions:g.plan.map(scheduleLabel),
        ...(g.budget?{budget:g.budget}:{}),
        ...(oldOrdersFilled>0?{oldOrdersFilled}:{})})
      delete g.budget
      g.phase='report'
      return []
    }
    case 'wrap':
      g.ending=coast(g)?shoreVerdict(g):sequel(g)?bridgeVerdict(g):verdict(g)
      return [...(coast(g)?shoreFinale(g):sequel(g)?bridgeFinale(g):finale(g)),
        ...companyFinale(g),...postscript(g),...supperCoda(g),
        ...(g.partner?[...afterHoliday(g,g.partner),...duetEnding(g),...epilogue(g.partner,g)]:[])]
    case 'finish':g.phase='end';return []
  }
}
function pump(g:Game){
  while(g.phase==='read'&&!g.script.length){
    const j=g.queue.shift()
    if(!j){
      g.phase='plan'
      // Preserve the previous Friday's cash as the opening balance when an
      // advance has already been posted on Monday.
      if(g.week!==13&&g.week!==23)g.before=snapshot(g)
      openDaybook(g)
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
      const amount=next.cash-prev.cash
      if(next.budget&&amount){
        if(selected.effect.tape)next.budget.tape=amount
        else if(selected.effect.flag==='credit')next.budget.credit=amount
        else next.budget.choices.push({label:selected.label,amount})
      }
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
  n.budget=budgetAtCommit(g)
  delete n.takings
  n.phase='read'
  n.queue=[...n.plan.map(action=>({kind:'action' as const,action})),{kind:'mystery'},{kind:'incident'},{kind:'accounts'},{kind:'sign'},{kind:'credit'},{kind:'recap'}]
  return pump(n)
}
export function over(g:Game){return g.week>=campaignWeeks||g.cash<0||has(g,'closed')}
export function nextWeek(g:Game):Game{
  if(g.phase!=='report')return g
  if(movingOn(g))return delivery(g)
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
  let out=saveBook(album,game)
  if(latest&&!isPersonalBeat(game,latest.place)){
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
  const titles=(game.products??[]).map(p=>p.result)
  if(game.phase==='end'){
    titles.push(game.ending,companyResult(game).title)
    if(game.partner){
      titles.push(epilogueTitle(game.partner))
      for(const n of [0,1] as const)if(has(game,'promise-'+game.partner+'-'+n))titles.push(promiseName(game.partner,n))
    }
    if(has(game,'fix'))titles.push('三十二秒')
    if(has(game,'carriage'))titles.push('两个人的末班车')
    if(has(game,'friendsRail'))titles.push('知己同行')
    if(has(game,'synced'))titles.push('八毫秒')
    if(has(game,'oldTape'))titles.push('四点十七分')
  }
  if(titles.length){
    const outcomes=[...new Set([...out.outcomes,...titles])]
    if(outcomes.length!==out.outcomes.length)out={...out,outcomes}
  }
  return out
}
export function finaleArt(g:Game){
  if(coast(g))return g.partner&&(has(g,'islandA-'+g.partner)||has(g,'islandB-'+g.partner))?makeArt(g.partner,'isle'):g.week===32?'homeward':'squall'
  return g.partner?makeArt(g.partner,'end'):sequel(g)?'qichuan':g.tapeWeek?'chip':'city'
}
