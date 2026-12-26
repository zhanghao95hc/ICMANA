import {memo,useMemo} from 'react'
import {height,horizons,paintWharf,width} from './coastalArt.ts'
import type {Wharf,VisitFrame} from './coastalArt.ts'
import {useArtClock} from './useArtClock.ts'
import {useUI} from './ui.tsx'

export const QuayView=memo(function QuayView({site,shot,paused=false}:{site:Wharf,shot?:VisitFrame,paused?:boolean}){
  const {library:{settings}}=useUI()
  const draw=useMemo(()=>paintWharf(site,shot),[site,shot])
  const ref=useArtClock(draw,settings.reduce||paused)
  return <canvas className="quay-view" width={width} height={height} ref={ref} aria-label={horizons[site].name} role="img"/>
})
