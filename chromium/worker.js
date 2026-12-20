const read=async()=> (await chrome.storage.session.get('session')).session
async function clear(){
 await chrome.storage.session.remove('session')
 await chrome.action.setBadgeText({text:''})
}
async function handle(m,sender){
 const session=await read()
 if(m.type==='status')return session||{}
 if(m.type==='start'&&!session){
 if(m.direct){
 await chrome.tabs.create({url:'https://elephant-play-seven.vercel.app/?watch='+encodeURIComponent(m.direct)})
 return {}
 }
 const t=await chrome.tabs.create({url:'about:blank',active:false})
 await chrome.storage.session.set({session:{room:t.id,tab:m.tab,quality:m.quality}})
 await chrome.tabs.update(t.id,{url:chrome.runtime.getURL('index.html'),active:true})
 return {}
 }
 if(m.type==='capture'&&session&&sender.tab?.id===session.room){
 const id=await chrome.tabCapture.getMediaStreamId({targetTabId:session.tab,consumerTabId:session.room})
 return {id,quality:session.quality,tab:session.tab}
 }
 if(m.type==='live'&&session&&sender.tab?.id===session.room){
 await chrome.action.setBadgeBackgroundColor({color:'#c03453'})
 await chrome.action.setBadgeText({text:'LIVE'})
 }
 if(m.type==='end'&&session&&sender.tab?.id===session.room)await clear()
 return {}
}
chrome.runtime.onMessage.addListener((m,s,r)=>{if(["movie","player","invite","hud","orb"].includes(m.type))return;handle(m,s).then(r,e=>r({error:e.message}));return true})
chrome.tabs.onRemoved.addListener(async id=>{const s=await read();if(s?.room===id)await clear()})
const companion='https://elephant-play-seven.vercel.app'
function episode(input){
 try{const u=new URL(input)
 if(u.protocol!=='https:'||u.origin===companion||u.username||u.password||u.port)return ''
 return u.href
 }catch{return ''}
}
const pairs=new Map()
const loaded=chrome.storage.session.get('pairs').then(x=>{for(const p of x.pairs||[])pairs.set(p.room,p)})
function persist(){return chrome.storage.session.set({pairs:[...pairs.values()]})}
function notifyRoom(p,data){
 chrome.runtime.sendMessage({epMovie:true,...data,targetRoom:p.room}).catch(()=>{})
chrome.tabs.sendMessage(p.room,{epMovie:true,...data}).catch(()=>{})}
function follows(a,b){
 const u=new URL(a),v=new URL(b)
 if(u.origin!==v.origin)return false
 const watch=/^\/(watch|episode|video|videos|play|player|title|movie|movies|anime|stream)(\/|$)/i
 return watch.test(u.pathname)&&watch.test(v.pathname)&&!/[?&](token|auth|session|code|key|email|password)=/i.test(b)
}
async function inject(p){
 if(!await chrome.permissions.contains({origins:['https://*/*']}))return
 await chrome.scripting.executeScript({target:{tabId:p.movie,allFrames:true},files:['orb.js','movie.js']}).catch(()=>{})
}
function push(p){
 if(!p.frame&&p.frame!==0||!p.state)return
 const s=p.state
 chrome.tabs.sendMessage(p.movie,{epControl:true,...s,pos:s.pos+(s.playing?(Date.now()-s.when)*s.rate/1000:0)},{frameId:p.frame}).catch(()=>{})
}
async function removePair(p){
 if(!p)return
 pairs.delete(p.room)
 chrome.tabs.sendMessage(p.movie,{epControl:true,stop:true}).catch(()=>{})
 notifyRoom(p,{unpaired:true})
 await persist()
}
async function routeMovie(m,s){
 await loaded
 let id=s.tab?.id
 if(!id)return
 if(m.type==='movie'&&(s.origin===companion||s.url?.startsWith(chrome.runtime.getURL('room.html')))&&s.frameId===0){
 let p=pairs.get(id)
 if(m.op==='detect')return {available:true,paired:p?.url}
 if(m.op==='unpair'){await removePair(p);return {unpaired:true}}
 const url=episode(m.url)
 if(!url)return
 if(m.op==='pair'){
 if(p)await removePair(p)
 if(!['miruro.to','www.miruro.to'].includes(new URL(url).hostname)&&!await chrome.permissions.contains({origins:['https://*/*']}))return {status:'Click the Elephant Play extension and choose Enable more video sites. Then pair again.'}
 const tab=await chrome.tabs.create({url,active:true})
 p={room:id,movie:tab.id,url}
 pairs.set(id,p);await persist()
 return {paired:url,status:'Waiting for the player. Press play once if prompted.'}
 }
 if(!p)return
 if(m.op==='focus'){await chrome.tabs.update(p.movie,{active:true});return}
 if(m.op!=='update'||!Number.isFinite(m.pos)||m.pos<0)return
 if(url!==p.url){
 if(!follows(p.url,url)){await removePair(p);return {unpaired:true}}
 if(p.pending&&Date.now()-p.pending<3000)return
 p.url=url;p.frame=null;p.state=null
 await persist()
 await chrome.tabs.update(p.movie,{url})
 }
 p.pending=0
 p.state={pos:m.pos,playing:!!m.playing,when:Date.now(),rate:Math.min(4,Math.max(.25,Number(m.rate)||1)),rev:m.rev}
 push(p)
 if(p.lastRev!==m.rev){p.lastRev=m.rev;await persist()}
 return
 }
 if(m.type==='player'){
 const p=[...pairs.values()].find(x=>x.movie===id)
 if(!p)return
 if(m.op==='page'&&s.frameId===0){
 const url=episode(s.url)
 if(url===p.url)return
 if(!url||!follows(p.url,url)){await removePair(p);return}
 p.url=url;p.pending=Date.now();p.frame=null;p.state=null
 notifyRoom(p,{navigate:url});await persist();return
 }
 if(s.tab.url&&s.tab.url!==p.url)return
 if(m.op==='ready'){
 if(p.frame!=null&&p.frame!==s.frameId&&Date.now()-p.seen<4000&&p.area>=m.area)return
 p.seen=Date.now();p.area=m.area
 if(p.frame!==s.frameId){p.frame=s.frameId;p.blocked=false;await persist();notifyRoom(p,{status:'Movie connected · Both viewers can control playback.'})}
 push(p)
 }else if(p.frame===s.frameId){
 if(m.op==='action'&&Number.isFinite(m.pos)&&m.pos>=0){
 p.blocked=false;p.state=null
 notifyRoom(p,{action:true,url:p.url,pos:m.pos,playing:!!m.playing,rate:m.rate})
 }else if(m.op==='blocked')notifyRoom(p,{status:'Click play in the movie tab to allow playback.'})
 else if(m.op==='playing')notifyRoom(p,{status:'Movie connected · Playback synced.'})
 }
 }
}
chrome.runtime.onMessage.addListener((m,s,r)=>{
 if(!['movie','player'].includes(m.type))return
 routeMovie(m,s).then(x=>r(x||null),()=>r({status:'Unable to connect this tab. Try pairing again.'}))
 return true
})
chrome.tabs.onRemoved.addListener(async id=>{await loaded;for(const p of pairs.values())if(id===p.room||id===p.movie)await removePair(p)})
chrome.tabs.onUpdated.addListener(async(id,change)=>{
 if(!change.url&&change.status!=='complete')return
 await loaded
 const p=[...pairs.values()].find(x=>x.movie===id)
 if(!p)return
 if(change.status==='complete')await inject(p)
 if(!change.url||change.url===p.url)return
 const url=episode(change.url)
 if(!url||!follows(p.url,url)){await removePair(p);return}
 p.url=url;p.pending=Date.now();p.frame=null;p.state=null
 notifyRoom(p,{navigate:url});await persist()
})


chrome.runtime.onMessage.addListener((m,s)=>{
 if(s.frameId!==0||!s.tab)return
 if(m.type==='invite'&&s.url===m.href&&s.url.startsWith(companion+'/#')&&/^#[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(new URL(s.url).hash)){
 chrome.tabs.update(s.tab.id,{url:chrome.runtime.getURL('room.html')+new URL(s.url).hash})
 }
 if(m.type==='hud'||m.type==='orb')loaded.then(()=>{
 const id=s.tab.id
 if(m.type==='hud'){
 const p=pairs.get(id)
 if(p&&s.url.startsWith(chrome.runtime.getURL('room.html'))&&p.url===m.url)
 chrome.tabs.sendMessage(p.movie,{hud:m.data,url:p.url},{frameId:0}).catch(()=>{})
 return
 }
 const p=[...pairs.values()].find(x=>x.movie===id&&x.url===s.url)
 if(!p)return
 if(m.op==='room')chrome.tabs.update(p.room,{active:true})
 if(['chat','mute','refresh'].includes(m.op))chrome.runtime.sendMessage({orb:m.op,targetRoom:p.room,text:String(m.text||'').slice(0,1000)}).catch(()=>{})
 })
})
