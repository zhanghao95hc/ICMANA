import {useState} from 'react'
import {ArchiveRestore,ArrowRight,Check,ClipboardList,Download,FileInput,LifeBuoy,MessageSquareText,Ship} from 'lucide-react'
import {downloadSave,exportLibrary} from './storage.ts'
import {regularity,impacts,report,sessionLog,topics} from './diagnostics.ts'
import type {Feedback} from './diagnostics.ts'
import {version} from './release.ts'
import {Modal,useUI} from './ui.tsx'
import {recordFields} from './SaveRepair.tsx'
import {over} from './engine.ts'
import {verdict} from './story.ts'

function Diagnostics(){
  const [notes,annotate]=useState<Feedback>()
  const [value,preview]=useState<string>()
  const {toast}=useUI()
  function cut(v?:Feedback){
    annotate(v)
    preview(undefined)
  }
  const downloadReport=()=>{
    if(!value)return
    downloadSave(value,notes?'试玩反馈':'本机诊断')
    toast('已请求下载。文件只留在本机')
  }
  return <section className="harbor-diagnosis">
    <h3><MessageSquareText/>本机诊断与反馈</h3>
    <p>只记录本次打开后的操作类别与异常类型，最多 20 条。没有玩家编号、进度、提醒、文件路径和原始错误信息。关闭页面就清空。不会联网发送。</p>
    <label className="harbor-check"><input type="checkbox" checked={!!notes} onChange={e=>cut(e.target.checked?{topic:'第一周操作',impact:'改进建议',frequency:'不适用'}:undefined)}/>附上我的试玩反馈</label>
    {notes&&<div className="harbor-fields">
      <label>有关页面<select value={notes.topic} onChange={e=>cut({...notes,topic:topics[e.target.selectedIndex]})}>{topics.map(k=><option key={k}>{k}</option>)}</select></label>
      <label>影响<select value={notes.impact} onChange={e=>cut({...notes,impact:impacts[e.target.selectedIndex]})}>{impacts.map(k=><option key={k}>{k}</option>)}</select></label>
      <label>出现次数<select value={notes.frequency} onChange={e=>cut({...notes,frequency:regularity[e.target.selectedIndex]})}>{regularity.map(k=><option key={k}>{k}</option>)}</select></label>
    </div>}
    <div className="harbor-row">
      <button className="soft" onClick={()=>preview(report(notes))}><ClipboardList/>{value?'刷新预览':'预览诊断'}</button>
      <button className="quiet" onClick={()=>{sessionLog.clear();cut(undefined);toast('本次诊断记录已清空')}}>清空记录</button>
    </div>
    {value&&<>
      <pre className="scroll" tabIndex={0}>{value}</pre>
      <div className="harbor-row"><button className="primary" onClick={downloadReport}><Download/>{notes?'下载反馈文件':'下载诊断文件'}</button><small>核对预览后，自行将文件交给试玩主持人。请勿附带存档。</small></div>
    </>}
  </section>
}
export function Harbor({checkIn=false}:{checkIn?:boolean}){
  const {game,library,open,trial,switchMode,transfer,storage,blocked,back}=useUI()
  const [tab,setTab]=useState(checkIn?'trial':game?'report':'start')
  const finished=trial&&game?.week===12&&game.phase==='report'&&!over(game)
  const rescue=storage.rescue
  const port=trial?'试玩区':'完整模式'
  const record=<span className="port-snapshot">{recordFields(library).map(text=><span key={text}>{text}</span>)}</span>
  return <Modal title={finished?'第一份交付':'启航指南'} wide scene="archive" classes="harbor" aside={<small>{version}</small>}>
    <div className="harbor-tabs" role="group" aria-label="启航指南栏目">
      <button aria-pressed={tab==='start'} onClick={()=>setTab('start')}><ArchiveRestore/>迁移旧档</button>
      <button aria-pressed={tab==='trial'} onClick={()=>setTab('trial')}><Ship/>十二周试玩</button>
      <button aria-pressed={tab==='report'} onClick={()=>setTab('report')}><LifeBuoy/>诊断反馈</button>
    </div>
    <div key={tab} className="scroll harbor-body">
      {tab==='start'?<section>
        <h3>在另一台电脑或旧版本里开过公司？</h3>
        <ol>
          <li>回到原来的浏览器、原来的网址或文件夹。打开「读取存档」，导出一份完整备份。</li>
          <li>在新位置选「导入」，核对公司、存档数、照片和衣橱金。导入将替换当前存档区，不能合并。先保留两边的 JSON 原件。</li>
          <li>等「备份已导入」出现后再刷新，检查自动档和手动位置。想回旧版，请用升级前的备份。</li>
        </ol>
        <div className="harbor-current"><b>{port} · {blocked?'请先检查存档':storage.status.dirty?'仍在保存':'本机记录'}</b>
          {rescue?<span>原始记录已保护，先下载原件再检查。</span>:record}</div>
        <div className="harbor-row">
          <button className="primary" onClick={()=>open('load')}><FileInput/>前往读档与导入</button>
          <button className="soft" onClick={()=>rescue?downloadSave(rescue.raw,'原始记录'):exportLibrary(library)}><Download/>{rescue?'下载原始记录':'备份当前存档区'}</button>
        </div>
        <p>网页版、不同浏览器、隐私窗口和不同的文件位置可能分别储存进度。请勿清除旧位置的数据。</p>
      </section>:tab==='trial'&&finished?<section className="port-departure">
        <div className="port-crossing">
          <div>
            <h3>第 12 周 · {verdict(game)}</h3>
            <p>只接续到空白的完整存档区，试玩原件保留。</p>
          </div>
          {!rescue&&<button className="primary" onClick={transfer}>带档继续<ArrowRight/></button>}
        </div>
        <p>微澜的合同在这里收尾。栖川的录音机还留在收发室。带上公司、同事与衣橱，去听听桥上的声音。</p>
        <div className="harbor-current">
          <b><Check/>试玩区 · 本次接续</b>
          {record}
        </div>
        <div className="harbor-row">
          {!rescue&&library.auto&&<button className="soft" onClick={()=>exportLibrary(library)}><Download/>导出试玩备份</button>}
          <button className="quiet" onClick={switchMode}>切回完整模式<ArrowRight/></button>
          <button className="quiet" onClick={back}>返回第 12 周周报</button>
        </div>
        <p>完整模式已有进度时，请分别备份两家公司。切回完整模式只切换存档区，不合并记录。</p>
      </section>:tab==='trial'?<section>
        <h3>{trial?'你正在独立的试玩区':'从两块六的空壳，到第一份交付'}</h3>
        <p>先选一份水听器合同，安排电路、版图和验证。第 8 周试着签字流片，第 12 周读交付单。交货不够也能留下记录。</p>
        <div className="harbor-current">
          <b><Check/>{port} · {trial?'只在这里保存试玩进度':'完整故事共 32 周，可继续经营'}</b>
          <span>两个存档区互相独立，共用浏览器空间。切换时回到主菜单，原进度保留。</span>
          {trial&&library.auto&&record}
        </div>
        <div className="harbor-row">
          <button className="primary" onClick={switchMode}>{trial?'切回完整模式':'进入试玩区'}<ArrowRight/></button>
          {trial&&!rescue&&library.auto&&<button className="soft" onClick={()=>exportLibrary(library)}><Download/>导出试玩备份</button>}
        </div>
        <p>首次打开空白区时沿用音量、字号与减弱动态设置。在第 12 周周报里选「试玩小结」可以带档继续，也能先导出试玩备份，再到完整模式导入。</p>
      </section>:<Diagnostics/>}
    </div>
  </Modal>
}
