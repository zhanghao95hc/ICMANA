import { fairPlan } from './lantern.ts'
import { has, isFounder, isNewcomer, profiles, signed } from './model.ts'
import type { Identity, Game, Effect, Artwork } from './model.ts'
import { condition, currentFloor, furnishings, identities, stationedAt, workplace } from './workplace.ts'
import type { Floor, Kind } from './workplace.ts'
import { deskScene } from './management.ts'
import { finishedJobs } from './commissions.ts'
import { tunedCount } from './coast.ts'
import { scene, aside } from './scenes.ts'
import { flag } from './rules.ts'

type Wish={things:[Kind,Kind],request:string,thanks:string,idea:string,reply:string,skill:Effect}
export const wishes:Record<Identity,Wish>={
  shen:{things:['shelf','lamp'],request:'有几本老手册印得太小。我想挨着书架，再借一盏能照到纸面的灯。',
    thanks:'第八十三页。你看，前人也被这个噪声难住过。他在页边画了一只捂耳朵的猫。',idea:'把批注整理成一本实验手记。',reply:'那只猫放封面，版税给它买鱼。',skill:{rep:6,outreach:4}},
  xia:{things:['bench','water'],request:'我测波形一坐就是半天。最好伸个懒腰的工夫，就能接上水。',
    thanks:'今天我竟然喝光了一整壶水。顺手还把十六块板子测完了，奖励自己扭了个瓶盖。',idea:'卖一份测试夹具图纸给隔壁。',reply:'卖归卖，我给自己留了一套。别让他们把杯架也拆走。',skill:{cash:16}},
  xu:{things:['vinyl','sofa'],request:'我想在座位旁留个听唱片的角落。放张沙发，来客就不用站着等了。',
    thanks:'下午那位客人坐了两面唱片的时间，起身时才想起，哦，今天还有生意要谈。',idea:'在这里办一次试听会。',reply:'好。我总算能给那张生意谈不成也不想关的唱片翻个面了。',skill:{outreach:12}},
  lin:{things:['plant','lamp'],request:'我想看看灯光穿过龟背竹的叶子，在桌上能留下什么形状。',
    thanks:'灯亮着，叶子就投在我的草稿纸上。把影子转九十度，刚好留出一条很宽的路。',idea:'请她把这张图送去参展。',reply:'你替我写个名牌吧。作者那一栏，记得给龟背竹留一行。',skill:{rep:9}},
  chi:{things:['aquarium','shelf'],request:'我想把书和小鱼都留在身边。看完一章，就去看一眼它们。',
    thanks:'那条蓝色的小鱼又长大了。书上说它们认得人，我试了好几天，确认它只认饲料盒。',idea:'把多余的温控器改成配套产品。',reply:'行。头一批我先试。小鱼很挑剔，差一度都不行。',skill:{cash:20}},
  tao:{things:['coffee','flowers'],request:'我座位旁边，能同时拍到咖啡的雾气和绣球花吗？想试个长镜头。',
    thanks:'水汽散了，花还在。来接咖啡的人都凑过去闻了一下，只有你一个人记得替它浇水。',idea:'同意她把长镜头放到公司主页。',reply:'那就用最后一版，片尾能听到你去找抹布。',skill:{outreach:15}},
  du:{things:['shelf','partition'],request:'能给我一面屏风和一架资料吗？采购的报价单老是被路过的人瞥见。',
    thanks:'这回没人在我身后指着那串零问是不是写错了。安静下来，倒真让我找到一处多算的钱。',idea:'给供应商写一封对账信。',reply:'不用催，退回来了。对方还寄了份新的报价单，我先数数零。',skill:{cash:18}},
  cheng:{things:['board','coffee'],request:'想把现场问题画给大家看。旁边有咖啡就更好，我画图慢。',
    thanks:'我花了半天时间画接线图。结果旁边接咖啡的小姑娘说，她爸昨天也碰到这个问题。',idea:'请她爸爸过来做首位试用人。',reply:'他说可以，条件是咖啡归他，女儿少喝一点。',skill:{rep:8,outreach:5}},
  gao:{things:['server','partition'],request:'机柜别放太远。我想自己看指示灯，风扇的声音用屏风挡一挡。',
    thanks:'听不见风扇了，我今天居然准时下了班。以前总觉得机器还在转，人就不该走。',idea:'把空余机时租给校友。',reply:'我把周五晚上空出来。顺便约他们吃饭，谁迟到谁买单。',skill:{cash:23}},
  su:{things:['plant','sofa'],request:'想找个能看见绿叶和沙发的位置。谁在午睡，我替他把灯关了。',
    thanks:'今天有人在沙发上睡着。等我拿毯子过来，身上已经盖了三件外套。',idea:'提议每周都留一段午休时间。',reply:'我做张小牌子。下次谁在旁边打电话，就请他给大家买薄荷糖。',skill:{morale:16}}
}
export function wishState(g:Game,id:Identity,floor?:Floor){
  const town=stationedAt(g.company,id)
  const f=floor??currentFloor(g.company,town??'bay')
  const need=wishes[id]
  const details=condition(g.company,id,f)
  const requirements=need.things.map(kind=>({kind,title:furnishings[kind].name,ready:!!town&&details.nearby.includes(kind)}))
  const ready=requirements.every(r=>r.ready)
  const streak=g.wishes?.[id]??0
  const claimed=has(g,'thanks-'+id)
  return {requirements,ready,streak,claimed,claimable:streak===2&&!claimed&&!!town,town}
}
export function checkDesks(g:Game){
  for(const id of identities){
    const state=wishState(g,id)
    if(state.streak===2)continue
    if(!state.ready){
      if(g.wishes)delete g.wishes[id]
      continue
    }
    const next=state.streak===1?2:1
    g.wishes??={}
    g.wishes[id]=next
    g.entries.push('心愿 · '+profiles[id].name+'　'+(next===2?'布置已保持两周 · 在经营简报中收取回礼':'已满足 1 / 2 周 · 下周保持布置'))
  }
}
export function thank(g:Game,id:Identity){
  if(!identities.includes(id)||g.phase!=='plan'||!wishState(g,id).claimable)return g
  const n=structuredClone(g),need=wishes[id]
  flag(n,'thanks-'+id)
  const art:Artwork=`${id}-cover`
  const socialize:Effect={morale:9,...(isFounder(id)||isNewcomer(id)?{bonds:{[id]:8}}:{rep:4})}
  const home=n.company.workplace=workplace(n.company)
  const before=home.mood[id]??65
  const mood=home.mood[id]=Math.min(100,before+10)
  n.entries.push(profiles[id].name+'的回礼　心情 '+signed(mood-before))
  return deskScene(n,scene(art,id,{place:'工位心愿 · '+profiles[id].name,lines:[
    aside('那两件家具摆好整整两周后，'+profiles[id].name+'把一张写着我名字的小纸条放在桌上。'),need.thanks
  ],ask:'今天还剩一点时间，怎么用？',answers:[
    [need.idea,need.skill,need.reply],
    ['留给大家，一起歇一会儿。',socialize,aside('纸条背面多了几笔。原来是一张下午茶的点单，最上面那一行特地留给了我。')]
  ]}))
}
export function rewards(g:Game){
  return [
    {kind:'owl',goal:1,progress:finishedJobs(g),title:'完成客户委托'},
    {kind:'greenhouse',goal:3,progress:identities.filter(p=>g.wishes?.[p]===2).length,title:'实现员工心愿'},
    {kind:'starfish',goal:2,progress:has(g,'lights-2')?2:fairPlan(g).count,title:'点亮港口灯路'},
    {kind:'lighthouse',goal:3,progress:tunedCount(g),title:'完成海岛调谐'},
    {kind:'waferLamp',goal:1,progress:Number(!!g.growth?.record?.stamps.shuttle),title:'首次签收拼片'},
    {kind:'nightFrame',goal:1,progress:Number(!!g.dates?.visits.length),title:'首次短讯赴约'},
    {kind:'console',goal:1,progress:Number(!!Object.keys(g.growth?.rigs??{}).length),title:'首次安装设备'}
  ] as const
}
export function deliverRewards(g:Game){
  for(const r of rewards(g)){
    if(r.progress<r.goal||has(g,'collection-'+r.kind))continue
    flag(g,'collection-'+r.kind)
    const home=g.company.workplace=workplace(g.company)
    for(const f of Object.values(home.floors))f.owned[r.kind]=1
    g.entries.push('收藏 · '+furnishings[r.kind].name+'　两城各获一件。打开「装修布置 → 仓库」摆放')
  }
}
