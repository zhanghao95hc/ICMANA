// Intentionally use only Node and Git. Works in a new checkout before npm ci.
import {execFileSync} from 'node:child_process'
import {existsSync,statSync} from 'node:fs'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024})
const staged=process.argv.includes('--staged')
if(!staged&&!existsSync('.git')){
 console.log('Source archive without .git, no Git file list to check.')
 process.exit(0)
}
const names=git('diff',...(staged?['--cached']:['HEAD']),'--name-only','-z','--diff-filter=ACMR','--').split('\0')
if(!staged)names.push(...git('ls-files','--others','--exclude-standard','-z').split('\0'))
const generated=new Set(['心动阈值.html','心动阈值-离线便携版.zip'])
let count=0
for(const file of new Set(names.filter(Boolean))){
 const n=staged?Number(git('cat-file','-s',':'+file)):statSync(file).size
 if(n>=50*1024*1024||generated.has(file)||file.startsWith('releases/')){
  console.error(file,(n/1048576).toFixed(1)+' MiB','请改用版本附件，源码提交不包含成品或大文件。')
  process.exitCode=1
 }
 count++
}
if(!process.exitCode)console.log('Size check passed for',count,staged?'staged paths':'working tree paths')
