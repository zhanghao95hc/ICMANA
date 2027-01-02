// No user profiles. Visit each unpacked archive under its own file path,
// export through the game and verify using the other browser on the target.
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {companyCase} from '../tests/companyCase.ts'
import {continueCompany,runCompanyWeek} from '../src/industry.ts'
import {chooseTarget} from '../src/mandates.ts'
import {turn} from '../src/venture.ts'
import {fresh,serialize,restoreLibrary,saveTurn} from '../src/storage.ts'
import {version} from '../src/release.ts'
import {browserTarget,observePage} from './browser-target.mjs'

const histories=process.argv[3]||'releases'
const dest=browserTarget(process.argv[2])
function targetFor(v){return browserTarget(join(histories,v,'心动阈值.html'))}
const versions=['3.12.1','3.13.0','3.14.0','4.0.0-rc.1','4.0.0-rc.2','4.0.0-rc.3','4.0.0-rc.4','4.0.0-rc.5','4.0.0-rc.6']
function sample(v){
  const company=v==='3.14.0'||v.startsWith('4.0.0-rc.')?'public':'mint'
  let game=companyCase(company,v==='3.12.1'?8:v==='3.13.0'?23:33)
  if(company==='public'){
    game=chooseTarget(continueCompany(game),'listed')
    for(let k=0;k<4;k++)game=runCompanyWeek(game)
    game=runCompanyWeek(chooseTarget(game,'care'))
    const goals=game.growth.after.goals
    assert.equal(goals.archive[0].kind,'listed')
    assert.equal(goals.active.elapsed,1)
  }
  const lib=fresh()
  lib.settings.reduce=true
  lib.settings.muted=true
  lib.settings.edition=v==='3.13.0'?'original':'family'
  if(v!=='3.12.1')lib.settings.businessSize=1.15
  lib.auto=saveTurn(game)
  lib.manual=[1,2,3,4,5,6].map(w=>saveTurn(companyCase('mint',w)))
  return serialize(lib)
}
async function visit(browser,url,label,input,legacy){
  const offline=url.protocol==='file:'
  const ctx=await browser.newContext({offline,acceptDownloads:true,locale:'zh-CN',viewport:{width:1280,height:720}})
  try{
    const p=await ctx.newPage()
    p.setDefaultTimeout(18000)
    p.setDefaultNavigationTimeout(75000)
    const {issues,requests}=observePage(p,url)
    const button=name=>p.getByRole('button',{name,exact:true})
    const click=name=>button(name).click()
    await p.goto(url.href)
    await button('开始游戏').waitFor()
    assert.equal((await p.locator('.edition-link small').innerText()).trim(),label)
    if(legacy)await click('读取存档')
    else{
      await click('试玩与旧档迁移')
      await click('前往读档与导入')
    }
    await p.locator('input[type=file]').setInputFiles({name:'双城 · 旧版备份.json',mimeType:'application/json',buffer:Buffer.from(input)})
    await click('确认导入')
    await button('继续游戏').waitFor()
    await p.reload()
    await button('继续游戏').waitFor()
    await click('读取存档')
    const [file]=await Promise.all([p.waitForEvent('download'),click('导出备份')])
    const out=await readFile(await file.path(),'utf8')
    const saved=restoreLibrary(out)
    assert.ok(saved?.auto)
    assert.equal(saved.manual.filter(Boolean).length,6)
    if(!legacy)assert.deepEqual(saved,restoreLibrary(input))
    await click('关闭')
    await click('继续游戏')
    if(saved.auto.game.growth?.after){
      await button('推进第 38 周').waitFor()
      if(!legacy)assert.ok(await p.locator('.mandates').count())
    }else await button('办公室全景').waitFor()
    assert.deepEqual(issues,[])
    if(offline)assert.deepEqual([...requests],[url.href])
    return out
  }finally{await ctx.close()}
}
const browsers={}
try{
  for(const channel of ['chrome','msedge'])browsers[channel]=await chromium.launch({channel})
  for(const label of versions){
    const specimen=sample(label)
    for(const [from,to] of [['chrome','msedge'],['msedge','chrome']]){
      const exported=await visit(browsers[from],targetFor(label),label,specimen,true)
      const imported=await visit(browsers[to],dest,version,exported,false)
      const after=restoreLibrary(imported)
      console.log(label,from,'→',version,to,dest.protocol,'week',turn(after.auto.game),'six slots & complete data verified')
    }
  }
}finally{
  for(const b of Object.values(browsers))await b.close()
}
