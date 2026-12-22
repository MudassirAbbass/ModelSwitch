import {check,value,csv,rng,localModel} from './util.mjs'
export const meta={"name":"ModelSwitch","port":4313,"persist":true,"assets":[]}
import os from 'node:os'
async function installed(){
 const r=await fetch('http://127.0.0.1:11434/api/tags',{signal:AbortSignal.timeout(3000)}).catch(()=>{throw Error('Start Ollama on port 11434 first.')})
 check(r.ok,'Cannot list local models')
 return (await r.json()).models.map(m=>({name:m.name,gb:+(m.size/1073741824).toFixed(2),quality:50,task:/code/i.test(m.name)?'code':'general'}))
}
export async function run(d){
 const ramNow=()=>+(os.freemem()/1073741824).toFixed(2)
 if(d.action==='host')return {save:false,ram:ramNow()}
 if(d.action==='sync')return {save:false,models:await installed()}
 const budget=value(d.ram,0,65536,'RAM'),t=value(d.temp,0,130,'Temperature'),b=value(d.battery,0,100,'Battery'),weight=value(d.quality,0,100)/100
 check(['code','writing','general'].includes(d.task),'Select a task')
 check(Array.isArray(d.models)&&d.models.length&&d.models.length<=100,'Specify 1 to 100 candidates')
 const live=d.action==='generate'?await installed():null
 const available=live?Math.min(budget,ramNow()):budget
 const ranked=d.models.map(m=>{
  check(typeof m.name==='string'&&m.name.length,'Missing name')
  const actual=live?.find(a=>a.name===m.name)
  const gb=Math.max(value(m.gb,0.01,65536,'Size'),actual?.gb||0)
  const need=+(gb*1.25+0.75).toFixed(2)
  const fit=m.task===d.task?12:0
  const pressure=(t>78?22:0)+(b<25?35:0)
  const score=weight*value(m.quality,0,100,'Quality')+fit+(1-weight)*100-(100*(1-weight)+pressure)*need/Math.max(0.1,available)
  const reason=live&&!actual?'Not installed':t>=90?'Thermal hold':b<=5?'Battery hold':need>available?'Insufficient RAM':'Eligible'
  return {name:m.name,need,score:+score.toFixed(2),reason}
 }).sort((a,b)=>b.score-a.score)
 const best=ranked.find(m=>m.reason==='Eligible')
 let answer,ms
 if(live){
  check(best,'No eligible installed model')
  check(typeof d.prompt==='string'&&d.prompt.trim()&&d.prompt.length<=10000,'Enter a prompt under 10,000 characters')
  const begin=Date.now();answer=await localModel(best.name,d.prompt);ms=Date.now()-begin
 }
 return {title:d.task+' / '+(best?.name||'Hold'),ranked,best,available,answer,ms}
}
