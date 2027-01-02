import {deadline,propose} from './advisor.ts'
import {suggest} from './agenda.ts'
import {ipoLock} from './capital.ts'
import {allClips,coastForecast,objective,stationModes} from './coast.ts'
import type {Mode,Site} from './coast.ts'
import {nextStation,scenarios} from './coastPlan.ts'
import {over,projectAccounts} from './engine.ts'
import {built,certGoal,deliveryGoal,onBoard,remaining,siteCount} from './enterprise.ts'
import {noteFor,pageAt,unavailable} from './daybook.ts'
import {dispatchNotice} from './delivery.ts'
import {leftToDo} from './departments.ts'
import {canContinue,industryForecast} from './industry.ts'
import {shiftCall} from './switchboard.ts'
import {reserved} from './dateTime.ts'
import {nightLock,nightTaken} from './lantern.ts'
import {shortcut} from './lessons.ts'
import type {Shortcut,Topic} from './lessons.ts'
import {cast,coast,contracts,has,labStats,leads,sequel,statLabel} from './model.ts'
import type {ActionId,Game} from './model.ts'
import {designReady,forecastCash,licenseWindow,office,preview,reason,researchTargets,scheduleLabel,tapeQuote} from './rules.ts'
import type {Notice} from './tutorialSettings.ts'
import {catalogue,turn} from './venture.ts'

export type Advice={
  id:string,topic:Topic,title:string,text:string,notice:Notice,link?:Shortcut,
  action?:ActionId,step?:number,advance?:boolean,mode?:Mode,reserve?:number,site?:Site
}
function tip(id:string,topic:Topic,title:string,text:string,notice:Notice='guided',link?:Shortcut):Advice{
  return {id,topic,title,text,notice,link}
}

// Recompute from the active slot, including partially filled plans. There is
// no "tutorial week" to desynchronise on a manual load or Monday rewind.
export function readingAdvice(g:Game):Advice|undefined{
  const choices=g.script[0]?.options
  if(choices?.some(c=>c.effect?.route)){
    if(coast(g))return tip('coastContract','island','三项都要验收','看清站数、录音和外售。想从小规模开始，选潮间带。','milestones')
    if(sequel(g))return tip('railContract','bridge','新合同，新目标','试点要求低一些。认证与交付要同时完成。','milestones')
    return tip('choose','reading','选第一份合同','初次推荐内湾试点。看小字对比流片费、良率和交付量。')
  }
  // The two scheduled actions may already have executed here. Replaying
  // them would count receipts twice. Refer to the committed budget and
  // previously chosen cash effects, just as the report does.
  const budget=g.budget
  const margin=budget?budget.balance+budget.choices.reduce((sum,v)=>sum+v.amount,0):0
  const loss=budget&&choices&&margin>=0&&g.queue.some(item=>item.kind==='accounts')?
    choices.findIndex(c=>margin+(c.effect?.cash??0)<0):-1
  if(loss>=0&&choices){
    const cost=-(choices[loss].effect?.cash??0)
    const license=g.week===11&&choices.some(c=>c.effect?.flag==='ip')
    const label=license?(has(g,'ip')?'已有授权，留意支出':'整理文档可签授权'):'选之前先看支出'
    return tip('choiceRisk',license?'shuttle':'cash',label,
      '按预算余 '+margin+' 万。第 '+(loss+1)+' 项支出 '+cost+' 万，可能透支。'+(has(g,'credit')?'周转金已用过。':''),'milestones')
  }
  if(!g.tapeWeek&&choices?.some(c=>c.effect?.flag==='ip')){
    if(g.week===6)return tip('earlyLicense','shuttle','还有一条备用路线','接这单可拿到授权，仍能正常流片。先比较酬金和士气。')
    if(g.week===11)return tip('licenseChoice','shuttle',has(g,'ip')?'已有授权，再核对进度':'最后一次授权机会',
      has(g,'ip')?'两种选择都保留授权。整理文档可补验证，结清辛苦费能恢复士气。':'选整理文档可以拿到授权。下周末三项研发还需各达 65%。','milestones')
  }
  if(choices?.some(c=>c.effect?.tape))return tip('tapeSign','shuttle','现在签字流片',choices.length>1?
    '优化封装要多付 32 万。别忘了给下一周留生产费。':'标准工艺就能投产。签字后，下周去量产中心。','milestones')
  const credit=choices?.find(c=>c.effect?.flag==='credit')
  if(credit){
    const left=g.cash+(credit.effect?.cash??0)
    return tip('credit','cash','先看周转方案',left<0?
      '接受后仍差 '+(-left)+' 万。周报里有「重排本周」时，可以回到周初再试。':
      '接受后余 '+left+' 万，只有这一次机会。关停会提前结算。','milestones')
  }
  if(g.week===1&&g.history.length<=3&&!choices)return tip('hello','reading','你好，我是小芯','点画面读下一句。快进会停在选项前，交给你来选。')
}

