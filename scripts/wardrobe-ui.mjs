// Use the ordinary player screens and exported v1 backups. No debug routes.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {browserTarget,observePage} from './browser-target.mjs'
import {fresh,parseLibrary,serialize} from '../src/storage.ts'
import {catalogue,collection,dressName,stylesFor,wallet} from '../src/wardrobe.ts'
import {featured,profiles} from '../src/model.ts'
import {isSeason,postcards,seasons} from '../src/seasons.ts'
import {cityRoll} from '../src/cityRoll.ts'
import {trimName} from '../src/gardenFrame.ts'

const target=browserTarget(process.argv[2])
const channel=process.env.BROWSER||'chrome'
const offline=target.protocol==='file:'
const browser=await chromium.launch({channel,headless:true})
const ctx=await browser.newContext({hasTouch:true,offline,locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true,viewport:{width:1440,height:860}})
const p=await ctx.newPage()
const {issues,requests}=observePage(p,target)
p.setDefaultTimeout(12500)
p.setDefaultNavigationTimeout(50000)
const at=selector=>p.locator(selector)
const button=(name,parent=p)=>parent.getByRole('button',{name,exact:typeof name==='string'})
async function tap(name,parent){
  await button(name,parent).tap()
  // Confirmation closes after the writer lock and read-back complete.
  if(name==='确认购买')await at('.newly-bought').waitFor()
  if(name==='换上')await at('.outfit-title em').filter({hasText:'穿着中'}).waitFor()
  if(name==='收藏衣装')await button('取消收藏').waitFor()
  if(name==='位置 01 空')await button(/位置 01 第/).waitFor()
}
const key=name=>p.keyboard.press(name)
const ready=()=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))})
const album=at('.album')
const rack=at('.outfit-tiles')
const index=at('.dress-index')
const balance=async value=>assert.equal((await at('.coin-balance b').innerText()).replaceAll(',',''),String(value))
async function fit(...classes){
  const initial=p.viewportSize()
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1440,860],[1680,720]]){
    await p.setViewportSize({width,height});await ready()
    const bad=await p.evaluate(sels=>sels.flatMap(sel=>Array.from(document.querySelectorAll(sel)).filter(el=>{
      const r=el.getBoundingClientRect()
      return r.width&&Math.max(-r.left,-r.top,r.right-innerWidth,r.bottom-innerHeight,el.scrollWidth-el.clientWidth)>2
    }).map(el=>sel+' '+el.className+' '+JSON.stringify(el.getBoundingClientRect()))),classes)
    assert.deepEqual(bad,[],width+'×'+height+' 溢出 '+bad)
  }
  await p.setViewportSize(initial);await ready()
}
async function expectedPhoto(locator,id,dir='art'){
  const result=await locator.evaluate(async(i,path)=>{
    await i.decode()
    return i.currentSrc===(window.siliconMedia?.[path]??new URL(path,document.baseURI).href)&&i.naturalWidth>=(path.startsWith('proofs/')?384:1500)
  },dir+'/'+id+'.webp')
  assert.ok(result,'画面不符 '+id)
}
async function exportData(inGame=false,manual=false){
  if(inGame){await tap('菜单');await tap('保存进度')}
  else await tap('读取存档')
  if(manual)await tap('位置 01 空')
  const pending=p.waitForEvent('download')
  await tap('导出备份')
  const file=await pending
  const save=parseLibrary(await readFile(await file.path(),'utf8'))
  assert.ok(save)
  await tap('关闭')
  if(inGame)await tap('返回游戏')
  return save
}
async function importData(data){
  await tap('读取存档')
  const pending=p.waitForEvent('filechooser')
  await tap('导入')
  await (await pending).setFiles({name:'完整衣橱.json',mimeType:'application/json',buffer:Buffer.from(serialize(data))})
  await tap('确认导入')
  await button('角色衣橱').waitFor()
}
async function read(){
  for(let i=0;i<40&&await at('.reading').count();i++){
    const answers=at('.choices button')
    if(await answers.count())await answers.first().tap()
    else await tap('快进')
  }
  assert.equal(await at('.reading').count(),0)
}
async function officeWeek(date=false){
  await tap('公司经营');await tap('技术外包')
  if(date){await tap('私人邀约');await tap('沈知微',at('.cast-grid'));await tap('发出邀约')}
  else{await tap('公司经营');await tap('客户路演')}
  await tap('推进本周');await read();await button('前往角色衣橱').waitFor()
}

