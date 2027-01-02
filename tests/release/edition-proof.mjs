// An isolated, fully owned collection. Only the ordinary import, edition
// switch, thumbnail listing, lightbox, keyboard and export controls are used.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
import {browserTarget,observePage} from '../../scripts/browser-target.mjs'
import {fresh,serialize,parseLibrary} from '../../src/storage.ts'
import {artKey} from '../../src/portrait.ts'
import {catalogue,validDress,wallet,dressName} from '../../src/wardrobe.ts'
import {profiles} from '../../src/model.ts'
import {version} from '../../src/release.ts'

const sha=data=>createHash('sha256').update(data).digest('hex')
const src=browserTarget(process.argv[2]),offline=src.protocol==='file:'
const channel=process.env.BROWSER||'chrome'
const proof=process.env.PROOF_DIR
const root=new URL('../../releases/'+version+'/',import.meta.url)
const manifest=JSON.parse(await readFile(new URL('manifest.json',root),'utf8'))
const bytes=await readFile(new URL('asset-register.json',root))
assert.equal(sha(bytes),manifest.files['asset-register.json'].sha256)
assert.equal(manifest.version,version)
if(offline)assert.equal(sha(await readFile(src)),manifest.files['心动阈值.html'].sha256)
const expected=new Map(JSON.parse(bytes).assets.map(r=>[r.runtime,r.output.sha256]))
const browser=await chromium.launch({channel,headless:true})
const p=await browser.newPage({offline,acceptDownloads:true,reducedMotion:'reduce',locale:'zh-CN',viewport:{width:1280,height:720}})
const {issues,requests}=observePage(p,src)
const at=s=>p.locator(s)
const b=name=>p.getByRole('button',{name,exact:true})
const tap=name=>b(name).click()
p.setDefaultTimeout(12000)
p.setDefaultNavigationTimeout(80000)
const library=fresh()
library.settings.edition='family'
library.settings.reduce=true
library.settings.muted=true
library.closet={credited:{'42':10000},special:{},paid:catalogue.filter(c=>c.cost>0).map(c=>c.id),favorites:[]}
const expectedPaid=library.closet.paid
const cost=wallet(library).balance
const backup=serialize(library)
assert.equal(expectedPaid.length,94)
assert.ok(parseLibrary(backup))
const report={version,channel,browser:browser.version(),offline,ledger:sha(bytes),paid:expectedPaid.length,balance:cost,steps:[]}
const unique=new Set()
async function check(img,name,photo=false){
 const path=(photo?'art/':'proofs/')+name+'.webp'
 const actual=await img.evaluate(async (el,{path,photo})=>{
  await el.decode()
  const current=el.currentSrc
  const local=window.siliconMedia?.[path]??new URL(path,document.baseURI).href
  const r=el.getBoundingClientRect()
  if(current!==local||el.naturalWidth<(photo?1500:384)||!r.width||!r.height)return ''
  const buffer=await (await fetch(current)).arrayBuffer()
  const hash=await crypto.subtle.digest('SHA-256',buffer)
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('')
 },{path,photo})
 assert.equal(actual,expected.get(path),path)
 unique.add(path)
}
async function turn(edition){
 const family=edition==='family'
 const n=family?92:124
 await tap(family?'全年龄版':'原版')
 await at('main[data-edition="'+edition+'"]').waitFor()
 await tap('全员图鉴')
 const index=at('.dress-index')
 const titles=index.locator('.index-grid button')
 const styles=catalogue.filter(c=>validDress(c.p,c.m,edition))
 assert.equal(styles.length,n)
 assert.equal(await titles.count(),n)
 assert.ok((await index.locator('header small').first().innerText()).includes(n+' / '+n))
 const active=await titles.evaluateAll(entries=>entries.findIndex(b=>b.getAttribute('aria-current')==='true'))
 assert.ok(active>=0)
 const step={edition,thumbnails:0,prints:0,first:active}
 const caption=c=>profiles[c.p].name+' · '+dressName(c.p,c.m)
 for(const [i,c] of styles.entries()){
  const tile=titles.nth(i)
  assert.equal(await tile.getAttribute('aria-label'),caption(c))
  await tile.scrollIntoViewIfNeeded()
  await check(tile.locator('img'),artKey(c.id,edition))
  step.thumbnails++
 }
 await tap('欣赏已拥有的立绘')
 const image=at('.closet-full img')
 await image.waitFor()
 for(let i=0;i<=n;i++){
  const c=styles[(active+i)%n]
  await p.getByAltText(caption(c),{exact:true}).and(image).waitFor()
  await check(image,artKey(c.id,edition),true)
  if(i===n)break
  step.prints++
  await p.keyboard.press('ArrowRight')
 }
 step.wrapped=true
 await tap('返回全员图鉴')
 await tap('退出图鉴')
 assert.deepEqual(issues,[])
 report.steps.push(step)
 console.log(edition,n,'proofs, full images and wrap checked')
}
try{
 await p.goto(src.href)
 assert.equal(await at('.edition-link small').textContent(),version)
 await tap('读取存档')
 await at('input[type=file]').setInputFiles({name:'测试用衣橱.json',mimeType:'application/json',buffer:Buffer.from(backup)})
 await tap('确认导入')
 await tap('角色衣橱')
 await turn('family')
 await turn('original')
 await turn('family')
 await tap('关闭')
 await p.reload()
 await tap('读取存档')
 const [download]=await Promise.all([p.waitForEvent('download'),tap('导出备份')])
 const after=parseLibrary(await readFile(await download.path(),'utf8'))
 assert.equal(after.settings.edition,'family')
 assert.deepEqual(after.closet.paid,expectedPaid)
 assert.equal(wallet(after).balance,cost)
 assert.equal(unique.size,432)
 assert.deepEqual(issues,[])
 if(offline)assert.deepEqual([...requests],[src.href])
 report.files=unique.size
 report.reloaded=true
 if(proof){
  await mkdir(proof,{recursive:true})
  await writeFile(join(proof,'prints-'+channel+'-'+(offline?'file':'web')+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
 }
 console.log(channel,offline?'offline':'web',version,'PASS',unique.size,'distinct files, ledger intact')
}finally{await browser.close()}
