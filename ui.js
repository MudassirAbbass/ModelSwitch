'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pct=n=>(100*n).toFixed(1)+'%'
function table(cols,rows){return '<div class="scroll"><table><thead><tr>'+cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function stats(pairs){return '<div class="stats">'+pairs.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div>'}
function bar(label,v,note){return '<div class="bar"><span>'+esc(label)+'</span><meter min="0" max="1" value="'+Math.max(0,Math.min(1,Number(v)||0))+'"></meter><b>'+esc(note)+'</b></div>'}
function download(name,data,mime='text/plain'){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type:mime}))
 a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)
}
const err=e=>{$('#error').textContent=e?.message||String(e);$('#error').scrollIntoView({block:'nearest'})}
async function api(data,path='run',method='POST'){
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','X-Session':$('meta[name=session]').content},body:JSON.stringify(data)})
 const body=await r.json()
 if(!r.ok)throw Error(body.error||'Request failed')
 return body
}
let result
function show(body){
 result=body;$('#error').textContent='';$('#export').hidden=false
 $('#output').innerHTML='';render(body)
 $('#output').classList.remove('reveal');void $('#output').offsetWidth;$('#output').classList.add('reveal')
}
async function submit(data){
 if(document.body.classList.contains('busy'))return
 $('#error').textContent='';document.body.classList.add('busy')
 try{show(await api(data))}catch(e){err(e)}finally{document.body.classList.remove('busy')}
}
function readFile(id,target){
 $(id).onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>4000000)throw Error('Choose a smaller file');$(target).value=await f.text();$(target).dispatchEvent(new Event('input'))}catch(error){err(error)}}
}
$('#export').onclick=()=>download(document.title.split(' ')[0]+'.json',JSON.stringify(result,null,2),'application/json')
$('#close').onclick=()=>$('#drawer').close()
async function historyList(){
 const items=await api(undefined,'history','GET')
 $('#jobs').innerHTML=items.map(row=>'<article><small>'+esc(new Date(row.stamp).toLocaleString())+'</small><p>'+esc(row.title)+'</p><div class="line"><button data-open="'+row.id+'">View</button><button class="quiet" data-del="'+row.id+'">Delete</button></div></article>').join('')||'<p>No saved work yet.</p>'
 all('[data-open]').forEach(b=>b.onclick=async()=>{show(await api(undefined,'history/'+b.dataset.open,'GET'));$('#drawer').close()})
 all('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this local result?')){await api(undefined,'history/'+b.dataset.del,'DELETE');await historyList()}})
}
$('#history').onclick=async()=>{await historyList();$('#drawer').showModal()}
window.addEventListener('unhandledrejection',e=>err(e.reason))
window.addEventListener('error',e=>err(e.message))
const sample={"task":"code","ram":8,"battery":90,"temp":54,"quality":72,"models":[{"name":"tiny-example","gb":1.5,"quality":55,"task":"general"},{"name":"coder-example","gb":4.1,"quality":80,"task":"code"},{"name":"large-example","gb":11,"quality":91,"task":"writing"}]}
$('#models').value=JSON.stringify(sample.models,null,2)
$('#machine').onclick=async()=>$('#ram').value=(await api({action:'host'})).ram
$('#ollama').onclick=async()=>{const {models}=await api({action:'sync'});$('#models').value=JSON.stringify(models,null,2);$('#source').textContent=models.length?'File sizes from Ollama. Quality defaults to 50 until you edit it.':'No local models installed.'}
function go(action){try{submit({models:JSON.parse($('#models').value),action,save:action!=='generate',...Object.fromEntries(['task','ram','battery','temp','quality','prompt'].map(k=>[k,$('#'+k).value]))})}catch(e){err(e)}}
$('#rank').onclick=()=>go('rank');$('#generate').onclick=()=>go('generate')
function render(d){
 $('#output').innerHTML='<div class="winner"><small>Routing decision</small><h2>'+esc(d.best?.name||'Hold inference')+'</h2>'+(d.best?bar('Est. RAM',d.best.need/d.available,d.best.need+' / '+d.available+' GiB'):'Review hardware constraints')+'</div><h3>Routing scores</h3>'+table(['Model','GiB est.','Score','Gate'],d.ranked.map(m=>[m.name,m.need,m.score,m.reason]))+'<p>Rankings are estimates. Battery and temperature are manual inputs. Scores are relative.</p>'+(d.answer?'<h3>Local response · '+d.ms+' ms</h3><pre>'+esc(d.answer)+'</pre>':'')
}
submit({...sample,save:false})
