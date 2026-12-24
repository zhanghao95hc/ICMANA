import { frame } from './model.ts'
import type { Artwork, Beat, Choice, Effect, Speaker } from './model.ts'

export type Line=string|[Speaker,string]
export const me=(text:string):Line=>['me',text]
export const aside=(text:string):Line=>['narrator',text]
export type Response=[label:string,effect:Effect,reply:string|Line[],note?:string]
export type Sequence={place:string,lines:Line[],ask?:string,answers?:Response[]}

export function scene(art:Artwork,who:Speaker,s:Sequence):Beat[]{
  const say=(l:Line):Beat=>typeof l==='string'?frame(art,s.place,who,l):frame(art,s.place,l[0],l[1])
  const result=s.lines.map(say)
  if(s.ask&&s.answers?.length){
    const options:Choice[]=s.answers.map(([label,effect,reply,note])=>{
      const lines:Line[]=typeof reply==='string'?[reply]:reply
      return {label,effect,note,answer:lines.map(say)}
    })
    result.push(frame(art,s.place,who,s.ask,options))
  }
  return result
}
