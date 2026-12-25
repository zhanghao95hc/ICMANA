import { futures } from './journey.ts'
import { epilogueTitle, leads } from './model.ts'
import type { Game, World } from './model.ts'
import { promiseName } from './keepsake.ts'

type Trail={name:string,badge:string,hint:string}
const road=(name:string,badge:string,hint:string):Trail=>({name,badge,hint})
const pages:Trail[][]=[
  [
    road('灯火入港','内湾','按内湾试点合同，交付至少 72 批，良率达到 78%。保留三十二秒的谜团。'),
    road('驶向远海','南屿','接下远海专线，交付至少 100 批，良率达到 86%。暂不解开杂音之谜。'),
    road('听见潮汐','调查','查完四条线索并推理正确。第 8 周流片，合同达标，口碑至少 60，士气至少 45。'),
    road('小批试航','样机','流片后至少发出一批货，交付总量或良率还差一点。'),
    road('另一条航线','转向','错过流片时，接下授权相关的工作或整理技术授权文档，三项研发都达到 65%。'),
    road('留在实验室','留样','完成流片，在交期前未曾交付。可以把样片留在实验室。'),
    road('搁浅的样片','延期','流片窗口关闭，到第 12 周仍未流片，也未满足技术授权条件。'),
    road('散场之后','告别','微澜交付前在周末资金不足时结束经营。先留一份存档就能再试一次。')
  ],[
    road('桥上有灯','试点','铁路桥试点交付 120 批，认证 80%。把校时留给检修班。'),
    road('沿江站站停','沿江','全线部署交付 155 批，认证 90%。不提交校时。'),
    road('一间办公室','临津','交付与认证都达标，解开八毫秒之谜，第 22 周只保留临津总部。'),
    road('江畔开窗','栖川','达标并校时，保留栖川分部。试着暂缓建设桥头试验站。'),
    road('双城来信','联名','达标且校时成功。栖川分部有人、已建桥头试验站，知名度和士气都达到 45。'),
    road('迟到的货箱','装车','拿到可靠性认证，已交付至少一批，直到末周也没发够合同要求的数量。'),
    road('过桥以前','认证','交付过一批或更多样片，可靠性认证还没有达到合同要求。'),
    road('空白交接单','站台','回响验收时交付量保持为零。试试只做踏查和认证，不安排量产。'),
    road('末班停运','告别','桥检期间因周末现金短缺而停业。')
  ],[
    road('潮汐年鉴','普查','满足潮间带普查的三个条件，留下灯塔那盘未解的磁带。'),
    road('风过双拱','联测','满足外海联测的三个条件，暂时不查灯塔里的声音。'),
    road('四点二十二分','耳机','合同达标，找到旧磁带后给老人做一副耳机。留一座站不调谐。'),
    road('重新点名','重逢','合同达标，找到旧磁带后约大家回来重录。留一座站不调谐。'),
    road('候鸟归航','归航','合同达标，六座站全部调谐，找回旧磁带。上船前士气至少 50。'),
    road('最后一箱','外售','站点和录音都达到要求，建站时多留了一些货，外售未达标。'),
    road('空着的两格','电池','监测站数量达到要求，有效录音不足。试着在末周才架站。'),
    road('散落的绿灯','离岛','合同验收时，建成的监测站少于规定数量。'),
    road('留给下一班船','告别','海岛联测期间因周末现金短缺而停业。')
  ],[],[
    road('三十二秒','临津调查','前 12 周走访四处现场，打开示波器，选中真正的干扰源。'),
    road('八毫秒','栖川校时','与两位同伴分别踏查。注意校准波和车轮峰的区别，回到量产中心校时。'),
    road('四点十七分','折青旧事','去折青灯塔建站。调好任意三座站后查找那段反复出现的声音。'),
    road('两个人的末班车','两张车票','让杜若和程屿同时在职，读完两封来信，默契达到 6。替他们值班一次。'),
    road('知己同行','两张车票','杜若与程屿的默契达到 6 并读完来信后，把两张假条分别交给他们。')
  ]
]
export const volumes:{title:string,art:World,place:string,span:string,rows:Trail[]}[]=[
  {title:'微澜验收',art:'city',place:'临津港',span:'第 1 — 12 周',rows:pages[0]},
  {title:'回响验收',art:'qichuan',place:'栖川大桥',span:'第 13 — 22 周',rows:pages[1]},
  {title:'候鸟验收',art:'homeward',place:'折青群岛',span:'第 23 — 32 周',rows:pages[2]},
  {title:'私人来信',art:'garden',place:'寄给你的信',span:'后日谈与明信片',rows:pages[3]},
  {title:'共同记忆',art:'train',place:'路过的风景',span:'三次调查与两张车票',rows:pages[4]},
  {title:'公司去向',art:'exhibit',place:'弦光微电',span:'一路走来的三十二周',rows:futures.map(x=>road(x.title,x.badge,x.hint))}
]
export const milestones=volumes.map((section,i)=>i===3?
  leads.flatMap(p=>[epilogueTitle(p),promiseName(p,0),promiseName(p,1)]):section.rows.map(r=>r.name))
export function progress(outcomes:string[]){
  const counts=milestones.map(keys=>keys.filter(id=>outcomes.includes(id)).length)
  return {counts,earned:counts.reduce((a,b)=>a+b,0),total:milestones.flat().length}
}
export function currentVolume(g:Game|null,outcomes:string[]){
  if(g?.phase==='end'&&g.week===32&&g.products?.length===2)return 5
  if(g)return g.week>22?2:g.week>12?1:0
  const {counts}=progress(outcomes)
  return counts[5]?5:counts[2]?2:counts[1]?1:0
}
