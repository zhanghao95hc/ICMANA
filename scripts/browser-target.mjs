import {pathToFileURL} from 'node:url'

// Each run uses either the actual distribution file (offline by default),
// or the local Vite preview. Never accept an arbitrary site as a test target.
export function browserTarget(input){
  if(!input)return new URL('../心动阈值.html',import.meta.url)
  if(!/^https?:/i.test(input))return pathToFileURL(input)
  const url=new URL(input)
  if(url.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(url.hostname)||url.username||url.password)
    throw new Error('请指定本机预览地址或离线游戏文件')
  return url
}

export function observePage(p,target){
  const issues=[],requests=new Set()
  p.on('pageerror',e=>issues.push(e.message))
  p.on('console',msg=>{if(['error','warning'].includes(msg.type()))issues.push(msg.text().slice(0,200))})
  p.on('request',r=>{
    const url=r.url()
    if(/^(blob|data):/.test(url))return
    if(target.protocol==='file:'?!url.startsWith('file:'):new URL(url).origin!==target.origin)issues.push(url.slice(0,128))
    else requests.add(url)
  })
  p.on('response',r=>{
    if(r.status()>=400)issues.push(r.status()+' '+r.url().slice(0,128))
    // A history fallback can return index.html with HTTP 200 for a missing
    // picture. Catch that case even for artwork outside document.images.
    if(r.status()===200&&/^https?:/.test(r.url())&&new URL(r.url()).pathname.endsWith('.webp')){
      const type=r.headers()['content-type']??''
      if(!/^image\/webp(?:;|$)/i.test(type))issues.push('Expected WebP, got '+type+' '+r.url().slice(0,128))
    }
  })
  return {issues,requests}
}
