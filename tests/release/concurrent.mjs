// Simultaneous purchases in two pages. Hold the real Web Lock until *both*
// user actions are queued, then cancel a tab or let the two writes compete.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {KEY,fresh,serialize,restoreLibrary} from '../../src/storage.ts'
import {wallet} from '../../src/wardrobe.ts'
import {version} from '../../src/release.ts'

const target=browserTarget(process.argv[2])
const channel=process.env.BROWSER||'chrome'
const offline=target.protocol==='file:'
const base=fresh()
base.closet={credited:{42:48},paid:[],special:{},favorites:[]}
Object.assign(base.settings,{edition:'original',muted:true,reduce:true})
const buffer=Buffer.from(serialize(base))
const key=KEY+'.writer'
const rounds=Number(process.env.RACE_ROUNDS??6)
assert.ok(Number.isInteger(rounds)&&rounds>0)
const browser=await chromium.launch({channel})
const btn=(page,name)=>page.getByRole('button',{name,exact:true})
const click=(page,name)=>btn(page,name).click()
const paid=['shen-spring','xia-spring']
const rows=[]
try{
  for(let race=0;race<rounds;race++){
    const context=await browser.newContext({offline,locale:'zh-CN',viewport:{width:1366,height:768}})
    const pages=[],reports=[]
    try{
      for(let i=0;i<2;i++){
        const page=await context.newPage()
        page.setDefaultTimeout(12000)
        page.setDefaultNavigationTimeout(60000)
        pages.push(page)
        reports.push(observePage(page,target))
        await page.goto(target.href)
        assert.equal(await page.locator('.edition-link small').innerText(),version)
        if(i===0){
          await click(page,'读取存档')
          await page.locator('input[type=file]').setInputFiles({name:'并发测试.json',mimeType:'application/json',buffer})
          await click(page,'确认导入')
          await page.locator('.toast').filter({hasText:'备份已导入'}).waitFor()
        }
        await click(page,'角色衣橱')
        if(i===1)await click(page,'夏岚')
        await click(page,i===0?'雨落第一轨':'链条上的花')
        assert.equal(await page.locator('.coin-balance b').innerText(),'48')
        await click(page,'购买立绘')
        await page.evaluate(k=>{
          const put=Storage.prototype.setItem
          window.writes=0
          Storage.prototype.setItem=function(name,value){
            const result=put.call(this,name,value)
            if(name===k)window.writes++
            return result
          }
        },KEY)
      }
      const first=race%2,other=1-first
      const closeFirst=race%3===2
      const staleRead=race%3===1
      const observer=pages[other]
      await observer.evaluate(name=>new Promise(started=>{
        navigator.locks.request(name,()=>new Promise(done=>{
          window.releaseWriter=()=>done()
          started()
        }))
      }),key)
      const before=await observer.evaluate(k=>localStorage.getItem(k),KEY)
      // In one third of the rounds, deliberately keep returning the earlier
      // localStorage value to the second renderer until it tries to write.
      // The ticket comparison must reject it even without a storage event.
      if(staleRead)await observer.evaluate(k=>{
        const {getItem}=Storage.prototype
        const cached=localStorage.getItem(k)
        window.pin=true
        window.seen=0
        Storage.prototype.getItem=function(name){
          if(name===k&&window.pin&&!window.writes){window.seen++;return cached}
          return getItem.call(this,name)
        }
      },KEY)
      for(const [n,i] of [first,other].entries()){
        await click(pages[i],'确认购买')
        await observer.waitForFunction(async arg=>
          (await navigator.locks.query()).pending.filter(r=>r.name===arg.key).length===arg.n,{key,n:n+1})
      }
      assert.equal(await observer.evaluate(k=>localStorage.getItem(k),KEY),before)
      if(closeFirst){
        await pages[first].close()
        await observer.waitForFunction(async name=>(await navigator.locks.query()).pending.filter(r=>r.name===name).length===1,key)
      }
      const winner=closeFirst?other:first
      await observer.evaluate(()=>window.releaseWriter())
      await pages[winner].locator('.newly-bought').waitFor()
      if(!closeFirst)await pages[other].waitForFunction(async name=>{
        const locks=await navigator.locks.query()
        return !locks.pending.concat(locks.held).some(item=>item.name===name)&&!document.body.innerText.includes('正在保存…')
      },key)
      if(process.env.DETAIL)for(const p of pages)if(!p.isClosed())console.log('Result',await p.evaluate(k=>[window.writes,document.querySelector('.toast')?.textContent,document.querySelector('.coin-balance')?.textContent,JSON.parse(localStorage.getItem(k)).closet.paid],KEY))
      const writes=await Promise.all(pages.map(p=>p.isClosed()?0:p.evaluate(()=>window.writes)))
      assert.deepEqual(writes,winner===0?[1,0]:[0,1])
      if(!closeFirst)await btn(observer,'核对存档').waitFor()
      if(staleRead)assert.ok((await observer.evaluate(()=>{window.pin=false;return window.seen}))>=2)
      await observer.waitForFunction(({key,id})=>JSON.parse(localStorage.getItem(key)).closet.paid[0]===id,{key:KEY,id:paid[winner]})
      const read=async()=>restoreLibrary(await observer.evaluate(k=>localStorage.getItem(k),KEY))
      const actual=await read()
      assert.deepEqual(actual.closet.paid,[paid[winner]])
      assert.equal(wallet(actual).balance,0)
      await observer.reload()
      await click(observer,'角色衣橱')
      assert.equal(await observer.locator('.coin-balance b').innerText(),'0')
      assert.deepEqual(await read(),actual)
      for(const report of reports){
        assert.deepEqual(report.issues,[])
        if(offline)assert.deepEqual([...report.requests],[target.href])
      }
      const row={first,closeFirst,staleRead,winner,writes,paid:paid[winner],balance:0}
      rows.push(row)
      console.log(race+1,closeFirst?'close first':staleRead?'pinned old value':'race',row.paid,'verified after reload')
    }finally{await context.close()}
  }
  if(process.env.PROOF_DIR){
    const out=process.env.PROOF_DIR
    await mkdir(out,{recursive:true})
    await writeFile(join(out,'simultaneous.json'),JSON.stringify({version,channel,offline,rows},null,2)+'\n')
  }
  console.log(channel,browser.version(),target.protocol,rows.length,'two-queue races PASS')
}finally{await browser.close()}
