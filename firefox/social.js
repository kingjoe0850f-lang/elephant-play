;(()=>{
let roomId,previous='',serial=0
function update(force=false){
 if(!roomId||!paired||!state?.movie)return
 const data={lines:Array.from(el('messages').querySelectorAll('.entry')).slice(-30).map(n=>[n.querySelector('b').textContent,n.querySelector('p').textContent,n.dataset.mine==='true',n.dataset.seq]),
 voice:stream?(stream.getAudioTracks()[0]?.enabled?'Mute':'Unmute'):'Join voice',
 speaker:faces.querySelector('.talk')?.title||'',status:!owner&&!link?.open?'Reconnecting':users.length+' here'}
 const key=JSON.stringify(data)
 if(!force&&key===previous)return
 previous=key
 browser.runtime.sendMessage({type:'hud',data,url:state.url}).catch(()=>{})
}
browser.tabs.getCurrent().then(t=>{roomId=t.id})
browser.runtime.onMessage.addListener(m=>{
 if(!m.orb||m.targetRoom!==roomId||!paired)return
 if(m.orb==='chat'&&m.text.trim()&&(owner||link?.open))post('chat',{text:m.text.trim()})
 if(m.orb==='mute'){
 if(stream)muteMic.click()
 else {browser.tabs.update(roomId,{active:true});el('mic').click()}
 }
 update(true)
})
setInterval(()=>update(++serial%12===0),400)
})()
