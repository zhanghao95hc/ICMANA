// Smoke the visible controls on touch-capable and keyboard layouts.
// Defaults to the shipping HTML with all network traffic disabled.
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {browserTarget,observePage} from './browser-target.mjs'
import {chromium} from 'playwright-core'
import sharp from 'sharp'

const target=browserTarget(process.argv[2])
const offline=target.protocol==='file:'
const channel=process.env.BROWSER||'chrome'
const browser=await chromium.launch({channel,headless:true})
const ctx=await browser.newContext({hasTouch:true,viewport:{width:390,height:844},offline,locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true})
const p=await ctx.newPage()
p.setDefaultTimeout(9000)
const {issues}=observePage(p,target)
const btn=(name,where=p)=>where.getByRole('button',{name,exact:typeof name==='string'})
const tap=(name,where)=>btn(name,where).tap()
const resize=(width,height)=>p.setViewportSize({width,height})
const once=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
const sizes=[[320,568],[390,844],[568,320],[844,390],[1024,768],[1440,860],[1680,720]]
async function fits(selector){
  const el=p.locator(selector).first()
  await el.waitFor()
  const prev=p.viewportSize()
  for(const [width,height] of sizes){
    await resize(width,height)
    await once()
    const delta=await el.evaluate(root=>{
      const r=root.getBoundingClientRect()
      return Math.ceil(Math.max(-r.left,r.right-innerWidth,-r.top,r.bottom-innerHeight,root.scrollWidth-root.clientWidth))
    })
    assert.ok(delta<=2,selector+' protrudes by '+delta+'px at '+width+'x'+height)
  }
  await resize(prev.width,prev.height)
}

// Chromium touch input exercises the same native pointer/swipe sequence as
// the page, without adding debug hooks to the player or modifying a save.
async function swipeLeft(){
  const client=await ctx.newCDPSession(p)
  const dispatch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:410}]:[]})
  try{
    await dispatch('touchStart',330)
    for(const x of [264,183,118,52])await dispatch('touchMove',x)
    await dispatch('touchEnd')
  }finally{await client.detach()}
}

async function album(){
  await fits('.title-screen')
  assert.equal(await p.locator('.cover-cast button').count(),8)
  await tap('切换至池晚晴')
  assert.equal(await p.locator('.who strong').innerText(),'池晚晴')
  await tap('角色衣橱')
  await tap('只看可试穿')
  assert.equal(await p.locator('.outfit-tiles button').count(),4)
  await tap('日常',p.locator('.outfit-tiles'))
  await tap('看原图')
  await swipeLeft()
  await p.locator('.fitting-info small').filter({hasText:'02 / 04'}).waitFor()
  await tap('隐藏界面')
  await tap('恢复界面')
  await p.keyboard.press('ArrowLeft')
  await tap('上一套')
  await p.locator('.fitting-info small').filter({hasText:'04 / 04'}).waitFor()
  await tap('返回衣橱')
  await tap('关闭')
  await tap('回忆相册')
  await tap('只看已收藏')
  assert.equal(await p.locator('.photo-grid button:disabled').count(),0)
  await p.locator('.photo-grid button:enabled').first().tap()
  await tap('隐藏界面')
  await tap('恢复界面')
  await tap('关闭照片')
  assert.equal(await btn('只看已收藏').getAttribute('aria-pressed'),'true')
  assert.equal(await p.locator('.photo-grid .selected-print:focus').count(),1)
  await tap('关闭')
  await tap('游戏设置')
  await tap('大')
  await tap('即显')
  await fits('.preferences')
  await tap('关闭')
  await tap('开始游戏')
  await tap('快进')
  await btn('阅读记录').waitFor()
  await fits('.read-copy')
  for(const [w,h] of sizes){
    await resize(w,h)
    const room=await p.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect()
      const [text,options,footer,header]=['.speech','.choices','.read-footer','.place'].map(box)
      return Math.min(Math.max(text.top-options.bottom,options.top-text.bottom),
        footer.top-Math.max(text.bottom,options.bottom),Math.min(text.top,options.top)-header.bottom)
    })
    assert.ok(room>=-1,'text overlapped at '+w+'x'+h)
  }
  await resize(390,844)
  await tap('阅读记录')
  const field=p.getByRole('textbox',{name:'搜索阅读记录'})
  await field.fill('芯片')
  assert.ok(await p.locator('.transcript mark').count()>0)
  await tap('清空搜索')
  await tap('关闭')
  await btn(/接下内湾试点/).tap()
  await read()
  await btn('办公室全景').waitFor()
}

