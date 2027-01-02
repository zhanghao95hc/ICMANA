// Produce deterministic, unplayed probes for moderated sessions.
// No personal save is read. Browser tests run in fresh, offline contexts.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {companyCase} from '../companyCase.ts'
import {week,post,read,meet} from '../play.ts'
import {schedule,projectAccounts,start} from '../../src/engine.ts'
import {buildingWindow} from '../../src/coastWindow.ts'
import {decide,recipeOf} from '../../src/board.ts'
import {pageAt,noteFor,pageKey,answerNote} from '../../src/daybook.ts'
import {nextLetter} from '../../src/dates.ts'
import {fresh,parseLibrary,saveTurn,serialize,restoreLibrary,KEY} from '../../src/storage.ts'
import {version} from '../../src/release.ts'
const q9=companyCase('plain',9)
const plan=(a,b)=>schedule(schedule(q9,{id:a}),{id:b})
const prod=plan('produce','trim'),rev=plan('trim','produce')
const sea=companyCase('plain',23)
const root=companyCase('mint',4)
const signed=decide(root,{kind:'supply',id:'mint',deal:'local'})
const shortage=week(decide(signed,{kind:'tune',id:'mint',recipe:{...recipeOf(root.growth.projects[0]),pace:0}}))
const samples=week(week(decide(post(root,'chi'),{kind:'fit',site:'bay',tool:'probe',sku:'mint'})))
const date=week(read(start(false,0)),'consult',meet('xia'))

assert.deepEqual([prod,rev].map(g=>projectAccounts(g).shipped-g.shipped),[48,57])
assert.deepEqual([prod,rev].map(g=>projectAccounts(g).yield),[98,98])
const span=buildingWindow(sea)
assert.deepEqual([span.cash,span.parts,span.now.clips,span.later.clips,span.lost],[10,10,20,18,2])
assert.deepEqual([nextLetter(date,'xia').locked,nextLetter(date,'shen').locked],['',''])
for(const [game,speaker] of [[shortage,'xu'],[samples,'chi']]){
  const note=pageAt(game)
  assert.equal(noteFor(note).by,speaker)
  for(const [index] of noteFor(note).replies.entries()){
    const next=answerNote(game,pageKey(game,note),index)
    assert.notEqual(game,next)
    assert.equal(week(week(next)).week,game.week+2)
  }
}
assert.ok(process.argv[2],'Choose an empty folder for hosted evaluation samples')
const out=resolve(process.argv[2])
const folder=join(out,'独立样本')
await mkdir(folder,{recursive:true})
const files=[
  ['02',prod,q9],['03',sea],['04',shortage],['05',date],['06',samples]
]
const expected=[]
for(const [code,game,base] of files){
  const library=fresh()
  Object.assign(library.settings,{edition:'family',reduce:false})
  library.auto={...saveTurn(game),at:0,weekStart:base||game}
  const text=serialize(library)
  assert.ok(parseLibrary(text))
  const sample=restoreLibrary(text)
  assert.ok(sample)
  assert.equal(sample.auto.game.week,game.week)
  assert.deepEqual(sample.auto.game,game)
  assert.equal(sample.manual.filter(Boolean).length,0)
  const path=join(folder,code+'.json')
  try{await writeFile(path,text,{flag:'wx'})}
  catch(e){if(e.code!=='EEXIST')throw e}
  assert.equal(await readFile(path,'utf8'),text,'Sample from a different build. Choose a new empty folder.')
  console.log(version,code,'W'+game.week,'sha256',createHash('sha256').update(text).digest('hex'))
  expected.push({code,path,sample,game})
}
if(process.argv[3]){
  const target=browserTarget(process.argv[3])
  for(const channel of process.env.BROWSER?[process.env.BROWSER]:['chrome','msedge']){
    const browser=await chromium.launch({channel,headless:true})
    try{
      for(const {code,path,sample,game} of expected){
        const ctx=await browser.newContext({locale:'zh-CN',offline:target.protocol==='file:',viewport:{width:1280,height:720}})
        try{
          const p=await ctx.newPage()
          const {issues}=observePage(p,target)
          p.setDefaultTimeout(11000)
          p.setDefaultNavigationTimeout(60000)
          const button=name=>p.getByRole('button',{name,exact:true})
          const tap=async name=>button(name).click()
          await p.goto(target.href)
          assert.equal(await p.locator('.edition-link small').textContent(),version)
          await tap('读取存档')
          await p.locator('input[type=file]').setInputFiles(path)
          await tap('确认导入')
          await button('继续游戏').waitFor()
          await p.reload()
          await button('继续游戏').waitFor()
          const lib=restoreLibrary(await p.evaluate(k=>localStorage.getItem(k),KEY))
          assert.deepEqual(lib,sample)
          await tap('继续游戏')
          await button('办公室全景').waitFor()
          if(code==='02'){
            await tap('周计划')
            const lots=p.locator('.chip-trace')
            assert.match(await lots.innerText(),/48 批合格/)
            await tap('交换前后半周')
            assert.match(await lots.innerText(),/57 批合格/)
          }else if(code==='03'){
            await tap('群岛海图')
            const el=p.locator('.listening-window:not(.rescue)')
            assert.match(await el.innerText(),/晚一周少录 2 段/)
            await button('在燕尾港建站').waitFor()
          }else if(code==='05'){
            await tap('私人邀约')
            await button('发出邀约').waitFor()
          }else{
            if(code==='04'){
              await tap('公司管理')
              await p.locator('.v-nav').getByRole('button',{name:'市场反馈',exact:true}).click()
              assert.match((await p.locator('.response-card').innerText()).replace(/\s/g,''),/直供还欠7批.*57万.*136万/)
              await tap('完成管理')
              await button('办公室全景').waitFor()
            }
            await p.keyboard.press('j')
            await p.locator('.jot-fact').waitFor()
            assert.ok((await p.locator('body').innerText()).includes(noteFor(pageAt(game)).title))
          }
          assert.deepEqual(issues,[])
          console.log(channel,browser.version(),code,'import, reload, controls OK')
        }finally{await ctx.close()}
      }
    }finally{await browser.close()}
  }
}
