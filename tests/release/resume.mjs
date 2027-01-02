// Cold browser process, not a cleared system file cache. Keep the time from
// Continue so a later button delivery cannot masquerade as a faster result.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {companyCase} from '../companyCase.ts'
import {build,post} from '../play.ts'
import {viewRoom} from '../../src/management.ts'
import {KEY,fresh,saveTurn,serialize,restoreLibrary} from '../../src/storage.ts'
import {version} from '../../src/release.ts'

const channel=process.env.BROWSER||'chrome'
const rounds=Number(process.env.ROUNDS??3)
const out=process.env.PROOF_DIR
assert.ok(out&&Number.isInteger(rounds)&&rounds>0)
assert.ok(['chrome','msedge'].includes(channel))
const target=browserTarget(process.argv[2])
const offline=target.protocol==='file:'
const mode=offline?'file':'web'
const base=companyCase('public',23)
const game=viewRoom(post(build(base,'branch'),'su','river'),'office')
const slot=saveTurn(game,saveTurn(base))
const lib={...fresh(),auto:slot,manual:Array(6).fill(slot)}
const runs=[]
await mkdir(out,{recursive:true})
for(let round=0;round<rounds;round++){
  for(const scenario of ['immediate','settled','reduced']){
    const browser=await chromium.launch({channel,headless:true})
    try{
      const p=await browser.newPage({offline,locale:'zh-CN',viewport:{width:1366,height:768}})
      const {issues}=observePage(p,target)
      const button=name=>p.getByRole('button',{name,exact:true})
      const click=name=>button(name).click()
      await p.addInitScript(()=>{
        const times=window.probe={clicks:[]}
        const tick=t=>Math.round(t*10)/10
        const watch=new MutationObserver(()=>{
          if(!times.current)return
          if(times.current.mounted===undefined&&document.querySelector('.v-nav'))
            times.current.mounted=tick(performance.now()-times.current.at)
        })
        watch.observe(document,{subtree:true,childList:true})
        document.addEventListener('click',()=>{
          const key=times.armed
          times.armed=undefined
          if(key==='continue')times.start=performance.now()
          if(key!=='manage')return
          const at=performance.now()
          const shot={at,delivered:tick(at-times.start)}
          times.current=shot
          times.clicks.push(shot)
          requestAnimationFrame(()=>{
            shot.frame=tick(performance.now()-at)
            requestAnimationFrame(()=>{
              const now=performance.now()
              shot.elapsed=tick(now-at)
              shot.total=tick(now-times.start)
            })
          })
        },true)
      })
      await p.goto(target.href)
      const buildVersion=await p.locator('.edition-link small').textContent()
      assert.ok([version,'3.12.0','4.0.0-rc.2'].includes(buildVersion))
      Object.assign(lib.settings,{muted:true,workspace:'full',reduce:scenario==='reduced'})
      const buffer=Buffer.from(serialize(lib))
      await click('读取存档')
      await p.locator('input[type=file]').setInputFiles({name:'双城.json',mimeType:'application/json',buffer})
      await click('确认导入')
      await p.locator('.toast').filter({hasText:'备份已导入'}).waitFor()
      await button('继续游戏').waitFor()
      const stored=restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
      assert.equal(stored?.auto?.game.week,23)
      assert.equal(stored?.manual.filter(Boolean).length,6)
      assert.equal(stored?.settings.reduce,scenario==='reduced')
      await p.evaluate(()=>window.probe.armed='continue')
      await click('继续游戏')
      await button('办公室全景').waitFor()
      if(scenario==='settled')await p.waitForTimeout(1400)
      for(let i=0;i<2;i++){
        await p.evaluate(()=>window.probe.armed='manage')
        await click('公司管理')
        await p.waitForFunction(i=>window.probe.clicks[i]?.total>0&&window.probe.clicks[i]?.mounted!==undefined,i)
        await click('完成管理')
        await p.locator('.v-nav').waitFor({state:'detached'})
      }
      const [first,second]=await p.evaluate(()=>window.probe.clicks.map(({at,...relative})=>relative))
      assert.ok(first.total>0&&second.total>first.total)
      assert.deepEqual(issues,[])
      runs.push({scenario,round,first,second})
      console.log(buildVersion,channel,mode,round,scenario,first.delivered,first.mounted,first.elapsed,first.total,second.elapsed)
      const result={version:buildVersion,channel,browser:browser.version(),mode,runs}
      await writeFile(join(out,'resume-'+buildVersion+'-'+channel+'-'+mode+'.json'),JSON.stringify(result,null,2)+'\n')
    }finally{await browser.close()}
  }
}