async function read(){
  for(let step=0;step<28;step++){
    if(!await p.locator('.reading').count())return
    const options=p.locator('.choices button')
    if(await options.count())await options.first().tap()
    else await tap('快进')
  }
  throw new Error('Dialogue did not yield to the office or report')
}

async function postcard(){
  await tap('办公室全景')
  await tap('只看窗外')
  await tap('明信片')
  await tap('切换光照')
  const take=async ()=>{
    await once()
    const pending=p.waitForEvent('download')
    await tap('拍照')
    const d=await pending
    const png=await readFile(await d.path())
    const meta=await sharp(png).metadata()
    assert.ok(meta.format==='png'&&meta.width>=320&&meta.height>=250)
    return [d.suggestedFilename(),png]
  }
  const [stamp,a]=await take()
  assert.match(stamp,/窗外-明信片\.png$/)
  await tap('明信片')
  const [plain,b]=await take()
  assert.match(plain,/窗外\.png$/)
  assert.ok(!a.equals(b))
  await tap('回到室内')
  await tap('返回经营')
}

const company=p.locator('.v-firm')
const section=label=>tap(label,company.locator('nav'))
async function save(){
  await tap('菜单')
  await tap('保存进度')
  const pending=p.waitForEvent('download')
  await tap('导出备份')
  const data=JSON.parse(await readFile(await (await pending).path(),'utf8'))
  await tap('关闭')
  await tap('返回游戏')
  return data.auto.game
}

async function explore(){
  const before=await save()
  await tap('公司管理')
  await section('园区扩招')
  await tap('园区楼层导览')
  const park=p.getByRole('dialog',{name:'园区楼层导览'})
  await tap('夜景',park)
  await tap('扩租预览',park)
  await tap(/1 层/,park)
  await fits('.park-sheet')
  await tap('关闭楼层导览')
  await section('自主项目')
  assert.equal(await p.locator('.v-library button').count(),8)
  await tap('查看样片')
  await tap('分层')
  // The caption below the model scrolls. Its interactive controls must fit.
  await fits('.part-inspect .sample-view')
  const model=p.locator('.sample-board canvas')
  await model.focus()
  await once()
  const view=async()=>{
    const png=await model.evaluate(el=>el.toDataURL().split(',')[1])
    return sharp(Buffer.from(png,'base64')).resize(120,96,{fit:'fill'}).ensureAlpha().raw().toBuffer()
  }
  // Different canvas backends can differ at a few antialiased edge pixels.
  const distance=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length
  const pose=await view()
  await p.keyboard.press('ArrowLeft')
  await once()
  const moved=distance(pose,await view())
  assert.ok(moved>1,'No keyboard rotation')
  await tap('复位视角')
  await once()
  const restored=distance(pose,await view())
  assert.ok(restored<Math.min(.5,moved/10),'Rotation did not reset: '+restored)
  await tap('收起样片')
  await tap('完成管理')
  assert.deepEqual(await save(),before,'A visual preview changed the game')
}

// Cover the planner in the same real game used for the market smoke test.
// The draft and a dismissed confirmation must leave the backup unchanged.
async function previewWeek(){
  const before=await save()
  await tap('周计划')
  await fits('.week-desk')
  await tap('交换前后半周')
  assert.match(await p.locator('.draft-note').innerText(),/需设计 30%/)
  await tap('编辑方案 B')
  await tap('查看周末预估')
  await tap('回到编辑')
  await tap('结对试作')
  await tap('沈知微的试作')
  await tap('一起开工')
  await btn('确认开工').waitFor()
  await p.keyboard.press('Escape')
  assert.equal(await btn('一起开工').evaluate(el=>el===document.activeElement),true)
  await tap('关闭')
  assert.deepEqual(await save(),before,'A rejected trial or draft changed the game')
}

