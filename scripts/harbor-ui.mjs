import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {browserTarget,observePage} from './browser-target.mjs'
import {companyCase} from '../tests/companyCase.ts'
import {reportWeek} from '../tests/play.ts'
import {fresh,KEY,TRIAL_KEY,restoreLibrary,saveTurn,serialize} from '../src/storage.ts'
import {version} from '../src/release.ts'

const target=browserTarget(process.argv[2])
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const ctx=await browser.newContext({offline:target.protocol==='file:',locale:'zh-CN',viewport:{width:1366,height:768},
  reducedMotion:'reduce',hasTouch:true,acceptDownloads:true})
const p=await ctx.newPage()
const {issues}=observePage(p,target)
p.setDefaultTimeout(11000)
p.setDefaultNavigationTimeout(60000)
const button=name=>p.getByRole('button',{name,exact:typeof name==='string'})
const tap=name=>button(name).tap()
const sizes=[[1366,768],[1024,600],[960,540],[390,844],[320,568],[844,390],[568,320],[768,1024],[1280,720],[1920,1080]]
const dest=process.env.PROOF_DIR
if(dest)await mkdir(dest,{recursive:true})
async function shot(name){
  if(dest)await p.screenshot({path:join(dest,'port-'+name+'.png'),animations:'disabled'})
}
async function resize(width,height){
  await p.setViewportSize({width,height})
  await p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))})
}
async function layouts(type,selector){
  for(const [w,h] of sizes){
    await resize(w,h)
    const report=await p.locator(selector).evaluate(el=>{
      const box=el.getBoundingClientRect(),hits=[]
      for(const b of el.querySelectorAll('button,select,input')){
        const r=b.getBoundingClientRect()
        if(!r.width||b.disabled||r.top<0||r.bottom>innerHeight)continue
        const scroll=b.closest('.scroll')
        if(scroll&&(r.top<scroll.getBoundingClientRect().top||r.bottom>scroll.getBoundingClientRect().bottom))continue
        const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
        if(!b.contains(top))hits.push([b.textContent.slice(0,13),top?.className||'?'])
      }
      return {outer:Math.max(-box.left,-box.top,box.right-innerWidth,box.bottom-innerHeight),
        spill:Math.max(...[el,...el.querySelectorAll('.harbor-body,.harbor-tabs,.harbor-fields,.harbor-row,.harbor-current')].map(n=>n.scrollWidth-n.clientWidth)),
        hits}
    })
    if([320,1366,390,568].includes(w)||report.hits.length)await shot(type+'-'+w)
    assert.ok(report.outer<=1&&report.spill<=2&&!report.hits.length,type+' '+w+' '+JSON.stringify(report))
  }
  await resize(1366,768)
}
async function backup(name){
  const [dl]=await Promise.all([p.waitForEvent('download'),tap(name)])
  return readFile(await dl.path(),'utf8')
}
const input=raw=>p.locator('input[type=file]').setInputFiles({name:'受控样本.json',mimeType:'application/json',buffer:Buffer.from(raw)})
async function use(lib){
  await input(serialize(lib))
  await tap('确认导入')
  await button('继续游戏').waitFor()
}
const raw=key=>p.evaluate(k=>localStorage.getItem(k),key)
const area=trial=>p.locator(trial?'main[data-trial]':'main:not([data-trial])').waitFor()
const marker='测试用隐私标记_48519'
function specimen(w,ending=false){
  const game=companyCase('mint',w)
  game.reminders={[w]:marker}
  const lib=fresh()
  lib.settings.reduce=true
  lib.manual[3]=saveTurn(game)
  lib.auto=ending?saveTurn(reportWeek(game),lib.manual[3]):lib.manual[3]
  return restoreLibrary(serialize(lib))
}
try{
  const source=specimen(12,true),existing=specimen(23)
  await p.goto(target.href)
  await button('开始游戏').waitFor()
  await layouts('first','.title-screen')
  await tap('试玩与旧档迁移')
  await layouts('intro','.harbor')
  await tap('前往读档与导入')
  await use(existing)
  const keep=await raw(KEY)
  assert.ok(keep.includes(marker))
  await layouts('returning','.title-screen')
  await tap('试玩与旧档迁移')
  await tap('十二周试玩')
  await tap('进入试玩区')
  await area(true)
  assert.equal(await raw(TRIAL_KEY),null)
  await p.reload()
  await area(true)
  await tap('读取存档')
  await input(serialize(existing))
  await p.getByText(/备份含第 12 周以后的内容/).waitFor()
  assert.equal(await raw(TRIAL_KEY),null)
  await use(source)
  const own=await raw(TRIAL_KEY)
  assert.equal(await raw(KEY),keep)
  await tap('继续游戏')
  await tap('试玩小结')
  await layouts('week12','.harbor')
  const share=await backup('导出试玩备份')
  assert.deepEqual(restoreLibrary(share),source)
  await tap('带档继续')
  await p.getByRole('dialog',{name:'已保护完整模式的记录'}).waitFor()
  await tap('取消')
  assert.equal(await raw(KEY),keep)
  assert.equal(await raw(TRIAL_KEY),own)
  await tap('诊断反馈')
  await p.getByLabel('附上我的试玩反馈').check()
  await p.getByLabel('有关页面').selectOption({label:'存档与迁移'})
  await p.getByRole('combobox',{name:'影响'}).selectOption({label:'还能继续'})
  await tap('预览诊断')
  await layouts('privacy','.harbor')
  const preview=await p.locator('.harbor pre').innerText()
  assert.equal(preview,await backup('下载反馈文件'))
  for(const secret of [marker,'reminders','frames','balance','lastWeek','history','href','受控样本','userAgent','trial12','chrome://','file:///','http:','_revision'])assert.ok(!preview.includes(secret),secret)
  const info=JSON.parse(preview)
  assert.equal(info.version,version)
  assert.equal(info.feedback.topic,'存档与迁移')
  assert.equal(info.feedback.impact,'还能继续')
  assert.equal(info.environment.page,target.protocol==='file:'?'单文件':'网页')
  assert.ok(info.events.some(r=>r.event==='导入'&&r.result==='格式不符'))
  await tap('清空记录')
  await tap('预览诊断')
  const clean=JSON.parse(await backup('下载诊断文件'))
  assert.deepEqual(clean.events,[])
  assert.equal(clean.feedback,undefined)
  await tap('十二周试玩')
  await tap('切回完整模式')
  await area(false)
  await p.reload()
  await area(false)
  assert.equal(await raw(KEY),keep)
  await tap('读取存档')
  assert.deepEqual(restoreLibrary(await backup('导出备份')),existing)
  await tap('关闭')
  await tap('试玩与旧档迁移')
  await tap('十二周试玩')
  await tap('进入试玩区')
  await area(true)
  assert.equal(await raw(TRIAL_KEY),own)
  await tap('继续游戏')
  await tap('试玩小结')
  await tap('返回第 12 周周报')
  await tap('重排本周')
  await tap('回到周初')
  await button('办公室全景').waitFor()
  assert.equal(await raw(KEY),keep)
  assert.deepEqual(restoreLibrary(await raw(TRIAL_KEY)).auto.game,source.auto.weekStart)
  // Isolated test storage only. Confirm against another real tab just before
  // the write, then induce an actual lack of space for the destination.
  const other=await ctx.newPage()
  await other.goto(target.href)
  const second=observePage(other,target)
  const launch=async()=>{
    await p.evaluate(([full,trial,data])=>{
      localStorage.removeItem(full)
      localStorage.setItem(trial,data)
    },[KEY,TRIAL_KEY,own])
    await p.reload()
    await area(true)
    await tap('继续游戏')
    await tap('试玩小结')
    await tap('带档继续')
    await button('确认接续试玩').waitFor()
  }
  const modify=async(key,data)=>{
    await other.bringToFront()
    await other.evaluate(([k,v,lock])=>navigator.locks.request(lock,()=>localStorage.setItem(k,v)),[key,data,KEY+'.writer'])
    await p.bringToFront()
    assert.equal(await raw(key),data)
  }
  for(const key of [KEY,TRIAL_KEY]){
    await launch()
    const changed=key===KEY?keep:serialize(specimen(8))
    await modify(key,changed)
    await tap('确认接续试玩')
    await p.getByText(/未切换到完整模式。其他窗口/).waitFor()
    await area(true)
    assert.equal(await raw(KEY),key===KEY?changed:null)
    assert.equal(await raw(TRIAL_KEY),key===TRIAL_KEY?changed:own)
    assert.deepEqual(restoreLibrary(await backup('导出试玩备份')),source)
  }
  await launch()
  await p.evaluate(()=>{
    let i=0
    for(let n=1048576;n>=8;n>>=1){
      for(let j=0;j<32;j++){
        try{localStorage.setItem('quota-sample-'+i++,'x'.repeat(n))}catch{break}
      }
    }
  })
  await tap('确认接续试玩')
  await p.getByText(/未切换到完整模式。.*空间不足/).waitFor()
  assert.equal(await raw(KEY),null)
  assert.equal(await raw(TRIAL_KEY),own)
  await area(true)
  await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('quota-sample-')).forEach(k=>localStorage.removeItem(k)))
  await tap('带档继续')
  await tap('确认接续试玩')
  await area(false)
  await p.reload()
  await button('继续游戏').waitFor()
  assert.deepEqual(restoreLibrary(await raw(KEY)),source)
  assert.equal(await raw(TRIAL_KEY),own)
  assert.deepEqual(second.issues,[])
  await other.close()
  assert.deepEqual(issues,[])
  console.log(browser.version(),target.protocol,'50 布局、独立试玩、超期拒收、原档保护、重排、隐私、双页面冲突、空间不足与重试通过')
}catch(e){
  await shot('failure')
  console.log((await p.locator('body').ariaSnapshot()).slice(-550))
  throw e
}finally{
  await browser.close()
}
