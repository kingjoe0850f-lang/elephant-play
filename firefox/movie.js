if(!globalThis.epMovieLoaded){globalThis.epMovieLoaded=true;(()=>{
let selected=null,revision='',remote=null,suppressUntil=0,pausedByRemote=false,reportAt=0,linked=false
function tell(op,extra={}){browser.runtime.sendMessage({type:'player',op,...extra}).catch(()=>{})}
function best(){
 return [...document.querySelectorAll('video')].filter(v=>v.readyState>=1&&v.clientWidth>120&&v.clientHeight>65&&v.duration>1&&Number.isFinite(v.duration)).sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
}
function report(ev){
 if(!linked||ev.target!==selected||!remote||selected.ended&&ev.type!=='ended')return
 const now=performance.now(),v=selected
 const expected=remote.pos+(remote.playing?(now-reportAt)*(remote.rate||1)/1000:0)
 if(ev.type==='ratechange'&&v.playbackRate===remote.rate)return
 if(ev.type!=='ratechange'&&now<suppressUntil&&v.paused===!remote.playing&&Math.abs(v.currentTime-expected)<1.2)return
 if(ev.type==='pause'&&v.seeking)return
 if(ev.type==='seeked'&&Math.abs(v.currentTime-expected)<.6)return
 if(ev.type==='play'&&remote.playing&&Math.abs(v.currentTime-expected)<1)return
 if(ev.type==='pause'&&!remote.playing&&Math.abs(v.currentTime-expected)<1)return
 const pos=v.currentTime,playing=!v.paused&&!v.ended
 if(!Number.isFinite(pos))return
 const rate=v.playbackRate;remote={pos,playing,rate};reportAt=now;suppressUntil=now+350
 tell('action',{pos,playing,rate})
}
for(const event of ['play','pause','seeked','ended','ratechange'])document.addEventListener(event,report,true)
let knownPage=''
function ready(){
 if(window===top&&knownPage!==location.href){knownPage=location.href;tell('page')}
 const v=best()
 if(v!==selected){selected=v;remote=null;revision='';linked=false}
 if(v)tell('ready',{area:v.clientWidth*v.clientHeight})
}
browser.runtime.onMessage.addListener(m=>{
 if(!m.epControl)return
 if(m.stop){linked=false;remote=null;revision='';return}
 if(!selected||!selected.isConnected||!Number.isFinite(m.pos))return
 const v=selected
 linked=true
 if(v.seeking)return
 const now=performance.now()
 if(revision===m.rev&&remote&&now-suppressUntil<300)return
 const changed=revision!==m.rev
 revision=m.rev;remote=m;reportAt=now;suppressUntil=now+500
 if(m.rate&&v.playbackRate!==m.rate)try{v.playbackRate=m.rate}catch{}
 if(Math.abs(v.currentTime-m.pos)>(changed?.4:1.4)&&m.pos<v.duration)v.currentTime=m.pos
 if(m.playing&&v.paused&&m.pos<v.duration){
 v.play().then(()=>{if(pausedByRemote)tell('playing');pausedByRemote=false}).catch(()=>{if(!pausedByRemote)tell('blocked');pausedByRemote=true})
 }else if(!m.playing&&!v.paused)v.pause()
})
ready()
setInterval(ready,1400)
document.addEventListener('loadedmetadata',()=>setTimeout(ready,200),true)

})()}

