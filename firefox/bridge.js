const origin=location.origin
function emit(data){window.postMessage({epMovie:true,...data},origin)}
window.addEventListener('message',async e=>{
 if(e.source!==window||e.origin!==origin||!e.data?.epRoom)return
 const {op,url,pos,playing,rate,rev}=e.data
 if(!['detect','pair','update','unpair','focus'].includes(op))return
 try{
 const result=await browser.runtime.sendMessage({type:'movie',op,url,pos,playing,rate,rev})
 if(result)emit(result)
 }catch{emit({status:'Reload this room to reconnect the extension.'})}
})
browser.runtime.onMessage.addListener(m=>{if(!m.epMovie)return
 if(m.targetRoom)browser.tabs.getCurrent().then(t=>{if(t?.id===m.targetRoom)emit(m)})
 else emit(m)
})
