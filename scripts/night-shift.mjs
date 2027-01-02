// Replays with real schedules, financing, staff and orders. No direct grants
// of cash, project progress, date eligibility or machine wear.
import assert from 'node:assert/strict'
import {start,advance,nextWeek,playWeek,projectAccounts} from '../src/engine.ts'
import {fresh,parseLibrary,serialize,saveTurn,isGame} from '../src/storage.ts'
import {business,catalogue,deptIds,sites,turn,funds,policyIds} from '../src/venture.ts'
import {boardQuote,recipeOf,estimatedIndustry} from '../src/board.ts'
import {creditBlocked,continueCompany,runCompanyWeek,industryForecast,creditLimit} from '../src/industry.ts'
import {trajectory} from '../src/projection.ts'
import {forecastCash} from '../src/rules.ts'
import {propose} from '../src/advisor.ts'
import {rivalPrice,paceLimit,maxPrice,minPrice} from '../src/market.ts'
import {toolKeys,maintaining,operating,wearLimit,tools} from '../src/workcell.ts'
import {requests,shiftCall,requestOf,rings} from '../src/switchboard.ts'
import {spotOpportunity} from '../src/spot.ts'
import {onDisplay} from '../src/dateTime.ts'
import {inbox,nextLetter,replyTo,setEvening,keepDate,dateBlocked,pinNight} from '../src/dates.ts'
import {pageAt,pageKey,answerNote} from '../src/daybook.ts'

function read(g,route=0){
  while(g.phase==='read'){
    const o=g.script[0].options
    g=advance(g,o?o.some(r=>r.effect?.route)?route:0:undefined)
  }
  return g
}

const tally={companies:0,weeks:0,postponed:0,resumed:0,storyChange:0,saved:0,commands:0,rigs:{},usage:{},sites:{},wear:0,service:0,
  assignments:0,choices:0,withdrawals:0,days:0,visits:0,kept:0,shortages:0,reorganized:0,spot:0,
  calls:0,bothIdle:0,activities:{},effects:{},sidelined:0,collision:0,coverage:{}}
const inc=(dict,key)=>dict[key]=(dict[key]??0)+1
const label=g=>'company '+tally.companies+', week '+turn(g)
const check=g=>assert.ok(isGame(g),label(g))
function checkpoint(g,begin){
  check(g)
  const library=fresh()
  library.auto=saveTurn(g,begin)
  const copy=parseLibrary(serialize(library))?.auto
  assert.ok(copy,label(g)+' reload')
  assert.deepEqual(copy.game,JSON.parse(JSON.stringify(g)))
  if(begin?.weekStart&&g.phase!=='end'){
    assert.ok(copy.weekStart)
    assert.deepEqual(copy.weekStart,JSON.parse(JSON.stringify(begin.weekStart)))
  }
  tally.saved++
  return copy.game
}
function act(g,d,required=false){
  const q=boardQuote(g,d)
  if(q.reason){
    assert.equal(q.next,g)
    assert.equal(required,false,label(g)+' '+JSON.stringify(d)+' '+q.reason)
    return g
  }
  tally.commands++
  assert.equal(funds(q.next),funds(g)+q.raised-q.cost)
  if(d.kind==='fit')inc(tally.rigs,d.tool)
  if(d.kind==='dispatch')tally.assignments++
  if(d.kind==='reorganize')tally.reorganized++
  if(d.kind==='spot')tally.spot++
  check(q.next)
  return q.next
}
function date(g,n){
  if(g.week===1||g.week%7===2)return g
  for(const id of inbox(g)){
    const {open,locked,part}=nextLetter(g,id)
    if(locked)continue
    if(!open)g=replyTo(g,id,part,n%2)
    if(!open&&n%5===0&&g.week<32)return setEvening(g,id,part,g.week+1)
    if(dateBlocked(g,id,part))continue
    const visit=keepDate(g,id,part,(n+1)%2,n%4)
    assert.equal(visit.cash,g.cash)
    assert.equal(visit.company.spent,g.company.spent)
    assert.equal(keepDate(visit,id,part,n%2,3),visit)
    tally.visits++
    if(n%3)return visit
    const framed=pinNight(visit,visit.week)
    assert.equal(onDisplay(framed).week,g.week)
    return framed
  }
  return g
}
function answer(g,n,begin){
  const call=shiftCall(g)
  if(!call)return g
  tally.calls++
  const {ring,id,week}=call,job={kind:'answerCall',code:ring.code,id,week}
  const saved=checkpoint(g,begin)
  assert.equal(shiftCall(saved)?.ring.code,ring.code)
  const states=[],raw=JSON.stringify(g)
  const none=industryForecast(g).closing.lines.find(l=>l.id===id)
  for(const pick of [0,1]){
    const step=act(g,{...job,pick})
    if(step===g){assert.ok(g.growth.after);continue}
    inc(tally.coverage,ring.code+'/'+pick)
    assert.equal(funds(step),funds(g))
    assert.equal(act(step,{...job,pick}),step)
    assert.equal(shiftCall(step).ring.code,ring.code)
    const line=industryForecast(step).closing.lines.find(l=>l.id===id)
    const d=line.duty,action=requestOf(d)
    inc(tally.activities,action)
    assert.equal(d.fee,d.amount?requests[action].fee:0)
    if(d.amount)inc(tally.effects,action)
    if(action==='sample'||action==='route'){
      const delta=line.sold-none.sold
      assert.equal(d.amount,delta+(none.spot?.qty??0)-(line.spot?.qty??0),label(g))
      if(d.amount>delta)tally.collision++
    }
    if(action==='reuse')assert.equal(none.cost-line.cost,d.amount)
    if(action==='speed')assert.equal(d.amount,line.made-none.made)
    if(action==='keep')assert.equal(d.amount,line.trust-none.trust)
    const withdrawn=act(step,job,true)
    assert.deepEqual(withdrawn,g)
    tally.withdrawals++
    states.push({step,d})
  }
  assert.equal(raw,JSON.stringify(g))
  if(!states.length)return g
  const active=states.filter(r=>r.d.amount)
  if(!active.length)tally.bothIdle++
  const a=n%4===0||!active.length?states:active
  const picked=a[n%a.length].step
  tally.choices++
  if(n%7===1){
    const off=act(picked,{kind:'stop',id})
    if(off!==picked){
      const r=industryForecast(off).closing.lines.find(l=>l.id===id)
      assert.equal(r.duty.amount,0)
      assert.equal(r.duty.fee,0)
      assert.ok(!r.cell)
      check(off)
      tally.sidelined++
    }
  }
  return picked
}