async function gallery(){
  await tap('回忆相册');await tap('城市底片')
  assert.equal(await album.locator('.roll-grid button').count(),8)
  await fit('.roll-grid','.album-tabs','.album-main')
  await tap(cityRoll[0].name)
  for(const item of cityRoll){
    await expectedPhoto(at('.closet-full img'),item.id)
    assert.equal(await at('.roll-caption p').innerText(),item.story)
    await tap('下一张')
  }
  await tap('放大细节')
  await fit('.detail-tips','.fitting-tools')
  const pan=at('.print-detail')
  const x=await pan.evaluate(el=>el.scrollLeft)
  await key('ArrowLeft')
  assert.ok(await pan.evaluate(el=>el.scrollLeft)<x)
  await key('Escape');await key('Escape')
  await tap('沈知微',album)
  await album.locator('.linked-look').first().tap()
  assert.equal(await at('.closet').getAttribute('data-look'),'work')
  await tap('如何赚取衣橱金')
  assert.match(await at('.sheet-wallet').innerText(),/技术外包/)
  await tap('返回衣橱');await tap('全员图鉴')
  assert.equal(await index.locator('.index-grid button').count(),92)
  await fit('.dress-index','.index-grid','.index-tools')
  await tap('欣赏已拥有的立绘',index)
  await expectedPhoto(at('.closet-full img'),'family-shen-cover')
  await key('ArrowLeft');await expectedPhoto(at('.closet-full img'),'family-su-festival')
  await key('Escape')
  assert.equal(await index.isVisible(),true)
  await tap('买得起',index)
  assert.equal(await button('欣赏已拥有的立绘',index).count(),0)
  assert.match(await index.innerText(),/再攒 24/)
  await tap('退出图鉴');await tap('关闭');await tap('关闭')
  // The first-player path is family edition throughout. Even opening the
  // entire index cannot decode a single original portrait or its thumbnail.
  const paths=catalogue.flatMap(c=>['art/','proofs/'].map(f=>f+c.id+'.webp'))
  if(offline)assert.ok(await p.evaluate(list=>list.every(k=>!!Object.getOwnPropertyDescriptor(window.siliconMedia,k)?.get),paths))
  else assert.deepEqual(paths.filter(k=>requests.has(new URL(k,target).href)),[])
  console.log('城市底片、相册跳转、92 套全年龄图鉴及原版隔离通过')
}

