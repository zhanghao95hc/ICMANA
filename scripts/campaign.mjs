import { strict as assert } from 'node:assert'
import sharp from 'sharp'

// An HTTP 200 does not prove the map contains an actual picture. Check both
// document-relative production paths and the embedded portable asset.
async function checkIslandArt(p){
  const result=await p.locator('.marine-map img.chart-art').evaluate(async img=>{
    await img.decode()
    const expected=window.siliconMedia?.['art/shoals.webp']??new URL('art/shoals.webp',document.baseURI).href
    const bounds=img.getBoundingClientRect(),map=img.parentElement.getBoundingClientRect()
    return [img.currentSrc===expected,img.naturalWidth>0&&img.naturalHeight>0,bounds.width>0&&bounds.height>0,
      Math.abs(map.width-bounds.width)<1&&Math.abs(map.height-bounds.height)<1]
  })
  assert.deepEqual(result,[true,true,true,true],'expected the island illustration to fill the chart')
}

// Play only through visible controls. Do not patch the app state or use a save
// fixture. The result is read from an ordinary in-game backup at the very end.
export async function runCampaign({p,button,click,tab,read,download,outer,lights=false,trial=false}){
  const route=Number(outer)
  const company=lights?'听见整座城':'沿岸长明'
  let snapshot
  const card=p.locator('.business-list')
  const present=async name=>(await button(name).count())>0
  async function build(name,river=false){
    await click('办公室')
    await click(river?/栖川分部/:/临津总部/,card)
    await click(new RegExp(name),p.locator('.roster-list'))
    await click(name==='打通隔壁'?name:name==='租下江畔厂房'?'开设栖川分部':'建设'+name)
    await click('确认建设')
    await read()
    if(await present('返回工作室'))await click('返回工作室')
  }
  async function hire(name,river=false){
    if(await present('全部功能'))await click('全部功能')
    await click('招聘')
    await click('查看'+name+'简历')
    if(river)await click(/栖川分部/,p.locator('.employee-file'))
    await click('录用'+name)
    await click('确认录用')
    await read()
  }
  async function campaign(name){
    await click('宣发')
    await click(new RegExp(name),p.locator('.roster-list'))
    await click('主讲人陶映')
    await click('投放'+name)
    await click('确认投放')
    await read()
  }
  async function plan(item){
    if(item==='邀约'){
      await click('私人邀约')
      await click('沈知微')
      await click('发出邀约')
    }else if(['七号码头','白礁晶圆厂','滨海会展中心','榆巷电子铺'].includes(item)){
      await click('城市探索')
      await click(new RegExp(item))
      await click('安排调查')
    }else if(['旧站台','第七颗铆钉'].includes(item)){
      await click('栖川踏查')
      await click(item)
      await click('安排踏查')
    }else{
      const ops=['休整半周','技术外包','全员聚餐'].includes(item)
      await click(ops?'公司经营':await present('研发中心')?'研发中心':'量产中心')
      await click(item)
    }
  }
  async function souvenir(n){
    await click('通关纪念票')
    await p.locator('.ticket-view canvas').waitFor({state:'visible'})
    for(const photo of (outer?['港口灯会','三代样机']:['三代样机','港口灯会'])){
      await click(photo)
      assert.ok(await p.locator('.ticket-view canvas').isVisible())
    }
    const start=p.waitForEvent('download')
    await click('保存纪念票')
    const file=await start
    assert.ok(file.suggestedFilename().includes('第'+n+'周'))
    assert.ok(file.suggestedFilename().endsWith((outer?'三代样机':'港口灯会')+'.png'))
    const image=sharp(await file.path())
    const {format,width,height}=await image.metadata()
    assert.deepEqual([format,width,height],['png',1920,1080])
    assert.ok((await image.stats()).channels[0].stdev>18)
    await click('关闭')
  }
  // Exercise the final balance sheet and both-city ending in the same
  // campaign. A short screen can scroll the ledger, never the action rows.
  async function checkClosingLayout(selector,actions){
    const original=p.viewportSize()
    for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1024,768],[1440,860]]){
      await p.setViewportSize({width,height})
      const issues=await p.locator(selector).evaluate((root,selector)=>{
        const bad=[]
        for(const el of [root,root.querySelector('.scroll'),...root.querySelectorAll(selector)]){
          const r=el.getBoundingClientRect()
          if(r.top< -1||r.left< -1||r.bottom>innerHeight+1||r.right>innerWidth+1||
            r.height<15||el.scrollWidth-el.clientWidth>3)bad.push([el.className,r.toJSON(),el.scrollWidth,el.clientWidth])
        }
        return bad
      },actions)
      assert.deepEqual(issues,[],selector+' at '+width+'×'+height+' '+JSON.stringify(issues))
    }
    await p.setViewportSize(original)
  }
  async function week(n,actions){
    const current=await p.locator('.week-index').innerText()
    assert.ok(current.includes(String(n).padStart(2,'0')),current+' (expected week '+n+')')
    for(const action of actions)await plan(action)
    await click('推进本周')
    if(await present('仍然推进'))await click('仍然推进')
    await read()
    if(n===32){
      assert.equal(await p.locator('.cash-trail polyline').evaluate(el=>el.points.length),9) // Opening and 8 weekend balances.
      assert.equal(await p.locator('.report-metrics>div').count(),6)
      if(lights)await checkClosingLayout('.report-body','.next-row button,.cash-trail')
      await click('查看结局')
      await read()
      const title=await p.locator('.ending h2').textContent()
      console.log('第 '+n+' 周',title)
      assert.equal(title,company)
      assert.deepEqual(await p.locator('.final-road strong').allTextContents(),[lights?'听见潮汐':'灯火入港','双城来信','候鸟归航'])
      assert.match(await p.locator('main').innerText(),/沈知微/)
      const side=p.locator('.company-portrait summary')
      await side.click()
      assert.match(await p.locator('.company-portrait').innerText(),/三次验收通过 3 次/)
      await side.click()
      await p.locator('.finale-record summary').filter({hasText:'经营详情'}).click()
      await p.locator('.ending-stats').waitFor()
      if(lights)await checkClosingLayout('.ending-text','.end-actions button,.revisit-office button')
      await p.keyboard.press('h')
      await button('恢复界面').waitFor()
      await p.keyboard.press('Escape')
      await button('继续经营').waitFor()
      assert.equal(await p.locator('.final-road .sample-seal').count(),3)
      await souvenir(n)
    }else{
      assert.equal(await present('查看结局'),false)
      if(n===12&&trial){
        assert.equal(await p.locator('main').getAttribute('data-trial'),'true')
        assert.equal(await button(/进入第.*周/).count(),0)
        await click('试玩小结')
        const ready=p.waitForEvent('download')
        await click('导出试玩备份')
        const sample=JSON.parse(await (await import('node:fs/promises')).readFile(await (await ready).path(),'utf8'))
        assert.equal(sample.auto.game.phase,'report')
        assert.equal(sample.auto.game.week,12)
        await click('带档继续')
        await click('确认接续试玩')
        await button('继续游戏').waitFor()
        assert.equal(await p.locator('main').getAttribute('data-trial'),null)
        await p.reload()
        await click('读取存档')
        const full=await download()
        assert.deepEqual(full,sample)
        await click('关闭')
        await click('继续游戏')
        console.log('试玩区 1–12 周实走，下载与接续后完整备份逐字段一致')
      }
      await click(/进入第.*周/)
      await read(n===12||n===22?route:0)
      if(n===12||n===22){
        await click('经营简报')
        await tab('产品线')
        assert.match(await p.locator('.product-receipt').innerText(),n===12?(lights?/听见潮汐/:/灯火入港/):/双城来信/)
        await click('关闭')
      }
    }
  }

  async function repairBay(){
    await click('量产中心')
    await click('晶圆修复台')
    await click(/^浅湾/,p.locator('.repair-panel .tabs'))
    for(const [i,lanes] of [['E 行','3 列'],['B 行','C 行','3 列'],['G 行','8 列','4 列']].entries()){
      await click('样片 '+(i+1))
      for(const key of lanes)await click(key)
      await click('提交这块样片')
    }
    await click(/^自研投用/)
    await click('确认自研投用')
    await read()
  }
  async function duet(night){
    await click('下班以后')
    await click(/^两人计划/)
    await click('赴约 · 第 '+night+' 晚')
    await read(night%2)
  }

  async function evening(name,pick=0){
    await click('下班以后')
    await click(new RegExp('^'+name+' · '),p.locator('.night-grid'))
    await read(pick)
  }
  async function service(rail){
    await click('经营简报')
    await tab('产品线')
    if(!rail)await click(/现场维保/,p.locator('.product-policies'))
    await click(rail?/改版 · 同步采样/:/改版 · 低噪前端/,p.locator('.product-orders'))
    await click('确认改版')
    await click('关闭')
  }

  if(trial){
    await click('试玩与旧档迁移')
    await click('十二周试玩')
    await click('进入试玩区')
    await p.locator('main[data-trial]').waitFor()
  }
  await click('开始游戏')
  await read()
  await build('打通隔壁')
  await hire('池晚晴')
  const first=[
    ['电路设计','版图实现'],['仿真验证','电路设计'],['版图实现','邀约'],['联合评审','邀约'],
    ['七号码头','技术外包'],['技术外包','休整半周'],['全员聚餐','技术外包'],['技术外包','邀约'],
    ['校准修调','批量生产'],['开拓订单','批量生产'],['邀约','休整半周'],['开拓订单','批量生产']
  ]
  if(lights)first.splice(4,3,['七号码头','白礁晶圆厂'],['技术外包','榆巷电子铺'],['全员聚餐','滨海会展中心'])
  let visited=false
  for(const [index,actions] of first.entries()){
    if(!visited&&await present(/^同桌故事/)){
      await click(/^同桌故事/)
      await p.locator('.neighbour-table button:enabled').first().click()
      await read()
      visited=true
    }
    if(lights&&index===4)await evening('池晚晴')
    if(index<4)await evening(['沈知微','夏岚','许曼宁','林听雨'][index],index%2)
    await week(index+1,actions)
  }
  assert.ok(visited)
  await evening('沈知微',1)
  await build('租下江畔厂房',true)
  await hire('陶映',true)
  await build('桥头试验站',true)
  await week(13,['批量生产','开拓订单'])
  await evening('许曼宁')
  await campaign('行业展位')
  await service(false)
  await week(14,['旧站台','第七颗铆钉'])
  await click('量产中心')
  await click('校时台')
  for(let i=0;i<(outer?4:6);i++)await click(outer?'推迟两毫秒':'提前两毫秒')
  await click('提交校时')
  await read()
  await evening('夏岚')
  await campaign('双城巡展')
  await week(15,['批量生产','封装加固'])
  await evening('林听雨',1)
  await click('下班以后')
  await click(/^排摊点灯/)
  await click(/^2 号摊位/)
  await click(/^3 号摊位/)
  assert.equal(await p.locator('.fair-map .powered').count(),3)
  await click('关闭')
  await campaign('工程手记')
  await week(16,['开拓订单','批量生产'])
  const quality=async()=>parseInt(await p.locator('.summary .meter .number').first().innerText())
  await repairBay()
  if(lights)await evening('池晚晴')
  else await duet(1)
  await week(17,[await quality()<100?'封装加固':'休整半周','批量生产'])
  for(let n=18;n<=22;n++){
    if(lights&&n<=20)await duet(n-17)
    if(!lights&&n<=19)await duet(n-16)
    if(n===18){
      await click('招聘')
      await click('查看池晚晴简历')
      await click('任命首席专员')
      await click('确认任命')
      await read()
    }
    await week(n,n===20?['开拓订单','批量生产']:[await quality()<(outer?90:80)?'现场标定':'休整半周','休整半周'])
  }

  const sites=[
    ['燕尾港',4,3,3],['芦花荡',10,3,4],['镜盐田',7,5,3],
    ['折青灯塔',5,5,4],['长风屿',9,7,4],['双拱礁',8,7,3]
  ]
  async function tune(index){
    const [id,center,width,gain]=sites[index]
    await click('群岛海图')
    if(index===0)await checkIslandArt(p)
    await click(id)
    await click('在'+id+'建站')
    await click(/拾音调谐/)
    await click(new RegExp('频格 '+(outer?15-center:center)+'，'))
    await click('带宽 '+width)
    await click('增益 '+gain)
    await click('写入芯片')
    await click(/一起去岛上/)
    await read(index%2)
  }
  async function chart(...buttons){
    await click('群岛海图')
    for(const key of buttons)await click(key)
    await click('返回工作室')
  }
  for(let n=23;n<=32;n++){
    if([23,26,29].includes(n)){
      await click('经营简报')
      await tab('限时委托')
      await button(/^签约 ·/).first().click()
      await click('确认签约')
      await click('关闭')
    }
    if(lights&&n===32){
      await click('菜单');await click('保存进度')
      for(let n=1;n<=6;n++)await click('位置 0'+n+' 空')
      snapshot=await download()
      assert.ok(snapshot.manual.every(s=>s.weekStart?.week===32))
      assert.equal(snapshot.auto.weekStart.week,32)
      const serialized=JSON.stringify(snapshot)
      assert.ok(serialized.length<3500000&&Buffer.byteLength(serialized)<=5000000)
      console.log('满槽备份',Buffer.byteLength(serialized),'字节')
      await click('关闭');await click('返回游戏')
      await p.reload()
      await click('继续游戏')
    }
    if(n===23){
      await service(true)
      await chart('留货 45 批')
    }
    for(const i of ({23:[0],24:[1,2],25:[3,4],26:[5]})[n]||[])await tune(i)
    if(n===25){
      await click('群岛海图')
      await click('折青灯塔')
      await click('找回旧磁带')
      await read(1)
    }
    if(n===26)await chart('留货 0 批')
    if(n===27){
      await click('办公室全景')
      assert.match(await p.locator('main').innerText(),/雨幕/)
      await click('返回经营')
    }
    if(n===28)await chart(/^全站补能/,'追踪')
    if(n===29)await chart('标准')
    await week(n,n===23?['开拓订单','批量生产']:[24,25,26,29,31].includes(n)?['开拓订单','批量生产']:['技术外包','休整半周'])
  }
  await click('展柜 · 末批样片')
  for(const chip of ['微澜 01','回响 02','候鸟 03']){
    await click(chip,p.locator('.sample-tabs'))
    await click('封装');await click('分层');await click('开盖')
    await p.locator('.sample-board canvas').press('ArrowRight')
  }
  await click('关闭')
  await click('公司历程')
  assert.equal(await p.locator('.chronicle-frame h3').innerText(),company)
  await click('当周交付')
  const totalSales=await p.locator('.chronicle-hint').innerText()
  await click('查看第 12 周')
  await click('下一周')
  assert.match(await p.locator('.chronicle-week header').innerText(),/第 13 周/)
  await click('当周交付')
  await click('查看第 23 周')
  await click('上一周')
  assert.match(await p.locator('.chronicle-week header').innerText(),/第 22 周/)
  await click('关闭')
  for(const city of ['临津总部','栖川分部']){
    await click('回访'+city)
    await p.getByLabel(city+'办公室实景').waitFor()
    await click('返回结局')
  }
  await click('回忆相册')
  await click('结局记录')
  await click('全部线索')
  await click(/私人来信/,p.locator('.volume-tabs'))
  await p.locator('.letters-shelf article').first().locator('button').nth(1).click()
  await p.locator('.postmark').waitFor()
  await click('收起信件')
  await click('关闭')
  await click('主菜单')
  await click('读取存档')
  const {auto:{game},album}=await download()
  assert.equal(game.partner,'shen')
  assert.equal(game.evenings.length,lights?10:8)
  assert.deepEqual(game.duet.weeks,lights?[18,19,20]:[17,18,19])
  assert.equal(album.books.shen.length,3)
  assert.equal(game.company.appointments.chi.track,'expert')
  assert.ok(game.flags.includes('retain-0'))
  assert.ok(game.flags.includes('lights-2')&&game.flags.includes('synced'))
  assert.ok(game.products.every(row=>row.upgrade>0))
  assert.equal(game.products[0].visits,19)
  assert.ok(album.outcomes.includes(company))
  assert.equal(game.route,outer?'ocean':'harbor')
  assert.equal(game.reports.length,32)
  const total=game.products.reduce((a,b)=>a+b.shipped+b.late,game.shipped)
  assert.ok(totalSales.includes('累计交付 '+total+' 批'))
  assert.equal(game.agreements.filter(a=>a.result==='paid').length,3)
  assert.equal(album.unlocked.filter(id=>id.endsWith('-isle')).length,6)
  assert.equal(game.isles.stations.filter(s=>s.tuned).length,6)
  assert.ok(game.flags.includes('promise-shen-0'))
  assert.ok(game.flags.includes('oldTape'))
  if(snapshot){
    const choose=p.waitForEvent('filechooser')
    await click('导入')
    await (await choose).setFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(snapshot))})
    await click('确认导入')
    await click('读取存档')
    const copy=await download()
    assert.deepEqual(copy,snapshot)
    await click('位置 06 第 32 周')
    await click('读取')
    assert.match(await p.locator('.week-index').innerText(),/32/)
  }
  console.log(outer?'外海联测':'潮间带普查',game.shipped+' 批',game.cash+' 万')
}

