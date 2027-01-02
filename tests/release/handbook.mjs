// Offline field guide. Only aggregate examples and existing captures go in the file.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {version} from '../../src/release.ts'
import {projectAccounts,schedule} from '../../src/engine.ts'
import {scheduledLots} from '../../src/settlement.ts'
import {buildingWindow} from '../../src/coastWindow.ts'
import {pageAt} from '../../src/daybook.ts'
import {compareResponse} from '../../src/marketChoices.ts'
import {companyCase} from '../companyCase.ts'
import {apply,tune,buildTeam,advance,posted,respond} from './stock.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const week9=companyCase('plain',9)
const lots=[['produce','trim'],['trim','produce']].map(ids=>{
  const g=ids.reduce((g,id)=>schedule(g,{id}),week9)
  const [lot]=scheduledLots(g,g.plan),end=projectAccounts(g)
  return {...lot,ship:end.shipped-g.shipped,endRate:end.yield}
})
assert.deepEqual(lots.map(l=>[l.input,l.rate,l.good,l.ship,l.endRate]),[[60,80,48,48,98],[60,96,57,57,98]])
const window23=buildingWindow(companyCase('plain',23))
const site={cost:window23.cash,units:window23.parts,now:window23.now.clips,later:window23.later.clips}
assert.deepEqual(site,{cost:10,units:10,now:20,later:18})

function offers(seed){
  const g3=buildTeam(seed)
  const rows=[]
  for(const price of [5,8]){
    const g4=apply(advance(price===8?tune(g3,{price}):g3),{kind:'supply',id:'mint',deal:'local'})
    for(const pace of [0,6,7]){
      const state=price===5&&pace===7?g4:tune(g4,{price:5,pace})
      let g5=advance(state)
      const page=pageAt(g5)
      if(page?.field)g5=respond(g5,page.id==='reference-die'?1:0)
      const prev=g5.growth.history.at(-1).lines[0]
      const change=compareResponse(g5,prev)
      assert.equal(change.recipe.policy,'demand')
      const next=apply(g5,{kind:'batch',updates:[{id:'mint',recipe:change.recipe}]})
      for(const use of [false,true]){
        const g6=advance(use?next:g5)
        const [third,fourth,fifth]=[3,4,5].map(week=>{
          const [,made,sold,stock,direct,fine]=posted(g6,week)
          return {made,sold,stock,direct,fine}
        })
        const project=g6.growth.history.find(r=>r.week===5).lines.find(r=>r.id==='mint')
        assert.equal(project.planning??0,Number(use))
        assert.equal(next.cash,g5.cash,'The fee is due on production, never on editing')
        assert.equal(third.stock+fourth.made-fourth.sold,fourth.stock)
        assert.equal(fourth.stock+fifth.made-fifth.sold,fifth.stock)
        rows.push({price,pace,use,third,fourth,fifth,cash:g6.cash})
      }
    }
  }
  return rows
}
const orders=offers(46623)
assert.equal(orders.length,12)
assert.equal(orders.find(o=>o.price===8&&o.pace===6&&o.use).cash,220)
assert.equal(orders.find(o=>o.price===5&&o.pace===0&&!o.use).cash,136)
for(let id=1;id<64;id++)assert.deepEqual(offers(46623+id),orders)
const facts={version,orders,lots,site}
const target=process.argv[2]||join(root,'releases',version,'随行经营手册.html')
let html=await readFile(new URL('handbook.html',import.meta.url),'utf8')
html=html.replace('@@DATA@@',JSON.stringify(facts)).replaceAll('@@VERSION@@',version)
const captures={}
for(const [,name] of html.matchAll(/@@图\[([^\]]+)\]@@/g)){
  if(captures[name])continue
  assert.match(name,/^[\u4e00-\u9fff\d]+$/)
  const b=await readFile(join(root,'design',version,name+'.png'))
  assert.equal(b.readUInt32BE(0),0x89504e47)
  captures[name]=sha(b)
  html=html.replaceAll('@@图['+name+']@@','data:image/png;base64,'+b.toString('base64'))
}
assert.ok(!html.includes('@@'))
assert.equal(Object.keys(captures).length,new Set(Object.values(captures)).size)
await mkdir(dirname(target),{recursive:true})
try{await writeFile(target,html,{flag:'wx'})}
catch(e){if(e.code!=='EEXIST')throw e}
assert.ok((await readFile(target,'utf8'))===html,'Existing guide differs. Choose another path.')
console.log(version,'64 seeds x 12 plans, 2 lots, 2 station dates,',Object.keys(captures).length,'captures,',Buffer.byteLength(html),'bytes SHA256',sha(html))
if(process.env.PROOF_DIR){
  await mkdir(process.env.PROOF_DIR,{recursive:true})
  await writeFile(join(process.env.PROOF_DIR,'guide.json'),JSON.stringify({sha256:sha(html),captures,...facts},null,2)+'\n',{flag:'wx'})
}
