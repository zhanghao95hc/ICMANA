// One private browser context per case. Only the next write to this game's
// full-mode key is targeted. Never overwrite or read an existing profile.
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {KEY,fresh,serialize,restoreLibrary,saveTurn} from '../../src/storage.ts'
import {wallet} from '../../src/wardrobe.ts'
import {companyCase} from '../companyCase.ts'
import {version} from '../../src/release.ts'

const target=browserTarget(process.argv[2])
const channel=process.env.BROWSER||'chrome'
const offline=target.protocol==='file:'
const dir=process.env.PROOF_DIR||'output/playwright'
await mkdir(dir,{recursive:true})
const b=await chromium.launch({channel,headless:true})
const start=fresh()
Object.assign(start.settings,{edition:'original',reduce:true,muted:true,businessSize:1.15})
start.closet={credited:{42:48},special:{},paid:[],favorites:[]}
const purchase=serialize(start)
const f=fresh()
const turn=saveTurn(companyCase('mint',5))
const arrival=serialize({...f,auto:turn,manual:Array(6).fill(turn)})
assert.ok(restoreLibrary(arrival))
const input=raw=>({name:'隔离样本.json',mimeType:'application/json',buffer:Buffer.from(raw)})

async function run(kind,width=1366,height=768){
  const ctx=await b.newContext({offline,locale:'zh-CN',acceptDownloads:true,viewport:{width,height}})
  const p=await ctx.newPage()
  p.setDefaultTimeout(12000)
  p.setDefaultNavigationTimeout(60000)
  const {issues,requests}=observePage(p,target)
  const btn=name=>p.getByRole('button',{name,exact:true})
  const click=name=>btn(name).click()
  const choose=async raw=>p.locator('input[type=file]').setInputFiles(input(raw))
  const screenshot=async name=>{
    await p.evaluate(async()=>{
      await document.fonts.ready
      await Promise.allSettled(document.getAnimations().filter(a=>a.effect?.getComputedTiming().endTime<=1200&&a.playState==='running').map(a=>a.finished))
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    })
    await p.screenshot({path:join(dir,'review-'+name+'-'+width+'.png')})
  }
  const disk=()=>p.evaluate(k=>localStorage.getItem(k),KEY)
  const count=()=>p.evaluate(()=>window.badRead?.writes)
  const download=async name=>{
    const [file]=await Promise.all([p.waitForEvent('download'),click(name)])
    const bytes=await readFile(await file.path(),'utf8')
    await file.delete()
    return bytes
  }
  const restore=async()=>{
    await Promise.all([p.waitForEvent('load'),click('载入本机记录')])
    await btn('开始游戏').waitFor()
    assert.equal(await p.locator('.save-warning').count(),0)
  }
  const review=async()=>{
    await click('核对本机记录')
    await btn('载入本机记录').waitFor()
    return p.locator('.confirm .explain').innerText()
  }
  const arm=()=>p.evaluate(({key,kind})=>{
    const {getItem:get,setItem:put}=Storage.prototype
    const fault=window.badRead={writes:0,reads:0,remaining:0}
    Storage.prototype.setItem=function(k,v){
      if(k!==key)return put.call(this,k,v)
      fault.writes++
      if(kind==='ignored')return
      put.call(this,k,v)
      if(fault.writes===1)fault.remaining=kind==='once'?1:kind==='delayed'?3:2
    }
    Storage.prototype.getItem=function(k){
      if(k===key&&fault.remaining>0){
        fault.remaining--
        fault.reads++
        throw new DOMException('Temporary read denial','SecurityError')
      }
      return get.call(this,k)
    }
  },{key:KEY,kind})
  try{
    await p.goto(target.href)
    assert.equal(await p.locator('.edition-link small').innerText(),version)
    await click('读取存档')
    await choose(purchase)
    await btn('确认导入').waitFor()
    if(kind==='delayed')await screenshot('adopt')
    await click('确认导入')
    await p.locator('.toast').filter({hasText:'备份已导入'}).waitFor()
    await btn('角色衣橱').waitFor()
    const orig=await disk()
    assert.equal(wallet(restoreLibrary(orig)).balance,48)
    if(kind==='import'){
      await click('读取存档')
      await choose(arrival)
      await arm()
      await click('确认导入')
      await btn('核对本机记录').waitFor()
      assert.match(await p.locator('.toast').innerText(),/待核对/)
      assert.doesNotMatch(await p.locator('.toast').innerText(),/导入失败|已导入/)
      assert.ok(await btn('导入').isDisabled())
      assert.equal(wallet(restoreLibrary(await download('导出备份'))).balance,48)
      const text=await review()
      assert.match(text,/第 5 周/)
      assert.match(text,/手动 6 份/)
      assert.equal(await count(),1)
      await restore()
      const loaded=restoreLibrary(await disk())
      assert.deepEqual(loaded,restoreLibrary(arrival))
      await btn('继续游戏').waitFor()
    }else if(kind==='auto'){
      await arm()
      await click('切换至夏岚')
      await p.locator('.save-warning').waitFor()
      await click('切换至沈知微')
      await p.locator('.save-warning').click()
      const pageCopy=restoreLibrary(await download('导出备份'))
      assert.equal(pageCopy.album.pinned,'shen')
      await review()
      assert.equal(restoreLibrary(await download('下载本机副本')).album.pinned,'xia')
      assert.equal(restoreLibrary(await disk()).album.pinned,'xia')
      assert.equal(await count(),1)
      await review()
      await restore()
      assert.equal(restoreLibrary(await disk()).album.pinned,'xia')
    }else{
      await click('角色衣橱')
      await click('雨落第一轨')
      await click('购买立绘')
      await arm()
      await click('确认购买')
      if(kind==='once'){
        await p.locator('.newly-bought').waitFor()
        assert.equal(await p.locator('.coin-balance b').innerText(),'0')
        assert.equal(await p.evaluate(()=>window.badRead.reads),1)
        assert.equal(await count(),1)
        await p.reload()
      }else{
        await btn('核对存档').waitFor()
        const text=await p.locator('.toast').innerText()
        assert.match(text,/购买结果待核对/)
        assert.doesNotMatch(text,/未扣|已购买|已收入/)
        assert.equal(await p.locator('.coin-balance b').innerText(),'48')
        assert.equal(await btn('购买立绘').count(),0)
        await click('核对存档')
        await btn('核对本机记录').waitFor()
        assert.ok(await btn('导入').isDisabled())
        if(kind==='delayed'){
          await click('核对本机记录')
          await p.locator('.toast').filter({hasText:'暂时读不到'}).waitFor()
          assert.equal(await count(),1)
        }
        if(kind==='ignored'){
          await click('核对本机记录')
          await p.locator('.toast').filter({hasText:'操作前一致'}).waitFor()
          assert.equal(await disk(),orig)
          assert.equal(await count(),1)
          assert.equal(await btn('核对本机记录').count(),0)
          assert.ok(await btn('导入').isEnabled())
          return
        }
        const saved=await disk()
        assert.equal(await count(),1)
        assert.equal(wallet(restoreLibrary(saved)).balance,0)
        assert.equal(wallet(restoreLibrary(await download('导出备份'))).balance,48)
        const info=await review()
        assert.match(info,/已找到刚才写入的记录/)
        assert.match(info,/本机已收录「雨落第一轨」/)
        for(const [pos,label,gold] of [[0,'本页',48],[1,'本机',0]]){
          const col=p.locator('.record-column').nth(pos)
          assert.equal(await col.locator('b').textContent(),label)
          assert.equal(await col.locator('[data-change]').first().textContent(),'衣橱金 '+gold)
        }
        if(kind==='delayed'){
          for(const title of ['导出本页副本','下载本机副本','载入本机记录']){
            const area=await btn(title).boundingBox()
            assert.ok(area&&area.height>=39.99&&area.width>=39.99&&area.x>=0&&area.y>=0&&area.x+area.width<=width+.2&&area.y+area.height<=height+.2,JSON.stringify({title,width,height,area}))
          }
          await screenshot('compare')
        }
        if(kind==='race'){
          const q=await ctx.newPage()
          const check=observePage(q,target)
          await q.goto(target.href)
          await q.getByRole('button',{name:'切换至夏岚',exact:true}).click()
          await q.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).album.pinned==='xia',KEY)
          const previous=await disk()
          assert.notEqual(previous,saved)
          await click('载入本机记录')
          await p.locator('.toast').filter({hasText:'请重新核对'}).waitFor()
          assert.equal(await count(),1)
          assert.equal(await disk(),previous)
          assert.match(await review(),/本机有另一份记录/)
          assert.deepEqual(check.issues,[])
          await q.close()
        }else{
          assert.equal(wallet(restoreLibrary(await download('导出本页副本'))).balance,48)
          const copy=await download('下载本机副本')
          assert.equal(Object.hasOwn(JSON.parse(copy),'_revision'),false)
          assert.deepEqual(restoreLibrary(copy),restoreLibrary(saved))
          await review()
          assert.equal(await count(),1)
          assert.equal(await disk(),saved)
        }
        await restore()
      }
      const lib=restoreLibrary(await disk())
      assert.deepEqual(lib.closet.paid,['shen-spring'])
      assert.equal(wallet(lib).balance,0)
      await click('角色衣橱')
      if(kind==='race')await click('沈知微')
      await click('雨落第一轨')
      await btn('换上').waitFor()
      assert.equal(await btn('购买立绘').count(),0)
    }
  }catch(err){
    console.log('failed',kind,width,height)
    await screenshot('failed-'+kind).catch(()=>{})
    throw err
  }finally{
    await ctx.close()
    assert.deepEqual(issues,[])
    if(offline)assert.deepEqual([...requests],[target.href])
  }
}
try{
  for(const kind of ['once','ignored','race','import','auto']){
    await run(kind)
    console.log(channel,kind,'PASS')
  }
  for(const [w,h] of [[1366,768],[320,568],[568,320],[390,844],[1280,720]]){
    await run('delayed',w,h)
    console.log(channel,w,h,'one debit, both copies, guarded reload PASS')
  }
  console.log(version,b.version(),target.protocol,'write verification passed')
}finally{await b.close()}
