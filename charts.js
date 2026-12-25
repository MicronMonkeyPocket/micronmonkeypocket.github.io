// 圖表：依容器寬度繪製，附觸控與鍵盤提示
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const wan=n=>{if(n==null)return'未填';const a=Math.abs(n);return(n<0?'−':'')+(a>=1e6?Math.round(a/1e4).toLocaleString('en-US'):(Math.round(a/1e3)/10).toLocaleString('en-US'))+' 萬'};
const full=n=>n==null?'未填':(n<0?'−':'')+Math.abs(Math.round(n)).toLocaleString('en-US');
const step=m=>{const p=10**Math.floor(Math.log10(Math.max(m,1)));return[.5,1,2,2.5,5,10].map(x=>x*p).find(s=>m/s<=4)};
const axis=(v)=>(v/1e4).toLocaleString('en-US');
const jobs=new Map(),ro=new ResizeObserver(es=>es.forEach(e=>jobs.get(e.target)?.()));
function plot(id,draw){const el=document.getElementById(id);if(!el)return;jobs.set(el,()=>{const W=el.clientWidth,H=el.clientHeight;if(W)el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(el.dataset.label||'')}">${draw(W,H)}</svg>`});ro.observe(el)}
function clearPlots(){for(const el of jobs.keys())ro.unobserve(el);jobs.clear()}
const hot=(x,w,H,tip)=>`<rect x="${x}" y="0" width="${Math.max(w,1)}" height="${H}" fill="transparent" tabindex="0" data-tip="${esc(tip)}"/>`;
// 折線：series=[{pts:[{t,v}],c,area,dash}], marks=[{t,name}]
function line(id,series,{tip,marks=[],bleed=false,zero=true,end=true,fmt}={}){plot(id,(W,H)=>{const all=series.flatMap(s=>s.pts);if(!all.length)return'';
 let hi=Math.max(...all.map(p=>p.v)),lo=Math.min(...all.map(p=>p.v),zero?0:Infinity);const s=step(hi-Math.min(lo,0)||1);hi=Math.ceil(hi/s)*s||s;lo=lo<0?Math.floor(lo/s)*s:zero?0:Math.floor(lo/s)*s;
 const l=bleed?0:50,r=bleed?0:12,top=26,b=26,t0=Math.min(...all.map(p=>p.t)),t1=Math.max(...all.map(p=>p.t)),pad=bleed?0:8,x=t=>l+pad+(t1===t0?.5:(t-t0)/(t1-t0))*(W-l-r-2*pad),y=v=>H-b-(v-lo)/(hi-lo)*(H-b-top);let g='';
 if(!bleed)for(let v=lo;v<=hi+1;v+=s)g+=`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)"/><text x="${l-8}" y="${y(v)+4}" text-anchor="end">${axis(v)}</text>`;
 const span=t1-t0,every=span>30&&!fmt?12:Math.max(1,Math.ceil(span/Math.max(1,Math.floor(W/86))));
 for(let t=t1;t>=t0;t--)if(span>30&&!fmt?mo(t)===1:(t1-t)%every===0){const X=x(t);if(X>22&&X<W-(span>30&&!fmt?18:0))g+=`<text x="${Math.min(X,W-34)}" y="${H-6}" text-anchor="middle">${fmt?fmt(t):span>30?yr(t):lab(t)}</text>`}
 let px=-99,lv=0;marks.forEach((m,i)=>{const X=x(m.t);lv=X-px<20?lv+1:0;if(!lv)px=X;const cy=top+lv*20;g+=`<line x1="${X}" x2="${X}" y1="${top}" y2="${H-b}" stroke="var(--s2)" stroke-width="1.5"/><circle cx="${X}" cy="${cy}" r="9" fill="var(--s2)"/><text x="${X}" y="${cy+4.5}" text-anchor="middle" style="fill:#fff;font-weight:600">${i+1}</text>`});
 for(const q of series){const d='M'+q.pts.map(p=>x(p.t).toFixed(1)+' '+y(p.v).toFixed(1)).join('L');if(q.area)g+=`<path d="${d}L${x(q.pts.at(-1).t)} ${y(Math.max(lo,0))}L${x(q.pts[0].t)} ${y(Math.max(lo,0))}Z" fill="${q.c}" opacity=".16"/>`;g+=`<path d="${d}" fill="none" stroke="${q.c}" stroke-width="${bleed?3:2}" stroke-linejoin="round" stroke-linecap="round"/>`}
 const m=series[0],z=m.pts.at(-1);if(end&&!bleed)g+=`<circle cx="${x(z.t)}" cy="${y(z.v)}" r="5" fill="${m.c}" stroke="var(--card)" stroke-width="2"/><text class="v" x="${W-r}" y="${Math.max(14,y(z.v)-12)}" text-anchor="end">${wan(z.v)}</text>`;
 const w=(W-l-r)/m.pts.length;return g+m.pts.map(p=>hot(Math.max(0,x(p.t)-w/2),w,H,tip(p.t))).join('')})}
const col=(x,y0,y1,w,c,rd)=>{const h=y0-y1;if(h<.5)return'';const q=rd?Math.min(4,h,w/2):0;return`<path d="M${x} ${y0}V${y1+q}Q${x} ${y1} ${x+q} ${y1}H${x+w-q}Q${x+w} ${y1} ${x+w} ${y1+q}V${y0}Z" fill="${c}"/>`};
// 長條：items=[{l,g:[[{v,c}...],...],tip,top}]；g 內每組是一根堆疊長條
function bars(id,items){plot(id,(W,H)=>{const tot=s=>sum(s,x=>Math.max(0,x.v||0)),mx=Math.max(1e4,...items.flatMap(i=>i.g.map(tot))),s=step(mx),hi=Math.ceil(mx/s)*s,l=44,b=26,top=22,y=v=>H-b-v/hi*(H-b-top),bw=(W-l)/items.length;let o='';
 for(let v=0;v<=hi+1;v+=s)o+=`<line x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rule)"/><text x="${l-8}" y="${y(v)+4}" text-anchor="end">${axis(v)}</text>`;
 return o+items.map((it,i)=>{const n=it.g.length,w=Math.min(22,(bw*.72-(n-1)*2)/n),x0=l+bw*i+(bw-w*n-(n-1)*2)/2;let q='';it.g.forEach((st,j)=>{let c=0;const xs=st.filter(v=>v.v>0);xs.forEach((v,k)=>{q+=col(x0+j*(w+2),y(c)-(k?2:0),y(c+v.v),w,v.c,k===xs.length-1);c+=v.v});if(it.top===j&&(bw>=44||items.length<=4||it.key||items.every(z=>z.top<0||z===it)))q+=`<text class="v" x="${x0+j*(w+2)+w/2}" y="${y(c)-7}" text-anchor="middle">${wan(c)}</text>`});return q+`<text x="${l+bw*i+bw/2}" y="${H-6}" text-anchor="middle">${esc(it.l)}</text>`+hot(l+bw*i,bw,H,it.tip)}).join('')})}
const lgd=a=>`<div class="lg">${a.map(([n,c])=>`<span><i style="background:${c}"></i>${esc(n)}</span>`).join('')}</div>`;
{const tip=document.getElementById('tip'),show=(e,x,y)=>{const h=e.target.closest?.('[data-tip]');if(!h)return tip.hidden=true;tip.textContent=h.dataset.tip;tip.hidden=false;const r=tip.getBoundingClientRect(),q=h.getBoundingClientRect();x??=q.left+q.width/2;y??=q.top+50;tip.style.left=Math.max(8,Math.min(innerWidth-r.width-8,x-r.width/2))+'px';tip.style.top=Math.max(8,y-r.height-18)+'px'};
addEventListener('pointermove',e=>show(e,e.clientX,e.clientY));addEventListener('pointerdown',e=>show(e,e.clientX,e.clientY));addEventListener('focusin',e=>e.target.matches?.(':focus-visible')&&show(e));addEventListener('scroll',()=>tip.hidden=true,{passive:true,capture:true})}
