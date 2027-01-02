// Exercise the same import and export controls a returning player uses.
// The optional second path is the previous build. No local save is read.
import {mkdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from './browser-target.mjs'
import {start,nextWeek,playWeek} from '../src/engine.ts'
import {post,read} from '../tests/play.ts'
import {pageAt} from '../src/daybook.ts'
import {costumeCast,lookKey,lookTitle} from '../src/storyLooks.ts'
import {profiles} from '../src/model.ts'
import {propose} from '../src/advisor.ts'
import {fresh,saveTurn,serialize,parseLibrary} from '../src/storage.ts'

const target=browserTarget(process.argv[2])
const previous=process.argv[3]&&browserTarget(process.argv[3])
const dir=process.env.PROOF_DIR,channel=process.env.BROWSER||'chrome'
if(dir)await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel,headless:true})
const ctx=await browser.newContext({hasTouch:true,offline:target.protocol==='file:',locale:'zh-CN',reducedMotion:'reduce',acceptDownloads:true})
const p=await ctx.newPage()
p.setDefaultTimeout(15000)
const {issues,requests}=observePage(p,target)
const button=(name,scope=p)=>scope.getByRole('button',{name,exact:typeof name==='string'})
const tap=(name,root)=>button(name,root).click()
const loc=s=>p.locator(s)
const settle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
const size=async(width=1366,height=768)=>{await p.setViewportSize({width,height});await settle()}
const show=async s=>{await loc(s).first().waitFor({state:'visible'});await settle()}
async function capture(name){
 if(!dir)return
 await p.evaluate(()=>document.fonts.ready)
 await settle()
 await p.screenshot({path:join(dir,'late-'+name+'.png'),animations:'disabled'})
}
const close=()=>p.keyboard.press('Escape')
async function home(){
 await p.goto(target.href,{timeout:60000,waitUntil:'domcontentloaded'})
 await size()
 await button('读取存档').waitFor()
 assert.match(await p.title(),/心动阈值/)
 assert.equal(p.url(),target.href)
 assert.equal(await loc('vite-error-overlay').count(),0)
}
function fixture(g,edition='family'){
 const lib={...fresh(),auto:saveTurn(g)}
 Object.assign(lib.settings,{reduce:true,edition})
 const data=serialize(lib)
 assert.ok(parseLibrary(data))
 return Buffer.from(data)
}
async function restore(data,screen='.campus'){
 await tap('读取存档')
 const picker=p.waitForEvent('filechooser')
 await tap('导入')
 await (await picker).setFiles({name:'散场测试.json',mimeType:'application/json',buffer:data})
 await tap('确认导入')
 await tap('继续游戏')
 await show(screen)
}
async function fast(){
 for(let i=0;i<60;i++){
  if(!await loc('.reading').count())return
  const choices=loc('.choices button')
  if(await choices.count())await choices.first().click()
  else await tap('快进')
 }
 throw Error('Reading did not end')
}
const exportAuto=async()=>{
 await tap('菜单');await tap('保存进度')
 const event=p.waitForEvent('download')
 await tap('导出备份')
 const data=await readFile(await (await event).path())
 const saved=parseLibrary(data.toString('utf8'))
 assert.ok(saved?.auto,'backup must round-trip')
 await tap('关闭');await tap('返回游戏')
 return {data,auto:saved.auto}
}