async function trialWeeks(){
  const note='和听雨去车站试一下雨天触控'
  const before=await save()
  assert.equal(before.week,6)
  await p.keyboard.press('t')
  await tap('林听雨的试作')
  await tap(/^交给榆巷公交站/)
  await tap('一起开工')
  await tap('确认开工')
  await p.locator('.start-test').tap()
  await fits('.week-desk')
  const control=p.getByRole('slider',{name:'防水补偿'})
  await control.focus()
  await control.press('Home')
  assert.ok(await btn('刻上参数').isDisabled())
  for(let i=0;i<10;i++)await control.press('ArrowRight')
  await tap('刻上参数')
  await p.locator('.trial-stamp').waitFor()
  await tap('项目日历')
  await tap('日历第 7 周')
  await p.getByRole('textbox',{name:'第 7 周提醒'}).fill(note)
  await tap('记下')
  await tap('关闭')
  const started=await save()
  assert.equal(started.company.spent,before.company.spent+1)
  assert.equal(started.cash,before.cash)
  assert.equal(started.trials.records.lin.proof.value,50)
  for(const week of [6,7]){
    await p.keyboard.press('p')
    await tap('编辑前半周')
    await tap('经营',p.locator('.pick-week'))
    await tap(week===6?'选入技术外包':'选入全员聚餐')
    await tap('编辑后半周')
    await tap('选入休整半周')
    const balance=parseInt(await btn('编辑方案 A').locator('strong').innerText(),10)
    await tap('应用方案 A')
    await tap('推进本周')
    if(await btn('仍然推进').count())await tap('仍然推进')
    await read()
    await p.locator('.cash-receipt summary').tap()
    assert.ok((await p.locator('.receipt-body').innerText()).includes(balance+' 万'))
    await tap('查看第 '+week+' 周试作')
    assert.equal(await p.locator('.sample-book .trial-done').count(),week===7?1:0)
    await tap('关闭')
    const game=await save()
    assert.equal(game.reports.at(-1).budget.balance,balance)
    const sample=game.trials.records.lin
    assert.equal(sample.first.week,6)
    if(week===7){
      assert.equal(sample.done.week,7)
      assert.equal(sample.path,'send')
      assert.equal(game.entries.filter(x=>x.includes('榆巷公交站 +11 万')).length,1)
    }else{
      assert.ok((await p.locator('.report-body').innerText()).includes(note))
      await tap('进入第 7 周')
      await read()
      await tap('经营简报')
      assert.ok((await p.locator('.my-reminder').innerText()).includes(note))
      await tap('关闭')
    }
  }
}

async function weeks(){
  await resize(1440,860)
  await tap('公司管理')
  await tap('启动薄荷小队')
  await tap('立项并扩招')
  await tap('完成管理')
  for(let w=1;w<=5;w++){
    await tap('经营简报')
    await tap('填入空闲日程')
    await tap('推进本周')
    if(await btn('仍然推进').count())await tap('仍然推进')
    await read()
    if(w===1){
      await fits('.report-body')
      await tap('公司历程')
      await tap('关闭')
    }
    await tap(/进入第.*周/)
    await read()
  }
  const before=await save()
  await resize(390,844)
  await tap('公司管理')
  await section('市场反馈')
  await tap('营收折线图')
  const points=company.locator('.v-plot button')
  await points.first().tap()
  assert.equal(await points.first().getAttribute('aria-pressed'),'true')
  await points.first().press('End')
  assert.equal(await points.last().getAttribute('aria-pressed'),'true')
  await tap('营收柱状图')
  await section('自主项目')
  await tap('报价试算')
  await tap('扣除直接成本后')
  const quotes=company.locator('.v-quotes button')
  await quotes.last().tap()
  assert.equal(await quotes.last().getAttribute('aria-pressed'),'true')
  await quotes.last().press('Home')
  assert.equal(await quotes.first().getAttribute('aria-pressed'),'true')
  await tap('销售回款')
  await tap('完成管理')
  assert.deepEqual(await save(),before,'A price or ledger preview changed the game')
}

try{
  await p.goto(target.href)
  await btn('开始游戏').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  await album()
  console.log('主菜单、衣橱滑动、相册、设置、大字对白与阅读记录通过')
  await postcard()
  console.log('办公室全景与两种 PNG 下载通过')
  await explore()
  console.log('楼层预览、芯片分层、旋转复位与无副作用检查通过')
  await previewWeek()
  await weeks()
  await trialWeeks()
  console.log('草稿与取消、试作、试机、提醒和两周预算通过')
  assert.deepEqual(issues,[])
  console.log(channel,browser.version(),offline?'离线':target.href,'七种尺寸与周报、图表、报价试算通过')
}finally{
  if(issues.length)console.error(issues.slice(0,8))
  await ctx.close()
  await browser.close()
}
