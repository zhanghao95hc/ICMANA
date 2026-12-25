import type { Lead } from './model.ts'

// Each exercise replays a tiny, authored signal. Time and measurements are
// sample indices, independent of the frame rate, audio, clock and save seed.
type Lab={
  name:string,unit:string,min:number,max:number,step:number,initial:number,
  goal:string,source:string,result:string,reply:string
}
export const benches:Record<Lead,Lab>={
  shen:{name:'起亮门限',unit:'mV',min:4,max:20,step:1,initial:7,
    goal:'底噪最高 9 mV，最轻的呼叫只有 14 mV。信号达到门限就亮灯，别让茶杯响成一通电话。',
    source:'耳机电压',result:'亮灯格数',reply:'“刚才那下，你听见了吗？我轻轻敲了两次。都接住了。”'},
  xia:{name:'屏蔽时间',unit:'ms',min:0,max:32,step:1,initial:5,
    goal:'两次拍击相隔 24 ms，每次拍下后，开关在 3 ms、8 ms 又弹了一下。让计时器只认两次真正的拍击。',
    source:'开关跳变',result:'计入成绩',reply:'“两次！这下我放心了。上回输给你，果然是按键的问题。”'},
  xu:{name:'等待圈数',unit:'圈',min:1,max:5,step:1,initial:1,
    goal:'一圈取一次样。中间唱臂短暂划过内圈，到结尾才会停在那里。等它连续留满两圈，提醒一次。',
    source:'进入内圈',result:'响铃脉冲',reply:'“正好。唱针落下去到铃响，这点时间够我们在门口跳一支舞。”'},
  lin:{name:'防水补偿',unit:'%',min:0,max:100,step:5,initial:10,
    goal:'从叶尖读数里减掉一部分雨水信号。剩下至少 10 格就亮。先下一阵雨，再用湿手点一下，只有后半段应该亮。',
    source:'叶尖读数',result:'补偿后读数',reply:'“你手指刚才停的那站，我每天都经过。站前那棵树是我画这张图的起点。”'},
  chi:{name:'回差',unit:'℃',min:0,max:9,step:1,initial:0,
    goal:'达到 30℃ 就点亮光圈。回落到 30℃ 减去回差时才灭。忽略保温时的小幅波动，到 25℃ 必须熄灯。',
    source:'窑温记录',result:'光圈状态',reply:'“只亮一次，也只暗一次。好，明天把它拿去给师傅看。”'},
  tao:{name:'每格时长',unit:'ms',min:500,max:1500,step:50,initial:800,
    goal:'倒数灯每次熄灭一格。调一调时钟，让十格灯在第 10 秒整全部熄灭，给镜头前的人留足时间。',
    source:'目标倒数',result:'剩余光点',reply:'“十秒。第一秒想问你饿不饿，第十秒还在想。走，吃宵夜去。”'}
}

type Reading={source:number[],output:number[],message:string,pass:boolean,limit?:number}
const samples=(n:number,f:(i:number)=>number)=>Array.from({length:n},(_,i)=>f(i))
const bits=(hits:readonly number[],n:number)=>samples(n,i=>Number(hits.includes(i)))

export function measureSample(id:Lead,v:number):Reading{
  switch(id){
    case 'shen':{
      const source=[4,5,7,9,6,8,3,4,14,5,4,6,3,7,17,17,17,17,17,17,5,4]
      let count=0
      const output=source.map(x=>count=x>=v?Math.min(3,count+1):0)
      const noise=output.slice(0,8).some(Boolean)
      const pass=!noise&&output[8]===1&&output[19]===3
      return {source,output,pass,limit:v,message:noise?'底噪也点亮了灯，门限再高一点。':pass?'短呼一格，长呼三格。':'轻声呼叫没接住，试着降低门限。'}
    }
    case 'xia':{
      const hits=[1,4,9,25,28,33],kept:number[]=[]
      for(const at of hits)if(!kept.length||at-kept.at(-1)!>v)kept.push(at)
      const pass=kept.length===2&&kept[1]===25
      return {source:bits(hits,37),output:bits(kept,37),pass,
        message:pass?'两次拍击都在第一次接触时计入。':kept.length>2?'计了 '+kept.length+' 次，屏蔽时间太短。':'第二下被挡住了。把屏蔽时间缩短。'}
    }
    case 'xu':{
      const source=[0,0,1,0,0,0,1,1,1,1,0,0]
      let turns=0
      const output=source.map(x=>Number((turns=x?turns+1:0)===v))
      const pass=output[7]===1&&output[2]===0
      return {source,output,pass,message:pass?'翻面铃只在片尾响了一次。':output[2]?'唱到一半就响了，再等等。':'已经在空槽里转了两圈，铃还没响。'}
    }
    case 'lin':{
      const water=[0,1,6,9,13,15,15,11,6,0,0,0,5,10,13,13,11,9,9,9,6,1,0]
      const source=water.map((x,i)=>x+(i>=13&&i<=17?7:1))
      const output=source.map((x,i)=>x-water[i]*v/100)
      const wet=output.some((x,i)=>(i<13||i>17)&&x>=10)
      const pass=!wet&&output.slice(13,18).every(x=>x>=10)
      return {source,output,pass,limit:10,message:wet?'雨滴也触发了站牌，加大补偿。':pass?'雨落无光，手指按下才亮。':'补偿太多，手指还没松开就暗了。'}
    }
    case 'chi':{
      const temp=[25,26,29,30,32,31,30,29,31,29,28,30,31,30,29,28,27,26,25,25]
      let on=false
      const output=temp.map(x=>Number(on=on?x>30-v:x>=30))
      const flicker=output.slice(3,14).some(x=>!x)
      const pass=!flicker&&!output.at(-1)
      return {source:temp,output,pass,limit:30-v,message:flicker?'保温时光圈闪动，回差要大些。':pass?'保温时常亮，降到 '+(30-v)+'℃ 后熄灭。':'冷却后光圈仍亮，减小回差。'}
    }
    case 'tao':{
      const lights=(ms:number)=>samples(161,i=>Math.max(0,10-Math.floor(i*100/ms)))
      const seconds=v/100,pass=seconds===10
      return {source:lights(1000),output:lights(v),pass,message:pass?'十秒整，刚好熄灭。':'现在是 '+seconds+' 秒。'+(seconds<10?'慢一点。':'计时有些长。')}
    }
  }
}

export function calibrated(id:Lead,value:number){
  const b=benches[id]
  return Number.isInteger(value)&&value>=b.min&&value<=b.max&&(value-b.min)%b.step===0&&measureSample(id,value).pass
}
