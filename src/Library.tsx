import {track} from './diagnostics.ts'
import {trialRecord} from './trialMode.ts'
import {levels,soundIds,soundNames} from './foley.ts'
import {playSound} from './officeSound.ts'
import {CityPrints} from './CityPrints.tsx'
import {editionLabel} from './release.ts'
import {FileInput,Shirt} from 'lucide-react'
import {GuideCloset} from './ClosetLink.tsx'
import {NightAlbum} from './NightAlbum.tsx'
import {QuayView} from './QuayView.tsx'
import {horizons,wharves} from './coastalArt.ts'
import {skyline} from './cityscape.ts'
import {ChipMark, CoachSettings} from './Coach.tsx'
import {TrialArt} from './TrialArt.tsx'
import {Memento} from './Memento.tsx'
import {LiveRoom} from './FabVisit.tsx'
import {CircuitSeal} from './StudioIcons.tsx'
import {usePhotoSwipe} from './usePhotoSwipe.ts'
import {AlbumShelf} from './AlbumShelf.tsx'
import {turn, funds} from './venture.ts'
import { coast,productName } from './model.ts'
import { keepsakes, promiseName } from './keepsake.ts'
import { finaleArt } from './engine.ts'
import { companyResult } from './journey.ts'
import { islands, sites } from './coast.ts'
import { useEffect, useRef, useState } from 'react'
import { BookOpen, ChevronLeft, ChevronRight, Download, Folder, Heart, Home, Image as Pictures, RotateCcw, EyeOff, Mail, Play, Save, Settings, Upload, X } from 'lucide-react'
import { budgetAdvice } from './story.ts'
import { currentVolume, progress } from './endings.ts'
import { OutcomeBook } from './OutcomeBook.tsx'
import { townArt } from './enterprise.ts'
import { cast, contracts, epilogueTitle, isNewcomer, leads, makeArt, moments, pad, snapshots, speaker, totalPhotos } from './model.ts'
import type { Artwork, Game, Lead, Moment, TeamPhoto } from './model.ts'
import { downloadSave, exportLibrary, restoreLibrary, maxFileBytes } from './storage.ts'
import {inspectRecord} from './vault.ts'
import type {Rescue} from './vault.ts'
import {CompareRecords,SaveRepair} from './SaveRepair.tsx'
import type { Saved } from './storage.ts'
import { Backdrop, SceneInk, css, Face, inkOf, IconButton, Modal, useArt, useGame, useUI } from './ui.tsx'

export function Pause(){
  const {open,close,home,rewind}=useUI()
  const game=useGame(),image=useArt()
  const rows=[
    {name:'返回游戏',icon:Play,run:close},
    ...(rewind?[{name:'重排本周',icon:RotateCcw,run:rewind}]:[]),
    {name:'保存进度',icon:Save,run:()=>open('save')},
    {name:'读取存档',icon:Folder,run:()=>open('load')},
    {name:'回忆相册',icon:Pictures,run:()=>open('album')},
    {name:'角色衣橱',icon:Shirt,run:()=>open('closet')},
    {name:'AI 小助手',icon:ChipMark,run:()=>open('coach')},
    {name:'游戏手册',icon:BookOpen,run:()=>open('guide')},
    {name:'迁移与诊断反馈',icon:FileInput,run:()=>open('harbor')},
    {name:'游戏设置',icon:Settings,run:()=>open('settings')},
    {name:'回到主菜单',icon:Home,run:home}
  ]
  return <Modal title="游戏菜单" scene="bicycles" classes="compact pause" aside={<small className="muted">第 {pad(turn(game))} 周</small>}>
    <div className="scroll menu-list">{rows.map(({name,icon:Icon,run},i)=>
      <button key={name} onClick={run} aria-label={name}>
        {i===0&&<img alt="" src={image(thumbnail(game))}/>}
        <Icon/><span>{name}{i===0&&<small>{game.growth?.after?'长期经营':productName(game)} · 资金 {funds(game)} 万</small>}</span>
        <ChevronRight/>
      </button>)}
    </div>
  </Modal>
}

const pace=[0,36,62,19]
function CaptionExample(){
  const {library:{settings:s}}=useUI()
  const image=useArt()
  const line='猜猜，这颗芯片值多少钱？'
  const ms=s.reduce?0:pace[s.speed]??0
  return <figure className="dialogue-example">
    <img alt="" src={image('shen-cover')}/>
    <figcaption>
      <span>沈知微</span>
      <b key={ms} style={css({'--reveal':ms*line.length+'ms','--chars':line.length})}>{line}</b>
    </figcaption>
  </figure>
}

export function SettingsPanel(){
  const {library:{settings:s},setOptions,open}=useUI()
  return <Modal title="游戏设置" scene="studio" classes="preferences">
    <div className="scroll">
      <CaptionExample/>
      <CoachSettings/>
      <div className="art-setting"><span>人物美术</span><div className="tabs" role="group" aria-label="人物美术">
        <button aria-pressed={s.edition==='family'} onClick={()=>setOptions({edition:'family'})}>全年龄版</button>
        <button aria-pressed={s.edition==='original'} onClick={()=>setOptions({edition:'original'})}>原版</button>
      </div></div>
      <small className="muted version-hint">{s.edition==='family'?'全年龄服装，衣橱含 92 套常规立绘。':'原版含低领礼服、度假泳装与 32 套专属四季立绘。'}两版共享进度和常规衣装，原版专属换装单独记忆。</small>
      <div className="mix-master"><span>全部声音</span><button className="soft" aria-pressed={s.muted} onClick={()=>setOptions({muted:!s.muted})}>{s.muted?'解除静音':'全部静音'}</button></div>
      {(['music','effects','room'] as const).map((key,i)=>{
        const amount=key==='music'?s.music:levels(s)[key]
        return <div key={key} className="mix-level">
          <label htmlFor={key}>{['配乐音量','交互音效','办公室环境'][i]}</label>
          <input type="range" min={0} max={100} id={key} value={amount} onChange={e=>setOptions({[key]:+e.target.value})}/>
          <span>{amount}%</span>
        </div>
      })}
      <details className="mix-test"><summary>试听音效 · {s.muted?'全部静音':levels(s).effects?'六种提示音':'音效已关'}</summary>
        <div>{soundIds.map(id=><button key={id} disabled={s.muted||!levels(s).effects} onClick={()=>playSound(id)}>{soundNames[id]}</button>)}</div>
        <small>环境声默认关闭，调高后在办公室里听见通风和键盘声。切到后台时全部暂停。</small>
      </details>
      <div><span>文字速度</span><div className="tabs">{['即显','标准','舒缓','快速'].map((t,n)=><button key={t} aria-pressed={s.speed===n} onClick={()=>setOptions({speed:n})}>{t}</button>)}</div></div>
      <div><label htmlFor="pace">自动翻页</label><input type="range" id="pace" min={1.6} max={7} step={.2} value={s.interval} onChange={e=>setOptions({interval:+e.target.value})}/><span>{s.interval.toFixed(1)} 秒</span></div>
      <div><span>对话字号</span><div className="tabs">{[.9,1,1.15].map((n,i)=><button key={n} aria-pressed={s.size===n} onClick={()=>setOptions({size:n})}>{['小','标准','大'][i]}</button>)}</div></div>
      <div><span>经营字号</span><div className="tabs" role="group" aria-label="经营字号">{([1,1.15] as const).map(n=><button key={n} aria-pressed={(s.businessSize??1)===n} onClick={()=>setOptions({businessSize:n})}>{n===1?'默认':'加大'}</button>)}</div></div>
      <div><span>工作台</span><div className="tabs" role="group" aria-label="工作台布局">
        {([undefined,'focus','full'] as const).map((key,i)=><button key={i} aria-pressed={s.workspace===key} onClick={()=>setOptions({workspace:key})}>{['首周精简','精简','完整'][i]}</button>)}
      </div></div>
      <div><span>减少动态效果</span><button className="soft motion-switch" aria-pressed={s.reduce} onClick={()=>setOptions({reduce:!s.reduce})}>{s.reduce?'已开启':'已关闭'}</button></div>
      <small className="muted">减少动态效果会关闭逐字显示，让小芯保持静态、员工先留在座位上。点办公室的播放键可恢复走动。自动和快进在选项前停下。</small>
    </div>
    <div className="next-row"><small className="muted">{editionLabel}</small><button onClick={()=>open('guide')} className="soft"><BookOpen/>游戏手册</button></div>
  </Modal>
}