async function spend(){
  await tap('角色衣橱');await tap('原版')
  await tap('初约',rack);await tap('收藏衣装');await tap('关闭')
  await tap('开始游戏');await read()
  const initial=await exportData(true,true)
  assert.equal(initial.manual[0].game.week,1)
  await officeWeek()
  const before=await exportData(true)
  assert.equal(wallet(before).balance,86)
  assert.match(await at('.closet-link').innerText(),/可以购买/)
  await tap('前往角色衣橱')
  assert.equal(await at('.closet').getAttribute('data-look'),'date')
  await balance(86)
  await tap('衣橱金明细');await tap('按预算选购')
  assert.equal(await index.locator('.index-grid button').count(),collection(before).affordable)
  const amounts=async()=>(await index.locator('.index-photo b').allInnerTexts()).map(Number)
  const costs=await amounts()
  assert.deepEqual(costs,[...costs].sort((a,b)=>a-b))
  assert.equal(await index.locator('.index-grid').evaluate(el=>el.scrollTop),0)
  await tap('切换排序',index)
  assert.deepEqual(await amounts(),[...costs].reverse())
  await tap('收藏',index)
  await index.locator('.index-grid button').tap()
  await tap('购买立绘');await fit('.sheet-purchase','.bill-item','.bill-balance','.sheet-purchase footer')
  await tap('取消');await balance(86)
  await tap('购买立绘');await tap('确认购买');await balance(30)
  await tap('换上');await tap('关闭')
  const purchase=await exportData(true)
  assert.deepEqual(purchase.auto,before.auto)
  assert.deepEqual(purchase.manual,before.manual)
  assert.deepEqual(purchase.album.unlocked,before.album.unlocked)
  assert.deepEqual(purchase.closet.paid,['shen-date'])
  await p.reload();await tap('继续游戏')
  await tap('重排本周');await tap('回到周初')
  await button('办公室全景').waitFor()
  await key('i');await balance(30)
  assert.equal(await at('.closet').getAttribute('data-look'),'date')
  await tap('关闭');await officeWeek()
  const replay=await exportData(true)
  assert.equal(wallet(replay).balance,30)
  await tap('菜单');await tap('读取存档');await tap('位置 01 第 1 周');await tap('读取')
  await officeWeek(true)
  const date=await exportData(true)
  assert.deepEqual(wallet(date),{earned:86,spent:0,refunds:56,balance:86})
  assert.ok(date.album.unlocked.includes('shen-date'))
  await tap('前往角色衣橱')
  await tap('衣橱金明细');await tap(/购买记录/)
  assert.match(await at('.payment').innerText(),/已返还 \+56/)
  await at('.payment').tap()
  assert.equal(await at('.closet').getAttribute('data-look'),'date')
  await tap('雨落第一轨',rack)
  await tap(/四季明信片/)
  assert.equal(await button('保存明信片').count(),0)
  await tap('收好明信片')
  await tap('购买立绘');await tap('确认购买');await balance(38)
  await tap('设为主视觉')
  const complete=await exportData(true)
  assert.equal(wallet(complete).balance,38)
  await tap('菜单');await tap('回到主菜单')
  await p.reload();await button('继续游戏').waitFor()
  await expectedPhoto(at('.title-screen .backdrop img:not(.past)'),'shen-spring')
  await importData(complete)
  assert.deepEqual((await exportData()).closet,complete.closet)
  console.log('首周回款 86，取消、购买、换上、周初回退、手动读档、约会返还 56、设为主视觉和导入导出通过')
}

