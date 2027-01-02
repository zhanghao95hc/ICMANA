// Exercise the shipping controls only. Import ordinary games made by the
// rules engine, and check the player's own backup file after each operation.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {browserTarget,observePage} from './browser-target.mjs'
import {advance,nextWeek,playWeek,start} from '../src/engine.ts'
import {noteFor,answerNote,noteQuote,connectedPage,pageAt,pageKey} from '../src/daybook.ts'
import {fresh,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {propose} from '../src/advisor.ts'
import {build,post,read,week} from '../tests/play.ts'
import {viewRoom} from '../src/management.ts'
import {decide,estimatedIndustry,recipeOf} from '../src/board.ts'
import {trialLayout} from '../src/foundry.ts'
import {channelsFor} from '../src/market.ts'
import {seriesOutro} from '../src/series.ts'
import {leads} from '../src/model.ts'
import {motionIds,motions} from '../src/mascot.ts'

const target=browserTarget(process.argv[2])
const channel=process.env.BROWSER||'chrome'
const browser=await chromium.launch({channel,headless:true})
const offline=target.protocol==='file:'
const ctx=await browser.newContext({hasTouch:true,offline,locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true})
const p=await ctx.newPage()
p.setDefaultTimeout(13000)
const {issues}=observePage(p,target)
const button=(name,scope=p)=>scope.getByRole('button',{name,exact:typeof name==='string'})
const tap=(name,root)=>button(name,root).tap()
const key=k=>p.keyboard.press(k)
const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
const size=async(width=1440,height=860)=>{await p.setViewportSize({width,height});await settle()}
const sizes=[[320,568],[360,640],[390,844],[568,320],[844,390],[640,660],[768,1024],[1024,768],[1366,600],[1440,860]]
const note=p.locator('.daybook')
const canvas=p.locator('.floor-viewport canvas')
const office=()=>button('办公室全景').waitFor()
const shown=async selector=>{await p.locator(selector).waitFor({state:'visible'});await settle()}
const end=async()=>{await tap('关闭');await settle()}
const money=async value=>assert.match(await p.locator('.resources').innerText(),new RegExp(value+'\\s*万'))
const quote=n=>note.locator('.jot-offers button').nth(n)
const picture=async()=>{
  const img=note.locator('.jot-portrait img')
  await img.evaluate(i=>i.decode())
  return img.getAttribute('src')
}
async function launch(game,large=false){
  await p.goto(target.href)
  await size()
  const auto=saveTurn(game)
  const library={...fresh(),auto}
  library.settings.reduce=true
  library.settings.edition='family'
  library.settings.size=large?1.15:1
  library.album.wardrobe={lin:'after'}
  assert.ok(parseLibrary(serialize(library)))
  await tap('读取存档')
  const picker=p.waitForEvent('filechooser')
  await tap('导入')
  await (await picker).setFiles({name:'海边办公室.json',mimeType:'application/json',buffer:Buffer.from(serialize(library))})
  await tap('确认导入')
  await tap('继续游戏')
  await office()
  await settle()
}
async function backup(manual=false){
  await tap('菜单')
  await tap('保存进度')
  if(manual)await tap('位置 01 空')
  const pending=p.waitForEvent('download')
  await tap('导出备份')
  const saved=parseLibrary(await readFile(await (await pending).path(),'utf8'))
  assert.ok(saved?.auto,'备份必须可从正式存档入口读回')
  await end()
  await tap('返回游戏')
  return saved
}
async function reload(){
  await p.reload()
  await tap('继续游戏')
  await office()
  await settle()
}
async function fast(){
  for(let i=0;i<50;i++){
    if(!await p.locator('.reading').count())return
    const choices=p.locator('.choices button')
    if(await choices.count())await choices.first().tap()
    else await tap('快进')
  }
  throw new Error('故事未交还操作权')
}
async function finishWeek(){
  for(const step of ['电路设计','版图实现']){
    await tap('研发中心')
    if(step==='电路设计')assert.match(await button(step).innerText(),/周末.+万/)
    await tap(step)
  }
  await tap('推进本周')
  await fast()
  await button('进入第 2 周').waitFor()
}
async function rewind(){
  await tap('重排本周')
  await tap('回到周初')
  await office()
  await money(320)
  const restored=(await backup()).auto
  assert.deepEqual(restored.game,restored.weekStart)
  assert.deepEqual(restored.game,first)
  assert.equal(pageAt(restored.game).decision,undefined)
}
async function cycle(selectors){
  await p.evaluate(()=>document.fonts.ready)
  for(const pair of sizes){
    await size(...pair)
    const problems=await p.evaluate(list=>{
      const errs=[],boxes=[]
      if(list.includes('.hud-top')&&document.querySelector('.desk-tease'))list.push('.desk-tease')
      if(list.includes('.hud-top')&&document.querySelector('.coach-campus'))list.push('.coach-campus')
      for(const query of list){
        const el=document.querySelector(query)
        if(!el){errs.push('missing '+query);continue}
        const r=el.getBoundingClientRect()
        if(r.width<1||r.height<1||r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2)
          errs.push([query,r.toJSON(),el.scrollWidth,el.clientWidth])
        for(const [other,s] of boxes)
          if(Math.min(s.right,r.right)-Math.max(s.left,r.left)>2&&Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top)>2)errs.push([query,other])
        if(query==='.hud-top'||query==='.jot-content footer'||query==='.slots'){
          for(const item of el.querySelectorAll('button')){
            const box=item.getBoundingClientRect()
            if(box.width&&box.height&&(box.left< -1||box.top< -1||box.right>innerWidth+1||box.bottom>innerHeight+1))
              errs.push([query,item.getAttribute('aria-label')||item.textContent,box.toJSON()])
          }
        }
        boxes.push([query,r])
      }
      return errs
    },selectors)
    assert.deepEqual(problems,[],pair.join('x')+' '+JSON.stringify(problems))
  }
}
const hud=['.hud-top','.week-rail','.office-dock','.floor-tools','.location-ribbon','.slots','.hud-foot']
const openPage=['.daybook .panel-top','.jot-portrait','.jot-content>.scroll','.jot-content footer']
const photo=()=>canvas.evaluate(c=>c.toDataURL())
const first=read(start(false,2))
const picked=answerNote(first,pageKey(first,pageAt(first)),0)
assert.equal(pageAt(first).id,'first-key')

