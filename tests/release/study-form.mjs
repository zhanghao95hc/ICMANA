// Disposable offline browser profiles. All input here is test data, never a participant record.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {observePage} from '../../scripts/browser-target.mjs'

const target=process.argv[2]?pathToFileURL(process.argv[2]):new URL('./study-kit/主持记录.html',import.meta.url)
const out=process.env.PROOF_DIR
if(out)await mkdir(out,{recursive:true})
for(const channel of process.env.BROWSER?[process.env.BROWSER]:['chrome','msedge']){
 const b=await chromium.launch({channel})
 try{
  const p=await b.newPage({offline:true,acceptDownloads:true,locale:'zh-CN',viewport:{width:1366,height:768}})
  const {issues,requests}=observePage(p,target)
  p.setDefaultTimeout(7000)
  const loc=key=>p.locator('#'+key)
  const choose=(key,value)=>loc(key).selectOption({label:value})
  const slot=id=>loc('slot').selectOption({value:id})
  const exportText=async key=>{
   const [dl]=await Promise.all([p.waitForEvent('download'),loc(key).click()])
   return readFile(await dl.path(),'utf8')
  }
  const upload=text=>loc('file').setInputFiles({name:'观察测试.json',mimeType:'application/json',buffer:Buffer.from(text)})
  await p.goto(target.href)
  assert.equal(await loc('slot').locator('option').count(),20)
  assert.match(await loc('next').innerText(),/没有复测记录/)
  assert.equal(await loc('map').count(),0)
  const empty=await exportText('save')
  const obj=JSON.parse(empty)
  assert.ok(Object.values(obj.seats).every(s=>Object.keys(s).length===0))
  await slot('R01')
  const sizes=[[1366,768],[1280,720],[968,600],[768,1024],[390,844],[320,568]]
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    const spill=await p.evaluate(()=>{
      const vw=document.documentElement.clientWidth
      return [document.documentElement.scrollWidth-vw,...Array.from(document.querySelectorAll('select,input,button,textarea,table'),el=>el.getBoundingClientRect().right-vw)]
    })
    assert.ok(Math.max(...spill)<2,'overflow width '+width)
    if(out&&[1366,390].includes(width))await p.screenshot({path:join(out,channel+'-'+width+'.png'),fullPage:true})
  }
  await p.setViewportSize({width:1280,height:720})
  await choose('state','完成')
  await choose('first','独立')
  await choose('map','独立')
  await choose('parts','独立')
  await loc('total').fill('900')
  await loc('readSec').fill('1111')
  await loc('save').click()
  assert.match(await loc('note').innerText(),/无效时长/)
  await loc('readSec').fill('520')
  await loc('mapSec').fill('180')
  const marker='=dummy()+TEST_100_TC'
  await loc('memo').fill(marker)
  await slot('R02')
  await choose('state','提前中止')
  for(const id of ['first','parts','map'])await choose(id,'独立')
  await loc('total').fill('901')
  await loc('mapSec').fill('181')
  await slot('R03')
  await choose('state','完成')
  await choose('first','求助后完成')
  await loc('total').fill('180')
  await slot('R04')
  await choose('state','进行中')
  await choose('first','独立')
  await loc('total').fill('780')
  await slot('P02')
  await choose('state','完成')
  await choose('end','否')
  assert.match(await loc('progress').innerText(),/0 \/ 2/)
  await choose('end','是')
  assert.match(await loc('progress').innerText(),/1 \/ 2/)
  const csv=await exportText('csv')
  assert.equal(csv.includes('TEST_100_TC'),false)
  assert.match(csv,/首周 ≤15 分,1,3,10,12/)
  assert.match(csv,/海图 ≤3 分,1,2,9,12/)
  assert.match(csv,/资源解释,2,2,9,12/)
  const saved=await exportText('save')
  assert.ok(saved.includes(marker))
  await p.reload()
  await upload(saved)
  await p.getByText(/已打开同版观察册/).waitFor()
  await slot('R01')
  assert.equal(await loc('memo').inputValue(),marker)
  for(const bad of [saved.replace('520','1980'),saved.replace('独立','无效'),saved.replace('v1','v9'),'{"v":1,"auto":null}','x']){
   await loc('note').evaluate(el=>el.textContent='')
   await upload(bad)
   await p.getByText(/无法读取/).waitFor()
   assert.equal(await exportText('save'),saved)
  }
  p.once('dialog',d=>d.dismiss())
  await loc('clear').click()
  assert.equal(await loc('memo').inputValue(),marker)
  p.once('dialog',d=>d.accept())
  await loc('clear').click()
  assert.equal(await loc('memo').inputValue(),'')
  await exportText('save')
  assert.deepEqual([...requests],[target.href])
  assert.deepEqual(issues,[])
  assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0])
  console.log(channel,b.version(),'offline study form, 6 sizes, 20 empty slots, clock boundaries, denominators, privacy, import and export passed')
 }finally{await b.close()}
}
