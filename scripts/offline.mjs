import { rename, unlink, readdir, readFile, writeFile, stat } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const dist=resolve(root,'dist')
const source=path=>readFile(resolve(dist,path),'utf8')
const encoded=async path=>(await readFile(resolve(dist,path))).toString('base64')
const html=await source('index.html')
const script=html.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/)
const link=html.match(/<link rel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/)
assert.ok(script&&link,'Missing Vite entry point')
const js=await source(script[1])
assert.ok(!js.includes('import.meta')&&!/<\/script/i.test(js),'Expected one self-contained bundle')
const font=await encoded('silicon.woff')
const css=(await source(link[1])).replace(/url\([^)]*silicon.woff["']?\)/g,()=>'url("data:font/woff;base64,'+font+'")')
assert.ok(css.includes('data:font/woff')&&!css.match(/url\(["']?\.\./),'All CSS assets must be embedded')
const media={}
const manifest=JSON.parse(await readFile(resolve(root,'design/art-manifest.json'),'utf8'))
const sprites=JSON.parse(await readFile(resolve(root,'design/sprites.json'),'utf8'))
const costumes=JSON.parse(await readFile(resolve(root,'design/costumes.json'),'utf8'))
assert.equal(costumes.length,40)
assert.equal(sprites.length,10)
for(const [dir,extension,type] of [['art','.webp','image/webp'],['proofs','.webp','image/webp'],['actors','.webp','image/webp'],['costumes','.webp','image/webp'],['sound','.mp3','audio/mpeg']]){
  const files=(await readdir(resolve(dist,dir))).filter(k=>k.endsWith(extension)).sort()
  if(dir==='art')assert.deepEqual(files,manifest.map(m=>m.id+'.webp').sort(),'Art and manifest disagree')
  else if(dir==='proofs')assert.deepEqual(files,manifest.filter(m=>m.proof).map(m=>m.id+'.webp').sort(),'Outfit previews missing')
  else if(dir==='costumes')assert.deepEqual(files,costumes.map(m=>m.id+'.webp').sort(),'Story costumes missing')
  else if(dir==='actors')assert.deepEqual(files,sprites.map(m=>m.id+'.webp').sort(),'Sprite sheets missing')
  else assert.deepEqual(files,['studio.mp3','tide.mp3'],'Missing music')
  for(const file of files){
    const key=dir+'/'+file
    media[key]=[type,await encoded(key)]
  }
}
const licenses=['React, React DOM, Scheduler and Lucide are used under the following licenses.']
for(const id of ['react','react-dom','scheduler','lucide-react'])licenses.push(id+'\n'+await readFile(resolve(root,'node_modules',id,'LICENSE'),'utf8'))
licenses.push('Noto Serif SC\n'+await source('OFL.txt'))
const legal=licenses.join('\n\n')
await writeFile(resolve(dist,'THIRD-PARTY.txt'),legal)
function initMedia(data){
  // Decode on first use. A player on the all-ages edition can play the
  // entire campaign without ever materializing the alternative portraits.
  const assets=Object.create(null)
  for(const name of Object.keys(data)){
    Object.defineProperty(assets,name,{enumerable:true,configurable:true,get(){
      const [type,base64]=data[name]
      const raw=atob(base64)
      const bytes=new Uint8Array(raw.length)
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
      const url=URL.createObjectURL(new Blob([bytes],{type}))
      Object.defineProperty(assets,name,{value:url,enumerable:true})
      delete data[name]
      return url
    }})
  }
  window.siliconMedia=assets
  document.currentScript?.remove()
}
const setup='('+initMedia.toString()+')('+JSON.stringify(media)+');'
const output=html.replace(script[0],'').replace(link[0],()=>'<style>'+css+'</style>')
  .replace('</body>',()=>'<script>'+setup+'</script>\n<script type="module">'+js+'</script>\n<!--\n'+legal.replaceAll('--','- -')+'\n-->\n</body>')
const entry=resolve(root,'心动阈值.html')
// Publish a complete file in a single directory change. A live player or
// background scanner may hold an open handle to the last successful build.
const pending=entry+'.'+process.pid+'.tmp'
await writeFile(pending,output,{encoding:'utf8',flag:'wx'})
try{
  assert.equal((await stat(pending)).size,Buffer.byteLength(output,'utf8'))
  for(let i=0;;i++){
    try{await rename(pending,entry);break}
    catch(e){
      if(i===6||!['EPERM','EBUSY','UNKNOWN','EACCES'].includes(e.code))throw e
      await new Promise(r=>setTimeout(r,130*(i+1)))
    }
  }
}finally{
  await unlink(pending).catch(e=>{if(e.code!=='ENOENT')throw e})
}
const cmd=['@echo off','chcp 65001 >nul','setlocal','if not exist "%~dp0心动阈值.html" (','  echo 没找到「心动阈值.html」。请先完整解压游戏。','  pause','  exit /b 1',')','start "" "%~dp0心动阈值.html"',''].join('\r\n')
await writeFile(resolve(root,'启动游戏.cmd'),cmd,'utf8')
console.log('Offline game ready:',entry,((await stat(entry)).size/1048576).toFixed(2),'MiB')
