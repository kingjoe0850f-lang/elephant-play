const $=s=>document.querySelector(s),el=id=>$('#'+id),v=$('video'),dlg=$('dialog')
const icons={link:'M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2 M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',play:'M6 4L20 12 6 20Z',pause:'M6 4H10V20H6Z M14 4H18V20H14Z',plus:'M12 4V20M4 12H20',full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Z M5 11a7 7 0 0 0 14 0M12 18V22',chat:'M21 11a9 9 0 0 1-13 8l-5 2 1-6A9 9 0 1 1 21 11Z',people:'M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M1 21a7 6 0 0 1 14 0M16 4q7 4 0 8M17 15q5 0 5 6',send:'M2 11L22 2 13 22 11 13Z M11 13L22 2',volume:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16M19 5Q26 12 19 19',mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15M16 15L22 9'}
function icon(k){return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'"><path d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon)+b.innerHTML)
el('empty').insertAdjacentHTML('afterbegin',icon('chat'))
const extension=location.protocol==='chrome-extension:'
let watchingTab=extension,tabCall
const owner=!/^[a-f0-9-]{36}$/.test(location.hash.slice(1))
let room=location.hash.slice(1)
if(!/^[a-f0-9-]{36}$/.test(room)){room=crypto.randomUUID();history.replaceState(null,'','#'+room)}
onhashchange=()=>location.reload()
let nickname=localStorage.elephantName||'Guest '+Math.ceil(Math.random()*999),uid,token,state,users=[],offset=0,timer,stream,ice,ctx,blocked=false
el('profile').textContent=nickname+' ✎'
function toast(s){el('toast').textContent=s;el('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>el('toast').hidden=true,4000)}

const events={},connections=new Map(),members=new Map(),historyLog=[]
let current={url:'',title:'Afterglow',pos:0,playing:false,at:Date.now()},sharedFile,download,link,clockOffset=0
const host='elephant-play-'+room,network=new Peer(owner?host:undefined,{secure:true})
function receive(d){
 if(d.resetTab&&!extension){restorePlayer();return}
 if(d.tab)tabMode()
 if(d.ended){v.srcObject=null;el('status').textContent='Ended';el('desc').textContent='The host ended the stream.'}
 if(watchingTab)delete d.state;if(d.ended)return
 if(d.start){
 download={id:d.start,parts:[],size:0,type:d.type};el('status').textContent='Receiving';return
 }
 if(d.chunk){
 if(download?.id!==d.id)return
 download.size+=d.chunk.byteLength
 if(download.size>268435456){download=null;return toast('File too large')}
 download.parts.push(d.chunk);return
 }
 if(d.fileId){
 if(download?.id!==d.fileId)return
 d.state.url=URL.createObjectURL(new Blob(download.parts,{type:download.type}));download=null
 }else if(d.state?.local){
 if(state?.local!==d.state.local)return
 d.state.url=state.url
 }
 if(d.state&&state?.url.startsWith('blob:')&&state.url!==d.state.url)URL.revokeObjectURL(state.url)
 if(d.pong){clockOffset=d.now-(d.pong+Date.now())/2;return}
 if(!owner&&d.uid)clockOffset=d.now-Date.now()
 events.onmessage({data:JSON.stringify({...d,now:Date.now()+clockOffset})})
}
function deliver(id,d){
 if(id===host)receive({...d,now:Date.now()})
 else {let c=connections.get(id);if(c?.open)c.send({...d,now:Date.now()})}
}
function broadcast(d){for(let id of members.keys())deliver(id,d)}
function presence(){broadcast({users:[...members.values()]})}
async function transfer(id){
 const file=sharedFile,key=current.local,c=connections.get(id)
 if(!c)return
 deliver(id,{start:key,type:file.type})
 for(let i=0;i<file.size;i+=12000){
 while(c.open&&file===sharedFile&&(c.dataChannel.bufferedAmount>512000||c.bufferSize>10))await new Promise(r=>setTimeout(r,40))
 if(!c.open||file!==sharedFile)return
 deliver(id,{chunk:await file.slice(i,i+12000).arrayBuffer(),id:key})
 }
 if(file===sharedFile)deliver(id,{fileId:key,state:{...current,url:''}})
}
function dispatch(id,{p,d}){
 const u=members.get(id)
 if(p==='hello'&&!u){
 members.set(id,{id,name:String(d.name).slice(0,24)||'Guest',mic:false})
 deliver(id,{tab:watchingTab,uid:id,history:historyLog,state:current.local?undefined:current,ice:[{urls:'stun:stun.l.google.com:19302'}]})
 presence();if(watchingTab)sendTab(id);if(current.local)transfer(id);return
 }
 if(!u||watchingTab&&['control','source'].includes(p))return
 if(p==='ping')deliver(id,{pong:d})
 if(p==='chat'&&typeof d.text==='string'){
 let msg={uid:id,name:u.name,text:d.text.slice(0,1000),time:Date.now()}
 historyLog.push(msg);if(historyLog.length>100)historyLog.shift();broadcast({msg})
 }
 if(p==='profile'){u.name=String(d.name).slice(0,24)||'Guest';u.mic=!!d.mic;presence()}
 if(p==='signal'&&members.has(d.to))deliver(d.to,{from:id,signal:d.signal})
 if(p==='control'&&Number.isFinite(d.pos)&&d.pos>=0&&(d.local||null)===(current.local||null)&& (current.local||d.url===current.url)){
 current={...current,pos:d.pos,playing:!!d.playing,at:Date.now()};publish()
 }
 if(p==='source'&&(d.url===''||/^https:\/\//i.test(d.url))){
 sharedFile=null;current={url:d.url,title:d.url?String(d.title).slice(0,100):'Afterglow',pos:0,playing:false,at:Date.now()};publish()
 }
}
function publish(){broadcast({state:current.local?{...current,url:''}:current})}
async function post(p,d,file){
 if(file){
 if(!owner||file.size>268435456||!['video/mp4','video/webm'].includes(file.type)){toast('Host only · MP4 or WebM up to 256 MB');return false}
 sharedFile=file;current={local:crypto.randomUUID(),url:URL.createObjectURL(file),title:file.name,pos:0,playing:false,at:Date.now()}
 events.onmessage({data:JSON.stringify({state:current,now:Date.now()})})
 for(let id of connections.keys())transfer(id)
 return true
 }
 if(p==='signal')d=JSON.parse(JSON.stringify(d))
 if(p==='control')d.local=state.local
 if(owner)dispatch(host,{p,d})
 else if(link?.open)link.send({p,d})
 else{toast('Waiting for the room host');return false}
 return true
}
function join(){
 if(link?.open)return
 const c=link=network.connect(host,{reliable:true})
 c.on('open',()=>{post('hello',{name:nickname});post('ping',Date.now())})
 c.on('data',receive)
 c.on('close',()=>{events.onerror();eventsUrlRefresh();setTimeout(join,3000)})
}
network.on('open',()=>{if(owner){if(!members.size)post('hello',{name:nickname})}else join()})
network.on('connection',c=>{
 if(!owner||connections.size>=11||connections.has(c.peer)){c.on('open',()=>c.close());return}
 connections.set(c.peer,c)
 c.on('data',packet=>dispatch(c.peer,packet))
 c.on('close',()=>{if(watchingTab){calls.get(c.peer)?.close();calls.delete(c.peer)}connections.delete(c.peer);members.delete(c.peer);presence()})
})
network.on('error',e=>{toast(e.type==='peer-unavailable'?'Host unavailable. Ask for a fresh invite.':'Connection failed. Try a different network.');if(!uid)events.onerror()})
network.on('disconnected',()=>setTimeout(()=>{if(network.disconnected&&!network.destroyed)network.reconnect()},2500))
setInterval(()=>{if(owner&&uid&&!watchingTab)publish();else if(link?.open)post('ping',Date.now())},5000)

events.onerror=()=>el('status').textContent='Offline'
events.onmessage=e=>{
 let d=JSON.parse(e.data)
 el('status').textContent=watchingTab?(v.srcObject?'Live':'Connecting'):el('add').disabled?'Uploading':'In sync'
 if(d.uid){eventsUrlRefresh();uid=d.uid;token=d.token;ice=d.ice;el('messages').querySelectorAll('.entry').forEach(n=>n.remove());el('empty').hidden=false;d.history.forEach(m=>message(m,true));if(stream){meter(uid,stream);profile()}}
 if(d.users){users=d.users;roster()}
 if(d.msg)message(d.msg)
 if(d.state){offset=d.now-Date.now();sync(d.state)}
 if(d.signal)signal(d.from,d.signal).catch(()=>toast('Voice connection failed'))
}
function duration(){return embed?embed.length||Infinity:live?Infinity:state?.url?v.duration:60}
function position(){return Math.min(duration()||Infinity,state.pos+(state.playing?Math.max(0,Date.now()+offset-state.at)/1000:0))}
function control(playing,pos){if(state)post('control',{playing,pos,url:state.url})}
function sync(s){
 const changed=state?.url!==s.url;state=s
 if(changed){
 resetMedia();blocked=false;v.hidden=!s.url;canvas.hidden=!!s.url;el('sound').hidden=!s.url
 if(s.url)webMedia(s.url)
 el('title').textContent=s.title;el('desc').textContent=s.url?'Shared video · Everyone can control playback':'Elephant Play original · Animated short'
 }
 if(embed){applyWeb();return}
 if(!s.url||!v.readyState)return
 const t=position()
 if(!live&&v.duration!==Infinity&&Math.abs(v.currentTime-t)>(s.playing?.55:.05))v.currentTime=t
 if(s.playing&&(!Number.isFinite(v.duration)||t<v.duration)){if(v.paused)v.play().then(()=>blocked=false).catch(()=>blocked=true)}
 else{v.pause();blocked=false}
}
v.onloadedmetadata=()=>{if(state&&!watchingTab)sync(state)}
v.onerror=()=>{if(state?.url&&!embed)problem('Cannot play this page. Try a YouTube, Vimeo, HLS or direct video link.')}
function toggle(){if(watchingTab){if(!owner){v.muted=!v.muted;v.play().catch(()=>{});el('sound').innerHTML=icon(v.muted?'mute':'volume')}return}if(!state)return
 if(embed){if(!embed.ready)return toast('Waiting for the player…');if(blocked&&state.playing){blocked=false;applyWeb();return}let t=position(),end=t>=duration();control(!state.playing||end,end?0:t);return}
 if(blocked&&state.playing){v.play().then(()=>{blocked=false;sync(state)}).catch(()=>toast('Playback unavailable'));return}
 let t=position(),end=t>=duration()
 if(state.url&&(!state.playing||end))v.play().catch(()=>{})
 control(!state.playing||end,end?0:t)
}
for(const b of [v,canvas,el('center'),el('play')])b.onclick=toggle
el('seek').onchange=e=>{if(Number.isFinite(duration()))control(state.playing,e.target.value*duration()/1000)}
el('sound').onclick=()=>{v.muted=!v.muted;el('sound').innerHTML=icon(v.muted?'mute':'volume')}
el('sound').innerHTML=icon('volume')
el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():el('screen').requestFullscreen?.()||v.webkitEnterFullscreen?.()
document.onkeydown=e=>{if(e.code==='Space'&&!dlg.open&&!['INPUT','BUTTON'].includes(e.target.tagName)){e.preventDefault();toggle()}}
function clock(t){return Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'–:––'}
let last,playing
setInterval(()=>{
 if(watchingTab){el('time').textContent=v.videoWidth?'LIVE · '+v.videoWidth+' × '+v.videoHeight:'Connecting…';return}
 if(!state)return
 let t=position(),d=duration(),on=state.playing&&t<d&&!blocked
 if(!state.url&&last!==t)scene(t)
 last=state.url?null:t
 if(playing!==on){playing=on;el('center').hidden=on||!!embed;el('center').innerHTML=icon('play');el('play').innerHTML=icon(on?'pause':'play')}
 el('seek').disabled=!Number.isFinite(d);el('time').textContent=live?'LIVE':clock(t)+' / '+clock(d)
 if(!el('seek').matches(':active'))el('seek').value=t/d*1000||0
},50)
function modal(title,html,label,fn){
 $('dialog h2').textContent=title;el('fields').innerHTML=html;el('save').textContent=label;dlg.showModal()
 el('modal').onsubmit=e=>{e.preventDefault();if(fn()!==false)dlg.close()}
}
el('close').onclick=()=>dlg.close()
el('profile').onclick=()=>{
 modal('Your display name','<input id="nick" required maxlength="24" aria-label="Display name">','Save name',()=>{
 nickname=el('nick').value.trim()||nickname;localStorage.elephantName=nickname;el('profile').textContent=nickname+' ✎';profile()})
 el('nick').value=nickname;el('nick').select()
}
el('invite').onclick=()=>{
 modal('Invite friends','<input id="url" readonly><p>Keep the host tab open. Anyone with this link can watch, chat and control playback.</p>'+(location.hostname==='localhost'||location.hostname==='127.0.0.1'?'<p>This room is local. Use an HTTPS host to invite remote friends.</p>':''),'Copy link',()=>navigator.clipboard.writeText(el('url').value).then(()=>toast('Room link copied')).catch(()=>toast('Copy the link from your address bar')))
 el('url').value=extension?'https://elephant-play-seven.vercel.app/#'+room:location.href;el('url').select()
}
el('add').onclick=()=>{
 modal('Watch together','<input id="url" type="url" pattern="https://.+" required placeholder="Paste a video or episode page URL"><p>YouTube, Vimeo, HLS, MP4 and WebM play directly. For other sites, open the page and share its tab with the room.</p><button type="button" id="upload">Choose a file · up to 256 MB</button><input hidden type="file" accept="video/mp4,video/webm" id="file"><p>Everyone in the room receives a copy directly from you. Keep this tab open.</p><button type="button" id="demo">Play Afterglow demo</button>','Load video',()=>{
 let url=el('url').value.trim();try{let info=sourceInfo(url);if(!info.type&&!/\.(mp4|webm|m4v|ogv|mov)$/i.test(new URL(url).pathname)&&!el('forceDirect')?.checked){pageShare(url);return false}post('source',{url,title:info.type?info.type+(info.type==='HLS'?' stream':' video'):new URL(url).pathname.split('/').pop()||'Shared video'})}catch(err){toast(err.message)}})
 el('url').oninput=()=>{try{const u=new URL(el('url').value);el('save').textContent=!sourceInfo(u.href).type&&!/\.(mp4|webm|m4v|ogv|mov)$/i.test(u.pathname)?'Open watch page ↗':'Load video'}catch{el('save').textContent='Load video'}}
 el('demo').onclick=()=>{post('source',{url:''});dlg.close()}
 el('upload').hidden=!owner;el('upload').nextElementSibling.nextElementSibling.hidden=!owner;el('upload').onclick=()=>el('file').click()
 el('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;dlg.close();toast('Sharing '+f.name);el('add').disabled=true;el('status').textContent='Uploading';if(await post('upload',{},f))toast('Video shared');el('add').disabled=false;el('status').textContent='In sync'}
}
function node(tag,parent,text,cls){let n=document.createElement(tag);n.textContent=text;n.className=cls||'';parent.append(n);return n}
const faces=node('div',$('.voice'),'','faces'),reactions=node('div', $('section'),'','reactions')
el('mic').before(faces);el('title').before(reactions)
for(let emoji of ['❤️','😂','👏','🔥','😮']){
 let b=node('button',reactions,emoji);b.onclick=()=>post('chat',{text:emoji})
}
function message(m,old){
 let list=el('messages');el('empty').hidden=true
 let n=node('div',list,'','entry');node('b',n,m.name);node('span',n,new Date(m.time).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}));node('p',n,m.text)
 if(list.children.length>101)list.children[1].remove()
 list.scrollTop=list.scrollHeight
 if(!old&&Array.from(reactions.children).some(b=>b.textContent===m.text)){
 let balloon=node('div',el('screen'),m.text,'float');balloon.style.left=(15+Math.random()*65)+'%';node('small',balloon,m.name);setTimeout(()=>balloon.remove(),3000)
 }
 if(list.hidden)el('chatTab').classList.add('unread')
}
el('chat').onsubmit=e=>{e.preventDefault();let text=el('message').value.trim();if(text){post('chat',{text});el('message').value=''}}
for(let people of [true,false])el(people?'peopleTab':'chatTab').onclick=()=>{
 el('messages').hidden=el('chat').hidden=people;el('people').hidden=!people
 el('peopleTab').classList.toggle('active',people);el('chatTab').classList.toggle('active',!people)
 if(!people){el('chatTab').classList.remove('unread');el('messages').scrollTop=1e8}
}
const peers=new Map(),meters=new Map()
function eventsUrlRefresh(){for(const p of peers.values()){p.pc.close();p.audio.remove()}peers.clear();meters.clear()}
function profile(){post('profile',{name:nickname,mic:!!stream})}
function meter(id,s){
 if(!ctx)return
 const a=ctx.createAnalyser();a.fftSize=256;ctx.createMediaStreamSource(s).connect(a);meters.set(id,a)
}
setInterval(()=>{let data=new Uint8Array(128)
 for(let f of faces.children){let a=meters.get(f.dataset.id);if(a)a.getByteFrequencyData(data);f.classList.toggle('talk',!!a&&data.some(x=>x>100))}
},120)
function roster(){
 el('count').textContent=users.length;faces.replaceChildren();el('people').replaceChildren()
 for(let u of users){
 let f=node('span',faces,Array.from(u.name)[0].toUpperCase(),'avatar');f.title=u.name;f.dataset.id=u.id;f.style.background=['#caf97d','#fcb28b','#c8acff','#7fdfd9'][parseInt(u.id[0],16)%4]
 let n=node('div',el('people'),'','entry row');n.append(f.cloneNode(true));node('b',n,u.name+(u.id===uid?' (you)':''));node('span',n,u.mic?'In voice':'Watching')
 }
 const active=users.filter(u=>u.mic)
 el('voiceInfo').textContent=stream?active.length+' in voice · Mic on':'Your mic is off'
 el('muteMic').hidden=!stream;el('mic').innerHTML=icon('mic')+(stream?'Leave voice':'Join voice')
 for(const [id,p] of peers)if(!stream||!active.some(u=>u.id===id)){p.pc.close();p.audio.remove();meters.delete(id);peers.delete(id)}
 if(stream&&active.some(u=>u.id===uid))for(let u of active)if(uid<u.id&&!peers.has(u.id))offer(u.id).catch(()=>toast('Could not connect voice'))
}
el('mic').onclick=async()=>{
 if(stream){el('muteMic').textContent='Mute';stream.getTracks().forEach(t=>t.stop());stream=null;meters.clear();ctx?.close();ctx=null}
 else try{
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
 ctx=new AudioContext();await ctx.resume();meter(uid,stream)
 stream.getAudioTracks()[0].onended=()=>{if(stream)el('mic').click()}
 }catch{stream?.getTracks().forEach(t=>t.stop());stream=null;return toast('Voice needs HTTPS or localhost and microphone permission.')}
 profile();roster()
}
function peer(to){
 let pc=new RTCPeerConnection({iceServers:ice}),audio=new Audio(),p={pc,audio,queue:[]};peers.set(to,p)
 stream.getTracks().forEach(t=>pc.addTrack(t,stream))
 pc.onicecandidate=e=>{if(e.candidate)post('signal',{to,signal:{candidate:e.candidate}})}
 pc.ontrack=e=>{audio.srcObject=e.streams[0];meter(to,audio.srcObject);audio.play().catch(()=>{toast('Tap to hear voice');document.addEventListener('click',()=>audio.play(),{once:true})})}
 pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')toast('Voice failed. A TURN relay may be needed.')}
 return p
}
async function offer(to){let {pc}=peer(to);await pc.setLocalDescription(await pc.createOffer());post('signal',{to,signal:{desc:pc.localDescription}})}
async function signal(to,s){
 if(!stream||!users.some(u=>u.id===to&&u.mic))return
 let {pc,queue}=peers.get(to)||peer(to)
 if(s.candidate){if(pc.remoteDescription)await pc.addIceCandidate(s.candidate);else queue.push(s.candidate);return}
 await pc.setRemoteDescription(s.desc)
 for(let c of queue.splice(0))await pc.addIceCandidate(c)
 if(s.desc.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());post('signal',{to,signal:{desc:pc.localDescription}})}
}

const muteMic=node('button',$('.voice'),'Mute')
muteMic.id='muteMic';muteMic.hidden=true
muteMic.onclick=()=>{
 let track=stream.getAudioTracks()[0];track.enabled=!track.enabled
 muteMic.textContent=track.enabled?'Mute':'Unmute'
 el('voiceInfo').textContent=track.enabled?'Mic on':'Mic muted'
}




function tabMode(){
 if(!watchingTab){resetMedia();state=undefined}
 watchingTab=true
 for(const key of ['center','seek','play'])el(key).hidden=true
 el('add').hidden=!owner;el('sound').hidden=owner
 canvas.hidden=true;v.hidden=false
 el('screen').classList.add('streaming')
 if(!owner){
 el('title').textContent='Live from your friend'
 el('desc').textContent='Tap the video for sound. Playback follows the host’s tab.'
 }
}
if(extension)tabMode()
network.on('call',call=>{
 if(owner||call.peer!==host||call.metadata?.kind!=='tab'){call.close();return}
 tabCall?.close();tabCall=call;tabMode()
 call.on('stream',async s=>{
 if(v.srcObject===s)return
 v.srcObject=s;v.muted=false
 for(const r of call.peerConnection.getReceivers())try{if('jitterBufferTarget' in r)r.jitterBufferTarget=30}catch{}
 try{await v.play()}catch{v.muted=true;await v.play();toast('Tap video for sound')}
 el('sound').innerHTML=icon(v.muted?'mute':'volume')
 el('status').textContent='Live'
 })
 call.on('close',()=>{if(tabCall===call&&watchingTab){v.srcObject=null;el('status').textContent='Ended'}})
 call.answer()
})
const original=new URL(location.href).searchParams.get('watch')
if(owner&&!extension&&original){
 history.replaceState(null,'','/#'+room)
 if(/^https:\/\//i.test(original)){
 try{const info=sourceInfo(original)
 if(info.type||/\.(mp4|webm)$/i.test(new URL(original).pathname)){
 network.on('open',()=>post('source',{url:original,title:(info.type||'Shared')+' video'}))
 }else toast('Use a direct video link or share the tab.')
 }catch(e){toast(e.message)}
 }
}

