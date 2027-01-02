// Validate a generated review page against the actual file tree. Tests
// only write downloads inside the temporary browser profile.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {mkdir,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {observePage} from '../../scripts/browser-target.mjs'

assert.ok(process.argv[2],'Give the path of the generated review page')
const target=pathToFileURL(process.argv[2])
const folder=new URL('../../../public/',target)
const out=process.env.PROOF_DIR
const sha=async name=>createHash('sha256').update(await readFile(new URL(name,target))).digest('hex')
if(out)await mkdir(out,{recursive:true})
for(const channel of process.env.BROWSER?[process.env.BROWSER]:['chrome','msedge']){
 const browser=await chromium.launch({channel,headless:true})
 try{
  const p=await browser.newPage({locale:'zh-CN',acceptDownloads:true,offline:true,viewport:{width:1366,height:768}})
  p.setDefaultTimeout(6000)
  const {requests,issues}=observePage(p,target)
  const at=id=>p.locator('#'+id)
  const log=async text=>p.getByRole('status').filter({hasText:text}).first().waitFor()
  const tap=async id=>at(id).click()
  const save=async id=>{
    const [d]=await Promise.all([p.waitForEvent('download'),tap(id)])
    return readFile(await d.path(),'utf8')
  }
  const record=async()=>JSON.parse(await save('save'))
  const file=async data=>at('import').setInputFiles({buffer:Buffer.from(JSON.stringify(data)),mimeType:'application/json',name:'审阅.json'})
  const photo=async()=>at('stage').locator('img').evaluate(async img=>{await img.decode();return img.naturalWidth})
  const screen=async caption=>{
   if(!out)return
   await p.screenshot({path:join(out,channel+'-'+caption+'.png'),fullPage:true})
  }
  await p.goto(target.href)
  const data=JSON.parse(await at('data').textContent())
  const {ledger,sheet,groups,version}=data
  assert.equal(ledger,await sha('../asset-register.json'))
  assert.equal(sheet,await sha('素材复核底表.csv'))
  const filter=val=>at('filter').selectOption(val)
  const entries=at('list').getByRole('button')
  const count=async n=>assert.equal(await entries.count(),n)
  await count(22)
  assert.ok(await photo()>200)
  await screen('priority')
  for(const [width,height] of [[1280,720],[1024,768],[390,844],[320,568],[568,320],[1366,768]]){
   await p.setViewportSize({width,height})
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Overflow at '+width)
   if(width===390)await screen('narrow')
  }
  for(let i=0;i<20;i++){
   await entries.nth(i).click()
   assert.ok(await photo()>200)
   assert.equal(await at('src').innerText(),groups[i].file)
  }
  for(const i of [20,21]){
   await entries.nth(i).click()
   const length=await at('stage').locator('audio').evaluate(async a=>{
    a.muted=true
    const ready=new Promise((ok,no)=>{a.onloadedmetadata=ok;a.onerror=no})
    a.preload='metadata';a.load();await ready
    return a.duration
   })
   assert.ok(length>1)
  }
  await filter('all')
  await count(276)
  await at('q').fill('沈知微')
  assert.ok(await entries.count()>4)
  await at('q').fill('family-shen-after')
  await count(1)
  assert.equal(await at('outputs').locator('.entry').count(),2)
  const w=await photo()
  await p.getByRole('button',{name:'查看衣橱试样'}).click()
  assert.ok(await photo()<w)
  await p.getByRole('button',{name:'查看立绘'}).click()
  assert.equal(await photo(),w)
  await screen('paired')
  const source=await at('src').innerText()
  await at('use').selectOption({label:'有依据'})
  assert.ok(await at('save').isDisabled())
  await tap('apply')
  await log('需填编号')
  await at('code').fill('=无效')
  await at('date').fill('2026-12-30')
  await tap('apply')
  await log('需填编号')
  await at('code').fill('演练-A.1')
  await at('press').selectOption({label:'本次不用'})
  await tap('apply')
  await log('已更新')
  const copy=await record()
  assert.deepEqual(copy,{version,ledger,sheet,items:[[source,{use:'有依据',press:'本次不用',code:'演练-A.1',date:'2026-12-30'}]]})
  const lines=(await save('table')).trim().split('\r\n')
  assert.equal(lines.length,493)
  assert.equal(lines.filter(x=>x.includes('演练-A.1')).length,2)
  await at('q').fill('')
  await filter('filed')
  await count(1)
  await at('code').fill('演练-未保存')
  await tap('reset')
  assert.equal(await at('code').inputValue(),'演练-A.1')
  const wrong=(key,value)=>({ ...copy,items:[[source,{...copy.items[0][1],[key]:value}]] })
  const bad=[{...copy,version:'3.12.0'},{...copy,ledger:'0'.repeat(64)},{...copy,sheet:'0'.repeat(64)},
    {...copy,items:copy.items.concat(copy.items)}, {...copy,items:[['../other.png',copy.items[0][1]]]},
    wrong('code','=1+1'),wrong('date','2026-02-31'),wrong('press','未知'),wrong('date',''),wrong('extra','?'),{}]
  for(const x of bad){
   await file(x)
   await log('无法读取')
   assert.deepEqual(await record(),copy)
  }
  p.once('dialog',async d=>d.dismiss())
  await file({...copy,items:[]})
  await log('已取消')
  assert.deepEqual(await record(),copy)
  await p.reload()
  assert.equal((await record()).items.length,0)
  await file(copy)
  await log('载入 1 份')
  assert.deepEqual(await record(),copy)
  await at('q').fill('missing-xyz')
  await count(0)
  assert.equal(await at('active').isVisible(),false)
  await at('q').fill('silicon.woff')
  await count(1)
  assert.ok((await at('stage').innerText()).includes('OFL'))
  assert.deepEqual(issues,[])
  assert.ok([...requests].every(s=>s===target.href||s.startsWith(folder.href)))
  console.log(channel,browser.version(),version,'review OK',groups.length,'sources',lines.length-1,'outputs,',bad.length,'rejected imports,',requests.size-1,'local previews')
 }finally{await browser.close()}
}
