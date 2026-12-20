const get=id=>document.getElementById(id)
get('launch').onclick=()=>browser.tabs.create({url:browser.runtime.getURL('room.html')})
const origins={origins:['https://*/*']}
function accessLabel(on){get('access').textContent=on?'Disable extra site access':'Enable more video sites';get('access').dataset.on=on?'yes':'no'}
browser.permissions.contains(origins).then(accessLabel)
get('access').onclick=async()=>{if(get('access').dataset.on==='yes')await browser.permissions.remove(origins);else await browser.permissions.request(origins);accessLabel(await browser.permissions.contains(origins))}
