// A decoded local Blob URL can otherwise be read back into a new native
// buffer on each trip to the same print. Keep a few recent resources alive.
// Never retain a live React element (or its tree), enumerate the media table,
// warm hidden thumbnails, or use this cache to select what is displayed.
type Source=Pick<HTMLImageElement,'currentSrc'|'naturalWidth'|'naturalHeight'>
type Copy=Pick<HTMLImageElement,'src'>

export function recentPrints(make:()=>Copy=()=>new Image()){
  const proofs=new Map<string,Copy>()
  const photos=new Map<string,Copy>()
  return ({currentSrc:url,naturalWidth:w,naturalHeight:h}:Source)=>{
    if(!url.startsWith('blob:')||!w||!h)return
    const pixels=w*h
    if(pixels>1_700_000)return
    const small=pixels<=100_000
    const pool=small?proofs:photos
    const limit=small?48:12
    let entry=pool.get(url)
    if(entry)pool.delete(url)
    else{
      if(pool.size===limit)pool.delete(pool.keys().next().value!)
      entry=make()
      entry.src=url
    }
    pool.set(url,entry)
  }
}
