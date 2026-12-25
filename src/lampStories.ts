import {coordinate,receiptTotals} from './foundry.ts'
import {deskScene} from './management.ts'
import {has,makeArt,people} from './model.ts'
import type {Game,Person} from './model.ts'
import {aside,me,scene} from './scenes.ts'
import type {Line} from './scenes.ts'
import {catalogue} from './venture.ts'
import {condition} from './workplace.ts'

export const lampNames={
  shen:'十九秒以后',xia:'蓝点贴纸',xu:'零元的收据',lin:'借一小格光'
} as const
const keepsakes={
  shen:['留了一段没剪过的录音','留下了大家的声音'],
  xia:['蓝点贴在两张工牌背后','最后一张贴纸留给了同事们'],
  xu:['把收据夹进了钱包','给每个人留了一张票'],
  lin:['窗户里多了一把椅子','画里多了一扇门']
} as const
const key=(p:Person,n:number)=>'wafer-story-'+p+'-'+n
export function lampMemory(g:Game,p:Person){
  return keepsakes[p].find((_,i)=>has(g,key(p,i)))
}
export function lampStatus(g:Game,p:Person){
  if(lampMemory(g,p))return '已读'
  if(!g.growth?.lastWafer||!has(g,'collection-waferLamp'))return '等待签收拼片'
  return condition(g.company,p).nearby.includes('waferLamp')?'':'灯离座椅超过三格'
}
export const lampReady=(g:Game)=>g.phase==='plan'&&has(g,'collection-waferLamp')?people.filter(p=>!lampStatus(g,p)):[]
type Story={lines:Line[],ask:string,options:[[string,Line[]],[string,Line[]]]}
export function lampTalk(g:Game,p:Person){
  const receipt=g.growth?.lastWafer
  if(g.phase!=='plan'||!people.includes(p)||!receipt||lampStatus(g,p))return g
  const lot=receiptTotals(receipt),tile=receipt.order.tiles[0]
  const close=g.partner===p
  const pages:Record<Person,Story>={
    shen:{
      lines:[
        aside('沈知微把一只耳机递过来。左声道里，有人正锲而不舍地抠一截胶带。'),
        '第 '+lot.due+' 周，样片到了。我把录音笔搁在你手边，准备录开箱。',
        me('这人手也太笨了。'),
        '十九秒。听完。',
        aside('胶带终于撕开。我听见自己长长地出了一口气。隔了一会儿，很轻地叫了一声，知微，快来。'),
        '那天你叫得太轻，我没听见。回来戴上耳机才听见的。'
      ],
      ask:'后半段要剪掉吗？',
      options:[
        ['给我一份完整的，前面也别剪。',[
          '行。下次拆箱用剪刀。',
          aside('她把播放头往回拉了十九秒。'),
          close?'还有，下次叫我，往这边靠一点。':'你再叫一遍吧。嗯，这回我听见了。'
        ]],
        ['把后面大家挤过来的声音也接上吧。',[
          '那就还有夏岚那句“小心我刚泡的面”。',
          aside('她给文件起名叫《开箱，含晚饭》。')
        ]]
      ]
    },
    xia:{
      lines:[
        aside('夏岚坐在地板上，拿尺子量晶圆灯底座。她的袖口粘着密密麻麻的蓝点。'),
        '每验完一批，就往盒子角上贴一个。今天库房说，盒子要退回去。',
        me('所以全贴你袖子上了？'),
        '从这儿到手肘，都是我过的。你别笑，我得找个地方让它们退休。',
        aside('她把蓝点沿着灯座的金边贴了一圈，手指尖还剩一枚。')
      ],
      ask:'偏偏多一个。贴哪儿？',
      options:[
        ['借我一下你的工牌。',[
          aside('我把蓝点剪成两半。两张工牌并起来，背面刚好凑出一个圆。'),
          close?'工牌先搁我这儿。你别想拿回去，今天下班得等我。':'这下可好。以后找不着你，我就拿着半张去前台认领。'
        ]],
        ['贴在茶水间最后一包泡面上。',[
          '好。谁吃了谁负责补满那一柜子。',
          aside('五分钟后，夏岚抱着整箱泡面回来了。')
        ]]
      ]
    },
    xu:{
      lines:[
        aside('许曼宁在核对第 '+lot.due+' 周的回单。'+(lot.bid?lot.bid.client+'那笔 '+lot.bid.total+' 万的回款旁边，':'代工费 '+lot.fee+' 万的票据下面，')+'压着一张小得多的纸。'),
        '你们给晶圆装了灯，我就收到了隔壁小朋友的参观申请。',
        me('收门票了吗？'),
        '收了。一个人一颗水果糖。她坚持要收据，我就开了一式两份。',
        aside('存根上写着“参观费，零元”。付款人那一栏，画着一颗很大的糖。')
      ],
      ask:'你也要来参观吗？',
      options:[
        ['把口袋里的糖递给她，订两张票。',[
          '两张？那导游下班了，你得自己带路。',
          aside('我把她签的收据夹进钱包。'),
          close?'别把票弄丢了。背面是我们今晚那桌的号码。':'找你一颗。今天第二位客人是我，不能让你请。'
        ]],
        ['请她给办公室每个人都开一张。',[
          '好，我去借一盒彩笔。你去把门口那块白板擦干净。',
          aside('午休结束，白板上贴满了糖纸。牌子上写着，今日客满。')
        ]]
      ]
    },
    lin:{
      lines:[
        aside('林听雨把这次的光罩图覆在晶圆灯上。'+coordinate(tile.at)+' 那一格透出一点光，正好落在“'+catalogue[tile.id].name+'”两个字中间。'),
        '帮我扶一会儿。别让纸滑下去。',
        aside('她在那一点光的四周画了一扇窗。窗边有张桌子，桌子上摆着一盏更小的灯。'),
        me('这间屋子好像在哪儿见过。'),
        '本来想画得跟这里一模一样。画到这里，忽然觉得可以改一点。'
      ],
      ask:'还放得下一样东西。你要什么？',
      options:[
        ['窗边再摆一把椅子。',[
          '挨在一起？好。那你的胳膊肘得借我搁一下。',
          aside('她照着我的袖口画了两道褶子。'),
          close?'现在可以松手了。纸贴好了，我想牵你一下。':'画好了。这一张给你，别拿去复印，铅笔印子会糊。'
        ]],
        ['开扇门，正好通到茶水间。',[
          '那这块得挪开，不然一推门，坐这里的人就要缺颗牙。',
          aside('她给门后那个人添了一只端着咖啡的手，顺势把门拉开了。')
        ]]
      ]
    }
  }
  const page=pages[p]
  return deskScene(structuredClone(g),scene(makeArt(p,'work'),p,{
    place:'灯下小事 · '+lampNames[p],lines:page.lines,ask:page.ask,
    answers:page.options.map(([label,reply],i)=>[label,{flag:key(p,i),...(i?{morale:4}:{bonds:{[p]:4}})},reply,i?'团队士气 +4':'好感 +4'])
  }))
}
