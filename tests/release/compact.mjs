// Exercise controls below the initial fold with the keyboard and a real
// sequence of emulated touch events. Do not bring them into view by script.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {companyCase} from '../companyCase.ts'
import {reportWeek} from '../play.ts'
import {KEY,TRIAL_KEY,saveTurn,serialize,restoreLibrary,fresh} from '../../src/storage.ts'

const channel=process.env.BROWSER||'chrome'
const target=browserTarget(process.argv[2])
const out=process.env.PROOF_DIR
const company=companyCase('mint',12)
const lib=fresh()
lib.manual[0]=saveTurn(company)
lib.auto=saveTurn(reportWeek(company),lib.manual[0])
Object.assign(lib.settings,{muted:true,reduce:true,businessSize:1.15,size:1.15})
const source=serialize(lib)
const browser=await chromium.launch({channel})
if(out)await mkdir(out,{recursive:true})
const small=[]
const sizes=[[320,568],[568,320],[390,844],[844,390],[1024,600],[1280,720],[1366,768]]
try{
  for(const keyboard of [false,true])for(const [width,height] of sizes){
    const ctx=await browser.newContext({offline:target.protocol==='file:',hasTouch:true,locale:'zh-CN',viewport:{width,height},reducedMotion:'reduce'})
    const page=await ctx.newPage()
    const {issues}=observePage(page,target)
    const session=await ctx.newCDPSession(page)
    page.setDefaultTimeout(10000)
    const b=name=>page.getByRole('button',{name,exact:true})
    const tap=name=>b(name).tap()
    const key=x=>page.keyboard.press(x)
    const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
    const raw=k=>page.evaluate(key=>localStorage.getItem(key),k)
    async function hit(name){
      const button=b(name)
      const data=await button.evaluate(el=>{
        const r=el.getBoundingClientRect()
        const x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2)
        const box=el.closest('.scroll')?.getBoundingClientRect()
        return {x,y,w:r.width,h:r.height,visible:el.contains(document.elementFromPoint(x,y)),
          fully:!box||r.top>=box.top-1&&r.bottom<=box.bottom+1,
          focused:el===document.activeElement}
      })
      if(!keyboard&&(data.w<40||data.h<40)&&data.visible)small.push({width,height,name,w:data.w,h:data.h})
      if(!data.visible||!data.fully||keyboard&&!data.focused)return false
      if(out)await page.screenshot({path:join(out,(keyboard?'key':'tap')+(name==='带档继续'?'-':'-confirm-')+width+'.png'),animations:'disabled'})
      if(keyboard)await key('Enter')
      else await page.touchscreen.tap(data.x,data.y)
      return true
    }
    async function choose(name){
      await b(name).waitFor()
      if(keyboard){
        for(let n=0;n<22;n++){
          await frame()
          if(await hit(name))return n
          await key('Tab')
        }
      }else{
        for(let n=0;n<8;n++){
          await frame()
          if(await hit(name))return n
          const area=await page.locator('.harbor-body').boundingBox()
          assert.ok(area)
          const x=Math.round(area.x+area.width*.32)
          const y=area.y+area.height*.82
          const touch=(type,dy=0)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:Math.round(y-dy),id:1}]})
          await touch('touchStart')
          for(let i=1;i<=9;i++){
            await touch('touchMove',Math.min(120,area.height*.44)*i/9)
            await page.waitForTimeout(22)
          }
          await page.waitForTimeout(110)
          await touch('touchEnd')
          await page.waitForTimeout(110)
        }
      }
      throw Error('Could not reach '+name+' at '+width)
    }
    try{
      await page.goto(target.href)
      await tap('试玩与旧档迁移')
      await tap('十二周试玩')
      await tap('进入试玩区')
      await page.locator('main[data-trial]').waitFor()
      await tap('读取存档')
      await page.locator('input[type=file]').setInputFiles({name:'试用.json',mimeType:'application/json',buffer:Buffer.from(source)})
      await tap('确认导入')
      await tap('继续游戏')
      await tap('试玩小结')
      await page.locator('.harbor').waitFor()
      const orig=await raw(TRIAL_KEY)
      const steps=await choose('带档继续')
      if(!keyboard)assert.equal(steps,0,'Transfer should be visible above the fold')
      await choose('确认接续试玩')
      await page.locator('main:not([data-trial])').waitFor()
      assert.equal(await raw(TRIAL_KEY),orig)
      assert.deepEqual(restoreLibrary(await raw(KEY)),restoreLibrary(orig))
      await page.reload()
      await b('继续游戏').waitFor()
      assert.deepEqual(restoreLibrary(await raw(KEY)),restoreLibrary(orig))
      assert.deepEqual(issues,[])
      console.log(channel,target.protocol,keyboard?'Tab':'swipe',width,height,'steps',steps,'OK')
    }catch(e){
      if(out)await page.screenshot({path:join(out,'failed-'+width+'.png')})
      console.error((await page.locator('body').ariaSnapshot()).slice(-480))
      throw e
    }finally{await ctx.close()}
  }
  assert.deepEqual(small,[],'Targets under 40px '+JSON.stringify(small))
}finally{await browser.close()}
