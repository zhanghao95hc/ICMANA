import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from './browser-target.mjs'
import {companyCase} from '../tests/companyCase.ts'
import {KEY,fresh,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {advance,start} from '../src/engine.ts'
import {decide,recipeOf} from '../src/board.ts'
import {answerNote,noteFor,pageAt,pageKey} from '../src/daybook.ts'
import {post,week} from '../tests/play.ts'
import {replyTo,setEvening} from '../src/dates.ts'
import {changeCue,renderSound,soundIds} from '../src/foley.ts'
const target=browserTarget(process.argv[2])
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const ctx=await browser.newContext({offline:target.protocol==='file:',hasTouch:true,locale:'zh-CN',viewport:{width:1366,height:768},reducedMotion:'reduce'})
const p=await ctx.newPage()
const {issues}=observePage(p,target)
p.setDefaultTimeout(10000)
p.setDefaultNavigationTimeout(60000)
const button=name=>p.getByRole('button',{name,exact:typeof name==='string'})
const tap=name=>button(name).tap()
const key=k=>p.keyboard.press(k)
const output=process.env.PROOF_DIR
async function settle(){
  await p.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))})
}
async function resize(w,h){await p.setViewportSize({width:w,height:h});await settle()}
async function image(tag){
  if(!output)return
  await mkdir(output,{recursive:true})
  await settle()
  await p.screenshot({path:join(output,'letter-'+tag+'.png'),animations:'disabled'})
}
async function launch(game,read){
  await p.goto(target.href)
  const l=fresh()
  l.auto=saveTurn(game)
  if(read)l.read=read
  Object.assign(l.settings,{reduce:true,size:1.15,businessSize:1.15,room:18})
  assert.ok(parseLibrary(serialize(l)))
  await tap('读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'试排.json',mimeType:'application/json',buffer:Buffer.from(serialize(l))})
  await tap('确认导入')
  await tap('继续游戏')
  await settle()
}


const sizes=[[1366,768],[1280,720],[390,844],[320,568],[844,390],[568,320]]
async function views(tag,selector){
  for(const [w,h] of sizes){
    await resize(w,h)
    const loc=p.locator(selector).first()
    await loc.evaluate(el=>el.scrollIntoView({block:'center'}))
    await settle()
    const r=await loc.evaluate(el=>[el.scrollWidth-el.clientWidth,el.getBoundingClientRect().left,el.getBoundingClientRect().right])
    if([1366,390,320].includes(w)||r[0]>1)await image(tag+'-'+w)
    assert.ok(r[0]<=2&&r[1]>=-1&&r[2]<=w+1,tag+' '+w+' '+JSON.stringify(r))
  }
  await resize(1366,768)
}
const snap=()=>p.evaluate(()=>window.runStats)
await p.addInitScript(()=>{
  // Probe real Web Audio playback in this isolated test profile. Do not
  // record or route system audio, and never modify device volume.
  window.runStats={clips:[],room:0,pauses:0,stops:0}
  for(const [ctor,name] of [[AudioBufferSourceNode,'start'],[AudioBufferSourceNode,'stop'],[AudioContext,'suspend']]){
    const base=ctor.prototype[name]
    ctor.prototype[name]=function(...args){
      if(name==='suspend')window.runStats.pauses++
      else if(name==='stop')window.runStats.stops++
      else if(this.loop)window.runStats.room++
      else window.runStats.clips.push(+this.buffer.duration.toFixed(3))
      return base.apply(this,args)
    }
  }
})
async function sound(){
  await tap('设置')
  const d=p.getByRole('dialog',{name:'游戏设置'})
  await d.locator('.mix-test summary').tap()
  await views('mixer','.mix-test')
  const slider=async(id,value)=>p.locator('#'+id).evaluate((el,value)=>{
    const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set
    set.call(el,String(value))
    el.dispatchEvent(new Event('input',{bubbles:true}))
  },value)
  await slider('music',0)
  await slider('effects',64)
  await slider('room',24)
  await settle()
  assert.deepEqual(await d.locator('.mix-level input').evaluateAll(a=>a.map(e=>+e.value)),[0,64,24])
  await d.locator('.mix-test button').first().evaluate(b=>{for(let n=0;n<25;n++)b.click()})
  assert.equal((await snap()).clips.length,1)
  for(let i=1;i<6;i++){
    await d.locator('.mix-test button').nth(i).tap()
    await p.waitForTimeout(175)
  }
  const clips=(await snap()).clips
  assert.deepEqual(clips,soundIds.map(id=>+(renderSound(id,48000).length/48000).toFixed(3)))
  await d.getByRole('button',{name:'全部静音'}).tap()
  assert.equal(await d.locator('.mix-test button:disabled').count(),6)
  await d.getByRole('button',{name:'解除静音'}).tap()
  await settle()
  const state=await snap()
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    document.querySelector('.mix-test button').click()
  })
  await settle()
  assert.equal((await snap()).clips.length,6)
  // A native resume may still be pending at visibilitychange. Wait for
  // the engine to settle, not for an arbitrary number of render frames.
  await p.waitForFunction(n=>window.runStats.pauses>n,state.pauses)
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
  await key('Escape')
  await settle()
}
async function reading(){
  const opening=start(false,61784355)
  await launch(opening)
  assert.equal(await button('仅跳已读').isDisabled(),true)
  await views('reader','.read-footer')
  const next=advance(advance(opening))
  await tap('下一句')
  await tap('下一句')
  assert.equal(await p.locator('.speech p').getAttribute('aria-label'),next.script[0].text)
  await sound()
  await tap('存档')
  const [file]=await Promise.all([p.waitForEvent('download'),tap('导出备份')])
  const l=parseLibrary(await readFile(await file.path(),'utf8'))
  assert.equal(l.read.length,2)
  assert.deepEqual([l.settings.effects,l.settings.music,l.settings.room],[64,0,24])
  await launch(opening,l.read)
  assert.equal(await button('仅跳已读').isDisabled(),false)
  await key('Shift+f')
  await settle()
  assert.equal(await p.locator('.speech p').getAttribute('aria-label'),next.script[0].text)
  assert.equal(await button('仅跳已读').isDisabled(),true)
  await key('f')
  await p.locator('.choices').waitFor()
  assert.equal(await button('仅跳已读').isDisabled(),true)
}
async function invitations(){
  const first=companyCase('plain',6)
  const g=setEvening(replyTo(first,'xia',0,0),'xia',0,6)
  await launch(g)
  assert.equal((await snap()).room,1)
  await tap('私人邀约')
  await views('invites','.time-together')
  assert.match(await p.locator('.time-together').innerText(),/已约夏岚/)
  await tap('夏岚 · 今晚')
  await tap('改期')
  await tap('约在第 7 周')
  await key('Escape')
  await button('夏岚 · 第 7 周').waitFor()
  await views('colleagues','.staff-stories')
  for(const who of ['杜若','苏棠']){
    await p.locator('.staff-stories button').filter({hasText:who}).tap()
    await p.locator('.mail-page').waitFor()
    assert.match(await p.locator('.business-list [aria-pressed=true]').innerText(),new RegExp(who))
    await key('Escape')
  }
  await key('Escape')
  await tap('私人邀约')
  await tap('发出邀约')
  await button(/取消.*邀约|取消.*沈知微/).first().tap()
  assert.ok((await snap()).clips.length>=2)
}
async function leads(){
  const first=companyCase('plain',1),root=companyCase('mint',4)
  const assigned=post(root,'chi')
  const signed=decide(root,{kind:'supply',id:'mint',deal:'local'})
  for(const [idx,game,topics] of [
    [0,first,['扩招与立项','专员与分部']],
    [1,assigned,['长单与回访','封测工坊']],
    [2,signed,['长单与回访','专员与分部']],
    [3,companyCase('mint',30),[]]
  ]){
    await launch(game)
    await key('j')
    if(await p.locator('.jot-index').isVisible())await tap('全部手记')
    await tap('经营来信')
    const area=p.locator('.mail-leads')
    const record=p.locator('.jot-record')
    await area.waitFor()
    if(idx===0){
      await views('leads','.jot-record')
      for(const [width,height] of sizes){
        await resize(width,height)
        for(const item of [p.locator('.shelf-tools'),record,area]){
          assert.ok(await item.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'mail width '+width)
        }
        for(const btn of await area.locator('button').all()){
          const box=await btn.boundingBox()
          assert.ok(box.height>=39&&box.x>=0&&box.x+box.width<=width+1,'lead button '+width)
        }
      }
      await resize(320,568)
    }
    if(idx===2)assert.match(await area.innerText(),/薄荷.+直供长单/)
    if(idx===3)assert.match(await area.innerText(),/已归档/)
    const raw=()=>p.evaluate(k=>localStorage.getItem(k),KEY)
    const prior=await raw()
    assert.equal(await area.locator('button').count(),topics.length)
    for(const topic of topics){
      await tap('问小芯 · '+topic)
      await p.locator('.coach-book article').waitFor()
      assert.equal(await p.locator('.coach-book [aria-pressed=true]').getAttribute('aria-label'),topic)
      await key('Escape')
      await area.waitFor()
      assert.equal(await button('经营来信').getAttribute('aria-pressed'),'true')
    }
    assert.equal(await raw(),prior)
    await resize(1366,768)
  }
}
async function notes(){
  const root=companyCase('mint',4)
  const signed=decide(root,{kind:'supply',id:'mint',deal:'local'})
  const xu=week(decide(signed,{kind:'tune',id:'mint',recipe:{...recipeOf(root.growth.projects[0]),pace:0}}))
  const chi=week(week(decide(post(root,'chi'),{kind:'fit',site:'bay',tool:'probe',sku:'mint'})))
  for(const [i,g] of [xu,chi].entries()){
    const page=pageAt(g),note=noteFor(page)
    await launch(g)
    await key('j')
    await p.locator('.jot-fact').waitFor()
    await views(note.by,'.jot-fact')
    await tap(note.replies[i].label)
    await tap('确认回应')
    await p.locator('.jot-answer').waitFor()
    await key('Escape')
    const next=answerNote(g,pageKey(g,page),i)
    assert.equal(changeCue(g,next),undefined)
    const later=week(week(next))
    await launch(later)
    await key('j')
    await p.locator('.jot-index').tap()
    await tap('经营来信')
    await p.locator('.jot-record button').filter({hasText:note.title}).tap()
    await views(note.by+'-return','.case-mail')
    assert.equal(await p.locator('.jot-echo').count(),2)
  }
}
try{
  await reading()
  console.log('read, replay, six sound cues, mixer and hidden document checks passed')
  await invitations()
  console.log('day vs night, free rebooking, employee mail and schedule passed')
  await leads()
  console.log('two case leads, four company states, six sizes, direct coaching and return without writing passed')
  await notes()
  assert.deepEqual(issues,[])
  console.log('two business scenes, one- and two-week replies, 8 surfaces × 6 sizes passed',browser.version())
}catch(e){
  console.error((await p.locator('body').ariaSnapshot()).slice(-1040))
  await image('issue')
  throw e
}finally{await browser.close()}
