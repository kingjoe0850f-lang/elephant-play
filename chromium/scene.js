const canvas=document.querySelector('canvas'),g=canvas.getContext('2d')
function scene(t){
 let seed=31,R=()=>((seed=seed*16807%2147483647)/2147483647),S=Math.sin
 function gradient(y,h,...colors){let a=g.createLinearGradient(0,y,0,h);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));g.fillStyle=a;g.fillRect(0,y,1280,h-y)}
 gradient(0,445,'#423678','#aa508d','#ff8567','#ffcf87')
 for(let i=0;i<130;i++){g.fillStyle='rgba(255,240,215,'+(.55+.4*S(i+t))+')';g.fillRect(R()*1280,R()*200,2,2)}
 let y=260+t*1.7
 g.shadowBlur=100;g.shadowColor='#ffb745';g.fillStyle='#fff5be';g.beginPath();g.arc(744,y,104,0,7);g.fill();g.shadowBlur=0
 for(let i=0;i<72;i++){g.fillStyle='#ffbf9944';g.fillRect((R()*1500+t*3)%1500-220,80+R()*260,20+R()*220,1+R()*4)}
 function pine(x,y,h,c){g.fillStyle=c;g.beginPath();g.moveTo(x,y-h);for(let j of [1,-1]){for(let k=1;k<=10;k++){let a=k;g.lineTo(x+j*h*a*.017,y-h+a*h*.1);g.lineTo(x+j*h*a*.008,y-h+a*h*.1)}g.lineTo(x,y);if(j===1)g.moveTo(x,y-h)}g.fill()}
 ;['#bd5475','#843e71','#4d3063','#271f47'].forEach((c,j)=>{
 let noise=0
 for(let x=0;x<1280;x+=2){
 noise=noise*.97+R()*7-3.5
 let h=365+j*32-Math.abs(x-730)*(.31-j*.033)+36*S(x/68+j*4)+noise+14*S(x/25+j)
 g.fillStyle=c;g.fillRect(x,h,2,460-h)
 if(j>1)pine(x,h+6,8+R()*j*8,c)
 }})
 gradient(445,720,'#fe9679','#963e79','#302552')
 for(let i=0;i<2400;i++){let x=R()*1280,h=R()*275;g.fillStyle=Math.abs(x-744)<R()*(115+h*.36)?'#ffed9bab':'#41295b44';g.fillRect(x+9*S(i+t*2),445+h,3+R()*45,1+R()*2)}
 for(let j=0;j<2;j++)for(let x=0;x<490;x+=3){let a=j?1280-x:x,h=510+x*.46+19*S(x/67);g.fillStyle='#14152e';g.fillRect(a,h,4,300);pine(a,h+12,(1-x/490)*(40+R()*260),'#14152e')}
 for(let i=0;i<7;i++){let x=330+t*9+i*34,h=174+Math.abs(i-3)*13+8*S(i+t);g.strokeStyle='#382047';g.lineWidth=3;g.beginPath();g.moveTo(x-11,h-5*S(t*4+i));g.lineTo(x,h+4);g.lineTo(x+11,h-5*S(t*4+i));g.stroke()}
}

