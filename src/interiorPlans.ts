import type {Company, Game, Identity, Town} from './model.ts'
import {beside, carpet, coord, cost, deskFor, desks, distance, effectRange, giftKind, inBounds, layoutProblem, nextId, obstruction, refit, shape, teamAt, tiles, wide} from './workplace.ts'
import type {Floor,Kind,Piece} from './workplace.ts'
import {wishState} from './wishes.ts'

export type Sketch=Omit<Floor,'owned'>&{w:number,h:number}
export type Sketchbook=Partial<Record<Town,(Sketch|null)[]>>
export function draftSketch(c:Company,f:Floor):Sketch{
  return {...shape(c,c.town),material:f.material,wall:f.wall,items:structuredClone(f.items)}
}
export function saveSketch(book:Sketchbook|undefined,c:Company,f:Floor,i:number){
  const pages=[...book?.[c.town]??[null,null,null]]
  pages[i]=draftSketch(c,f)
  return {...book,[c.town]:pages}
}
// A layout is a drawing, not an inventory. Never import ownership, money or
// staff. Resolve the current roster and require a valid floor before preview.
export function fromSketch(c:Company,f:Floor,s:Sketch){
  const town=c.town
  const roster=teamAt(c,town)
  const free:Identity[]=[...roster]
  const items:Piece[]=[]
  let omitted=0
  for(const p of s.items){
    if(giftKind(p.kind)&&!f.owned[p.kind]){omitted++;continue}
    const row={...p}
    if(row.owner){
      const i=free.indexOf(row.owner)
      if(i<0)delete row.owner
      else free.splice(i,1)
    }
    items.push(row)
  }
  const proposed:Floor={items,owned:{...f.owned},material:s.material,wall:s.wall}
  const desksHere=desks(proposed)
  if(free.length){
    const empty=desksHere.filter(t=>!t.owner)
    for(const p of free){
      const seat=empty.shift()
      if(seat)seat.owner=p
    }
  }
  const reason=desksHere.length<roster.length?'工位不足，当前有 '+roster.length+' 人':
    layoutProblem(c,town,proposed)
  return {proposed,reason,omitted,cost:cost(proposed)}
}

function wishPlacements(c:Company,f:Floor,k:Kind,seat:Piece){
  const size=shape(c,c.town)
  const candidates:{p:Piece,score:number}[]=[]
  const range=effectRange[k]??0
  const occupied=new Set(f.items.filter(p=>!carpet(p.kind)).flatMap(p=>tiles(p).map(coord)))
  const id=nextId(f)
  for(let x=0;x<size.w;x++)for(let y=0;y<size.h;y++){
    if(distance(seat,{x,y})>range+1||occupied.has(coord({x,y})))continue
    for(const dir of wide(k)?[0,1,2,3]:[0]){
      const p={id,x,y,dir,kind:k}
      const blocks=tiles(p)
      if(blocks.some(b=>!inBounds(b,size)||occupied.has(coord(b))))continue
      const d=Math.min(...blocks.map(b=>distance(b,seat)))
      if(d>range)continue
      // Prefer walls, leaving room for movement, and share effects with neighbours.
      const wall=blocks.filter(b=>!b.x||!b.y||b.y===size.h-1||b.x===size.w-1).length
      const adjacent=blocks.flatMap(beside).filter(b=>occupied.has(coord(b))).length
      const share=desks(f).filter(a=>a.owner&&blocks.some(b=>distance(b,a)<=range)).length
      candidates.push({p,score:6*wall+3*share+adjacent-d-(k==='server'&&d===1?12:0)})
    }
  }
  return candidates.sort((a,b)=>b.score-a.score)
}
// Try both missing pieces together. Never move existing desks or charge a fee.
// The same reachability check as manual placement guards every candidate.
export function tryWish(g:Game,f:Floor,id:Identity){
  const c=g.company,town=c.town,seat=deskFor(f,id)
  if(!seat||!teamAt(c,town).includes(id))return undefined
  const missing=wishState(g,id,f).requirements.filter(r=>!r.ready).map(r=>r.kind)
  if(!missing.length)return f
  missing.sort((a,b)=>Number(wide(b))-Number(wide(a))||(effectRange[a]??0)-(effectRange[b]??0))
  function tryNext(plan:Floor,at:number):Floor|undefined{
    if(at===missing.length)return plan
    for(const {p} of wishPlacements(c,plan,missing[at],seat!)){
      const next=refit(plan,p)
      if(obstruction(c,town,next))continue
      const result=tryNext(next,at+1)
      if(result)return result
    }
  }
  return tryNext(f,0)
}
