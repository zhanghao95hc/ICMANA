import test from 'node:test'
import assert from 'node:assert/strict'
import {recentPrints} from '../src/recentArt.ts'

const print=(currentSrc:string,naturalWidth=1672,naturalHeight=941)=>({currentSrc,naturalWidth,naturalHeight})
const proof=(index:number)=>print('blob:proof-'+index,384,216)

function observe(){
  const loaded:string[]=[]
  const hold=recentPrints(()=>({set src(url:string){loaded.push(url)}}))
  return {loaded,hold}
}

test('offline print retention ignores network files, incomplete images and oversized sources',()=>{
  const {hold,loaded}=observe()
  hold(print('https://example.invalid/art.webp'))
  hold(print('data:image/webp;base64,'))
  hold(print('blob:wait',0,0))
  hold(print('blob:canvas',4096,4096))
  assert.deepEqual(loaded,[])
})
test('the twelve recently viewed pictures are independent of the 48 small previews',()=>{
  const {hold,loaded}=observe()
  for(let i=0;i<12;i++)hold(print('blob:photo-'+i))
  hold(print('blob:photo-0'))
  for(let i=0;i<48;i++)hold(proof(i))
  hold(proof(0))
  assert.equal(loaded.length,60)
  hold(print('blob:photo-12'))
  hold(proof(48))
  hold(print('blob:photo-0'))
  hold(proof(0))
  assert.equal(loaded.length,62)
  hold(print('blob:photo-1'))
  hold(proof(1))
  assert.deepEqual(loaded.slice(-2),['blob:photo-1','blob:proof-1'])
})
test('a fresh edition owns a separate cache and does not preload either collection',()=>{
  const family=observe(),original=observe()
  family.hold(print('blob:after'))
  assert.deepEqual(original.loaded,[])
  original.hold(print('blob:after'))
  assert.deepEqual(family.loaded,['blob:after'])
  assert.deepEqual(original.loaded,['blob:after'])
})
