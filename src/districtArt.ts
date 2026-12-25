import {canvas,dot,halo,oval,pen,poly,random,wash} from './isometric.ts'
import type {Ink,Point} from './isometric.ts'
import {cityWidth as w,cityHeight as h,tree} from './districtSky.ts'
import {departments} from './venture.ts'
import type {Site} from './venture.ts'
import type {SiteLevels,Storey} from './district.ts'

const designs={
  bay:{width:151,depth:112,rise:28,base:'#287071',roof:'#a3c7c7',fascia:'#d0d5cc',spark:'#92f4d6',floor:'#768f9c'},
  river:{width:176,depth:99,rise:25,base:'#ab5140',roof:'#d19671',fascia:'#b44d3f',spark:'#ffbf77',floor:'#9e8b7d'},
  reef:{width:125,depth:130,rise:26,base:'#2a6581',roof:'#e9eee5',fascia:'#d4e6e6',spark:'#65eaff',floor:'#7c9eab'},
  island:{width:111,depth:100,rise:33,base:'#59577a',roof:'#827996',fascia:'#efc088',spark:'#ffcb96',floor:'#846785'}
}
type Layout={night:boolean,site:Site,rows:SiteLevels,proposed?:boolean,focus?:number}

function drawLand(c:Ink,site:Site,night:boolean){
  const s=designs[site]
  const ink=night?'#172b43':'#213951'
  const sea=site==='reef'||site==='island'
  const deep=night?'#14223a':'#27394f'
  const curb=night?'#576a85':'#b4b8bf'
  const maxX=640
  // The quay runs across both lower corners, with the boulevard beyond the
  // service lane. Keep the roof and every window above this layer.
  for(const flip of [false,true]){
    // Clip the two mirrored pavements at the boulevard's centreline. The
    // far corner must never overpaint oncoming cars or the other curb.
    c.save()
    c.beginPath();c.rect(flip?w/2:0,0,w/2,h);c.clip()
    c.save()
    if(flip){c.translate(maxX,0);c.scale(-1,1)}
    poly(c,[[0,sea?236:205],[290,172],[512,262],[400,391],[0,361]],ink)
    poly(c,[[0,sea?234:201],[290,170],[460,238],[408,364],[0,346]],night?'#294058':s.floor)
    pen(c,[[0,sea?234:201],[290,170]],curb,2)
    for(let j=0;j<7;j++){
      const x=j*37+10,y=(sea?234:201)-(sea?64:31)/290*x
      dot(c,x,y,6,3,ink)
      dot(c,x+2,y-4,2,5,deep)
      dot(c,x+1,y-6,4,3,'#ffe491')
      if(night)halo(c,[x+3,y-5],9,'#ffeab68a')
    }
    poly(c,[[-3,222],[335,358],[302,407],[-3,269]],deep)
    pen(c,[[-3,222],[335,358]],curb,3);pen(c,[[-3,269],[335,405]],curb,2)
    for(let i=0;i<14;i++)pen(c,[[i*22,244+i*9],[i*22+12,249+i*9]],'#fff0c66f',2)
    for(let i=0;i<8;i++){
      const x=92+i*4,y=265+i*1.62
      pen(c,[[x,y],[x-33,y+12]],'#f9efc780',2.5)
    }
    const u=flip?33:183,v=234+u*.404
    poly(c,[[u-14,v],[u+9,v+9],[u+18,v+5],[u-5,v-4]],'#060b2561')
    poly(c,[[u-15,v],[u+7,v+8],[u+15,v+5],[u+15,v-1],[u-15,v-7]],flip?'#cd654d':'#80a4b6',ink)
    poly(c,[[u-15,v-6],[u+7,v+2],[u+15,v-1],[u-7,v-9]],flip?'#ffbf78':'#dfe5de')
    poly(c,[[u-8,v-8],[u+3,v-4],[u+10,v-6],[u-1,v-10]],'#233953')
    oval(c,[u-8,v+2],2.4,3,deep);oval(c,[u+3,v+7],2.4,3,deep)
    for(let i=0;i<3;i++)tree(c,[24+i*32,297+i*11],night,site,53+i+Number(flip))
    const q=sea?228:195
    const shade=night?'#285359':site==='river'?'#9e6843':'#397569'
    for(let n=1;n<=19;n++){
      const x=32+n*6,y=q-(sea?62:30)/290*x+13
      dot(c,x,y,6,4,night?'#223944':'#2b504e')
      dot(c,x,y-2,6,3,wash(shade,n%3*10))
      dot(c,x+1,y-3,5,1,wash(shade,48))
    }
    for(let j=0;j<3;j++)tree(c,[70+j*27,q-(sea?65:40)/290*(70+j*27)+8],night,site,108+j)
    for(let n=1;n<14;n++)dot(c,n*9,q-(sea?63:30)/290*n*9+18,5,1,curb)
    c.restore()
    c.restore()
  }
}

