let canPair=installed,paired=false,connectingMovie=false
const sendMovie=(op,data={})=>window.postMessage({epRoom:true,op,...data},location.origin)
function tellMovie(){
 if(!paired||!state?.movie||watchingTab)return
 sendMovie('update',{url:state.url,pos:position(),playing:state.playing,rate:state.rate||1,rev:state.rev})
}
function detachMovie(){
 stopPhones();if(paired||connectingMovie)sendMovie('unpair')
 paired=false;connectingMovie=false
}
function pairMovie(){
 if(!canPair){toast('Install Elephant Play on both browsers and refresh the room.');return}
 if(!state?.movie)return
 connectingMovie=true
 sendMovie('pair',{url:state.url})
}
let autoJoined=false
function moviePanel(url){
 if(!owner&&!autoJoined&&!paired&&!connectingMovie&&canPair&&/^https:\/\/(www\.)?miruro\.to\/watch\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)?(?:\?(?:ep|audio|server)=[a-z0-9_.-]+(?:&(?:ep|audio|server)=[a-z0-9_.-]+)*)?$/i.test(url)){
 autoJoined=true;pairMovie()
 }
 const u=new URL(url)
 resetMedia();canvas.hidden=v.hidden=el('center').hidden=el('controls').hidden=true
 pagePanel.replaceChildren();pagePanel.hidden=false
 el('title').textContent=u.hostname+(u.searchParams.has('ep')?' · Episode '+u.searchParams.get('ep').slice(0,10):'')
 el('desc').textContent='Keep this room open for voice and chat. Use your movie tab to play, pause, seek or change speed.'
 node('small',pagePanel,u.hostname)
 node('h2',pagePanel,paired?'Movie tab paired':'Watch in separate tabs')
 const note=node('p',pagePanel,paired?'Connecting to the video…':canPair?'Pair to follow playback and supported episode links on this site. Each viewer needs their own access.':'Install Elephant Play on both browsers, then refresh. Enable more video sites in the extension for other players.')
 note.id='movieNote'
 const row=node('div',pagePanel,'','row')
 if(paired){
 if(owner){
 const share=node('button',row,'Share with phones','lime')
 share.id='phoneShare';share.onclick=sharePhones
 el('desc').textContent='Choose your paired movie tab and enable tab audio. Its entire picture and sound, including navigation, will be visible to room viewers.'
 phoneControl()
 }
 node('button',row,'Show movie tab','lime').onclick=()=>sendMovie('focus',{url})
 node('button',row,'Unpair').onclick=()=>{detachMovie();moviePanel(url)}
 }else{
 if(canPair)node('button',row,'Pair movie tab','lime').onclick=pairMovie
 else if(!owner){
 note.textContent='Your host needs to click Share with phones in the desktop room. Keep this page open.'
 el('desc').textContent='Waiting for the live stream. You can keep chatting here.'
 node('button',row,'Request stream','lime').onclick=()=>{requestPhone();toast('Request sent to the host.')}
 requestPhone()
 }else node('button',row,'Browser setup','lime').onclick=()=>window.open('/setup.html','_blank','noopener,noreferrer')
 node('button',row,'Open separately ↗').onclick=()=>window.open(url,'_blank','noopener,noreferrer')
 }
}
window.addEventListener('message',e=>{
 if(e.source!==window||e.origin!==location.origin||!e.data?.epMovie)return
 const m=e.data
 if(m.available)canPair=true
 if(m.unpaired){stopPhones();paired=false;connectingMovie=false}
 if(m.paired){paired=true;connectingMovie=false}
 if(!state?.movie){if(m.paired)detachMovie();return}
 if(m.available||m.paired||m.unpaired){moviePanel(state.url);tellMovie()}
 if(m.status)connectingMovie=false
 if(m.status&&el('movieNote'))el('movieNote').textContent=m.status
 if(!paired)return
 if(m.action&&m.url===state.url)post('control',{url:state.url,pos:m.pos,playing:m.playing,rate:m.rate})
 if(m.navigate&&new URL(m.navigate).origin===new URL(state.url).origin)post('source',{url:m.navigate,title:new URL(m.navigate).hostname,movie:true})
})
sendMovie('detect')
setInterval(tellMovie,2000)
