// One browser × one target. Keep results and captures for each run in a new directory.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createReadStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {mkdir,mkdtemp,writeFile,access} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {browserTarget} from '../../scripts/browser-target.mjs'
import history from './history.json' with {type:'json'}
import {version} from '../../src/release.ts'

const channel=process.env.BROWSER||'chrome'
assert.ok(['chrome','msedge'].includes(channel))
const argv=process.argv.slice(2)
const current=argv.includes('--current')
const legacy=argv.includes('--history-only')
assert.ok(!(legacy&&current),'Select either --current or --history-only')
const extra=argv.filter(s=>!['--current','--history-only'].includes(s))
assert.ok(extra.length<=1&&!extra[0]?.startsWith('--'),'Supply one local HTML or preview URL')
const target=browserTarget(extra[0])
const root=fileURLToPath(new URL('../../',import.meta.url))
const address=target.protocol==='file:'?fileURLToPath(target):target.href
if(target.protocol==='file:')await access(address)
const family=target.protocol==='file:'?'file':'web'
// Pin what was actually served, not just the source revision in this process.
// Do not store paths, query strings, player data or page bodies in the log.
async function fingerprint(url){
  if(url.protocol==='file:'){
    const hash=createHash('sha256')
    for await(const chunk of createReadStream(fileURLToPath(url)))hash.update(chunk)
    return {offline:hash.digest('hex')}
  }
  async function load(address){
    assert.equal(address.origin,url.origin)
    const response=await fetch(address,{redirect:'error',signal:AbortSignal.timeout(15000)})
    assert.equal(response.status,200)
    return Buffer.from(await response.arrayBuffer())
  }
  const bytes=await load(url)
  const hash=data=>createHash('sha256').update(data).digest('hex')
  const html=bytes.toString('utf8')
  const result={document:hash(bytes)}
  const js=html.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/)
  const css=html.match(/<link rel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/)
  for(const [kind,item] of [['script',js],['styles',css]]){
    if(item)result[kind]=hash(await load(new URL(item[1],url)))
  }
  return result
}
const base=resolve(process.env.PROOF_DIR||'output/playwright')
const folder=resolve(process.env.HISTORY_DIR||'releases/复建资料/历史测试')
if(!current){
  for(const {file} of history.rows){
    try{await access(join(folder,file))}
    catch{throw Error('Missing historical test fixtures. See design/发行与复建.md or select --current for current-build checks only.')}
  }
}
await mkdir(base,{recursive:true})
const run=await mkdtemp(join(base,version+'-'+channel+'-'+family+'-'))
const ui=(script,...args)=>['--experimental-strip-types',script,...args,address]
const test=(name,...args)=>ui('scripts/'+name+'.mjs',...args)
const play=(...args)=>['scripts/playtest.mjs',...args,address]
const archive=label=>[...ui('tests/release/legacy.mjs',label),folder]
const tasks={
  wayfinding:ui('tests/release/wayfinding.mjs'),
  founders:ui('tests/release/founders.mjs'),
  concurrent:ui('tests/release/concurrent.mjs'),order:ui('tests/release/order.mjs'),
  background:ui('tests/release/background.mjs'),readback:ui('tests/release/readback.mjs'),port:test('harbor-ui'),compact:ui('tests/release/compact.mjs'),cash:test('cash-ui'),routes:test('relationships'),
  trial:play('--campaign','--trial'),trialOuter:play('--campaign','--trial','--outer'),
  desk:test('workbench-ui'),friday:test('friday-ui'),letter:test('letter-ui'),story:play('--campaign'),
  migration:archive('3.11.0'),quota:archive('quota'),from310:archive('3.10.0'),from39:archive('3.9.0'),
  stress:test('save-ui','--stress'),save:test('save-ui'),basic:play(),ui:test('visual-check'),
  wardrobe:test('wardrobe-ui'),foundry:play('--foundry'),office:test('office-ui'),company:play('--company'),
  outer:play('--campaign','--outer'),lights:play('--campaign','--lights'),night:test('night-ui'),
  lean:play('--campaign','--lean')
}
const historical=new Set(['migration','from310','from39'])
const chosen=Object.entries(tasks).filter(([k])=>legacy?historical.has(k)||k==='quota':!current||!historical.has(k))
assert.equal(chosen.length,legacy?4:current?29:32)
console.log('Evidence',run)
const files=await fingerprint(target)
const checks=[]
async function save(completed=false){
  const record={version,channel,family,files,completed,expected:chosen.length,checks}
  await writeFile(join(run,'summary.json'),JSON.stringify(record,null,2)+'\n')
}
for(const [name,args] of chosen){
  const dir=join(run,name)
  await mkdir(dir)
  const started=performance.now()
  const job=spawnSync(process.execPath,args,{
    cwd:root,env:{...process.env,BROWSER:channel,PROOF_DIR:dir},encoding:'utf8',windowsHide:true,
    timeout:15*60*1000,maxBuffer:4*1024*1024
  })
  const output=[job.stdout,job.stderr,job.error?.message].filter(Boolean).join('\n')
  await writeFile(join(dir,'test.log'),output,'utf8')
  const item={name,ok:job.status===0,seconds:Math.round((performance.now()-started)/1000)}
  checks.push(item)
  await save()
  console.log(channel,family,name,item.ok?'PASS':'FAILED',item.seconds+'s')
  if(!item.ok)console.error(output.slice(-520))
}
assert.deepEqual(await fingerprint(target),files,'The build changed while testing')
await save(true)
if(checks.some(c=>!c.ok))process.exitCode=1
