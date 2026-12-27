import { readdir, mkdir, writeFile, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'

const out = 'public/art'
await mkdir(out, { recursive: true })
await mkdir('public/proofs', { recursive: true })
const featured = ['shen','xia','xu','lin','chi','tao','du','su']
const specials = featured.flatMap(id=>['spring','summer','autumn','winter'].map(s=>id+'-'+s))
const interiors = ['archive','negatives','cinema','bicycles','badge','roadshow','signal','budget']
const manifest = []
for (const family of ['cast', 'family', 'world', '', 'seasons']) {
  const folder = 'art-source' + (family ? '/' + family : '')
  for (const file of (await readdir(folder)).filter(f => f.endsWith('.png')).sort()) {
    const id = (family === 'family' ? 'family-' : '') + file.slice(0, -4)
    const original = folder + '/' + file
    const image = sharp(original)
    const { width, height } = await image.metadata()
    const trimBottom = family === 'cast' && id.endsWith('-isle') && width === 1536 && height === 896
    if (trimBottom) image.extract({left:0,top:0,width,height:864})
    if (family && !trimBottom && (Math.abs(width / height - 16/9) > .02 || width < 1500)) throw Error('Unexpected framing ' + original)
    const hash = createHash('sha256').update(await readFile(original)).digest('hex')
    if (manifest.some(m => m.sha256 === hash || m.id === id)) throw Error('Duplicate art ' + original)
    const quality = family==='seasons' ? 91 : id==='title' ? 98 : interiors.includes(id) ? 88 : 93
    const { size } = await image.clone().webp({quality, effort: 5, smartSubsample: true}).toFile(out + '/' + id + '.webp')
    // Swatches use the same framing as the matching full-size art. The
    // gallery can show locked looks without decoding the originals.
    const entry = {id, original, width, height, sha256: hash, webp: size}
    if (featured.includes(file.split('-')[0])) {
      const proof = await image.resize(384,216).webp({quality:76,effort:5,smartSubsample:true}).toFile('public/proofs/'+id+'.webp')
      entry.proof = proof.size
    }
    manifest.push(entry)
  }
}
for (const id of interiors) {
  if (!manifest.some(m => m.id === id && m.original === 'art-source/world/'+id+'.png')) throw Error('Missing illustrated scene '+id)
}
const originals=manifest.filter(m=>m.original.startsWith('art-source/cast/'))
if(originals.length!==97||manifest.filter(m=>m.id.startsWith('family-')).length!==originals.length)throw Error('Expected 97 paired scenes')
for(const m of originals)if(!manifest.some(r=>r.id==='family-'+m.id))throw Error('Missing family scene '+m.id)
const newSet=manifest.filter(m=>m.original.startsWith('art-source/seasons/'))
if(newSet.length!==specials.length||!specials.every(key=>newSet.some(m=>m.id===key)))throw Error('Expected four seasons for each featured character')
if(manifest.filter(m=>m.proof).length!==216)throw Error('Missing preview art')
await writeFile('design/art-manifest.json', JSON.stringify(manifest, null, 2) + '\n')
console.log('Converted ' + manifest.length + ' originals plus 216 previews, ' + (manifest.reduce((s,r)=>s+r.webp+(r.proof||0),0)/1048576).toFixed(2) + ' MiB')