async function assistantPreview(){
  await tap('AI 小助手')
  await shown('.coach-desk')
  await tap('查看小芯的动作')
  await shown('.xin-stage')
  const stage=p.locator('.xin-stage'),actor=stage.locator('.xin')
  assert.equal(await actor.getAttribute('data-motion'),'wave')
  for(const pose of motionIds){
    const [label,line]=motions[pose]
    await tap(label,stage)
    assert.equal(await actor.getAttribute('data-motion'),pose)
    assert.equal(await stage.locator('[aria-pressed=true]').innerText(),label)
    assert.equal(await stage.locator('[aria-live]').innerText(),line)
  }
  await tap('重播',stage)
  await settle()
  assert.equal(await actor.getAttribute('data-motion'),'cheer')
  assert.equal(await actor.evaluate(el=>el.getAnimations({subtree:true}).length),0,'减少动态时重播只呈现姿势')
  await tap('收起小芯的动作')
  assert.equal(await p.locator('.xin-toggle .xin').getAttribute('data-motion'),'wave')
  for(const dims of [[320,568],[568,320]]){
    await size(...dims)
    await tap('查看小芯的动作')
    await shown('.xin-stage')
    assert.ok(await stage.evaluate(el=>{
      const r=el.querySelector('.xin-poses').getBoundingClientRect()
      const box=el.closest('.coach-body').getBoundingClientRect()
      return el.scrollWidth<=el.clientWidth+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1
    }),dims.join('x')+' 动作按钮必须可见')
    await tap('收起小芯的动作')
  }
  await end()
  await size()
}