function observe(g,close){
  const b=g.growth,rows=close.lines
  for(const site of sites){
    const r=b.rigs?.[site]
    if(!r)continue
    const row=rows.find(l=>l.cell?.site===site)
    if(r.born===turn(g)||maintaining(r)||r.mode==='sleep')assert.ok(!row)
    if(!row)continue
    const cell=row.cell
    inc(tally.usage,cell.tool);inc(tally.sites,site)
    assert.equal(row.id,r.sku)
    assert.equal(r.tool,cell.tool)
    assert.equal(operating(r),cell.mode)
    const s=tools[cell.tool].staff
    assert.ok(b.sites[site].crew[s]>=(cell.mode==='boost'?2:1))
    assert.ok(cell.made+cell.verified+cell.outlets+cell.saved>0)
    assert.ok(cell.wear+r.wear<=wearLimit)
    tally.wear+=cell.wear
  }
  for(const l of rows){
    const p=b.projects.find(p=>p.id===l.id)
    assert.equal(p.stock+l.made+(l.wafer?.received??0),l.stock+l.sold)
    if(l.duty)tally.kept++
  }
}
function after(g,done,forecast){
  const close=done.growth.history.at(-1)
  if(g.growth.after)assert.deepEqual(close,forecast.closing,label(g))
  else if(JSON.stringify(close)!==JSON.stringify(forecast.closing))tally.storyChange++
  observe(g,close)
  assert.equal(done.growth.onCall,undefined)
  for(const site of sites){
    const r=g.growth.rigs?.[site]
    if(!r)continue
    const wear=close.lines.find(l=>l.cell?.site===site)?.cell.wear??0
    if(maintaining(r))tally.service++
    assert.equal(done.growth.rigs[site].wear,maintaining(r)?0:r.wear+wear)
  }
  if(forecast.lines.some(f=>f.deal.fine))tally.shortages++
  tally.weeks++
  check(done)
}
function rates(g,idx){
  const w=turn(g)
  for(const [j,p] of business(g).projects.entries()){
    if(p.paused||!p.edition)continue
    const m=(idx+j*3+Math.floor(w/7))%5
    const price=Math.min(maxPrice(p),Math.max(minPrice(p),rivalPrice(p,w,business(g))+[0,-1,0,1,0][m]))
    const recipe={...recipeOf(p),price,policy:policyIds[(m+j)%3],pace:Math.min(paceLimit(p),Math.ceil(catalogue[p.id].volume*[1.2,.61,.95,1.25,.37][m]))}
    g=act(g,{kind:'tune',id:p.id,recipe})
  }
  const spot=spotOpportunity(g)
  if(spot)g=act(g,{kind:'spot',id:spot.id,week:w,mode:(w+idx)%2?'spare':'early'})
  return g
}
function campaign(i){
  let g=read(start(Boolean(i%2),(0x3b8e+Math.imul(i,1379443))>>>0),Math.floor(i/2)%2)
  for(let w=1;w<=32;w++){
    const begin=saveTurn(g)
    if(w===1)g=act(g,{kind:'start',id:i%3?'mint':'basalt',withTeam:true},true)
    const id=g.growth.projects[0].id,n=w+i
    if(w===2)g=act(g,{kind:'invest',share:15},true)
    if(w===3&&i%5!==4)g=act(g,{kind:'fit',tool:toolKeys[i%3],sku:id,site:'bay'},true)
    if(w===4)g=act(g,{kind:'space',site:'bay',change:1},true)
    if(w===5)g=act(g,{kind:'crew',site:'bay',crew:{rd:3,qa:2,fab:4,sales:3}},true)
    // Some openings spend the last of their spare cash hiring in week 5.
    // Only a real funding shortfall can postpone this discretionary project.
    if(w>=6&&w<12&&!g.growth.projects.some(p=>p.id==='amber')){
      const job={kind:'start',id:'amber'}
      const before=JSON.stringify(g)
      const quote=boardQuote(g,job)
      if(quote.reason){
        assert.match(quote.reason,/^资金不足/)
        assert.ok(g.cash<quote.cost)
        assert.equal(quote.next,g)
        assert.equal(JSON.stringify(g),before)
        if(w===6)tally.postponed++
        assert.ok(w<11,label(g)+' did not recover')
        console.log(label(g),'defer amber',g.cash,quote.cost,quote.reason)
      }else{
        g=act(g,job,true)
        if(w>6){
          tally.resumed++
          console.log(label(g),'opened amber',g.cash,quote.cost)
        }
      }
    }
    if(w===7&&i%2===1)g=act(g,{kind:'dispatch',site:'bay',sku:'amber',mode:'boost'})
    if(w===9||w===18||w===25)g=act(g,{kind:'revise',id,variant:['rugged','eco','standard'][i%3]})
    if(w===10||w===17||w===24)g=act(g,{kind:'supply',id,deal:'local'})
    if(w===12)g=act(g,{kind:'start',id:i%2?'prism':'forge'})
    if(w===13&&i%4===0)g=act(g,{kind:'dept',dept:'qa',shift:'learn'})
    if(w===15||w===26)g=act(g,{kind:'dispatch',site:'bay',sku:id,mode:w===15?'normal':'boost'})
    g=rates(g,i)
    if(pageAt(g)){
      const key=pageKey(g,pageAt(g))
      const next=answerNote(g,key,n%2)
      g=next===g?answerNote(g,key,1-n%2):next
      tally.days++
    }
    g=date(g,n)
    g=answer(g,n,begin)
    g={...g,plan:propose(g).plan}
    const q=estimatedIndustry(g)
    if(w%6===1||g.growth.onCall)checkpoint(g,begin)
    // Dialogue choices can still affect reputation/demand in the story.
    // Compare the preview with the same decision point, then validate actuals.
    const known=projectAccounts(g)
    assert.deepEqual(known.growth.history.at(-1),q.closing,label(g))
    assert.equal(forecastCash(g).amount,known.cash,label(g))
    const done=read(playWeek(g))
    assert.equal(done.phase,'report')
    after(g,done,q)
    g=read(nextWeek(done))
  }
  g=continueCompany(g)
  assert.equal(turn(g),33,label(g))
  return checkpoint(g)
}