export function estate({night,site,rows,proposed=false,focus}:Layout){
  const art=canvas(w,h),c=art.getContext('2d')!
  const style=designs[site]
  const {base,spark,width:A,depth:B,rise}=style
  const river=site==='river',reef=site==='reef',island=site==='island'
  const tint=(col:string)=>night?wash(col,-42):col
  const roof=tint(style.roof),trim=tint(style.fascia),ink='#17263d'
  const height=rows.floors.length
  const count=Math.max(1,height)
  const slope=.422
  const scale=Math.min(1.17,282/((A+B)*slope+rise*count+(reef?67:river?51:45)))
  const startX=w/2+(A-B)*scale*.46
  const startY=h-52-(1-scale)*13
  drawLand(c,site,night)
  c.save()
  c.translate(startX,startY);c.scale(scale,scale)
  const p=(u:number,v:number,z=0):Point=>[v-u,-(u+v)*slope-z]
  const line=(a:Point,b:Point,color:string,stroke=1)=>pen(c,[a,b],color,stroke)
  function slab(u:number,v:number,a:number,b:number,z:number,d:number,color:string,left=wash(color,-26),right=wash(color,-64)){
    const end=z+d
    if(d){
      poly(c,[p(u,v,z),p(u+a,v,z),p(u+a,v,end),p(u,v,end)],left,ink)
      poly(c,[p(u,v,z),p(u,v+b,z),p(u,v+b,end),p(u,v,end)],right,ink)
    }
    poly(c,[p(u,v,end),p(u+a,v,end),p(u+a,v+b,end),p(u,v+b,end)],color,ink)
  }
  const pier=night?'#364666':style.floor
  slab(-38,-38,A+79,B+79,-13,10,pier)
  slab(-34,-34,A+70,B+70,-3,3,tint(wash(style.floor,28)))
  for(let k=-30;k<B+30;k+=12)line(p(-30,k),p(A+30,k),'#24354b30')
  for(let k=-30;k<A+30;k+=12)line(p(k,-30),p(k,B+30),'#24354b30')
  function shrubs(u:number,v:number,amount:number,dx:number,dv:number){
    for(let i=amount-1;i>=0;i--){
      slab(u+i*dx-10,v+i*dv-10,21,21,0,4,tint('#476558'))
      tree(c,p(u+i*dx,v+i*dv,4),night,site,32+i)
    }
  }
  shrubs(A+19,17,4,0,24);shrubs(12,B+18,4,24,0)
  slab(-16,-5,A+26,B+20,0,1,'#172e4894',ink,ink)
  slab(-6,-6,A+12,B+12,1,6,roof)
  for(let i=3;i>=0;i--)slab(-6-4*i,-5-4*i,35+i*4,36+i*4,6-i*1.32,1.68,tint('#c0c9ce'))
  const D=8
  let z=D
  function level(data:Storey|undefined,extra:boolean){
    const selected=data&&data.index===focus
    const faint=focus!==undefined&&!selected
    const material=extra?'#598295':trim
    const soffit=selected?spark:extra?'#9ae8eb':wash(material,-19)
    const win=rise-(river?11:12)
    const leftSeats=Math.ceil((data?.seats??10)*A/(A+B))
    const r=random(12+z)
    for(const left of [true,false]){
      const length=left?A:B
      const pt=(a:number,b:number)=>left?p(a,0,z+b):p(0,a,z+b)
      function rect(x:number,end:number,start:number,d:number,tone:string){
        poly(c,[pt(x,start),pt(end,start),pt(end,start+d),pt(x,start+d)],tone)
      }
      const trimFace=left?material:wash(material,-36)
      rect(0,length,0,rise,left?tint(base):tint(wash(base,-33)))
      rect(0,length,0,2,ink)
      rect(0,length,1,2,trimFace)
      rect(1,length-1,4,win+2,ink)
      const count=left?leftSeats:(data?.seats??10)-leftSeats
      const step=(length-10)/count
      for(let i=0;i<count;i++){
        const a=5+i*step
        const b=a+step-2.2
        const dept=data?.jobs[i+(left?0:leftSeats)]
        const glow=dept?departments[dept].color:''
        const tint=glow||(night?'#18314f':left?'#386283':'#204566')
        rect(a,b,5,win,tint)
        rect(a,b,5,3,glow?wash(glow,-35):'#1b3f62')
        rect(a,b,win+3,2,glow?'#fff9ef9c':'#a1deed67')
        if(glow){
          rect(a+2,b-1,6,3,'#03193256')
          rect(a+1,a+6,8,4,'#263756ac')
          if(b-a>16)rect(b-9,b-3,8,4,'#18283f99')
          if(night)halo(c,pt((a+b)*.5,win*.8),17,glow+'45')
        }else{
          poly(c,[pt(a,6),pt(a+3,6),pt(Math.min(a+13,b),5+win),pt(Math.min(a+8,b),5+win)],'#83c9f53d')
          if(r()>.7)rect(a+2,b-3,7,2,'#13264282')
        }
        if(b-a>11)rect((a+b)*.5,(a+b)*.5+1,5,win,'#0a254580')
        if(!island)rect(a,b,win*.58+4,1,'#16334c8c')
        if(island)rect(a-2,a-.7,3,rise-3,spark)
        if(river){rect(a+1,a+4,win+7,1.6,'#552929');rect(a+5,a+8,win+7,1.6,'#552929')}
        if(reef){rect(a-3,a-.7,2,rise-2,'#a2d9dd');rect(a-4,a-2,2,rise-2,'#227589')}
      }
      for(const x of [0,length-4])rect(x,x+4,1,rise-1,trimFace)
      rect(0,length,rise-4,3,left?soffit:wash(soffit,-35))
      line(pt(0,rise),pt(length,rise),selected?'#fffbd5':ink,1.3)
      if(selected||extra||night)line(pt(0,rise-2),pt(length,rise-2),spark,selected?3:1)
      if(faint)rect(0,length,1,rise-1,'#0e1c358e')
      if(extra){
        c.save();c.setLineDash([5,3])
        pen(c,[pt(0,0),pt(length,0),pt(length,rise),pt(0,rise),pt(0,0)],'#d1fbff',1.94)
        c.restore()
      }
    }
    z+=rise
  }
  for(const deck of rows.floors)level(deck,proposed&&deck===rows.floors.at(-1))
  if(!height){
    c.save();c.globalAlpha=.57;level(undefined,true);c.restore()
    c.save()
    c.setLineDash([6,4])
    poly(c,[p(0,0,z),p(A,0,z),p(A,B,z),p(0,B,z)],'#9be6ff3a','#cceffe',2)
    c.restore()
  }else{
    slab(-4,-4,A+8,B+8,z,3,roof)
    slab(3,3,A-6,B-6,z+3,2,tint(wash(style.roof,-27)))
    z+=5
    const rim=(a:number,b:number,z:number,l:number)=>{
      const y=p(a,b,z)
      const v=p(a+l,b,z)
      line(y,v,ink,2.4);line([y[0],y[1]-1],[v[0],v[1]-1],spark,1.2)
      for(let j=0;j<=4;j++)line(p(a+j*l/4,b,z-6),p(a+j*l/4,b,z),ink,.93)
    }
    rim(3,B-4,z+6,A-8)
    if(reef){
      // Geodesic weather dome on a raised circular turntable.
      const at=p(67,68,z)
      const [x,y]=at
      oval(c,at,51,19,ink)
      oval(c,[x,y-5],51,19,tint('#6ebfcc'))
      oval(c,[x,y-7],47,17,'#234c69')
      const center:Point=[x,y-9]
      c.save();c.translate(...center)
      const surface=c.createRadialGradient(-15,-32,0,-9,-23,51)
      surface.addColorStop(0,'#fffdea');surface.addColorStop(.53,night?'#98c7da':'#ccf0fc');surface.addColorStop(1,'#40759d')
      c.beginPath();c.arc(0,0,43,Math.PI,Math.PI*2);c.ellipse(0,0,43,14,0,0,Math.PI)
      c.fillStyle=surface;c.fill();c.strokeStyle='#346378';c.stroke()
      c.clip()
      for(let a=-48;a<10;a+=11)for(let b=-59;b<58;b+=16){
        const x=b+(a%2?8:0)
        pen(c,[[x,a],[x+8,a+11],[x+16,a],[x,a]],'#45718c62',.9)
      }
      c.restore()
      for(const k of [0,1,2]){
        const u=68+k*14
        slab(u,10,11,16,z,3,'#365682')
        line(p(u,18,z+3),p(u+11,18,z+3),'#80b5d4')
      }
      slab(14,13,20,18,z,9,roof)
      for(let j=0;j<3;j++)line(p(15,16+j*4,z+9),p(32,16+j*4,z+9),ink,1.7)
    }else if(river){
      for(let i=3;i>=0;i--){
        const a=10+i*32
        poly(c,[p(a,8,z),p(a+27,8,z+16),p(a+27,8,z)],trim,ink)
        poly(c,[p(a,8,z),p(a+27,8,z+16),p(a+27,82,z+16),p(a,82,z)],tint('#bebfb9'),ink)
        for(let j=0;j<6;j++){
          const b=12+j*11
          poly(c,[p(a+7,b,z+5),p(a+20,b,z+13),p(a+20,b+7,z+13),p(a+7,b+7,z+5)],'#40759a','#1b3e52')
          line(p(a+7,b+1,z+5),p(a+20,b+1,z+13),'#addcf5')
        }
      }
      for(const i of [0,1]){
        const u=A-17,v=B-22-i*32
        slab(u,v,10,10,z,49,tint('#b7afa2'))
        for(let j=0;j<3;j++)slab(u-.44,v-.4,11,11,z+24+j*9,4,'#ed794f')
        slab(u-1,v-1,12,12,z+49,2,'#323949')
        halo(c,p(u+2,v+6,z+51),11,'#ff784f60')
      }
    }else if(island){
      slab(36,28,62,62,z,10,tint('#395982'))
      for(let j=0;j<5;j++){
        const a=36+j*11
        const ht=11+j*6
        slab(a,36,7,48,z+9,ht,tint('#a7bddc'),night?'#476497':'#7890b8')
        for(let j=1;j<6;j++)line(p(a,36+j*8,z+10),p(a,36+j*8,z+ht+9),j%2?'#5e9fcb':'#e0bfaa',1.6)
        for(let j=1;j<ht/8;j++)line(p(a,36,z+9+j*8),p(a,84,z+9+j*8),'#2a364d')
        line(p(a,36,z+10),p(a,36,z+ht+9),spark,1.6)
        line(p(a,36,z+9+ht),p(a,84,z+9+ht),spark,2)
      }
      for(let i=0;i<3;i++)tree(c,p(13+i*20,11,z),night,site,3+i)
      for(let i=0;i<2;i++)slab(9,42+i*18,16,17,z,3,'#96d2e0')
    }else{
      for(let i=0;i<5;i++){
        const u=10+i*16
        slab(u,10,13,42,z,4,'#214165')
        line(p(u+6,10,z+4),p(u+6,52,z+4),'#4879ad')
        for(let j=1;j<4;j++)line(p(u,10+j*10,z+4),p(u+13,10+j*10,z+4),'#608eaa')
      }
      slab(12,61,57,38,z,18,roof)
      for(const a of [26,51]){
        const [x,y]=p(a,79,z+18)
        oval(c,[x,y],11,5,ink)
        oval(c,[x,y],8,4,'#69899c')
        oval(c,[x,y],4,2,ink)
      }
      slab(101,12,33,66,z,3,tint('#547e63'))
      for(let i=0;i<3;i++)tree(c,p(116,22+i*20,z+3),night,site,5+i)
      const x=86,y=77
      slab(x,y,7,6,z,32,tint('#697991'))
      line(p(x-7,y,z+25),p(x+12,y,z+25),ink,2)
      dot(c,...p(x+4,y,z+35),3,4,'#ff835d')
    }
  }
  // Entry portico stays below the first occupied row of windows.
  slab(-14,-15,33,35,7,5,trim)
  slab(-11,-11,24,23,11,6,tint('#476d87'))
  slab(-16,-16,38,38,17,2,roof)
  line(p(-16,-16,19),p(-16,22,19),spark,2)
  for(let j=0;j<6;j++){
    const u=-14+j*6.5
    line(p(u,-15,19),p(u,20,19),wash(trim,-27),1.5)
  }
  for(const u of [-11,14]){
    line(p(u,-13,8),p(u,-13,18),ink,2)
    line(p(-14,u,8),p(-14,u,18),ink,2)
  }
  for(const j of [-8,-2,5,10])line(p(-12,j,11),p(-12,j,16),'#fff3cd',1.6)
  for(const i of [-1,1]){
    const a=i<0?A-20:-26,b=i>0?B-18:-26
    const light=p(a,b,36)
    line(p(a,b),light,ink,2.5)
    dot(c,light[0]-5,light[1]-1,11,3,tint('#fee8ba'))
    if(night)halo(c,light,27,'#ffd58abb')
  }
  if(river){
    for(let i=3;i>=0;i--){
      const a=39+i*28
      slab(a,-26,25,18,0,13,i%2?'#e98053':'#64b6b1')
      for(let j=1;j<=6;j++)line(p(a+j*3.5,-26,2),p(a+j*3.5,-26,12),'#352f488f')
    }
  }else shrubs(52,-18,island?2:3,26,0)
  shrubs(-18,43,2,0,25)
  if(reef||site==='bay'){
    slab(-17,80,9,28,0,23,'#445c72')
    const t=(y:number,z:number)=>p(-17,y,z)
    pen(c,[t(82,12),t(88,12),t(90,17),t(94,7),t(98,14),t(101,12),t(106,12)],spark,2.34)
  }
  c.restore()
  return art
}
