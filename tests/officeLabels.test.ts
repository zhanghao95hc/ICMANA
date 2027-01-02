import {test} from 'node:test'
import assert from 'node:assert/strict'
import {placeLabel} from '../src/officeLabels.ts'
import type {LabelBox} from '../src/officeLabels.ts'

test('a moving employee and speech bubble at 1366×768 cannot trap the next paint on a fractional edge',()=>{
  // Week 23, switched back to the bay. The production renderer stopped here.
  const y=-33.60000000000108,h=26,top=y-h-2
  const name=y-h-7
  assert.ok(name+5>top)
  assert.equal(top-5,name)
  const rows:LabelBox[]=[]
  placeLabel(rows,-47,51,y,h)
  assert.equal(placeLabel(rows,-28.255402223296546,33.8554022232922,name,h),name)
  assert.equal(rows[0].top,rows[1].bottom)
  assert.equal(rows.length,2)
})
test('the highest priority box stays put, independent columns can share a row and tall labels leave no overlaps',()=>{
  const rows:LabelBox[]=[]
  const reserve=(l:number,r:number,y:number,h:number)=>placeLabel(rows,l,r,y,h)
  assert.equal(reserve(0,60,100,30),100)
  assert.equal(reserve(60,100,100,30),100)
  assert.equal(reserve(50,80,99,30),63)
  assert.equal(reserve(0,110,111,35),26)
  assert.equal(reserve(0,100,200,30),200)
  assert.equal(reserve(0,110,195,120),-16)
  assert.deepEqual(rows.map(r=>r.top),[168,68,68,31,-11,-138])
})
test('20,000 walking and zoom frames with name plates, mail, and tooltip tails always clear their neighbours',()=>{
  for(let i=0;i<20000;i++){
    const boxes:LabelBox[]=[]
    for(let n=0;n<14;n++){
      const x=Math.cos(i*.113+1.31*n)*180
      const y=Math.sin(i*.057+1.36*n)*135
      const width=25+.35*(i%11)+13*(n%4),h=Math.ceil(21+Math.abs(x)/12)
      const anchor=placeLabel(boxes,x-width,x+width+(n%3===1?20:0),y,h)
      assert.ok(anchor<=y+1e-10)
    }
    for(const [i,b] of boxes.entries()){
      if(i)assert.ok(b.top<=boxes[i-1].top)
      for(let j=0;j<i;j++){
        const row=boxes[j]
        assert.ok(b.right<=row.left||b.left>=row.right||b.bottom<=row.top)
      }
    }
  }
})