const help=[
  ['本周怎么安排',[
    ['每周两格','选两项日程，点「推进本周」。按从左到右的顺序结算，可以先接外包再付设备费。点已排日程可撤销。预计结余含固定支出、专员工位产出、到期签约和出货，未计入剧情、流片与委托验收。'],
    ['新手建议','第一周选电路设计和版图实现，第二周选仿真验证与私人邀约。每周记得留意账面资金。没时间做电路小游戏，也能正常通关。'],
    ['经营简报','点办公室顶部的卷轴，查看本周最紧要的事项。日程建议只填空格，保留已选安排。账本展示近八周现金、每项收支和按当前日程推算的周末结余。'],
    ['限时委托','每期有两份委托，可以选一份或跳过。签约当场支付准备费，占一次事务。最后一周周末验收，达标到账，逾期扣 4 点口碑。委托页的箭头表示本周预计变化。客户会在验收时回信，到「项目档案 → 经营周报」可以重读。'],
    ['一段旅程','经营贯穿 32 周，资金为负且不能周转就会停业。微澜、回响、候鸟分别在第 12、22、32 周验收，早先的选择都会影响公司最后的去向。每局只有一次紧急周转。'],
    ['在役产品','简报的「产品线」保留旧型号库存和订单。授权收取使用费，续交靠旧货回款，维保会花备件提升口碑。改版能提高新线投产量或联测录音。旧单补交不追溯已盖章的验收。'],
    ['创业挑战','标题页右上角切换难度。挑战开局资金更少，基础开支每周 16 万。封测和物流扣除合同额的 40% 至 60%，杜若在职、知名度达 40 各减 5 个百分点。简报账本可选正常账期或贴现。尾款会跨项目到账，最后一周结清。'],
    ['重排本周','在经营菜单或周报点「重排本周」，可撤销本周全部操作和选择。进入下一周后无法回退，想存下不同走向请另存。旧版存档从下个周初开始记录。'],
    ['预算与士气','技术外包回款快，消耗士气。客户路演能积累口碑。分别按过去三周同类日程次数计价。0、1、2、3 次对应全额、64%、30%、8%，两种客源分开计算。士气达到 85，研发效率提高 10%。低于 40 时降为八成，低于 20 时仅剩约六成。资金为负时有一次紧急周转机会。'],
    ['随时保存','系统按对白和操作自动存档，另有六个手动位置。不同浏览器、文件位置和网址的本地存档可能互不相通。迁移前请在存档页导出备份。'],
    ['保护进度','打开多个窗口时，先保存的窗口会保留进度。旧窗口可导出自己的路线，再载入本机记录。若提示空间不足，请先导出再释放空间，回到此窗口重试。发现坏档时可在读档页下载原始记录，也可将完好的位置另存为副本。']
  ]],
  ['启航之前',[
    ['剧情衣装 · 两张剧照','点「角色衣橱 → 剧情衣装」，选人查看两场故事和穿搭。全年龄版和原版各有 20 套。赴约和部分工作手记会自动换装，离场时恢复你的日常选择。'],
    ['散场以后 · 两晚故事','从第 3 周起，点「下班以后 → 散场以后」，选一位同伴去吃面。间隔两周，恋人、好感达到 28 或有过一次私人邀约的同伴都可以再约天台。想看完两晚，请在第 30 周及以前开始。'],
    ['夜班联测 · 试排再签','从第 3 周起，在公司管理的经营总览找到夜班联测。每期开放两周，签约只用一次事务。借出台位拿固定收入，联合测试按实际匹配的日程收款。只补日程不会签约。'],
    ['回信和连单','本周推进前可以免费改签或撤回。完成两项联测，下一期每项多收 1 万。周报和往来回信都能看到结果。办公室墙屏上，金灯代表出租，绿灯对应排好的测试。'],
    ['小芯的阶段指引','在办公室点小芯提示，核对当前缺口和预留资金。点路线上的节点可预习下一阶段，点「对比方案 B」可以试排两格。安排、撤销和读档后，建议都会跟着变。'],
    ['第一次来','直接开始能玩完整故事。想先试一份合同，到主菜单的「试玩与迁移」打开独立试玩区。第 12 周可导出试玩备份，完整存档区为空时可直接接续。'],
    ['已有公司','先回到原版本导出备份。新版从「试玩与迁移」或「读取存档」进入导入。导入会替换当前存档区，完整与试玩两边不能合并。'],
    ['遇到问题','在「诊断反馈」预览本次运行的异常类型，自愿下载。诊断文件不能恢复公司。要保留游戏进度，请用存档页的「导出备份」。']
  ]],
  ['周五的回信',[
    ['读懂账单','市场反馈里选一款产品。看到库存、缺货和渠道提示时，点试算，看看四周的最低余额和赔付。确认后才改排产。下次结算可以回来看预估差在哪里。'],
    ['从公司到同事','私人邀约占半周，下班以后另有一晚。六位同伴有恋爱和友情路线，杜若与苏棠各有工作故事。经营中留意桌上的长单和样品。'],
    ['两封工作来信','第 5 至 30 周，长单预计交不齐时，许曼宁会想找你商量。池晚晴入职后，有试单自提，或探针台、分选机参与过实际生产，才有机会拿到样品。碰上留白周或已有约定的后续，先把手头这件事做完。手记回复不会改排产。'],
    ['再次阅读','按 Shift + F 仅跳过亲自读过的段落。新分支、决定和未记录过的旧档对白都会停下。按 F 仍可跳到下一次选择。'],
    ['衣橱和声音','收藏想要的穿搭，打开衣橱看看还差多少金。主线收支和衣橱金分开计算。设置里可以试听六种提示音，也可以打开办公室环境声。'],
    ['过了第三十二周','结局后可以继续经营，选一件全公司接下来四周想做的事。也可以暂时不接目标。第 32 周的收尾会原样保留。']
  ]],
  ['周一的白板',[
    ['第一周','先看左边的研发目标，再跟小芯排入前半周的电路设计。设计达到 30% 就可以安排版图。右侧的事务和夜晚独立计数。点「全部功能」可随时展开所有入口。'],
    ['投产顺序','点周计划，先排校准修调再生产，看看能交出多少合格品。交换顺序再比较。周末的良率变化不会改变已经入库的批次。'],
    ['海上设备','第 22 周后留好建站资金，下一份合同会有 24 批新货。点群岛海图，比较今天行动和推迟一周的录音差别。注意现场库存和外售争用同一批货。'],
    ['核对现金','签字前对照两种封装的余额。周报会解释主要差额，展开核账可看各项明细。']
  ]],
  ['四季衣橱',[
    ['进衣橱','主菜单右下角和游戏菜单都有衣橱。办公室按 I 可以直接进入。点头像选择角色，点缩略图或按左右键换装，「换上」更新个人头像和日常展示，「设为主视觉」还会让她出现在主菜单。剧情保留当时的造型。'],
    ['回款买衣装','先在「公司经营」安排技术外包或客户路演，排满两个半周，再推进本周。每结算 1 万经营回款，就有 1 衣橱金。点衣橱顶部的余额查看明细。融资、借款、预付款和待收尾款不计入，购买不影响公司现金。'],
    ['先收藏，慢慢挑','点爱心把喜欢的造型加入收藏，未购买的衣装会出现在周报。已收录的剧情衣装可直接用，提前购买也不会跳过故事。相册第一次收录同一套立绘，自动返还当时花掉的衣橱金。'],
    ['四季明信片','在衣橱切换到「原版」，选择「四季」。集齐某位同伴的春夏秋冬四套，可在衣橱下方读她的明信片，还能将四幅照片与来信一起保存成 PNG。切回全年龄版会隐藏四季特辑，保留原版的购买和换装记录。'],
    ['全员图鉴','衣橱下方的「全员图鉴」可筛选所有角色的衣装，按价格排序，或只看买得起和收藏的款式。点「欣赏已拥有」可按筛选结果跨角色轮播。相册里尚未收录的单人照片也能直接跳到试样，点选不会扣费。'],
    ['看原图','已拥有的衣装可以按 H 欣赏原图。左右滑动或按方向键换图，点播放轮播，按 H 显隐界面。点放大镜或按 Z 看细节，拖动或用方向键移动，按 Esc 返回。'],
    ['窗饰与底片','把四季立绘设为主视觉，办公室窗饰也会变成那个季节。平时每八周换一次。全景里可以自由切换窗饰拍照。回忆相册的「城市底片」还藏了八个临津日常片段。'],
    ['多周目与备份','各局共用衣橱。重排本周或读取同一局的手动档时，仅补发高于该局原纪录的回款差额。完整备份会带走衣橱。导入备份会替换本机衣橱和余额，建议先导出一份。']
  ]],
  ['等你下班',[
    ['一周留一晚','第 2 周起，在「私人邀约」或「下班以后」打开「下班短讯」。选一句回话，今晚就去，或者翻开日历另挑一晚。改期、错过或暂时不回都不会扣钱、扣亲密。'],
    ['每个人都有五个晚上','先认识她，再慢慢熟悉。每个人最早在第 2、5、9、16、23 周开启新一晚，两次之间至少隔一周。见面的次数和亲密程度也会影响来信，点她的头像看条件。池晚晴和陶映需要先入职。'],
    ['把那一刻留下来','到场后，点场景里的放大镜。找齐两处细节多加 2 点心情。最后回答时才用掉今晚，与街角见面、港口灯会和两人计划共用。'],
    ['回来看回信','打开五晚留影，能把当晚找到的物件冲印成单张或双联特写。下周再存明信片，会多一行回信。重温时也能寻找漏看的细节，不改变那晚的记录。'],
    ['五晚长信','朋友和恋人都能写完五晚。第五晚过后的下一周，点留影里的「拆开长信」。小照片能带你回到对应的夜晚。最迟在第 32 周推进前赴约，结局页也能看长信和季末寄语。'],
    ['在日历上找她','周计划的「项目日历」里，月亮标记短讯约定。点那一周可以赴约、补约或看留影。日历也会列出新设备的投用时间和本周保养。'],
    ['把那晚的风景带回来','首次短讯赴约、首次安装封测设备后，周末会给两地各送一件纪念品。打开「装修布置 → 仓库」摆放。短讯留影里能选灯箱的画面。点亮的工坊中控台上可以查看设备，有电话时点击接听。'],
    ['让设备用在紧要处','第 3 周起，到「公司管理 → 封测工坊」。想增产，配制造员工和分选机。研发缺验证，配验证员工和探针台。在售项目也能用探针台节省材料费。货卖不出去时先看需求，渠道不够再配市场员工和编带机。'],
    ['开机前先算一遍','每个园区装一台，每个产品同时用一台。安装要 1 次公司事务，下周投用。园区要有相应员工，项目也得分到人。派工和调整排班免费。只有真正用上，才会产生磨损和运行费。磨损满 6 格停一周保养，可提前安排。'],
    ['值班电话响了','第 4 周起，自主项目在周初可能接到电话。对照两种回复与不接电话的差额，选择临时安排，不占公司事务。周末前可以改选或撤回。实际没用上不收钱。在「市场反馈」查看实绩和回音。'],
    ['工位上多出来的东西','广播间的报时、花房里的一盆薄荷、分选机边的小缺口，都会变成新的工位手记。读过一页后，两周后再留意办公室。']
  ]],
  ['下一班船',[
    ['给老客户留一条线','第 4 周起，打开「公司管理 → 市场反馈 → 客户长单」。选择在售产品，读客户的来信。签一份要用 1 次公司事务。你也可以继续零售。'],
    ['三种交期怎么选','总批数和单价相同时，可以均匀发货、首周多交或末周多交。库存多时试试前置，晶圆还在路上时可以后移。试单先自提，接着供长单。要分给现货买家多少，取决于你选的零售顺序。签字后按周验收，缺货当周赔付，后面多交不能抵扣。'],
    ['看清多赚了多少','先比较签与不签两种情况下的经营净额。直供会挤占零售库存，整单货款也不是利润。试算按当前排产与分工延续，日后调整可能改变结果。'],
    ['两周的回信','最后一批结算后两周内回到客户长单。按约交齐，可以续三周常备单，或谈两周加急单。少交过只能谈较小的修复单。过期不扣钱，接下别的单子也会结束本次回访。'],
    ['有人来收现货','第 5 周起，上周在售的自主产品偶尔会收到本周末取货的询单。选「只交余货」清掉零售后的库存，或选「零售前交」给这位买家留货。后者会占用零售货源，也会提高弹性排产的目标。自提与长单始终优先。确认用 1 次事务，按实交计价，少交不罚。下周看「市场反馈 → 上周实绩」。'],
    ['记住她说过的话','第 8 周后，工位手记可能出现三次相遇组成的故事。回应会改变下一次相遇。点「全部手记」按人物、连载或回音查找。略过则停在这一页，不影响主线。已回应的手记可保存为明信片。写完一条连载并顺利归航，可在结局页重读尾声，保存三联票。'],
    ['去窗边等车','点全景，选「窗外」。临津的货运列车会随长单增加车厢，厂牌亮起提示灯代表有客户回访。栖川的电车往相反方向开。暂停员工活动也会让窗外静止。']
  ]],
  ['小芯带路',[
    ['先试两格','点「开始游戏」，小芯会带你读选项、排前后半周，再一起核对第一份周报。点提示看当前目标与理由，点「带我去」找到推荐操作。要不要执行由你决定。'],
    ['随时问下一步','在工作室点顶栏的小芯，或在菜单选「AI 小助手」。键盘可以按 ?。小芯会按当前合同、库存和日程更新建议。可以点路线上的节点回顾或预习，在「目录」查 35 个主题。'],
    ['看看小芯','在「建议」里点小芯下方的「看动作」。你可以点选和重播九种动作。开启「减少动态效果」时会展示静态姿势。'],
    ['比较再应用','从小芯打开「对比方案 B」，A 保留你的日程，B 给出建议。比较预估交付和结余后再决定是否应用。海图建站、公司事务和晚间赴约要另外操作。'],
    ['按你的节奏','× 只收起这一条。游戏设置可以改成只提示关键节点或只手动看。「恢复教学」会清除收起记录，按当前进度提示，不改变存档里的经营结果。教学全部在本机运行。']
  ]],
  ['下周一见',[
    ['先试排，再决定','点办公室左下角的「周计划」或按 P。选方案 A 或 B，点前半周或后半周，再点一项行动替换。双箭头能试换顺序。想还原已生效日程，点回转箭头。关闭周计划会丢弃未应用的草稿。'],
    ['日程对照','赶进度优先做主线，稳现金比较常见周转与出货安排，顾团队兼顾试作和士气。方案可以手动调整。应用只改日程，点「推进本周」才会执行。'],
    ['两周做件小样','按 T 或点同事工位，选择一件试作。开工用一次公司事务，恢复和暂搁免费。每周只和一位搭档合作。每步任选一项列出的日程，周末自动记录。第二步最早在次周完成。'],
    ['试作去向','留用可提升士气和亲密，交付能带来现金和口碑。亲密、士气和口碑最高 100。完工前可以改去向。调岗不会中断试作，离职后需重新招聘。最晚第 31 周开工。'],
    ['在桌上试机','开工后点「试机」，看两路波形。拖动滑杆或按左右键试参数，通过后可把数值刻到小样上。试机不扣钱，不占日程。留用的小样跟着搭档换工位，交付则能收到客户的故事。若还有下一周，记得去简报看回音。'],
    ['给自己留话','点顶部周次打开日历。近期安排会标出宣发签约、长单、到货和验收。点本周或未来的周次，写一行字，点「记下」。提醒随存档保留，在前一周周报和当周简报出现。'],
    ['周末核账','展开周报中的「核账」，查看推进时的预计和实结差额。签字流片先于委托收款。打开「公司历程」可以重看试作和收支。旧档已结算的周次沿用原版周报。']
  ]],
  ['工位之间',[
    ['本周小事','在工作室点项目下方的便签、同事姓名边的信封，或按 J 翻开手记。开业、联调、流片、认证、交付和群岛值班都有机会遇见不同的人。两地的人员安排、设施、在制项目和天气也会改变来访。'],
    ['先看看，再决定','每周最多一件。点选回应或按 1、2 只预览影响，按「确认回应」才会结算。对比账上资金和预计周末结余，留意流片预留与已排日程。小事不占日程、事务或夜晚。也可以点「稍后」，跳过没有额外损失。'],
    ['为回片做准备','完成研发后，有些回应会提高首批良率或带来意向订单。下方显示含本周排程的标准工艺预测，项目档案会列出已做的准备。第 8 至 10 周签字时一次生效，良率最高 99%。错过流片窗口则不生效。'],
    ['晚一点的回音','已回应的选择会写进当周流水。有些同事会在两周后给那一页补一行字。回音不会再次扣款或发奖。点击「全部手记」或在公司历程中打开周报，都能翻看旧事。'],
    ['第一天的纪念','回应开业小事后，临津总部门边的画框会换上那件留念。点它能翻回第一页。等到群岛联测时，也许有人会重新提起那一天。'],
    ['重排与旧存档','本周重排会同时撤销回应和收支，周初遇到的还是同一件事。读档或换城市不会重抽。旧存档从下个完整的周初自然加入，已经过的周次不会补发。'],
    ['看看大家在忙什么','点墙屏查简报，白板和屏上的三条进度随公司更新。按 H 进全景，点人或用「跟随员工」在同事之间切换，拖动空地解除跟随。午后、日落、夜班、雨幕、晨雾和雨后可自由试拍，灯会开摊后还可选灯会夜。预览不会改变周次或海岛天气。']
  ]],
  ['公司管理',[
    ['从六个人起步','工作室右上角点「公司管理」。可以保留原有规模，或用 31 万和 2 次事务启动薄荷小队。6 人每周工资 9 万，开发有进展时另付工具费。按常规排班，第三周就能看到销售回款。'],
    ['扩招与调动','临津有 6 个普通工位。点园区插画查看楼层、部门占用和扩租预览。确认前不收租。先选园区和人数，再确认批量招聘。每次扩租可增加一层，空置也收周租。人员可跨城调动，每人 1 万。缩编补一周基础工资。新员工会摊薄部门原有的技能和疲劳，跨城调动保留两项数值。普通员工用部门人数统计，合伙人和专员保留办公室的独立工位。'],
    ['分配人手','四个部门分别负责设计、验证、生产和渠道。默认按项目阶段与优先级自动调度。选择固定分配后，即使产品已经开卖，原来的研发小组也不会自动转去新项目。空闲人员可以支援主合同。冲刺会加班，长期疲劳会拖慢进展。'],
    ['自研和改版','起初可同时运行两款芯片，前六个租赁楼层各加一个席位。设计和验证同步推进，验证进度受设计限制。完成验证的下一周开卖。改版期间旧版继续销售，第二版开始单批成本降低 1 万。'],
    ['看懂市场','行业指数以 100 为常态。同行价格、品牌、口碑、上市时间和信任都会改变需求。同一行业的两款产品会分走彼此的订单。在「市场反馈」切换柱状图和折线图。点周次查看营收与净额，虚线表示预测。对照需求、渠道和库存，再到项目页试算报价、推广和投产。余货每 8 批收 1 万仓储费。'],
    ['长期客户','第 4 周起，在售产品可以选择「市场反馈 → 客户长单」。签约后按锁定价格每周优先直供，不占零售渠道。供货不足会赔付并降低信任。合同履行完以前不能暂停或结束项目。'],
    ['报价试算与排产','展开在售产品的「报价试算」，对比销售回款和扣除直接成本后的金额。点柱子或用方向键选报价，核对信任再应用。按上限投产便于提前备货，随单投产只补成交量，保留备货会额外留出基础需求的四分之一。后两种策略在开工的周收调度费。'],
    ['同行与渠道','连续两周低价成交引来同行跟降。两周都溢价、足额交付且卖到基础需求三成，同行会提价。两周都满足全部零售询价，下周零售询价增加 10%。两周都没接住四分之三，询价减少 15%。试单、长单和现货单都不计入零售。'],
    ['改版路线','在售项目展开「选择改版路线」，挑选通用改良、精简、低功耗或耐候。改版期间沿用旧版出货，验证通过后下一周才换版。新路线会替换上一版的路线效果。'],
    ['现金与持股','一次性投入和融资即时入账。经营净额等于自研销售减直接成本、部门薪资、楼租和上市披露费。第 20 周起达标可申请 IPO，审计需两个周末。上市后四周考核一次，可选分红、增发或回购。独立经营也能走到最后。'],
    ['公司大事记','在公司总览可以阅读合伙人的短笺。发货、组队、跨城、履约、改版、上市、拼片等 15 件事按首次达成的周末收录。市场账簿滚动保留 12 周，大事记一直保留。'],
    ['第 33 周以后','正常走完第 32 周可以继续经营。原来的结局、纪念票、专员和三份合同留在交付日。之后有独立周次与余额，普通员工、园区、项目与股权继续运作。透支额度 240 万，负余额暂停分红并收 4% 费用，最多 8 万。若超出额度，可先减支或主动移交团队与租约、封存项目，之后再启封。']
  ]],
  ['拼片与推演',[
    ['第一张试单','第一周进「公司管理」，启动薄荷小队，保留常规排班。第三周薄荷开卖后，打开「晶圆拼片」，点「试排客户单」。用常规档交出 9 批合格品，第三周周末付 20 万，第四周听屿声学自提，收回 45 万。你也可以先免费练习，或一直用自己的生产部。'],
    ['一张光罩能挤下几款芯片？','每款最多 4 块，可混放不同项目。每个红点使所在芯片少出 1 批。验证部有 1 人、达到 4 人、在折青有验证人员，各多一次校准。点或拖动芯片调整位置。用方向键选格，回车放下，R 旋转，Delete 移除。'],
    ['试排后还是不够交货','工作台会给出最少还需的校准次数。点「调整验证人手」，在园区试着招聘或调动。看好周薪和事务，再决定要不要签。记得给拼片留一次事务，回到工作台重新试排。'],
    ['交期与仓位','加急、常规、错峰分别在本周、下周、两周后交付。下单用 1 次事务，费用在当周末按面积分摊。当周撤回会归还事务。只有一张在途单，期间不能暂停或结束相关项目。试单先自提，余货入库，超仓报废。随后按策略自制，先供长单，余下分给零售和现货单。'],
    ['客户用上芯片了吗？','第一笔试单提货后，到「市场反馈」或拼片台打开「试用回信」。八封信都可以保存为图片。每种型号可选一次回访，花 1 次事务，自当周起维持三周。公开试用增加 20% 零售询价，增量向上取整。联营铺货提高渠道承接量。先看试算，如果现在缺货，可以过几周再回访。'],
    ['推演四周，再回来看','在「四周推演」试调报价、投产、推广和优先级，点图上周次查看明细。应用前不改变排产。首次应用会记下四周预期，也可以直接记录现行方案。每周结算后看复盘，找出销售、成本和固定开支带来的差额。推演基于当前人员和已知订单，不预知剧情和后续决策。'],
    ['把晶圆带回办公室','第 32 周结束前签收首张拼片，两地仓库各得一盏晶圆留影灯。将灯摆在合伙人工位三格内，到「同桌故事」听听她想说什么。点灯能回到拼片台。最近一单还能在拼片台存成留影卡。']
  ]],
  ['办公室',[
    ['两本日历','每周的两格日程用来研发、生产、外包或约会。办公室每周另有 2 次事务。开分部和投用长桥缓存各加 1 次。不使用也能过周。投资当场扣款，工资和租金从本周末起计收。'],
    ['招聘与成长','每位专员都有入职费、周薪和独立能力。在职满 4 周后加强能力。池晚晴与陶映入职后可以单独邀约。度假须先完成首次邀约，第 5 周起每周可安排一次，花 6 万和 1 次事务。'],
    ['职业发展','在「招聘」中选择已转正的专员，可以保持现职，也可投入 1 次事务任命首席专员或团队导师。首席有独立专长，导师为同城三格内没有屏风相隔的同事提供专注 +12 和舒适 +5，多位导师不叠加。心情达 80 时任命省 8 万。任命后周薪 +1 万，调动与返聘保留方向。'],
    ['两地用人','总部的 1 个额外专员工位不含四位创始人，打通隔壁再添 2 个。第 3 周起可在栖川租厂房，新增 2 个工位。可直接派驻或跨城调动，派驻每人每周另付 1 万，租公寓免除。'],
    ['缩减与返聘','解约当场支付两周基本薪资，经验保留，次周起可以返聘。退租先安置员工、撤掉附属设施。撤出不退一次投入，当周停止收租。合同签约和员工离职前已获得的进度都会保留。'],
    ['宣发签单','每周最多一次，隔 1 至 2 周按预计批次签约并收取服务费。流片前先列入预订。变换渠道可避免重复投放效果下降。建摄影棚后开发布会，派出主讲人解锁她的礼服故事。'],
    ['样片展柜','在「公司管理 → 自主项目」点「查看样片」，能旋转和拆看八款自研产品的封装。想展出剧情里的三款芯片，可以在「装修布置 → 装饰」购入展柜，点击后可旋转、开盖和分层查看样片。也可从「产品线」和「宣发」预选展品。投放当地有展柜时，微澜增加意向，回响降低成本，候鸟随调谐站点带来新单。两地陈列独立，同城效果不叠加。'],
    ['员工来信','来信不耗事务。杜若和程屿同时在职时，异地每周默契 +1，同城 +2，关系每周增长至少 5 点时 +3。默契达到 6 且读过两人的信，才能一起等那趟末班车。']
  ]],
  ['布置与工位',[
    ['逛逛办公室','按数字键 1 至 6 可依次打开六项常用功能。拖动空地平移，滚轮或双指缩放，准星键回到全景。点员工看偏好、工位和人际关系。点白板看日程，点波形工作台做研发。开设分部后可点地名切换。员工走动时不会自动过周。'],
    ['全景拍照','点顶部全景图标或按 H，收起经营面板。点人跟随，拖动画面停止跟随。可切换午后、日落、夜班、雨幕、晨雾和雨后，开摊后还能切到灯会夜。窗边灯笼与摊位一一对应，在经营画面点灯笼可直接排摊。点「窗外」单独看城市，可切换「明信片」添加当地邮戳和周次。点「拍照」保存 PNG。按 H 或 Esc 返回。结局页也可回访当时的办公室。'],
    ['布置一间新家','在「装修布置」拖动家具，或从目录挑一件再点地面。可以旋转、换色、收纳，地毯上能叠放家具。R 旋转，右键或 Esc 取消，Ctrl + Z 撤销。给门口、椅子和常用设备留条路。'],
    ['图纸与试摆','「装修 → 我的布局图纸」可在每城各存三份方案，随本机备份迁移。试摆会按当前员工、仓库和租约核对可用性。去工位页选中同事，点「试摆心愿」会尝试给他添置合适的家具。'],
    ['账单与仓库','装修不占事务，只有应用时才扣新家具款。收纳后在本地仓库免费取用。空工位收起后要重新放好才能招聘。总部打通隔壁多 32 格，分部加建中试车间多 14 格和 1 个工位。'],
    ['设施赠品','首次建设屋顶花园、摄影棚、可靠性实验室、试验站或公寓，各送一件当地专属家具。预定位置放不下时，去仓库找找。撤出设施后可以保留，重建不重复赠送。'],
    ['让谁坐窗边','打开「安排工位」，先选人再选座，有人时两人互换。专注达到 78 有加成，低于 52 有损耗。合伙人影响各自业务，专员影响周结余。舒适与专注决定每周心情变化，平均变化计入士气。'],
    ['工位心愿','两种指定家具都要覆盖座椅，连续保持两个周末，同事会准备一份回礼。在「经营简报 → 工位心愿」或点员工收取。达成委托、心愿、调谐里程碑，还能在两地仓库收到限定摆件。'],
    ['同桌故事','座距按两张椅子之间横纵格数相加。共用茶歇区有助交谈，作息不合的人紧挨着反而会疏远。相距 3 格以内且关系达到 33，部分搭档会触发「同桌故事」。每对同事首次达到 54，口碑 +1。']
  ]],
  ['栖川桥检',[
    ['沿着铁路线','第 12 周验收微澜，桥检班来取经。第 13 周预付款 120 万到账，带着原班人马、办公室和手上的账单到栖川签约。即使没赶上微澜流片，也能与合作厂一起做回响。'],
    ['十周之约','回响 02 已可量产，周末按订单自动发货。第 22 周末按合同验收交付量与认证进度。开拓订单、品牌投放和试装都能获取客户。试装消耗 10 批库存，不计交付。'],
    ['认证与踏查','封装加固、现场标定、试装和踏查能提升认证。有员工的桥头试验站每周额外 +5。栖川地图任选两位不同的在职同伴分别踏查，即可操作校时台。对齐校准方波，保留车轮峰的时间差。'],
    ['两地经营','不解校时也能验收。想收到双城的联名信，交付和认证达标之外，需要完成校时、栖川试验站有人驻守、知名度与士气各达 45。留在临津也有专属回信。']
  ]],
  ['从设计到量产',[
    ['流片签字','第 8 周末，在三项进度和资金都达标后选择封装方案。最晚第 10 周末可加急补投，多付 22 万。去白礁晶圆厂调查后能省 10 万。'],
    ['工艺与测试','设计定下电路，版图把器件与连线落到芯片上，验证会检查多种电压和温度。每周三项基础进度各加 3 点。超出门槛的部分会提高初始良率。'],
    ['前端调试','研发或量产中心有一台调试台。试着调整偏置电流、反馈电容和斩波稳零，直到功耗、带宽、带内噪声同时达标。内湾重视节电，远海重视灵敏度。提交后会收到一次验收款和良率加成，不占日程。'],
    ['晶圆修复台','第 3、13、23 周依次开放浅湾、长桥、望潮。用有限的备用行和列覆盖所有坏点。点字母或数字换掉整行或整列，再点一次可撤回。修复免费，中途离开也会保留选线。'],
    ['三块样片','同款三块都修好后，可用 1 次公司事务选择授权收钱或自研投用。投入浅湾后量产每次省 6 万，长桥每周增加 1 次事务，望潮每个开机站点每周多收 4 万。每款只能选一次。'],
    ['回片验收','先校准修调提升良率，再批量生产。合格批次进入库存，每周末按在手订单自动交付。看清良率和累计交付的两条验收线，缺订单就去开拓。'],
    ['另找出路','如果错过流片，争取签下技术授权并让三项研发都达到 65%。第 12 周末验收微澜，代工等候期略过，数值为玩法设定。']
  ]],
  ['群岛联测',[
    ['先算一遍','建站前看预计能多收多少录音、当周少卖几批和周末余额。建好第一站，展开「过境前预计」，可比较三档逐周的收录和停采。测算按当前人员与设备，不含未来补能。选择档位会立即生效，可以免费切回。'],
    ['十周的航程','第 22 周交过回响的答卷，带上 96 万预付款和 24 批候鸟现货搭船去折青。先在群岛海图建设燕尾港，安排批量生产。第 32 周验收站点、有效录音和外售批次。'],
    ['留货和外售','海图的留货线默认为 15 批，留货设置跨周保留。周末只会把超出留货量的现货按订单外售。建站用掉的芯片不计入客户交付。最后一周可以把留货切到 0，安排生产和订单。'],
    ['靠岸以前','到监测站和同伴见面，不占用日程。和恋人完成海岛支线后，归航时有段单独的对话。选好回答，去回忆相册拆开她的信封，里面会多一张岛上寄来的明信片。'],
    ['站点与补能','一座新站耗一次公司事务，建成时有 6 格电。每周先补电再采集，电量不够则留到下周。标准档耗 2 格，节能档少耗一格少录一段，追踪档多耗一格多录两段。晴、雾、风、雨分别补 3、1、2、0 格。可派补给船充满电。'],
    ['专业分工','杜若节省建站费，池晚晴减少建站用料，程屿节省补能费。栖川派驻专员可节约船费，试验站有员工时开机额外收录两段。高谨在栖川且至少两站开机时再加两段。每周每三段新录音带来一万服务费。'],
    ['灯塔旧磁带','在每座已建站点都能拾音调谐或见同伴。调谐后每次开机额外听见一段，双拱礁多三段。任意三站调谐完成，去折青灯塔查四点十七分的声音。达成三项目标、完成六站调谐、找回旧磁带且士气至少 50，可解锁特别结局。']
  ]],
  ['她们与这座城',[
    ['下班以后','每周另有一晚可以约同伴见面。约过的人能在第 13 周起一起办港口灯会。每次见面同事心情 +6，不消耗日程或公司事务。杜若和苏棠的故事以同事情谊为主。'],
    ['排摊点灯','先点摊位，再点位置即可移动或交换。让拾音与映光摊位交替相邻。每两段灯路每周收入 1 万，单段向上取整。周末亮两段会获赠星鱼灯，亮四段加 1 口碑。八段全亮后，归港有特别的回忆。'],
    ['两人计划','和恋人完成第四次私人邀约后，第 13 周起可在「下班以后」共度三晚，不必连续。第二晚的纪念品放在两处办公室的仓库，摆到她工位三格内，能提高她的专注，也会改变第三晚的对白。完成后从「结局记录 → 私人来信」重温。'],
    ['私人邀约','每周可以安排一场约会。合作、调查、聚餐与对话会改变亲密度。第二次邀约需第 4 周且达到 24，第三次需第 8 周且达到 52。'],
    ['相处的选择','第三次邀约决定关系。可以与一位可邀约角色成为恋人，也可以继续做朋友。恋爱后的第四次邀约会改变后日谈。公司的经营成绩与感情分别结算。'],
    ['三十二秒','到四个地点各调查一次。项目档案的调查笔记里有一台示波器，可以切换测试条件、对照录像与电路。最后一次调查后自动进入推理。答对能改善工艺表现，也是特别经营结局的条件之一。'],
    ['电路挑战','从研发或量产中心进入。转动线段，让左侧电源与右侧输出接通。每题首次接通提供奖励，不占日程。']
  ]],
  ['操作与回忆',[
    ['阅读','点击画面或按空格、回车，能补全当前句或翻到下一句。数字键选择回答。H 键隐藏界面，L 键可在阅读记录中搜索人名、地点或台词，F 键快进至选项或结算。Shift + F 仅跳过已读台词，遇新内容就停下。主动翻页或自动读完才记为已读，旧档和直接快进的台词按未读处理。'],
    ['工作室键盘操作','数字 1 到 6 打开底部各页。按 P 看周计划，T 看结对试作，J 读工位手记，M 看下班短讯，V 听值班来电。H 进入全景。'],
    ['菜单与照片','设置可切换原版与全年龄版，衣橱能替换标题造型。Esc 键打开菜单或退一层。标题页左右键可切换人物。相册可筛选已收藏的照片，点开可重温对白。相册与衣橱原图都支持左右滑动翻页，按 H 收起控件。抵达她的后日谈后，别忘了拆开最后一封信。'],
    ['结局记录','回忆相册里收录三款产品的验收记录、私人来信、共同记忆和公司去向。点一张未解锁的卡片查看单条提示，也可展开本页线索。解锁的信纸和明信片，可以直接从「私人来信」拆阅。'],
    ['公司历程','点周报的资金曲线可看完整历程，也可以从「项目档案 → 经营周报」和结局页打开。点曲线或拖动，回看每周流水和来信。交付数取在制型号的当周外售量。点击最高、最低可直达对应周。'],
    ['两版衣橱','八位同伴共有 92 套常规衣装，原版还多 32 套四季新装。办公室按 I 可以挑选，按 Z 可以在原图里放大细节。切换版本保留解锁进度。'],
    ['通关纪念票','旅程结束后可以换一张票面照片，保存 1920 × 1080 的 PNG。纪念票记录沿途验收、累计交付和历周资金变化。更换照片不会改动相册或进度。'],
    ['本地版本','所有图像、两段配乐和界面字体均随游戏提供。角色与剧情均为虚构。配乐在第一次点击或键盘操作后开始，可随时调低或关闭。']
  ]]
] as const
function OfficeChapter(){
  const view=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const ctx=view.current?.getContext('2d')
    if(ctx)ctx.drawImage(skyline(544,220,'bay',1),0,0)
  },[])
  return <div className="edition-chapter office-chapter">
    <canvas width="544" height="220" ref={view} aria-hidden/>
    <div><small>3.7.0　/　办公室手记</small><h3>工位之间</h3><p>等回片的日子里，听一听身边的声音。</p></div>
    <Memento kind="tape"/>
  </div>
}

