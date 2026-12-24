import { useEffect, useRef, useState } from 'react'
import { BookOpen, ChevronLeft, ChevronRight, Download, Folder, Heart, Home, Image as Pictures, LockKeyhole, Mail, Play, Save, Settings, Upload, X } from 'lucide-react'
import { budgetAdvice } from './story.ts'
import { allVerdicts } from './sequel.ts'
import { townArt } from './enterprise.ts'
import { cast, contracts, epilogueTitle, isNewcomer, leads, makeArt, moments, pad, sequel, snapshots, speaker, totalPhotos } from './model.ts'
import type { Artwork, Game, Lead, Moment, TeamPhoto } from './model.ts'
import { exportLibrary, parseLibrary } from './storage.ts'
import type { Saved } from './storage.ts'
import { Backdrop, IconButton, Modal, useArt, useGame, useUI } from './ui.tsx'

export function Pause(){
  const {open,close,home}=useUI()
  const game=useGame()
  const rows=[
    {name:'返回游戏',icon:Play,run:close},
    {name:'保存进度',icon:Save,run:()=>open('save')},
    {name:'读取存档',icon:Folder,run:()=>open('load')},
    {name:'回忆相册',icon:Pictures,run:()=>open('album')},
    {name:'游戏手册',icon:BookOpen,run:()=>open('guide')},
    {name:'游戏设置',icon:Settings,run:()=>open('settings')},
    {name:'回到主菜单',icon:Home,run:home}
  ]
  return <Modal title="游戏菜单" classes="compact pause" aside={<small className="muted">第 {pad(game.week)} 周</small>}>
    <div className="scroll menu-list">{rows.map(({name,icon:Icon,run})=><button key={name} onClick={run}><Icon/>{name}<ChevronRight/></button>)}</div>
  </Modal>
}

export function SettingsPanel(){
  const {library:{settings:s},setOptions,open}=useUI()
  return <Modal title="游戏设置" classes="preferences">
    <div className="scroll">
      <div className="art-setting"><span>人物美术</span><div className="tabs" role="group" aria-label="人物美术">
        <button aria-pressed={s.edition==='family'} onClick={()=>setOptions({edition:'family'})}>全年龄版</button>
        <button aria-pressed={s.edition==='original'} onClick={()=>setOptions({edition:'original'})}>原版</button>
      </div></div>
      <small className="muted version-hint">{s.edition==='family'?'全年龄服装，含日常、礼服与假日造型。':'原版服装，含低领礼服与度假泳装。'}两版共享进度和相册。</small>
      <div><label htmlFor="music">配乐音量</label><input type="range" id="music" value={s.music} onChange={e=>setOptions({music:+e.target.value,muted:false})}/><button className="soft" onClick={()=>setOptions({muted:!s.muted,music:s.music||36})}>{s.muted?'已静音':s.music+'%'}</button></div>
      <div><span>文字速度</span><div className="tabs">{['即显','标准','舒缓','快速'].map((t,n)=><button key={t} aria-pressed={s.speed===n} onClick={()=>setOptions({speed:n})}>{t}</button>)}</div></div>
      <div><label htmlFor="pace">自动翻页</label><input type="range" id="pace" min={1.6} max={7} step={.2} value={s.interval} onChange={e=>setOptions({interval:+e.target.value})}/><span>{s.interval.toFixed(1)} 秒</span></div>
      <div><span>对话字号</span><div className="tabs">{[.9,1,1.15].map((n,i)=><button key={n} aria-pressed={s.size===n} onClick={()=>setOptions({size:n})}>{['小','标准','大'][i]}</button>)}</div></div>
      <div><span>减少动态效果</span><button className="soft" aria-pressed={s.reduce} onClick={()=>setOptions({reduce:!s.reduce})}>{s.reduce?'已开启':'已关闭'}</button></div>
      <small className="muted">减少动态效果会关闭逐字显示，让员工先留在座位上。点办公室的播放键可恢复走动。自动和快进在选项前停下。</small>
    </div>
    <div className="next-row"><small className="muted">设置自动保存于本机</small><button onClick={()=>open('guide')} className="soft"><BookOpen/>游戏手册</button></div>
  </Modal>
}

