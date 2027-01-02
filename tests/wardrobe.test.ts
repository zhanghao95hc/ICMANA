import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {propose} from '../src/advisor.ts'
import {advance,nextWeek,playWeek,remember,schedule,start} from '../src/engine.ts'
import {continueCompany,runCompanyWeek} from '../src/industry.ts'
import {featured,freeLook,moments,photoArt,totalPhotos,frame} from '../src/model.ts'
import {parseLibrary,restoreLibrary,saveTurn,serialize,fresh,isGame} from '../src/storage.ts'
import type {Library} from '../src/storage.ts'
import {artKey,faceFocus,portraitX} from '../src/portrait.ts'
import {officeTrim,nextTrim} from '../src/gardenFrame.ts'
import {cityRoll,focalHeight} from '../src/cityRoll.ts'
import {seasons,postcards} from '../src/seasons.ts'
import {buyDress,catalogue,collection,creditReceipts,dressArt,dressName,equipDress,favoriteDress,isAvailable,
  lookOn,priceOf,styledArt,stylesFor,wallet} from '../src/wardrobe.ts'
import {operatingIncome,weeklyReceipts} from '../src/operatingIncome.ts'
import {read,reportWeek,week} from './play.ts'
import {bridgeSample} from './checkpoints.ts'
import {newGrowth} from '../src/venture.ts'

const launch=(seed=0)=>read(start(false,seed))
function load(l:Library){
  const saved=serialize(l),copy=parseLibrary(saved)
  assert.ok(copy)
  assert.deepEqual(copy,JSON.parse(JSON.stringify(l)))
  return copy
}
function account(credit=10000):Library{
  const l=fresh()
  l.settings.edition='original'
  l.closet={credited:{'42':credit},special:{},favorites:[],paid:[]}
  return l
}

test('衣橱为 92 套常规立绘和 32 套原版四季特辑，不能把新图计入 97 张剧情相册',()=>{
  const manifest=JSON.parse(readFileSync('design/art-manifest.json','utf8')) as {id:string,proof?:number,sha256:string,width:number,height:number}[]
  const unique=new Set(catalogue.map(c=>c.id))
  assert.equal(unique.size,124)
  assert.equal(catalogue.filter(c=>!c.cost).length,30)
  assert.equal(catalogue.filter(c=>c.cost).length,94)
  assert.equal(manifest.filter(m=>m.proof).length,216)
  assert.equal(manifest.length,267)
  assert.equal(manifest.filter(m=>['relay','noodles','rooftop','firstboat'].includes(m.id)&&!m.proof).length,4)
  assert.equal(new Set(manifest.map(m=>m.id)).size,manifest.length)
  assert.equal(new Set(cityRoll.map(m=>m.id)).size,8)
  assert.equal(new Set(manifest.filter(m=>/-(spring|summer|autumn|winter)$/.test(m.id)).map(m=>m.sha256)).size,32)
  for(const photo of cityRoll){
    const row=manifest.find(m=>m.id===photo.id)
    assert.ok(row&&!row.proof&&row.width>=1500)
    assert.ok(photo.story.length>=25)
    assert.equal(focalHeight(photo.id),photo.focus+'%')
  }
  assert.equal(totalPhotos,97)
  assert.equal(photoArt.length,97)
  assert.equal(collection(fresh()).total,92)
  assert.equal(collection(account()).total,124)
  assert.equal(collection(fresh()).count,30)
  for(const p of featured){
    const both=stylesFor(p,'family'),original=stylesFor(p,'original')
    assert.equal(both.length+4,original.length)
    const ids=seasons.map(m=>dressArt(p,m))
    assert.ok(postcards[p].body.length>=40)
    for(const key of ids){
      const row=manifest.find(m=>m.id===key)
      assert.ok(row?.proof&&row.width>=1500&&Math.abs(row.width/row.height-16/9)<.02)
      assert.ok(!photoArt.some(a=>a===key))
      assert.equal(artKey(key,'family'),'family-'+p+'-cover')
      assert.equal(artKey(key,'original'),key)
      assert.ok(!manifest.some(m=>m.id==='family-'+key))
    }
    for(const m of both){
      const key=dressArt(p,m)
      assert.ok(manifest.find(entry=>entry.id===key)?.proof)
      assert.ok(manifest.find(entry=>entry.id===artKey(key,'family'))?.proof)
    }
    assert.equal(new Set(original.map(m=>dressName(p,m))).size,original.length)
  }
  for(const m of moments)assert.equal(priceOf(m)===0,freeLook(m))
})

