;(()=>{
if(top!==self||globalThis.elephantOrb)return
globalThis.elephantOrb=true
let host,root,last,unread=0,idle,timeout,open=false,online=false
const send=(op,text)=>browser.runtime.sendMessage({type:'orb',op,text}).catch(()=>{})
const get=id=>root.getElementById(id)
function wake(){
 host.style.opacity='1';get('orb').classList.remove('idle')
 clearTimeout(idle)
 idle=setTimeout(()=>{if(!open&&host){host.style.opacity='.52';get('orb').classList.add('idle');get('peek').hidden=true}},4300)
}
function toggle(value){
 open=value;get('panel').hidden=!value;get('peek').hidden=true
 get('orb').setAttribute('aria-expanded',value)
 if(value){unread=0;get('badge').hidden=true;get('log').scrollTop=1e6;get('draft').focus()}
 wake()
}
function place(){
 if(host)(document.fullscreenElement||document.documentElement).append(host)
}
function mount(){
 host=document.createElement('div')
 host.setAttribute('aria-label','Elephant Play chat')
 host.style.cssText='all:initial;position:fixed;top:6vh;right:3vw;z-index:2147483647;transition:opacity .6s'
 root=host.attachShadow({mode:'closed'})
 root.innerHTML=`<style>
 *{box-sizing:border-box;font:14px/1.4 system-ui,sans-serif;color:#f7f8fb}
 [hidden]{display:none!important}
 button,input{border:0;background:#ffffff12;border-radius:18px;padding:8px 12px}
 button{cursor:pointer;font-weight:600}button:hover{background:#ffffff30}
 :focus-visible{outline:2px solid #cafa79}
 #orb{border-radius:50%;width:53px;height:53px;background:#191b23df;backdrop-filter:blur(18px);border:2px solid #ccff82;box-shadow:0 5px 24px #0006;transition:filter .5s;display:grid;place-items:center}
 #orb.idle{filter:blur(1.4px)}
 #badge{position:absolute;top:-4px;right:-4px;background:#cdff85;color:#171921;padding:1px 6px;border-radius:15px;font-size:12px}
 #peek,#panel{position:absolute;background:#14151cf2;backdrop-filter:blur(22px);border:1px solid #ffffff25;box-shadow:0 14px 40px #0006;border-radius:23px;padding:14px}
 #peek{top:0;right:62px;max-width:65vw;width:max-content;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
 #panel{right:0;top:62px;width:min(336px,94vw);max-height:calc(90vh - 65px);display:flex;flex-direction:column;gap:10px;overflow:auto}
 header,form,footer{display:flex;align-items:center;gap:6px}header{justify-content:space-between}
 strong,b,#voice{color:#cdff85;font-weight:650}#status{font-size:12px;color:#c0c2cf}
 #log{height: min(34vh,280px);overflow:auto;overscroll-behavior:contain;min-height:60px;scrollbar-width:thin}
 p{margin:4px 0;padding:8px 11px;background:#ffffff0c;border-radius:14px;overflow-wrap:anywhere;white-space:pre-wrap}
 p.mine{background:#caf97d18;margin-left:20px}
 b{display:block;font-size:12px}input{min-width:0;flex:1}form button{background:#cafa79;color:#17171d}form button:hover{background:white}
 </style>
 <button id="orb" aria-label="Toggle room chat"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#cdff85" stroke-width="1.8"><path d="M6 18l-3 3 1-6a9 9 0 1 1 4 4Z"/><path d="M7 10h10M7 14h6"/></svg><span id="badge" hidden></span></button>
 <div id="peek" hidden></div><section id="panel" hidden>
 <header><strong>Elephant Play</strong><span id="status"></span><button id="close" aria-label="Close">×</button></header>
 <div id="log" role="log"></div>
 <footer><button id="voice"></button><button id="room">Room</button><button>❤️</button><button>😂</button></footer>
 <form><input id="draft" placeholder="Message the room" aria-label="Message" autocomplete="off" maxlength="1000"><button>Send</button></form></section>`
 place()
 host.onmouseenter=wake
 get('orb').onclick=()=>toggle(!open)
 get('close').onclick=()=>toggle(false)
 get('voice').onclick=()=>send('mute')
 get('room').onclick=()=>send('room')
 root.querySelectorAll('footer button:not([id])').forEach(b=>b.onclick=()=>online&&send('chat',b.textContent))
 root.querySelector('form').onsubmit=e=>{e.preventDefault();const d=get('draft');if(online&&d.value.trim()){send('chat',d.value);d.value=''}}
 for(const key of ['keydown','keyup','keypress','click','pointerdown'])root.addEventListener(key,e=>{e.stopPropagation();if(e.key==='Escape')toggle(false)})
 wake()
}
function stop(){host?.remove();host=root=last=null;unread=0;open=false;clearTimeout(idle);clearTimeout(timeout)}
document.addEventListener('fullscreenchange',place)
document.addEventListener('pointerdown',e=>{if(open&&e.target!==host)toggle(false)},true)
browser.runtime.onMessage.addListener(m=>{
 if(m.epControl&&m.stop)return stop()
 if(!m.hud||m.url!==location.href)return
 if(!host)mount()
 clearTimeout(timeout);timeout=setTimeout(stop,30000)
 const {lines,voice,status,speaker}=m.hud
 online=status!=='Reconnecting'
 get('status').textContent=online&&speaker?speaker+' speaking':status
 get('voice').textContent=voice
 const key=JSON.stringify(lines)
 if(last===key)return
 const log=get('log'),follow=log.scrollHeight-log.scrollTop-log.clientHeight<40
 log.replaceChildren()
 if(!lines.length)log.textContent='Say hello to the room.'
 for(const [name,text,mine] of lines){
 const p=document.createElement('p'),b=document.createElement('b')
 b.textContent=mine?'You':name;p.append(b,text);if(mine)p.className='mine';log.append(p)
 }
 if(follow||lines.at(-1)?.[2])log.scrollTop=1e6
 if(last&&!open){
 const fresh=lines.filter(x=>!x[2]&&x[3]&&+x[3]>+(JSON.parse(last).at(-1)?.[3]||0))
 if(fresh.length){
 unread+=fresh.length;get('badge').hidden=false;get('badge').textContent=unread
 get('peek').textContent=fresh.at(-1).slice(0,2).join(' · ');get('peek').hidden=false;wake()
 }
 }
 last=key
})
send('refresh')
})()
