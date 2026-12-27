import assert from 'node:assert/strict'
import {test} from 'node:test'
import {advance,cancel,nextWeek,playWeek,schedule,start} from '../src/engine.ts'
import {currentAdvice,officeAdvice} from '../src/coach.ts'
import {lessonLink,topics} from '../src/lessons.ts'
import {parseTeaching,shouldTeach,silenceTip,standardTeaching} from '../src/tutorialSettings.ts'
import {fresh,isGame,parseLibrary,saveTurn,serialize} from '../src/storage.ts'
import {clockOffset,remaining,siteCount} from '../src/enterprise.ts'
import {shiftClock,solveClock} from '../src/management.ts'
import {allClips,objective,targetMet} from '../src/coast.ts'
import {nextStation,scenarios} from '../src/coastPlan.ts'
import {sail,sailLock} from '../src/voyage.ts'
import {leads,has,coast,sequel} from '../src/model.ts'
import type {Action} from '../src/model.ts'
import {forecastCash,licenseWindow,reason,researchTargets} from '../src/rules.ts'
import {comparePlan,signals,suggest} from '../src/agenda.ts'
import {deskAdvice,propose} from '../src/advisor.ts'
import {signAgreement} from '../src/commissions.ts'
import {continueCompany} from '../src/industry.ts'
import {read,survey,week,reportWeek} from './play.ts'

const monday=()=>read(start(false,42))
function skipTo(w:number){
  let g=monday()
  for(let i=1;i<w;i++){
    assert.equal(g.phase,'plan')
    g=read(nextWeek(read(playWeek({...g,plan:propose(g).plan}))))
  }
  return g
}

test('teaching covers reading, agreement, actual open slots, undo and the first report',()=>{
  let s=start()
  assert.equal(currentAdvice(s).id,'hello')
  for(let i=0;i<15&&!s.script[0]?.options;i++)s=advance(s)
  assert.equal(currentAdvice(s).id,'choose')
  const g=read(s)
  const half=schedule(g,{id:'design'})
  const full=schedule(half,{id:'layout'})
  assert.deepEqual([g,half,full,reportWeek(g,'design','layout')].map(x=>currentAdvice(x).step),[1,2,3,4])
  assert.equal(officeAdvice(half).action,'layout')
  assert.equal(officeAdvice(full).advance,true)
  assert.equal(officeAdvice(cancel(full,0)).step,1)
  assert.equal(officeAdvice(cancel(full,1)).step,2)
  for(const act of [{id:'consult'},{id:'visit',person:'lin'},{id:'verify'}] as Action[]){
    const plan=schedule(g,act)
    const hint=officeAdvice(plan)
    assert.equal(hint.action,'design')
    assert.equal(hint.step,2)
    assert.deepEqual(plan.plan,[act])
  }
  assert.equal(officeAdvice(week(g,'design','layout')).action,'verify')
})

test('tutorial settings survive backup without changing the company, checkpoint, manual slots or album',()=>{
  const lib=fresh(),g=monday()
  const half=schedule(g,{id:'design'})
  lib.auto=saveTurn(half,saveTurn(g))
  lib.manual[5]=saveTurn(g)
  const original=serialize(lib)
  assert.equal(parseLibrary(original)?.settings.teaching,undefined)
  assert.equal(shouldTeach(undefined,'firstSlot'),true)
  const prefs=silenceTip(standardTeaching,'firstSlot')
  assert.equal(shouldTeach(prefs,'firstSlot'),false)
  assert.equal(shouldTeach(prefs,'secondSlot'),true)
  assert.strictEqual(silenceTip(prefs,'firstSlot'),prefs)
  lib.settings.teaching=prefs
  const saved=parseLibrary(serialize(lib))!
  assert.deepEqual(saved.settings.teaching,prefs)
  assert.equal(currentAdvice(saved.auto!.game).step,2)
  assert.equal(currentAdvice(saved.auto!.weekStart!).step,1)
  delete saved.settings.teaching
  assert.equal(serialize(saved),original)
  assert.equal(shouldTeach({...prefs,mode:'milestones'},'hello'),false)
  assert.equal(shouldTeach({...prefs,mode:'milestones'},'sign8','milestones'),true)
  assert.equal(shouldTeach({...prefs,mode:'manual'},'sign8','milestones'),false)
  assert.equal(shouldTeach(undefined,'ready','manual'),false)
})

