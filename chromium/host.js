const calls=new Map()
let capture,sourceTab,monitor
function stopShare(text){
 capture?.getTracks().forEach(t=>t.stop());capture=null
 for(const c of calls.values())c.close()
 calls.clear();monitor?.close()
 chrome.runtime.sendMessage({type:'end'})
 el('status').textContent='Stopped';el('desc').textContent=text||'Sharing ended. You can close this room.'
 el('add').textContent='Close room';el('add').onclick=()=>window.close()
 el('invite').disabled=true
 if(uid)broadcast({ended:true})
}
function sendTab(id){
 if(!capture||id===host||calls.has(id))return
 const call=network.call(id,capture,{metadata:{kind:'tab'}})
 if(!call)return
 calls.set(id,call)
 call.on('close',()=>calls.delete(id))
 call.on('error',()=>{calls.delete(id);toast('Viewer connection failed.')})
 const pc=call.peerConnection
 pc.onconnectionstatechange=async()=>{
 if(pc.connectionState!=='connected')return
 const sender=pc.getSenders().find(s=>s.track?.kind==='video')
 if(!sender)return
 try{
 const params=sender.getParameters()
 params.degradationPreference='maintain-resolution'
 params.encodings[0].maxBitrate=Number(capture.getVideoTracks()[0].getSettings().height)>1080?26000000:11000000
 await sender.setParameters(params)
 }catch{}
 }
}
async function startShare(){
 el('add').textContent='Stop sharing';el('add').onclick=()=>{stopShare();window.close()}
 el('invite').disabled=true
 const r=await chrome.runtime.sendMessage({type:'capture'})
 if(!r.id)throw Error(r.error||'Start from the extension on the video tab.')
 const max=Number(r.quality)
 sourceTab=r.tab
 const spec={chromeMediaSource:'tab',chromeMediaSourceId:r.id}
 capture=await navigator.mediaDevices.getUserMedia({audio:{mandatory:spec},video:{mandatory:{...spec,maxWidth:Math.round(max*16/9),maxHeight:max,maxFrameRate:60}}})
 const track=capture.getVideoTracks()[0]
 track.contentHint='motion'
 track.onended=()=>stopShare('The source tab closed or capture stopped.')
 monitor=new AudioContext()
 monitor.createMediaStreamSource(capture).connect(monitor.destination)
 monitor.resume().catch(()=>{});document.addEventListener('click',()=>monitor?.resume(),{once:true})
 v.srcObject=capture;v.muted=true;v.hidden=false;canvas.hidden=true
 await v.play()
 el('status').textContent='Live';el('invite').disabled=false;chrome.runtime.sendMessage({type:'live'})
 el('title').textContent='Sharing your tab'
 el('desc').textContent='Your whole tab and its audio are shared, including navigation. Keep this room open.'
 const back=node('button',$('.heading'),'Return to video')
 back.onclick=()=>chrome.tabs.update(sourceTab,{active:true})
 for(const id of members.keys())sendTab(id)
}
window.addEventListener('pagehide',()=>{capture?.getTracks().forEach(t=>t.stop());chrome.runtime.sendMessage({type:'end'})})
startShare().catch(e=>stopShare(e.message+' Reopen the extension on the video tab and try again.'))

