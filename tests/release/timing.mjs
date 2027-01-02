// Measure event delivery -> two animation frames in a disposable browser.
// Wait for the actual disk verification / the new decoded portrait as well.
// No stable timing claims on CI. Report the host, caches and sample count.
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
const out=process.env.PROOF_DIR
const N=Number(process.env.ROUNDS??20)
const count=Number(process.env.BOOTS??7)
assert.ok(out&&Number.isInteger(N)&&N>=0&&Number.isInteger(count)&&count>=0)
const target=browserTarget(process.argv[2])
const offline=target.protocol==='file:'
const mode=offline?'file':'web'
const stats=(values)=>{
  const samples=[...values].sort((a,b)=>a-b)
  const q=(x)=>samples[Math.ceil(x*samples.length)-1]
  return {n:samples.length,median:q(.5),p95:q(.95),max:q(1)}
}
const first=[]
const cycles=[]
const browser=await chromium.launch({channel,headless:true})
const options={offline,locale:'zh-CN',viewport:{width:1366,height:768}}
const page=async()=>{
  const c=await browser.newContext(options)
  const p=await c.newPage()
  p.setDefaultTimeout(13000)
  p.setDefaultNavigationTimeout(60000)
  const {issues}=observePage(p,target)
  return {c,p,finish:async()=>{assert.deepEqual(issues,[]);await c.close()}}
}
async function boot(){
  const {p,finish}=await page()
  await p.goto(target.href,{waitUntil:'commit'})
  await p.waitForFunction(()=>document.querySelector('.main-nav button')&&document.querySelector('.cover-picture img')&&document.querySelector('.title-logo img'))
  const ms=await p.evaluate(async()=>{
    await Promise.all([document.fonts.ready,...[...document.images].map(el=>el.decode())])
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    const ready=Math.round(performance.now())
    const btn=document.querySelector('.main-nav button')
    if(!btn?.offsetWidth||btn.disabled)throw Error('Menu not ready')
    return ready
  })
  await finish()
  return ms
}
async function interaction(){
  const base=companyCase('public',23)
  const g=viewRoom(post(build(base,'branch'),'su','river'),'office')
  const slot=saveTurn(g,saveTurn(base))
  const lib={...fresh(),auto:slot,manual:Array(6).fill(slot)}
  Object.assign(lib.settings,{muted:true,workspace:'full'})
  const raw=serialize(lib)
  assert.ok(restoreLibrary(raw))
  const {p,finish}=await page()
  const button=(name,area=p)=>area.getByRole('button',{name,exact:typeof name==='string'})
  const click=(name,area)=>button(name,area).click()
  const read=()=>p.evaluate(k=>localStorage.getItem(k),KEY)
  const city=p.locator('.location-ribbon')
  await p.addInitScript(key=>{
    const write=Storage.prototype.setItem
    const get=Storage.prototype.getItem
    // Preserve built-in return values and exceptions. Only observe the
    // game's own full-mode key and only while a measured click is active.
    let lastWrite
    Storage.prototype.setItem=function(k,v){
      const result=write.call(this,k,v)
      if(k===key&&window.measure?.disk)lastWrite=v
      return result
    }
    Storage.prototype.getItem=function(k){
      const value=get.call(this,k)
      if(k===key&&lastWrite&&value===lastWrite&&window.measure?.disk){
        lastWrite=undefined
        window.measure.checked=performance.now()
      }
      return value
    }
    document.addEventListener('click',()=>{
      const probe=window.measure
      if(!probe||probe.start)return
      probe.start=performance.now()
      requestAnimationFrame(async()=>{
        if(probe.image){
          const node=document.querySelector('.closet-photo img')
          if(!node||node.getAttribute('alt')===probe.before){
            probe.failure='Outfit did not change'
            return
          }
          try{await node.decode()}catch{probe.failure='Outfit failed to decode';return}
        }
        requestAnimationFrame(()=>{probe.rendered=performance.now()})
      })
    },true)
  },KEY)
  await p.goto(target.href)
  assert.equal(await p.locator('.edition-link small').textContent(),version)
  await click('读取存档')
  await p.locator('input[type=file]').setInputFiles({name:'双城.json',mimeType:'application/json',buffer:Buffer.from(raw)})
  await click('确认导入')
  await click('继续游戏')
  await button('办公室全景').waitFor()
  async function probe(action,name,area=p,opts={}){
    await p.evaluate(data=>{
      window.measure={...data,before:data.image?document.querySelector('.closet-photo img').getAttribute('alt'):undefined}
    },opts)
    await click(name,area)
    await p.waitForFunction(()=>{
      const t=window.measure
      return !!t.failure||t.rendered&&(!t.disk||t.checked)
    })
    const row=await p.evaluate(()=>{
      const t=window.measure
      delete window.measure
      const ms=d=>Math.round((d-t.start)*10)/10
      return {ms:ms(Math.max(t.checked||0,t.rendered)),disk:t.disk?ms(t.checked):undefined,failure:t.failure}
    })
    assert.ok(!row.failure&&Number.isFinite(row.ms)&&row.ms>0,action+' '+JSON.stringify(row))
    cycles.push({action,...row})
  }
  for(let i=0;i<N;i++){
    await probe('company','公司管理')
    await probe('market','市场反馈',p.locator('.v-nav'))
    await p.locator('.v-sales').waitFor()
    await click('完成管理')
    await probe('city',/临津总部/,city)
    await probe('city',/栖川分部/,city)
    await button(/临津总部/,city).waitFor()
    await probe('desks','安排工位')
    await click('选中沈知微')
    await probe('furniture','试摆心愿')
    await probe('undo','撤销调整')
    await button('试摆心愿').waitFor()
    await click('退出布置')
    await click('菜单')
    await click('保存进度')
    const index=i%6
    const before=JSON.parse(await read())
    await click(new RegExp('^位置 0'+(index+1)+' 第 23 周'))
    await probe('manual','覆盖存档',p,{disk:true})
    const after=restoreLibrary(await read())
    assert.ok(after)
    assert.equal(after.manual.filter(Boolean).length,6)
    assert.ok(after.manual[index].at>before.manual[index].at)
    assert.equal(after.manual[index].game.cash,g.cash)
    assert.equal(after.manual[index].game.company.town,'bay')
    await p.keyboard.press('Escape')
    if(!(await button('回到主菜单').isVisible()))await click('菜单')
    await click('回到主菜单')
    await probe('wardrobe','角色衣橱')
    for(let n=0;n<3;n++)await probe('next','下一件',p,{image:true})
    await click('关闭')
    await click('继续游戏')
    await button('办公室全景').waitFor()
  }
  const final=await read()
  await p.reload()
  await button('继续游戏').waitFor()
  assert.equal(await read(),final)
  await finish()
  return Buffer.byteLength(raw)
}
try{
  for(let n=0;n<count;n++)first.push(await boot())
  const bytes=N?await interaction():undefined
  const breakdown=Object.fromEntries([...new Set(cycles.map(x=>x.action))].map(k=>[k,stats(cycles.filter(x=>x.action===k).map(x=>x.ms))]))
  const cases=Object.keys(breakdown)
  const opening=Object.fromEntries(cases.map(k=>[k,cycles.find(x=>x.action===k).ms]))
  const repeated=N>1?Object.fromEntries(cases.map(k=>[k,stats(cycles.filter(x=>x.action===k).slice(1).map(x=>x.ms))])):undefined
  const result={version,channel,browser:browser.version(),mode,bytes,rounds:N,opening,repeated,
    warm:count>1?stats(first.slice(1)):undefined,
    startup:count?stats(first):undefined,first:first[0],starts:first,
    interaction:N?stats(cycles.map(x=>x.ms)):undefined,
    verify:N?stats(cycles.filter(x=>x.action==='manual').map(x=>x.disk)):undefined,
    breakdown,cycles}
  await mkdir(out,{recursive:true})
  await writeFile(join(out,channel+'-'+mode+'.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
  const {cycles:_,repeated:_details,...summary}=result
  console.log(JSON.stringify(summary))
}finally{await browser.close()}