function PortAlbum(){
  const [picked,pick]=useState(0)
  const site=wharves[picked]
  function walk(n:number){pick(i=>(i+n+wharves.length)%wharves.length)}
  return <div className="port-album">
    <QuayView site={site}/>
    <div><small>3.10.0　/　沿岸相册</small><h3>下一班船</h3></div>
    <nav aria-label="沿岸相册">
      <button onClick={()=>walk(-1)} aria-label="上一处风景"><ChevronLeft/></button>
      <span aria-live="polite">{pad(picked+1)}　{horizons[site].name}</span>
      <button onClick={()=>walk(1)} aria-label="下一处风景"><ChevronRight/></button>
    </nav>
  </div>
}

const lateStills=[
  ['relay','夜班联测台','把测试台借出去，还是跟着客户一起试？'],
  ['noodles','晚班的两碗面','“要是雨一直不停呢？”'],
  ['rooftop','天台末场','两把椅子，留给上回没说完的话。'],
  ['firstboat','第一班船','天亮了。来看看昨晚的回信。']
] as const
function LatePrints(){
  const art=useArt()
  const [ix,turn]=useState(0)
  const [id,label,phrase]=lateStills[ix]
  return <section className="late-prints">
    <div aria-live="polite"><img alt="" key={id} src={art(id)}/>
      <span><small>{editionLabel}</small><b>{label}</b>{phrase}</span></div>
    <div role="group" aria-label="散场以后场景">
      {lateStills.map(([key,name],i)=><button key={key} aria-pressed={ix===i} onClick={()=>turn(i)}>
        <img alt="" src={art(key)}/><span>{name}</span></button>)}
    </div>
  </section>
}

