import {Face} from './ui.tsx'
import {profiles} from './model.ts'
import type {WaferOrder} from './foundry.ts'
import {pilotBid,reticle} from './foundry.ts'
import {catalogue} from './venture.ts'
import {useFirm} from './firmUI.tsx'

type Context={
  order:WaferOrder,practice:boolean,gap:number,channel:number,waste:number,
  delta?:number,patches:number
}
type Line=['lin'|'shen'|'xia'|'xu',string]
function advice({order,practice,gap,channel,waste,delta,patches}:Context,locked:boolean):Line{
  const q=reticle(order)
  if(waste)return ['xia','仓库说没地方了。要不把这周的自制量调低一点？那 '+waste+' 批是花了真钱做的。']
  if(locked&&order.pilot)return ['xu','我把客户的车牌报给门卫了。他们自己来拿，别让仓库又安排一趟车。']
  if(locked)return ['lin','版图发出去了。我留了一张底稿，签收之后还可以拿来改。']
  if(q.loss&&patches>0)return ['xia','我在图上标了红点。点「校准」，再点芯片上的红点。我还能替你查 '+patches+' 处。']
  if(q.loss)return ['lin','左边挪一格，或者转个方向试试。红点压在空白上就不损失批次了。']
  if(practice)return ['lin',q.area?'点一下芯片，再点空地，它就搬过去了。要是落错位置，我还留着上一步。':'把最占地方的琥珀先摆好，再拿薄荷去填边角。你试试，看看能放下几款？']
  if(order.pilot){
    const client=pilotBid(order.week,order.pilot)!
    const surplus=(q.lines.find(l=>l.id===client.id)?.good??0)-client.qty
    if(surplus<0)return ['xu','车已经约好了。还少 '+(-surplus)+' 批'+catalogue[client.id].name+'，凑够了再给他们回话。']
    if(surplus===0&&gap)return ['shen','这些刚好全给客户。想补我们自己的缺口，得在空白处再放几块。']
    return ['xu','他们要的这 '+client.qty+' 批有着落了。剩下的位置你看着用，不用为了填满再花钱。']
  }
  if(delta!==undefined&&delta<0)return ['xu','我把四周的账又算了一遍。照这张版做，要少留 '+(-delta)+' 万。长单没催的话，再等等？']
  if(q.area>=36)return ['xia','这回一个红点都没压住。再确认一下仓库能不能装下，我可不想把良品送去报废。']
  if(q.lines.length>=2)return ['lin','留意右边那笔开版费。多挤进一个型号，就多一个项目跟我们分账。']
  if(gap)return ['shen','预计差 '+gap+' 批。把档期换成加急看看，本周的缺口跟下周可不一样。']
  if(channel)return ['xu','问价的倒不少，渠道还接不下 '+channel+' 批。仓库不急，先看看市场部还有没有空人。']
  return ['lin','小片不用赶着开一张新版。把几款芯片的需求凑齐，算下来能少付好几次开版费。']
}
export function FabAdvice(props:Context){
  const {b}=useFirm()
  const [id,text]=advice(props,!!b.wafer)
  return <aside className="fab-advice">
    <div><Face id={id}/><span><strong>{profiles[id].name}</strong><small>{profiles[id].role}</small></span></div>
    <p>{text}</p>
  </aside>
}
