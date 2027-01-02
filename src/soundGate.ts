type Engine=Pick<AudioContext,'state'|'suspend'|'resume'>

// The browser can still report "suspended" while a resume request is queued.
// Keep one operation in flight and follow the most recent request when it
// completes. A blocked device must not start an automatic retry loop.
export function soundGate(ctx:Engine){
  let wanted=false
  let pending=false
  function sync(){
    if(pending||ctx.state!==(wanted?'suspended':'running'))return
    pending=true
    const starting=wanted
    function finished(){
      pending=false
      if(wanted!==starting)sync()
    }
    try{
      const change=starting?ctx.resume():ctx.suspend()
      void change.then(finished,finished)
    }catch{pending=false}
  }
  return (on:boolean)=>{
    wanted=on
    sync()
  }
}