export function Guide({edition=false}:{edition?:boolean}){
  const {game,library:{settings},open}=useUI()
  const updates=help.findIndex(h=>h[0]==='启航之前')
  const [tab,go]=useState<number>(edition?updates:game&&coast(game)?help.findIndex(h=>h[0]==='群岛联测'):0)
  const current=useRef<HTMLButtonElement>(null)
  useEffect(()=>{current.current?.scrollIntoView({block:'nearest',inline:'nearest'})},[tab])
  return <Modal title="游戏手册" wide scene="negatives" classes="guide">
    <div className="guide-body">
    <div className="tabs guide-tabs">{help.map(([label],i)=><button key={label} ref={tab===i?current:undefined} aria-pressed={tab===i} onClick={()=>go(i)}>{label}</button>)}</div>
    <div className="scroll" key={tab}>
      {tab===updates&&<LatePrints/>}
      {help[tab][0]==='四季衣橱'&&<GuideCloset/>}
      {help[tab][0]==='等你下班'&&<NightAlbum/>}
      {help[tab][0]==='下一班船'&&<PortAlbum/>}
      {help[tab][0]==='小芯带路'&&<button className="coach-now coach-intro" onClick={()=>open('coach')} aria-label="打开 AI 小助手">
        <ChipMark/><span><small>小芯带路　/　AI 小助手</small><strong>看看这周要做什么。</strong></span><ChevronRight/>
      </button>}
      {help[tab][0]==='下周一见'&&<div className="edition-chapter trial-chapter">
        <div><small>3.8.0　/　试作台</small><h3>下周一见</h3><p>“十秒也太快了。”陶映把第一版退了回来。</p></div>
        <TrialArt person="tao"/>
      </div>}
      {help[tab][0]==='工位之间'&&<OfficeChapter/>}
      {help[tab][0]==='拼片与推演'&&<div className="edition-chapter">
        <LiveRoom gold={false} still={settings.reduce}/>
        <div><small>3.6.0　/　晶圆拼片</small><h3>同一片硅</h3><p>从一格光罩，到客户手中。</p></div>
      </div>}
      {game&&tab===0&&<div className="hint">{budgetAdvice(game)}</div>}
      {help[tab][1].map(([title,text])=><article key={title}><h3>{title}</h3><p>{text}</p></article>)}
    </div>
    </div>
  </Modal>
}

