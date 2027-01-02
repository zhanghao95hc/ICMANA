// Build a self-contained capital planning exercise using the game's own weekly closes.
// The reports are optional cross-checks. They never supply missing values to the engine.
import {dirname,join} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {companyCase} from '../companyCase.ts'
import {read} from '../play.ts'
import {boardQuote} from '../../src/board.ts'
import {propose} from '../../src/advisor.ts'
import {sail} from '../../src/voyage.ts'
import {playWeek,nextWeek} from '../../src/engine.ts'
import {continueCompany,runCompanyWeek} from '../../src/industry.ts'
import {closingStory} from '../../src/companyPortrait.ts'
import {chooseTarget} from '../../src/mandates.ts'
import {funds,turn} from '../../src/venture.ts'
import {ownership,floats,auditFee} from '../../src/capital.ts'
import {isGame} from '../../src/storage.ts'
import {version} from '../../src/release.ts'

const project=fileURLToPath(new URL('../../',import.meta.url))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const start=companyCase('public',20)
const opening=JSON.stringify(start)
const file=process.argv[2]||join(project,'releases',version,'挂牌之后.html')
const out=process.env.PROOF_DIR
const recordings=process.env.MATCHED_REPORTS
const load=async path=>JSON.parse(await readFile(path,'utf8'))
const end=200
const cmd=(g,d)=>{
  const q=boardQuote(g,d)
  assert.equal(q.reason,'',d.kind+' W'+turn(g))
  return q.next
}

