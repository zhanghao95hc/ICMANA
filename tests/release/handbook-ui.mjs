import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import {version} from '../../src/release.ts'

const out=process.env.PROOF_DIR
assert.ok(out&&process.argv[2],'Set PROOF_DIR containing guide.json and pass the generated HTML path')
const target=pathToFileURL(process.argv[2])
const evidence=JSON.parse(await readFile(join(out,'guide.json'),'utf8'))
assert.equal(version,evidence.version)
assert.equal(createHash('sha256').update(await readFile(target)).digest('hex'),evidence.sha256)
assert.equal(evidence.orders.length,12)
assert.equal(Object.keys(evidence.captures).length,15)
for(const channel of ['chrome','msedge']){
 const browser=await chromium.launch({channel,headless:true})
 try{
  const ctx=await browser.newContext({offline:true,locale:'zh-CN'})
  const cap=setTimeout(()=>void ctx.close(),180000)
  cap.unref()
  const p=await ctx.newPage()
  p.setDefaultTimeout(6500)
  const errors=[],requests=[]
  const log={version,channel,browser:browser.version(),sha256:evidence.sha256,views:[],orders:[],figures:[],network:0}
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  p.on('request',r=>{if(!r.url().startsWith('data:'))requests.push(r.url())})
  const loc=css=>p.locator(css)
  const click=css=>loc(css).click()
  const wait=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
  const shot=async (name,full=true)=>{
    await p.evaluate(async ()=>{
      scrollTo(0,0)
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('article:not([hidden]) img')].filter(e=>e.offsetWidth&&!e.closest('details:not([open])')).map(e=>e.decode()))
    })
    await wait()
    await p.screenshot({path:join(out,channel+'-'+name+'.png'),fullPage:full})
  }
  await p.goto(target.href)
  const menu=loc('nav button')
  assert.equal(await menu.count(),8)
  for(const [w,h] of [[1366,768],[1280,720],[1024,768],[897,644],[720,520],[390,844],[320,568],[568,320]]){
    await p.setViewportSize({width:w,height:h})
    for(let n=0;n<8;n++){
      await menu.nth(n).click()
      await wait()
      const data=await p.evaluate(()=>{
        const sel=document.querySelector('article:not([hidden])')
        const nav=document.querySelector('nav')
        const selected=nav.querySelector('[aria-current]').getBoundingClientRect()
        const bounds=nav.getBoundingClientRect()
        return {
          label:sel.dataset.tab,wide:document.documentElement.scrollWidth,high:document.documentElement.scrollHeight,
          visible:selected.x>=bounds.x-1&&selected.right<=bounds.right+1,
          min:Math.min(...[...document.querySelectorAll('button,summary')].filter(el=>el.offsetWidth).map(el=>el.getBoundingClientRect().height))
        }
      })
      assert.ok(data.wide===w&&data.visible&&data.min>=40,JSON.stringify({w,n,...data}))
      assert.equal(await loc('details[open]').count(),0)
      log.views.push({w,h,n,...data})
      if([1280,390].includes(w)&&[0,1,2,5,6].includes(n)||w===320&&[1,2].includes(n))await shot('page'+(n+1)+'-'+w)
      if(n===1){
        await click('#switch')
        assert.match(await loc('#yield').innerText(),/57 批/)
        assert.equal(await loc('.lot .extra').count(),9)
        assert.match(await loc('#end').innerText(),/98%/)
        await click('#switch')
        assert.match(await loc('#yield').innerText(),/48 批/)
        assert.match(await loc('#end').innerText(),/98%/)
      }
      if(n===6){
        await click('[data-build=later]')
        assert.match(await loc('#clips').innerText(),/18 段/)
        await click('[data-build=now]')
        assert.match(await loc('#clips').innerText(),/20 段/)
      }
      if(w===1280||w===320){
        const active=loc('article:not([hidden])')
        const expand=active.locator('summary')
        if(await expand.count())await expand.click()
        const buttons=active.locator('figure button')
        for(let i=0;i<await buttons.count();i++){
          await buttons.nth(i).click()
          const info=await loc('#full').evaluate(async e=>{
            await e.decode()
            return {alt:e.alt,w:e.naturalWidth,h:e.naturalHeight}
          })
          assert.ok((info.w>=1000&&info.h>=600)||(info.w===390&&info.h===844),JSON.stringify(info))
          await click('#zoom')
          assert.equal(await loc('.stage.native').count(),1)
          await click('#zoom')
          await p.keyboard.press('Escape')
          await loc('dialog').waitFor({state:'hidden'})
          log.figures.push({w,...info})
        }
        if(await expand.count())await expand.click()
      }
    }
  }
  assert.equal(log.figures.length,30)
  await click('#next')
  assert.equal(await loc('nav [aria-current]').innerText().then(t=>t.includes('开门第一周')),true)
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowRight')
  await loc('#cash').waitFor()
  const baseline=evidence.orders.find(o=>o.price===8&&o.pace===6&&!o.use)
  await click('#pin')
  await loc('#pin[aria-pressed=true]').waitFor()
  await loc('#compareNote').waitFor()
  await p.setViewportSize({width:320,height:568})
  await wait()
  const selected=await loc('nav [aria-current]').boundingBox()
  assert.ok(selected.x>=0&&selected.x+selected.width<=320,JSON.stringify(selected))
  assert.ok(await loc('#quickCash').isVisible())
  const delta=(n,unit)=>!n?'不变':(n>0?'多 ':'少 ')+Math.abs(n)+' '+unit
  for(const record of evidence.orders){
    for(const key of ['price','pace','use'])await click('[data-key="'+key+'"] button[data-value="'+Number(record[key])+'"]')
    const results=await loc('#table tr').evaluateAll(rows=>rows.map(r=>[...r.cells].slice(1).map(cell=>cell.textContent)))
    const expected=['made','sold','direct','stock','fine'].map(k=>[record.third,record.fourth,record.fifth].map((r,i)=>!i&&k==='direct'?'—':String(r[k])))
    assert.deepEqual(results,expected)
    assert.equal(await loc('#cash').innerText(),record.cash+' 万')
    const shipped=record.fourth.direct+record.fifth.direct
    const fine=record.fourth.fine+record.fifth.fine
    assert.equal(await loc('#quickCash').innerText(),'第 6 周初 '+record.cash+' 万')
    assert.equal(await loc('#quick').innerText(),'直供 '+shipped+'/14 批 · 赔付 '+fine+' 万')
    assert.match(await loc('#pinned').innerText(),/8 万、6 批、维持现状.*216 万/)
    const expectedLabel=record===baseline?'已记下。换一个选项看看。':
      '现金'+delta(record.cash-216,'万')+'，直供'+delta(shipped-13,'批')+'，赔付'+delta(fine-2,'万')+'。'
    assert.equal(await loc('#comparison').innerText(),expectedLabel)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
    if(record.price===8&&record.pace===6&&record.use){
      await shot('delta-320')
      await p.setViewportSize({width:1280,height:720})
      assert.equal(await loc('#quickCash').isVisible(),false)
      await shot('delta-1280')
      await p.setViewportSize({width:320,height:568})
    }
    log.orders.push([record.price,record.pace,record.use,record.cash,shipped,fine,expectedLabel])
  }
  await click('#pin')
  await loc('#compareNote').waitFor({state:'hidden'})
  await loc('#pin[aria-pressed=false]').waitFor()
  await click('#pin')
  assert.match(await loc('#pinned').innerText(),/7 批、随单投产.*223 万/)
  await p.keyboard.press('ArrowLeft')
  await loc('#yield').waitFor()
  await click('#prev')
  await loc('#prev:disabled').waitFor()
  await p.reload()
  await menu.nth(2).click()
  assert.equal(await loc('#cash').innerText(),'216 万')
  await loc('#pin[aria-pressed=false]').waitFor()
  assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0])
  assert.deepEqual([...new Set(requests)],[target.href])
  assert.deepEqual(errors,[])
  await writeFile(join(out,channel+'-report.json'),JSON.stringify(log,null,2)+'\n')
  clearTimeout(cap)
  console.log(channel,log.browser,'PASS',log.views.length,'layouts',log.figures.length,'zooms, 12 cash and delivery records, zero network or storage')
 } finally {await browser.close()}
}