function thumbnail(g:Game):Artwork{
  if(g.growth?.after)return g.growth.capital.listing?'bell':'campus'
  if(g.phase==='end')return finaleArt(g)
  return g.script[0]?.art??(coast(g)?'beacon':townArt(g))
}
export function Saves({mode}:{mode:'load'|'save'}){
  const image=useArt()
  const {game,library,storage,play,update,open,ask,toast,home,trial}=useUI()
  const [fileIssue,inspect]=useState<Rescue>()
  const input=useRef<HTMLInputElement>(null)
  const saving=mode==='save'
  const awaitingReview=storage.status.condition==='unverified'||storage.status.condition==='conflict'
  const locked=awaitingReview||!!storage.waiting
  const protectedFile=!!storage.rescue&&!storage.status.dirty
  const listed=protectedFile?storage.rescue?.copy:library
  function useSlot(s:Saved|null,i:number){
    if(saving&&game&&i>0){
      const save=async()=>{
        const manual=[...library.manual]
        manual[i-1]={game,at:Date.now(),...(library.auto?.game===game&&library.auto.weekStart?{weekStart:library.auto.weekStart}:{})}
        if(await update({...library,manual},'manual'))toast('进度已存入位置 '+pad(i))
      }
      if(s)ask({title:'覆盖位置 '+pad(i),body:'这里已有第 '+turn(s.game)+' 周的手动存档。确认将它替换为当前进度吗？',ok:'覆盖存档',run:save})
      else save()
    }else if(s&&!saving){
      const load=async()=>{if(await play(s.game,s))toast('已读入第 '+turn(s.game)+' 周的进度')}
      if(library.auto&&s!==library.auto&&library.auto.game!==s.game)ask({title:'读取手动存档',body:'自动存档将切换到这个进度。手动存档、相册和衣橱会保留。',ok:'读取',run:load})
      else load()
    }
  }
  async function importFile(file?:File){
    if(!file)return
    try{
      inspect(undefined)
      if(file.size>maxFileBytes){track('import','tooLarge');toast('文件超出备份容量，原进度未改动');return}
      const raw=await file.text()
      if(!input.current)return
      const data=restoreLibrary(raw)
      if(!data){track('import','invalid');inspect(inspectRecord(raw));toast('无法识别这份备份，原进度未改动');return}
      if(trial&&!trialRecord(data)){track('import','invalid');toast('备份含第 12 周以后的内容，请在完整模式导入。');return}
      const rescue=storage.rescue
      const notice='将替换本机全部记录，包括图纸、衣橱购买记录及设置。'
      ask({title:'导入完整备份',body:rescue?notice+'建议先下载原始记录。':
        <CompareRecords current={library} incoming={data} label="导入" notice={notice}/>,
        backup:rescue?()=>downloadSave(rescue.raw,'原始记录'):()=>exportLibrary(library),
        ok:'确认导入',run:async()=>{if(await update(data,'import')){home();toast('备份已导入，可从主菜单读取')}}})
    }catch{track('import','failure');toast('未能读取文件，请重新选择')}
  }
  return <Modal title={saving?'保存进度':'读取存档'} wide scene="archive" classes="saves" aside={game&&<button className="quiet" disabled={!!storage.waiting} onClick={()=>open(saving?'load':'save')}>{saving?'切换至读档':'切换至存档'}</button>}>
    <div className="scroll">
      {trial&&<p className="trial-notice">独立试玩区 · 仅接受第 1 至 12 周的进度，不会覆盖完整模式。</p>}
      <SaveRepair file={fileIssue} clear={()=>inspect(undefined)}/>
      {protectedFile&&listed&&<h3 className="rescue-heading">可恢复副本　·　只读预览</h3>}
      {listed&&<div className="slot-list">
        {[listed.auto,...listed.manual].map((s,i)=>protectedFile&&!s?null:<button key={i} className={s?'filled-slot':'blank-slot'} onClick={()=>useSlot(s,i)} disabled={locked||protectedFile||(saving?i===0:!s)} aria-label={(i?'位置 '+pad(i):'自动存档')+(s?' 第 '+turn(s.game)+' 周':' 空')}>
          {s?<img src={image(thumbnail(s.game))} alt=""/>:<span className="empty-slot"><CircuitSeal/></span>}
          <span><b>{i?'位置 '+pad(i):'自动存档'}{s?.game.ledger?' · 挑战':''}
            {s&&!s.game.growth?.after&&<em>{{plan:'排期中',read:'剧情中',report:'本周结算',end:'故事结局'}[s.game.phase]}</em>}</b>
          {s?<><span>第 {pad(turn(s.game))} 周 · {s.game.growth?.after?'长期经营':s.game.ending?companyResult(s.game).title:turn(s.game)>12?productName(s.game):contracts[s.game.route].name} · {funds(s.game)} 万</span><small>{new Date(s.at).toLocaleString('zh-CN',{hour12:false})}</small></>:<span>{saving?'保存到这里':'空白位置'}</span>}</span>
          <ChevronRight/>
        </button>)}
      </div>}
    </div>
    <div className="next-row"><small>{awaitingReview?'本页与本机可能不一致':storage.status.dirty?'导出仅在本页的副本':storage.rescue?'原始记录已保护':'本机记录 · 含相册、衣橱与设置'}</small><div className="btns">
      <button className="quiet" disabled={locked} onClick={()=>input.current?.click()}><Upload/>导入</button>
      <input type="file" ref={input} accept=".json,application/json" hidden onChange={e=>{void importFile(e.target.files?.[0]);e.currentTarget.value=''}}/>
      {!protectedFile&&<button className="soft" onClick={()=>exportLibrary(library)}><Download/>导出备份</button>}
    </div></div>
  </Modal>
}
export const albumHints:Record<Moment,string>={cover:'主视觉',work:'工作日',field:'调查',date:'初约',crisis:'交心',night:'告白',together:'恋人邀约',gala:'担任发布会主讲',trip:'栖川踏查',holiday:'共度假日',end:'后日谈',isle:'建站后赴约',after:'下班以后',festival:'港口灯会'}
export function unlockHint(p:Lead,m:Moment){
  if(m==='after')return '在下班以后与她碰面'
  if(m==='festival')return '灯会期间去她的摊位'
  if(m==='isle')return '建成'+islands[sites.find(k=>islands[k].lead===p)!].name+'站后，在海图中见她'
  if(isNewcomer(p)&&(m==='work'||m==='field'))return m==='work'?'入职来信':'外勤来信'
  return albumHints[m]
}
const staffShots:Record<TeamPhoto,[string,string]>={
  'du-after':['两碗面','在下班以后与杜若碰面'],'du-festival':['末班小火车','去杜若的灯会摊位'],
  'su-after':['杯子借我一下','在下班以后与苏棠碰面'],'su-festival':['瓶子里的岛','去苏棠的灯会摊位'],
  'du-cover':['杜若 · 报到','录用杜若'],'cheng-cover':['程屿 · 报到','录用程屿'],'du-evening':['第十九班车','杜若来信'],'cheng-evening':['错过的一站','程屿来信'],
  'crew-pair':['两个人的末班车','两封来信 · 同车出发'],'gao-cover':['高谨 · 报到','录用高谨'],'gao-evening':['第一张废稿','高谨来信'],'su-cover':['苏棠 · 报到','录用苏棠'],'su-evening':['天台的夜宵','苏棠来信']
}
const letters:Record<Lead,string[]>={
  chi:[
    '第一次给你那枚蓝玻璃的时候，我先在自己的手心里攥了一会儿。没硌出红印子，才敢给你。',
    '可你一拿到手，就去摸那块没磨圆的边。我问你怕不怕，你说，不摸一下，下次怎么认得出是你做的。',
    '这一炉出了十一枚。哪一枚是你的，我想考考你。'
  ],
  tao:[
    '冲洗店的老板今天拦着我，非要跟我说，你有一卷照片没对上焦，拍的都是手。',
    '我在柜台前一张一张看完了。接过咖啡的手，帮我拎三脚架的手，最后一张，你把两只手都伸过来，想替我遮太阳。',
    '我跟老板说，再洗一套，给那双手的主人。'
  ],
  shen:[
    '昨晚整理抽屉，我找到了第一次见面时那颗空壳。背面有一道小划痕，我一直以为是镊子夹的。拿放大镜看了，竟然是你刻的一个小小的“早”字。',
    '我想起那阵子，你每天都比我先到。推开门，咖啡还冒着热气，你说一声早，我就觉得，再难测的信号，今天也该找得到。',
    '明天换我先起。别设闹钟了。'
  ],
  xia:[
    '先说好，不许拿这张纸去给他们传阅。上次你说想知道，为什么最开始那条新手线，我偏偏挑了那么难的一条。',
    '因为那条线下面，只有一张能坐两个人的垫子。你往左挪一挪，我就有地方坐了。结果你一屁股坐在正中间，还招呼我去搬凳子。',
    '这回我把凳子收了。往左一点，等我回来。'
  ],
  xu:[
    '开会前我列过一张清单，写着和合伙人谈恋爱的十个麻烦。后来我们在楼下躲雨，走到车边，我摸到口袋里那张纸，已经湿透了。',
    '今天又想起了其中一条。吵架以后，第二天还得见面。',
    '昨天我们为了窗边摆几张桌子吵到打烊。今天一早，你拎着两屉烧卖，在店外面朝我招手。我想，幸好第二天还得见面。'
  ],
  lin:[
    '个展结束了。最后一个来看展的小女孩问我，为什么每张图上都有一块白白的，像有人把手放在上面。',
    '我告诉她，第一次晒的时候，有个人帮我挡了太久的太阳。后来每一张，我都偷偷留了那个形状。',
    '她说，下次能不能也让她试试。明天我想再晒一张。这回换我挡着，你替我按住玻璃。'
  ]
}
export function AlbumViewer(){
  const image=useArt()
  const {library:{album},chosen,game,back}=useUI()
  const [p,set]=useState(game?.partner||chosen)
  const [team,teamPage]=useState(!game?.partner&&(album.pinned==='du'||album.pinned==='su'))
  const [roll,cityPage]=useState(false)
  const [view,show]=useState<Artwork|null>(null)
  const [hidden,hide]=useState(false)
  const [last,remember]=useState<Artwork>()
  const [only,filter]=useState(false)
  function closePhoto(){
    if(view)remember(view)
    show(null);seek(-1);hide(false)
  }
  const [replay,seek]=useState(-1)
  const [ends,end]=useState(false)
  const [page,chapter]=useState(()=>currentVolume(game,album.outcomes))
  const {earned,total}=progress(album.outcomes)
  const [letter,readLetter]=useState(false)
  const [insert,showInsert]=useState<0|1|undefined>()
  const hasLetter=album.outcomes.includes(epilogueTitle(p))
  const cards=([0,1] as const).filter(n=>album.outcomes.includes(promiseName(p,n)))
  const enclosed=insert!==undefined&&cards.includes(insert)?keepsakes[p].endings[insert]:undefined
  const pages=team?snapshots.map(id=>({art:id as Artwork,title:staffShots[id][0],hint:staffShots[id][1]}))
    :moments.map((m,i)=>({art:makeArt(p,m),title:cast[p].cuts[i],hint:unlockHint(p,m)}))
  const seen=pages.map(item=>item.art).filter(id=>album.unlocked.includes(id))
  const index=view?seen.indexOf(view):-1
  const id=view
  const title=pages.find(item=>item.art===id)?.title??''
  const lines=id?album.frames[id]||[]:[]
  const slide=(n:number)=>{show(seen[(index+n+seen.length)%seen.length]);seek(-1)}
  const swipe=usePhotoSwipe(!!view,slide,()=>hide(!hidden))
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(letter&&e.key==='Escape'){e.stopImmediatePropagation();readLetter(false);return}
      if(view&&e.code==='KeyH'&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.repeat){hide(!hidden);return}
      if(view&&e.key==='Escape'){e.stopImmediatePropagation();hidden?hide(false):closePhoto();return}
      if(view&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))slide(e.key==='ArrowLeft'?-1:1)
    }
    window.addEventListener('keydown',key,true)
    return()=>window.removeEventListener('keydown',key,true)
  })
  if(letter&&hasLetter)return <div className="fullscreen-layer letter" role="dialog" aria-label="给你的信">
    <Backdrop art={makeArt(p,enclosed?'isle':'end')}/>
    <IconButton label="收起信件" onClick={()=>readLetter(false)}><X/></IconButton>
    <article className="scroll" key={enclosed?.[2]||'letter'}>
      {!!cards.length&&<nav className="packet-tabs" aria-label="信封里的收藏">
        <button aria-pressed={!enclosed} onClick={()=>showInsert(undefined)}>信纸</button>
        {cards.map((n,i)=><button key={n} aria-pressed={n===insert} onClick={()=>showInsert(n)}>明信片{cards.length>1?' '+(i+1):''}</button>)}
      </nav>}
      {enclosed?<div className="postmark">
        <header><span>折青群岛<br/>{keepsakes[p].location}</span><span>海　邮<br/>32</span></header>
        <h2>{enclosed[2]}</h2>
        <p>{enclosed[3]}</p><footer>{cast[p].name}</footer>
      </div>:<>
        <h2>给你</h2>
        {letters[p].map(line=><p key={line}>{line}</p>)}
        <footer>{cast[p].name}</footer>
      </>}
    </article>
  </div>
  if(view&&id){
    const speech=lines[replay]
    return <div className="fullscreen-layer lightbox" role="dialog" aria-label="回忆照片">
      <img src={image(id)} alt={(team?'':cast[p].name)+title}/>
      <button className="advance-area" aria-label={hidden?'恢复界面':'收起照片控件'} tabIndex={-1} {...swipe}/>
      {!hidden&&<>
      <IconButton label="隐藏界面" onClick={()=>hide(true)} className="photo-hide"><EyeOff/></IconButton>
      <IconButton label="关闭照片" onClick={closePhoto}><X/></IconButton>
      <div className="photo-controls"><IconButton label="上一张" onClick={()=>slide(-1)}><ChevronLeft/></IconButton>
        <span>{title}<small>{pad(index+1)} / {pad(seen.length)}</small></span>
        <IconButton label="下一张" onClick={()=>slide(1)}><ChevronRight/></IconButton>
        {lines.length>0&&<button className="soft" onClick={()=>seek(speech?-1:0)}>{speech?'收起对白':'重温对白'}</button>}
      </div>
      {speech&&<button className="replay-text" onClick={()=>seek(replay+1>=lines.length?-1:replay+1)}>
        <b style={{color:inkOf(speech.who)}}>{speaker(speech.who)||'旁白'}</b><span>{speech.text}</span><small>{replay+1} / {lines.length}　<ChevronRight/></small>
      </button>}
      </>}
    </div>
  }
  return <div className="fullscreen-layer album" role="dialog" aria-modal="true" aria-label={ends?'结局记录':'回忆相册'} style={css({'--tone':team?'#a4e2da':cast[p].color})}>
    <div className="album-main">
      <header className="panel-top"><SceneInk scene={ends?'homeward':'negatives'}/><h2>{ends?'结局记录':'回忆相册'}</h2><span className="muted">{ends?earned:album.unlocked.length} / {ends?total:totalPhotos}</span><button className="quiet" onClick={()=>end(!ends)}>{ends?<Pictures/>:<Heart/>}{ends?'角色照片':'结局记录'}</button><IconButton label="关闭" onClick={back}><X/></IconButton></header>
      {ends?<OutcomeBook page={page} select={chapter} open={(id,index)=>{
        set(id);teamPage(false);showInsert(index);readLetter(true)
      }}/>:<>
        <div className="tabs album-tabs">{leads.map(q=><button key={q} aria-pressed={!team&&!roll&&p===q} onClick={()=>{cityPage(false);teamPage(false);set(q)}}><Face id={q}/>{cast[q].name}</button>)}
          <button aria-pressed={!roll&&team} onClick={()=>{cityPage(false);teamPage(true)}}>同事</button>
          <button aria-pressed={roll} onClick={()=>cityPage(true)}>城市底片</button>
        </div>
        {roll?<CityPrints/>:<>
        <AlbumShelf key={team?'team':p} pages={pages} seen={seen} show={show} featured={last} only={only} filter={filter}/>
        {team?<footer className="album-foot"><small className="muted">招聘入职与员工来信会留下照片。两位同事的末班车，等你来安排。</small></footer>:<footer className="album-foot">
          <small className="muted">{cast[p].age} 岁　·　{cast[p].role}　·　{cast[p].hobby}</small>
          <button className="soft mail-tile" disabled={!hasLetter} onClick={()=>{showInsert(undefined);readLetter(true)}}>
            <Mail/>{hasLetter?'拆开信封'+(cards.length?' · 明信片 '+cards.length:''):'后日谈后开启来信'}
          </button>
        </footer>}
        </>}
      </>}
    </div>
  </div>
}
