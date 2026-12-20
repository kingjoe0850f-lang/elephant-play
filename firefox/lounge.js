const upcoming=[]
const joinButton=el('joinRoom')
joinButton.onclick=()=>modal('Join a watch room','<input id="joinLink" placeholder="Paste the full invite link" required><p>This opens the other room in a new tab.</p><p role="alert" id="joinError"></p>','Join room',()=>{
 try{window.open(joinAddress(el('joinLink').value),'_blank','noopener,noreferrer')}
 catch{el('joinError').textContent='Use a full invite link, not the short display code.';return false}
})
function queueRender(items){
 const list=el('queueList');list.replaceChildren()
 el('queueCount').textContent=items.length
 if(!items.length)node('p',list,owner?'Add a video link to watch after this one.':'The host can add videos here.')
 for(const [i,item] of items.entries()){
 const r=node('div',list,'','row item')
 node('span',r,String(i+1).padStart(2,'0'))
 node('b',r,item.title)
 if(owner){
 node('button',r,'Watch').onclick=()=>{if(watchingTab||phoneStream)return toast('Stop sharing before changing videos.');upcoming.splice(i,1);post('source',item);if(item.movie&&!paired)pairMovie();broadcast({queue:upcoming})}
 let x=node('button',r,'×');x.setAttribute('aria-label','Remove '+item.title);x.onclick=()=>{upcoming.splice(i,1);broadcast({queue:upcoming})}
 }
 }
}
el('queueAdd').hidden=!owner
el('queueAdd').onclick=()=>modal('Add to up next','<input type="url" pattern="https://.+" id="nextLink" placeholder="HTTPS video or episode link" required><input id="nextLabel" maxlength="64" placeholder="Title (optional)"><p>Everyone in the room receives the link. Only add public links.</p><p id="queueError" role="alert"></p>','Add to queue',()=>{
 const u=new URL(el('nextLink').value)
 if(u.username||u.password||u.protocol!=='https:'||upcoming.length>=20){el('queueError').textContent='Choose a public HTTPS link. Maximum 20 videos.';return false}
 upcoming.push({url:u.href,title:el('nextLabel').value.trim()||u.hostname,movie:!(/\.(mp4|webm)$/i.test(u.pathname))})
 broadcast({queue:upcoming})
})
queueRender(upcoming)
if(!owner&&!installed&&!canPair){
 el('add').hidden=true
 el('invite').hidden=true
 joinButton.hidden=true
 el('queueAdd').hidden=true
}
const updatePeople=new MutationObserver(()=>{el('present').textContent=users.length===1?'Just you':users.length+' in the room'})
updatePeople.observe(el('count'),{childList:true})
el('present').textContent=users.length<=1?'Just you':users.length+' in the room'
if(!owner&&installed)el('add').hidden=true
if(!owner&&el('roomIntro'))el('roomIntro').hidden=true
el('firstMovie').onclick=()=>el('add').click()
el('firstInvite').onclick=()=>el('invite').click()

startNetwork()
