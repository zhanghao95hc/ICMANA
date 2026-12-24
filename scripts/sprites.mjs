// The game only uses the nine poses painted by ChatGPT in the 单人游戏 project.
// Pack them bottom-centred for contact with the floor, omitting chroma-key pixels.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const ids=['shen','xia','xu','lin','chi','tao','du','cheng','gao','su']
const edge=128
const manifest=[]
await mkdir('public/actors',{recursive:true})
for(const id of ids){
  const source='art-source/sprites/'+id+'.png'
  const hash=createHash('sha256').update(await readFile(source)).digest('hex')
  const {data,info:{width:w,height:h}}=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  for(let off=0;off<data.length;off+=4){
    const r=data[off],g=data[off+1],b=data[off+2]
    if(g>Math.max(r,b)+10){
      const green=g-Math.max(r,b)
      if(green>50&&g>98)data[off+3]=0
      else {
        data[off+1]=Math.min(g,Math.max(r,b)+5)
        if(green>26)data[off+3]=Math.max(0,255-(green-26)*8)
      }
    }
  }
  const frames=[]
  const parts=[]
  const horizontal=Array(h).fill(0)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>80)horizontal[y]++
  function lines(counts){
    const n=counts.length
    return [0,...[1,2].map(i=>{
      let best=Math.round(n*i/3)
      for(let p=Math.round(best-.09*n);p<Math.round(n*i/3+.09*n);p++){
        if(counts[p]<counts[best]||counts[p]===counts[best]&&Math.abs(p-n*i/3)<Math.abs(best-n*i/3))best=p
      }
      if(counts[best]>12)throw Error('Overlapping poses on sheet '+id+' near '+best)
      return best
    }),n]
  }
  const rows=lines(horizontal)
  for(let row=0;row<3;row++){
    const vertical=Array(w).fill(0)
    for(let x=0;x<w;x++)for(let y=rows[row];y<rows[row+1];y++)if(data[(y*w+x)*4+3]>80)vertical[x]++
    const cols=lines(vertical)
    for(let col=0;col<3;col++){
      const xs=[],ys=[]
      for(let x=cols[col];x<cols[col+1];x++)if(vertical[x]>2)xs.push(x)
      for(let y=rows[row];y<rows[row+1];y++){
        let n=0
        for(let x=cols[col];x<cols[col+1];x++)if(data[(y*w+x)*4+3]>95)n++
        if(n>4)ys.push(y)
      }
      const area={left:xs[0],top:ys[0],width:xs.at(-1)-xs[0]+1,height:ys.at(-1)-ys[0]+1}
      if(area.height<h*.17||area.width<w*.08)throw Error('Incomplete frame '+id)
      const pose=row*3+col
      const height=pose===6||pose===7?104:pose===1||pose===4?116:118
      const {data:input,info}=await sharp(data,{raw:{width:w,height:h,channels:4}}).extract(area).resize(edge,height,{fit:'inside'}).png().toBuffer({resolveWithObject:true})
      const left=Math.round((edge-info.width)/2),top=edge-info.height-2
      frames.push(area)
      parts.push({input,left:left+col*edge,top:top+row*edge})
    }
  }
  const {size}=await sharp({create:{width:3*edge,height:3*edge,channels:4,background:'#00000000'}}).composite(parts).webp({lossless:true,effort:5}).toFile('public/actors/'+id+'.webp')
  console.log(id,frames.map(r=>r.width+'×'+r.height).join(' '),size)
  manifest.push({id,source,sha256:hash,frames,bytes:size})
}
await writeFile('design/sprites.json',JSON.stringify(manifest,null,2)+'\n')
