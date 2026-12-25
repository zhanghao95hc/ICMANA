import { strict as assert } from 'node:assert'
import sharp from 'sharp'

// Play only through visible controls. Do not patch the app state or use a save
// fixture. The result is read from an ordinary in-game backup at the very end.
export async function runCampaign({p,button,click,tab,read,download,outer}){
  const route=Number(outer)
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
    }else if(item==='七号码头'){
      await click('城市探索')
      await click(/七号码头/)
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
    if(n===22)await click('沿途风景')
    const start=p.waitForEvent('download')
    await click('保存纪念票')
    const file=await start
    assert.ok(file.suggestedFilename().includes('第'+n+'周'))
    const image=sharp(await file.path())
    const {format,width,height}=await image.metadata()
    assert.deepEqual([format,width,height],['png',1920,1080])
    assert.ok((await image.stats()).channels[0].stdev>18)
    await click('关闭')
  }
  async function week(n,actions){
    const current=await p.locator('.week-index').innerText()
    assert.ok(current.includes(String(n).padStart(2,'0')),current+' (expected week '+n+')')
    for(const action of actions)await plan(action)
    await click('推进本周')
    if(await present('仍然推进'))await click('仍然推进')
    await read()
    if([12,22,32].includes(n)){
      await click('查看结局')
      await read()
      const title=await p.locator('.ending h2').textContent()
      console.log('第 '+n+' 周',title)
      assert.equal(title,({12:'灯火入港',22:'双城来信',32:'候鸟归航'})[n])
      assert.match(await p.locator('main').innerText(),/沈知微/)
      await souvenir(n)
    }else{
      await click(/进入第.*周/)
      await read()
    }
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
  let visited=false
  for(const [index,actions] of first.entries()){
    if(!visited&&await present(/^同桌故事/)){
      await click(/^同桌故事/)
      await p.locator('.neighbour-table button:enabled').first().click()
      await read()
      visited=true
    }
    await week(index+1,actions)
  }
  assert.ok(visited)
  await click('接续双城来信')
  await read(route)
  await build('租下江畔厂房',true)
  await hire('陶映',true)
  await build('桥头试验站',true)
  await week(13,['批量生产','开拓订单'])
  await campaign('行业展位')
  await week(14,['旧站台','第七颗铆钉'])
  await click('量产中心')
  await click('校时台')
  for(let i=0;i<(outer?4:6);i++)await click(outer?'推迟两毫秒':'提前两毫秒')
  await click('提交校时')
  await read()
  await campaign('双城巡展')
  await week(15,['批量生产','封装加固'])
  await campaign('工程手记')
  await week(16,['开拓订单','批量生产'])
  const quality=async()=>parseInt(await p.locator('.summary .meter .number').first().innerText())
  await week(17,[await quality()<100?'封装加固':'休整半周','批量生产'])
  for(let n=18;n<=22;n++){
    await week(n,n===20?['开拓订单','批量生产']:[await quality()<(outer?90:80)?'现场标定':'休整半周','休整半周'])
  }
  assert.match(await p.locator('main').innerText(),/已解开八毫秒之谜/)
  for(const city of ['临津总部','栖川分部']){
    await click('回访'+city)
    await p.getByLabel(city+'办公室实景').waitFor()
    await click('返回结局')
  }
  await click('接续候鸟归航')
  await read(route)

  const sites=[
    ['燕尾港',4,3,3],['芦花荡',10,3,4],['镜盐田',7,5,3],
    ['折青灯塔',5,5,4],['长风屿',9,7,4],['双拱礁',8,7,3]
  ]
  async function tune(index){
    const [id,center,width,gain]=sites[index]
    await click('群岛海图')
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
    if(n===23)await chart('留货 45 批')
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
    await week(n,n===23?['校准修调','批量生产']:[24,25,26,29,31].includes(n)?['开拓订单','批量生产']:['技术外包','休整半周'])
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
  assert.equal(game.route,outer?'ocean':'harbor')
  assert.equal(game.reports.length,32)
  assert.equal(game.agreements.filter(a=>a.result==='paid').length,3)
  assert.equal(album.unlocked.filter(id=>id.endsWith('-isle')).length,6)
  assert.equal(game.isles.stations.filter(s=>s.tuned).length,6)
  assert.ok(game.flags.includes('promise-shen-0'))
  assert.ok(game.flags.includes('oldTape'))
  console.log(outer?'外海联测':'潮间带普查',game.shipped+' 批',game.cash+' 万')
}