test('原版按主视觉切换办公室窗饰，全年龄随周次自动轮替，试穿和全景预览不改存档',()=>{
  const l=equipDress(buyDress(account(),'du','winter'),'du','winter',false)
  for(let w=1;w<=64;w++)assert.equal(officeTrim(l,w),seasons[Math.floor((w-1)/8)%4])
  const pinned=equipDress(l,'du','winter')
  const before=serialize(pinned)
  assert.equal(officeTrim(pinned,10),'winter')
  assert.equal(nextTrim(officeTrim(pinned,10)),'none')
  assert.equal(nextTrim('none'),'spring')
  assert.equal(nextTrim('summer'),'autumn')
  assert.equal(serialize(pinned),before)
  pinned.settings.edition='family'
  assert.equal(officeTrim(load(pinned),10),'summer')
  pinned.settings.edition='original'
  assert.equal(officeTrim(load(pinned),10),'winter')
})

test('每个版本的每一套穿搭都给衣橱大图和头像留有独立的裁切位置',()=>{
  for(const p of featured){
    for(const edition of ['family','original'] as const){
      for(const m of stylesFor(p,edition)){
        const x=portraitX(p,m,edition),face=faceFocus(p,m,edition)
        assert.ok(x>25&&x<90)
        assert.ok(face>0&&face<100)
      }
    }
  }
})

test('余额不足、重复点和非法搭配均不扣款，正好够买时不影响公司和回忆',()=>{
  const a=account(48)
  const g=launch(3)
  a.auto=saveTurn(g)
  const before=serialize(a)
  assert.equal(buyDress(a,'shen','winter'),a)
  assert.equal(buyDress(a,'du','work'),a)
  assert.equal(buyDress(a,'xia','cover'),a)
  assert.equal(equipDress(a,'shen','spring'),a)
  const b=buyDress(a,'shen','spring')
  assert.deepEqual(wallet(b),{earned:48,spent:48,refunds:0,balance:0})
  assert.equal(b.auto,a.auto)
  assert.equal(b.album,a.album)
  assert.equal(serialize(a),before)
  assert.equal(buyDress(b,'shen','spring'),b)
  assert.equal(buyDress(b,'shen','work'),b)
  const c=load(equipDress(b,'shen','spring'))
  assert.equal(styledArt(c,'shen'),'shen-spring')
  assert.equal(c.auto?.game.cash,g.cash)
  assert.deepEqual(c.album.frames,{})
  assert.equal(c.album.unlocked.some(k=>k==='shen-work'),false)
})

test('跨版本忆装，全部可购，全年龄模式不允许买、穿、收藏或计数原版特辑',()=>{
  let l=account(20000)
  const family=fresh()
  for(const p of featured){
    assert.equal(buyDress(family,p,'spring'),family)
    assert.equal(favoriteDress(family,p,'spring'),family)
    assert.equal(equipDress(family,p,'spring'),family)
    for(const m of stylesFor(p,'original')){
      if(!isAvailable(l,p,m))l=buyDress(l,p,m)
      assert.ok(isAvailable(l,p,m))
      l=load(equipDress(l,p,m))
      assert.equal(lookOn(l,p),m)
      assert.equal(l.album.pinned,p)
    }
    l=equipDress(l,p,'festival')
    l=equipDress(l,p,'winter',false)
    l=favoriteDress(l,p,'summer')
    l.settings.edition='family'
    assert.equal(lookOn(l,p),'festival')
    assert.equal(isAvailable(l,p,'winter'),false)
    assert.equal(equipDress(l,p,'winter'),l)
    l=load(equipDress(l,p,'after'))
    assert.equal(styledArt(l,p),p+'-after')
    l.settings.edition='original'
    assert.equal(lookOn(l,p),'winter')
    l=equipDress(l,p,'cover')
    assert.equal(lookOn(l,p),'cover')
  }
  assert.equal(collection(l).count,124)
  assert.equal(l.closet?.paid.length,94)
  assert.equal(l.closet?.favorites.length,8)
  assert.equal(wallet(l).spent,catalogue.reduce((sum,c)=>sum+c.cost,0))
  const {balance}=wallet(l)
  l.settings.edition='family'
  assert.equal(collection(l).count,92)
  assert.equal(wallet(load(l)).balance,balance)
})

