import {shiftCall} from './switchboard.ts'
import {coast,sequel} from './model.ts'
import type {Game} from './model.ts'
import {isToken} from './tokens.ts'
import type {Kind} from './workplace.ts'
import type {Layer} from './ui.tsx'

// The label and the click share one destination, including after tape-out.
export function officeAction(g:Game,kind:Kind):[Layer,string]|undefined{
  if(isToken(kind))return ['duet','双人纪念']
  switch(kind){
    case 'nightFrame':return ['post','下班短讯']
    case 'console':return shiftCall(g)?['phone','值班来电']:['cell','封测工坊']
    case 'waferLamp':return ['foundry','晶圆拼片']
    case 'showcase':return ['showroom','查看样片']
    case 'starfish':case 'radio':return ['evenings','下班以后']
    case 'award':case 'drafting':return ['repair','修复工坊']
    case 'owl':return ['brief','经营简报']
    case 'lighthouse':return coast(g)?['chart','群岛海图']:undefined
    case 'desk':return ['recruit','招聘']
    case 'bench':case 'oven':return ['lab',g.tapeWeek?'量产中心':'研发中心']
    case 'signal':return coast(g)?['chart','群岛海图']:sequel(g)?['clock','标定']:['lab',g.tapeWeek?'量产中心':'研发中心']
    case 'copier':case 'camera':return ['media','品牌宣发']
    case 'board':return ['schedule','本周日程']
    case 'shelf':return ['archive','项目档案']
  }
}
