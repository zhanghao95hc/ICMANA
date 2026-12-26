import type {Wharf} from './coastalArt.ts'
import {catalogue} from './venture.ts'
import type {DealKind,Sector,Sku,Supply} from './venture.ts'
import type {Visit} from './delivery.ts'

// Both SKUs in each sector serve the same buyer. The buyer comments on what
// happened at their site, while the ledger carries the exact counts and fees.
type Client={
  site:Wharf,speaker:string,first:string,met:string,late:string,back:string,fixed:string,repeat:string
}
const voices:Record<Sector,Record<DealKind,Client>>={
  wear:{
    local:{site:'harbour',speaker:'门店经理 · 阿晏',
      first:'新柜台摆在渡口。等船的人会摘下一只手套来试。第一批，我想让他们戴着手套也试试。',
      met:'那位每天坐头班船的阿姨，终于肯摘下手套签收了。她想再带一个给老伴。',
      late:'柜台上缺了几个样机。我把自己的押在那儿，没敢跟客人说哪天一定有。',
      back:'今天戴手套来的有七个人。轮到你的那一班船，我在门口等。',
      fixed:'上次等到打烊的客人让我带句话。“这回我没白跑。”我自己的样机也拿回来了。',
      repeat:'船老大把试用说明贴进了候船室。现在还没靠岸，我们就知道今天要开几箱了。'},
    group:{site:'rooftop',speaker:'采购组 · 葛姐',
      first:'海边夜跑要发体验装。报名表有两页，别按第一页给我备货，翻过去全是志愿者。',
      met:'最后一位志愿者也戴上了。她跑得比领队快，已经在隔壁城拉了第二支队。',
      late:'有几个号码布上别着手写的领取券。我们挨个登记了，等补齐再约下一场。',
      back:'这批先分给夜跑团。店里我留了一个空柜，专放你们的货。',
      fixed:'券都收回来了。最后一张让汗泡得看不清，好在我还认得他。',
      repeat:'有人问我今年的奖品是什么。还没开口，后排齐声替我答了。'}
  },
  plant:{
    local:{site:'islets',speaker:'值班室 · 齐工',
      first:'码头有台泵，开机得先用扳手敲三下。备件跟潮水走，落潮前我派人去接。',
      met:'老师傅今早敲了两下，才想起泵已经换过了。隔壁机房也想试一套。',
      late:'空位我用粉笔画在检修表上。每补齐一台，我就擦掉一个框。',
      back:'扳手还挂在原来的钉子上。等你这批到了，咱们把备用机也换了。',
      fixed:'粉笔框都擦掉了。老班长拿板擦拍了拍我，两个人笑得一身白灰。',
      repeat:'交接班不用再喊了。现在这屋里最响的声音，是桌上那把电水壶。'},
    group:{site:'works',speaker:'装配主任 · 李雁',
      first:'新线排了三班，包装箱别钉死。我们想把盖子留下来，给学徒画接线图。',
      met:'三个班都签了到。最小的学徒在箱盖上画了一条能少走二十步的线。',
      late:'二号线还等着开工。先给我一份能做到的排期，我好把夜班的人送回家。',
      back:'箱盖都挂上墙了。下一批我们自己接线，给我留好第一车。',
      fixed:'夜班终于能按点交接。上回白等的人，这次我让他们第一个下班。',
      repeat:'师傅出差，学徒一个人开了整条线。箱盖背面多了个歪歪扭扭的“准”字。'}
  },
  drive:{
    local:{site:'crossing',speaker:'机务段 · 何师傅',
      first:'末班车到桥头，总有一排人在等。咱俩得商量好，哪几辆先回库换件。',
      met:'十一路准点开出去了。昨晚在桥上遇见它，我头一回坐进了乘客那边。',
      late:'还有车停在库里。我把末班车留下了，别的班次先挪一挪。',
      back:'新线要过两座桥。我给你画了张停车场的图，货送到最里面那个门。',
      fixed:'调班的纸条撕掉了。老乘客隔着车窗敲了两下，跟我打招呼。',
      repeat:'我闺女放学也坐这班车。她到站就给我发一张桥的照片，天天同一个角度。'},
    group:{site:'works',speaker:'整车试制 · 罗澄',
      first:'车身还没上漆，山路测试的通行证先办好了。工位按车架号领料，少一盒也得等。',
      met:'第一辆回来的车满是泥。擦干净挡风玻璃，试车员给你们画了个大拇指。',
      late:'我把试车号牌一张张收回来了。空下来的那条路，先借给隔壁组。',
      back:'第二条山路批下来了，夜里才能上。咱们把这次的交接时间也写在箱子上吧。',
      fixed:'号牌都重新挂好了。车一出门，下雨了，正赶上他们最想测的那一段。',
      repeat:'那张通行证用了最后一次。下一批车会直接从厂门口开上公路。'}
  },
  edge:{
    local:{site:'evening',speaker:'中转仓 · 小骆',
      first:'我们仓库专收夜市的散件。面单皱得跟馄饨皮一样，来几箱让夜班先用用。',
      met:'最后一个包裹是寄给我的生日蛋糕。踩着零点送到，还好没拆开给人演示。',
      late:'夜班的人还在手工抄单。我买了两盒笔，别让我把第二盒拆开。',
      back:'另一头的生鲜仓要赶早市。他们问我，这次能不能直接留一批给他们？',
      fixed:'第二盒笔没拆。小伙子们拿去找货车司机签名，凑齐了全城的车队。',
      repeat:'今天终于轮到我寄件了。给上回那家蛋糕店寄了张模范商户的奖状。'},
    group:{site:'islets',speaker:'巡检站 · 郑遥',
      first:'山上没信号。你们把板子送到港口，剩下的路交给我们。别忘了箱角贴反光条。',
      met:'凌晨三点，第一台离线设备报了异常。师傅拧紧了机脚，天亮前就下了山。',
      late:'背架上还空了两格。先让一队人上山，剩下的等下一班船。',
      back:'风小了，备用站也能进人。我们带了两副背架，这回可以多背一点。',
      fixed:'最后那段上山的路，又走了一趟。空背架拿来捎了两筐橘子，给你们留了一筐。',
      repeat:'巡检站撤掉了通宵班。灯还是亮着的，窗台上那株小番茄需要补光。'}
  }
}
export function customerVoice(id:Sku,kind:DealKind,active?:Supply,visit?:Visit){
  const v=voices[catalogue[id].sector][kind]
  const cameBack=visit?.deal.kind===kind
  const text=active?active.renewal?v.back:v.first:cameBack?
    visit.fine?v.late:visit.deal.renewal?.plan==='repair'?v.fixed:visit.deal.renewal?v.repeat:v.met:v.first
  return {site:v.site,speaker:v.speaker,text}
}
