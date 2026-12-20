const calls=new Map()
let capture
function hidePage(){if(pagePanel.hidden)return;pagePanel.hidden=true;el('controls').hidden=false;playing=undefined}
function showPage(url){
 const u=new URL(url)
 resetMedia();canvas.hidden=true;v.hidden=true;el('center').hidden=true;el('controls').hidden=true
 pagePanel.replaceChildren();pagePanel.hidden=false
 const ep=u.searchParams.get('ep')
 el('title').textContent=u.hostname+(ep?' · Episode '+ep.slice(0,10):'')
 el('desc').textContent=owner?'Only the link is shared. Select the video tab to broadcast it.':'Opening the link plays it separately. Stay here for the host’s live video.'
 node('small',pagePanel,u.hostname)
 node('h2',pagePanel,owner?'Ready to share your tab?':'Your host shared a link')
 node('p',pagePanel,owner?'Start the video, then select its browser tab here. Enable tab audio.':'The live video will appear here when the host starts sharing.')
 const row=node('div',pagePanel,'','row')
 if(owner)node('button',row,'Share video tab','lime').onclick=()=>{dlg.showModal();pageShare(url,true)}
 const open=node('button',row,'Open page ↗',owner?'':'lime')
 open.onclick=()=>window.open(u.href,'_blank','noopener,noreferrer')
}
function pageShare(url,resume=false){
 const u=new URL(url)
 if(u.protocol!=='https:'||u.username||u.password)return toast('Use a public HTTPS link.')
 if(!owner){el('fields').innerHTML='<p>Only the host can share a website tab. Send the link to your host in chat.</p>';el('save').textContent='Done';el('modal').onsubmit=e=>{e.preventDefault();dlg.close()};return}
 if(!resume){post('source',{url:u.href,title:u.hostname});window.open(u.href,'_blank','noopener,noreferrer')}
 $('dialog h2').textContent='Share '+u.hostname
 el('fields').innerHTML='<p>1. Start the episode in the new tab, then return here.</p><p>2. Choose <b>Select video tab</b>, pick that browser tab and enable tab audio.</p><p>Everyone in this room sees the entire chosen tab, including navigation, until you stop. Only share content you have permission to show. Protected playback may be black.</p><button id="again" type="button">Open page again ↗</button><p id="shareError" role="alert"></p>'
 el('again').onclick=()=>window.open(u.href,'_blank','noopener,noreferrer')
 el('save').textContent='Select video tab'
 el('modal').onsubmit=async e=>{
 e.preventDefault()
 if(!navigator.mediaDevices?.getDisplayMedia){el('shareError').textContent='Open the room in desktop Chrome or Edge to share a tab.';return}
 try{
 const s=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser',width:{ideal:3840},height:{ideal:2160},frameRate:{ideal:60}},audio:{suppressLocalAudioPlayback:false},selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude'})
 if(!dlg.open||s.getVideoTracks()[0].getSettings().displaySurface!=='browser'){s.getTracks().forEach(t=>t.stop());el('shareError').textContent='Choose a browser tab only.';return}
 dlg.close();startWebShare(s,u.hostname)
 }catch{el('shareError').textContent='No tab shared. Choose the episode tab to continue.'}
 }
}
function startWebShare(s,site){
 capture=s;sharedFile=null
 if(!current.url||current.local)current={url:'',title:'Afterglow',pos:0,at:Date.now(),playing:false}
 tabMode()
 v.muted=true;v.srcObject=s;v.play().catch(()=>{})
 const track=s.getVideoTracks()[0];track.contentHint='motion';track.onended=endWebShare
 el('add').textContent='Stop sharing';el('add').onclick=endWebShare
 el('status').textContent='Live';el('title').textContent='Sharing '+site
 el('desc').textContent='The whole tab is visible to the room. '+(s.getAudioTracks().length?'Tab audio is on.':'No tab audio. Share again with tab audio enabled for sound.')
 broadcast({tab:true})
 for(const id of members.keys())sendTab(id)
}
const addVideo=el('add').onclick
function restorePlayer(){
 watchingTab=false;tabCall?.close();tabCall=null;v.srcObject=null;v.muted=false
 el('screen').classList.remove('streaming')
 for(const key of ['center','seek','play','add'])el(key).hidden=false
 el('add').innerHTML=icon('plus')+'Add video';el('add').onclick=addVideo
 el('sound').innerHTML=icon('volume')
 state=undefined;playing=undefined;el("add").hidden=!owner
}
function endWebShare(){
 if(!capture)return
 capture.getTracks().forEach(t=>t.stop());capture=null
 for(const call of calls.values())call.close()
 calls.clear()
 broadcast({resetTab:true});publish()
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

