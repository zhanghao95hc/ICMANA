import { cast, featured, freeLook, isFeatured, isLead, looksFor, moments, outfitArt, storySeed } from './model.ts'
import type { Artwork, Edition, Featured, Game, Look, Moment, TeamLook } from './model.ts'
import { isSeason, seasons, seasonsOf } from './seasons.ts'
import type { Season, SeasonalArt } from './seasons.ts'
import { operatingIncome } from './operatingIncome.ts'
import type { Library } from './storage.ts'

export type Dress=Look|Season
export type DressArt=Artwork|SeasonalArt
export type StyleId=Extract<DressArt,`${Featured}-${Dress}`>
export type ClosetBook={
  credited:Record<string,number>
  paid:StyleId[]
  favorites:StyleId[]
  special:Partial<Record<Featured,Season>>
}

const prices:Record<Dress,number>={
  cover:0,after:0,festival:0,gala:0,work:24,field:36,date:56,crisis:64,night:86,together:116,
  trip:78,holiday:96,isle:128,end:168,evening:64,spring:48,summer:76,autumn:96,winter:128
}
export const priceOf=(m:Dress)=>prices[m]
export const validDress=(p:Featured,m:Dress,edition:Edition)=>isSeason(m)?edition==='original':looksFor(p).includes(m)
export const dressArt=(p:Featured,m:Dress):StyleId=>(isSeason(m)?p+'-'+m:outfitArt(p,m)) as StyleId
export function dressName(p:Featured,m:Dress){
  if(isSeason(m))return seasonsOf[p][m].title
  if(isLead(p))return m==='evening'?'':cast[p].cuts[moments.indexOf(m)]
  if(m==='cover')return '初次报到'
  if(m==='evening')return p==='du'?'第十九班车':'天台的夜宵'
  if(m==='after')return p==='du'?'两碗面':'杯子借我一下'
  return p==='du'?'末班小火车':'瓶子里的岛'
}
const free:Look[]=['cover','after','festival','gala']
export function stylesFor(p:Featured,edition:Edition):Dress[]{
  const looks=looksFor(p)
  return [...free.filter(m=>looks.includes(m)),...(edition==='original'?seasons:[]),...looks.filter(m=>!freeLook(m))]
}
export const catalogue=featured.flatMap(p=>stylesFor(p,'original').map(m=>({p,m,id:dressArt(p,m),cost:priceOf(m)})))
const catalogueById=new Map(catalogue.map(item=>[item.id,item]))
export function styleFor(id:string){return catalogueById.get(id as StyleId)}
export function isAvailable(lib:Library,p:Featured,m:Dress){
  if(!validDress(p,m,lib.settings.edition))return false
  if(!isSeason(m)&&(freeLook(m)||lib.album.unlocked.includes(outfitArt(p,m))))return true
  return !!lib.closet?.paid.includes(dressArt(p,m))
}
export function collection(lib:Library){
  const visible=catalogue.filter(({p,m})=>validDress(p,m,lib.settings.edition))
  const owned=visible.filter(({p,m})=>isAvailable(lib,p,m))
  const balance=wallet(lib).balance
  const wanted=lib.closet?.favorites.map(id=>catalogueById.get(id)!)
    .filter(c=>visible.includes(c)&&!owned.includes(c))??[]
  return {count:owned.length,total:visible.length,wanted,affordable:visible.filter(c=>!owned.includes(c)&&c.cost<=balance).length}
}
function blank():ClosetBook{return {credited:{},paid:[],favorites:[],special:{}}}

