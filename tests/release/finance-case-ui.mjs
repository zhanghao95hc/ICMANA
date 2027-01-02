// Test user-facing controls with pointers and keys, then compare all displayed
// weeks to the 1,810 independently recorded weekly closes.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {version} from '../../src/release.ts'
const out=process.env.PROOF_DIR
assert.ok(out&&process.argv[2],'Pass the exercise HTML and the directory with finance.json')
const uri=pathToFileURL(process.argv[2])
const evidence=JSON.parse(await readFile(join(out,'finance.json'),'utf8'))
assert.equal(evidence.version,version)
assert.equal(evidence.sha256,createHash('sha256').update(await readFile(uri)).digest('hex'))
assert.equal(evidence.paths.length,10)
assert.equal(evidence.cases.length,4)
for(const channel of ['chrome','msedge']){
  const b=await chromium.launch({channel,headless:true})
  try{
    const p=await b.newPage({offline:true,locale:'zh-CN'})
    const report={channel,browser:b.version(),version,sha256:evidence.sha256,views:[],rows:0,tasks:[],requests:0}
    const issues=[],requests=new Set()
    const loc=s=>p.locator(s),click=s=>loc(s).click()
    p.on('request',r=>{if(!r.url().startsWith('data:'))requests.add(r.url())})
    p.on('pageerror',e=>issues.push(String(e)))
    p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,190))})
    p.setDefaultTimeout(5000)
    await p.goto(uri.href)
    const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
    const shot=async name=>{
      await p.evaluate(()=>window.scrollTo(0,0))
      await wait()
      await p.screenshot({path:join(out,channel+'-'+name+'.png'),fullPage:true})
    }
    const set=async(share,rate)=>{
      await click('#share [data-id="'+share+'"]')
      if(share!==0)await click('#rate [data-id="'+rate+'"]')
    }
    const review=async(w,h,label)=>{
      const ok=await p.evaluate(()=>{
        const ctrls=[...document.querySelectorAll('button,select,summary,input')]
        return {height:document.documentElement.scrollHeight,over:document.documentElement.scrollWidth-innerWidth,
          hit:Math.min(...ctrls.map(e=>e.getBoundingClientRect().height)),
          extra:ctrls.filter(e=>e.tagName!=='SELECT'&&e.scrollWidth-e.clientWidth>1).map(e=>e.textContent.slice(0,30)),
          chart:document.querySelector('#line').width,header:document.querySelector('.hero').getBoundingClientRect().height,submit:document.querySelector('#submit').getBoundingClientRect().bottom+scrollY}
      })
      report.views.push({w,h,label,...ok})
      if(w>=1280&&label==='start')assert.ok(ok.submit<h,JSON.stringify(report.views.at(-1)))
      assert.ok(ok.over===0&&ok.hit>=40&&ok.extra.length===0&&ok.chart>=220,JSON.stringify(report.views.at(-1)))
    }
    for(const [w,h] of [[1536,864],[1366,768],[1280,720],[1024,768],[851,664],[760,632],[568,320],[390,844],[320,568]]){
      await p.setViewportSize({width:w,height:h})
      await click('#reset')
      await wait()
      assert.equal(await loc('#delta').innerText(),'多 163 万')
      if([1280,390,320].includes(w))await shot('start-'+w)
      await review(w,h,'start')
      await click('#turning')
      assert.equal(await loc('#current').innerText(),'47')
      assert.match(await loc('#delta').innerText(),/^少/)
      await set(10,30)
      await click('[data-week="200"]')
      assert.equal(await loc('#balance').innerText(),'10,091 万')
      assert.equal(await loc('#received').innerText(),'1,151.04 万')
      await click('#submit')
      assert.match(await loc('#message').innerText(),/还差/)
      if([1280,320].includes(w))await shot('miss-'+w)
      await review(w,h,'miss')
      await set(0)
      assert.equal(await loc('#rate button:disabled').count(),3)
      assert.equal(await loc('#delta').innerText(),'持平')
      assert.equal(await loc('#turning').isDisabled(),true)
      await click('summary')
      await review(w,h,'notes')
      await click('summary')
    }
    await p.setViewportSize({width:1366,height:768})
    await click('#reset')
    await loc('#week').press('Home')
    assert.ok(await loc('#previous').isDisabled())
    assert.equal(await loc('#delta').innerText(),'少 46 万')
    await loc('#week').press('ArrowRight')
    await click('#next')
    assert.equal(await loc('#current').innerText(),'22')
    assert.equal(await loc('#delta').innerText(),'多 283 万')
    await click('#previous')
    assert.equal(await loc('#current').innerText(),'21')
    await click('#span')
    await loc('#week').press('End')
    assert.ok(await loc('#next').isDisabled())
    assert.equal(await loc('#delta').innerText(),'少 1,845 万')
    await shot('full-1366')
    await click('#span')
    assert.equal(await loc('#current').innerText(),'60')
    const canvas=await loc('#line').boundingBox()
    await p.mouse.move(canvas.x+12,canvas.y+50)
    await p.mouse.down()
    await p.mouse.move(canvas.x+(canvas.width+39)/2,canvas.y+43,{steps:8})
    await p.mouse.up()
    assert.equal(await loc('#current').innerText(),'40')
    for(const [i,[share,rate]] of [[10,0],[18,15],[25,0],[0,0]].entries()){
      if(i>0)await click('#submit')
      await set(share,rate)
      await click('#watch')
      await click('#submit')
      const msg=await loc('#message').innerText()
      assert.match(msg,/达成|四项都完成/)
      assert.equal(await loc('#score').innerText(),(i+1)+' / 4')
      report.tasks.push({share,rate,msg})
    }
    await click('#submit')
    await loc('#case').selectOption('1')
    assert.equal(await loc('#current').innerText(),'40')
    assert.equal(await loc('#score').innerText(),'4 / 4')
    for(const route of evidence.paths){
      await set(route.share,route.rate)
      await click('[data-week="200"]')
      const actual=await p.evaluate(()=>{
        const days=[],field=document.getElementById('week')
        for(let n=20;n<=200;n++){
          field.value=String(n)
          field.dispatchEvent(new Event('input',{bubbles:true}))
          days.push(['current','own','balance','received','raised','audit','filing','distributed','delta'].map(k=>document.getElementById(k).textContent))
        }
        return days
      })
      assert.equal(actual.length,181)
      const f=v=>v.toLocaleString('zh-CN',{maximumFractionDigits:2})
      for(const [i,r] of route.rows.entries()){
        const gain=r.cash-evidence.paths[0].rows[i].cash
        const extra=gain?(gain>0?'多 ':'少 ')+f(Math.abs(gain))+' 万':'持平'
        assert.deepEqual(actual[i],[String(i+20),r.own+'%',f(r.cash)+' 万',f(r.paid)+' 万',f(r.raised),f(r.audit),f(r.filing),f(r.dividends),extra])
        report.rows++
      }
    }
    assert.equal(report.rows,1810)
    await p.reload()
    assert.equal(await loc('#score').innerText(),'0 / 4')
    assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0])
    assert.deepEqual([...requests],[uri.href])
    assert.deepEqual(issues,[])
    await writeFile(join(out,channel+'-report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
    console.log(channel,b.version(),'PASS',report.views.length,'layouts,',report.tasks.length,'tasks,',report.rows,'results, offline')
  }finally{await b.close()}
}
