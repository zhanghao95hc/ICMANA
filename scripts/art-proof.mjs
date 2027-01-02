import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {featured,profiles,staffIds,people} from '../src/model.ts'
import {artKey,avatarFrame,portraitX} from '../src/portrait.ts'
import {dressArt,stylesFor} from '../src/wardrobe.ts'
const dir=process.env.PROOF_DIR||'output/playwright/art-proof'
await mkdir(dir,{recursive:true})
const b=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const p=await b.newPage({viewport:{width:1216,height:960},offline:true})
const url=s=>pathToFileURL(resolve('public',s)).href
let photos=0
async function shot(name,html,columns,width,height){
  const path=join(dir,name+'.html')
  await writeFile(path,'<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#111d30;display:grid;grid-template-columns:repeat('+columns+',1fr);color:#ddedfa;font:13px/22px Microsoft YaHei UI;text-align:center}section{background:#1b2a41;margin:2px 3px;padding:3px}aside{display:flex;justify-content:space-around;align-items:center;margin-top:3px}img{display:block}i{display:block;width:88px;height:88px;border:1px solid #ffd8b4;overflow:hidden;position:relative;border-radius:50%}i img{position:absolute;top:-6%;height:235%;width:100%;object-fit:cover}article{height:108px;width:58px;overflow:hidden;position:relative}article img{position:absolute;top:0;width:192px;height:108px}main{display:flex}main img{width:64px;height:64px;object-fit:none}main span{width:106px;line-height:60px}</style>'+html)
  await p.setViewportSize({width,height})
  await p.goto(pathToFileURL(resolve(path)).href)
  await p.evaluate(async()=>{await Promise.all([...document.images].map(im=>im.decode()))})
  assert.equal(await p.locator('img').evaluateAll(all=>all.some(img=>!img.naturalWidth)),false)
  await p.screenshot({path:join(dir,name+'.png'),fullPage:true})
}
try{
  for(const edition of ['family','original']){
    let tiles=[]
    for(const id of featured)for(const m of stylesFor(id,edition)){
      const crop=avatarFrame(id,m,edition)
      const x=portraitX(id,m,edition),photo=artKey(dressArt(id,m),edition)
      const thumb=url('proofs/'+photo+'.webp'),full=url('art/'+photo+'.webp')
      photos++
      tiles.push('<section>'+profiles[id].name+' · '+m+' '+x+'<aside><article><img src="'+full+'" style="left:'+(29-1.92*x)+'px"></article><i><img src="'+thumb+'" style="top:'+crop.top+'%;height:'+crop.height+'%;object-position:'+crop.position+'% top"></i></aside></section>')
    }
    for(let n=0;n<tiles.length;n+=42)await shot(edition+'-'+n,tiles.slice(n,n+42).join(''),7,1260,150)
  }
  const actors=[...people,...staffIds]
  await shot('poses',actors.map(id=>'<main><span>'+profiles[id].name+'</span>'+Array.from({length:9},(_,ix)=>'<div style="width:118px;height:105px;overflow:hidden"><img style="width:315px;height:315px;object-fit:fill;transform:translate('+(-105*(ix%3))+'px,'+(-105*Math.floor(ix/3))+'px)" src="'+url('actors/'+id+'.webp')+'"></div>').join('')+'</main>').join(''),1,1180,1050)
  assert.equal(photos,216)
  console.log(b.version(),photos,'portrait + face pairs',actors.length,'sheets, 9 poses each, all decoded')
}finally{await b.close()}