test('invalid optional tips never poison an otherwise valid save',()=>{
  const obj=JSON.parse(serialize(fresh()))
  for(const teaching of [true,{},null,{mode:'n/a',dismissed:['x']}]) {
    obj.settings.teaching=teaching
    const parsed=parseLibrary(JSON.stringify(obj))!
    assert.ok(parsed)
    assert.equal(parsed.settings.teaching,undefined)
  }
  assert.deepEqual(parseTeaching({mode:'guided',dismissed:[3,{},null,'<b>','ok','ok','page-two','a'.repeat(99)]}),{mode:'guided',dismissed:['ok','page-two']})
  assert.equal(parseTeaching({mode:'manual',dismissed:Array.from({length:300},(_,i)=>'row'+i)})?.dismissed.length,120)
})

test('risks, missed tape-out, credit, and failed companies have distinct and usable next steps',()=>{
  const low={...monday(),cash:0}
  assert.equal(officeAdvice(low).link?.to,'ops')
  assert.equal(officeAdvice(schedule(schedule(low,{id:'rest'}),{id:'rest'})).link?.to,'agenda')
  const g=skipTo(8)
  assert.equal(officeAdvice(g).id,'sign8')
  assert.equal(officeAdvice({...g,verify:2}).id,'needLab8')
  assert.equal(officeAdvice({...g,cash:25}).id,'lowCash')
  assert.equal(officeAdvice({...g,week:10,design:15}).id,'needLab10')
  assert.equal(officeAdvice({...g,week:11,design:15}).id,'noTape')
  assert.equal(officeAdvice({...g,week:12}).id,'license')
  const choices=playWeek({...low,plan:[{id:'rest'},{id:'rest'}]})
  let s=choices
  for(let n=0;n<40&&s.phase==='read'&&currentAdvice(s).id!=='credit';n++)
    s=advance(s,s.script[0].options?0:undefined)
  assert.equal(currentAdvice(s).id,'credit')
  const r=read(s,{close:true})
  assert.equal(currentAdvice(r).id,'close')
  const end=read(nextWeek(r))
  assert.equal(currentAdvice(end).id,'retry')
  assert.equal(lessonLink(end,'future'),undefined)
})

test('the two licensing offers, a missed offer and a signed alternative all lead into week 13',()=>{
  for(const [early,late] of [[true,false],[false,true],[false,false]]){
    let g=monday()
    for(let w=1;w<=11;w++){
      if(w===11){
        assert.equal(g.tapeWeek,0)
        assert.equal(licenseWindow(g)?.state,early?'signed':'open')
        assert.deepEqual(researchTargets(g),[65,65,65])
        assert.equal(officeAdvice(g).text.includes('留意授权选项'),!early)
      }
      let story=playWeek({...g,plan:[{id:'consult'},{id:'rest'}]})
      const signing=w===6||w===11
      if(signing){
        while(story.phase==='read'&&!story.script[0].options)story=advance(story)
        assert.equal(currentAdvice(story).id,w===6?'earlyLicense':'licenseChoice')
      }
      const accept=w===6?early:late
      g=read(nextWeek(read(story,{pick:signing&&!accept?1:0})))
    }
    const signed=early||late
    assert.equal(has(g,'ip'),signed)
    assert.equal(licenseWindow(g)?.state,signed?'signed':'closed')
    const plan=propose(g).plan
    const c=comparePlan(g,plan)
    assert.deepEqual(c.goals.map(k=>k.goal),signed?[65,65,65]:[])
    assert.equal(officeAdvice(g).id,signed?'noTape':'archive')
    if(!signed){
      assert.equal(c.gap,'')
      assert.ok(signals(g,c).some(item=>item.title==='授权洽谈已结束'))
      assert.ok(deskAdvice(g).tips.some(item=>item.title==='授权洽谈已结束'))
      assert.equal(officeAdvice({...g,plan}).advance,true)
    }
    const rail=read(nextWeek(read(playWeek({...g,plan}))))
    assert.equal(rail.week,13)
    assert.equal(rail.company.initialEnding,signed?'另一条航线':'搁浅的样片')
    assert.equal(licenseWindow(rail),undefined)
    assert.equal(officeAdvice(rail).id,'trip0')
  }
})