test('剧情只返还一次提前购买费，购买不提前触发解锁、台词或结局',()=>{
  const original=account(200)
  const bought=buyDress(original,'shen','work')
  assert.equal(wallet(bought).balance,176)
  assert.deepEqual(bought.album,original.album)
  const g=launch(4)
  g.history.push(frame('shen-work','研发室','shen','再听一次。'))
  const l=load({...bought,album:remember(bought.album,g)})
  assert.ok(l.album.unlocked.includes('shen-work'))
  assert.equal(l.album.frames['shen-work']?.length,1)
  assert.deepEqual(wallet(l),{earned:200,spent:0,refunds:24,balance:200})
  assert.equal(buyDress(l,'shen','work'),l)
  assert.deepEqual(wallet({...l,album:remember(l.album,g)}),wallet(l))
  const unlocked={...original,album:l.album}
  assert.equal(buyDress(unlocked,'shen','work'),unlocked)
  assert.equal(wallet(unlocked).refunds,0)
})

test('只计实收，跨检查点、周初重排、不同的手动槽按同局最高累计补差',()=>{
  const g=launch(0)
  const planned=schedule(schedule(g,{id:'consult'}),{id:'pitch'})
  assert.equal(operatingIncome(planned).total,0)
  const d=reportWeek(g,'consult','rest')
  const n=operatingIncome(d).total
  assert.equal(n,60)
  const first=creditReceipts(fresh(),d)
  assert.equal(wallet(first).balance,n)
  const rewind=creditReceipts(first,g)
  for(const x of [d,reportWeek(g,'rest','pitch'),reportWeek(g,'rest','rest')]){
    assert.equal(creditReceipts(rewind,x),first)
  }
  const rerun=read(playWeek(planned))
  assert.ok(operatingIncome(rerun).total>n)
  const improved=creditReceipts(first,rerun)
  assert.equal(wallet(improved).balance,operatingIncome(rerun).total)
  const other=reportWeek(launch(4294967295),'consult','rest')
  const lib=fresh()
  lib.auto=saveTurn(d)
  lib.manual[0]=saveTurn(d)
  lib.manual[1]=saveTurn(rerun)
  lib.manual[2]=saveTurn(other)
  const restored=restoreLibrary(serialize(lib))!
  assert.deepEqual(wallet(restored),wallet(creditReceipts(improved,other)))
  assert.deepEqual(restoreLibrary(serialize(restored)),restored)
  assert.deepEqual(restored.auto,lib.auto)
  assert.equal(operatingIncome({...g,cash:g.cash+280,entries:['融资 +280 万']}).total,0)
})

test('旧版周报只回填可核实的历史回款，排除未到账的尾款、预订、融资、贴现和预支',()=>{
  const g=reportWeek(launch(7),'consult','pitch')
  const r=g.reports[0]
  const expected=weeklyReceipts(r)
  delete r.budget!.fees
  assert.equal(weeklyReceipts(r),expected)
  r.entries.push('品牌露出　知名度 +7 · 第 3 周签 12 批 · 服务费 28 万',
    '校时验收　资金 +28 万 · 认证 +5%','晶圆修复 · 望潮　授权转让 +15 万','燕尾港调谐　服务费 +6 万 · 每周收录 +1 段',
    '技术媒体 签约　服务费 +10 万 · 流片预订 +10 批','折青群岛 · 晴　收录 4 段 · 服务费 +20 万',
    '微澜 01 · 现场维保　用 1 批备件 · 口碑 +1 · 净收 6 万','回响 02 · 续交旧单　补交 4 批 · 周末实收 4 万',
    '微澜 01 · 授权托管　每周收取 2 万，不消耗库存','港口灯会　6 段灯路 · 合作费 +9 万',
    '结对试作 · 小声灯　码头夜班室 +12 万 · 士气 +6',
    '融资到账　+900 万','栖川桥检 · 预付款　+120 万','上周尾款到账　+7 万',
    '周末交付 · 8 批　合同额 24 万 · 封测与物流 −12 万 · 实收 5 万 · 下周收 7 万','委托完成 · 晨星　到账 31 万 · 口碑 +5')
  const extra=28+15+6+10+20+6+4+2+9+12
  Object.assign(r.budget!,{job:31,received:12,credit:80,sales:900,scheduled:1234})
  assert.equal(weeklyReceipts(r),expected+extra+43)
  delete r.budget
  assert.equal(weeklyReceipts(r),expected+extra+43)
  const old=restoreLibrary(serialize({...fresh(),auto:saveTurn(g)}))!
  assert.equal(wallet(old).balance,expected+extra+43)
  assert.equal(operatingIncome(bridgeSample()).total,0)
})

