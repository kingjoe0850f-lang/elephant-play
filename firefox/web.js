let embed,hls,live=false,generation=0
function sourceInfo(raw){
 if(!raw)return {}
 const u=new URL(raw),host=u.hostname.replace(/^(www|m|music)\./,''),parts=u.pathname.split('/').filter(Boolean)
 if(['youtube.com','youtube-nocookie.com','youtu.be'].includes(host)){
 const id=host==='youtu.be'?parts[0]:parts[0]==='watch'?u.searchParams.get('v'):['shorts','live','embed'].includes(parts[0])?parts[1]:''
 if(!/^[\w-]{11}$/.test(id||''))throw Error('Paste a YouTube video link, not a channel or playlist.')
 return {type:'YouTube',id}
 }
 if(['vimeo.com','player.vimeo.com'].includes(host)){
 let id=parts.findLast(x=>/^\d+$/.test(x)),hash=u.searchParams.get('h')||parts[parts.indexOf(id)+1]
 if(!id)throw Error('Paste a Vimeo video link.')
 return {type:'Vimeo',id,hash}
 }
 if(/\.m3u8$/i.test(u.pathname))return {type:'HLS'}
 return {}
}
function problem(note){
 el('status').textContent='Unavailable';el('desc').textContent=note;toast(note)
}
function resetMedia(){
 generation++;live=false;playing=undefined
 let old=embed;embed=null;old?.player?.destroy()
 hls?.destroy();hls=null;v.pause();v.removeAttribute('src');v.load()
 el('web').replaceChildren();el('web').hidden=true;el('screen').classList.remove('online')
}

function webMedia(url){
 if(sourceInfo(url).type){problem('Choose separate movie tabs for this provider.');return}
 v.src=url
}
function applyWeb(){}