function reportAdvice(g:Game):Advice{
  if(over(g))return g.cash<0||has(g,'closed')?
    tip('close','cash','公司资金告急','有周初记录可以重排。试试少花钱、先接短单，再看预计结余。','milestones'):
    tip('handoff','future','最后一份周报','查看结局后，可以继续经营这家公司，接着做自主项目。','milestones')
  if(g.week===1)return {...tip('firstReport','report','第一次结算',g.reports.at(-1)?.budget?
    '展开「核账」看钱花在哪。想换安排可重排，满意就进第 2 周。':'看本周流水和资金变化。确认后进第 2 周。'),step:4}
  if(g.tapeWeek===g.week&&g.week<=10)return tip('firstChip','factory','样片到手了','下周原来的研发中心会变成量产中心。先校准良率，再安排生产。','milestones')
  if(g.week===12||g.week===22)return tip('transfer'+g.week,g.week===12?'bridge':'island','接着往下玩','进第 '+(g.week+1)+' 周就能接新合同。团队和资金保留，即使这次验收没过也能继续。','milestones')
  if(g.growth?.history.length===1)return tip('firstClose','market','有了第一笔经营记录','点「市场反馈」看自研收入和成本。回到下周办公室才能调整。')
  return tip('books','report','读完周报再决定','核对资金与本周完成的目标。确认后进入下一周，也可以回到周初换个安排。','manual')
}

function budgetHelp(g:Game,balance:number,need:number):Advice{
  const title=balance<0?'周末可能透支':'流片费还差 '+(need-balance)+' 万'
  if(g.plan.length<2)return tip('lowCash','cash',title,'预计结余 '+balance+' 万。进公司经营，比较外包和路演的回款。','milestones',shortcut(g,'ops'))
  const other=forecastCash({...g,plan:suggest(g,'cash',[])}).amount
  if(other<0&&balance<0)return tip('cashReset','cash',has(g,'credit')?'周转金已用过':'先别急着结算',
    '「稳现金」仍差 '+(-other)+' 万。到菜单看能否重排本周，也可以读之前的存档。','milestones',shortcut(g,'menu'))
  const note=other>=need?'周计划选「稳现金」，预计余 '+other+' 万。先比较，再决定是否应用。':
    '「稳现金」仍差 '+(need-other)+' 万流片款。'+(g.week===10?'错过还可走授权路线。':'可先补现金，最晚第 10 周补投。')
  return tip('lowCash','cash',title,note,'milestones',shortcut(g,'agenda'))
}

function firstWeek(g:Game,p:Game,balance:number):Advice{
  if(g.plan.length===2)return {...tip('firstReady','slots','两格排好了','预计余 '+balance+' 万。点已排项可撤销，确认后点「推进本周」。'),advance:true,step:3}
  const first=!g.plan.length
  if(p.design<30&&!reason(g,{id:'design'}))return {
    ...tip(first?'firstSlot':'designLast','slots',first?'先安排前半周':'再排半周设计',
      first?'在「研发中心」选电路设计。到 30% 就能排版图。':'已排的保留。后半周选电路设计，达到 30% 就能排版图。','guided',shortcut(g,'lab')),
    step:first?1:2,action:'design'
  }
  if(p.design>=30&&!reason(g,{id:'layout'}))return {
    ...tip('secondSlot','slots','版图可以排了','设计已达 '+p.design+'%，满足 30% 的要求。再选「版图实现」。','guided',shortcut(g,'lab')),
    step:first?1:2,action:'layout'
  }
  return {...nextSlot(g,'guided'),step:first?1:2}
}

function nextSlot(g:Game,notice:Notice='manual'):Advice{
  if(g.plan.length>=2)return {
    ...tip('ready','draft','可以推进本周了','核对预计结余后点「推进本周」。想换顺序，先到周计划比较。',notice),advance:true
  }
  const a=propose(g).plan[g.plan.length]
  if(!a)return tip('check','draft','看看本周建议','打开经营简报核对目标和手里的资金。',notice,shortcut(g,'brief'))
  const to=a.id==='survey'?'bridge':a.id==='explore'?'city':office.includes(a.id)?'ops':'lab'
  return {...tip('fill','draft',g.plan.length?'再安排一格':'安排前半周',
    '可以试试「'+scheduleLabel(a)+'」。也能打开周计划，先比较两套日程。',notice,shortcut(g,to)),action:a.id}
}

