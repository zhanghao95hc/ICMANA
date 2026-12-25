import {test} from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,remember} from '../src/engine.ts'
import {has,leads,emptyAlbum} from '../src/model.ts'
import type {Lead,Game} from '../src/model.ts'
import {duetLock,meetTonight,besidePartner,progressOf,duetRecord,personal} from '../src/duet.ts'
import {spendNight} from '../src/afterHours.ts'
import {nightTaken,upcoming} from '../src/lantern.ts'
import {currentFloor,storage,condition,fitOut,nextId,refit,layoutProblem,shape} from '../src/workplace.ts'
import {tokens} from '../src/tokens.ts'
import {read,build,desk,meet,post,week} from './play.ts'
import {fresh,isGame,parseLibrary,serialize} from '../src/storage.ts'

function startWith(p:Lead){
  let g=build(read(start()),'studio')
  if(p==='chi'||p==='tao')g=post(g,p)
  g=week(g,'consult',meet(p))
  if(p==='chi'||p==='tao')g=desk(g,{kind:'note',id:p})
  g=desk(g,{kind:'media',id:'release',face:p})
  g=week(g,'consult','outing')
  g=week(g,'consult','outing')
  g=week(g,'consult',meet(p))
  g=desk(g,{kind:'holiday',id:p})
  for(let i=0;i<3;i++)g=week(g,'consult','outing')
  const friends=week(g,meet(p),'rest',{friend:true})
  assert.equal(meetTonight(friends),friends)
  g=week(g,meet(p),'rest')
  assert.equal(g.partner,p)
  assert.equal(meetTonight(g),g)
  g=week(g,meet(p),'consult')
  assert.equal(g.meetings[p],4)
  assert.equal(duetLock(g),'第 13 周开放')
  while(g.week<13)g=week(g,'consult','rest')
  return g
}
function display(g:Game,p:Lead){
  const f=currentFloor(g.company)
  const {w,h}=shape(g.company,'bay')
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){
    const arranged=refit(f,{x,y,id:nextId(f),dir:0,kind:tokens[p].key})
    if(layoutProblem(g.company,'bay',arranged))continue
    const n=fitOut(g,arranged)
    if(!besidePartner(n,p))continue
    assert.equal(n.cash,g.cash)
    assert.ok(condition(n.company,p).reasons.some(r=>r.name==='亲手完成'&&r.impact===9))
    assert.ok(isGame(n))
    return n
  }
  throw Error('no display position for '+p)
}
test('three evenings with each partner survive all 48 answer paths and nearby gifts',()=>{
  let album=emptyAlbum()
  assert.equal(new Set(Object.values(tokens).map(t=>t.key)).size,6)
  for(const p of leads){
    const opening=startWith(p)
    const signatures=new Set()
    for(let route=0;route<8;route++){
      let g=opening
      for(let i=0;i<3;i++){
        const pick=(route>>i)&1
        assert.equal(duetLock(g),'')
        const away=spendNight(g,p,'after')
        assert.equal(meetTonight(away),away)
        const planned=read(away)
        assert.equal(meetTonight(planned),planned)
        const base=structuredClone(g)
        let n=meetTonight(g)
        assert.deepEqual(g,base)
        assert.equal(n.phase,'read')
        assert.equal(n.company.spent,g.company.spent)
        assert.deepEqual(n.plan,g.plan)
        assert.equal(n.cash,g.cash)
        assert.equal(nightTaken(n)?.id,p)
        assert.equal(nightTaken(n)?.kind,'duet')
        if(i){
          const last=progressOf(g,p)[i-1]
          assert.ok(n.script.some(f=>f.text===last?.[2]))
        }
        if(i===2)assert.ok(n.script.some(f=>f.text===(route%2?personal[p].near:personal[p].away)))
        if(route===0){
          while(n.phase==='read'){
            const backup=serialize({...fresh(),auto:{at:1,game:n}})
            const parsed=parseLibrary(backup)!
            assert.ok(parsed)
            assert.equal(serialize(parsed),backup)
            const k=parsed.auto!.game
            n=advance(k,k.script[0].options?pick:undefined)
          }
        }else n=read(n,{pick})
        assert.ok(isGame(n))
        assert.equal(progressOf(n,p)[i],personal[p].stages[i].answers[pick])
        assert.equal(meetTonight(n),n)
        assert.equal(upcoming(n).length,0)
        assert.equal(spendNight(n,'shen','after'),n)
        if(i===1){
          for(const t of ['bay','river'] as const)assert.equal(storage(currentFloor(n.company,t),tokens[p].key),1)
          if(route%2)n=display(n,p)
        }
        g=i===2?n:week(n,'consult','rest')
      }
      assert.equal(duetLock(g),'计划已完成')
      assert.ok(has(g,'duet-'+p+'-2-'+(route>>2)))
      album=remember(album,g)
      const log=duetRecord(g,p)
      assert.deepEqual(album.books?.[p],log)
      signatures.add(JSON.stringify(log))
      assert.equal(isGame({...g,duet:undefined}),false)
      assert.equal(isGame({...g,duet:{id:p,weeks:[13,13,15]}}),false)
      assert.equal(isGame({...g,flags:g.flags.concat('duet-'+p+'-1-'+(1-((route>>1)&1)))}),false)
      if(route===0||route===7){
        while(g.phase==='plan')g=week(g,'consult','rest')
        assert.equal(g.week,32)
        assert.equal(g.history.filter(f=>f.text===personal[p].stages[2].answers[route?1:0][2]).length,1)
      }
    }
    assert.equal(signatures.size,8)
  }
  assert.equal(Object.keys(album.books!).length,6)
  const saved=serialize({...fresh(),album})
  assert.deepEqual(parseLibrary(saved)?.album,album)
  assert.equal(parseLibrary(serialize({...fresh(),album:{...album,books:{...album.books,shen:album.books!.tao}}})),null)
})
