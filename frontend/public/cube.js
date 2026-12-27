
(()=>{const c=document.getElementById('bg'),g=c.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W,H,mx=0,my=0,sx=0,sy=0;
const V=[];for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])V.push([x,y,z]);
const F=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],E=[];
V.forEach((a,i)=>V.forEach((b,j)=>{if(j>i&&a.filter((v,k)=>v!==b[k]).length===1)E.push([i,j])}));
const P=Array.from({length:110},(_,i)=>({a:Math.random()*7,r:1.9+Math.random()*1.3,y:(Math.random()-.5)*.7,s:.1+Math.random()*.25,col:i%3?'#62e0c8':'#ffb454'}));
function rot([x,y,z],a,b){const X=x*Math.cos(a)-z*Math.sin(a),Z=x*Math.sin(a)+z*Math.cos(a);return[X,y*Math.cos(b)-Z*Math.sin(b),y*Math.sin(b)+Z*Math.cos(b)]}
let S,cx,cy;const proj=([x,y,z])=>{const k=6/(6-z);return[cx+x*S*k,cy+y*S*k,z]};
const line=(p,q,col,w,al)=>{g.strokeStyle=col;g.lineWidth=w;g.globalAlpha=al;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()};
const dot=(p,r,col,al)=>{g.fillStyle=col;g.globalAlpha=al;g.beginPath();g.arc(p[0],p[1],r,0,7);g.fill()};
function cube(size,a,b,fill){const v=V.map(q=>proj(rot(q.map(n=>n*size),a,b)));
if(fill)F.map(f=>f.map(i=>v[i])).sort((m,n)=>m.reduce((s,q)=>s+q[2],0)-n.reduce((s,q)=>s+q[2],0)).forEach(q=>{const gr=g.createLinearGradient(q[0][0],q[0][1],q[2][0],q[2][1]);gr.addColorStop(0,'#7b5cff55');gr.addColorStop(1,'#20d9c022');g.globalAlpha=1;g.fillStyle=gr;g.beginPath();q.forEach((u,i)=>i?g.lineTo(u[0],u[1]):g.moveTo(u[0],u[1]));g.fill()});
for(const[i,j]of E){const col=fill?'#8ff5e2':'#ffb454';line(v[i],v[j],col,9,.08);line(v[i],v[j],col,4,.18);line(v[i],v[j],col,1.3,.9)}return v}
function draw(ms){const t=still?4:ms/1000,r={'/':'home','/features':'features','/how-it-works':'how','/api-reference':'api'}[location.pathname]||location.hash.slice(1).split('/')[0]||'projects';
sx+=(mx-sx)*.05;sy+=(my-sy)*.05;g.clearRect(0,0,W,H);c.style.opacity=r==='home'?Math.max(.22,1-scrollY/450):['features','how','api'].includes(r)?.55:.35;
const M=Math.min(W,H),at=(x,y,s,a,b,f)=>{cx=W*x;cy=H*y;S=M*s;return cube(1,a,b,f)};
g.globalCompositeOperation='lighter';g.globalAlpha=1;
const gl=g.createRadialGradient(W/2,H/2,0,W/2,H/2,M*.7);gl.addColorStop(0,r==='incidents'?'#e03f6a44':'#5b3fe055');gl.addColorStop(1,'#0000');g.fillStyle=gl;g.fillRect(0,0,W,H);
const stars=n=>{for(const p of P.slice(0,n)){const a=p.a+t*p.s,q=[W/2+Math.cos(a)*p.r*M*.27,H*.54+Math.sin(a)*p.r*M*.09+p.y*M*.3];dot(q,1.8,p.col,.8)}};
if(r==='features'){for(let i=0;i<9;i++)at(.5+(i%3-1)*.17,.55+((i/3|0)-1)*.2+Math.sin(t*1.5+i)*.012,.035,t*.5+i*.4+sx,-.5+sy,i%2===0);stars(40)}
else if(r==='how'){const n=[0,1,2,3,4].map(i=>[W*(.12+i*.19),H*(.72+Math.sin(t+i)*.025)]);n.slice(1).forEach((q,i)=>{line(n[i],q,'#62e0c8',1.5,.5);const k=(t*.5+i*.25)%1;dot([n[i][0]+(q[0]-n[i][0])*k,n[i][1]+(q[1]-n[i][1])*k],5,'#ffb454',1)});n.forEach((q,i)=>at(q[0]/W,q[1]/H,.038,t*.6+i,-.5,true))}
else if(r==='api'){for(let i=0;i<7;i++){const k=(t*.06+i/7)%1;at(.08+(i%2)*.84,1.1-k*1.2,.04,t+i,t*.4,i%2)}stars(60)}
else if(r==='login'||r==='register'){const a=t*.7;for(const d of[0,Math.PI])at(.5+Math.cos(a+d)*.33,.55+Math.sin(a+d)*.2,.055,t,a,d===0);stars(50)}
else{const big=r==='home'?.13:.1;at(.5,.54+Math.sin(t*.9)*.015,big*(r==='incidents'?1+Math.sin(t*4)*.04:1),t*.35+sx,-.5+Math.sin(t*.3)*.25+sy*.6,true);const v=V.map(q=>proj(rot(q.map(n=>n*1),t*.35+sx,-.5+Math.sin(t*.3)*.25+sy*.6)));S*=.42;const u=cube(1,-t*.8,t*.5,false);u.forEach((q,i)=>line(q,v[i],'#9d86ff',1,.3));stars(r==='home'?110:50)}
g.globalCompositeOperation='source-over';g.globalAlpha=1}
function size(){const d=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0);if(still)draw(0)}
addEventListener('resize',size);size();
addEventListener('pointermove',e=>{mx=e.clientX/W-.5;my=e.clientY/H-.5});
if(still)addEventListener('hashchange',()=>draw(0));
else{
let frame;
function loop(ms=0){if(document.hidden)return;draw(ms);frame=requestAnimationFrame(loop)}
loop();
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(frame);else loop()});
}
})();
