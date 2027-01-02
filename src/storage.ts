import {sameRelays,validRelays} from './relay.ts'
import {sameSuppers,validSuppers} from './supper.ts'
import {readList} from './readMarks.ts'
import {creditReceipts,dressArt,validCloset,wallet} from './wardrobe.ts'
import { parseTeaching } from './tutorialSettings.ts'
import { matchesDates, validDates } from './dates.ts'
import { matchesDaybook, validDaybook } from './daybook.ts'
import { budgetValid } from './settlement.ts'
import { validReminders } from './weekNotes.ts'
import { matchesTrials, validTrials } from './trialSave.ts'
import { validGrowth } from './ventureSave.ts'
import {validExhibits} from './exhibit.ts'
import {duetOK, personal} from './duet.ts'
import {repairOK} from './arrayLab.ts'
import { importReceipts, oldOrdersThisWeek, validProducts } from './service.ts'
import { validEvenings } from './lantern.ts'
import type { Sketchbook } from './interiorPlans.ts'
import { coatings, identities, kinds, layoutProblem, materials, storage, tieKey } from './workplace.ts'
import type { Company, Town } from './model.ts'
import { ledgerOK } from './finance.ts'
import { validAgreements } from './commissions.ts'
import { validIsles } from './coast.ts'
import {track} from './diagnostics.ts'
import { shoreEndings } from './shoreStory.ts'
import { campaignWeeks, freeLook, isFeatured, looksFor, actions, buildings, campaigns, defaults, emptyAlbum, leads, newcomers, newCompany, numeric, people, photoArt, profiles, staffIds, worldArt } from './model.ts'
import type { Album, Building, Game, Options, Outreach } from './model.ts'
import { validSetting, measure, assess } from './bench.ts'
import { dueWeek, expectedIncome, locations } from './enterprise.ts'
import { noteKeys } from './management.ts'
import { secondEndings } from './sequel.ts'
import { verdicts } from './story.ts'
export type Saved = {at:number,game:Game,weekStart?:Game}
// The snapshot is another immutable Game, never a Saved (no nested timeline).
// Old saves can acquire a new checkpoint at the next week boundary.
export function saveTurn(game:Game,previous?:Saved|null):Saved{
  const row:Saved={at:Date.now(),game}
  if(game.phase==='end')return row
  if(previous?.game.week===game.week){
    if(previous.weekStart)row.weekStart=previous.weekStart
    else if(previous.game.phase==='read'&&game.phase==='plan'&&!previous.game.queue.length&&!game.plan.length&&!game.company.spent)
      row.weekStart=game
  }else if(game.phase==='plan'&&!game.entries.length&&!game.plan.length&&!game.company.spent)row.weekStart=game
  return row
}
export type Library={read?:string[],closet?:import('./wardrobe.ts').ClosetBook,layouts?:Sketchbook,auto:Saved|null,manual:(Saved|null)[],album:Album,settings:Options}
export const KEY='icmanan.silicon-hearts.local.v1'
export const maxCharacters=3_500_000
// A single UTF-16 unit may take three UTF-8 bytes. Never reject a valid
// backup produced by our own exporter just because it contains Chinese.
export const maxFileBytes=3*maxCharacters+3
const artNames=new Set<string>([...worldArt,...photoArt])
const isLead=(p:unknown)=>leads.some(x=>p===x)
const isDict=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const isString=(v:unknown):v is string=>typeof v==='string'&&v.length<=800
const strings=(a:unknown):a is string[]=>Array.isArray(a)&&a.length<=400&&a.every(isString)
const isNumber=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e7
const isPerson=(p:unknown)=>people.some(x=>x===p)
const frameOk=(v:unknown)=>isDict(v)&&typeof v.art==='string'&&artNames.has(v.art)&&(isString(v.who)&&Object.hasOwn(profiles,v.who)||v.who==='me'||v.who==='narrator')&&isString(v.place)&&isString(v.text)
const snapshotOk=(o:unknown)=>isDict(o)&&numeric.every(k=>isNumber(o[k]))
function actionOk(v:unknown){
  return isDict(v)&&actions.some(a=>a===v.id)&&(v.id==='visit'||v.id==='survey'?isLead(v.person):v.id==='explore'?isPerson(v.person):v.person===undefined)
}
function beatOk(v:unknown,depth=0):boolean{
  if(!frameOk(v)||!isDict(v)||depth>3)return false
  if(v.options===undefined)return true
  return Array.isArray(v.options)&&v.options.length>0&&v.options.length<=5&&v.options.every((c:unknown)=>{
    if(!isDict(c)||!isString(c.label)||c.note!==undefined&&!isString(c.note))return false
    const e=c.effect
    if(e!==undefined){
      if(!isDict(e)||numeric.some(k=>k in e&&!isNumber(e[k])))return false
      if(e.route!==undefined&&e.route!=='harbor'&&e.route!=='ocean')return false
      if(e.flag!==undefined&&!isString(e.flag))return false
      if(e.tape!==undefined&&e.tape!=='regular'&&e.tape!=='premium')return false
      if([e.partner,e.meeting].some(p=>p!==undefined&&!isLead(p))||e.found!==undefined&&!isPerson(e.found))return false
      if([e.qualification,e.outreach].some(p=>p!==undefined&&!isNumber(p)))return false
      const bonds=e.bonds
      if(bonds!==undefined&&(!isDict(bonds)||Object.entries(bonds).some(([p,x])=>!isLead(p)||!isNumber(x))))return false
    }
    return c.answer===undefined || Array.isArray(c.answer)&&c.answer.every((b:unknown)=>beatOk(b,depth+1))
  })
}
const int=(v:unknown,min:number,max:number):v is number=>isNumber(v)&&Number.isInteger(v)&&v>=min&&v<=max
const town=(v:unknown)=>v==='bay'||v==='river'
const distinct=(v:unknown):v is string[]=>strings(v)&&v.length===new Set(v).size
function validDrawing(f:unknown){
  if(!isDict(f)||!isString(f.material)||!isString(f.wall)||!Object.hasOwn(materials,f.material)||!Object.hasOwn(coatings,f.wall))return false
  if(!Array.isArray(f.items)||f.items.length>224||new Set(f.items.map(p=>p?.id)).size!==f.items.length)return false
  for(const p of f.items){
    if(!p||!int(p.id,1,999999)||!kinds.includes(p.kind)||!int(p.x,0,13)||!int(p.y,0,7)||!int(p.dir,0,3))return false
    if(p.tint!==undefined&&!int(p.tint,0,4)||p.owner!==undefined&&(p.kind!=='desk'||!identities.includes(p.owner)))return false
  }
  return true
}
function validBook(book:unknown):book is Sketchbook{
  return isDict(book)&&Object.entries(book).every(([town,pages])=>{
    if(!['bay','river'].includes(town)||!Array.isArray(pages)||pages.length!==3)return false
    return pages.every(p=>p===null||isDict(p)&&validDrawing(p)&&p.owned===undefined&&
      (town==='river'?p.h===7&&(p.w===8||p.w===10):p.h===8&&(p.w===10||p.w===14)))
  })
}
function layoutOK(c:Company){
  const home=c.workplace
  if(home===undefined)return true
  if(!home||!isDict(home.floors)||!isDict(home.ties)||!isDict(home.mood)||!distinct(home.memories))return false
  const pairs=new Set(identities.flatMap(a=>identities.filter(b=>a<b).map(b=>tieKey(a,b))))
  if(home.memories.some(k=>!pairs.has(k))||Object.entries(home.ties).some(([k,v])=>!pairs.has(k)||!int(v,0,100)))return false
  if(Object.entries(home.mood).some(([k,v])=>!Object.hasOwn(profiles,k)||!int(v,0,100)))return false
  for(const town of ['bay','river'] as Town[]){
    const f=home.floors[town]
    if(!validDrawing(f)||!isDict(f.owned))return false
    if(Object.entries(f.owned).some(([k,v])=>!kinds.some(allowed=>k===allowed)||!int(v,0,224)))return false
    if(kinds.some(k=>storage(f,k)<0)||layoutProblem(c,town,f))return false
  }
  return true
}
function companyOK(c:unknown,week:number,flags:string[]){
  if(!isDict(c)||!isDict(c.team)||!isDict(c.alumni)||!distinct(c.built)||!town(c.town))return false
  const built=c.built
  if(built.some(b=>!buildings.some(k=>b===k)))return false
  const branch=built.includes('branch'),annex=built.includes('annex')
  if(!annex&&built.includes('chamber')||branch&&week<3)return false
  if(!branch&&(c.town==='river'||built.some(b=>locations[b as Building].town==='river')))return false
  if(c.view!==undefined&&(c.view==='office'?c.town!=='bay':!isString(c.view)||!built.includes(c.view)||locations[c.view as Building].town!==c.town))return false
  if(!int(c.spent,0,(branch?3:2)+Number(flags.includes('retain-1')))||!int(c.brand,0,100)||!int(c.quality,0,100)||!int(c.reserved,0,5000))return false
  if(!int(c.clock,-24,24)||c.clock%2||!int(c.connection,0,week*3)||!int(c.jointWeeks,0,week))return false
  if(!distinct(c.mail)||c.mail.some(k=>!noteKeys.some(id=>id===k))||!distinct(c.heard)||c.heard.some(k=>!leads.some(id=>'trip-'+id===k)))return false
  if(week<=12&&(c.clock||c.quality||c.heard.length||c.initialEnding!==undefined))return false
  if(flags.includes('synced')&&c.heard.length<2)return false
  if(c.initialEnding!==undefined&&(!isString(c.initialEnding)||!Object.hasOwn(verdicts,c.initialEnding)))return false
  let bay=0,river=0
  for(const [id,p] of Object.entries(c.team)){
    if(!staffIds.some(k=>k===id)||!isDict(p)||!town(p.town)||!int(p.joined,1,week)||!int(p.experience,0,week))return false
    if(p.moved!==undefined&&!int(p.moved,p.joined,week))return false
    if(p.town==='bay')bay++
    else river++
  }
  if(bay>(annex?3:1)||river>(built.includes('workshop')?3:branch?2:0))return false
  for(const [id,p] of Object.entries(c.alumni)){
    if(!staffIds.some(k=>k===id)||id in c.team||!isDict(p)||!int(p.left,1,week)||!int(p.experience,0,week))return false
  }
  if(c.appointments!==undefined){
    if(!isDict(c.appointments))return false
    for(const [id,p] of Object.entries(c.appointments)){
      const person=c.team[id]??c.alumni[id]
      if(!staffIds.some(k=>k===id)||!isDict(p)||!isDict(person)||!int(person.experience,4,week)
        ||!int(p.week,5,week)||p.track!=='expert'&&p.track!=='mentor')return false
      if(c.alumni[id]&&p.week>(person.left as number))return false
    }
  }
  if(!layoutOK(c as Company))return false
  let last=0
  if(!Array.isArray(c.media)||c.media.length>32)return false
  for(const m of c.media){
    if(!isDict(m)||!campaigns.some(k=>m.kind===k)||!int(m.week,last+1,week)||!town(m.city)||!isLead(m.face))return false
    if(!int(m.cost,0,50)||!int(m.reach,0,100)||!int(m.leads,1,100))return false
    const job=m as Outreach,at=dueWeek(job),quoted=expectedIncome(job)
    if(at>campaignWeeks)return false
    if(m.orders===undefined){
      if(m.fee!==undefined||at<week)return false
    }else if(at>week||m.orders!==quoted.orders||m.fee!==quoted.fee)return false
    last=m.week
  }
  return true
}
// Upgrade legitimate 1.0 slots in memory. Never rewrite the backup supplied by the player.
function migrate(v:unknown){
  if(!isDict(v)||!isDict(v.game))return
  const g=v.game
  if(g.company!==undefined||g.version!==1||!int(g.week,1,12)||!isDict(g.bond)||!isDict(g.meetings))return
  g.company=newCompany()
  for(const p of newcomers){g.bond[p]??=12;g.meetings[p]??=0}
}
export function isGame(v:unknown):v is Game{
  if(!isDict(v)||!snapshotOk(v)||!snapshotOk(v.before)||v.version!==1||(v.route!=='harbor'&&v.route!=='ocean'))return false
  if(typeof v.route!=='string'||typeof v.phase!=='string'||!['read','plan','report','end'].includes(v.phase))return false
  if(!isNumber(v.week)||!Number.isInteger(v.week)||v.week<1||v.week>32||v.week>12&&!v.tapeWeek||!isNumber(v.tapeWeek)||!Number.isInteger(v.tapeWeek)||v.tapeWeek!==0&&!(v.tapeWeek===13&&v.week>=13)&&(v.tapeWeek<8||v.tapeWeek>Math.min(10,v.week)))return false
  if(!Array.isArray(v.plan)||v.plan.length>2||!v.plan.every(actionOk)||!Array.isArray(v.clues)||!v.clues.every(isPerson)||new Set(v.clues).size!==v.clues.length)return false
  if(!strings(v.flags)||!strings(v.entries)||!isString(v.ending)||v.partner!==null&&!isLead(v.partner))return false
  if((v.phase==='end'||v.ending)&&!Object.hasOwn(v.week>22?shoreEndings:v.week>12?secondEndings:verdicts,v.ending))return false
  if(!companyOK(v.company,v.week,v.flags)||!validIsles(v.isles,v.week,v.flags,secondEndings))return false
  if(v.tapeWeek===13&&!['搁浅的样片','另一条航线'].includes((v.company as Company).initialEnding??''))return false
  if(!ledgerOK(v as Game))return false
  if(!validAgreements(v.agreements,v.week,v.phase==='report'||v.phase==='end'))return false
  if(v.wishes!==undefined&&(!isDict(v.wishes)||Object.entries(v.wishes).some(([id,n])=>!Object.hasOwn(profiles,id)||!int(n,1,2))))return false
  if(v.bench!==undefined&&!validSetting(v.bench))return false
  if(v.flags.includes('bench')&&(!validSetting(v.bench)||!assess(v.route,measure(v.bench)).pass))return false
  if(v.retest!==undefined&&(!Array.isArray(v.retest)||v.retest.length>64||v.retest.some(s=>!Number.isInteger(s)||s<1||s>12)))return false
  for(const group of [v.bond,v.meetings]){
    if(!isDict(group)||leads.some(id=>!isNumber(group[id])||!Number.isInteger(group[id])||group[id]<0||group[id]>(group===v.bond?100:4)))return false
  }
  if(!Array.isArray(v.turns)||v.turns.length!==3||v.turns.some(t=>!Array.isArray(t)||t.length!==20||!t.every(n=>Number.isInteger(n)&&n>=0&&n<16)))return false
  if(!Array.isArray(v.queue)||v.queue.length>8||!v.queue.every(j=>isDict(j)&&typeof j.kind==='string'&&['action','incident','accounts','sign','credit','recap','mystery','wrap','finish','desk'].includes(j.kind)&&(j.kind!=='action'||actionOk(j.action))))return false
  if(!Array.isArray(v.history)||!v.history.every(frameOk)||!Array.isArray(v.script)||!v.script.every(s=>beatOk(s)))return false
  if(v.phase==='read'&&!v.script.length||v.phase==='report'&&(!Array.isArray(v.reports)||!v.reports.length))return false
  if(v.takings!==undefined&&(!int(v.takings,1,100000)||v.budget!==undefined||v.phase==='report'||v.phase==='end'))return false
  if(v.budget!==undefined&&(v.phase!=='read'||!v.queue.some(j=>j.kind==='recap')||!budgetValid(v.budget)))return false
  if(!Array.isArray(v.reports)||v.reports.length>32||!v.reports.every(r=>isDict(r)&&int(r.week,1,32)&&budgetValid(r.budget,true)&&
    (r.oldOrdersFilled===undefined||int(r.oldOrdersFilled,1,r.week<=12?0:r.week<=22?18:36))&&
    strings(r.entries)&&strings(r.actions)&&snapshotOk(r.before)&&snapshotOk(r.after)))return false
  const game=v as Game
  if(!validTrials(game)||!validReminders(game.reminders))return false
  if(!validDaybook(game)||!validGrowth(game)||!validProducts(game)||!validExhibits(game)||!validEvenings(game)||!duetOK(game)||!repairOK(game))return false
  if(!validRelays(game)||!validSuppers(game)||!validDates(game))return false
  if(!game.products?.length)return !game.reports.some(r=>r.oldOrdersFilled)
  return oldOrdersThisWeek(game)>=0
}
function slotOK(v:unknown):v is Saved{
  // Monetary and score limits must never be applied to Unix milliseconds.
  return isDict(v)&&typeof v.at==='number'&&Number.isSafeInteger(v.at)&&v.at>=0&&v.at<=8640000000000000&&isGame(v.game)
    &&(v.weekStart===undefined||isGame(v.weekStart)&&v.weekStart.phase==='plan'&&v.weekStart.week===v.game.week
      &&!!v.weekStart.ledger===!!v.game.ledger&&v.weekStart.route===v.game.route&&!v.weekStart.plan.length&&!v.weekStart.company.spent&&!v.weekStart.queue.length
      &&sameRelays(v.game,v.weekStart)&&sameSuppers(v.game,v.weekStart)
      &&matchesDates(v.game,v.weekStart)&&matchesDaybook(v.game,v.weekStart)&&matchesTrials(v.game,v.weekStart)&&v.weekStart.history.length<=v.game.history.length&&v.weekStart.reports.length<=v.game.reports.length)
}
export function fresh():Library{
  return {auto:null,manual:[null,null,null,null,null,null],album:emptyAlbum(),settings:{...defaults,reduce:typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches}}
}
export function parseLibrary(json:string):Library|null{
  try{
    if(json.length>maxCharacters)return null
    const data:unknown=JSON.parse(json)
    if(!isDict(data)||data.v!==1||!Array.isArray(data.manual)||data.manual.length!==6)return null
    const lib=fresh()
    for(const slot of [data.auto,...data.manual])migrate(slot)
    if(data.auto!==null&&!slotOK(data.auto)||!data.manual.every(s=>s===null||slotOK(s)))return null
    const marks=readList(data.read)
    if(marks)lib.read=marks
    lib.manual=data.manual
    lib.auto=data.auto
    for(const slot of [lib.auto,...lib.manual])if(slot){
      importReceipts(slot.game)
      if(slot.weekStart)importReceipts(slot.weekStart)
      if(!validProducts(slot.game)||slot.weekStart&&!validProducts(slot.weekStart))return null
    }
    if(data.layouts!==undefined){
      if(!validBook(data.layouts))return null
      lib.layouts=data.layouts
    }
    if(data.closet!==undefined){
      if(!validCloset(data.closet))return null
      lib.closet=data.closet
    }
    const album=data.album
    if(!isDict(album)||!Array.isArray(album.unlocked)||!album.unlocked.every(v=>typeof v==='string'&&artNames.has(v))||!strings(album.outcomes)||!isDict(album.frames))return null
    const unlocked=album.unlocked
    if(new Set(unlocked).size!==unlocked.length||unlocked.some(k=>!k.includes('-')))return null
    if(!Object.entries(album.frames).every(([k,v])=>unlocked.includes(k)&&Array.isArray(v)&&v.every(f=>frameOk(f)&&f.art===k)))return null
    if(album.books!==undefined){
      if(!isDict(album.books))return null
      for(const [key,book] of Object.entries(album.books)){
        const owner=leads.find(p=>p===key)
        if(!owner||!Array.isArray(book)||book.length!==3)return null
        for(const [i,rows] of book.entries()){
          if(!Array.isArray(rows)||rows.length<3||rows.length>18||rows.some(f=>!frameOk(f)||f.place!==personal[owner].stages[i].at))return null
        }
      }
    }
    if(album.pinned!==undefined&&!isFeatured(album.pinned))return null
    if(album.wardrobe!==undefined&&(!isDict(album.wardrobe)||Object.entries(album.wardrobe).some(([k,v])=>!isFeatured(k)||!looksFor(k).some(m=>m===v&&(freeLook(m)||unlocked.includes(k+'-'+v)||lib.closet?.paid.includes(dressArt(k,m)))))))return null
    for(const id of newcomers)if(!unlocked.includes(id+'-cover'))unlocked.push(id+'-cover')
    lib.album=album as Album
    const settings=data.settings
    if(isDict(settings)&&(settings.challenge===undefined||typeof settings.challenge==='boolean')&&isNumber(settings.music)&&settings.music>=0&&settings.music<=100&&typeof settings.muted==='boolean'&&typeof settings.reduce==='boolean'&&
      isNumber(settings.speed)&&[0,1,2,3].includes(settings.speed)&&isNumber(settings.size)&&settings.size>=.85&&settings.size<1.5&&isNumber(settings.interval)&&settings.interval>=1&&settings.interval<=10)
      lib.settings={edition:'family',...settings, ...(settings.edition==='original'||settings.edition==='family'?{}:{edition:'family'})} as Options
    if(lib.settings.teaching!==undefined){
      const teaching=parseTeaching(lib.settings.teaching)
      if(teaching)lib.settings.teaching=teaching
      else delete lib.settings.teaching
    }
    for(const key of ['effects','room'] as const){
      const n=lib.settings[key]
      if(n!==undefined&&(!Number.isInteger(n)||n<0||n>100))delete lib.settings[key]
    }
    if(!['focus','full'].includes(lib.settings.workspace??''))delete lib.settings.workspace
    if(lib.settings.businessSize!==1&&lib.settings.businessSize!==1.15)delete lib.settings.businessSize
    return wallet(lib).balance>=0?lib:null
  }catch{return null}
}
export const serialize=(l:Library)=>JSON.stringify({v:1,...l})
// Preserve the lossless v1 parser. Backfill revenue when adopting a library,
// not every time a caller validates an imported/exported snapshot.
export function restoreLibrary(json:string){
  let lib=parseLibrary(json)
  if(!lib)return null
  for(const slot of [lib.auto,...lib.manual])if(slot)lib=creditReceipts(lib,slot.game)
  return Number.isSafeInteger(wallet(lib).earned)?lib:null
}
export const TRIAL_KEY=KEY+'.trial12'
export function readStorage(key=KEY){
  try{
    const saved=localStorage.getItem(key)
    const parsed=saved===null?fresh():restoreLibrary(saved)
    if(parsed)return {key,library:parsed,error:'',raw:saved}
    return {key,library:fresh(),error:'本地记录需要检查，已暂停写入。请先下载原始记录。',raw:saved}
  }catch{
    return {key,library:fresh(),error:'本地存储不可用，请在存档页导出备份。',raw:undefined}
  }
}
export function exportLibrary(library:Library){
  track('backup','request')
  downloadSave(serialize(library),'存档')
}
export function downloadSave(data:string,label:string){
  const link=document.createElement('a')
  link.download='心动阈值-'+label+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json'
  link.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
