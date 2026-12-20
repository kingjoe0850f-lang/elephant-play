const inviteKey=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i
const companionURL='https://elephant-play-seven.vercel.app/'
const packed=['chrome-extension:','moz-extension:','safari-web-extension:'].includes(location.protocol)
let installed=packed,launched=false
function joinAddress(input){
 let value=input.trim()
 if(!inviteKey.test(value)){
 const url=new URL(value)
 if(url.origin!==new URL(companionURL).origin)throw Error()
 value=url.hash.slice(1)
 }
 if(!inviteKey.test(value))throw Error()
 return (packed?location.origin+'/room.html':companionURL)+'#'+value.toLowerCase()
}
function startRoom(){
 if(launched)return
 launched=true
 document.body.classList.remove('locked')
 document.getElementById('installer').remove()
 const names=['peer.min','scene','web','phone','app','share','pair','social','lounge']
 function next(){
 if(!names.length)return
 const file=document.createElement('script')
 file.src='/'+names.shift()+'.js';file.onload=next
 file.onerror=()=>{document.querySelector('#status').textContent='Reload to reconnect'}
 document.body.append(file)
 }
 next()
}
const gate=document.querySelector('#installer')
gate.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 try{const url=joinAddress(gate.querySelector('input').value);if(location.href.split('#')[0]===url.split('#')[0]){history.replaceState(null,'',url);location.reload()}else location.assign(url)}
 catch{gate.querySelector('p[role]').textContent='Paste a full Elephant Play invitation link.'}
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==window||!e.data?.epMovie||!e.data.available)return
 installed=true;startRoom()
})
if(packed||inviteKey.test(location.hash.slice(1)))startRoom()
else{
 window.postMessage({epRoom:true,op:'detect'},location.origin)
 setTimeout(()=>{if(!launched){gate.hidden=false;document.body.classList.add('ready')}} ,450)
}
