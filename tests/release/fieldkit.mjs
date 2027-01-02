// Use the extracted kit, never a participant's directory or personal profile.
import assert from 'node:assert/strict'
import {mkdtemp, readFile, writeFile, unlink, rmdir, mkdir, access} from 'node:fs/promises'
import {dirname, join, resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL, fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'

assert.ok(process.argv[2], 'Pass the directory extracted from the internal field kit')
const root=resolve(process.argv[2]), target=pathToFileURL(join(root,'主持人先看.html'))
const version=JSON.parse(await readFile(new URL('../../package.json',import.meta.url),'utf8')).version
const old=join(root,'首周基线 3.12.1','心动阈值-离线便携版.zip')
const next=join(root,'复测与验机 '+version,'心动阈值-离线便携版.zip')
const dir=await mkdtemp(join(tmpdir(),'silicon-kit-'))
const fake=join(dir,'scratch.zip')
const proof=process.env.PROOF_DIR
if(proof)await mkdir(proof,{recursive:true})
const wrong=await readFile(next)
wrong[64]^=8
await writeFile(fake,wrong,{flag:'wx'})
try{
 for(const channel of ['chrome','msedge']){
  const browser=await chromium.launch({channel,headless:true})
  try{
   const context=await browser.newContext({offline:true})
   const p=await context.newPage()
   const errors=[],requests=[]
   p.on('request',r=>requests.push(r.url()))
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   p.setDefaultTimeout(15000)
   const id=name=>p.locator('#'+name)
   const change=name=>p.getByRole('button',{name,exact:true}).click()
   const check=async (file,needle,ok)=>{
     await id('zip').setInputFiles(file)
     await p.locator('#status[data-ok="'+(ok?'yes':'no')+'"]').filter({hasText:needle}).waitFor()
     assert.equal(await id('zip').inputValue(),'')
   }
   await p.goto(target.href)
   const links=await p.getByRole('link').evaluateAll(list=>list.map(x=>x.href))
   assert.equal(links.length,4)
   for(const ref of links){
     const path=fileURLToPath(ref)
     assert.equal(dirname(path),join(root,'封闭试玩主持资料'))
     await access(path)
   }
   const [host]=await Promise.all([p.waitForEvent('popup'),p.getByRole('link',{name:'打开空白观察册'}).click()])
   await host.waitForLoadState()
   assert.equal(host.url(),links[1])
   await host.close()
   const sizes=[[1366,768],[1280,720],[900,700],[801,760],[768,1024],[390,844],[320,568],[568,320]]
   const labels=['改版复测','首周基线','完整通关','实机验收']
   const checks=[]
   for(const [width,height] of sizes){
     await p.setViewportSize({width,height})
     for(const name of labels){
       await change(name)
       assert.equal(await p.locator('nav [aria-pressed=true]').textContent(),name)
       assert((await id('group').textContent()).includes(name==='首周基线'?'3.12.1':version))
       assert.equal(await p.getByRole('checkbox').count(),4)
       assert.equal(await id('done').textContent(),'已确认 0 / 4')
       await p.locator('summary').click()
       const layout=await p.evaluate(()=>({
         wide:document.documentElement.scrollWidth,
         tap:Math.min(...[...document.querySelectorAll('button,a,summary,.pick,.task')].map(el=>el.getBoundingClientRect().height)),
         clipped:[...document.querySelectorAll('button,a,.pick,.task,.hero,code')].filter(el=>el.scrollWidth>el.clientWidth+1).length
       }))
       assert.ok(layout.wide<=width && layout.tap>=44 && !layout.clipped,JSON.stringify([name,width,layout]))
       await p.locator('summary').click()
       checks.push([width,height,name,layout])
       if(proof && (width===1280&&name==='改版复测'||width===390&&name==='首周基线'||width===320&&name==='实机验收')){
         await p.evaluate(()=>window.scrollTo(0,0))
         await p.screenshot({path:join(proof,channel+'-'+width+'.png'),fullPage:true})
       }
     }
   }
   await p.setViewportSize({width:1280,height:720})
   await change('改版复测')
   await p.getByRole('checkbox').first().focus()
   await p.keyboard.press('Space')
   assert.equal(await id('done').textContent(),'已确认 1 / 4')
   await change('清空本页勾选')
   assert.equal(await id('done').textContent(),'已确认 0 / 4')
   await check(old,'另一组',false)
   await check(next,version,true)
   await check(fake,'摘要不符',false)
   await check({name:'empty.zip',mimeType:'application/zip',buffer:Buffer.alloc(0)},'大小不符',false)
   await change('首周基线')
   await check(old,'3.12.1',true)
   await check(next,'另一组',false)
   await change('完整通关')
   await check(next,version,true)
   await change('实机验收')
   await check(next,version,true)
   await p.getByRole('checkbox').last().check()
   await p.reload()
   assert.equal(await id('done').textContent(),'已确认 0 / 4')
   assert.equal(await id('status').getAttribute('data-ok'),'')
   await p.emulateMedia({media:'print'})
   assert.ok(await id('paper').isVisible())
   assert.ok(!await p.locator('main').isVisible())
   const pages=(await p.pdf({preferCSSPageSize:true})).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length
   assert.equal(pages,1,'The A4 check sheet must stay on one page')
   assert.deepEqual(errors,[])
   assert.deepEqual([...new Set(requests)],[target.href])
   if(proof)await writeFile(join(proof,channel+'.json'),JSON.stringify({version,browser:browser.version(),checks,pages,unexpectedRequests:0,errors},null,2))
   console.log(channel,browser.version(),version,'field kit PASS',checks.length,'layouts, 8 file checks, one A4 page')
  } finally {await browser.close()}
 }
} finally {
 await unlink(fake)
 await rmdir(dir)
}
