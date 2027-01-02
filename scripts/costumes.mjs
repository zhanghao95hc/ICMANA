import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import sharp from 'sharp'

// Each approved sheet has two columns (scenes) and two rows (editions).
// Split them before packing so the other edition is never part of a displayed frame.
const manifest=[]
await mkdir('public/costumes',{recursive:true})
for(const person of ['shen','xia','xu','lin','chi','tao','du','cheng','gao','su']){
  const source='art-source/costumes/'+person+'.png'
  const png=await readFile(source)
  const {width,height}=await sharp(png).metadata()
  assert.deepEqual([width,height],[1024,1536],source)
  const sha256=createHash('sha256').update(png).digest('hex')
  for(const edition of ['family','original'])for(const part of [0,1]){
    const id=(edition==='family'?'family-':'')+person+'-'+part
    const rect={left:part*512+8,top:(edition==='family'?0:768)+8,width:496,height:752}
    const output=await sharp(png).extract(rect).webp({quality:91,effort:5}).toBuffer()
    await writeFile('public/costumes/'+id+'.webp',output)
    manifest.push({id,person,edition,part,source,sha256,rect,bytes:output.length,
      outputSha256:createHash('sha256').update(output).digest('hex')})
  }
}
await writeFile('design/costumes.json',JSON.stringify(manifest,null,2)+'\n')
console.log(manifest.length,'story portraits,',manifest.reduce((size,e)=>size+e.bytes,0),'bytes')