test('the coach compares the real cash template before suggesting a change or a Monday rewind',()=>{
  const g=monday()
  const dry={...g,cash:0,plan:[{id:'rest'},{id:'rest'}] as Action[]}
  const better=suggest(dry,'cash',[])
  const amount=forecastCash({...dry,plan:better}).amount
  assert.ok(amount>=0)
  assert.equal(officeAdvice(dry).link?.to,'agenda')
  assert.ok(officeAdvice(dry).text.includes('预计余 '+amount+' 万'))
  let saturated=g
  for(let n=0;n<3;n++)saturated=week(saturated,'consult','pitch')
  const tight={...saturated,cash:0,flags:[...saturated.flags,'credit']}
  const full={...tight,plan:suggest(tight,'cash',[])}
  const before=JSON.stringify(full)
  assert.ok(forecastCash(full).amount<0)
  assert.equal(officeAdvice(full).id,'cashReset')
  assert.equal(officeAdvice(full).title,'周转金已用过')
  assert.equal(officeAdvice(full).link?.to,'menu')
  assert.equal(JSON.stringify(full),before)
})

test('a paid story choice can tip a balanced plan into the single rescue without double-counting the plan',()=>{
  let g=monday()
  while(g.week<11)g=week(g,'consult','rest',{pick:g.week===6?1:0})
  const blank={...g,cash:0,plan:[{id:'rest'},{id:'rest'}] as Action[]}
  const atLimit={...blank,cash:-forecastCash(blank).amount}
  assert.equal(forecastCash(atLimit).amount,0)
  let story=playWeek(atLimit)
  while(story.phase==='read'&&!story.script[0].options)story=advance(story)
  assert.equal(currentAdvice(story).id,'choiceRisk')
  assert.match(currentAdvice(story).text,/第 2 项支出 18 万/)
  assert.equal(read(advance(story,0)).cash,0)
  let credit=advance(story,1)
  while(credit.phase==='read'&&!credit.script[0].options)credit=advance(credit)
  assert.equal(currentAdvice(credit).id,'credit')
  assert.match(currentAdvice(credit).text,/余 72 万/)
  assert.equal(read(credit).cash,72)
  assert.match(currentAdvice({...credit,cash:-94}).text,/仍差 4 万/)
})

test('survey previews do not count as completed notes, only real notes enable clock advice',()=>{
  const g=skipTo(13)
  const h=schedule(g,survey('shen'))
  const both=schedule(h,survey('lin'))
  assert.deepEqual([g,h,both].map(plan=>officeAdvice(plan).id),['trip0','trip1','tripReady'])
  assert.equal(siteCount(both),0)
  const next=read(nextWeek(read(playWeek(both))))
  assert.equal(officeAdvice(next).link?.to,'clock')
  const synced=read(solveClock(shiftClock(next,-clockOffset(next))))
  assert.equal(officeAdvice(synced).action,'harden')
  assert.ok(has(synced,'synced'))
  assert.equal(currentAdvice(g).id,'trip0')
})

test('island lesson separates current stock, paid construction, reserve, production and the last weekend',()=>{
  const g=skipTo(23)
  assert.equal(officeAdvice(g).id,'site0')
  assert.equal(remaining(g),2)
  const first=sail(g,{kind:'erect',id:'pier'})
  const second=sail(first,{kind:'erect',id:'reed'})
  assert.equal(g.stock,24)
  assert.equal(remaining(second),0)
  assert.equal(officeAdvice(second).id,'makeStock')
  const unreserved=sail(second,{kind:'reserve',value:0})
  assert.equal(officeAdvice(unreserved).reserve,15)
  const staged=schedule(second,{id:'produce'})
  assert.equal(officeAdvice(staged).id,'awaitStock')
  assert.ok(!nextStation(staged)?.can)
  assert.equal(officeAdvice({...staged,week:32}).id,'finalSites')
  assert.equal(officeAdvice({...staged,week:32,company:{...staged.company,spent:0}}).id,'birdDue')
  const open=week(second,'produce','rest')
  assert.equal(officeAdvice(open).id,'site2')
  const third=sail(open,{kind:'erect',id:'pan'})
  assert.equal(officeAdvice(third).reserve,0)
  assert.equal(officeAdvice(sail(third,{kind:'reserve',value:0})).link?.to,'chart')
})

test('review links never open an incompatible product, mutate a plan or spend a resource',()=>{
  for(const g of [start(),monday(),skipTo(8),skipTo(13),skipTo(23),skipTo(32),reportWeek(monday())]){
    const snapshot=JSON.stringify(g)
    for(const t of topics){
      const l=lessonLink(g,t)
      if(!l)continue
      assert.ok(g.phase==='plan'||l.to==='save')
      if(l.to==='bridge'||l.to==='clock')assert.ok(sequel(g))
      if(l.to==='chart')assert.ok(coast(g))
      if(l.to==='repair')assert.ok(g.week>=3)
    }
    assert.deepEqual(currentAdvice(g),currentAdvice(g))
    assert.equal(JSON.stringify(g),snapshot)
  }
})

