import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {colleagues,leads} from '../src/model.ts'
import type {Identity} from '../src/model.ts'
import {start} from '../src/engine.ts'
import {byNote,vignettes} from '../src/breakroom.ts'
import {supperCoda,supperScript} from '../src/supper.ts'
import {costumeCast,lookKey,lookTitle,noteLook,sceneLook} from '../src/storyLooks.ts'

const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
test('剧情衣装 · 两版各二十套独立立绘，每张都由对应员工的原始图集输出',()=>{
  const rows=JSON.parse(readFileSync('design/costumes.json','utf8'))
  assert.equal(rows.length,40)
  const seen=new Set<string>()
  assert.deepEqual(costumeCast,[...leads,...colleagues])
  for(const id of costumeCast){
    const source='art-source/costumes/'+id+'.png'
    const input=hash(source)
    const titles=new Set<string>()
    for(const edition of ['family','original'] as const)for(const part of [0,1] as const){
      const key=lookKey(id,part,edition)
      const e=rows.find((r:{id:string})=>r.id===key)
      assert.deepEqual([e.person,e.edition,e.part,e.source,e.sha256],[id,edition,part,source,input])
      assert.deepEqual(e.rect,{left:part*512+8,top:edition==='family'?8:776,width:496,height:752})
      const fingerprint=hash('public/costumes/'+key+'.webp')
      assert.equal(fingerprint,e.outputSha256)
      assert.ok(!seen.has(fingerprint))
      seen.add(fingerprint)
      titles.add(lookTitle(id,part,edition))
    }
    assert.equal(titles.size,4)
  }
})
test('散场以后 · 同一场的旁白、选项、回话、历史记录与尾声都穿同一套',()=>{
  for(const id of leads){
    const meal={id,week:3,part:0 as const},film={id,week:5,part:1 as const}
    const g={...start(false,42),partner:id,suppers:[meal,film],flags:['late-table-'+id+'-0-0','late-table-'+id+'-1-0']}
    const before=structuredClone(g)
    for(const row of g.suppers){
      const beats=supperScript(g,row)
      const replies=beats.flatMap(b=>b.options?.flatMap(o=>o.answer??[])??[])
      assert.ok(replies.length)
      for(const b of [...beats,...replies]){
        assert.equal(sceneLook(g,b),row)
        assert.equal(sceneLook({...g,suppers:undefined},b),undefined)
        assert.equal(sceneLook(g,{...b,place:'别处'}),undefined)
        assert.equal(sceneLook(g,{...b,art:'office'}),undefined)
      }
    }
    assert.equal(sceneLook(g,supperCoda(g)[0]),film)
    assert.deepEqual(g,before)
  }
})
test('工作手记 · 只有指定场景换装，四位同事均有内勤与外出或夜班',()=>{
  const found=new Map<Identity,Set<number>>()
  const pages=vignettes.filter(n=>noteLook(n))
  assert.equal(pages.length,19)
  for(const note of pages){
    const {id,part}=noteLook(note)!
    assert.equal(note.by,id)
    const set=found.get(id)??new Set<number>()
    set.add(part)
    found.set(id,set)
  }
  for(const id of colleagues)assert.equal(found.get(id)?.size,2,id)
  assert.deepEqual(noteLook(byNote.get('quay-blue')!),{id:'su',part:1})
  assert.deepEqual(noteLook(byNote.get('late-return-meal')!),{id:'shen',part:0})
  assert.equal(noteLook({id:'quay-blue',by:'cheng'}),undefined)
  assert.equal(noteLook({id:'other',by:'su'}),undefined)
})