const help=[
  ['本周怎么安排',[
    ['每周两格','选两项日程，点「推进本周」。按从左到右的顺序结算，可以先接外包再付设备费。点已排日程可撤销。预计结余含固定支出、专员工位产出、到期签约和出货，未计入剧情选择与流片款。'],
    ['新手建议','第一周选电路设计和版图实现，第二周选仿真验证与私人邀约。每周记得留意账面资金。没时间做电路小游戏，也能正常通关。'],
    ['预算与士气','技术外包回款快，消耗士气。客户路演能积累口碑。士气达到 85，研发效率提高 10%。低于 40 时降为八成，低于 20 时仅剩约六成。资金为负时有一次紧急周转机会。'],
    ['随时保存','系统按对白和操作自动存档，另有六个手动位置。不同浏览器、文件位置和网址的本地存档可能互不相通。迁移前请在存档页导出备份。']
  ]],
  ['办公室',[
    ['两本日历','每周的两格日程用来研发、生产、外包或约会。办公室另有 2 次事务，开分部后为 3 次。不使用也能过周。投资当场扣款，工资和租金从本周末起计收。'],
    ['招聘与成长','每位专员都有入职费、周薪和独立能力。在职满 4 周后加强能力。池晚晴与陶映入职后可以单独邀约。度假须先完成首次邀约，第 5 周起每周可安排一次，花 6 万和 1 次事务。'],
    ['两地用人','总部的 1 个额外专员工位不含四位创始人，打通隔壁再添 2 个。第 3 周起可在栖川租厂房，新增 2 个工位。可直接派驻或跨城调动，派驻每人每周另付 1 万，租公寓免除。'],
    ['缩减与返聘','解约当场支付两周基本薪资，经验保留，次周起可以返聘。退租先安置员工、撤掉附属设施。撤出不退一次投入，当周停止收租。合同签约和员工离职前已获得的进度都会保留。'],
    ['宣发签单','每周最多一次，隔 1 至 2 周按预计批次签约并收取服务费。流片前先列入预订。变换渠道可避免重复投放效果下降。建摄影棚后开发布会，派出主讲人解锁她的礼服故事。'],
    ['员工来信','来信不耗事务。杜若和程屿同时在职时，异地每周默契 +1，同城 +2，关系每周增长至少 5 点时 +3。默契达到 6 且读过两人的信，才能一起等那趟末班车。']
  ]],
  ['布置与工位',[
    ['逛逛办公室','拖动空地平移，滚轮或双指缩放，准星键回到全景。点员工看偏好、工位和人际关系。点白板看日程，点波形工作台做研发。开设分部后可点地名切换。员工走动时不会自动过周。'],
    ['全景拍照','点顶部全景图标或按 H，收起经营面板。点人跟随，拖动画面停止跟随。可以切换光照，隐藏姓名后点「拍照」保存干净的 PNG。按 H 或 Esc 返回。结局页也可回访当时的办公室。'],
    ['布置一间新家','在「装修布置」拖动家具，或从目录挑一件再点地面。可以旋转、换色、收纳，地毯上能叠放家具。R 旋转，右键或 Esc 取消，Ctrl + Z 撤销。给门口、椅子和常用设备留条路。'],
    ['账单与仓库','装修不占事务，只有应用时才扣新家具款。收纳后在本地仓库免费取用。空工位收起后要重新放好才能招聘。总部打通隔壁多 32 格，分部加建中试车间多 14 格和 1 个工位。'],
    ['设施赠品','首次建设屋顶花园、摄影棚、可靠性实验室、试验站或公寓，各送一件当地专属家具。预定位置放不下时，去仓库找找。撤出设施后可以保留，重建不重复赠送。'],
    ['让谁坐窗边','打开「安排工位」，先选人再选座，有人时两人互换。专注达到 78 有加成，低于 52 有损耗。合伙人影响各自业务，专员影响周结余。舒适与专注决定每周心情变化，平均变化计入士气。'],
    ['同桌故事','座距按两张椅子之间横纵格数相加。共用茶歇区有助交谈，作息不合的人紧挨着反而会疏远。相距 3 格以内且关系达到 33，部分搭档会触发「同桌故事」。每对同事首次达到 54，口碑 +1。']
  ]],
  ['双城来信',[
    ['两种开局','第一季公司存续，结局可接续第 13 周，保留资金、团队、空间、人际关系并到账 120 万。标题选择「双城来信」独立开始，初始 228 万。两种方式都可以不招聘、不开分部。'],
    ['十周之约','回响 02 已可量产，周末按订单自动发货。第 22 周末按合同验收交付量与认证进度。开拓订单、品牌投放和试装都能获取客户。试装消耗 10 批库存，不计交付。'],
    ['认证与踏查','封装加固、现场标定、试装和踏查能提升认证。有员工的桥头试验站每周额外 +5。栖川地图任选两位不同的在职同伴分别踏查，即可操作校时台。对齐校准方波，保留车轮峰的时间差。'],
    ['两地经营','不解校时也能验收。想收到双城的联名信，交付和认证达标之外，需要完成校时、栖川试验站有人驻守、知名度与士气各达 45。独守临津另有专属结局。']
  ]],
  ['从设计到量产',[
    ['流片签字','第 8 周末，在三项进度和资金都达标后选择封装方案。最晚第 10 周末可加急补投，多付 22 万。去白礁晶圆厂调查后能省 10 万。'],
    ['工艺与测试','设计定下电路，版图把器件与连线落到芯片上，验证会检查多种电压和温度。每周三项基础进度各加 3 点。超出门槛的部分会提高初始良率。'],
    ['前端调试','研发或量产中心有一台调试台。试着调整偏置电流、反馈电容和斩波稳零，直到功耗、带宽、带内噪声同时达标。内湾重视节电，远海重视灵敏度。提交后会收到一次验收款和良率加成，不占日程。'],
    ['回片验收','先校准修调提升良率，再批量生产。合格批次进入库存，每周末按在手订单自动交付。看清良率和累计交付的两条验收线，缺订单就去开拓。'],
    ['另找出路','如果错过流片，争取签下技术授权并让三项研发都达到 65%。第一季以 12 个决策周讲述创业过程，代工等候期略过，数值为玩法设定。']
  ]],
  ['她们与这座城',[
    ['私人邀约','每周可以安排一场约会。合作、调查、聚餐与对话会改变亲密度。第二次邀约需第 4 周且达到 24，第三次需第 8 周且达到 52。'],
    ['相处的选择','第三次邀约决定关系。可以与一位可邀约角色成为恋人，也可以继续做朋友。恋爱后的第四次邀约会改变后日谈。公司的经营成绩与感情分别结算。'],
    ['三十二秒','到四个地点各调查一次。项目档案的调查笔记里有一台示波器，可以切换测试条件、对照录像与电路。最后一次调查后自动进入推理。答对能改善工艺表现，也是特别经营结局的条件之一。'],
    ['电路挑战','从研发或量产中心进入。转动线段，让左侧电源与右侧输出接通。每题首次接通提供奖励，不占日程。']
  ]],
  ['操作与回忆',[
    ['阅读','点击画面或按空格、回车，能补全当前句或翻到下一句。数字键选择回答。H 键隐藏界面，L 键查看记录，F 键快进至选项或结算。'],
    ['菜单与照片','设置可切换原版与全年龄版，衣橱能替换标题造型。Esc 键打开菜单或退一层。标题页左右键可切换人物。相册保存见过的照片，点开可全屏欣赏或重温对话，不会改动故事进度。抵达她的后日谈后，别忘了拆开最后一封信。'],
    ['本地版本','所有图像、两段配乐和界面字体均随游戏提供。角色与剧情均为虚构。配乐在第一次点击或键盘操作后开始，可随时调低或关闭。']
  ]]
] as const
export function Guide(){
  const [tab,go]=useState(0)
  const {game}=useUI()
  return <Modal title="游戏手册" wide classes="guide">
    <div className="tabs guide-tabs">{help.map(([label],i)=><button key={label} aria-pressed={tab===i} onClick={()=>go(i)}>{label}</button>)}</div>
    <div className="scroll" key={tab}>
      {game&&tab===0&&<div className="hint">{budgetAdvice(game)}</div>}
      {help[tab][1].map(([title,text])=><article key={title}><h3>{title}</h3><p>{text}</p></article>)}
    </div>
  </Modal>
}