function shuttle(g:Game):Advice{
  const end=projectAccounts(g)
  const quote=tapeQuote(end)
  const cost=quote.cost
  const full=g.plan.length===2
  const target=shortcut(g,full?'agenda':'lab')
  const offer=licenseWindow(g)
  if(offer?.state==='closed')return {...tip('archive','shuttle',offer.title,offer.note,'milestones',full?undefined:shortcut(g,'ops')),advance:full}
  const targets=researchTargets(g)??contracts[g.route].thresholds
  const lack=labStats.map((k,i)=>({k,n:targets[i]-end[k]})).filter(v=>v.n>0).sort((a,b)=>b.n-a.n)
  if(offer){
    const signed=offer.state==='signed'
    if(lack.length)return tip('noTape','shuttle',signed?'已签授权，补足进度':'改走设计授权',
      '三项各需 65%。预计'+statLabel[lack[0].k]+'还差 '+lack[0].n+' 点。'+(signed?'周末前优先补这一项。':'周末留意授权选项。'),'milestones',target)
    return tip('license','shuttle',offer.title,signed?'预计三项已达标。保持资金非负，完成本周日程。':
      '预计三项都够线，周末选择是否整理测试文档。','milestones',shortcut(g,'brief'))
  }
  if(g.week>=8){
    const window=g.week===8?'流片窗口到了':g.week===10?'最后一次补投':'加急补投'
    if(lack.length)return tip('needLab'+g.week,'shuttle',window,
      '预计'+statLabel[lack[0].k]+'还差 '+lack[0].n+' 点。补进度，另留 '+cost+' 万流片款。','milestones',target)
    if(quote.balance<0)return tip('signCash'+g.week,'shuttle',window,'预计够进度，签字还缺 '+-quote.balance+' 万。核对能否留出 '+cost+' 万，最迟第 10 周补投。','milestones',shortcut(g,'agenda'))
    return {...tip('sign'+g.week,'shuttle',window,'周末签字需 '+cost+' 万，预计余 '+quote.balance+' 万。下次投产另需 '+quote.runCost+' 万。','milestones',
      full?undefined:shortcut(g,'agenda')),advance:full}
  }
  if(g.week===7)return tip('lastPrep','shuttle','下周就要流片了',
    '留好 '+cost+' 万。'+(lack.length?'预计'+statLabel[lack[0].k]+'还差 '+lack[0].n+' 点，优先补这一项。':'预计三项已达标，可以先保住现金。'),'milestones',lack.length?target:shortcut(g,'brief'))
  if(g.week===2&&!full&&end.verify<targets[2]&&!g.plan.some(a=>a.id==='verify')&&!reason(g,{id:'verify'}))
    return {...tip('verify','slots','别漏掉仿真验证','设计、版图、验证分别达标才能流片。这周试试「仿真验证」。','guided',target),action:'verify'}
  if(g.week===2&&!full&&g.plan[0]?.id==='verify'&&!reason(g,{id:'visit',person:'shen'}))
    return tip('date','moments','留半周认识同伴','私人邀约占一格。想继续研发也行，「下班以后」另有一晚。','guided',shortcut(g,'invite'))
  if(g.week===2&&full&&!nightTaken(g))
    return tip('evening','moments','还有一个晚上','点「下班以后」读短讯，试试约一晚。它不占日程，直接推进也可以。','guided',shortcut(g,'evenings'))
  if(g.week===3&&!g.plan.length&&!built(g,'branch'))return tip('third','hire','栖川分部开放了','招聘和扩建用公司事务，本周还剩 '+remaining(g)+' 次。先看周薪和租金，可以不扩张。','guided',shortcut(g,'office'))
  if(g.week===4&&!g.plan.length&&!g.trials&&remaining(g))return tip('workshop','trial','试试和同事做小样','开工用 1 次事务。选搭档，再把她需要的行动排进两个不同的周。','guided',shortcut(g,'agenda',-2))
  if(g.week===5&&!g.plan.length&&!g.growth)return tip('grow','expand','也可以自己立项','去公司管理看看扩招与自主项目。可按原规模经营，先留出流片费。','guided',shortcut(g,'firm'))
  if(designReady(g)&&!full)return tip('readyEarly','shuttle','等到第 8 周再签字','留 '+cost+' 万流片。外包补现金、调查找线索，也能用事务和同事试作。','milestones',shortcut(g,'agenda'))
  if(g.week===6&&!full)return tip('compare','draft','先比较两种走法','周计划里可以换掉半周，比较两套安排。点应用才会更改日程。','guided',shortcut(g,'agenda'))
  return nextSlot(g)
}

