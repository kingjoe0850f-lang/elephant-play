const listeners=new Set(),phoneCalls=new Map()
let phoneStream=null,phoneCall=null,phoneLast=0
function phoneControl(){
 const button=el('phoneShare')
 if(!button)return
 button.textContent=phoneStream?'Stop phone stream':'Share with phones'
 const note=el('movieNote')
 if(note&&phoneStream)note.textContent='Sharing the entire selected tab · '+(phoneStream.getAudioTracks().length?'Audio on':'No tab audio')+' · '+phoneCalls.size+' connected'
 else if(note&&listeners.size)note.textContent='A viewer needs the live stream. Select Share with phones and choose your paired movie tab.'
}
function stopPhones(){
 if(!phoneStream)return
 phoneStream.getTracks().forEach(t=>t.stop());phoneStream=null
 for(const call of phoneCalls.values())call.close()
 phoneCalls.clear()
 for(const id of listeners)deliver(id,{phoneEnded:true})
 phoneControl()
}
async function sharePhones(){
 if(phoneStream)return stopPhones()
 if(!owner||!paired||!navigator.mediaDevices?.getDisplayMedia)return toast('Use desktop Chrome or Edge with the movie paired.')
 const url=state.url
 try{
 const s=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser',frameRate:{ideal:30},width:{ideal:1920},height:{ideal:1080}},audio:{suppressLocalAudioPlayback:false},selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude'})
 const track=s.getVideoTracks()[0]
 if(!paired||state?.url!==url||track.getSettings().displaySurface!=='browser'){
 s.getTracks().forEach(t=>t.stop());return toast('Select the paired movie tab only.')
 }
 phoneStream=s;track.onended=stopPhones
 for(const id of listeners)sendPhone(id)
 phoneControl()
 }catch{toast('No tab shared. Select your movie tab and enable tab audio.')}
}
function sendPhone(id){
 if(!phoneStream||phoneCalls.has(id)||!connections.get(id)?.open)return
 const c=network.call(id,phoneStream,{metadata:{kind:'phone'}})
 if(!c)return
 phoneCalls.set(id,c)
 const done=()=>{if(phoneCalls.get(id)===c)phoneCalls.delete(id);phoneControl()}
 c.on('close',done);c.on('error',done);phoneControl()
}
function leavePhone(id){
 listeners.delete(id);phoneCalls.get(id)?.close();phoneCalls.delete(id);phoneControl()
}
function requestPhone(){
 if(owner||paired||!state?.movie||!link?.open)return
 phoneLast=Date.now();post('phone',{})
}
function resetPhone(){
 const old=phoneCall;phoneCall=null;old?.close()
 el('phonePlayer')?.remove();el('phoneRemote')?.remove()
 if(state?.movie&&!watchingTab&&!paired)pagePanel.hidden=false
}
function acceptPhone(call){
 if(owner||call.peer!==host||!state?.movie||paired){call.close();return}
 resetPhone();phoneCall=call
 call.on('stream',s=>{
 if(phoneCall!==call||el('phonePlayer'))return
 pagePanel.hidden=true
 const player=node('video',el('screen'),'');player.id='phonePlayer';player.playsInline=true;player.muted=true;player.srcObject=s
 player.play().catch(()=>toast('Tap the video to start.'))
 const bar=node('div',$('section'),'','phoneRemote')
 bar.id='phoneRemote';el('screen').after(bar)
 const sound=node('button',bar,'Sound on','lime')
 sound.onclick=player.onclick=()=>{player.muted=!player.muted;player.play().catch(()=>{});sound.textContent=player.muted?'Sound on':'Mute'}
 const skip=(n)=>{if(state?.movie)control(state.playing,Math.max(0,position()+n))}
 node('button',bar,'−10s').onclick=()=>skip(-10)
 const play=node('button',bar,'Play');play.id='phonePlay'
 play.onclick=()=>control(!state.playing,position())
 node('button',bar,'+10s').onclick=()=>skip(10)
 const full=node('button',bar,'');full.innerHTML=icon('full');full.setAttribute('aria-label','Fullscreen')
 full.onclick=()=>player.requestFullscreen?.()||player.webkitEnterFullscreen?.()
 el('desc').textContent='Live from the host · Playback controls affect everyone. Sound is local.'
 updatePhone()
 })
 const done=()=>{if(phoneCall===call)resetPhone()}
 call.on('close',done);call.on('error',done);call.answer()
}
function updatePhone(){
 if(el('phonePlay')&&state?.movie){
 el('phonePlay').textContent=state.playing?'Pause':'Play'
 if(recovery.hidden)el('status').textContent='Live'
 }
}
setInterval(()=>{
 updatePhone()
 if(!owner&&!paired&&state?.movie&&!phoneCall&&Date.now()-phoneLast>6000&&!pagePanel.hidden)requestPhone()
},1500)