async function tutorial(){
  await p.goto(target.href)
  await size(390,844)
  await tap('开始游戏')
  await shown('[data-coach="hello"]')
  await tap('快进')
  await cycle(['.coach-story','.place','.read-tools','.choices','.speech'])
  await size()
  await fast()
  await shown('[data-coach="firstSlot"]')
  const seed=await backup()
  await assistantPreview()
  assert.deepEqual((await backup()).auto.game,seed.auto.game,'预览动作不改变游戏进度')
  await tap('跟着小芯去操作')
  const highlight=p.locator('.plans [data-coach-glow]')
  assert.equal(await highlight.getAttribute('aria-label'),'电路设计')
  await tap('电路设计')
  await shown('[data-coach="secondSlot"]')
  await tap('收起这条教学')
  await reload()
  assert.equal(await p.locator('.coach-campus').count(),0)
  await key('?')
  await shown('.coach-desk')
  await cycle(['.coach-desk'])
  for(const dims of [[320,568],[568,320]]){
    await size(...dims)
    const jump=p.locator('.coach-skip')
    await tap('目录',jump)
    await tap('资金与士气')
    await tap('步骤',jump)
    assert.ok(await p.locator('.coach-book h3').evaluate(el=>{
      const box=el.getBoundingClientRect(),viewport=el.closest('.coach-body').getBoundingClientRect()
      return box.top>=viewport.top&&box.bottom<=viewport.bottom
    }),'小屏跳转后须能看到问题')
    await tap('建议',jump)
    assert.equal(await p.locator('.coach-body').evaluate(el=>el.scrollTop),0)
  }
  await size(390,844)
  await tap('恢复教学')
  await key('Escape')
  await shown('[data-coach="secondSlot"]')
  await tap('跟着小芯去操作')
  assert.equal(await highlight.getAttribute('aria-label'),'版图实现')
  await tap('版图实现')
  await shown('[data-coach="firstReady"]')
  const full=await backup()
  assert.equal(full.auto.game.cash,seed.auto.game.cash)
  assert.deepEqual(full.auto.game.plan,[{id:'design'},{id:'layout'}])
  await key('p')
  await tap('编辑方案 B')
  await tap('顾团队')
  const draft=await p.locator('.draft-order').innerText()
  await key('?')
  await shown('.coach-desk')
  await tap('只手动看')
  await tap('返回当前操作')
  assert.equal(await p.locator('.draft-order').innerText(),draft)
  assert.equal(await button('编辑方案 B').getAttribute('aria-pressed'),'true')
  await tap('项目日历')
  await tap('日历第 5 周')
  const input=p.getByLabel('第 5 周提醒',{exact:true})
  await input.fill('要不要补货')
  await key('?')
  assert.equal(await input.inputValue(),'要不要补货?')
  assert.equal(await p.locator('.coach-desk').count(),0)
  await end()
  await reload()
  assert.equal(await p.locator('.coach-campus').count(),0)
  assert.deepEqual((await backup()).auto.game,full.auto.game)
  await tap('菜单')
  await tap('AI 小助手',p.locator('.pause'))
  await tap('跟随教学')
  await end()
  await tap('返回游戏')
  await tap('推进本周')
  await fast()
  await shown('[data-coach="firstReport"]')
  await tap('重排本周')
  await tap('回到周初')
  await shown('[data-coach="firstSlot"]')
  assert.deepEqual((await backup()).auto.game,seed.auto.game)
  for(const w of [13,23]){
    let g=first
    while(g.week<w)g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
    await launch(g)
    await tap('跟着小芯去操作')
    const map=w===13?'.bridge-map':'.chart-layer'
    await shown(map)
    const action=p.locator(map+' button[data-coach-glow]')
    const label=await action.innerText()
    assert.match(label,w===13?/安排踏查/:/建站|批/)
    const selected=p.locator(w===13?'.bridge-picks [aria-pressed=true]':'.site-point[aria-pressed=true]')
    const place=await selected.getAttribute('aria-label')
    await key('?')
    await shown('.coach-desk')
    assert.equal(await button(w===13?'踏查与校时':'群岛建站').getAttribute('aria-pressed'),'true')
    await tap('返回当前操作')
    assert.equal(await selected.getAttribute('aria-label'),place)
    assert.equal(await action.innerText(),label)
    await tap('返回工作室')
    assert.deepEqual((await backup()).auto.game,g)
  }
  console.log('教学、小芯九个动作、双格排程、暂存草稿、提示偏好、周初回退及两次交接引导通过')
}
// Default desktop projection, before the user drags or rotates anything.
async function mapTap(x,y,dx=0,dy=0){
  const {x:left,y:top,width:w,height:h}=await canvas.boundingBox()
  const s=Math.min((w-32)/864,(h-70)/613)
  const px=Math.round((w-96*s)/2)+x*s+left+dx
  const py=Math.round((h-10-271*s)/2)+y*s+top+dy
  await p.touchscreen.tap(px,py)
}