function factory(g:Game,p:Game):Advice{
  const c=contracts[g.route]
  const full=g.plan.length===2
  const initial=g.week===g.tapeWeek+1
  const short=g.shipped<c.goal
  if(g.week===12||initial||g.week===11){
    const end=projectAccounts(g)
    const target=shortcut(g,full?'agenda':'lab')
    const show:Notice=initial||g.week===12?'milestones':'guided'
    if(!full&&p.yield<c.yieldGoal&&!reason(g,{id:'trim'}))return {
      ...tip('yield','factory','先看合格率','良率目标 '+c.yieldGoal+'%。先校准修调，再生产，合格的批次会更多。',show,target),action:'trim'
    }
    if(!full&&short&&end.shipped<c.goal&&end.orders===0&&!reason(g,{id:'order'}))return {
      ...tip('orders','factory','还需要订单','预计交付 '+end.shipped+' / '+c.goal+' 批，订单用完了。去量产中心开拓订单。',show,target),action:'order'
    }
    if(!full&&end.shipped<c.goal&&!reason(g,{id:'produce'}))return {
      ...tip('produce','factory','把订单变成交付','选「批量生产」。周末按订单自动发货，累计要交 '+c.goal+' 批。',show,target),action:'produce'
    }
    if(g.week===12)return tip('tideDue','factory','本周验收微澜','预计良率 '+end.yield+' / '+c.yieldGoal+'%，交付 '+end.shipped+' / '+c.goal+' 批。推进前核对两项。','milestones',shortcut(g,'agenda'))
    if(initial&&full)return {...tip('ship','factory','周末自动出货','按现有计划，预计交付到 '+end.shipped+' / '+c.goal+' 批。没出完的货留在仓库。'),advance:true}
  }
  return nextSlot(g)
}

function bridge(g:Game,p:Game):Advice{
  const done=siteCount(g),planned=siteCount(p)
  const full=g.plan.length===2
  // A declined optional detour should not monopolise ten weeks of lessons.
  // Revisit it when the player takes a trip, or once as the window closes.
  const trip=planned>done||g.reports.at(-1)?.actions.some(a=>a.startsWith('踏查·'))
  const timely=g.week<=14||trip||g.week===20
  if(timely&&!has(g,'synced')&&done>=2)return tip('clock','bridge','两份踏查笔记到手了','打开校时台，平移东端，让两个方脉冲对齐。校时不占日程。','milestones',shortcut(g,'clock'))
  if(g.week===22){
    const end=projectAccounts(g)
    return tip('railDue','bridge','本周验收回响','预计认证 '+end.company.quality+' / '+certGoal(g)+'%，交付 '+end.shipped+' / '+deliveryGoal(g)+' 批。核对两项。','milestones',shortcut(g,'agenda'))
  }
  if(timely&&!has(g,'synced')&&done<2){
    if(planned>=2)return {...tip('tripReady','bridge','踏查安排够了','先结算，笔记才会到手。下周用校时台。'+(full?'':'还有一格可用。'),'milestones',full?undefined:shortcut(g,'lab')),advance:full}
    if(!full&&leads.some(person=>onBoard(g,person)&&!reason(g,{id:'survey',person})))return tip('trip'+planned,'bridge',planned?'换一位同伴':'实地踏查新项目',
      planned?'再约一位没去过的同伴。两份笔记可以解锁校时。':'找两位不同的同伴，各安排一次踏查。可以在同一周出发。','milestones',shortcut(g,'bridge'))
  }
  if(g.week===14&&g.evenings?.some(e=>e.kind==='after'&&!nightLock(g,e.id,'festival'))&&!g.evenings.some(e=>e.kind==='festival'))
    return tip('festival','fair','港口灯会开市了','约已经一起下过班的同伴出摊。花一晚，不占日程。','guided',shortcut(g,'evenings'))
  if((g.week<=15||g.week===21)&&!full&&p.company.quality<certGoal(g))
    return {...tip('seal','bridge','别漏了可靠认证','量产中心里，封装加固和现场标定都能累积认证。目标 '+certGoal(g)+'%。','milestones',shortcut(g,'lab')),
      action:!reason(g,{id:'harden'})?'harden':undefined}
  if(g.week===16&&!full&&g.shipped<deliveryGoal(g))return tip('deliver','bridge','交付还要另算','试装不算交付。开拓订单、生产出货，累计交 '+deliveryGoal(g)+' 批。','guided',shortcut(g,'lab'))
  if(g.week===17&&!g.plan.length&&g.products?.length)
    return tip('service','service','旧型号还在运转','去简报的产品线看看旧单，比较托管与维保。旧型号补货不会改写原验收。','guided',shortcut(g,'brief',4))
  if(g.week===18&&!g.plan.length&&!g.company.media.length&&remaining(g))
    return tip('outreach','media','想多接几笔订单？','去宣发对比渠道，先看签约周，别把预订当成今天的回款。','guided',shortcut(g,'media'))
  return nextSlot(g)
}

