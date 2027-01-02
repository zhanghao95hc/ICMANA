import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fastRead,markLimit,markRead,paragraph,readList} from '../src/readMarks.ts'
import {advance,start} from '../src/engine.ts'
import {fresh,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {buyDress,creditReceipts,favoriteDress,wallet,wishList} from '../src/wardrobe.ts'
import {companyCase} from './companyCase.ts'
import {read,reportWeek} from './play.ts'

test('known-only skip stops on text, branch, partner and unknown lines and always stops before a choice',()=>{
  const g=start(false,1)
  const l=fresh()
  l.auto=saveTurn(g)
  const old=parseLibrary(serialize(l))!
  assert.equal(fastRead(g,old.read??[]),g)
  const withFirst=markRead(undefined,g)!
  const next=advance(g)
  assert.equal(paragraph(fastRead(g,withFirst)),paragraph(next))
  const revised=structuredClone(g)
  revised.script[0].text+='。'
  assert.equal(fastRead(revised,withFirst),revised)
  assert.notEqual(paragraph({...g,partner:'xia'}),paragraph(g))
  const alternate=structuredClone(next)
  alternate.history[0]={...alternate.history[0],place:alternate.script[0].place,who:'me',text:'另一条回答'}
  assert.notEqual(paragraph(alternate),paragraph(next))
  let cur=g
  while(cur.phase==='read'&&!cur.script[0].options){
    l.read=markRead(l.read,cur)
    cur=advance(cur)
  }
  assert.ok(cur.script[0].options)
  const rebuilt=parseLibrary(serialize(l))!
  assert.deepEqual(fastRead(g,rebuilt.read),cur)
  assert.deepEqual(fastRead(g),cur)
  assert.equal(fastRead(cur,rebuilt.read),cur)
  assert.equal(fastRead(cur),cur)
  assert.equal(markRead(l.read,cur),l.read)
  assert.equal(readList(['wrong']),undefined)
  assert.equal(readList(Array(markLimit+1).fill(withFirst[0])),undefined)
  assert.deepEqual(readList([withFirst[0],withFirst[0]]),withFirst)
})
test('wish list is a read-only view of the selected edition, uses settled income and reflects one story refund',()=>{
  const lib=fresh()
  lib.settings.edition='original'
  const goal=favoriteDress(lib,'shen','spring')
  const before=structuredClone(goal)
  assert.equal(wishList(goal,'shen','cover')[0].left,48)
  assert.deepEqual(goal,before)
  const op=reportWeek(read(start(false,23)),'consult','pitch')
  const cleared=creditReceipts(goal,op)
  assert.equal(wallet(cleared).balance,86)
  assert.equal(wishList(cleared,'shen','cover')[0].left,0)
  const bought=buyDress(cleared,'shen','date')
  const refunded={...bought,album:{...bought.album,unlocked:[...bought.album.unlocked,'shen-date' as const]}}
  assert.equal(wallet(bought).balance,30)
  assert.equal(wallet(refunded).balance,86)
  assert.equal(wallet(creditReceipts(refunded,op)).refunds,56)
  const family={...goal,settings:{...goal.settings,edition:'family' as const}}
  assert.ok(wishList(family,'shen','spring').every(item=>item.m!=='spring'&&!item.wanted))
  const normal=creditReceipts(fresh(),companyCase('plain',12))
  assert.ok(wallet(normal).balance>=48)
})
