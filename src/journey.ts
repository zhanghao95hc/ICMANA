import { coast, frame, has, outfitArt, profiles } from './model.ts'
import type { Beat, Game } from './model.ts'
import { targetMet } from './coast.ts'
import { allVerdicts } from './sequel.ts'
import { qualified, serviceTotals } from './service.ts'
import { souvenirLine } from './afterHours.ts'

// The island delivery still gets its own receipt. A company's final story is
// decided by its whole run, independent from the relationship ending.
export const futures=[
  {title:'听见整座城',badge:'回声',hint:'三个型号都通过验收，找齐三次调查的真相，曾在同一周点亮至少四段灯路。',
    text:'临津的有轨电车换了报站声。先是浪花，再是两下车轮，最后一声鸟鸣。每天早上七点，有人专门多坐一站。'},
  {title:'沿岸长明',badge:'同行',hint:'三个型号都通过验收。保留一点未完成的调查或灯路。',
    text:'船上用微澜，桥上用回响，芦苇荡里藏着候鸟。第一批回来实习的学生，已经能在一天之内坐车坐船，把三样都摸个遍。'},
  {title:'永远有人接听',badge:'守候',hint:'完成至少一次验收，仍有型号未通过。旧型号合计做满六次现场维保。',
    text:'三张验收单没能全盖上章。倒是那张边角卷起来的售后电话表，传遍了沿岸的值班室。旧机器还在用，电话也没换过。'},
  {title:'迟开的那扇窗',badge:'再试',hint:'微澜错过验收，候鸟按期达标。维保少于六次。',
    text:'第一份没签成的验收单一直贴在玻璃上。折青的报告寄到那天，大家把旧纸揭下来，才发现窗外的树已经高过了屋顶。'},
  {title:'慢车靠站',badge:'落脚',hint:'至少有一款芯片达标，仍有未完成的验收。没有触发维保或后来居上的故事。',
    text:'我们收下盖过章的单子，也抄下没过关的那几行。次日早班车到站，提着工具箱的人还是从同一个车门下来。'},
  {title:'明早照常开门',badge:'留白',hint:'保住公司直到第 32 周，三个交付目标都没有达成。',
    text:'最后一份报告也退了回来。值班表上，周一那一栏还是满的。有人在底下又添了一行，问谁来顺路带早饭。'}
]
export function companyResult(g:Game){
  const old=g.products??[]
  // Legacy standalone saves have no earlier reports. Never fabricate three
  // full deliveries for them, or hide the ending they had already unlocked.
  if(!coast(g)||g.week!==32||g.cash<0||has(g,'closed')||old.length!==2)
    return {title:g.ending,text:allVerdicts[g.ending]??''}
  const count=old.filter(qualified).length+Number(targetMet(g))
  if(count===3)return has(g,'fix')&&has(g,'synced')&&has(g,'oldTape')&&has(g,'lights-4')?futures[0]:futures[1]
  if(!count)return futures[5]
  if(serviceTotals(g).visits>=6)return futures[2]
  return !qualified(old[0])&&targetMet(g)?futures[3]:futures[4]
}
export function companyFinale(g:Game):Beat[]{
  if(g.week!==32||!coast(g)||has(g,'closed')||g.cash<0)return []
  const out:Beat[]=[]
  const stalls=g.evenings?.filter(e=>e.kind==='festival')??[]
  const last=stalls.find(s=>s.id===g.partner)??stalls.at(-1)
  if(last){
    out.push(frame('lanterns','临津 · 码头灯市','narrator',has(g,'lights-8')?
      '我们到岸的时候，八处灯刚好连成一个圈。船长认出了自己的汽笛，吵着要再绕一圈。':
      '下船时已过了收摊的点，栈道上却给我们留了一路的灯。'))
    out.push(frame(outfitArt(last.id,'festival'),'散场以后 · '+profiles[last.id].name,'narrator',souvenirLine(g,last.id)))
  }
  const ending=companyResult(g)
  if(ending.title!==g.ending){
    const place='弦光微电 · 又一个周一'
    out.push(frame('exhibit',place,'narrator','上班第一天买的那颗空壳，还在沈知微的抽屉里。她把它搁在三块板子旁边。'),
      frame('exhibit',place,'shen','再猜一回。这颗芯片值多少钱？'),
      frame('exhibit',place,'me',g.company.initialEnding==='搁浅的样片'||g.company.initialEnding==='另一条航线'?'两块六。没扔，真好。':'两块六。那天你付的，我还欠着呢。'),
      frame('exhibit',place,'shen','楼下涨到三块了。走吧，买下一颗。'),
      frame('exhibit',place,'narrator',ending.text))
  }
  return out
}
