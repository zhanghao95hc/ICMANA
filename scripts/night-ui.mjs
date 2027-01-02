// Exercise the shipped interface, including file input, real downloads,
// touch hit targets, keyboard shortcuts and the game's own week rewind.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {browserTarget,observePage} from './browser-target.mjs'
import {start,playWeek,nextWeek} from '../src/engine.ts'
import {propose} from '../src/advisor.ts'
import {boardQuote,recipeOf} from '../src/board.ts'
import {read,week,post,desk,build,meet} from '../tests/play.ts'
import {fresh,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {replyTo,setEvening,keepDate,postmarks} from '../src/dates.ts'
import {shiftCall} from '../src/switchboard.ts'
import {letters,morningAfter,lastTime} from '../src/letters.ts'
import {cast,leads} from '../src/model.ts'

const target=browserTarget(process.argv[2]),channel=process.env.BROWSER||'chrome'
const offline=target.protocol==='file:'
const browser=await chromium.launch({channel,headless:true})
const ctx=await browser.newContext({locale:'zh-CN',viewport:{width:1440,height:860},offline,acceptDownloads:true,hasTouch:true,reducedMotion:'reduce'})
const p=await ctx.newPage()
const {issues,requests}=observePage(p,target)
p.setDefaultTimeout(13000)
p.setDefaultNavigationTimeout(45000)
const button=(name,scope=p)=>scope.getByRole('button',{name,exact:typeof name==='string'})
const tap=(name,scope)=>button(name,scope).tap()
const show=selector=>p.locator(selector).first().waitFor()
const keys=k=>p.keyboard.press(k)
const close=()=>tap('关闭')
const office=()=>button('办公室全景').waitFor()
const size=(width,height)=>p.setViewportSize({width,height})
const call=()=>p.locator('.duty-options>button')
const plates=new Set()
const rowCount=5
function quote(g,d){
  const q=boardQuote(g,d)
  assert.equal(q.reason,'')
  return q.next
}
function sample(){
  let g=quote(read(start(false,12)),{kind:'start',id:'mint',withTeam:true})
  while(g.week<6)g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  g=quote(g,{kind:'tune',id:'mint',recipe:{...recipeOf(g.growth.projects[0]),price:5,pace:16}})
  g=week(g,'consult','rest')
  while(g.week<20&&!shiftCall(g))g=week(g,'consult','rest')
  assert.ok(shiftCall(g))
  return g
}
function allNights(id,friend){
  let g=build(read(start(false,8)),'studio')
  if(id==='chi'||id==='tao')g=post(g,id)
  g=week(g,'consult',meet(id))
  if(id==='chi'||id==='tao')g=desk(g,{kind:'note',id})
  g=desk(g,{kind:'media',id:'release',face:id})
  while(g.week<24){
    const w=g.week
    if(w===5)g=desk(g,{kind:'holiday',id})
    const j=postmarks.indexOf(w)
    if(j!==-1)g=keepDate(setEvening(replyTo(g,id,j,j%2),id,j,w),id,j,friend?1:0,3)
    g=w===4||w===8||w===9&&!friend?week(g,'consult',meet(id),{friend}):week(g,'consult',w<8?'outing':'rest')
  }
  assert.equal(g.dates.visits.length,rowCount)
  return g
}
async function load(g,edition='family'){
  const lib=fresh()
  lib.auto=saveTurn(g)
  Object.assign(lib.settings,{reduce:true,muted:true,edition})
  const json=serialize(lib)
  assert.ok(parseLibrary(json)?.auto)
  await p.goto(target.href)
  await tap('读取存档')
  const file=p.waitForEvent('filechooser')
  await tap('导入')
  await (await file).setFiles({name:'week.json',mimeType:'application/json',buffer:Buffer.from(json)})
  await tap('确认导入')
  await tap('继续游戏')
  await office()
}
async function download(name){
  const evt=p.waitForEvent('download')
  await tap(name)
  const doc=await evt
  return readFile(await doc.path())
}
async function png(name,w,h){
  const bytes=await download(name)
  const data=await sharp(bytes).metadata()
  assert.equal(data.format,'png')
  assert.deepEqual([data.width,data.height],[w,h])
  return bytes
}
async function checkGame(g){
  await tap('菜单');await tap('保存进度')
  const lib=parseLibrary((await download('导出备份')).toString('utf-8'))
  assert.deepEqual(lib?.auto?.game,JSON.parse(JSON.stringify(g)))
  await close();await tap('返回游戏')
}
async function thread(id){
  await keys('m')
  await tap('查看'+cast[id].name+'的短讯')
  await show('.post-scene')
}
// Verify the exact file selected by the UI. Edge may vary the last bits
// while resampling the same 1672 px image into a fractional CSS rectangle.
// Keep a separate comparison on the composited pixels, including the caption.
async function portrait(edition){
  const image=p.locator('.post-photo img')
  const expected=(edition==='family'?'family-':'')+'shen-after.webp'
  const bytes=await readFile(new URL('../public/art/'+expected,import.meta.url))
  const meta=await sharp(bytes).metadata()
  const result=await image.evaluate(async el=>{
    await el.decode()
    const url=el.currentSrc
    const file=await (await fetch(url)).arrayBuffer()
    const digest=await crypto.subtle.digest('SHA-256',file)
    return {
      hash:Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join(''),
      edition:el.closest('main').dataset.edition,
      width:el.naturalWidth,height:el.naturalHeight,position:getComputedStyle(el).objectPosition
    }
  })
  assert.equal(result.hash,createHash('sha256').update(bytes).digest('hex'),expected)
  assert.equal(result.edition,edition)
  assert.equal(result.width,meta.width)
  assert.equal(result.height,meta.height)
  const screen=await image.screenshot({animations:'disabled'})
  const {data,info}=await sharp(screen).removeAlpha().raw().toBuffer({resolveWithObject:true})
  assert.ok(info.width>100&&info.height>100&&info.channels===3)
  return {data,width:info.width,height:info.height,position:result.position}
}
function comparePortraits(first,second,same){
  assert.equal(first.width,second.width)
  assert.equal(first.height,second.height)
  assert.equal(first.data.length,second.data.length)
  let sum=0,peak=0
  for(let i=0;i<first.data.length;i++){
    const delta=Math.abs(first.data[i]-second.data[i])
    sum+=delta
    peak=Math.max(peak,delta)
  }
  const mean=sum/first.data.length
  if(same){
    assert.equal(first.position,second.position)
    assert.ok(mean<=1&&peak<=20,'Unexpected family portrait change: mean '+mean+' peak '+peak)
  }else{
    assert.ok(mean>5,'No visible portrait switch: mean '+mean)
  }
  console.log(same?'family restored':'original visible','source checked, RGB mean',mean.toFixed(4),'peak',peak)
}
async function widthOK(selector){
  const error=await p.locator(selector).evaluate(el=>el.scrollWidth-el.clientWidth)
  assert.ok(error<=1,selector+' overflow '+error)
}
async function exercise(){
  const g=sample()
  await load(g)
  await thread('shen')
  const family=await portrait('family')
  await close();await tap('设置');await tap('原版');await close()
  await thread('shen')
  comparePortraits(family,await portrait('original'),false)
  await close();await tap('设置');await tap('全年龄版');await close()
  await thread('shen')
  comparePortraits(family,await portrait('family'),true)
  await p.locator('.post-options button').first().tap()
  await tap('约在下周')
  assert.ok(await button('今晚赴约').isDisabled())
  await tap('改期');await tap('约在第 '+g.week+' 周');await tap('今晚赴约')
  await tap('查看开盘机');await tap('再看推子');await tap('回到对话')
  await tap('听她说');await tap('回应她')
  await p.locator('.post-options button').last().tap()
  await show('.post-memory')
  const joined=keepDate(replyTo(g,'shen',0,0),'shen',0,1,3)
  await png('保存明信片',1352,1100)
  await png('保存特写',1080,1792)
  await tap('重温当晚')
  await tap('查看推子');await tap('回到对话');await tap('听她说');await tap('回应她')
  await p.locator('.post-options button').tap();await close()
  await checkGame(joined)
  if(await p.locator('.action-dock>button').count()===2)assert.ok(await p.locator('.call-alert span').isVisible())
  await keys('p');await tap('项目日历');await show('.date-moon.saved')
  await p.locator('.night-kept').tap();await show('.post-memory')
  await close();await close()
  await checkGame(joined)
  await keys('v');await show('.duty-options')
  await call().first().tap();await tap('撤回回复')
  await call().last().tap()
  const c=shiftCall(joined)
  const replied=quote(joined,{kind:'answerCall',id:c.id,code:c.ring.code,week:c.week,pick:1})
  await tap('封测工坊')
  await size(390,844)
  await tap('晶圆探针台')
  await p.locator('.cell-jump').tap()
  await widthOK('.v-body')
  await tap(/确认安装 · /);await tap('确认安装')
  await show('.cell-modes')
  const installed=quote(replied,{kind:'fit',tool:'probe',site:'bay',sku:'mint'})
  await tap('完成管理')
  await size(1440,860)
  await checkGame(installed)
  await tap('菜单');await tap('重排本周');await tap('回到周初')
  await office()
  await checkGame(g)
  await keys('v')
  assert.equal(await p.locator('.duty-story h3').innerText(),c.ring.title)
  assert.equal(await p.locator('.duty-options>button[aria-pressed=true]').count(),0)
  await tap('完成管理')
}
async function sweep(){
  const sizes=[[1440,860],[390,844],[320,568],[844,390],[1024,768]]
  for(const [i,id] of leads.entries()){
    await size(1440,860)
    const g=allNights(id,i%2===1)
    await load(g,i%2===1?'original':'family')
    if(id==='lin'){
      await keys('p');await tap('项目日历')
      assert.equal(await p.locator('.date-moon.saved').count(),rowCount)
      await size(320,568)
      await tap('日历第 2 周')
      await p.locator('.night-kept').tap();await show('.post-memory')
      assert.equal(await p.locator('.post-strip button[aria-pressed=true]').getAttribute('title'),letters[id].nights[0].title+' · 第 2 周')
      await close()
      assert.equal(await button('日历第 2 周').getAttribute('aria-pressed'),'true')
      await close()
      await size(1440,860)
    }
    await thread(id)
    if(id==='shen'||id==='chi'){
      await tap('拆开长信');await show('.letter-paper')
      assert.equal(await p.locator('.letter-paper p').count(),3)
      assert.equal(await p.locator('.open-letter nav button').count(),5)
      await png('保存长信',1784,2520)
      await p.locator('.open-letter nav button').first().tap()
      await show('.post-memory')
      assert.ok(await p.locator('.post-strip button').first().getAttribute('aria-pressed')==='true')
    }
    for(let j=0;j<rowCount;j++){
      const v=g.dates.visits[j],letter=letters[id].nights[j]
      await size(...sizes[(i+j)%sizes.length])
      await p.locator('.post-strip button').nth(j).tap()
      assert.ok((await p.locator('.post-memory').innerText()).includes(morningAfter(v)))
      await widthOK('.post-body')
      await tap('重温当晚')
      for(let k=0;k<2;k++){
        const target=letters[id].objects[k]
        await tap('查看'+target)
        assert.ok((await p.locator('.post-object').innerText()).includes(letter.objects[k]))
        const data=await p.locator('.post-study canvas').evaluate(el=>el.toDataURL())
        assert.ok(data.length>5500)
        assert.ok(!plates.has(data),id+' '+j+' '+target)
        plates.add(data)
        await widthOK('.post-body')
        await tap('回到对话')
      }
      await tap('听她说')
      const body=await p.locator('.post-conversation').innerText()
      assert.ok(body.includes(v.pair?letter.asLovers:letter.asFriends))
      if(j)assert.ok(body.includes(lastTime(g.dates.visits[j-1])))
      await tap('回应她')
      assert.equal(await p.locator('.post-options button').count(),1)
      await p.locator('.post-options button').tap()
      await show('.post-memory')
    }
    await size(1440,860)
    await close()
    await checkGame(g)
  }
  assert.equal(plates.size,60)
}
try{
  await exercise()
  await sweep()
  assert.deepEqual(issues,[])
  assert.equal(await p.locator('vite-error-overlay').count(),0)
  console.log(channel,offline?'file':'web',requests.size,'local requests,',plates.size,'distinct close-ups, replay, wardrobe, print, switchboard, installation and rewind OK')
}catch(e){
  console.error(p.url(),issues.slice(0,4),await p.locator('body').innerText().then(t=>t.slice(-400)).catch(()=>''));throw e
}finally{await browser.close()}
