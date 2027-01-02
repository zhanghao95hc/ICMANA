import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from './browser-target.mjs'
import {companyCase} from '../tests/companyCase.ts'
import {fresh,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
const target=browserTarget(process.argv[2])
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const ctx=await browser.newContext({offline:target.protocol==='file:',hasTouch:true,locale:'zh-CN',viewport:{width:1366,height:768},reducedMotion:'reduce'})
const p=await ctx.newPage()
const {issues}=observePage(p,target)
p.setDefaultTimeout(10000)
p.setDefaultNavigationTimeout(60000)
const button=name=>p.getByRole('button',{name,exact:typeof name==='string'})
const tap=name=>button(name).tap()
const key=k=>p.keyboard.press(k)
const output=process.env.PROOF_DIR
async function settle(){
  await p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))})
}
async function resize(w,h){await p.setViewportSize({width:w,height:h});await settle()}
async function image(tag){
  if(!output)return
  await mkdir(output,{recursive:true})
  await settle()
  await p.screenshot({path:join(output,'friday-'+tag+'.png'),animations:'disabled'})
}
async function launch(game,large=true){
  await p.goto(target.href)
  const l=fresh()
  l.auto=saveTurn(game)
  Object.assign(l.settings,{reduce:true,size:1.15,businessSize:large?1.15:1})
  assert.ok(parseLibrary(serialize(l)))
  await tap('读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'试排.json',mimeType:'application/json',buffer:Buffer.from(serialize(l))})
  await tap('确认导入')
  await tap('继续游戏')
  await settle()
}

const nav=name=>p.locator('.v-nav').getByRole('button',{name,exact:true}).tap()
async function center(sel){
  await p.locator(sel).first().evaluate(x=>x.scrollIntoView({block:'center'}))
  await settle()
}
async function check(sel,name){
  for(const [w,h] of [[1366,768],[1280,720],[390,844],[320,568],[844,390]]){
    await resize(w,h)
    await center(sel)
    const r=await p.locator(sel).first().evaluate(el=>({
      x:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,overflow:el.scrollWidth-el.clientWidth,
      parent:el.closest('.v-body')&&el.closest('.v-body').scrollWidth-el.closest('.v-body').clientWidth
    }))
    if(w===1366||w===390||r.overflow>2||r.parent>2)await image(name+'-'+w)
    assert.ok(r.x>=-1&&r.right<=w+1&&r.overflow<=2&&r.parent<=2,name+' '+w+' '+JSON.stringify(r))
  }
  await resize(1366,768)
}
try{
  const initial=companyCase()
  await launch(initial)
  await p.locator('.company-portrait summary').tap()
  assert.match(await p.locator('.company-portrait').innerText(),/精品小队/)
  await check('.company-portrait','ending')
  await tap('继续经营')
  await tap('进入第 33 周')
  await check('.mandates','goals')
  await p.locator('.mandate-history').tap()
  await p.locator('.v-nav').getByRole('button',{name:'经营总览',exact:true}).tap()
  await nav('融资上市')
  await p.locator('.fund-compare summary').tap()
  await check('.fund-compare','funding')
  assert.match(await p.locator('.fund-compare').innerText(),/天使投资[\s\S]+发行 25%/)
  await nav('经营总览')
  await tap('暂不设目标')
  await tap('重新选目标')
  await tap(/薄荷 · 空出一层货架/)
  await button('放下约定').waitFor()
  await nav('园区扩招')
  await resize(390,844)
  for(const [label,sel] of [['调整人数','.v-hiring'],['楼层租约','.v-place'],['成本与产能','.staff-estimate']]){
    await tap(label)
    const focus=await p.locator(sel).evaluate(el=>el===document.activeElement&&el.getBoundingClientRect().top<innerHeight-40)
    assert.ok(focus,label)
  }
  await check('.staff-estimate','staff')
  await nav('市场反馈')
  await check('.response-card','sales')
  await tap('试算调整薄荷')
  await check('.four-cash','cash')
  assert.match(await p.locator('.four-cash').innerText(),/1,372/)
  assert.equal(await p.getByLabel('推演排产策略').inputValue(),'demand')
  await tap('应用推演方案')
  await tap('应用方案')
  await button('应用方案').waitFor({state:'hidden'})
  for(let w=33;w<=36;w++){
    await tap('推进第 '+w+' 周')
    await tap('结算并看反馈')
    await button('推进第 '+(w+1)+' 周').waitFor()
    if(w===33){
      await p.locator('.net-explanation summary').tap()
      assert.match(await p.locator('.net-explanation').innerText(),/比当时推演 0 万/)
      await check('.net-explanation','actual')
    }
  }
  await check('.mandate-fresh','letter')
  assert.match(await p.locator('.mandate-fresh').innerText(),/第 36 周回信.* · 达成/)
  await tap('去总览续选')
  await tap(/把电话留在临津/)
  await resize(390,844)
  for(let w=37;w<=40;w++){
    await tap('推进第 '+w+' 周')
    await tap('结算并看反馈')
    await button('推进第 '+(w+1)+' 周').waitFor()
  }
  await center('.mandate-fresh')
  await image('second-letter')
  assert.match(await p.locator('.mandate-fresh').innerText(),/第 40 周回信.* · 达成/)
  await tap('存档')
  const [file]=await Promise.all([p.waitForEvent('download'),tap('导出备份')])
  const g=parseLibrary(await readFile(await file.path(),'utf8')).auto.game
  assert.equal(g.growth.after.goals.archive.length,2)
  assert.equal(g.growth.after.footprint.focus.stock,32)
  assert.equal(g.growth.after.week,41)
  assert.deepEqual(issues,[])
  console.log('W32→41 经营侧记、扩编、试算、预估与实收、两封回信、复核导出，40 种布局通过',browser.version())
}catch(e){
  console.error((await p.locator('body').ariaSnapshot()).slice(-940))
  await image('issue')
  throw e
}finally{await browser.close()}