function thumbnail(g:Game):Artwork{
  if(g.phase==='end'&&g.partner)return makeArt(g.partner,'end')
  return g.script[0]?.art??(g.phase==='end'?(sequel(g)?'qichuan':g.tapeWeek?'chip':'city'):townArt(g))
}
export function Saves({mode}:{mode:'load'|'save'}){
  const image=useArt()
  const {game,library,blocked,play,update,open,ask,close,toast,home}=useUI()
  const input=useRef<HTMLInputElement>(null)
  const saving=mode==='save'
  function useSlot(s:Saved|null,i:number){
    if(saving&&game&&i>0){
      const save=()=>{
        const manual=[...library.manual]
        manual[i-1]={game,at:Date.now()}
        update({...library,manual})
        toast('进度已存入位置 '+pad(i)+(blocked?'，请导出备份':''))
      }
      if(s)ask({title:'覆盖位置 '+pad(i),body:'这里已有第 '+s.game.week+' 周的手动存档。确认将它替换为当前进度吗？',ok:'覆盖存档',run:save})
      else save()
    }else if(s&&!saving){
      const load=()=>{close();play(s.game);toast('已读入第 '+s.game.week+' 周的进度')}
      if(library.auto&&s!==library.auto&&library.auto.game!==s.game)ask({title:'读取手动存档',body:'自动存档将切换到这个进度。现有手动存档和相册都会保留。',ok:'读取',run:load})
      else load()
    }
  }
  async function importFile(file?:File){
    if(!file)return
    try{
      const data=file.size>5000000?null:parseLibrary(await file.text())
      if(!data){toast('无法识别这份备份，原进度未改动');return}
      ask({title:'导入完整备份',body:'将用文件中的自动存档、'+data.manual.filter(Boolean).length+' 份手动存档、回忆相册及设置替换本机记录。建议先导出本机备份。',ok:'确认导入',run:()=>{home();update(data,true);toast('备份已导入，可从主菜单读取')}})
    }catch{toast('未能读取文件，请重新选择')}
  }
  return <Modal title={saving?'保存进度':'读取存档'} wide classes="saves" aside={game&&<button className="quiet" onClick={()=>open(saving?'load':'save')}>{saving?'切换至读档':'切换至存档'}</button>}>
    <div className="scroll">
      {blocked&&<p className="bad">{blocked}</p>}
      <div className="slot-list">
        {[library.auto,...library.manual].map((s,i)=><button key={i} onClick={()=>useSlot(s,i)} disabled={saving?i===0:!s} aria-label={(i?'位置 '+pad(i):'自动存档')+(s?' 第 '+s.game.week+' 周':' 空')}>
          {s?<img src={image(thumbnail(s.game))} alt=""/>:<span className="empty-slot"><Save/></span>}
          <span><b>{i?'位置 '+pad(i):'自动存档'}</b>
          {s?<><span>第 {pad(s.game.week)} 周 · {s.game.ending||(sequel(s.game)?'双城来信':contracts[s.game.route].name)} · {s.game.cash} 万</span><small>{new Date(s.at).toLocaleString('zh-CN',{hour12:false})}</small></>:<span>空白位置</span>}</span>
          <ChevronRight/>
        </button>)}
      </div>
    </div>
    <div className="next-row"><small>本机记录 · 包含相册与设置</small><div className="btns">
      <button className="quiet" onClick={()=>input.current?.click()}><Upload/>导入</button>
      <input type="file" ref={input} accept=".json,application/json" hidden onChange={e=>{void importFile(e.target.files?.[0]);e.currentTarget.value=''}}/>
      <button className="soft" onClick={()=>exportLibrary(library)}><Download/>导出备份</button>
    </div></div>
  </Modal>
}
export const albumHints:Record<Moment,string>={cover:'主视觉',work:'工作日',field:'调查',date:'初约',crisis:'交心',night:'告白',together:'恋人邀约',gala:'担任发布会主讲',trip:'栖川踏查',holiday:'共度假日',end:'后日谈'}
export function unlockHint(p:Lead,m:Moment){
  if(isNewcomer(p)&&(m==='work'||m==='field'))return m==='work'?'入职来信':'外勤来信'
  return albumHints[m]
}
const staffShots:Record<TeamPhoto,[string,string]>={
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
  const {library:{album},chosen,game,select,back}=useUI()
  const [p,set]=useState(game?.partner||chosen)
  const [team,teamPage]=useState(false)
  const [view,show]=useState<Artwork|null>(null)
  const [replay,seek]=useState(-1)
  const [ends,end]=useState(false)
  const [letter,readLetter]=useState(false)
  const hasLetter=album.outcomes.includes(epilogueTitle(p))
  const pages=team?snapshots.map(id=>({art:id as Artwork,title:staffShots[id][0],hint:staffShots[id][1]}))
    :moments.map((m,i)=>({art:makeArt(p,m),title:cast[p].cuts[i],hint:unlockHint(p,m)}))
  const seen=pages.map(item=>item.art).filter(id=>album.unlocked.includes(id))
  const index=view?seen.indexOf(view):-1
  const id=view
  const title=pages.find(item=>item.art===id)?.title??''
  const lines=id?album.frames[id]||[]:[]
  const slide=(n:number)=>{show(seen[(index+n+seen.length)%seen.length]);seek(-1)}
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(letter&&e.key==='Escape'){e.stopImmediatePropagation();readLetter(false);return}
      if(view&&e.key==='Escape'){e.stopImmediatePropagation();show(null);seek(-1);return}
      if(view&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))slide(e.key==='ArrowLeft'?-1:1)
    }
    window.addEventListener('keydown',key,true)
    return()=>window.removeEventListener('keydown',key,true)
  })
  if(letter&&hasLetter)return <div className="fullscreen-layer letter" role="dialog" aria-label="给你的信">
    <Backdrop art={makeArt(p,'end')}/>
    <IconButton label="收起信件" onClick={()=>readLetter(false)}><X/></IconButton>
    <article className="scroll"><h2>给你</h2>
      {letters[p].map(line=><p key={line}>{line}</p>)}
      <footer>{cast[p].name}</footer>
    </article>
  </div>
  if(view&&id){
    const speech=lines[replay]
    return <div className="fullscreen-layer lightbox" role="dialog" aria-label="回忆照片">
      <img src={image(id)} alt={(team?'':cast[p].name)+title}/>
      <IconButton label="关闭照片" onClick={()=>{show(null);seek(-1)}}><X/></IconButton>
      <div className="photo-controls"><IconButton label="上一张" onClick={()=>slide(-1)}><ChevronLeft/></IconButton>
        <span>{title}</span>
        <IconButton label="下一张" onClick={()=>slide(1)}><ChevronRight/></IconButton>
        {lines.length>0&&<button className="soft" onClick={()=>seek(speech?-1:0)}>{speech?'收起对白':'重温对白'}</button>}
      </div>
      {speech&&<button className="replay-text" onClick={()=>seek(replay+1>=lines.length?-1:replay+1)}>
        <b>{speaker(speech.who)||'旁白'}</b><span>{speech.text}</span><small>{replay+1} / {lines.length}　<ChevronRight/></small>
      </button>}
    </div>
  }
  return <div className="fullscreen-layer album">
    <div className="album-main">
      <header className="panel-top"><h2>回忆相册</h2><span className="muted">{album.unlocked.length} / {totalPhotos}</span><button className="quiet" onClick={()=>end(!ends)}>{ends?<Pictures/>:<Heart/>}{ends?'角色照片':'结局记录'}</button><IconButton label="关闭" onClick={back}><X/></IconButton></header>
      {ends?<div className="scroll outcome-list">
        {Object.entries(allVerdicts).map(([name,text])=><article key={name}>{album.outcomes.includes(name)?<><h3>{name}</h3><p>{text}</p></>:<span><LockKeyhole/>尚未抵达</span>}</article>)}
        {leads.map(q=><article key={q}><h3>{cast[q].name}</h3><p>{album.outcomes.includes(epilogueTitle(q))?epilogueTitle(q):'后日谈未解锁'}</p></article>)}
        <article><h3>特别调查</h3><p>{album.outcomes.includes('三十二秒')?'三十二秒':'集齐四条线索，解开杂音之谜'}</p></article>
        <article><h3>栖川校时</h3><p>{album.outcomes.includes('八毫秒')?'八毫秒':'在校时台通过验收'}</p></article>
        {['两个人的末班车','知己同行'].map(t=><article key={t}><h3>杜若与程屿</h3><p>{album.outcomes.includes(t)?t:'另一张车票'}</p></article>)}
      </div>:<>
        <div className="tabs album-tabs">{leads.map(q=><button key={q} aria-pressed={!team&&p===q} onClick={()=>{teamPage(false);set(q);if(!game)select(q)}}>{cast[q].name}</button>)}
          <button aria-pressed={team} onClick={()=>teamPage(true)}>同事</button>
        </div>
        <div className="scroll photo-grid" key={team?'team':p}>
          {pages.map(({art,title,hint},i)=>{
            const unlocked=album.unlocked.includes(art)
            return <button key={art} disabled={!unlocked} onClick={()=>show(art)}>{unlocked?<img src={image(art)} alt={title}/>:<span className="locked"><LockKeyhole/>{hint}</span>}
              <span className="photo-name">{pad(i+1)}　{unlocked?title:'尚未解锁'}</span></button>
          })}
        </div>
        {team?<footer className="album-foot"><small className="muted">招聘入职与员工来信会留下照片。两位同事的末班车，等你来安排。</small></footer>:<footer className="album-foot">
          <small className="muted">{cast[p].age} 岁　·　{cast[p].role}　·　{cast[p].hobby}</small>
          <button className="soft mail-tile" disabled={!hasLetter} onClick={()=>readLetter(true)}>
            <Mail/>{hasLetter?'拆开信封':'后日谈后开启来信'}
          </button>
        </footer>}
      </>}
    </div>
  </div>
}