test('挑战线路含上周尾款和本周实收，自研只看已结算周，旧档无小事种子也能重读',()=>{
  const g=read(bridgeSample(true))
  Object.assign(g,{orders:9,stock:9})
  const first=reportWeek(g,'rest','rest')
  const paid=first.reports[0].budget!.received!
  assert.ok(paid>0&&first.ledger!.due>0)
  assert.equal(operatingIncome(first).orders,paid)
  const second=week(read(nextWeek(first)),'rest','rest')
  assert.equal(operatingIncome(second).orders,paid+first.ledger!.due)
  const legacy=structuredClone(first)
  delete legacy.daybook
  const copy=restoreLibrary(serialize({...fresh(),auto:saveTurn(legacy)}))!
  assert.equal(wallet(copy).balance,paid)
  assert.equal(creditReceipts(copy,legacy),copy)
  const active={...first,growth:newGrowth()}
  active.growth.receipts=68
  active.growth.history=[{week:first.week+1,receipts:38} as typeof active.growth.history[number]]
  assert.equal(operatingIncome(active).projects,30)
  active.growth.history[0].week--
  assert.equal(operatingIncome(active).projects,68)
})

test('一整局和长期经营都能赚取衣橱金，签约后读档与 12 周滚动记录不会丢账',()=>{
  let g=launch(1234),l=fresh()
  for(let w=1;w<=32;w++){
    const [a,b]=propose(g).plan
    const before=operatingIncome(g).total
    let n=playWeek(schedule(schedule(g,a),b))
    while(n.phase==='read'){
      assert.equal(operatingIncome(n).total,before)
      const q=n.script[0].options
      const pick=q?.findIndex(c=>c.effect?.flag==='fix')??-1
      n=advance(n,q?Math.max(0,pick):undefined)
    }
    assert.equal(n.phase,'report')
    l=creditReceipts(l,n)
    assert.equal(wallet(l).earned,operatingIncome(n).total)
    g=read(nextWeek(n))
  }
  g=continueCompany(g)
  assert.ok(g.growth?.after)
  const reports=JSON.stringify(g.reports),earned=wallet(l).earned
  for(let i=1;i<=40;i++){
    g=runCompanyWeek(g)
    assert.ok(isGame(g))
    l=creditReceipts(l,g)
    assert.equal(wallet(l).earned,earned+g.growth!.after!.corePaid!)
    assert.ok(wallet(l).earned>=earned+20*i)
  }
  assert.equal(g.growth!.history.length,12)
  assert.equal(JSON.stringify(g.reports),reports)
  assert.deepEqual(restoreLibrary(serialize({...l,auto:saveTurn(g)}))?.closet,l.closet)
})

test('拒收未知衣装、负数、透支、重复扣款、越权穿搭和错误的备份',()=>{
  const l=account(24)
  for(const bad of [
    {credited:{0:-1}},{credited:{'1e3':1}},{credited:{'-1':2}},{credited:{0:1.7}},
    {paid:['shen-work','shen-work']},{paid:['du-gala']},{paid:['lin-cover']},
    {paid:['xia-winter']},{special:{chi:'autumn'}},{special:{du:'cover'}},
    {favorites:['su-work']},{favorites:['gao-after']},{favorites:['chi-night','chi-night']}
  ])assert.equal(parseLibrary(serialize({...l,closet:{...l.closet!,...bad} as Library['closet']})),null)
  const copy=structuredClone(l)
  copy.album.wardrobe={tao:'field'}
  assert.equal(parseLibrary(serialize(copy)),null)
  const r=reportWeek(launch(10),'consult','rest')
  r.reports[0].budget!.fees=-1
  assert.equal(isGame(r),false)
})
