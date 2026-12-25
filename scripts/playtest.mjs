// Offline release smoke test. No server, profile or existing player saves.
import { runCampaign } from './campaign.mjs'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const channel=process.env.BROWSER||'chrome'
const options=process.argv.slice(2)
const source=options.find(arg=>!arg.startsWith('--'))
const target=source?pathToFileURL(resolve(source)):new URL('../心动阈值.html',import.meta.url)
const manifest=JSON.parse(await readFile(new URL('../design/art-manifest.json',import.meta.url),'utf8'))
const actors=JSON.parse(await readFile(new URL('../design/sprites.json',import.meta.url),'utf8'))
const browser=await chromium.launch({channel,headless:true})
const ctx=await browser.newContext({
  offline:true,viewport:{width:1366,height:768},acceptDownloads:true,locale:'zh-CN',reducedMotion:'reduce'
})
const p=await ctx.newPage()
p.setDefaultTimeout(8500)
const issues=[]
p.on('pageerror',e=>issues.push(e.message))
p.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning')issues.push(msg.text().slice(0,120))})
p.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))issues.push(r.url().slice(0,128))})
const button=(name,where=p)=>where.getByRole('button',{name,exact:typeof name==='string'})
const click=(name,where)=>button(name,where).click()
const tab=name=>click(name,p.locator('.brief-panel .tabs'))
async function read(pick=0){
  for(let i=0;i<18;i++){
    if(!await p.locator('.reading').count())return
    const choices=p.locator('.choices button')
    if(await choices.count())await choices.nth(pick).click()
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
async function smoke(){
  await click('开始游戏')
  await read()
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
  await click('候鸟归航')
  await click('独立开始')
  await read()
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
    for(const name of ['本周建议','限时委托','工位心愿','收支账本']){
      await tab(name)
      const delta=await p.locator('.brief-panel .scroll').evaluate(s=>s.scrollWidth-s.clientWidth)
      assert.ok(delta<=1,name+' 在 '+width+' 像素宽度下横向溢出 '+delta+' 像素')
    }
    await click('关闭')
  }
  const tuned=await exportBackup()
  assert.ok(tuned.auto.game.isles.stations[0].tuned)
  assert.equal(tuned.auto.weekStart.cash,150)
  await p.reload()
  await click('继续游戏')
  await click('菜单')
  await click('重排本周')
  await click('回到周初')
  const reset=await exportBackup()
  assert.equal(reset.auto.game.cash,150)
  assert.deepEqual(reset.auto.game.isles.stations,[])
  assert.deepEqual(reset.layouts,initial.layouts)
}
try{
  await p.goto(target.href)
  await button('开始游戏').waitFor()
  assert.equal(await p.locator('main').getAttribute('data-edition'),'family')
  const campaign=options.includes('--campaign')
  if(campaign)await runCampaign({p,button,click,tab,read,download,outer:options.includes('--outer')})
  else await smoke()
  const count=await p.evaluate(async()=>{
    await document.fonts.ready
    const files=Object.keys(window.siliconMedia).filter(k=>k.endsWith('.webp'))
    for(const k of files){
      const img=new Image()
      img.src=window.siliconMedia[k]
      await img.decode()
      if(!img.naturalWidth||!img.naturalHeight)throw Error('无法读取 '+k)
    }
    return files.length
  })
  assert.equal(count,manifest.length+actors.length)
  assert.deepEqual(issues,[])
  console.log(channel, browser.version(), fileURLToPath(target), count+' 张图像，'+(campaign?'完整三章通过。':'离线交互与周初回退通过。'))
}finally{
  await ctx.close()
  await browser.close()
}
