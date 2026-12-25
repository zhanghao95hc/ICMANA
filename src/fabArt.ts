import {canvas,dot,gradient,halo,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink,Point,Tone} from './isometric.ts'
import {drawReticle} from './reticleArt.ts'
import {suggestMask} from './foundry.ts'
import type {WaferOrder} from './foundry.ts'
import {silicon} from './silicon.ts'

export const cleanWidth=800,cleanHeight=384
export const platform:Point=[472,245]
const cold='#142738'
export function alloy(c:Ink,x:number,w:number,...colors:string[]){
  const paint=c.createLinearGradient(x,0,x+w,0)
  colors.forEach((s,i)=>paint.addColorStop(i/(colors.length-1),s))
  return paint
}
export function sign(c:Ink,x:number,y:number,s:string,size:number,fill:string){
  c.font='bold '+size+'px monospace';c.fillStyle=fill;c.textAlign='left'
  c.fillText(s,Math.round(x),Math.round(y))
}
function texture(c:Ink,rng:()=>number,x:number,y:number,w:number,h:number,count:number){
  for(let i=0;i<count;i++){
    dot(c,x+rng()*w,y+rng()*h,rng()*4+1,1,rng()<.5?'#a8d9ee19':'#03132d20')
  }
}
function plate(c:Ink,x:number,y:number,w:number,h:number,color:string,edge='#122239'){
  dot(c,x-1,y-1,w+2,h+2,edge)
  dot(c,x,y,w,h,gradient(c,y,h,wash(color,16),color,wash(color,-24)))
  dot(c,x,y,w,1,wash(color,44));dot(c,x,y,1,h,wash(color,25))
  dot(c,x+w-2,y,2,h,wash(color,-38));dot(c,x,y+h-2,w,2,wash(color,-44))
  if(w>20&&h>15)for(const i of [x+3,x+w-6])for(const j of [y+3,y+h-6]){
    dot(c,i,j,2,2,wash(color,-52))
    dot(c,i,j+2,2,1,wash(color,26))
  }
}
function vent(c:Ink,x:number,y:number,w:number,h:number,n=3){
  for(let i=0;i<h;i+=n){
    dot(c,x,y+i,w,1,'#172838')
    dot(c,x,y+i+1,w,1,'#a9d9ea77')
  }
}
export function lamp(c:Ink,x:number,y:number,w:number,h:number,light:string){
  dot(c,x,y,w,h,light)
  halo(c,[x+w/2,y+h/2],Math.max(7,w*.78),light.slice(0,7)+'61')
}
function duct(c:Ink,points:Point[],width:number,tone:string){
  pen(c,points,cold,width+3);pen(c,points,wash(tone,-38),width)
  pen(c,points.map(([x,y])=>[x,y-1]),tone,width-2)
  pen(c,points.map(([x,y])=>[x,y-Math.floor(width/3)]),wash(tone,44),1)
}
function backdrop(c:Ink,gold:boolean){
  const rng=random(850)
  const warm=gold?'#ffda8e':'#9de3fa',light=gold?'#ffd397':'#cbfffb'
  dot(c,0,0,800,384,'#162536')
  // Long light banks above the rear service gallery.
  for(let i=0;i<5;i++){
    const x=i*182-50
    dot(c,x,17,176,224,gradient(c,26,176,'#24425b',gold?'#ab7253':'#438595','#23364f'))
    for(let j=0;j<7;j++){
      dot(c,x+26*j,41,22,140,gradient(c,41,125,gold?'#b76e4f':'#42788d',gold?'#8f5647':'#325673','#253d56'))
      dot(c,x+26*j+1,45,20,2,'#e6fce977')
      dot(c,x+26*j+3,67,13,38,'#1723365c')
      dot(c,x+26*j+6,73,5,32,'#c3fcfb2a')
    }
    for(let j=0;j<3;j++){
      const u=x+6+j*54
      plate(c,u,96,52,92,gold?'#8e5947':'#40627b')
      dot(c,u+5,102,41,37,'#101e31')
      dot(c,u+7,106,37,27,'#293e51')
      for(let k=0;k<8;k++)dot(c,u+10,108+k*3,31,1,k%2?'#7adcd657':'#ffc69461')
      dot(c,u+7,143,37,37,'#213444')
      dot(c,u+10,146,3,28,'#a4c7c5a8')
      lamp(c,u+32,151,5,2,j===0?'#f8b47d':'#75fdde')
    }
    dot(c,x,66,171,3,'#122538')
    for(let j=0;j<4;j++)dot(c,x+j*45,55,2,41,'#213853')
    dot(c,x+24,53,119,5,'#213447')
    dot(c,x+26,55,115,3,light)
    halo(c,[x+81,60],92,warm+'6c')
  }
  // Tinted glass and reflected ceiling strips.
  dot(c,0,34,800,157,gold?'#f5805439':'#3b9cac2e')
  for(let i=0;i<8;i++){
    const x=i*111-22
    poly(c,[[x,39],[x+10,39],[x-54,175],[x-79,175]],'#e6fdff0e')
    poly(c,[[x+14,39],[x+20,39],[x-41,175],[x-48,175]],'#e3fbff0b')
    dot(c,x+20,38,8,155,'#162e45')
    dot(c,x+21,39,2,155,'#658e9c')
  }
  dot(c,0,178,800,20,'#12253a')
  dot(c,0,178,800,3,'#96b0b075')
  dot(c,0,185,800,1,'#508191')
  for(let x=10;x<800;x+=16)dot(c,x,189,12,2,x%5?'#6bb3b1':'#dca27c')
  dot(c,0,197,800,186,gradient(c,198,184,'#35536d','#1d3852','#0d1e30'))
  for(let x=-200;x<970;x+=42)pen(c,[[x*.76+93,198],[x,384]],'#0b182e9c')
  for(let y=202,i=10;y<384;y+=i,i*=1.21){
    dot(c,0,y,800,1,'#102334a0')
    dot(c,0,y+1,800,1,'#7aaeb038')
  }
  // Overhead pipe chase with conduit supports, unit numbers and track lamps.
  dot(c,0,0,800,31,gradient(c,0,31,'#101c31','#34465d','#132036'))
  for(let x=0;x<800;x+=112){
    plate(c,x,0,110,25,'#3e546b')
    vent(c,x+6,5,42,14)
    dot(c,x+62,5,34,11,'#233950')
    lamp(c,x+65,7,28,3,warm)
    pen(c,[[x+63,14],[x+70,17],[x+91,17]],'#90a2b6')
  }
  for(let i=0;i<3;i++)duct(c,[[0,i*8+22],[205,i*8+22],[231,8*i+34],[798,8*i+34]],6,['#73939f','#ad7751','#658095'][i])
  for(let x=28;x<800;x+=100){
    plate(c,x,18,7,36,'#455873')
    dot(c,x+1,27,4,3,'#c0c8b6')
  }
  dot(c,0,50,800,2,'#111e31')
  texture(c,rng,0,0,800,384,3800)
}

