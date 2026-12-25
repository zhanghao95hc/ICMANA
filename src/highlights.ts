import {dueWeek,receiptTotals} from './foundry.ts'
import { seatsTaken } from './departments.ts'
import { committed } from './market.ts'
import { count, sites, skus } from './venture.ts'
import type { Close, Growth, LineResult } from './venture.ts'

// Only a signed weekly close may add a page. The journal survives the
// rolling ledger, a reorganisation and the handoff to open-ended play.
export const stories={
  sale:{name:'第一张回单',goal:'自研产品首次收到货款',speaker:'xu',
    note:'客户把品名写成了“上次那个小方块”。我让他重开了一张。旧的留给你，背面还写着“到了，好用”。'},
  team:{name:'门口那排伞',goal:'部门员工达到 10 人',speaker:'lin',
    note:'中午我去买了个伞架。回来的时候雨已经停了，门口还立着十几把伞。你说，要不要把最开始那只装伞的纸箱也留着？'},
  relocate:{name:'午饭晚了六分钟',goal:'两个城市都有部门员工',speaker:'shen',
    note:'第一次连线，两边都在等对方先散会。最后是你那头有人把筷子掰响了。下次十一点五十四分，我准时合上电脑。'},
  revise:{name:'旧板子，新芯片',goal:'第一次通过改版验证',speaker:'xia',
    note:'我找到了第一块测试板。左下角那个烫歪的焊点还在。插上新样片以后，灯亮得特别快，我手里的秒表还没按下去。'},
  supply:{name:'空下来的周五',goal:'完整履行一份长单，期间没有欠交',speaker:'xu',
    note:'我在日历里给催货电话留了两个钟头。最后一批签收了，日历上还空着。走吧，楼下那家小馆周五才做鱼。'},
  margin:{name:'四枚硬币',goal:'连续四周自主业务盈利',speaker:'lin',
    note:'你说每周有盈余，就往显示器底下塞一枚硬币。刚才屏幕歪了，我拿了个小玻璃罐。第一排够放二十枚。'},
  firstThousand:{name:'小数点',goal:'自研累计营收达到 1,000 万',speaker:'shen',
    note:'以前你写预算，总把“万”圈起来，怕我多算四个零。今天那张表我也拿笔圈了。第一回觉得这四个零有点分量。'},
  cities:{name:'四个收件地址',goal:'四座城市都有部门员工',speaker:'xia',
    note:'样片盒外头贴了四层快递单。揭到最后一层，是临津那间小屋。先别扔，回头给新来的讲讲，这盒东西跑过多远。'},
  public:{name:'数到一',goal:'完成 IPO 并度过首个交易周',speaker:'xu',
    note:'我去看了敲钟那天的录像。数到一的时候，我回头找你，结果你也在看我。难怪两个人一起慢了半拍。'},
  trust:{name:'第一封股东信',goal:'上市后第一次完成四周股东目标',speaker:'shen',
    note:'有人写信来，问我们那颗芯片还能不能再少耗一点电。我回了三页，才发现落款是股东。把这封信钉在白板上吧。'},
  products:{name:'样片占满一盘',goal:'同时销售全部 8 款自主产品',speaker:'lin',
    note:'我按面积从小到大排过，又按上市日期排了一次。最后还是把最早那颗放在正中间了。谁也别替我整理这盘。'},
  hundred:{name:'第一百张工牌',goal:'部门员工达到 100 人',speaker:'xia',
    note:'今天有个新人问，谁是这里第一个员工。我们四个在门口争了五分钟。她说那就一起拍张照吧，省得我认错人。'},
  shuttle:{name:'小小的方格',goal:'首次签收拼片合格品',speaker:'shen',
    note:'代工厂寄来一张放大的版图。我把我们的芯片圈给你看，你说，怎么只有指甲这么大？你大概忘了，开业那天我们买的那只空壳，比它还小。'},
  mixed:{name:'同一个盒子',goal:'同一张拼版签收至少三款产品',speaker:'lin',
    note:'仓库问我，三个项目怎么只来了一张运单。我把那只小盒子打开，里面一排排标签，字比平常小了半号。你过来吧，给你留了揭封条的位置。'},
  precise:{name:'边角那一格',goal:'完成一张覆盖至少 36 格、无损耗和报废的拼版',speaker:'xia',
    note:'最后一颗也过了。你说可以收工，我又盯着那排绿灯看了好一阵。以前每回站在这里都在找红的，今天才知道，全亮起来这么好看。'}
} as const
export type Mark=keyof typeof stories
export const markIds=Object.keys(stories) as Mark[]
export type CompanyLog={
  stamps:Partial<Record<Mark,number>>,peakTeam:number,bestWeek:number,bestReceipts:number
}
export type ClosingSnapshot={team:number,receipts:number,net:number,listed?:number}
export function snapshot(b:Growth):ClosingSnapshot{
  const listed=b.capital.listing?.week
  return {team:seatsTaken(b),receipts:b.receipts,net:b.net,...(listed?{listed}:{})}
}
function delivered(b:Growth,t:Close,row:LineResult){
  const supply=row.supply
  if(!supply||committed(row).until!==t.week)return false
  for(let w=supply.signed;w<=t.week;w++){
    const r=b.history.find(c=>c.week===w)?.lines.find(p=>p.id===row.id)
    if(!r||r.supply?.signed!==supply.signed||committed(r).fine)return false
  }
  return true
}
export function recordHighlights(b:Growth,close:Close){
  const staff=seatsTaken(b),n=sites.filter(id=>count(b.sites[id].crew)>0).length
  const rec:CompanyLog=b.record??{stamps:{},peakTeam:0,bestWeek:close.week,bestReceipts:0}
  rec.peakTeam=Math.max(staff,rec.peakTeam)
  if(close.receipts>rec.bestReceipts){rec.bestWeek=close.week;rec.bestReceipts=close.receipts}
  const check=(id:Mark,hit:boolean)=>{
    if(hit&&!rec.stamps[id])rec.stamps[id]=close.week
  }
  const wafer=b.lastWafer
  if(wafer&&dueWeek(wafer.order)===close.week){
    const result=receiptTotals(wafer)
    const types=close.lines.filter(l=>l.wafer?.received).length
    check('shuttle',types>0)
    check('mixed',types>=3)
    check('precise',result.area>=36&&!result.loss&&!result.waste)
  }
  check('sale',close.receipts>0)
  check('team',staff>=10)
  check('relocate',n>=2)
  check('revise',b.projects.some(p=>p.edition>=2))
  check('supply',close.lines.some(r=>delivered(b,close,r)))
  check('margin',b.history.length>=4&&b.history.slice(-4).every(r=>r.net>0))
  check('firstThousand',b.receipts>=1000)
  check('cities',n===sites.length)
  check('public',!!b.capital.listing)
  check('trust',!!b.capital.listing?.wins)
  check('products',close.lines.filter(r=>r.edition&&r.cap).length===skus.length)
  check('hundred',staff>=100)
  b.record=rec
}