// One small office, no hires or facilities. After the railway handover, use
// the same manual save to test both choices at sea and preserve both finales.
export async function runLean({p,button,click,tab,read,download}){
  async function maintain(){
    await click('经营简报')
    await tab('产品线')
    await click(/现场维保/,p.locator('.product-policies'))
    await click('关闭')
  }
  async function advance(n){
    assert.ok((await p.locator('.week-index').innerText()).includes(String(n).padStart(2,'0')))
    await click('经营简报')
    await click('填入空闲日程')
    await click('推进本周')
    if(await button('仍然推进').count())await click('仍然推进')
    await read()
    if(n===32)await click('查看结局')
    else {
      assert.equal(await button('查看结局').count(),0)
      await click(/进入第.*周/)
    }
    await read()
  }
  await click('标准经营')
  await click('创业挑战')
  await click('开始游戏')
  await read()
  for(let n=1;n<=22;n++){
    if(n===13)await maintain()
    await advance(n)
  }
  await maintain()
  await click('菜单')
  await click('保存进度')
  await click('位置 01 空')
  const base=(await download()).manual[0].game
  assert.equal(base.week,23)
  assert.equal(base.cash,base.reports.at(-1).after.cash+96)
  assert.equal(base.ledger.mode,'term')
  await click('关闭')
  await click('返回游戏')

  const sites=[['燕尾港',4,3,3],['芦花荡',10,3,4],['镜盐田',7,5,3]]
  const endings=['永远有人接听','沿岸长明']
  for(const [build,result] of endings.entries()){
    for(let w=23;w<=32;w++){
      if(build&&w<=25){
        const [name,freq,width,gain]=sites[w-23]
        await click('群岛海图')
        if(w===23)await checkIslandArt(p)
        await click(w===25?'留货 0 批':'留货 30 批')
        await click(name)
        await click('在'+name+'建站')
        await click(/拾音调谐/)
        await click(new RegExp('频格 '+freq+'，'))
        await click('带宽 '+width)
        await click('增益 '+gain)
        await click('写入芯片')
        await click('返回工作室')
      }
      if(build&&w===28){
        await click('群岛海图')
        await click(/^全站补能/)
        await click('返回工作室')
      }
      await advance(w)
    }
    assert.equal(await p.locator('.ending h2').innerText(),result)
    assert.equal(await button('回访栖川分部').count(),0)
    await click('保存结局')
    const slot='位置 0'+(2+build)
    await click(slot+' 空')
    assert.ok((await button(slot+' 第 32 周').innerText()).includes(result))
    const state=await download(),g=state.manual[1+build].game
    assert.equal(g.ledger.due,0)
    assert.equal(g.phase,'end')
    assert.equal(g.reports.length,32)
    assert.deepEqual(g.company.built,[])
    assert.deepEqual(g.company.team,{})
    assert.deepEqual(g.products.map(x=>x.visits),[20,10])
    assert.equal(g.isles.stations.length,build?3:0)
    assert.deepEqual(base,state.manual[0].game)
    assert.ok(state.album.outcomes.includes(result))
    assert.ok(g.cash>0)
    console.log('创业挑战 · 仅总部',result,'站点',g.isles.stations.length,'外售',g.shipped,'结余',g.cash)
    await click('关闭')
    await click('主菜单')
    await p.reload()
    await click('读取存档')
    if(!build)await click('位置 01 第 23 周')
    else{
      assert.ok((await button('位置 03 第 32 周').innerText()).includes(result))
      await click('位置 02 第 32 周')
    }
    await click('读取')
  }
  assert.equal(await p.locator('.ending h2').innerText(),endings[0])
  await click('公司历程')
  assert.equal(await p.locator('.chronicle-frame h3').innerText(),endings[0])
}
