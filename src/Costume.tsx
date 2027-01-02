import {profiles} from './model.ts'
import {media} from './sound.ts'
import {lookKey,lookTitle} from './storyLooks.ts'
import type {StoryLook} from './storyLooks.ts'
import {useUI} from './ui.tsx'

export function Costume({id,part,className,decorative=false}:StoryLook & {className?:string,decorative?:boolean}){
  const {edition}=useUI().library.settings
  const key=lookKey(id,part,edition)
  return <img key={key} data-costume={key} className={className} src={media('costumes/'+key+'.webp')}
    alt={decorative?'':profiles[id].name} aria-description={decorative?undefined:lookTitle(id,part,edition)}/>
}

export function CostumeFace(look:StoryLook){
  return <div className="face costume-avatar" aria-hidden="true"><Costume {...look} decorative/></div>
}
