// Use only disposable Chromium profiles. Close the entire browser between runs.
// Exercise OS-backed storage, a paused renderer and another extraction path, then
// restore an in-game export in a second empty profile. No user data required.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {copyFile,mkdir,mkdtemp,readFile,realpath,rm,writeFile} from 'node:fs/promises'
import {basename,dirname,join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {KEY,TRIAL_KEY,fresh,saveTurn,serialize,restoreLibrary} from '../../src/storage.ts'
import {version} from '../../src/release.ts'
import {wallet,creditReceipts} from '../../src/wardrobe.ts'
import {remember,resume} from '../../src/engine.ts'
import {companyCase} from '../companyCase.ts'
import {build,post} from '../play.ts'
import {viewRoom} from '../../src/management.ts'

const channel=process.env.BROWSER||'chrome'
assert.ok(['chrome','msedge'].includes(channel))
const target=browserTarget(process.argv[2])
const offline=target.protocol==='file:'
const medium=offline?'file':'web'
const result={version,channel,medium,launches:0}
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const initial=companyCase('public',23)
const now=viewRoom(post(build(initial,'branch'),'su','river'),'office')
const saved=saveTurn(now,saveTurn(initial))
const sample={...fresh(),auto:saved,manual:Array(6).fill(saved)}
Object.assign(sample.settings,{muted:true,reduce:true,edition:'original',workspace:'full'})
const full=restoreLibrary(serialize(sample))
const demo=fresh()
demo.settings.muted=true
demo.settings.reduce=true
demo.auto=demo.manual[2]=saveTurn(companyCase('mint',9))
const trial=restoreLibrary(serialize(demo))
assert.ok(full&&trial&&wallet(full).balance>=48)
const host=await realpath(tmpdir())
const workspace=await mkdtemp(join(host,'silicon-restore-'))
const first=join(workspace,'空白测试 A')
const second=join(workspace,'空白测试 B')
const button=(page,name)=>page.getByRole('button',{name,exact:true})
const tap=(page,name)=>button(page,name).click()
const read=page=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[KEY,TRIAL_KEY])
async function check(page,expected){
  const records=await read(page)
  for(const [n,library] of expected.entries()){
    if(library===null)assert.equal(records[n],null)
    else assert.deepEqual(restoreLibrary(records[n]),library)
  }
}
const raw=library=>Buffer.from(serialize(library))
async function load(page,buffer){
  await tap(page,'读取存档')
  await page.locator('input[type=file]').setInputFiles({name:'测试资料.json',mimeType:'application/json',buffer})
  await tap(page,'确认导入')
  await page.locator('.toast').filter({hasText:'备份已导入'}).waitFor()
  await button(page,'继续游戏').waitFor()
}
async function launch(profile,run){
  const ctx=await chromium.launchPersistentContext(profile,{
    channel,headless:true,offline,locale:'zh-CN',acceptDownloads:true,viewport:{width:1280,height:720}
  })
  try{
    result.launches++
    const browser=ctx.browser().version()
    if(result.browser)assert.equal(browser,result.browser)
    result.browser=browser
    ctx.setDefaultTimeout(15000)
    ctx.setDefaultNavigationTimeout(60000)
    const visits=[]
    async function open(url=target){
      const page=await ctx.newPage()
      const report=observePage(page,url)
      visits.push({url,report})
      await page.goto(url.href)
      await button(page,'读取存档').waitFor()
      assert.equal(await page.locator('.edition-link small').textContent(),version)
      return page
    }
    await run(ctx,open)
    for(const {url,report} of visits){
      assert.deepEqual(report.issues,[])
      if(offline)assert.deepEqual([...report.requests],[url.href])
    }
  }finally{await ctx.close()}
}
async function select(page,other){
  await tap(page,'角色衣橱')
  if(other)await tap(page,'夏岚')
  await tap(page,other?'链条上的花':'雨落第一轨')
  await tap(page,'购买立绘')
  await button(page,'确认购买').waitFor()
}
async function project(){
  let alternate=target
  if(offline){
    const manifest=JSON.parse(await readFile(join('releases',version,'manifest.json'),'utf8'))
    const file='心动阈值.html'
    const source=fileURLToPath(target)
    result.htmlSha256=sha(await readFile(source))
    assert.equal(result.htmlSha256,manifest.files[file].sha256)
    const dir=join(workspace,'换目录 #2　另一份解压')
    await mkdir(dir)
    await copyFile(source,join(dir,file))
    alternate=pathToFileURL(join(dir,file))
  }
  let original,updated,finalRecord,backup
  await launch(first,async(_,open)=>{
    const p=await open()
    await check(p,[null,null])
    await load(p,raw(full))
    await check(p,[full,null])
    await tap(p,'试玩与旧档迁移')
    await tap(p,'十二周试玩')
    await tap(p,'进入试玩区')
    await button(p,'试玩区 · 返回完整模式').waitFor()
    await load(p,raw(trial))
    await check(p,[full,trial])
    original=await read(p)
  })
  console.log('1. Imported separate W23 and W9 records, closed browser')
  await launch(first,async(ctx,open)=>{
    const tab=await open()
    assert.deepEqual(await read(tab),original)
    const alt=await open(alternate)
    const discovered=await read(alt)
    const shared=discovered[0]!==null
    if(shared)assert.deepEqual(discovered,original)
    else assert.deepEqual(discovered,[null,null])
    result.sharedPath=offline?shared:null
    const visible=shared?alt:await open()
    await select(tab,true)
    await select(visible,false)
    await visible.bringToFront()
    const cdp=await ctx.newCDPSession(tab)
    // Headless Playwright emulates focus, so an accepted lifecycle command
    // alone is not proof that execution stopped. Pause this one renderer,
    // wait for its own debugger acknowledgement and resume only after the
    // peer's purchase has been read back. This is not a device sleep test.
    await cdp.send('Debugger.enable')
    const paused=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Tab failed to pause')),8000)
      cdp.once('Debugger.paused',()=>{clearTimeout(timer);resolve()})
    })
    await cdp.send('Debugger.pause')
    let completed=false
    const probe=tab.evaluate(()=>document.title).then(title=>{completed=true;return title})
    await paused
    try{
      await tap(visible,'确认购买')
      await visible.locator('.newly-bought').waitFor()
      updated=await read(visible)
      assert.equal(completed,false,'Tab resumed before the peer purchase completed')
      finalRecord=restoreLibrary(updated[0])
      assert.equal(updated[1],original[1])
      assert.deepEqual(finalRecord.closet.paid,['shen-spring'])
      assert.equal(wallet(finalRecord).balance,wallet(full).balance-48)
      for(const key of ['auto','manual','settings','album'])assert.deepEqual(finalRecord[key],full[key])
    }finally{
      await cdp.send('Debugger.resume')
      await cdp.send('Debugger.disable')
    }
    await tab.bringToFront()
    assert.match(await probe,/心动阈值/)
    const action=button(tab,'确认购买')
    const attempted=await action.isVisible()&&await action.isEnabled()
    if(attempted)await action.click()
    result.staleConfirmation=attempted?'rechecked':'dismissed or disabled'
    await button(tab,'核对存档').waitFor()
    await tab.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).closet?.paid?.includes('shen-spring'),KEY)
    assert.deepEqual(await read(tab),updated)
    assert.deepEqual(await read(visible),updated)
    if(!shared)assert.deepEqual(await read(alt),[null,null])
    result.staleTab='blocked'
  })
  console.log('2. Paused renderer resumed, stale purchase blocked, browser closed')
  await launch(first,async(_,open)=>{
    const p=await open()
    assert.deepEqual(await read(p),updated)
    await check(p,[finalRecord,trial])
    await tap(p,'读取存档')
    const [download]=await Promise.all([p.waitForEvent('download'),tap(p,'导出备份')])
    backup=await readFile(await download.path())
    assert.equal(Object.hasOwn(JSON.parse(backup),'_revision'),false)
    assert.deepEqual(restoreLibrary(backup.toString()),finalRecord)
    assert.ok(finalRecord.manual.every(row=>row?.game.week===23))
  })
  console.log('3. Both records survived restart. Full export verified')
  await launch(second,async(_,open)=>{
    const p=await open(alternate)
    await check(p,[null,null])
    await load(p,backup)
    await check(p,[finalRecord,null])
  })
  await launch(second,async(_,open)=>{
    const p=await open(alternate)
    await check(p,[finalRecord,null])
    await tap(p,'继续游戏')
    await button(p,'办公室全景').waitFor()
    // Continuing is a *new* autosave. Observe it, not the unmodified
    // imported copy. The synthetic W23 record also unlocks Su's first
    // album entry and both completed contracts when continued.
    await p.waitForFunction(({key,at})=>JSON.parse(localStorage.getItem(key)).auto.at!==at,
      {key:KEY,at:finalRecord.auto.at})
    const game=resume(finalRecord.auto.game)
    const next=creditReceipts({
      ...finalRecord,auto:saveTurn(game,finalRecord.auto),album:remember(finalRecord.album,game)
    },game)
    const actual=restoreLibrary((await read(p))[0])
    assert.ok(actual.auto.at>finalRecord.auto.at)
    next.auto.at=actual.auto.at
    assert.equal(actual.auto.game.week,23)
    assert.equal(wallet(actual).balance,wallet(full).balance-48)
    assert.deepEqual(actual.manual,finalRecord.manual)
    assert.ok(actual.album.unlocked.includes('su-cover'))
    await check(p,[next,null])
    finalRecord=next
  })
  await launch(second,async(_,open)=>{
    const p=await open(alternate)
    await check(p,[finalRecord,null])
  })
  Object.assign(result,{afterResume:true,week:23,trial:9,manual:6,balanceDelta:-48,restored:true})
}
try{await project()}
finally{
  // Only clean up the unique directory returned by this invocation.
  const actual=await realpath(workspace)
  assert.equal(dirname(actual),host)
  assert.match(basename(actual),/^silicon-restore-[A-Za-z0-9]{6}$/)
  await rm(actual,{recursive:true,force:true,maxRetries:8,retryDelay:300})
}
if(process.env.PROOF_DIR){
  const base=resolve(process.env.PROOF_DIR)
  await mkdir(base,{recursive:true})
  await writeFile(join(base,'restart-'+channel+'-'+medium+'.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
}
console.log('PASS',JSON.stringify(result))
