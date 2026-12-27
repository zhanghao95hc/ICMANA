import type {World} from './model.ts'

// These are public places, independent of character and ending unlocks.
// The vertical focus is used for wide title strips and never crops the viewer.
export const cityRoll=[
  {id:'badge',name:'预留一席',place:'临津 · 靠窗的工位',time:'08:10',focus:63,
    story:'钥匙转了两圈才开。桌上的工牌还没印名字，杯子里的咖啡却正好是我喜欢的温度。'},
  {id:'signal',name:'信号捕获',place:'弦光 · 模拟实验台',time:'10:24',focus:48,
    story:'每敲一下桌子，波形就抖一下。最后查到一根松动的地线。隔壁松了口气，又把鼓点敲了回来。'},
  {id:'roadshow',name:'开场前三分钟',place:'临津 · 展厅侧台',time:'14:27',focus:55,
    story:'话筒试过三次。台下还空着，第一排的椅背上，已经搭了好几件熟悉的外套。'},
  {id:'budget',name:'灯先亮起来',place:'弦光 · 会议室',time:'17:46',focus:58,
    story:'有人在沙盘上留了块空地。我说，等有钱了种棵树。第二天，那里多了一小截带叶子的薄荷。'},
  {id:'negatives',name:'来信的背面',place:'临津 · 老照相馆',time:'18:03',focus:56,
    story:'老板问我照片要洗几份。我还在数人头，身后有人探过来，说，拍照的那个也得算上啊。'},
  {id:'cinema',name:'潮汐放映',place:'临津 · 海边的木栈道',time:'19:15',focus:52,
    story:'放映员还在接线。月亮先在白幕边上露了脸，身旁的人拆开橘子，分给我大的一半。'},
  {id:'bicycles',name:'雨夜末班船',place:'临津 · 渡口西街',time:'20:50',focus:58,
    story:'末班船在面前慢慢开走。我们明明都带了伞，还是站在屋檐下，等到车筐里的花不再滴水。'},
  {id:'archive',name:'封存的样片',place:'临津 · 样品室',time:'06:12',focus:62,
    story:'盒盖里压着一张旧标签，背面是六个歪歪扭扭的签名。轮渡鸣笛的时候，谁也没舍得合上盖子。'}
] as const
export type Still=typeof cityRoll[number]['id']
export type Landscape=World|Still
export const focalHeight=(id:Landscape)=>(cityRoll.find(s=>s.id===id)?.focus??50)+'%'