function carousel(c:Ink){
  // Amber window of a nitrogen purged load port, including a full wafer boat.
  dot(c,0,43,154,239,'#142237')
  plate(c,7,47,141,219,'#617a90')
  plate(c,14,54,126,38,'#a9bec6')
  sign(c,24,79,'LP  02',18,'#1d384a')
  vent(c,102,63,28,18)
  plate(c,14,97,126,143,'#243848')
  dot(c,19,102,116,129,gradient(c,102,129,'#c36a2b','#5b3741','#301f37'))
  for(let i=0;i<6;i++)dot(c,22+i*20,102,5,124,'#f9843871')
  for(let i=0;i<3;i++){
    dot(c,33+i*42,111,4,110,'#e6a55b')
    dot(c,38+i*42,111,5,110,'#502940')
  }
  for(let i=0;i<10;i++){
    const y=208-i*8
    oval(c,[76,y+2],43,11,'#2e192f')
    oval(c,[76,y],43,11,'#f69b43')
    oval(c,[76,y-1],42,10,alloy(c,33,86,'#703648','#eb8845','#a95140','#fdca62'))
    dot(c,31,y,9,2,'#dda050');dot(c,114,y,8,2,'#ffcc75')
  }
  for(const i of [24,124]){
    dot(c,i,108,6,115,'#793b3c')
    dot(c,i,110,2,111,'#ffc269')
  }
  dot(c,20,106,114,3,'#ffd779')
  halo(c,[73,118],87,'#ffaa316b')
  poly(c,[[58,103],[87,103],[37,230],[21,230],[21,206]],'#fff2b125')
  poly(c,[[92,103],[102,103],[53,230],[45,230]],'#fff2b11d')
  for(let i=0;i<5;i++)lamp(c,25+i*12,248,7,3,i===0?'#ffb561':'#97f1ce')
  vent(c,94,245,36,10)
  for(let i=0;i<3;i++){
    const x=158+i*10
    duct(c,[[x+15,50],[x+15,81],[x,101],[x,253]],7,i===2?'#c5845c':'#6f91a2')
    for(let y=114;y<240;y+=44)dot(c,x-4,y,8,4,'#24374a')
  }
  plate(c,2,270,139,94,'#526f86')
  plate(c,12,279,119,73,'#34475d')
  vent(c,21,287,86,33,4)
  plate(c,110,307,12,19,'#aab6b2')
  sign(c,22,341,'02 / IN',11,'#9dafb4')
}
function metalTable(c:Ink){
  const rng=random(234)
  // Faceted extrusion of the main metrology tool, viewed slightly from above.
  poly(c,[[123,234],[650,182],[774,241],[774,352],[632,398],[192,388],[82,315],[82,255]],'#0b1c30')
  poly(c,[[91,264],[671,257],[761,307],[761,365],[645,395],[195,390],[91,316]],gradient(c,266,112,'#79929f','#394961','#19273b'))
  poly(c,[[92,272],[193,340],[193,391],[92,326]],'#1c3247')
  for(let i=0;i<8;i++){
    const x=194+71*i
    plate(c,x,320,68,74,i%2===0?'#405a71':'#496278')
    vent(c,x+8,327,50,10)
    dot(c,x+8,351,41,18,'#172c42')
    for(let j=0;j<4;j++)dot(c,x+10+j*6,354,4,3,j===1?'#efb37c':'#75bebb')
    dot(c,x+11,360,35,4,'#233c54')
    if(i%2===0)sign(c,x+8,381,'0'+(i+1),9,'#95b8c4')
  }
  poly(c,[[87,264],[226,185],[655,185],[769,248],[769,272],[658,332],[194,332]],'#22374c','#132137',2)
  poly(c,[[85,253],[216,181],[658,181],[770,243],[770,261],[657,321],[194,321]],gradient(c,181,130,'#547089','#adbfbc','#5f8195'),'#16273b',2)
  pen(c,[[86,253],[194,321],[657,321],[770,261]],'#b7d8d6',2)
  pen(c,[[87,260],[194,327],[657,327],[770,267]],'#6289a0',2)
  poly(c,[[111,253],[226,192],[651,192],[747,245],[747,256],[646,310],[199,310]],'#304b64','#506879',2)
  for(let x=196;x<682;x+=15)dot(c,x,314,6,2,'#162636')
  for(let x=200;x<694;x+=42)dot(c,x,197,30,4,'#142b42')
  for(let j=0;j<8;j++){
    pen(c,[[140+8*j,259+5*j],[178+8*j,241+5*j]],'#172e44',3)
    pen(c,[[140+8*j,258+5*j],[178+8*j,240+5*j]],'#7394a2',1)
  }
  texture(c,rng,198,197,475,172,1450)
  for(const [x,y] of [[220,296],[588,296],[609,289],[269,213],[300,203],[657,272]]){
    oval(c,[x,y],7,3,'#192e44');oval(c,[x,y-1],5,2,'#658797')
    dot(c,x-2,y-2,4,1,'#bad4d0')
  }
  // Recessed rails and twin impact guards.
  for(const i of [225,579]){
    dot(c,i,309,58,11,'#1c354d')
    for(let x=0;x<6;x++)poly(c,[[i+4+x*9,311],[i+8+x*9,311],[i+5+x*9,317],[i+1+x*9,317]],'#e4a456')
  }
}
export function cylinder(c:Ink,x:number,y:number,r:number,ry:number,h:number,body:Tone,top:Tone,edge='#0a1b30'){
  oval(c,[x,y+h+1],r+1,ry+1,edge)
  dot(c,x-r-1,y,r*2+2,h,edge)
  oval(c,[x,y+h],r,ry,body)
  dot(c,x-r,y,r*2,h,body)
  oval(c,[x,y],r,ry,edge)
  oval(c,[x,y-1],r-1,ry-1,top)
}
function turntable(c:Ink){
  const [x,y]=platform
  const body=alloy(c,x-148,296,'#182034','#53697b','#283646','#1e2d4d','#0b182a','#527785','#172939')
  const silver=alloy(c,x-145,290,'#334e65','#c4d5cc','#9eb2bc','#607687','#37516c','#adc2c8','#354661')
  oval(c,[x,y+26],163,62,'#0e203399')
  oval(c,[x,y+21],155,62,'#0d1f32cd')
  cylinder(c,x,y+11,147,60,25,body,'#758b9a')
  cylinder(c,x,y+8,148,60,7,silver,'#394e62')
  for(let i=0;i<60;i++){
    const angle=Math.PI*i/60,s=Math.sin(angle),a=Math.cos(angle)
    dot(c,x+144*a,y+18+s*60,Math.max(1,6*s),10,'#07162a')
    dot(c,x+144*a+1,y+19+s*60,Math.max(1,2*s),8,i%4===1?'#7cdacd':'#456078')
  }
  cylinder(c,x,y+4,141,57,6,'#5fcfc0','#748493')
  cylinder(c,x,y,137,56,6,silver,'#102136')
  oval(c,[x,y],132,53,body)
  oval(c,[x,y],128,52,'#101f30')
  for(let i=0;i<60;i++){
    const a=Math.PI*i/30
    const w=i%5?1.5:3
    oval(c,[x+133*Math.cos(a),y+54*Math.sin(a)-1],w,w*.55,i%5?'#a1c5c7':'#fdd093')
  }
}
function robotBase(c:Ink){
  const body=alloy(c,169,102,'#1b354d','#7293a1','#576d87','#1d3046','#112338')
  oval(c,[219,250],69,24,'#0a152d90')
  cylinder(c,219,240,53,19,12,body,'#6b8997')
  cylinder(c,219,230,47,16,9,'#23374e','#496178')
  cylinder(c,219,210,39,15,24,alloy(c,180,78,'#714138','#ffbc56','#d67838','#9c4632','#6c3230'),'#d99b53')
  cylinder(c,219,205,37,14,7,body,'#7a98a2')
  for(let i=0;i<6;i++)dot(c,199+i*6,227,3,5,'#273142')
  lamp(c,207,252,20,2,'#9afbd9')
}
function rack(c:Ink,order?:WaferOrder){
  // The inspection CRT receives the very same field as the planning tool.
  dot(c,647,60,153,201,'#142237')
  for(let i=0;i<4;i++)duct(c,[[798,58+i*8],[750,58+i*8],[727,84+i*8],[727,208]],6,'#819aa3')
  for(let i=0;i<3;i++)duct(c,[[704+i*12,172],[704+i*12,232],[741+i*12,274],[760+i*12,274],[760+i*12,380]],8,i?'#5c7792':'#bb7a56')
  plate(c,663,59,121,25,'#547487')
  sign(c,671,76,'QC / 08',11,'#c9e1de')
  lamp(c,741,68,8,4,'#ffa266');lamp(c,754,68,17,4,'#82f3ce')
  plate(c,647,88,140,122,'#a0b6bc')
  plate(c,653,94,126,98,'#344e66')
  dot(c,659,100,114,86,'#071c2a')
  const pic=canvas(512,384)
  drawReticle(pic.getContext('2d')!,order??{week:3,run:'shared',...suggestMask([{id:'mint',need:9},{id:'basalt',need:6},{id:'prism',need:4},{id:'forge',need:3}],3,'shared',1)},false)
  c.drawImage(pic,662,103,108,80)
  for(let y=103;y<183;y+=3)dot(c,662,y,108,1,'#04152e4b')
  dot(c,663,103,107,80,'#52e6bc22')
  poly(c,[[729,103],[752,103],[708,183],[682,183]],'#b3ffff20')
  for(let i=0;i<8;i++)dot(c,659+i*9,198,6,5,i===0?'#f8e397':'#375269')
  vent(c,748,197,23,7)
  plate(c,656,215,83,45,'#304a61')
  dot(c,662,221,71,31,'#0d2235')
  for(let i=0;i<5;i++){
    dot(c,666,224+i*5,57,2,'#1e4351')
    dot(c,666,224+i*5,[41,21,49,34,54][i],2,i===1?'#f4b965':'#65c7ba')
  }
  plate(c,698,289,100,94,'#537083')
  vent(c,707,301,76,23)
  plate(c,705,332,86,49,'#2b4056')
  lamp(c,716,339,17,3,'#ffc592')
  lamp(c,736,339,9,3,'#99cbd1')
  sign(c,715,362,'C / 248',10,'#92b7c1')
  lamp(c,617,92,10,4,'#c9fff4')
  plate(c,613,99,18,95,'#3d5770')
  for(let i=0;i<7;i++)dot(c,619,104+12*i,5,6,i===0?'#ffb178':'#668697')
}
function gantry(c:Ink,gold:boolean){
  for(const x of [328,570]){
    plate(c,x,45,35,149,'#465e77')
    dot(c,x+7,49,20,139,'#142e48')
    dot(c,x+9,49,7,139,'#8095a5')
    dot(c,x+15,49,2,139,'#a5bdc4')
    for(let i=0;i<13;i++)dot(c,x+21,51+i*11,3,6,'#7096a2')
    plate(c,x-6,172,47,19,'#8299a9')
    vent(c,x,177,20,8)
  }
  plate(c,303,17,316,43,'#536c80')
  plate(c,310,22,302,32,'#9ab2bb')
  dot(c,318,33,277,9,'#2e4a62')
  dot(c,318,34,275,3,'#c7d9d1')
  sign(c,320,50,'X   /   024',8,'#193048')
  for(let i=0;i<55;i++)dot(c,319+5*i,26,1,i%5?3:5,'#153649')
  dot(c,314,61,283,6,'#112b3d')
  dot(c,316,62,277,2,'#829fa6')
  lamp(c,325,69,50,2,gold?'#ffd896':'#cbfff6')
  lamp(c,549,69,50,2,gold?'#ffd896':'#cbfff6')
  dot(c,565,44,35,6,'#294962')
  for(let i=0;i<3;i++)lamp(c,569+10*i,46,6,2,i?'#8fffe4':'#ffbe75')
}
export function cleanRoom(order?:WaferOrder,gold=false){
  const background=canvas(cleanWidth,cleanHeight)
  const c=background.getContext('2d')!
  backdrop(c,gold)
  carousel(c)
  gantry(c,gold)
  metalTable(c)
  turntable(c)
  robotBase(c)
  rack(c,order)
  halo(c,[93,140],135,'#ffa3412a')
  halo(c,[454,127],196,gold?'#eeb05b16':'#6bfff517')
  halo(c,[719,144],78,'#5fdfcb1f')
  const foreground=canvas(cleanWidth,cleanHeight),f=foreground.getContext('2d')!
  // Foreground safety glass and a narrow reflection along its top edge.
  dot(f,0,357,800,27,'#0c223867')
  dot(f,0,358,800,1,'#f5fff17c')
  dot(f,0,361,800,2,'#4daabb4d')
  for(const x of [88,646])poly(f,[[x,357],[x+64,357],[x+36,384],[x-28,384]],'#acced712')
  dot(f,0,0,800,384,alloy(f,0,800,'#07113080','#10243900','#09223e00','#09233d00','#0b1d3b00','#0c1e3900','#07152d66'))
  dot(f,0,315,800,69,gradient(f,315,69,'#0c152a00','#06132873'))
  return {background,foreground,disc:silicon(order)}
}
export type Room=ReturnType<typeof cleanRoom>
