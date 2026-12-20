if(location.pathname==='/'&&!location.search&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(location.hash.slice(1))){
 browser.runtime.sendMessage({type:'invite',href:location.href}).catch(()=>{})
}
