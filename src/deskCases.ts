import type {Vignette} from './breakroom.ts'
import type {Page,Daybook} from './daybook.ts'
import type {Game,Town} from './model.ts'
import type {Topic} from './lessons.ts'
import {industryForecast} from './industry.ts'
import {committed} from './market.ts'
import {pickup} from './foundry.ts'
import {skus,catalogue} from './venture.ts'
import type {LineResult,Sku} from './venture.ts'

const during=['research','shuttle','retry','rights','first','test','rail','coast'] as const
// Case pages share the journal calendar. They have a stricter admission rule
// than the general weighted pool and are never drawn by a second RNG.
const friday:Vignette={
  id:'erased-friday',during,sketch:'notes',by:'xu',place:'商务组的挂历前',title:'被划掉的周五',
  setup:'周五那个格子被划了三次。第一道是客户的交期，第二道是仓库的答复。许曼宁用指甲刮了一下第三道，露出底下一行铅笔字。写的是，去吃鱼。',
  line:'电话再响，我得有句话能说。是让他先按眼下能到的数量排班，还是请门店再等一等，我们先保他那条线？',
  replies:[
    {label:'先报能交的数，和客户重排班次',change:{},answer:'我把估数另抄了一份。她接通电话，先说了最少能到的数，等那头把纸翻完，才接着说下句。',parting:'他问，几点再来电话？'},
    {label:'直供照旧优先，先给门店回电话',change:{},answer:'她把门店的号码一行行圈出来。打到第三家时我接过听筒，她去给我们各倒了一杯温水。',parting:'第一家，说愿意等。'}
  ]
}
const specimen:Vignette={
  id:'reference-die',during,sketch:'wafer',by:'chi',place:'温箱旁的小桌',title:'带走哪片样品',
  setup:'池晚晴在样品盒里垫了一块黑绒布。两张测试记录并排放在上面，右边那张的最后一个点被笔尖戳穿了。',
  line:'这一片冷下来以后得再看一次。客户要看装在板子上的样子。留样台这份记录，你是想先跟我核一遍，还是先听他们怎么用？',
  replies:[
    {label:'留下对照片，一起复核记录',change:{},answer:'我摁着表角，她从第一行重新念。念到纸上那个小洞，我们同时停了下来。她笑了一下，换了支铅笔。',parting:'这回，写在背面。'},
    {label:'发货照常，先等板上的实测',change:{},answer:'我给现场写了句话，请他们连第一次开机的慢镜头一起留着。她又补了一行，关机那一下也要。',parting:'先别告诉他们答案。'}
  ]
}
export const deskCases=new Map([friday,specimen].map(v=>[v.id,v]))
type Contact='near'|'away'|'left'
type DeliveryNote={contact:Contact,pair:boolean,sold:number,sent:number,fine:number,made:number}
export type FieldCase={
  kind:'order'|'pilot'|'probe'|'sort',sku:Sku,source:number,qty:number,ready:number,
  answer?:DeliveryNote,returning?:{contact:Contact,pair:boolean}
}
const belongs=(c:FieldCase)=>c.kind==='order'?friday:specimen
const orderRecord=(r:LineResult)=>{
  const d=committed(r)
  return {qty:d.quota,ready:d.direct}
}
export const caseFirst=5,caseLast=30
type Lead={by:'xu'|'chi',topic:Topic,line:string}

// Explain the conditions without drawing a page or calculating a new result.
// A real next page can still be occupied by a serial or be a quiet week.
export function letterLeads(g:Game){
  const pages=g.daybook?.pages??[]
  const open=g.week<caseLast&&g.phase!=='end'&&!g.growth?.after
  const leads:Lead[]=[]
  const projects=g.growth?.projects??[]
  if(open&&!pages.some(p=>p.id===friday.id)){
    const supply=projects.find(p=>p.supply)
    if(!projects.length)leads.push({by:'xu',topic:'expand',line:'挂历上给第一份长单留了个空。去看看启动「薄荷」要花多少钱。'})
    else if(!supply)leads.push({by:'xu',topic:'orders',line:'自主产品开卖后，可以在「市场反馈」看客户长单。签约前先算好每周能交几批。'})
    else leads.push({by:'xu',topic:'orders',line:'「'+catalogue[supply.id].name+'」有直供长单。周一预计交不齐时，她可能来商量交期。先保交付，回信和排产分开处理。'})
  }
  if(open&&!pages.some(p=>p.id===specimen.id)){
    const chi=g.company.team.chi
    if(!chi)leads.push({by:'chi',topic:'hire',line:'她把测试记录夹在样品盒里。去招聘名册看看她的专长、周薪和工位要求。'})
    else if(!projects.length)leads.push({by:'chi',topic:'expand',line:'池晚晴已在团队里。她留的是自主产品的样品，先看看立项预算。只做主合同也能走完故事。'})
    else leads.push({by:'chi',topic:'cell',line:(chi.experience?'':'入职满一周后，')+'她可能带来上周的样品。客户自提试单，或用探针台、分选机做出在售产品，都能留下实测记录。'})
  }
  return {open,leads}
}

