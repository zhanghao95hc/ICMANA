import { runFoundry } from './foundry.mjs'
import { runCompany } from './company.mjs'
// Release browser tests. No user profile or pre-existing player saves.
import { runCampaign,runLean } from './campaign.mjs'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import {browserTarget,observePage} from './browser-target.mjs'

const channel=process.env.BROWSER||'chrome'
const options=process.argv.slice(2)
const source=options.find(arg=>!arg.startsWith('--'))
const target=browserTarget(source)
const offline=target.protocol==='file:'
const manifest=JSON.parse(await readFile(new URL('../design/art-manifest.json',import.meta.url),'utf8'))
const costumes=JSON.parse(await readFile(new URL('../design/costumes.json',import.meta.url),'utf8'))
const actors=JSON.parse(await readFile(new URL('../design/sprites.json',import.meta.url),'utf8'))
const browser=await chromium.launch({channel,headless:true})
const ctx=await browser.newContext({
  offline,hasTouch:options.includes('--foundry'),viewport:{width:1366,height:768},acceptDownloads:true,locale:'zh-CN',reducedMotion:'reduce'
})
const p=await ctx.newPage()
p.setDefaultTimeout(8500)
const {issues,requests}=observePage(p,target)
const button=(name,where=p)=>where.getByRole('button',{name,exact:typeof name==='string'})
const click=(name,where)=>button(name,where).click()
const tab=name=>click(name,p.locator('.brief-panel .tabs'))
async function read(pick=0){
  for(let i=0;i<18;i++){
    if(!await p.locator('.reading').count())return
    const choices=p.locator('.choices button')
    if(await choices.count()){
      const solve=p.getByRole('button',{name:/分开指示灯和模拟前端的回流路径/})
      if(await solve.count())await solve.click()
      else await choices.nth(pick).click()
    }
    else await click('快进')
  }
  throw Error('剧情未结束')
}
async function download(){
  const pending=p.waitForEvent('download')
  await click('导出备份')
  return JSON.parse(await readFile(await (await pending).path(),'utf8'))
}
async function exportBackup(){
  await click('菜单')
  await click('保存进度')
  const backup=await download()
  await click('关闭')
  await click('返回游戏')
  return backup
}
async function advance(week){
  await click('推进本周')
  await read()
  if(week===3)
    assert.match(await p.locator('.customer-note').innerText(),/小外孙/)
  await click(/进入第.*周/)
}
async function wardrobe(){
  await click('菜单')
  await click('回到主菜单')
  await click('角色衣橱')
  const cast={shen:'沈知微',xia:'夏岚',xu:'许曼宁',lin:'林听雨',chi:'池晚晴',tao:'陶映',du:'杜若',su:'苏棠'}
  const images=new Set()
  for(const [label,prefix] of [['全年龄版','family-'],['原版','']]){
    await click(label)
    for(const [id,name] of Object.entries(cast)){
      await click(name,p.locator('.look-cast'))
      for(const [scene,look] of [['下班以后','after'],['港口灯会','festival']]){
        await click(scene,p.locator('.outfit-tiles'))
        await click('看原图')
        const key=prefix+id+'-'+look
        const actual=await p.locator('.closet-full img').evaluate(async (img,path)=>{
          await img.decode()
          const url=window.siliconMedia?.[path]??new URL(path,document.baseURI).href
          return [img.currentSrc===url,img.naturalWidth,img.naturalHeight]
        },'art/'+key+'.webp')
        const source=manifest.find(entry=>entry.id===key)
        assert.deepEqual(actual,[true,source.width,source.height],label+name+scene)
        images.add(source.sha256)
        await click('返回衣橱')
      }
    }
    if(prefix){
      // Playing through week 23 and closet preview in the default edition must
      // leave every alternate portrait undecoded until the player opts in.
      const original=manifest.filter(f=>/^art-source\/(cast|seasons)\//.test(f.original))
        .flatMap(f=>(f.proof?['art/','proofs/']:['art/']).map(prefix=>prefix+f.id+'.webp'))
      original.push(...costumes.filter(f=>f.edition==='original').map(f=>'costumes/'+f.id+'.webp'))
      if(offline)assert.equal(await p.evaluate(keys=>keys.every(key=>typeof Object.getOwnPropertyDescriptor(window.siliconMedia,key)?.get==='function'),original),true)
      else assert.deepEqual(original.filter(path=>requests.has(new URL(path,target).href)),[])
    }
  }
  assert.equal(images.size,32)
  await click('设为主视觉')
  await p.reload()
  await button('继续游戏').waitFor()
  assert.equal(await p.locator('main').getAttribute('data-edition'),'original')
  const selected=path=>p.locator('.title-screen .backdrop img:not(.past)').evaluate(async(el,key)=>{
    await el.decode()
    return el.currentSrc===(window.siliconMedia?.[key]??new URL(key,document.baseURI).href)
  },path)
  assert.ok(await selected('art/su-festival.webp'))
  await click('角色衣橱')
  await click('全年龄版')
  await click('关闭')
  assert.ok(await selected('art/family-su-festival.webp'))
}
async function smoke(){
  await click('开始游戏')
  await read()
  await click('全部功能')
  await click('安排工位')
  for(const name of ['沈知微','夏岚','林听雨','许曼宁']){
    await click('选中'+name)
    await click('试摆心愿')
  }
  await click('装修')
  await p.locator('.sketchbook summary').click()
  await click('保存图纸 1')
  await click('应用布置')
  await click('确认应用')
  const initial=await exportBackup()
  assert.equal(initial.auto.game.cash,288)
  assert.equal(initial.layouts.bay[0].w,10)
  await click('经营简报')
  await tab('限时委托')
  await click(/^签约 · 一台不会吵醒人的钟/)
  await click('确认签约')
  for(let week=1;week<=3;week++){
    if(week>1)await click('经营简报')
    await tab('本周建议')
    await click('填入空闲日程')
    await advance(week)
  }
  const result=await exportBackup()
  assert.equal(result.auto.game.agreements[0].result,'paid')
  assert.equal(result.auto.game.wishes.shen,2)
  assert.equal(result.auto.game.company.workplace.floors.bay.owned.owl,1)
  await click('菜单')
  await click('回到主菜单')
  await click('标准经营')
  await click('创业挑战')
  assert.equal(await button(/候鸟归航|双城来信|独立开始/).count(),0)
  await click('开始游戏')
  await click('开始游戏',p.getByRole('dialog',{name:'开启新故事'}))
  await read()
  for(let w=1;w<=22;w++){
    await click('经营简报')
    await click('填入空闲日程')
    await click('推进本周')
    if(await button('仍然推进').count())await click('仍然推进')
    await read()
    assert.equal(await button('查看结局').count(),0)
    await click(/进入第.*周/)
    await read()
  }
  const relay=await exportBackup()
  assert.equal(relay.auto.weekStart.week,23)
  assert.equal(relay.auto.game.products.length,2)
  assert.equal(relay.auto.game.cash,relay.auto.game.reports.at(-1).after.cash+96)
  await click('下班以后')
  await click(/^沈知微 · /,p.locator('.night-grid'))
  await read(1)
  await click('群岛海图')
  await click('在燕尾港建站')
  await click(/拾音调谐/)
  await click(/频格 4，/)
  await click('带宽 3')
  await click('增益 3')
  await click('写入芯片')
  await click('返回工作室')
  for(const [width,height] of [[320,568],[390,844],[667,375],[1280,720]]){
    await p.setViewportSize({width,height})
    await click('经营简报')
    for(const name of ['本周建议','限时委托','工位心愿','收支账本','产品线']){
      await tab(name)
      const delta=await p.locator('.brief-panel .scroll').evaluate(s=>s.scrollWidth-s.clientWidth)
      assert.ok(delta<=1,name+' 在 '+width+' 像素宽度下横向溢出 '+delta+' 像素')
    }
    await click('关闭')
  }
  const tuned=await exportBackup()
  assert.ok(tuned.auto.game.isles.stations[0].tuned)
  assert.equal(tuned.auto.game.evenings.length,1)
  assert.deepEqual(tuned.auto.weekStart,relay.auto.weekStart)
  await p.reload()
  await click('继续游戏')
  await click('菜单')
  await click('重排本周')
  await click('回到周初')
  const reset=await exportBackup()
  assert.deepEqual(reset.auto.game,relay.auto.weekStart)
  assert.ok(reset.album.unlocked.includes('shen-after'))
  assert.deepEqual(reset.auto.game.isles.stations,[])
  assert.deepEqual(reset.layouts,initial.layouts)
  await wardrobe()
}
try{
  await p.goto(target.href)
  await button('开始游戏').waitFor()
  assert.equal(await p.locator('main').getAttribute('data-edition'),'family')
  const campaign=options.includes('--campaign')
  if(options.includes('--foundry'))await runFoundry({p,button,click,read,exportBackup})
  else if(options.includes('--company'))await runCompany({p,button,click,read,download})
  else if(campaign&&options.includes('--lean'))await runLean({p,button,click,tab,read,download})
  else if(campaign)await runCampaign({p,button,click,tab,read,download,outer:options.includes('--outer'),lights:options.includes('--lights'),trial:options.includes('--trial')})
  else await smoke()
  const expected=[...manifest.map(f=>'art/'+f.id+'.webp'),...manifest.filter(f=>f.proof).map(f=>'proofs/'+f.id+'.webp'),...actors.map(f=>'actors/'+f.id+'.webp'),...costumes.map(f=>'costumes/'+f.id+'.webp')]
  const count=await p.evaluate(async list=>{
    await document.fonts.ready
    const files=list??Object.keys(window.siliconMedia).filter(k=>k.endsWith('.webp'))
    for(const k of files){
      const img=new Image()
      img.src=list?k:window.siliconMedia[k]
      await img.decode()
      if(!img.naturalWidth||!img.naturalHeight)throw Error('无法读取 '+k)
    }
    return files.length
  },offline?null:expected)
  assert.equal(count,expected.length)
  assert.deepEqual(issues,[])
  console.log(channel, browser.version(), offline?fileURLToPath(target):target.href, count+' 张图像，'+(options.includes('--foundry')?'拼片、推演、签收、留影、灯下故事与复盘通过。':options.includes('--company')?'扩招、调度、自研、发行与长期经营通过。':campaign&&options.includes('--lean')?'小团队双路线、手动分歧与结局存档通过。':campaign?'连续经营 32 周与一次终局通过。':'交互、周初回退与双版 32 张新衣装通过。'))
}finally{
  await ctx.close()
  await browser.close()
}
