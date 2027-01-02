// Switch binaries only inside a fresh disposable directory. The older build
// is identified by its unmodified 3.12.0 HTML hash, never by a filename.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {copyFile,mkdir,mkdtemp,readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {observePage} from '../../scripts/browser-target.mjs'
import {KEY,parseLibrary} from '../../src/storage.ts'
import {version as candidate} from '../../src/release.ts'
import history from './history.json' with {type:'json'}

const channel=process.env.BROWSER||'chrome'
assert.ok(['chrome','msedge'].includes(channel))
const base=resolve(process.env.PROOF_DIR||'output/playwright')
const release=resolve('releases',candidate)
const file='心动阈值.html'
const baseline=resolve(process.argv[2]||join('releases','3.12.0',file))
const latest=resolve(process.argv[3]||join(release,file))
const manifest=JSON.parse(await readFile(join(release,'manifest.json'),'utf8'))
assert.equal(manifest.version,candidate)
const originalHash='14595efb93b0f4b0772dea6b46fcb9d99ec5e85c5c4c0140f3d6097aa6fc4f33'
const newHash=manifest.files[file].sha256
const sample=history.rows.find(item=>item.file==='legacy-report32.json')
assert.ok(sample)
const fixture=resolve(process.env.HISTORY_DIR||'releases/复建资料/历史测试',sample.file)
const digest=async f=>createHash('sha256').update(await readFile(f)).digest('hex')
assert.equal(await digest(fixture),sample.sha256)
assert.equal(await digest(baseline),originalHash)
assert.equal(await digest(latest),newHash)
await mkdir(base,{recursive:true})
const dir=await mkdtemp(join(base,'隔离回退 '+candidate+' '+channel+' '))
const src=join(dir,file)
const target=pathToFileURL(src)
const browser=await chromium.launch({channel,headless:true})
const context=await browser.newContext({offline:true,reducedMotion:'reduce',acceptDownloads:true,viewport:{width:1280,height:720}})
const tap=(p,name)=>p.getByRole('button',{name,exact:true}).click()
const start=async(v)=>{
 await copyFile(v==='3.12.0'?baseline:latest,src)
 assert.equal(await digest(src),v==='3.12.0'?originalHash:newHash)
 const p=await context.newPage(),watch=observePage(p,target)
 p.setDefaultTimeout(17000)
 p.setDefaultNavigationTimeout(60000)
 await p.goto(target.href)
 await p.getByRole('button',{name:'开始游戏'}).waitFor()
 assert.equal(await p.locator('.edition-link small').textContent(),v)
 assert.match(await p.title(),/心动阈值/)
 p.finish=async()=>{
  assert.deepEqual(watch.issues,[])
  assert.deepEqual([...watch.requests],[target.href])
  await p.close()
 }
 return p
}
const saved=async(p)=>parseLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
try{
 const old=await start('3.12.0')
 await tap(old,'读取存档')
 await old.locator('input[type=file]').setInputFiles(fixture)
 await tap(old,'确认导入')
 await tap(old,'继续游戏')
 await tap(old,'前往角色衣橱')
 await tap(old,'原版')
 await tap(old,'雨落第一轨')
 await tap(old,'购买立绘')
 await tap(old,'确认购买')
 await tap(old,'换上')
 await tap(old,'关闭')
 const oldRecord=await saved(old)
 assert.equal(oldRecord.closet.special.shen,'spring')
 assert.equal(oldRecord.auto.game.week,32)
 await old.finish()
 const upgraded=await start(candidate)
 await tap(upgraded,'继续游戏')
 await tap(upgraded,'菜单')
 await tap(upgraded,'保存进度')
 const empty=upgraded.locator('.blank-slot:enabled')
 if(await empty.count()){
  await empty.first().click()
  await upgraded.getByText(/进度已存入位置/).waitFor()
 }
 const after=await saved(upgraded)
 for (const name of ['album','closet','settings','auto'])assert.deepEqual(after[name],oldRecord[name])
 const [fileout]=await Promise.all([upgraded.waitForEvent('download'),tap(upgraded,'导出备份')])
 const data=await readFile(await fileout.path(),'utf8')
 assert.deepEqual(parseLibrary(data),after)
 assert.equal(Object.hasOwn(JSON.parse(data),'_revision'),false)
 assert.ok(after.manual.some(item=>item?.game.week===32))
 await upgraded.finish()
 const rollback=await start('3.12.0')
 await tap(rollback,'继续游戏')
 await tap(rollback,'前往角色衣橱')
 assert.equal((await rollback.locator('.coin-balance b').innerText()).replaceAll(',',''),'2122')
 await tap(rollback,'关闭')
 const again=await saved(rollback)
 for(const name of ['album','closet','manual'])assert.deepEqual(again[name],after[name])
 assert.deepEqual(again.auto.game,after.auto.game)
 await rollback.finish()
 const reopen=await start(candidate)
 await tap(reopen,'继续游戏')
 await tap(reopen,'前往角色衣橱')
 assert.equal((await reopen.locator('.coin-balance b').innerText()).replaceAll(',',''),'2122')
 await reopen.finish()
 assert.equal((await readFile(src)).length,manifest.files[file].bytes)
 console.log('PASS',channel,browser.version(),candidate,'offline 3.12.0 -> candidate -> 3.12.0 -> candidate, same path, week 32, manual and album, 2122 coins')
}finally{await browser.close()}