// A single company can occupy many saves. A rewind only pays the difference
// above its best settled total. The ledger lives beside the album, never
// inside a checkpoint, to keep manual loads and automatic saves equivalent.
export function creditReceipts(lib:Library,g:Game):Library{
  const key=String(storySeed(g))
  const amount=operatingIncome(g).total
  const book=lib.closet??blank()
  if(amount<=(book.credited[key]??0)||!Number.isSafeInteger(amount))return lib
  return {...lib,closet:{...book,credited:{...book.credited,[key]:amount}}}
}
export function wallet(lib:Library){
  const earned=Object.values(lib.closet?.credited??{}).reduce((sum,n)=>sum+n,0)
  let spent=0,refunds=0
  // A story unlock automatically reimburses its advance. Ownership and
  // reimbursement are derived from sets, so rereading the scene is harmless.
  for(const id of lib.closet?.paid??[]){
    const price=catalogueById.get(id)!.cost
    if(lib.album.unlocked.some(k=>k===id))refunds+=price
    else spent+=price
  }
  return {earned,refunds,spent,balance:earned-spent}
}
export const creditedTo=(lib:Library,g:Game)=>lib.closet?.credited[String(storySeed(g))]??0
export function buyDress(lib:Library,p:Featured,m:Dress):Library{
  if(!isFeatured(p)||!validDress(p,m,lib.settings.edition)||isAvailable(lib,p,m)||priceOf(m)>wallet(lib).balance)return lib
  const book=lib.closet??blank()
  return {...lib,closet:{...book,paid:[...book.paid,dressArt(p,m)]}}
}
export function favoriteDress(lib:Library,p:Featured,m:Dress):Library{
  if(!isFeatured(p)||!validDress(p,m,lib.settings.edition))return lib
  const book=lib.closet??blank()
  const id=dressArt(p,m)
  const favorites=book.favorites.includes(id)?book.favorites.filter(k=>k!==id):[...book.favorites,id]
  return {...lib,closet:{...book,favorites}}
}
export function lookOn(lib:Library,p:Featured,fallback:Dress='cover'):Dress{
  const original=lib.settings.edition==='original'?lib.closet?.special[p]:undefined
  return original??lib.album.wardrobe?.[p]??fallback
}
export function styledArt(lib:Library,p:Featured,fallback:Dress='cover'){
  return dressArt(p,lookOn(lib,p,fallback))
}
export function equipDress(lib:Library,p:Featured,m:Dress,pin=true):Library{
  if(!isFeatured(p)||!isAvailable(lib,p,m))return lib
  const album=pin?{...lib.album,pinned:p}:{...lib.album}
  if(isSeason(m)){
    const book=lib.closet!
    return {...lib,album,closet:{...book,special:{...book.special,[p]:m}}}
  }
  album.wardrobe={...album.wardrobe}
  if(isLead(p))album.wardrobe[p]=m as Moment
  else album.wardrobe[p]=m as TeamLook
  if(!lib.closet?.special[p]||lib.settings.edition==='family')return {...lib,album}
  const special={...lib.closet.special}
  delete special[p]
  return {...lib,album,closet:{...lib.closet,special}}
}

const dict=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const validIds=(v:unknown):v is StyleId[]=>Array.isArray(v)&&v.length<=catalogue.length&&new Set(v).size===v.length&&v.every(k=>catalogueById.has(k))
export function validCloset(v:unknown):v is ClosetBook{
  if(!dict(v)||!dict(v.credited)||!dict(v.special)||!validIds(v.paid)||!validIds(v.favorites))return false
  if(Object.keys(v).some(k=>!['credited','paid','favorites','special'].includes(k)))return false
  let sum=0
  for(const [k,value] of Object.entries(v.credited)){
    if(!/^(0|[1-9]\d{0,9})$/.test(k)||+k>0xffffffff||typeof value!=='number'||!Number.isSafeInteger(value)||value<1)return false
    sum+=value
  }
  const paid=v.paid
  if(!Number.isSafeInteger(sum)||paid.some(k=>!catalogueById.get(k)!.cost))return false
  return Object.entries(v.special).every(([p,m])=>isFeatured(p)&&isSeason(m)&&paid.includes(dressArt(p,m)))
}

// Use the same edition and price predicates as the checkout. Never leak a
// hidden special or implicitly put an item on a player's favorites list.
export function wishList(lib:Library,p:Featured,m:Dress){
  const {wanted}=collection(lib),{balance}=wallet(lib)
  const selected=styleFor(dressArt(p,m))
  const pending=(item:typeof catalogue[number])=>validDress(item.p,item.m,lib.settings.edition)&&!isAvailable(lib,item.p,item.m)
  const first=selected&&pending(selected)?[selected]:[]
  const cheapest=catalogue.filter(pending).sort((a,b)=>a.cost-b.cost)[0]
  const picks=[...new Set([...first,...wanted,...(!wanted.length&&cheapest?[cheapest]:[])])]
  return picks.slice(0,3).map(c=>({...c,selected:c===selected,wanted:wanted.includes(c),have:Math.min(c.cost,balance),left:Math.max(0,c.cost-balance)}))
}
