import {cast, frame, makeArt, people, say} from './model.ts'
import type {Beat, Game, Person, Effect} from './model.ts'

const field:Record<Person, {before:string[],ask:string, choices:[string,string,Effect][], after:string}>={
  shen:{
    before:['别站黄线外。浪打上来的时候，这里比你想的滑。','听见了吗？哒。又一声。','头一回我当它是船桨磕了护舷。可连着听了十几回，船没来，声音倒是准得很。'],
    ask:'我还有一根短接线。想怎么试？',
    choices:[
      ['拔掉水听器，给输入接上等效负载。','好。海被我们关在外面了。你听，那一下还在。',{verify:11,bonds:{shen:5}}],
      ['多录两分钟，对齐每一声的时间。','三十二秒，正好。我刚才顺便把水听器也拔了，间隔一样。',{rep:6,design:6}]
    ],
    after:'录音文件我发给你了。开头有我说你头发乱了的那段，别转到工作群。'
  },
  xia:{
    before:['好消息，三批裸片都通了。坏消息，三批都能听见那声“哒”。','我把备用电源也抬过来了。别问怎么抬的，楼下有辆购物车，一会儿一起还。'],
    ask:'还剩二十分钟的参观时间。赌个早餐，你猜换哪儿？',
    choices:[
      ['单独给模拟部分供电。','停了！看，整整六十五秒，平的。早餐你挑，我带钱。',{verify:12,bonds:{xia:5}}],
      ['再拿一批别的晶圆比一比。','第四批也一样。我把电源一拆开，嘿，倒是立马安静了。',{layout:6,rep:5}]
    ],
    after:'看你站这儿替我推了半天车，我帮你跟厂里把流片费谈下来十万。成交，别反悔。'
  },
  xu:{
    before:['开馆还有九分钟。门卫跟我打赌，今天第一个来的是卖咖啡的。','我把旧浮标也借来了。你找杂音，我记录。拍宣传片的时候，镜头正好扫到过这台。'],
    ask:'这段录像你打算从哪儿看起？',
    choices:[
      ['把状态灯的闪光和示波器波形逐帧对齐。','第八十七帧，一起亮了。往后拖三十二秒……又压在同一帧。',{rep:9,bonds:{xu:5}}],
      ['先给客户看新样机，换一段现场记录。','客户说每次设备报平安就有响声。倒回录像一看，灯一亮，尖峰就来了。',{cash:21,rep:3}]
    ],
    after:'等开馆我就把这段录屏存下来。今天从你这儿学了一招，谈判也该把两边的时间线摆到一张桌上。'
  },
  lin:{
    before:['老板把旧板子当废品收了。我给他画了张灯箱布线图，他让我挑三块带走。','你看这颗红灯，给点电就亮。很小，对不对？','可是它一亮，流过的电流就比前置放大器大很多。'],
    ask:'要不要顺着这根线找下去？',
    choices:[
      ['把灯和放大器回到地的路都描一遍。','绕过这里，再拐两次。看，最后这一截，它们挤在一起了。',{layout:12,bonds:{lin:5}}],
      ['量一下灯亮时这段铜线两头的电压。','这点电压表上只跳一格，可话筒送进来的声音还小。难怪。',{design:9,verify:5}]
    ],
    after:'这颗灯我能拿走吗？想在桌上做个小灯塔。你们加班的时候，它就亮一下。'
  }
}

export function investigate(g:Game,id:Person):Beat[]{
  const spec=field[id]
  const talk=(t:string)=>say(id,'field',cast[id].place,t)
  const after=id==='xia'&&(g.tapeWeek||g.week>10)?'推车的时候你有没有听见，轮子每转一圈都响？这下好了，咱俩听什么都像故障。':spec.after
  return [...spec.before.map(talk),say(id,'field',cast[id].place,spec.ask,spec.choices.map(([label,reply,bonus])=>({
    label,effect: g.tapeWeek ? {rep:4, yield:3, bonds:bonus.bonds, ...(bonus.cash!==undefined?{cash:bonus.cash}:{}),orders:bonus.rep?5:0}:bonus,
    answer:[talk(reply),talk(after),frame(makeArt(id,'field'),cast[id].place,'narrator','线索已记录　'+cast[id].clue)]
  })))]
}
export function solveMystery(g:Game):Beat[]{
  const success = g.tapeWeek?{yield:8,orders:15,rep:12,cash:28}:{design:9,layout:9,verify:9,cash:28,rep:12}
  const partial = g.tapeWeek?{yield:3,rep:4}:{verify:7,rep:4}
  const loc='白虹桥 · 现场复盘'
  return [
    frame('city',loc,'narrator','四条线索都摆到了桥边的长椅上。脚下的桥墩被浪拍了一下。每个人都下意识地看了眼表。'),
    ...people.map(id=>frame(makeArt(id,'field'),loc,id,cast[id].clue)),
    frame('city',loc,'me','如果只能改掉一个地方，要让这枚浮标安静下来，我会怎么做？',[
      {label:'换一批裸片，把测试温度范围再拉宽。',effect:{...partial,flag:'detour'},answer:[
        frame('city',loc,'xia','三批都是同样的间隔。我们先别花这笔钱，我试着让指示灯单独走一条回流线。'),
        frame('city',loc,'lin','安静了。原来是那一小段共用的铜线。幸好我们留了改板的时间。')]},
      {label:'分开指示灯和模拟前端的回流路径。',effect:{...success,flag:'fix'},answer:[
        frame('city',loc,'lin','我把灯的回流线单独拉回电源端了。现在它亮起来，放大器这边的参考电位就不用跟着晃。'),
        frame('city',loc,'shen','别说话。再听三十二秒。'),
        frame('city',loc,'narrator','潮水在桥洞里翻了个身。那一声固执的短响，终于没再来。'),
        frame('city',loc,'xu','港务那边想买这份改板方案。二十八万，另外，他们说谢谢。')]},
      {label:'用软件抹掉每三十二秒的那段录音。',effect:{...partial,flag:'detour'},answer:[
        frame('city',loc,'shen','恰好在那时候经过的声音，也会跟着一起消失。留着录音，我想再试试板子。'),
        frame('city',loc,'lin','把灯的回流拆出去之后，这声响没了。以前有人省了一段铜线，我们绕了好大一个圈。')]}
    ])
  ]
}
