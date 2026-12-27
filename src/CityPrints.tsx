import {useState} from 'react'
import {ArrowUpRight,Film} from 'lucide-react'
import {cityRoll} from './cityRoll.ts'
import {pad} from './model.ts'
import {useArt} from './ui.tsx'
import {PrintViewer} from './PrintViewer.tsx'

export function CityPrints(){
  const image=useArt()
  const [index,view]=useState(-1)
  const selected=cityRoll[index]
  return <>
    <div className="roll-grid scroll" aria-label="临津一日">
      {cityRoll.map(({id,name,time,place},i)=><button key={id} aria-label={name} onClick={()=>view(i)}>
        <span className="roll-photo">
          <img src={image(id)} alt="" decoding="async" loading="lazy"/>
          <time>{time}</time><ArrowUpRight/>
        </span>
        <span><i>{pad(i+1)}</i>{name}</span>
        <small>{place}</small>
      </button>)}
    </div>
    <footer className="album-foot roll-footer"><Film/>临津一日<small>8 张城市底片 · 点开读照片背后的故事</small></footer>
    {selected&&<PrintViewer art={selected.id} focus={66} title={selected.name} index={index} count={cityRoll.length} caption={selected}
      step={n=>view((index+n+cityRoll.length)%cityRoll.length)} close={()=>view(-1)}/>}
  </>
}