function scenario(share,rate){
  const rows=[]
  let g=structuredClone(start)
  let raised=0,audit=0,filing=0
  for(let w=20;w<=end;w++){
    assert.equal(turn(g),w)
    if(share){
      if(w===20){
        g=cmd(g,{kind:'audit'})
        audit=auditFee
        assert.equal(start.cash-g.cash,audit)
      }
      if(w===22){
        const cash=funds(g)
        g=cmd(g,{kind:'ipo',share})
        raised=funds(g)-cash
      }
      if(w===23&&rate)g=cmd(g,{kind:'payout',rate})
    }
    if(w>=23&&w<=25){
      const id=['pier','reed','pan'][w-23]
      g=sail(g,{kind:'reserve',value:w===25?0:30})
      g=sail(g,{kind:'erect',id})
      assert.equal(g.isles.stations.length,w-22)
    }
    if(w<=32){
      const report=read(playWeek({...g,plan:propose(g).plan}))
      assert.equal(report.phase,'report')
      g=read(nextWeek(report))
      if(w===32){
        assert.equal(closingStory(g).passed,3)
        g=continueCompany(g)
      }
    }else{
      if((w-33)%4===0)g=chooseTarget(g,(w-33)%8?'care':share?'listed':'floor')
      g=runCompanyWeek(g)
    }
    assert.ok(isGame(g),'invalid save at W'+w)
    const b=g.growth,l=b.capital.listing
    const r=b.history.at(-1)
    assert.equal(r.week,w)
    filing+=r.filing
    assert.equal(r.dividend,w<23?0:Math.floor(Math.max(0,r.net)*rate/100))
    rows.push({week:w,cash:funds(g),raised,audit,filing,own:ownership(b.capital),dividends:l?.dividends??0,
      paid:l?.founderPaid??0,price:l?.quote??0,wins:l?.wins??0,reviews:l?.reviews??0,
      net:r.net,receipts:r.receipts,payment:r.dividend})
  }
  assert.equal(JSON.stringify(start),opening)
  return {share,rate,rows}
}
const reference=scenario(0,0)
const paths=[reference,...floats.flatMap(share=>[0,15,30].map(rate=>scenario(share,rate)))]
for(const path of paths){
  for(const [i,r] of path.rows.entries()){
    const a=reference.rows[i]
    assert.equal(r.receipts,a.receipts)
    assert.equal(r.cash-a.cash,r.raised-r.audit-r.filing-r.dividends)
  }
}
const prior=paths.find(p=>p.share===18&&p.rate===15)
const cases=[
  {name:'第一家厂',week:32,own:75,cash:30,paid:0},
  {name:'创始团队的约定',week:40,own:68,cash:75,paid:40},
  {name:'留出扩租款',week:60,own:60,cash:100,paid:0},
  {name:'停在这一层',week:200,own:80,cash:0,paid:0}
]
for(const task of cases){
  const best=paths.filter(p=>{
    const r=p.rows[task.week-20]
    return r.own>=task.own&&r.paid>=task.paid&&r.cash-reference.rows[task.week-20].cash>=task.cash
  })
  assert.equal(best.length,1,task.name)
}
const comparisons=[]
if(recordings){
  const pairs=await load(join(recordings,'comparison.json'))
  const main=await load(join(project,'releases',version,'manifest.json'))
  const hash=main.files['心动阈值.html'].sha256
  assert.equal(pairs.sha256,hash)
  assert.equal(pairs.version,version)
  assert.equal(pairs.until,end)
  const opening=await load(join(recordings,'chrome-opening','summary.json'))
  assert.match(pairs.seedFileSha256,/^[a-f0-9]{64}$/)
  assert.equal(pairs.seedFileSha256,opening.seedFileSha256)
  assert.ok(opening.sha256===hash&&opening.version===version&&opening.kind==='opening'&&opening.network===0)
  assert.deepEqual(opening.slots,[1,20])
  assert.equal(opening.points.at(-1).cash,start.cash)
  assert.equal(pairs.comparisons.length,2)
  const used=new Set()
  for(const run of pairs.comparisons){
    assert.ok(['chrome','msedge'].includes(run.channel)&&!used.has(run.channel))
    used.add(run.channel)
    assert.equal(run.timeline.length,end-19)
    assert.equal(run.extra,prior.rows.at(-1).raised)
    assert.equal(run.audit,auditFee)
    assert.equal(run.filing,prior.rows.at(-1).filing)
    assert.equal(run.dividends,prior.rows.at(-1).dividends)
    assert.equal(run.delta,prior.rows.at(-1).cash-reference.rows.at(-1).cash)
    assert.equal(run.firstDeficit,prior.rows.find((r,i)=>r.week>22&&r.cash<reference.rows[i].cash).week)
    for(const [kind,path] of [['held',reference],['listed',prior]]){
      const log=await load(join(recordings,run.channel+'-'+kind,'summary.json'))
      assert.equal(log.seedFileSha256,pairs.seedFileSha256)
      assert.ok(log.restored&&log.network===0&&log.until===end&&log.version===version)
      assert.ok(log.sha256===hash&&log.channel===run.channel&&kind===log.kind)
      assert.equal(log.rows.length,end-19)
      assert.deepEqual(log.slots,[1,20,23,33,101,201])
      assert.equal(log.targets.length,42)
      for(const [i,t] of log.targets.entries()){
        assert.equal(t.week,36+4*i)
        assert.ok(t.top>=0&&t.remaining>=0&&t.scroll===0)
        assert.ok(t.heading.startsWith('第 '+t.week+' 周回信 · '))
      }
      assert.equal(log.handover.passed,3)
      assert.equal(log.handover.stations,3)
      assert.equal(log.handover.team,13)
      assert.equal(log.record,kind==='listed'?'敲钟以后':'扩编的那一年')
      assert.equal(log.founderPaid??0,path.rows.at(-1).paid)
      assert.deepEqual(log.points.slice(0,2).map(p=>p.cash),[start.cash,start.cash-(kind==='listed'?auditFee:0)])
      for(const [i,r] of path.rows.entries()){
        const actual=log.rows[i]
        for(const k of ['week','receipts','net','price'])assert.equal(actual[k],r[k],k+' W'+r.week)
        assert.equal(actual.dividend,r.payment)
        assert.equal(actual.net,actual.receipts-actual.direct-actual.wages-actual.rent-actual.filing)
        const prev=path.rows[i-1]
        for(const k of ['raised','filing'])assert.equal(actual[k],r[k]-(prev?.[k]??0))
        assert.equal(actual.investment,r.audit-(prev?.audit??0))
        assert.equal(run.timeline[i].week,r.week)
        assert.equal(run.timeline[i].extraCash,prior.rows[i].cash-reference.rows[i].cash)
      }
      const points=log.points.filter(item=>item.week>=23)
      assert.deepEqual(points.map(p=>p.week),[23,33,41,49,57,65,73,81,89,97,101,105,113,121,129,137,145,153,161,169,177,185,193,201])
      for(const p of points){
        const r=path.rows[p.week-21]
        assert.equal(p.cash,r.cash)
        assert.equal(p.share,r.own)
        assert.equal(p.dividends,r.dividends)
        assert.equal(p.reviews,r.reviews)
        assert.equal(p.wins,r.wins)
      }
      comparisons.push({channel:run.channel,kind,weeks:log.rows.length,balances:points.length})
    }
  }
}
const facts={version,cases,initial:start.cash,paths}
const template=await readFile(new URL('finance-case.html',import.meta.url),'utf8')
const art=await readFile(join(project,'public/art/roadshow.webp'))
const html=template.replace('@@DATA@@',JSON.stringify(facts)).replace('@@COVER@@','data:image/webp;base64,'+art.toString('base64')).replaceAll('@@VERSION@@',version)
assert.ok(!html.includes('@@'))
await mkdir(dirname(file),{recursive:true})
try{await writeFile(file,html,{flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e}
assert.equal(sha(await readFile(file)),sha(html),'Existing copy differs. Choose a new path.')
if(out){
  await mkdir(out,{recursive:true})
  await writeFile(join(out,'finance.json'),JSON.stringify({sha256:sha(html),coverSha256:sha(art),comparisons,...facts},null,2)+'\n',{flag:'wx'})
}
console.log(version,paths.length,'plans x',end-19,'weeks,',comparisons.length,'browser cross-checks,',Buffer.byteLength(html),'bytes SHA256',sha(html))