async function weekly(){
  await launch(first,true)
  await cycle(hud)
  await mapTap(240,16) // project display above the whiteboard
  await shown('.brief-panel')
  await end()
  await mapTap(-1.76*48,6.24*24-73,-40,-12) // envelope by Lin's moving name
  await shown('.jot-offers')
  assert.equal(await note.locator('.jot-leaf h3').innerText(),'钥匙只有一把')
  await cycle(openPage)
  const family=await picture()
  await size(320,568)
  await quote(0).tap()
  assert.match(await note.locator('footer').innerText(),/320\s*→\s*319/)
  await tap('稍后')
  await money(320)
  assert.deepEqual((await backup()).auto.game,first)
  await tap('全部功能')
  await tap('设置')
  await tap('原版')
  await end()
  await key('j')
  await shown('.jot-offers')
  const original=await picture()
  assert.ok(original&&family&&original!==family)
  if(!offline){
    assert.match(family,/family-lin-after\.webp$/)
    assert.match(original,/art\/lin-after\.webp$/)
  }
  await key('2')
  assert.equal(await quote(1).getAttribute('aria-pressed'),'true')
  await key('1')
  assert.equal(await quote(0).getAttribute('aria-pressed'),'true')
  const agree=button('确认回应')
  await agree.tap()
  await shown('.jot-answer')
  assert.equal(await agree.count(),0)
  assert.match(await note.locator('.jot-answer').innerText(),/资金-1万/)
  await tap('合上手记')
  await money(319)
  assert.match(await p.locator('.desk-note').textContent(),/蓝的那把，别丢啦/)
  await size()
  const separate=await backup(true)
  assert.deepEqual(separate.manual[0].game,picked)
  assert.deepEqual(separate.auto.game,picked)
  assert.deepEqual(separate.auto.weekStart,first)
  await reload()
  await money(319)
  await mapTap(-6.66*48,5.66*24-71) // changing print beside the door
  await shown('.jot-answer')
  assert.equal(await quote(0).count(),0)
  await tap('全部手记')
  await note.locator('.jot-record button').first().tap()
  await tap('合上手记')
  await tap('菜单')
  await rewind()
  await key('j')
  await key('2')
  await tap('确认回应')
  await tap('合上手记')
  const alt=(await backup()).auto.game
  assert.deepEqual(alt,answerNote(first,pageKey(first,pageAt(first)),1))
  await finishWeek()
  assert.equal(await p.locator('.jot-recap button').count(),1)
  await tap('重读第 1 周小事')
  await shown('.jot-answer')
  await tap('合上手记')
  await rewind()
  await tap('菜单')
  await tap('读取存档')
  await tap('位置 01 第 1 周')
  await tap('读取')
  await office()
  assert.deepEqual((await backup()).auto.game,picked)
  await finishWeek()
  await tap('进入第 2 周')
  await fast()
  await office()
  await tap('本周小事')
  await tap('上一篇小事')
  assert.equal(await note.locator('.jot-echo').count(),0)
  await end()
  console.log('信封、墙屏、留念、报价、双版衣橱、自动与手动存档、周报和两次重排通过')
}