function islands(g:Game,p:Game):Advice{
  if(!coast(g))return nextSlot(g)
  const log=g.isles,n=log.stations.length,m=objective(g),site=nextStation(g)
  const chart=shortcut(g,'chart'),full=g.plan.length===2
  if(g.week===32&&site&&m.sites-n>remaining(g))return tip('finalSites','island','先核对剩余事务',
    '还差 '+(m.sites-n)+' 站，只剩 '+remaining(g)+' 次事务。可检查能否重排，或尽量完成录音和外售。','milestones',chart)
  if(site?.can)return {...tip('site'+n,'island','可建'+site.name+'站',
    '海图里手动建站，需 '+site.parts+' 批现货、'+site.cash+' 万和 1 次事务。排日程不会代建。','milestones',chart),site:site.id}
  if(!site){
    if(log.reserve>0&&g.shipped<m.ship)return {...tip('release','listen','站点够了，检查外售','现在留货 '+log.reserve+' 批。若不再建站，可调到 0 批，把库存用于外售。','milestones',chart),reserve:0}
    const {selected,best}=scenarios(g)
    if(selected.need>0){
      const gain=best.clips-selected.clips
      if(gain>0)return {...tip('listenMode','listen','预计还差 '+selected.need+' 段录音',
        '按现有站点，换成'+stationModes[best.mode].name+'档预计多录 '+gain+' 段。到海图对比三档。','milestones',chart),mode:best.mode}
      return tip('shortClips','listen','预计还差 '+selected.need+' 段录音',
        '按现有站点，换档也补不齐。检查停采的站，再试调谐、补能或增建站点。','milestones',chart)
    }
  }
  if(g.week===32){
    const end=projectAccounts(g)
    return tip('birdDue','listen','最后一次验收',
      '预计 '+n+'/'+m.sites+' 站、'+allClips(end)+'/'+m.clips+' 段、外售 '+end.shipped+'/'+m.ship+' 批。'+(site?'本周产的货赶不上建站。':'检查留货。'),'milestones',chart)
  }
  const sky=coastForecast(g)
  if(n&&(g.week===27||g.week===28||sky.active<n))return tip('rain','listen','先检查各站电量',
    '预计 '+sky.active+' / '+n+' 站在线。海图可比较监听档位，电量不够可切节能或补能。','milestones',chart)
  if(site){
    if(g.stock<site.parts){
      if(log.reserve<site.parts)return {...tip('reserve','island','先给建站留货','下站需 '+site.parts+' 批。到海图设留货 '+site.reserve+' 批，再回量产中心排生产。','milestones',chart),reserve:site.reserve}
      if(p.stock<site.parts&&!full&&!reason(g,{id:'produce'}))return {
        ...tip('makeStock','island','缺现货，先排生产','已有 '+g.stock+' 批，下站需 '+site.parts+' 批。排批量生产，等下周再建站。','milestones',shortcut(g,'lab')),action:'produce'
      }
      if(p.stock>=site.parts)return {...tip('awaitStock','island','等周末入库','留货已够，生产结算后再去海图建站。'+(full?'可以推进了。':'还有一格可排。'),'guided',full?undefined:shortcut(g,'agenda')),advance:full}
    }
    return tip('siteLock','island',site.name+'暂不能建站',site.lock+'。先核对留货和事务，下周再回海图。','guided',chart)
  }
  if(g.week===31)return tip('lastListen','listen','还有两个周末','过境前要录 '+m.clips+' 段，目前 '+allClips(g)+' 段。去海图比较不同档位。','milestones',chart)
  if(!log.stations.some(s=>s.tuned))return tip('tune','listen','试着调谐一座站','在海图点已建站，调中心频格、带宽和增益。调谐后每周多录几段。','guided',chart)
  return nextSlot(g)
}

