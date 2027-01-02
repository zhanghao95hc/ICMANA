export type LabelBox={left:number,right:number,top:number,bottom:number}

// Keep the reserved intervals ordered from the floor towards the ceiling.
// Once the new box is above a row it can never collide with that row again.
// The contact edge is copied exactly. Subtracting the pointer and adding it
// back can round up at a fractional walking coordinate and stall a repaint.
export function placeLabel(claimed:LabelBox[],left:number,right:number,anchor:number,height:number){
  let bottom=anchor+5
  const extent=height+7
  for(const row of claimed){
    if(left<row.right&&right>row.left&&bottom-extent<row.bottom&&bottom>row.top)
      bottom=row.top
  }
  const box={left,right,top:bottom-extent,bottom}
  const i=claimed.findIndex(row=>row.top<box.top)
  if(i===-1)claimed.push(box)
  else claimed.splice(i,0,box)
  return bottom-5
}