const sizes=[[1366,768],[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1280,720],[1600,900]]
const layout=async(name,sel)=>{
 await show(sel)
 for(const pair of sizes){
  await size(...pair)
  const errors=await p.evaluate(s=>{
   const root=document.querySelector(s)
   const b=root.getBoundingClientRect()
   const issues=[]
   if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1)issues.push('screen')
   for(const n of [root,...root.querySelectorAll('button,.scroll,section,.relay-body,.relay-plan,.relay-alert,.supper-wrap,.supper-select,.tabs,.relay-footer,.late-prints,.choices,.speech p')]){
    // Daily photos crop a 16:9 original and the active avatar has an outer selection ring.
    if(n.matches('.closet-photo,.look-cast button,.tabs.guide-tabs'))continue
    if(n.clientWidth&&n.scrollWidth>n.clientWidth+2)issues.push([n.className||n.getAttribute('aria-label'),n.clientWidth,n.scrollWidth])
   }
   for(const node of root.querySelectorAll('img'))if(node.complete&&!node.naturalWidth)issues.push('broken image')
   const portrait=root.querySelector('.story-costume')?.getBoundingClientRect()
   const choices=root.querySelector('.choices')?.getBoundingClientRect()
   if(portrait&&choices&&innerWidth>innerHeight&&choices.right>portrait.left+.34*portrait.width)
     issues.push('answer over face')
   if(s==='.closet'){
    const buttons=[...root.querySelectorAll('.outfit-footer button')]
    for(const button of buttons){
     const rect=button.getBoundingClientRect()
     if(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('button')!==button)
      issues.push('costume entry obscured')
    }
   }
   return issues
  },sel)
  assert.deepEqual(errors,[],name+' '+pair.join('x')+' '+JSON.stringify(errors).slice(0,210))
  if([1366,390,320,568].includes(pair[0]))await capture(name+pair[0])
 }
 await size()
}
async function portrait(selector,expected){
 const el=loc(selector)
 await el.waitFor()
 assert.equal(await el.getAttribute('data-costume'),expected)
 const valid=await el.evaluate(async(img,k)=>{
  await img.decode()
  const path='costumes/'+k+'.webp'
  return img.naturalWidth===496&&img.naturalHeight===752&&
   (window.siliconMedia?img.src===window.siliconMedia[path]:img.src.endsWith('/'+path))
 },expected)
 assert.ok(valid,'wrong portrait: '+expected)
}
async function daybooks(){
 // Reach each scene by hiring in week one and playing the real schedule.
 const runs=[
  ['du',3,6,'form'],['du',1,10,'quay-ruler'],
  ['cheng',3,6,'bag'],['cheng',2,15,'echo-rail'],
  ['gao',1,6,'chalk-talk'],['gao',1,15,'quay-cover'],
  ['su',1,3,'leaf'],['su',1,15,'quay-blue']
 ]
 for(const [i,[id,seed,week,page]] of runs.entries()){
  let g=post(read(start(false,seed)),id)
  while(g.week<week)g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  assert.equal(pageAt(g)?.id,page)
  const edition=i%4===0||i%4===3?'original':'family'
  const key=lookKey(id,i%2,edition)
  await home()
  await restore(fixture(g,edition))
  await p.keyboard.press('j')
  await show('.jot-portrait')
  await portrait('.jot-portrait img',key)
  if(id==='du'&&i===1)await layout('port','.daybook')
  if(id==='su'||id==='gao')await capture(page)
  await tap('查看剧情衣装 · '+profiles[id].name)
  await portrait('.costume-print img',key)
  await p.keyboard.press('1')
  await close()
  assert.equal(await loc('.jot-offers button[aria-pressed=true]').count(),0,'opening a print must not preview an answer')
  await tap('全部手记')
  await loc('.jot-record button[aria-current=true]').click()
  await portrait('.jot-portrait img',key)
  await close()
  assert.deepEqual((await exportAuto()).auto.game,JSON.parse(JSON.stringify(g)))
 }
 console.log('8 work scenes after actual hiring, 4 employees, replay and no state changes')
}
async function book(){
 await tap('角色衣橱')
 await show('.closet')
 const edition=await loc('.game').getAttribute('data-edition')
 const originalLook=await loc('.closet').getAttribute('data-look')
 await layout('closet','.closet')
 await tap('剧情衣装')
 const dialog=loc('.costume-book')
 await layout('book','.costume-book')
 for(const e of ['family','original']){
  await tap(e==='family'?'全年龄版':'原版',dialog)
  for(const id of costumeCast){
   await tap(profiles[id].name,dialog.locator('nav'))
   for(const part of [0,1]){
    await dialog.locator('.costume-cuts button').nth(part).click()
    await portrait('.costume-print img',lookKey(id,part,e))
    assert.equal(await dialog.locator('h3').textContent(),lookTitle(id,part,e))
    const correct=await dialog.locator('img').evaluateAll((imgs,family)=>imgs.every(img=>img.dataset.costume.startsWith('family-')===family),e==='family')
    assert.ok(correct)
    if(id==='gao'&&part===1&&e==='original')await capture('lab')
   }
  }
  if(e==='family'){
   const isolated=await p.evaluate(()=>!window.siliconMedia||Object.keys(window.siliconMedia)
    .filter(k=>k.startsWith('costumes/')&&!k.startsWith('costumes/family-'))
    .every(k=>typeof Object.getOwnPropertyDescriptor(window.siliconMedia,k)?.get==='function'))
   assert.ok(isolated,'the family gallery must not decode original prints')
   assert.deepEqual([...requests].filter(url=>url.includes('/costumes/')&&!url.includes('/costumes/family-')),[])
  }
  await tap('放大剧情立绘',dialog)
  await p.keyboard.press('ArrowRight')
  await portrait('.costume-print img',lookKey('shen',0,e))
  await close()
  await dialog.locator('nav').waitFor()
  await tap('池晚晴',dialog.locator('nav'))
  await tap('下一套剧情衣装',dialog)
  await portrait('.costume-print img',lookKey('chi',1,e))
  await capture('glass-'+e)
 }
 await tap(edition==='family'?'全年龄版':'原版',dialog)
 await close()
 await show('.closet')
 assert.equal(await dialog.count(),0)
 assert.equal(await loc('.closet').getAttribute('data-look'),originalLook)
 await close()
 console.log('40 distinct wardrobe prints, edition isolation, zoom, key navigation, return to daily look')
}
try{
 console.log(channel,browser.version(),target.href)
 let first=read(start(false,42))
 while(first.week<3){
  first=read(nextWeek(read(playWeek({...first,plan:propose(first).plan}))))
  assert.equal(first.phase,'plan')
 }
 let data=fixture(first),midScene
 if(previous){
  assert.equal(previous.protocol,'file:')
  assert.equal(target.protocol,'file:')
  await p.goto(previous.href,{timeout:60000,waitUntil:'domcontentloaded'})
  await restore(data)
  data=(await exportAuto()).data
  console.log('Exported week 3 via',previous.href)
  await tap('下班以后');await tap(/散场以后/);await tap('一起吃碗面');await show('.reading')
  await tap('快进');await show('.choices')
  midScene=(await exportAuto()).data
  assert.equal(parseLibrary(midScene.toString('utf8')).auto.game.script[0].art,'noodles')
 }
 await home()
 await book()
 await tap(/新版指南/)
 await show('.late-prints')
 for(const scene of ['晚班的两碗面','天台末场','第一班船','夜班联测台']){
  await tap(scene,loc('.late-prints'));await settle()
  assert.equal(await loc('.late-prints b').textContent(),scene)
  await loc('.late-prints > div:first-child img').evaluate(e=>e.decode())
 }
 await layout('prints','.guide')
 await close()
 const old=parseLibrary(data.toString('utf8'))
 assert.ok(old?.auto.weekStart)
 await restore(data)
 assert.deepEqual((await exportAuto()).auto.game,old.auto.game)
 console.log('Same game after import, four scenes in the guide')
 await tap('公司管理');await show('.relay-door');await capture('overview');await tap('夜班联测')
 await show('.relay-panel')
 assert.equal(await button(/借出台位.*固定回款/).getAttribute('aria-pressed'),'true')
 await tap(/确认接单/);await tap(/联合测试.*每项/);await tap(/确认改签/);await tap(/撤回 · 退/)
 await close();await close()
 assert.deepEqual((await exportAuto()).auto.game,old.auto.game)
 console.log('book, amend, withdraw exact')
 await tap('公司管理');await tap('夜班联测')
 await tap(/联合测试.*每项/)
 await tap('只补日程');await settle()
 await layout('relay','.relay-panel')
 await tap(/确认接单/);await show('.relay-try,.relay-footer .quiet')
 await tap('去排日程');await show('.relay-draft')
 await loc('.relay-draft summary').click()
 assert.match(await loc('.relay-draft p').innerText(),/当前日程预计/)
 await capture('draft')
 await close();await close();await close()
 const a=(await exportAuto()).auto
 assert.equal(a.game.relays.length,1)
 assert.equal(a.game.company.spent,1);assert.equal(a.game.plan.length,2)
 assert.deepEqual(a.weekStart,old.auto.weekStart)
 console.log('two-slot, projected income, agenda, actual save')
 await capture('active-office')
 await tap('私人邀约')
 await tap('夏岚',loc('.cast-grid'))
 await tap(/散场以后 · 约夏岚吃面/)
 await show('.supper-scene')
 assert.equal(await loc('.supper-poster img').getAttribute('alt'),'夏岚')
 await portrait('.supper-poster img','family-xia-0')
 await tap('查看剧情衣装 · 夏岚')
 await portrait('.costume-print img','family-xia-0')
 await tap('原版',loc('.costume-book'));await portrait('.costume-print img','xia-0')
 await tap('全年龄版',loc('.costume-book'));await tap('关闭剧情衣装')
 await portrait('.supper-poster img','family-xia-0')
 await close();await close()
 await tap('下班以后');await tap(/散场以后/);await layout('supper','.night-panel')
 const familyImage=await loc('.supper-poster img').getAttribute('src')
 assert.equal(await loc('.game').getAttribute('data-edition'),'family')
 await tap('一起吃碗面');await show('.reading')
 await portrait('.story-costume','family-shen-0')
 await tap('隐藏界面');await portrait('.story-costume','family-shen-0')
 await tap('恢复界面')
 await capture('rain')
 await tap('快进');await layout('noodles','.reading')
 await tap('阅读记录')
 await portrait('.history-by img[data-costume] >> nth=0','family-shen-0')
 await close()
 await p.reload();await tap('继续游戏')
 await show('.choices')
 await portrait('.story-costume','family-shen-0')
 await portrait('.speaker .face img','family-shen-0')
 await loc('.choices button').first().click();await fast()
 const b=(await exportAuto()).auto
 assert.equal(b.game.suppers[0].id,'shen')
 assert.equal(b.game.suppers[0].week,3)
 await tap('推进本周');await fast();await show('.report')
 await loc('.relay-reply').scrollIntoViewIfNeeded();await settle()
 assert.match(await loc('.relay-reply').innerText(),/实收 10 万/)
 await capture('receipt')
 await tap('公司历程')
 await show('.chronicle-frame')
 await portrait('.chronicle-frame img','family-shen-0')
 assert.match(await loc('.chronicle-frame h3').innerText(),/沈知微.*碗沿的雨/)
 assert.match(await loc('.chronicle .relay-reply').innerText(),/实收 10 万/)
 await capture('chronicle')
 await close()
 await tap('重排本周');await tap('回到周初');await show('.campus')
 assert.deepEqual((await exportAuto()).auto.game,old.auto.weekStart)
 console.log('mid-story reload, actual receipt, rewind incl. cash and mood')
 const next=read(nextWeek(read(playWeek(b.game))))
 const later=read(nextWeek(read(playWeek({...next,plan:propose(next).plan}))))
 await home()
 await restore(fixture(later,'original'))
 await tap('下班以后');await tap(/散场以后/);await show('.supper-scene')
 await tap('沈知微',loc('.supper-select'))
 assert.equal(await loc('.game').getAttribute('data-edition'),'original')
 assert.ok(familyImage!==(await loc('.supper-poster img').getAttribute('src')),'The original and all-ages portraits must differ')
 await portrait('.supper-poster img','shen-1')
 await tap('查看剧情衣装 · 沈知微')
 await portrait('.costume-print img','shen-1')
 await close()
 await tap('回看我们的话');await show('.supper-memory')
 assert.match(await loc('.supper-memory').innerText(),/瓷响|两只碗/)
 await portrait('.supper-memory img','shen-0')
 await tap('收起',loc('.supper-actions'));await capture('roof-invite')
 await tap('一起去天台');await show('.reading')
 await portrait('.story-costume','shen-1')
 await tap('下一句')
 assert.match(await loc('.speech').innerText(),/瓷响/)
 await capture('roof')
 await tap('下一句');assert.match(await loc('.speech').innerText(),/小剧院.*五秒钟/)
 await capture('cut')
 console.log('Family and original portraits differ, customer film followed the actual booking')
 await tap('快进');await show('.choices')
 await loc('.choices button').last().click();await fast();await show('.campus')
 assert.equal((await exportAuto()).auto.game.suppers.length,2)
 console.log('Second night remembers the actual first choice')
 if(midScene){
  await home()
  await restore(midScene,'.choices')
  await portrait('.story-costume','family-shen-0')
  await loc('.choices button').first().click();await fast()
  assert.equal((await exportAuto()).auto.game.suppers.length,1)
  console.log('Restored the previous release at the actual choice without another booking')
 }
 await daybooks()
 assert.deepEqual(issues,[])
 console.log(sizes.length,'layouts,',requests.size,'local requests, no console, asset or network errors')
}catch(error){
 await capture('failure')
 throw error
}finally{
 await browser.close()
}