test('an accepted deadline takes priority over optional expansion, but never signs a new deal',()=>{
  const g=signAgreement(monday(),0,1)
  const last=week(week(g,'rest','consult'),'rest','pitch')
  assert.equal(last.week,3)
  const before=JSON.stringify(last)
  const a=currentAdvice(last)
  assert.equal(a.id,'clientDue')
  assert.equal(a.link?.tab,1)
  assert.equal(a.link?.to,'brief')
  assert.equal(JSON.stringify(last),before)
  assert.equal(officeAdvice({...last,agreements:undefined}).id,'third')
})

test('late first visits and optional contracts use current unlocks and tab destinations',()=>{
  const g=skipTo(17)
  assert.equal(currentAdvice(g).link?.tab,4)
  assert.equal(lessonLink(g,'service')?.label,'产品线')
  assert.equal(lessonLink(monday(),'service'),undefined)
  assert.equal(lessonLink(monday(),'jobs')?.label,'限时委托')
  assert.equal(lessonLink(monday(),'media')?.to,'media')
  assert.equal(lessonLink(monday(),'closet')?.to,'closet')
  assert.equal(lessonLink(g,'slots')?.to,'agenda')
  assert.equal(lessonLink(g,'orders')?.to,'orders')
  assert.equal(lessonLink(g,'spot')?.to,'spot')
  assert.equal(lessonLink(g,'serial')?.to,'daybook')
  for(const lesson of ['spot','orders','serial'] as const)
    assert.equal(lessonLink(reportWeek(g),lesson),undefined)
})

// Take the suggested action only through the real game commands. Complete
// open slots using the ordinary brief, never via a tutorial-side mutation.
for(const route of [0,1] as const)for(const challenge of [false,true]){
  test('guided 32 weeks and postgame · route '+route+' · challenge '+challenge,()=>{
    let g=read(start(challenge,445),{route})
    const visited=new Set<string>()
    for(let w=1;w<=32;w++){
      assert.equal(g.week,w)
      assert.equal(g.phase,'plan')
      for(let i=0;i<12;i++){
        const before=JSON.stringify(g)
        const a=officeAdvice(g)
        visited.add(a.id)
        assert.equal(JSON.stringify(g),before)
        if(a.id==='clock'){
          g=read(solveClock(shiftClock(g,-clockOffset(g))))
          assert.ok(has(g,'synced'))
          continue
        }
        if(a.mode){
          const {selected,best}=scenarios(g)
          assert.ok(selected.need>0&&best.clips>selected.clips)
          assert.equal(best.mode,a.mode)
          g=sail(g,{kind:'mode',value:a.mode})
          continue
        }
        if(a.reserve!==undefined){
          assert.equal(sailLock(g,{kind:'reserve',value:a.reserve}),'')
          g=sail(g,{kind:'reserve',value:a.reserve})
          continue
        }
        if(a.site){
          const site=nextStation(g)
          assert.ok(site?.can)
          assert.equal(a.site,site.id)
          g=sail(g,{kind:'erect',id:a.site})
          continue
        }
        if(g.plan.length===2)break
        let act:Action=propose(g).plan[g.plan.length]
        if(a.link?.to==='bridge'){
          const person=leads.find(p=>!g.company.heard.includes('trip-'+p)&&!g.plan.some(v=>v.person===p))
          assert.ok(person)
          act=survey(person)
        }else if(a.id==='date')act={id:'visit',person:'shen'}
        else if(a.action&&!['survey','explore'].includes(a.action))act={id:a.action}
        assert.equal(reason(g,act),'','W'+w+' '+a.id+' '+act.id)
        g=schedule(g,act)
      }
      assert.equal(g.plan.length,2)
      const r=read(playWeek(g))
      assert.equal(r.phase,'report')
      assert.ok(r.cash>=0)
      if(w===8)assert.equal(r.tapeWeek,8)
      if(w===22)assert.ok(has(r,'synced'))
      g=read(nextWeek(r),{route})
    }
    for(const id of ['firstSlot','secondSlot','sign8','trip0','clock','railDue','site0','birdDue'])assert.ok(visited.has(id),id)
    if(route===1)assert.ok(visited.has('listenMode'))
    assert.ok(targetMet(g))
    assert.ok(allClips(g)>=objective(g).clips)
    assert.ok(isGame(g))
    assert.equal(currentAdvice(g).id,'continue')
    assert.equal(currentAdvice(continueCompany(g)).id,'future')
  })
}
