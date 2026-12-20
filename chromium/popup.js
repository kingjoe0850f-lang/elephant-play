const get=id=>document.getElementById(id)
async function init(){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 const session=await chrome.runtime.sendMessage({type:'status'})
 if(session?.room){
 get('running').hidden=false;get('start').hidden=true
 get('open').onclick=async()=>{const t=await chrome.tabs.update(session.room,{active:true});await chrome.windows.update(t.windowId,{focused:true});window.close()}
 get('stop').onclick=async()=>{await chrome.tabs.remove(session.room);window.close()};return
 }
 const url=new URL(tab.url)
 if(!['http:','https:'].includes(url.protocol))throw Error('Open a video website first.')
 get('site').textContent=url.hostname
 function start(direct){
 get('share').disabled=true
 chrome.runtime.sendMessage({type:'start',tab:tab.id,quality:get('quality').value,direct:direct?tab.url:null}).then(r=>{if(r?.error)show(r.error);else window.close()})
 }
 get('share').onclick=()=>start(false)
 if(/(^|\.)(youtube\.com|youtu\.be|vimeo\.com)$/.test(url.hostname)||/\.(mp4|webm|m3u8)$/i.test(url.pathname)){
 get('direct').hidden=false;get('direct').onclick=()=>start(true)
 }
}
function show(s){get('start').hidden=true;get('error').hidden=false;get('error').textContent=s}
init().catch(e=>show(e.message))

get('launch').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('room.html')})
const origins={origins:['https://*/*']}
function accessLabel(on){get('access').textContent=on?'Disable extra site access':'Enable more video sites';get('access').dataset.on=on?'yes':'no'}
chrome.permissions.contains(origins).then(accessLabel)
get('access').onclick=async()=>{if(get('access').dataset.on==='yes')await chrome.permissions.remove(origins);else await chrome.permissions.request(origins);accessLabel(await chrome.permissions.contains(origins))}
