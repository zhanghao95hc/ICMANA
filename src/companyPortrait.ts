import {ownership} from './capital.ts'
import {committed} from './market.ts'
import {count,sites,skus} from './venture.ts'
import type {Growth,Sku} from './venture.ts'
import {snapshot} from './highlights.ts'
import type {ClosingSnapshot} from './highlights.ts'
import {coast,has} from './model.ts'
import type {Game} from './model.ts'
import {qualified,serviceTotals} from './service.ts'
import {targetMet} from './coast.ts'

export type Portrait={
  cities:number,share:number,reviews:number,wins:number,dividends:number,
  from:number,to:number,direct:number,quota:number,fine:number,payroll:number,
  largest?:{week:number,cost:number,id?:Sku}
  focus?:{id:Sku,lots:number,income:number,stock:number}
}
// Cut the rolling ledger at handover. No references to live stock or later IPOs.
export function footprint(b:Growth):Portrait{
  const list=b.capital.listing
  const active=b.projects.filter(p=>p.sold>0).sort((a,z)=>z.receipts-a.receipts||z.sold-a.sold)[0]
  const p:Portrait={
    cities:sites.filter(s=>count(b.sites[s].crew)>0).length,share:ownership(b.capital),
    reviews:list?.reviews??0,wins:list?.wins??0,dividends:list?.dividends??0,
    from:b.history[0]?.week??0,to:b.history.at(-1)?.week??0,direct:0,quota:0,fine:0,payroll:0
  }
  if(active)p.focus={id:active.id,lots:active.sold,income:active.receipts,stock:active.stock}
  for(const r of b.history){
    p.payroll+=r.wages+r.rent+r.filing
    // One weekly category, never a fictional itemised decision.
    if(r.investment>(p.largest?.cost??0))p.largest={week:r.week,cost:r.investment}
    for(const row of r.lines){
      if(row.cost>(p.largest?.cost??0))p.largest={week:r.week,cost:row.cost,id:row.id}
      const deal=committed(row)
      p.direct+=deal.direct
      p.quota+=deal.quota
      p.fine+=deal.fine
    }
  }
  return p
}
const whole=(n:number,low=0,high=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=low&&n<=high
export function validPortrait(p:Portrait,s?:ClosingSnapshot){
  if(!s||!p||!whole(p.cities,0,Math.min(4,s.team))||!Number.isFinite(p.share)||p.share<0||p.share>100||
    !whole(p.reviews,0,s.listed?3:0)||!whole(p.wins,0,p.reviews)||!whole(p.dividends)||(!s.listed&&p.dividends)||
    !whole(p.from,0,32)||!whole(p.to,p.from,32)||!!p.to!==!!p.from||p.to-p.from>=12||
    !whole(p.quota)||!whole(p.direct,0,p.quota)||!whole(p.fine)||!whole(p.payroll))return false
  const l=p.largest
  if(l!==undefined&&(!l||!p.from||!whole(l.week,p.from,p.to)||!whole(l.cost,1)||
      l.id!==undefined&&!skus.includes(l.id)))return false
  const f=p.focus
  return f===undefined||!!f&&skus.includes(f.id)&&whole(f.lots,1)&&whole(f.income,0,s.receipts)&&whole(f.stock)
}
export function closingStory(g:Game){
  if(!coast(g)||g.week!==32||has(g,'closed')||g.cash<0||g.products?.length!==2)return
  const b=g.growth, a=b?.after
  const record=a?a.footprint:b&&footprint(b)
  const s=a?a.delivery:b&&snapshot(b)
  const passed=g.products.filter(qualified).length+Number(targetMet(g))
  const care=serviceTotals(g)
  const lost=g.products.reduce((n,p)=>n+p.stock,0)+g.stock
  const title=!s?'沿岸的值班室':s.listed?'敲钟以后':s.team>=10||(record?.cities??0)>=2?
    record?.quota?'履约扩张':'扩编的那一年':s.team||s.receipts?'精品小队':'沿岸的值班室'
  const chapter=title==='敲钟以后'?'许曼宁把敲钟的照片往边上挪了一点。正中间留给了股东来信。':
    title==='履约扩张'?'从前林听雨追着快递车跑。现在她核对发货单，拇指沿着客户签收那一栏，慢慢移到纸的最下面。':
    title==='扩编的那一年'?'夏岚在门背后钉了一张新值班表。第一张留在下面，四个人的签名都还在。':
    title==='精品小队'?'沈知微把样片盒放在午饭桌中央。“一抬头，就能把跟这颗芯片有关的人喊齐。挺好。”':
    '值班电话留在临津。再过几年，拨通这个号码的人，或许只记得机器里的一枚小芯片。'
  const verdict=passed?'三次验收通过 '+passed+' 次。':'三张验收单都没能盖章。留下的货和后续回款可以维持经营，却补不回错过的验收。'
  return {title,chapter,record,summary:s,passed,verdict,lost,care}
}
