import assert from 'node:assert/strict'
import test from 'node:test'
import {propose} from '../src/advisor.ts'
import {answerNote,echoAt,noteFor,noteQuote,openDaybook,pageAt,pageKey,storyProgress,unavailable,validDaybook} from '../src/daybook.ts'
import {nextWeek,playWeek,start} from '../src/engine.ts'
import {leads} from '../src/model.ts'
import type {Game,Lead} from '../src/model.ts'
import {seriesOutro,seriesPages} from '../src/series.ts'
import {shoreFinale} from '../src/shoreStory.ts'
import {friendScenes,sceneId,sideStories} from '../src/sideStories.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {build,desk,post,read} from './play.ts'

const seeds:Record<Lead,number>={xu:0,chi:1,tao:2,lin:4,shen:11,xia:12}
function choose(g:Game,n:0|1){
  const p=pageAt(g)!
  const result=answerNote(g,pageKey(g,p),n)
  assert.equal(pageAt(result)?.decision?.option,n)
  return result
}
function proceed(g:Game,w:number,respond=false){
  while(g.week<w){
    assert.equal(g.phase,'plan')
    const p=pageAt(g)
    if(respond&&p)g=choose(g,noteQuote(g,p,0).reason?1:0)
    g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  }
  return g
}
function opening(id:Lead){
  let g=post(read(start(false,seeds[id])),'chi')
  g=build(proceed(g,2,true),'annex')
  g=post(proceed(g,3,true),'tao')
  const a=proceed(g,9,true)
  assert.equal(pageAt(a)?.id,sceneId(id,1))
  return a
}

test('六位主角的三次相遇由上一次回应决定，全路线都能写到归航',()=>{
  const paths=new Set<string>(),endings=new Set<string>()
  for(const id of leads){
    const g=opening(id)
    for(const option of [0,1] as const){
      const m=proceed(choose(g,option),18)
      assert.equal(pageAt(m)?.id,sceneId(id,2,option))
      for(const route of [0,1] as const){
        const f=proceed(choose(m,route),24)
        const p=pageAt(f)!
        assert.equal(p.id,sceneId(id,3,route))
        assert.equal(p.asFriends,true)
        seriesPages(f,id).forEach(pg=>paths.add(pg.id))
        assert.equal(seriesOutro(f,id),undefined)
        const context=storyProgress(f,p)!
        assert.equal(context.pending,true)
        assert.deepEqual(context.pages.map(v=>v.week),[9,18,24])
        for(const n of [0,1] as const){
          const effect=choose(f,n)
          const later=seriesOutro(effect,id)!
          assert.ok(storyProgress(effect,pageAt(effect)!)?.complete)
          assert.ok(isGame(effect))
          const same=parseLibrary(serialize({...fresh(),auto:saveTurn(effect,{game:f,weekStart:f,at:0})}))!.auto!
          assert.deepEqual(same.weekStart,f)
          assert.equal(answerNote(effect,pageKey(f,p),1-n),effect)
          assert.equal(seriesOutro({...effect,partner:id},id)?.text,later.text)
          endings.add(later.text)
        }
        // Re-open the last meeting with the pre-existing couple state in
        // place. Later invitations may not change the printed page.
        const couple=structuredClone(f)
        couple.daybook!.pages.pop()
        couple.partner=id
        openDaybook(couple)
        const aq=pageAt(couple)!
        assert.equal(aq.id,p.id)
        assert.equal(aq.asFriends,undefined)
        assert.notEqual(noteFor(aq).replies[0].answer,noteFor(p).replies[0].answer)
        assert.equal(answerNote(couple,pageKey(f,p),0),couple)
        const later=seriesOutro(choose(couple,0),id)!
        endings.add(later.text)
      }
    }
    const final=proceed(g,32,true)
    const later=seriesOutro(final,id)!
    assert.ok(shoreFinale(final).some(f=>f.place===later.place&&f.text===later.text))
    assert.ok(!shoreFinale({...final,cash:-1}).some(f=>f.place===later.place))
    assert.equal(seriesPages(final,id).length,3)
    assert.equal(final.daybook!.pages.length,21)
  }
  assert.equal(paths.size,sideStories.length)
  assert.equal(friendScenes.size,12)
  assert.equal(endings.size,36)
})
test('略过、调岗、离职不能移植剧情，不抢开业回音，也不补发收益',()=>{
  const start=opening('chi')
  const aborted=proceed(start,31)
  assert.equal(seriesPages(aborted,'chi').length,1)
  assert.equal(storyProgress(aborted,pageAt(aborted,9)!)?.ended,true)
  assert.equal(seriesOutro(aborted,'chi'),undefined)
  const approved=choose(start,0)
  const branch=build(proceed(approved,16),'branch')
  const transferred=post(proceed(branch,17),'chi','river')
  const visit=proceed(transferred,18)
  const p=pageAt(visit)!
  assert.equal(p.town,'river')
  assert.equal(noteFor(p).by,'chi')
  const gone=desk(visit,{kind:'release',id:'chi'})
  assert.match(unavailable(gone,p),/离职/)
  assert.equal(answerNote(gone,pageKey(visit,p),0),gone)
  assert.equal(seriesPages(proceed(gone,31),'chi').length,2)
  const left=desk(proceed(approved,16),{kind:'release',id:'chi'})
  const last=proceed(left,31)
  assert.equal(seriesPages(last,'chi').length,1)
  assert.ok(!noteFor(pageAt(last,18)!).serial)
  assert.equal(last.daybook!.pages.filter(n=>noteFor(n).follows).length,1)
})
test('三种旧档起点都有后续机会，周初还原固定日期，不挤掉原有回音',()=>{
  const old=opening('tao')
  for(const w of [13,17,23]){
    const base=proceed(old,w)
    // Keep the original first eight weeks, as in an earlier campaign
    // without series. No later notes in this fixture have been answered.
    const value=structuredClone(base)
    value.daybook!.pages=value.daybook!.pages.filter(p=>p.week<9)
    assert.ok(isGame(value))
    const end=proceed(value,32,true)
    const first=end.daybook!.pages.find(p=>noteFor(p).serial)!
    assert.equal(first.week,w===13?14:w+1)
    const progress=storyProgress(end,first)!
    assert.equal(progress.complete,true)
    assert.equal(progress.pages.length,3)
    const [a,b,c]=progress.pages
    assert.ok(a.week<b.week&&b.week<c.week)
    assert.equal(end.daybook!.pages.filter(p=>noteFor(p).follows).length,1)
    assert.deepEqual(proceed(value,first.week).daybook,proceed(structuredClone(value),first.week).daybook)
  }
})
test('伪造的连载分支、越级结尾和损坏的后页无法读入',()=>{
  const middle=proceed(choose(opening('lin'),1),18)
  const end=proceed(choose(middle,0),24)
  for(const id of [sceneId('lin',3,1),sceneId('xia',3,0),sceneId('lin',2,1),sceneId('lin',1)]){
    const copy=structuredClone(end)
    pageAt(copy)!.id=id
    assert.equal(isGame(copy),false)
  }
  const noFriend=structuredClone(end)
  delete pageAt(noFriend)!.asFriends
  assert.equal(validDaybook(noFriend),false)
  const corrupt=structuredClone(end)
  corrupt.daybook!.pages.push(null as never)
  assert.equal(validDaybook(corrupt),false)
  assert.equal(echoAt(middle,21),undefined)
})
