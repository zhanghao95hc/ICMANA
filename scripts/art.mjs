import { readdir, mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const out = 'public/art'
await mkdir(out, { recursive: true })
const manifest = []
for (const family of ['cast', 'family', 'world', '']) {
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
    const { size } = await image.webp({quality: id === 'title' ? 98 : 93, effort: 5, smartSubsample: true}).toFile(out + '/' + id + '.webp')
    manifest.push({id, original, width, height, sha256: hash, webp: size})
  }
}
const originals=manifest.filter(m=>m.original.startsWith('art-source/cast/'))
if(originals.length!==97||manifest.filter(m=>m.id.startsWith('family-')).length!==originals.length)throw Error('Expected 97 paired scenes')
for(const m of originals)if(!manifest.some(r=>r.id==='family-'+m.id))throw Error('Missing family scene '+m.id)
await writeFile('design/art-manifest.json', JSON.stringify(manifest, null, 2) + '\n')
console.log('Converted ' + manifest.length + ' originals, ' + (manifest.reduce((s,r)=>s+r.webp,0)/1048576).toFixed(2) + ' MiB')