async function camera(){
  await launch(first)
  const expected=(await backup()).auto.game
  await key('h')
  await shown('.panorama-tools')
  await tap('跟随员工')
  await cycle(['.panorama-tools','.panorama-hint','.floor-tools'])
  assert.match(await p.locator('.following').innerText(),/沈知微/)
  await tap('跟随下一位')
  assert.match(await p.locator('.following').innerText(),/夏岚/)
  await tap('跟随上一位')
  await tap('停止跟随')
  await tap('隐藏姓名')
  const skies=['午后','日落','夜班','雨幕','晨雾','雨后']
  const colors=[]
  for(const sky of skies){
    await settle()
    assert.equal(await p.locator('.floor-viewport').getAttribute('data-sky'),sky)
    const data=await photo()
    const stats=await sharp(Buffer.from(data.split(',')[1],'base64')).stats()
    assert.ok(stats.entropy>4,sky+' 画面内容不足')
    colors.push(stats.channels.slice(0,3).map(c=>Math.round(c.mean)).join('/'))
    if(sky==='雨后'||sky==='晨雾'){
      await tap('只看窗外')
      await tap('明信片')
      await settle()
      const waiting=p.waitForEvent('download')
      await tap('拍照')
      const file=await waiting
      assert.ok(file.suggestedFilename().endsWith(sky+'-窗外-明信片.png'))
      const png=await sharp(await file.path()).metadata()
      assert.ok(png.width===1440&&png.height===860&&png.format==='png')
      await tap('明信片')
      await tap('回到室内')
    }
    await tap('切换光照')
  }
  assert.equal(new Set(colors).size,skies.length)
  await settle()
  const paused=await photo()
  await p.waitForTimeout(160)
  assert.ok(await photo()===paused,'减少动态时房间应静止')
  await tap('跟随员工')
  await tap('员工继续活动')
  await p.waitForFunction(()=>document.querySelector('.following span').textContent.startsWith('去'),null,{timeout:17000})
  const a=await photo()
  await p.waitForTimeout(360)
  assert.ok(a!==await photo(),'走动时画面应变化')
  await tap('暂停员工活动')
  await settle()
  const held=await photo()
  await p.waitForTimeout(350)
  assert.ok(held===await photo(),'暂停后画面应稳定')
  await key('Escape')
  assert.deepEqual((await backup()).auto.game,expected)
  console.log('10 种尺寸、六种天空、跟随、恢复与暂停、两张窗外明信片通过')
}
const respond=(g,index)=>answerNote(g,pageKey(g,pageAt(g)),index)
const oneWeek=g=>week(g,...propose(g).plan)
// Keep known order and yield awards separate. The first event in a seeded
// campaign can change when new weekly stories enter the pool.
async function preparationOrders(){
  for(const [seed,id,batches] of [[42,'countdown',2],[14,'late-sample',3]]){
    const monday=read(start(false,seed))
    let g=oneWeek(respond(monday,0))
    while(g.week<5)g=oneWeek(g)
    assert.equal(pageAt(g)?.id,id)
    const q=noteQuote(g,pageAt(g),1)
    assert.equal(q.change.firstOrders,batches)
    await launch(g)
    await tap('本周小事')
    await quote(1).tap()
    assert.ok((await quote(1).locator('.jot-first').innerText()).includes('订单 '+q.first.orders+' 批'))
    await tap('确认回应')
    await shown('.jot-answer')
    await tap('合上手记')
    await tap('查看公司经营数据')
    const text=await p.locator('.archive .dossier').innerText()
    assert.ok(text.includes('已含工位准备 · 订单 +'+batches+' 批'))
    assert.ok(text.includes('意向订单 '+q.first.orders+' 批'))
    await end()
    assert.deepEqual((await backup()).auto.game,respond(g,1))
  }
  console.log('两种流片订单准备、档案预测和备份一致')
}
async function archive(){
  const old={...first}
  delete old.daybook
  await launch(old)
  assert.equal(await p.locator('.desk-note').count(),0)
  await finishWeek()
  await tap('进入第 2 周')
  await fast()
  await office()
  const freshWeek=(await backup()).auto
  assert.equal(freshWeek.game.daybook.pages.length,1)
  assert.equal(pageAt(freshWeek.game).week,2)
  assert.deepEqual(freshWeek.game.daybook,freshWeek.weekStart.daybook)
  await reload()
  assert.deepEqual((await backup()).auto.game,freshWeek.game)
  const third=oneWeek(oneWeek(picked))
  await launch(third)
  await tap('本周小事')
  await note.locator('.jot-follow').tap()
  await shown('.jot-echo')
  assert.match(await note.locator('.jot-echo b').innerText(),/03/)
  await tap('合上手记')
  assert.deepEqual((await backup()).auto.game,third)
  let g=oneWeek(third)
  await launch(g)
  await tap('工作手记')
  assert.equal(await p.locator('.jot-record button').count(),3)
  await end()
  const seen=new Set()
  while(g.week<32){
    const current=pageAt(g)
    if(current){
      const sample=['shuttle','first','test','rail'].includes(current.stage)&&!seen.has(current.stage)
      if(sample||noteFor(current).follows){
        await launch(g,true)
        await cycle(hud)
        await tap('本周小事')
        await shown('.jot-leaf')
        assert.equal(await note.locator('.jot-leaf h3').innerText(),noteFor(current).title)
        await cycle(openPage)
        await picture()
        seen.add(current.stage)
      }
      if(sample&&current.stage==='shuttle'){
        const q=noteQuote(g,current,1)
        assert.ok(q.first)
        await size(568,320)
        await tap('查看两种回应')
        const [box,offer]=await Promise.all([note.locator('.jot-content>.scroll').boundingBox(),quote(1).boundingBox()])
        assert.ok(offer.y>=box.y-1&&offer.y+offer.height<=box.y+box.height+1)
        await size(320,568)
        await quote(1).tap()
        assert.ok((await quote(1).locator('.jot-first').innerText()).includes('良率 '+q.first.yield+'% · 订单 '+q.first.orders+' 批'))
        await tap('确认回应')
        assert.match(await note.locator('.jot-answer').innerText(),/项目档案预测/)
        await tap('合上手记')
        await tap('查看公司经营数据')
        assert.equal(current.id,'nightboat')
        assert.equal(q.change.firstYield,1)
        const text=await p.locator('.archive .dossier').innerText()
        assert.ok(text.includes('已含工位准备 · 良率 +1%'))
        assert.ok(text.includes('首批良率约 '+q.first.yield+'%，意向订单 '+q.first.orders+' 批'))
        await end()
        await size()
        assert.deepEqual((await backup()).auto.game,respond(g,1))
      }
      if(noteFor(current).follows){
        const source=connectedPage(g,current)
        assert.equal(source.week,1)
        await note.locator('.jot-thread').tap()
        assert.equal(await note.locator('.jot-leaf h3').innerText(),noteFor(source).title)
        await note.locator('.jot-thread').tap()
        assert.equal(await note.locator('.jot-leaf h3').innerText(),noteFor(current).title)
        await size(320,568)
        await quote(1).tap()
        await tap('确认回应')
        await tap('全部手记')
        assert.equal(await note.locator('.jot-record button').count(),g.daybook.pages.length)
        await end()
        const result=await backup()
        assert.deepEqual(result.auto.game,respond(g,1))
        await reload()
        await tap('菜单')
        await size()
        await tap('重排本周')
        await tap('回到周初')
        assert.deepEqual((await backup()).auto.game,g)
        break
      }
      if(sample&&current.stage!=='shuttle')await end()
      g=respond(g,1)
    }
    g=oneWeek(g)
  }
  assert.deepEqual([...seen],['shuttle','first','test','rail','coast'])
  console.log('旧档续玩、回音、留白周、流片准备与首批预测、五个里程碑场景和跨二十多周的选择通过')
}