async function catalogueRun(){
  // A dedicated test library covering all costs. Nothing is written to a
  // user's browser profile. The only purchases go through the real dialog.
  const source=fresh()
  source.settings.edition='original'
  source.settings.reduce=true
  source.closet={credited:{'42':10000},special:{},paid:[],favorites:[]}
  await importData(source)
  await tap('角色衣橱');await tap('全员图鉴')
  await fit('.dress-index','.index-tools','.index-grid','.dress-index header')
  assert.equal(await index.locator('.index-grid button').count(),124)
  await tap('四季',index)
  assert.equal(await index.locator('.index-grid button').count(),32)
  await tap('退出图鉴')
  let coins=10000,paid=0
  for(const person of featured){
    await tap(profiles[person].name,at('.look-cast'))
    const all=button('全部',at('.outfit-filters'))
    if(await all.getAttribute('aria-pressed')!=='true')await all.tap()
    const order=stylesFor(person,'original')
    assert.equal(await rack.locator('button').count(),order.length)
    for(const {p:owner,m,id,cost} of catalogue.filter(c=>c.p===person)){
      const tile=rack.locator('button').nth(order.indexOf(m))
      await tile.tap()
      await expectedPhoto(tile.locator('img'),id,'proofs')
      assert.equal(await at('.outfit-title h3').innerText(),dressName(owner,m))
      if(cost){
        await tap('购买立绘');await tap('确认购买')
        coins-=cost;paid++
        await balance(coins)
        assert.equal(await button('购买立绘').count(),0)
      }
      if(isSeason(m)){
        await tap('看原图');await expectedPhoto(at('.closet-full img'),id)
        await tap('返回衣橱')
      }
    }
    await tap(/四季明信片/)
    assert.equal(await at('.season-paper h3').innerText(),postcards[person].title)
    if(person==='shen'||person==='su')await fit('.sheet-postcard','.season-prints','.sheet-postcard footer')
    const download=p.waitForEvent('download')
    await tap('保存明信片')
    const card=await download
    assert.equal(card.suggestedFilename(),'心动阈值-'+profiles[person].name+'-四季明信片-'+postcards[person].title+'.png')
    const meta=await sharp(await readFile(await card.path())).metadata()
    assert.deepEqual([meta.format,meta.width,meta.height],['png',2048,1440])
    await tap('翻到冬装');await tap('换上')
    assert.equal(await at('.closet').getAttribute('data-look'),'winter')
  }
  assert.equal(paid,94)
  await tap('设为主视觉')
  const finale=await exportData()
  assert.equal(wallet(finale).balance,coins)
  assert.equal(collection(finale).count,124)
  assert.equal(Object.keys(finale.closet.special).length,8)
  assert.deepEqual(finale.album.unlocked,source.album.unlocked)
  await p.reload();await button('角色衣橱').waitFor()
  await expectedPhoto(at('.title-screen .backdrop img:not(.past)'),'su-winter')
  await tap('角色衣橱');await tap('全年龄版')
  assert.equal(await at('.closet').getAttribute('data-look'),'cover')
  await expectedPhoto(at('.closet-photo img'),'family-su-cover')
  await tap('衣橱金明细');await tap(/购买记录/)
  assert.equal(await at('.payments li').count(),94)
  assert.equal(await at('.payments button:disabled img').count(),0)
  assert.equal(await at('.payments button:disabled').count(),32)
  await tap('返回衣橱')
  await tap('原版')
  await expectedPhoto(at('.closet-photo img'),'su-winter')
  await tap('四季',at('.outfit-filters'))
  await tap('看原图')
  await key('ArrowRight');await expectedPhoto(at('.closet-full img'),'su-spring')
  await key('Escape')
  await tap('全员图鉴');await tap('四季',index)
  await tap('欣赏已拥有的立绘',index)
  await key('ArrowLeft');await expectedPhoto(at('.closet-full img'),'du-winter')
  await tap('隐藏界面')
  await key('Escape')
  await tap('返回全员图鉴')
  assert.equal(await index.locator('.index-grid button').count(),32)
  await key('Escape')
  assert.equal(await at('.closet').getAttribute('data-look'),'spring')
  await tap('关闭')
  await tap('开始游戏');await read()
  await tap('私人邀约');await tap('夏岚',at('.cast-grid'));await tap('查看夏岚的衣橱')
  await expectedPhoto(at('.closet-photo img'),'xia-winter')
  await tap('关闭');await tap('关闭')
  await tap('办公室全景')
  const floor=at('.floor-viewport')
  assert.equal(await floor.getAttribute('data-trim'),trimName.winter)
  for(const trim of ['none',...seasons]){
    await tap('切换窗饰')
    assert.equal(await floor.getAttribute('data-trim'),trimName[trim])
  }
  await tap('切换窗饰');await tap('返回经营')
  assert.equal(await floor.getAttribute('data-trim'),trimName.winter)
  const journal=await exportData(true)
  assert.equal(wallet(journal).balance,coins)
  assert.equal(journal.album.pinned,'su')
  console.log('124 套图鉴、94 笔逐件确认、32 幅原图、8 封四季明信片、版本切换和窗饰联动通过')
}
try{
  await p.goto(target.href)
  await gallery()
  await spend()
  await catalogueRun()
  assert.deepEqual(issues,[])
  if(offline)assert.deepEqual([...requests],[target.href])
  console.log(channel,browser.version(),target.href,'四季衣橱通过')
}catch(e){
  console.error((await p.locator('body').innerText()).slice(-420),issues)
  throw e
}finally{await browser.close()}
