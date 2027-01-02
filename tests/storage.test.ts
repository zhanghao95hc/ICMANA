import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh, isGame, parseLibrary, readStorage, serialize, KEY} from '../src/storage.ts'
import {Vault} from '../src/vault.ts'
import {advance, start, remember, playWeek, schedule, nextWeek} from '../src/engine.ts'
import {people} from '../src/model.ts'
import type {Game} from '../src/model.ts'

const saved=()=>({...fresh(),auto:{game:start(),at:Date.now()}})
test('Unix-millisecond saves and six manual slots survive a complete round trip',()=>{
  const a=saved()
  a.settings={...a.settings,size:1.15,music:63,speed:0}
  a.manual=Array.from({length:6},(_,i)=>({game:start(),at:Date.now()-i*1000}))
  const b=parseLibrary(serialize(a))
  assert.deepEqual(b,a)
  assert.equal(serialize(b!),serialize(a))
})
test('all stages of play, choice answers and report before/after balances round trip',()=>{
  let g=start()
  const book=fresh()
  const states=new Set<string>()
  const check=(game:Game)=>{
    assert.ok(isGame(game))
    book.auto={at:Date.now(),game}
    book.album=remember(book.album,game)
    states.add(game.phase)
    const json=serialize(book)
    const b=parseLibrary(json)
    assert.ok(b?.auto)
    assert.equal(serialize(b),json)
    return b.auto.game
  }
  let n=0
  while(g.phase!=='end'&&n++<500){
    g=check(g)
    switch(g.phase){
      case 'read':g=advance(g,g.script[0].options?0:undefined);break
      case 'plan':
        g=schedule(g,g.week<=4?{id:'explore',person:people[g.week-1]}:{id:'rest'})
        g=check(g)
        g=playWeek(schedule(g,{id:'rest'}))
        break
      case 'report':book.manual[(g.week-1)%6]=book.auto;g=nextWeek(g);break
    }
  }
  assert.ok(n<500)
  g=check(g)
  assert.equal(g.week,32)
  assert.ok(book.album.outcomes.includes(g.ending))
  assert.deepEqual([...states],['read','plan','report','end'])
  assert.ok(serialize(book).length<700000)
})
test('bad backups fail closed, valid backups remain importable',()=>{
  const base=saved()
  for(const [field,value] of Object.entries({
    version:4,route:null,plan:[{id:'explore',person:'unknown'}],history:[{art:['office'],who:'me',text:'hi',place:'ok'}],
    clues:['lin','lin'],turns:[[]],week:0,tapeWeek:13,partner:'none',queue:[{kind:'action'}],
    flags:[1],script:[],meetings:{shen:12,xu:2,lin:0,xia:1}
  })){
    const data=structuredClone(base)
    Object.assign(data.auto.game,{[field]:value})
    assert.equal(parseLibrary(serialize(data)),null,field)
  }
  for(const json of ['','{','null','[]',serialize({...base,manual:[]}),serialize({...base,auto:{...base.auto,at:-1}}),JSON.stringify({...base,v:2})]){
    assert.equal(parseLibrary(json),null)
  }
  const nested=structuredClone(base)
  nested.auto.game.script[0].options=[{label:'broken',answer:[{who:'shen',art:'shen-date',place:'test',text:'',options:[]}]}]
  assert.equal(parseLibrary(serialize(nested)),null)
  assert.deepEqual(parseLibrary(serialize(base)),base)
})
test('a backup can be played when persistent storage is full, and malformed storage is not overwritten',async()=>{
  const orig=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let entry:string|null=null
  const store={
    setItem(k:string,v:string){assert.equal(k,KEY);entry=v},
    getItem(k:string){assert.equal(k,KEY);return entry}
  }
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store})
    const a=saved()
    assert.equal(readStorage().library.auto,null)
    const save=()=>new Vault(readStorage(),async run=>run()).commit(a,'manual')
    assert.equal(await save(),'saved')
    assert.deepEqual(readStorage().library,a)
    entry='truncated'
    assert.match(readStorage().error,/暂停写入/)
    assert.equal(entry,'truncated')
    store.setItem=()=>{throw Error('quota')}
    assert.equal(await save(),'blocked')
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('disabled')}})
    assert.match(readStorage().error,/不可用/)
    assert.equal(await save(),'unavailable')
    assert.deepEqual(parseLibrary(serialize(a)),a)
  }finally{
    if(orig)Object.defineProperty(globalThis,'localStorage',orig)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