async function branch(){
  const monday=week(week(viewRoom(post(build(week(week(read(start(false,11)))),'branch'),'su','river'),'branch')))
  assert.deepEqual(pageAt(monday),{week:5,stage:'research',id:'soup',town:'river'})
  await launch(monday,true)
  await cycle(hud)
  await tap('本周小事')
  await shown('.jot-offers')
  assert.match(await note.locator('.jot-pin').innerText(),/栖川/)
  assert.equal(await quote(1).isDisabled(),true)
  assert.match(await quote(1).innerText(),/收益已达上限/)
  await key('2')
  assert.equal(await button('确认回应').isDisabled(),true)
  await quote(0).tap()
  await tap('稍后')
  await tap(/栖川分部/,p.locator('.location-ribbon'))
  await tap('本周小事')
  assert.match(await note.locator('.jot-pin').innerText(),/栖川/)
  await tap('稍后')
  await tap(/临津总部/,p.locator('.location-ribbon'))
  await key('h')
  await tap('跟随员工')
  assert.match(await p.locator('.following').innerText(),/苏棠/)
  assert.equal(await button('跟随下一位').count(),0)
  await tap('返回经营')
  await money(monday.cash)
  await tap('招聘')
  await tap('查看苏棠简历')
  await tap('解除合约')
  await tap('确认解约')
  await fast()
  await tap('返回工作室')
  await office()
  await tap('工作手记')
  await shown('.jot-past')
  assert.match(await note.locator('.jot-past').innerText(),/已离职/)
  assert.equal(await button('确认回应').count(),0)
  await tap('合上手记')
  const {auto}=await backup()
  assert.equal(auto.game.cash,monday.cash-2)
  assert.deepEqual(auto.game.daybook,monday.daybook)
  assert.equal(pageAt(auto.game).decision,undefined)
  await reload()
  await tap('菜单')
  await tap('重排本周')
  await tap('回到周初')
  assert.deepEqual((await backup()).auto.game,monday)
  await tap('本周小事')
  await quote(0).tap()
  await tap('确认回应')
  await tap('合上手记')
  assert.deepEqual((await backup()).auto.game,respond(monday,0))
  console.log('栖川员工、跨城查看、单人跟随、解约后撤销资格与回退后回应通过')
}