function operate(g,i){
  const work=[
    ['bay','mint',{rd:4,qa:2,fab:5,sales:3}],
    ['river','amber',{rd:1,qa:2,fab:6,sales:3}],
    ['reef','prism',{rd:2,qa:4,fab:2,sales:2}],
    ['island','kite',{rd:1,qa:2,fab:3,sales:6}]
  ]
  const names=Array.from(new Set([g.growth.projects[0].id,'amber',g.growth.projects[2]?.id??'prism','kite']))
  let previous=0
  for(let w=33;w<=200;w++){
    const n=w+i*17
    const index=(w-33)%4
    const site=work[index][0],id=names[index]
    const tool=toolKeys[(Math.floor((w-33)/21)+i+index)%3]
    assert.equal(turn(g),w)
    if(w<=36){
      if(site!=='bay')g=act(g,{kind:'space',site,change:1},true)
      g=act(g,{kind:'crew',site,crew:work[index][2]},true)
      if(!business(g).projects.some(p=>p.id===id))g=act(g,{kind:'start',id},true)
      for(const k of sites){
        const rig=g.growth.rigs?.[k]
        if(rig?.sku===id&&k!==site)g=act(g,{kind:'dispatch',site:k,mode:'normal'},true)
      }
      if(g.growth.rigs?.[site]?.tool!==tool)g=act(g,{kind:'fit',site,tool,sku:id},true)
      g=act(g,{kind:'dispatch',site,mode:'normal',sku:id})
    }else if(!g.growth.after.reorganized){
      if(n%11===1)g=act(g,{kind:'revise',id,variant:['eco','rugged','compact'][n%3]})
      if(n%9===4)g=act(g,{kind:'supply',id,deal:n%2?'local':'group'})
      if(n%7===0)g=act(g,{kind:'dept',dept:deptIds[index],shift:['normal','off','learn','sprint','normal'][n%5]})
      if(n%12===3)g=act(g,{kind:'mode',mode:['service','road','research'][Math.floor(n/12)%3]})
      if(g.growth.rigs?.[site]?.tool!==tool&&n%5<3)g=act(g,{kind:'fit',site,tool,sku:id})
      const mode=['normal','boost','boost','care','normal','sleep','normal','normal','boost'][n%9]
      g=act(g,{kind:'dispatch',site,mode,sku:id})
      if(i===0&&w>=52){
        // Payroll on idle teams deliberately consumes the cash reserve.
        for(const p of g.growth.projects)g=act(g,{kind:'stop',id:p.id})
        g=act(g,{kind:'space',site:'bay',change:1})
      }
    }
    g=rates(g,i)
    if(creditBlocked(g)){
      const before=funds(g)
      assert.equal(runCompanyWeek(g),g)
      g=act(g,{kind:'reorganize'},true)
      assert.equal(funds(g),before)
      assert.ok(!g.growth.rigs&&!g.growth.onCall)
    }
    if(shiftCall(g)){
      assert.ok(w-previous>=2)
      previous=w
    }
    g=answer(g,n)
    const stamp=JSON.stringify(g),forecast=industryForecast(g)
    const sim=trajectory(g)
    assert.equal(JSON.stringify(g),stamp)
    assert.deepEqual(sim.rows[0].r,forecast.closing)
    assert.equal(sim.rows.length,4)
    if(n%31===0){
      let hold=g
      for(const {r} of sim.rows){
        if(creditBlocked(hold))break
        hold=runCompanyWeek(hold)
        assert.deepEqual(hold.growth.history.at(-1),r,label(g)+' frozen forecast')
      }
    }
    const next=runCompanyWeek(g)
    assert.equal(turn(next),w+1,label(g))
    assert.equal(funds(next),funds(g)+forecast.change)
    assert.ok(funds(next)>=-creditLimit)
    assert.deepEqual(next.reports,g.reports)
    assert.deepEqual(next.dates,g.dates)
    after(g,next,forecast)
    g=w%19===0||w===200?checkpoint(next):next
  }
}
const repeats=Number(process.argv[2]??12)
for(let i=0;i<repeats;i++){
  tally.companies++
  const company=campaign(i)
  operate(company,i)
}
console.log(JSON.stringify(tally,null,2))
if(repeats>=12){
  for(const key of toolKeys)assert.ok(tally.usage[key]&&tally.rigs[key])
  for(const s of sites)assert.ok(tally.sites[s])
  for(const k of Object.keys(requests))assert.ok(tally.effects[k],k)
  for(const {code} of rings)for(const i of [0,1])assert.ok(tally.coverage[code+'/'+i],code+'/'+i)
  assert.equal(tally.weeks,repeats*200)
  assert.equal(tally.postponed,tally.resumed)
  if(repeats>=34)assert.ok(tally.postponed>0)
  assert.equal(tally.choices,tally.kept)
  assert.ok(tally.sidelined&&tally.collision&&tally.reorganized&&tally.shortages&&tally.visits&&tally.service)
}
