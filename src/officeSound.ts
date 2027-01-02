import {soundGate} from './soundGate.ts'
import {track} from './diagnostics.ts'
import {levels,renderSound} from './foley.ts'
import type {Cue,Source} from './foley.ts'
import type {Options} from './model.ts'

let graph:{ctx:AudioContext,fx:GainNode,air:GainNode,enable:(on:boolean)=>void}|undefined
let room:AudioBufferSourceNode|undefined
let prefs:Options|undefined
let atDesk=false,interacted=false,failed=false,pageAway=false
const buffers=new Map<Source,AudioBuffer>()
const playing=new Set<AudioBufferSourceNode>()
const playedAt=new Map<Cue,number>()

function output(){
  if(!graph||!prefs||!interacted||failed||pageAway||document.hidden||prefs.muted)return
  return graph
}
function sample(id:Source,ctx:AudioContext){
  const cached=buffers.get(id)
  if(cached)return cached
  const pcm=renderSound(id,ctx.sampleRate)
  const buffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate)
  buffer.getChannelData(0).set(pcm)
  buffers.set(id,buffer)
  return buffer
}
function stopEffects(){
  for(const voice of playing)voice.stop()
  playing.clear()
}
function stopRoom(){
  if(room){room.stop();room.disconnect();room=undefined}
}
function hush(){
  if(!graph)return
  stopRoom()
  stopEffects()
  graph.enable(false)
}
function refresh(){
  if(!prefs||!interacted||failed)return
  const {effects,room:ambient}=levels(prefs)
  const office=atDesk&&ambient>0
  if(pageAway||document.hidden||prefs.muted||!effects&&!office){hush();return}
  try{
    if(!graph){
      const ctx=new AudioContext(),fx=ctx.createGain(),air=ctx.createGain()
      fx.connect(ctx.destination)
      air.connect(ctx.destination)
      graph={ctx,fx,air,enable:soundGate(ctx)}
    }
    const {ctx,fx,air}=graph
    graph.enable(true)
    if(!effects)stopEffects()
    fx.gain.setValueAtTime(effects/100,ctx.currentTime)
    if(!office)stopRoom()
    else{
      if(!room){
        room=ctx.createBufferSource()
        room.buffer=sample('room',ctx)
        room.loop=true
        room.connect(air)
        air.gain.setValueAtTime(0,ctx.currentTime)
        room.start()
      }
      air.gain.setTargetAtTime(ambient/100,ctx.currentTime,.16)
    }
  }catch{
    // A blocked audio device must not interrupt reading, accepting a plan
    // or completing a save. HTML music controls remain usable independently.
    failed=true
    track('audio','failure')
    hush()
  }
}
export function setFoley(o:Options,desk:boolean){
  prefs=o
  atDesk=desk
  refresh()
}
export function unlockFoley(){
  if(interacted&&graph?.ctx.state==='running')return
  interacted=true
  refresh()
}
export function playSound(id:Cue){
  const graph=output()
  if(!graph||!prefs||!levels(prefs).effects)return
  const time=performance.now()
  const cooldown=id==='plan'||id==='undo'?105:id==='post'?380:240
  if(time-(playedAt.get(id)??-Infinity)<cooldown||playing.size>=4)return
  try{
    const {ctx,fx}=graph
    const voice=ctx.createBufferSource()
    voice.buffer=sample(id,ctx)
    voice.connect(fx)
    voice.onended=()=>{voice.disconnect();playing.delete(voice)}
    voice.start()
    playedAt.set(id,time)
    playing.add(voice)
  }catch{ /* Unsupported playback does not affect the turn. */ }
}
document.addEventListener('visibilitychange',refresh)
window.addEventListener('pagehide',()=>{pageAway=true;hush()})
window.addEventListener('pageshow',()=>{pageAway=false;refresh()})