export function findCase(g:Game,book:Daybook){
  if(!g.growth?.projects.length||g.week<caseFirst||g.week>caseLast||book.pages.some(p=>p.field&&p.week+2>=g.week))return
  const seen=(v:Vignette)=>book.pages.some(p=>p.id===v.id)
  if(!seen(friday)&&g.growth.projects.some(p=>p.supply)){
    const r=industryForecast(g).closing.lines.find(l=>l.supply&&committed(l).fine)
    if(r?.supply){
      const field:FieldCase={kind:'order',sku:r.id,source:r.supply.signed,...orderRecord(r)}
      return {note:friday,field}
    }
  }
  const last=g.growth.history.at(-1)
  const chi=g.company.team.chi
  if(seen(specimen)||!chi?.experience||last?.week!==g.week-1)return
  // A signed test order or a machine actually used on a saleable lot.
  // A rig merely installed in the room is not evidence of a sample.
  for(const r of last.lines){
    const bid=pickup(r.id,r.wafer)
    if(bid){
      const field:FieldCase={kind:'pilot',sku:r.id,source:last.week,qty:bid.qty,ready:bid.qty}
      return {note:specimen,field}
    }
    const tool=r.cell?.tool
    if(r.edition&&r.made>0&&(tool==='probe'||tool==='sort')){
      const field:FieldCase={kind:tool,sku:r.id,source:last.week,qty:r.made,ready:r.sold}
      return {note:specimen,field}
    }
  }
}
function contactAt(g:Game,c:FieldCase){
  const who=belongs(c).by
  const town:Town|undefined=who==='xu'?'bay':g.company.team.chi?.town
  const contact:Contact=town===undefined?'left':town===g.company.town?'near':'away'
  return {contact,pair:contact!=='left'&&who===g.partner}
}
// Capture replies on the next two Mondays, even on quiet weeks, before the
// rolling ledger loses the original. Older pages never borrow a live romance.
export function postCaseMail(g:Game,book:Daybook){
  for(const p of book.pages.slice(-2)){
    const c=p.field
    if(!c)continue
    const elapsed=g.week-p.week
    if(elapsed===1&&!c.answer){
      const r=g.growth?.history.find(w=>w.week===p.week)?.lines.find(l=>l.id===c.sku)
      const deal=c.kind==='order'&&r&&r.supply?.signed===c.source?committed(r):undefined
      c.answer={...contactAt(g,c),sold:r?.sold??0,sent:deal?.direct??0,fine:deal?.fine??0,made:r?.made??0}
    }
    if(elapsed===2&&c.answer&&!c.returning)c.returning=contactAt(g,c)
  }
}
export function caseLabel(c:FieldCase){
  const name=catalogue[c.sku].name
  if(c.kind==='order')return name+' · 周初长单应交 '+c.qty+' 批，按当时排产可交 '+c.ready+' 批。'
  const source=c.kind==='pilot'?'试单自提':c.kind==='probe'?'探针台参与生产':'分选机参与生产'
  return name+' · 第 '+c.source+' 周'+source+' '+c.qty+' 批。'
}
export function caseResult(p:Page){
  const c=p.field,a=c?.answer
  if(!c||!a)return
  const name=catalogue[c.sku].name
  const opt=p.decision?.option
  const order=c.kind==='order'
  const figures=order?name+'直供 '+a.sent+' / '+c.qty+' 批，赔付 '+a.fine+' 万，已计入原账。':
    name+'当周生产 '+a.made+' 批，交付 '+a.sold+' 批。'
  if(opt===undefined)return {figures,line:'这页没有写答复。周末的记录照常归档。'}
  if(a.contact==='left')return {figures,line:'池晚晴已经离开。实验室把当周记录夹进了交接册，没人替她署名。'}
  const via=a.contact==='away'?'异地来信':'桌上便笺'
  const line=order?(a.fine?(opt===0?'对方改了班次，没让夜班白跑。少交的那几箱，照合同补偿。他让我下回也早些说。':
    '店里已经腾出了时间，直供的车还是没装满。客户说，先把缺的数写清，赔付单跟着回执走。'):
    opt===0?'他说白板上的人名刚移到明天，车就到了。这回一箱都没少。':'直供那边点齐了。我把最后那张签收单拍了照，这才敢给门店回电话。'):
    opt===0?'两次读数我对过了。那个洞底下写的是室温，复核条压在样品盒第二层。别把盒子倒过来。':
      a.sold||c.kind==='pilot'?'现场答应把上电和断电一起录下来。板子有了，等的是他们真的用上一回。':'这周还没有这款的出库记录。我把要拍的两个瞬间圈好，等东西到了再问。'
  return {figures,line:via+' · '+line}
}
export function caseEcho(p:Page){
  const c=p.field,r=c?.returning,a=c?.answer,x=p.decision?.option
  if(!c||!r||!a||x===undefined)return
  if(c.kind==='order'){
    const mark=a.fine?'她没擦掉那道红线，把赔付单订进了下一页。':'周五那格终于擦干净了。'
    const note=x===0?'“下次再遇到这种事，咱们还是先把底数给他。”':'“柜台的人也有下班时间。下回早点打那几个电话。”'
    return mark+note+(r.pair?'挂历的背面写着，两位，靠窗。':'她把鱼馆的菜单发进了工作群。')
  }
  if(a.contact==='left'||r.contact==='left')return '样品盒还在。交接册里只有日期、批号和那两张纸，再往后是一页空白。'
  const by=r.contact==='away'?'池晚晴发来一张照片。':'池晚晴把盒子推到我手边。'
  const final=x===0?'复核条背面那两个铅笔字，一人写了一个。':
    a.sold||c.kind==='pilot'?'现场把关机那一秒也拍进去了。她说，最末那一下，她在温箱边等了两个晚上。':'盒盖上贴着一张小字条，提醒下一位拿样品的人也记下关机那一秒。'
  return by+final+(r.pair?'她说今天先看到这里，剩下的时间，想和我去吹吹风。':'她把这页留给下一班做验证的人。')
}
const whole=(v:number,min=0,max=1e9)=>Number.isSafeInteger(v)&&v>=min&&v<=max
const contact=(v:NonNullable<FieldCase['returning']>)=>v&&['near','away','left'].includes(v.contact)&&typeof v.pair==='boolean'&&!(v.contact==='left'&&v.pair)
export function validField(p:Page,g:Game){
  const c=p.field
  if(c===undefined)return !deskCases.has(p.id)
  if(!c||!['order','pilot','probe','sort'].includes(c.kind)||belongs(c).id!==p.id||
    !skus.includes(c.sku)||!whole(p.week,5,30)||!whole(c.source,1,p.week-1)||!whole(c.qty,1)||!whole(c.ready))return false
  if(c.kind==='order'?(c.ready>=c.qty||p.week>c.source+2):c.source!==p.week-1)return false
  const a=c.answer,r=c.returning
  if(a!==undefined&&(!contact(a)||p.week>=g.week||!whole(a.sent,0,c.qty)||!whole(a.fine)||!whole(a.made)||!whole(a.sold)||
    c.kind!=='order'&&(a.sent||a.fine)))return false
  if(r!==undefined&&(!a||!contact(r)||g.week<p.week+2))return false
  if(c.kind==='order'&&(a?.contact==='left'||r?.contact==='left'))return false
  if(!Array.isArray(g.growth?.history))return false
  const at=(w:number)=>g.growth!.history.find(h=>h?.week===w)
  // Verify every figure still covered by the rolling ledger. Do not
  // recreate an old receipt once its original accounting week expired.
  const earlier=at(c.source)
  if(earlier&&c.kind!=='order'){
    const row=Array.isArray(earlier.lines)&&earlier.lines.find(l=>l?.id===c.sku)
    if(!row)return false
    if(c.kind==='pilot'){
      if(c.qty!==c.ready||pickup(c.sku,row.wafer)?.qty!==c.qty)return false
    }else if(row.cell?.tool!==c.kind||row.made!==c.qty||row.sold!==c.ready||!row.edition)return false
  }
  const close=at(p.week)
  if(close&&a){
    const row=Array.isArray(close.lines)&&close.lines.find(l=>l?.id===c.sku)
    if(!row||a.made!==row.made||a.sold!==row.sold)return false
    if(c.kind==='order'){
      const deal=committed(row)
      if(row.supply?.signed!==c.source||deal.quota!==c.qty||deal.direct!==a.sent||deal.fine!==a.fine)return false
    }
  }
  return g.phase==='read'||(g.week===p.week||!!a)&&(g.week<p.week+2||!!r)
}
