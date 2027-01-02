// Exercise the real local files through HTTP, the native download manager
// and an unpacked file:// launch. This does not publish or call a third party.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {mkdir,mkdtemp,readFile,stat} from 'node:fs/promises'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {observePage} from '../../scripts/browser-target.mjs'
import {version} from '../../src/release.ts'

const source=fileURLToPath(new URL('../../releases/'+version+'/',import.meta.url))
const out=process.env.PROOF_DIR
assert.ok(out,'Set a proof folder outside the release')
await mkdir(out,{recursive:true})
const zip='心动阈值-离线便携版.zip'
const names=[zip,'manifest.json','asset-register.json']
const map=new Map(names.map(name=>['/'+encodeURIComponent(name),name]))
const hash=async f=>{
  const h=createHash('sha256')
  for await(const piece of createReadStream(f))h.update(piece)
  return h.digest('hex')
}
const manifest=JSON.parse(await readFile(join(source,'manifest.json'),'utf8'))
assert.equal(manifest.version,version)
const lengths=new Map(await Promise.all(names.map(async name=>[name,(await stat(join(source,name))).size])))
const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  if(req.method==='GET'&&req.url==='/'){
    res.setHeader('Content-Type','text/html; charset=UTF-8')
    res.end('<!doctype html><html lang="zh-CN"><link rel="icon" href="data:,"><title>内部候选附件</title>'+
      names.map(n=>'<a href="/'+encodeURIComponent(n)+'" download>'+n+'</a>').join('<br>'))
    return
  }
  const name=map.get(req.url)
  if(!name||req.method!=='GET'){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',name===zip?'application/zip':'application/json')
  res.setHeader('Content-Disposition',"attachment; filename*=UTF-8''"+encodeURIComponent(name))
  res.setHeader('Content-Length',lengths.get(name))
  const stream=createReadStream(join(source,name))
  res.once('close',()=>{
    console.log('Local response',name,'bytes',stream.bytesRead,'finished',res.writableFinished)
    stream.destroy()
  })
  stream.on('error',err=>res.destroy(err))
  stream.pipe(res)
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
try{
  const url='http://127.0.0.1:'+server.address().port+'/'
  for(const channel of process.env.BROWSER?[process.env.BROWSER]:['msedge','chrome']){
    assert.ok(['chrome','msedge','chromium'].includes(channel))
    // Optional local Chrome for Testing / Chromium on a controlled QA machine.
    // Keep the installed Chrome and Edge paths and download policies untouched.
    const binary=channel==='chromium'?process.argv[2]:undefined
    const folder=await mkdtemp(join(out,'离线 下载 '+channel+' '))
    const browser=await chromium.launch(binary?{executablePath:binary,headless:true}:{channel,headless:true})
    try{
      const downloads=await browser.newContext({acceptDownloads:true})
      const p=await downloads.newPage()
      await p.goto(url)
      for(const name of names){
        const [dl]=await Promise.all([p.waitForEvent('download'),p.getByRole('link',{name,exact:true}).click()])
        assert.equal(dl.suggestedFilename(),name)
        const local=join(folder,name)
        console.log(channel,'requested',name)
        const failure=await dl.failure()
        assert.equal(failure,null,name+' download '+failure)
        await dl.saveAs(local)
        assert.equal(await hash(local),await hash(join(source,name)))
        if(name!=='manifest.json'){
          assert.equal((await stat(local)).size,manifest.files[name].bytes)
          assert.equal(await hash(local),manifest.files[name].sha256)
        }
      }
      await downloads.close()
      const python=process.env.PYTHON||'python'
      execFileSync(python,['-m','zipfile','-e',join(folder,zip),folder],{windowsHide:true})
      execFileSync(python,[fileURLToPath(new URL('../../scripts/release.py',import.meta.url)),'--verify',folder],{windowsHide:true,stdio:'inherit'})
      const ctx=await browser.newContext({offline:true,locale:'zh-CN'})
      const f=await ctx.newPage()
      const target=pathToFileURL(join(folder,'心动阈值.html'))
      const {issues,requests}=observePage(f,target)
      await f.goto(target.href)
      assert.equal(await f.locator('.edition-link small').textContent(),version)
      assert.equal(await f.getByRole('button',{name:'继续游戏',exact:true}).count(),0)
      await f.getByRole('button',{name:'试玩与旧档迁移',exact:true}).click()
      await f.getByRole('button',{name:'十二周试玩',exact:true}).click()
      await f.getByRole('button',{name:'进入试玩区',exact:true}).click()
      await f.getByRole('button',{name:'试玩区 · 返回完整模式',exact:true}).waitFor()
      await f.getByRole('button',{name:'开始游戏',exact:true}).click()
      await f.getByRole('button',{name:'存档',exact:true}).waitFor()
      assert.deepEqual(issues,[])
      assert.ok([...requests].every(r=>r===target.href))
      console.log(channel,browser.version(),'loopback downloads = 3, verified ZIP, isolated offline opening PASS')
    }finally{await browser.close()}
  }
}finally{server.close()}