export function officeAdvice(g:Game):Advice{
  const p=preview(g)
  const balance=forecastCash(g).amount
  const need=!g.tapeWeek&&g.week>=7&&g.week<=10?tapeQuote(p).cost:0
  if(balance<need)return budgetHelp(g,balance,need)
  if(g.week===1)return firstWeek(g,p,balance)
  const main=coast(g)?islands(g,p):sequel(g)?bridge(g,p):g.tapeWeek?factory(g,p):shuttle(g)
  if(main.notice==='milestones')return main
  const due=deadline(g)
  if(due&&!due.passes)return tip('clientDue','jobs','委托这周验收',
    '按现有日程还差'+due.missing+'。去简报核对合同。','milestones',shortcut(g,'brief',1))
  if(g.growth?.projects.some(p=>p.supply)){
    const short=industryForecast(p).lines.find(l=>l.deal.fine)
    if(short)return tip('orderShort','orders','长单还差 '+(short.deal.quota-short.deal.direct)+' 批',
      catalogue[short.record.id].name+'预计赔付 '+short.deal.fine+' 万，先核对自提和直供，再调排产。','milestones',shortcut(g,'orders'))
  }
  if(!g.plan.length&&g.growth&&!ipoLock(g))
    return tip(g.growth.capital.audit?'ipo':'prepareIpo','public',g.growth.capital.audit?'审计结束了':'已达到上市门槛',
      '在融资上市查看审计和股权安排。是否申请和发行，都由你决定。','milestones',shortcut(g,'capital'))
  if(!g.plan.length&&g.growth&&leftToDo(g)>0){
    const letter=dispatchNotice(g)?.visits[0]
    if(letter)return tip('returnBid','orders','老客户有回信',
      catalogue[letter.id].name+'可谈'+(letter.visit.fine?'修复单':'常备或加急单')+'，第 '+letter.visit.expires+' 周截止。不续单也可以。','guided',shortcut(g,'orders'))
  }
  const tonight=reserved(g)
  if(tonight&&g.plan.length===2)return tip('meetingTonight','post','今晚约了'+cast[tonight.id].name,
    '在「下班短讯」里赴约，或者另挑一周。改期免费，也不用腾出日程。','guided',shortcut(g,'post',leads.indexOf(tonight.id)))
  if(!g.plan.length&&main.notice==='manual'&&g.growth&&!g.growth.onCall&&!g.growth.history.some(h=>h.lines.some(r=>r.duty))){
    const ring=shiftCall(g)
    if(ring)return tip('onAir','phone',catalogue[ring.id].name+'项目来了电话',
      '值班组有两种建议。先看和不接电话相比，实际能多卖多少货、能省多少。','guided',shortcut(g,'phone'))
  }
  const page=pageAt(g)
  if(!g.plan.length&&page&&noteFor(page).serial&&!unavailable(g,page))
    return tip('newSerial','serial','这一页有下文','本周回应后，故事会接着走。点图上的数字回看前文，略过不影响主线。','guided',shortcut(g,'daybook'))
  return main
}

export function currentAdvice(g:Game|null):Advice{
  if(!g)return tip('start','reading','从一枚空壳开始','选择「开始游戏」。读完开场，选第一份试产合同。','manual')
  switch(g.phase){
    case 'read':return readingAdvice(g)??tip('dialogue','reading','接着看故事',g.script[0]?.options?'看选项下的说明，选好后再继续。':'点画面继续，按 F 可快进到选项或结算。','manual')
    case 'report':return reportAdvice(g)
    case 'plan':return officeAdvice(g)
    case 'end':return g.growth?.after?tip('future','future','继续第 '+turn(g)+' 周','进入公司管理，安排自研产品与人员，再做本周结算。','manual',shortcut(g,'firm')):
      canContinue(g)?tip('continue','future','故事之后还能经营','点「继续经营」接手第 33 周。原故事结局保留，经营单独记账。','milestones'):
        tip('retry','cash','重新安排资金','可以读一份之前的存档，先保证周末资金，再考虑扩招。','manual')
  }
}