async function printSize(name,w,h){
  const waiting=p.waitForEvent('download')
  await tap(name)
  const image=await waiting
  const {width,height,format}=await sharp(await image.path()).metadata()
  assert.deepEqual([width,height,format],[w,h,'png'])
}
// Trial collection, scheduled delivery and a local buyer on the same Friday.
async function pickupDay(){
  let g=decide(read(start(false,2)),{kind:'start',id:'mint',withTeam:true})
  while(g.week<4)g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  g=decide(g,{kind:'tune',id:'mint',recipe:{...recipeOf(g.growth.projects[0]),price:4,pace:24}})
  g=week(g)
  await launch(g)
  await tap('公司管理')
  await tap('市场反馈',p.locator('.v-nav'))
  await tap('客户长单')
  await shown('.order-pace')
  await tap('本地补货')
  await tap('首周多交')
  await tap('签补货单')
  await tap('取消')
  await tap('完成管理')
  assert.deepEqual((await backup()).auto.game,g)
  g=week(decide(g,{kind:'supply',id:'mint',deal:'local',loads:'front'}))
  const {run,mask}=trialLayout('mint',6,'rush',3)
  g=decide(g,{kind:'book',run,mask})
  g={...g,plan:propose(g).plan}
  await launch(g,true)
  await size(320,568)
  await tap('查看本周现货询单')
  await shown('.spot-table')
  await key('?')
  await shown('.coach-book')
  assert.match(await p.locator('.coach-book article h3').innerText(),/零售/)
  await tap('返回当前操作')
  await tap('零售前交')
  await tap('确认接现货单')
  await shown('.agreed')
  await tap('完成管理')
  g=decide(g,{kind:'spot',id:'mint',week:6,mode:'early'})
  assert.deepEqual((await backup()).auto.game,g)
  const r=estimatedIndustry(g).lines[0].record
  const {deal,retailCash,spotCash}=channelsFor(r)
  await tap('推进本周')
  if(await button('仍然推进').count())await tap('仍然推进')
  await fast()
  await p.locator('.report-firm').tap()
  await shown('.channel-receipt')
  const totals=(await p.locator('.channel-receipt li b').allInnerTexts()).map(n=>parseInt(n))
  assert.deepEqual(totals,[retailCash,deal.revenue,deal.sample.total,spotCash])
  assert.equal(totals.reduce((s,n)=>s+n,0),r.receipts)
  await tap('返回周报')
  await tap('进入第 7 周')
  await fast()
  await office()
  await tap('查看客户回访')
  await shown('.order-pace')
  await tap('完成管理')
  assert.deepEqual((await backup()).auto.game.growth.history.at(-1).lines[0],r)
  console.log('同周四路回款、放弃签单、现货询单及续约回访通过')
}

