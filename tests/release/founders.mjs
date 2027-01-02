// Start at the title with a blank browser. Reach both company letters,
// migrate the W12 trial, then carry the same business through W40.
// All choices use visible controls. Only ordinary backup downloads are read.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {parseLibrary} from '../../src/storage.ts'
import {committed} from '../../src/market.ts'
import {version} from '../../src/release.ts'

// With --reserve the first order uses inventory. Check the preceding week too.
const reserve=process.argv.slice(3).includes('--reserve')
const target=browserTarget(process.argv[2])
const channel=process.env.BROWSER||'chrome'
const offline=target.protocol==='file:'
const dir=process.env.PROOF_DIR
if(dir)await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel,headless:true})
const ctx=await browser.newContext({offline,acceptDownloads:true,locale:'zh-CN',reducedMotion:'reduce',viewport:{width:1366,height:768}})
const p=await ctx.newPage()
p.setDefaultTimeout(9500)
p.setDefaultNavigationTimeout(90000)
const {issues,requests}=observePage(p,target)
const at=css=>p.locator(css)
const btn=(name,scope=p)=>scope.getByRole('button',{name,exact:typeof name==='string'})
const click=(name,scope)=>btn(name,scope).click()
const manage=()=>click('公司管理')
const done=()=>click('完成管理')
const visit=name=>click(name,at('.v-nav'))
const key=k=>p.keyboard.press(k)
const frame=()=>p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))})
async function scene(name){
  if(!dir)return
  await frame()
  await p.screenshot({path:join(dir,name+'.png'),animations:'disabled'})
}
async function story(){
  for(let i=0;i<36;i++){
    if(!await at('.reading').count())return
    const choices=at('.choices button')
    if(!await choices.count())await click('快进')
    else{
      const fix=choices.filter({hasText:/分开指示灯和模拟前端的回流路径/})
      await (await fix.count()?fix:choices.first()).click()
    }
  }
  throw Error('No choice or end of story')
}
async function backup(label='导出备份'){
  const [download]=await Promise.all([p.waitForEvent('download'),click(label)])
  const saved=parseLibrary(await readFile(await download.path(),'utf8'))
  assert.ok(saved)
  return saved
}
const marks={version,channel,browser:browser.version(),offline}
let current=0
async function act(w){
  if(w===1){
    await manage()
    await click('启动薄荷小队')
    await click('立项并扩招')
    await done()
  }
  if(w===2){
    if(await btn('全部功能').count())await click('全部功能')
    await click('招聘')
    await click('查看池晚晴简历')
    await click('录用池晚晴')
    await click('确认录用')
    await story()
    await manage()
    await visit('融资上市')
    await click('接受天使投资')
    await click('接受投资')
    await done()
  }
  if(w===3){
    await manage()
    await click('封测工坊')
    await click('晶圆探针台')
    await click(/确认安装 · /)
    await click('确认安装')
    await at('.cell-modes').waitFor()
    await scene('probe')
    if(reserve){
      await visit('自主项目')
      await p.getByLabel('每批售价',{exact:true}).fill('8')
      await scene('price')
      await click('应用方案')
    }
    await done()
  }
  if(w===4){
    await manage()
    await visit('市场反馈')
    if(reserve)await scene('stock')
    await click('客户长单')
    await click('签补货单')
    await click('确认签单')
    await visit('自主项目')
    if(reserve)await p.getByLabel('每批售价',{exact:true}).fill('5')
    await at('.v-firm').getByLabel('周投产上限',{exact:true}).fill(reserve?'6':'0')
    if(reserve)await scene('order-reserve')
    await click('应用方案')
    await done()
  }
  if(w===5){
    await key('j')
    await at('.jot-fact').waitFor()
    assert.equal(await at('.jot-leaf h3').innerText(),'被划掉的周五')
    await scene('promise')
    await click('先报能交的数，和客户重排班次')
    await click('确认回应')
    await at('.jot-answer').waitFor()
    await key('Escape')
    await manage()
    await visit('市场反馈')
    await click('试算调整薄荷')
    await at('.four-cash').waitFor()
    assert.equal(await p.getByLabel('推演排产策略').inputValue(),'demand')
    await scene('compare')
    await click('应用推演方案')
    await click('应用方案')
    await btn('应用方案').waitFor({state:'hidden'})
    await done()
  }
  if(w===6){
    await key('j')
    if(await at('.jot-index').count())await click('全部手记')
    await click('经营来信')
    await at('.jot-record button').filter({hasText:'被划掉的周五'}).click()
    await at('.case-mail').waitFor()
    await scene('answer')
    await key('Escape')
  }
  if(w>=9&&w<=11&&!marks.sample){
    await key('j')
    await at('.jot-leaf h3').waitFor()
    if(await at('.jot-leaf h3').innerText()==='带走哪片样品'){
      await click('发货照常，先等板上的实测')
      await click('确认回应')
      await at('.jot-answer').waitFor()
      await scene('chip')
      marks.sample=w
    }
    await key('Escape')
  }
  if(w===13){
    assert.ok(marks.sample)
    await key('j')
    if(await at('.jot-index').count())await click('全部手记')
    await click('经营来信')
    for(const title of ['被划掉的周五','带走哪片样品']){
      await at('.jot-record button').filter({hasText:title}).click()
      await at('.case-mail').waitFor()
      assert.equal(await at('.jot-echo').count(),2)
      assert.equal(await at('.jot-leaf h3').innerText(),title)
      await scene(title==='带走哪片样品'?'after-chip':'after-contract')
      await key('Escape')
      if(title==='被划掉的周五'){
        await key('j')
        if(await at('.jot-index').count())await click('全部手记')
        await click('经营来信')
      }
    }
  }
}
async function cross(){
  await click('试玩小结')
  const original=await backup('导出试玩备份')
  assert.equal(original.auto.game.week,12)
  assert.equal(original.auto.game.phase,'report')
  const pages=original.auto.game.daybook.pages.filter(item=>item.field)
  assert.deepEqual(pages.map(q=>[q.week,q.id,q.decision?.option]),[[5,'erased-friday',0],[marks.sample,'reference-die',1]])
  const [order,chip]=pages.map(q=>q.field)
  assert.ok(order.qty>order.ready)
  if(reserve){
    const rows=original.auto.game.growth.history
    marks.inventory=[3,4,5].map(week=>{
      const line=rows.find(w=>w.week===week).lines.find(r=>r.id==='mint')
      const {direct,fine}=committed(line)
      return [line.price,line.made,line.sold,line.stock,direct,fine]
    })
    assert.deepEqual(marks.inventory,[[8,7,5,2,0,0],[5,6,8,0,7,0],[5,7,7,0,7,0]])
    assert.equal(order.ready,6)
  }
  assert.equal(order.answer.sent,order.qty)
  assert.equal(order.answer.fine,0)
  assert.equal(chip.kind,'probe')
  assert.ok(chip.qty>0)
  marks.order={promised:order.qty,ready:order.ready,sent:order.answer.sent,fine:order.answer.fine}
  marks.chip={lot:chip.qty,week:chip.source}
  await click('带档继续')
  await click('确认接续试玩')
  await btn('继续游戏').waitFor()
  await p.reload()
  await click('读取存档')
  const copy=await backup()
  assert.deepEqual(copy,original)
  marks.transfer=true
  await click('关闭')
  await click('继续游戏')
  assert.equal(await at('main').getAttribute('data-trial'),null)
}
async function run(){
  await p.goto(target.href)
  await click('试玩与旧档迁移')
  await click('十二周试玩')
  await click('进入试玩区')
  await at('main[data-trial]').waitFor()
  assert.equal(await btn('继续游戏').count(),0)
  await click('开始游戏')
  await story()
  for(let w=1;w<=32;w++){
    current=w
    await btn('办公室全景').waitFor()
    assert.match(await at('.week-index').innerText(),new RegExp('第 0?'+w+'\\s'))
    await act(w)
    await click('经营简报')
    await click('填入空闲日程')
    await click('推进本周')
    if(await btn('仍然推进').count())await click('仍然推进')
    await story()
    if(w===12)await cross()
    await click(w===32?'查看结局':/进入第.*周/)
    await story()
    if(w===12||w===22||w===32)console.log('W'+w+' verified')
  }
  await click('继续经营')
  await click('进入第 33 周')
  for(const [from,target] of [[33,/原班厂房/],[37,/把电话留在临津/]]){
    await click(target)
    await btn('放下约定').waitFor()
    for(let w=from;w<from+4;w++){
      current=w
      await click('推进第 '+w+' 周')
      await click('结算并看反馈')
      await btn('推进第 '+(w+1)+' 周').waitFor()
    }
    await at('.mandate-fresh').waitFor()
    assert.ok((await at('.mandate-fresh').innerText()).includes('第 '+(from+3)+' 周回信'))
    await frame()
    const loc=at('.mandate-fresh')
    const box=await loc.evaluate(el=>{
      const host=el.closest('.v-body')
      const a=el.getBoundingClientRect(),b=host.getBoundingClientRect()
      return {top:a.top,bottom:a.bottom,start:b.top,end:b.bottom,scroll:host.scrollTop}
    })
    assert.ok(box.top>=box.start&&box.bottom<=box.end,'Goal letter outside the reading area '+JSON.stringify(box))
    assert.equal(box.scroll,0,'The settlement hid the letter above the fold')
    assert.ok(await loc.getByRole('button',{name:'去总览续选'}).evaluate(el=>{
      const r=el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }),'The next goal control must be reachable without scrolling')
    marks['letter'+(from+3)]=box
    await scene('goal-'+(from+3))
    if(from===33)await click('去总览续选')
  }
  await click('存档')
  await click(/^位置 01/)
  await btn(/^位置 01 第/).waitFor()
  await frame()
  const latest=await backup()
  assert.deepEqual(latest.manual[0].game,latest.auto.game)
  const game=latest.auto.game
  assert.equal(game.week,32)
  assert.equal(game.reports.length,32)
  assert.equal(game.growth.after.week,41)
  assert.deepEqual(game.growth.after.goals.archive.map(a=>a.kind),['floor','care'])
  assert.ok(game.daybook.pages.filter(r=>r.field?.answer&&r.field.returning).length===2)
  await p.reload()
  await click('读取存档')
  const after=await backup()
  assert.deepEqual(after,latest)
  marks.reportCount=game.reports.length
  marks.end=game.growth.after.week
  marks.restored=true
  assert.deepEqual(issues,[])
  if(offline)assert.deepEqual([...requests],[target.href])
  if(dir)await writeFile(join(dir,'company.json'),JSON.stringify(marks,null,2)+'\n',{flag:'wx'})
  console.log('PASS',JSON.stringify(marks))
}
try{await run()}catch(error){
  console.error('At week',current,(await p.locator('body').ariaSnapshot().catch(()=>'')).slice(-1150))
  await scene('failure').catch(()=>{})
  throw error
}finally{await browser.close()}