// Play an uninterrupted campaign in the shipping UI. Compare the actual
// exported game with an independent pass through the rules, including the
// Friday accounts, handovers and the final read-only diary.
async function notesThroughEnding(){
  const finish=g=>{
    while(g.phase==='read')g=advance(g,g.script[0].options?0:undefined)
    return g
  }
  let g=read(start(false,6)),paid=0,accepted=0
  await launch(g)
  for(let w=1;w<=32;w++){
    await office()
    assert.equal(g.phase,'plan')
    assert.equal(g.week,w)
    const card=pageAt(g)
    if(card){
      await tap('本周小事')
      assert.equal(await note.locator('.jot-leaf h3').innerText(),noteFor(card).title)
      const possible=[0,1].filter(n=>!noteQuote(g,card,n).reason)
      assert.ok(possible.length)
      const preferred=possible.find(n=>noteQuote(g,card,n).cost>0)??possible[w%possible.length]
      const q=noteQuote(g,card,preferred)
      paid+=q.cost
      await key(String(preferred+1))
      if(noteFor(card).serial?.step===2){
        await key('?')
        await shown('.coach-book')
        await key(String(2-preferred))
        await key('Escape')
        assert.equal(await quote(preferred).getAttribute('aria-pressed'),'true')
      }
      await tap('确认回应')
      await shown('.jot-answer')
      assert.ok((await note.locator('.jot-coda').innerText()).includes(noteFor(card).replies[preferred].parting))
      await tap('合上手记')
      g=respond(g,preferred)
      await money(g.cash)
      accepted++
    }
    if([7,14,25].includes(w)){
      await reload()
      assert.deepEqual((await backup()).auto.game,g)
    }
    await tap('经营简报')
    await tap('填入空闲日程')
    await tap('推进本周')
    if(await button('仍然推进').count())await tap('仍然推进')
    await fast()
    const report=finish(playWeek({...g,plan:propose(g).plan}))
    assert.equal(report.phase,'report')
    assert.equal(await button('重读第 '+w+' 周小事').count(),Number(!!card))
    await tap(w===32?'查看结局':'进入第 '+(w+1)+' 周')
    await fast()
    g=finish(nextWeek(report))
  }
  assert.equal(g.phase,'end')
  assert.equal(accepted,21)
  assert.ok(paid>0)
  const books=leads.flatMap(id=>seriesOutro(g,id)??[])
  assert.equal(books.length,2)
  const first=books[0]
  await tap('重读尾声 · '+first.place.split(' · ')[1])
  await shown('.jot-farewell')
  assert.equal(await note.locator('.jot-farewell p').innerText(),first.text)
  await printSize('保存归航三联票',1440,2200)
  await printSize('保存明信片',1536,1024)
  await tap('合上手记')
  await tap('公司历程')
  await tap('查看第 1 周')
  await tap('重读第 1 周小事')
  await shown('.jot-answer')
  assert.equal(await quote(0).count(),0)
  await tap('全部手记')
  assert.equal(await note.locator('.jot-record button').count(),accepted)
  await tap('关闭',note)
  await end()
  await tap('保存结局')
  await tap('位置 01 空')
  const pending=p.waitForEvent('download')
  await tap('导出备份')
  const saved=parseLibrary(await readFile(await (await pending).path(),'utf8'))
  assert.deepEqual(saved?.auto?.game,g)
  assert.deepEqual(saved?.manual[0].game,g)
  console.log('从开业到结局，回应 '+accepted+' 件，支出 '+paid+' 万，结余 '+g.cash+' 万，手记、账本和存档一致')
}

try{
  await tutorial()
  await branch()
  await weekly()
  await camera()
  await preparationOrders()
  await archive()
  await pickupDay()
  await notesThroughEnding()
  assert.deepEqual(issues,[])
  console.log(channel,browser.version(),target.href,'办公室专项通过')
}catch(e){
  console.log((await p.locator('main').ariaSnapshot()).slice(-620),issues)
  throw e
}finally{await browser.close()}
