// Small helpers for the labelled diagrams shown in "Explain it".
export const ar=(x1,y1,x2,y2,c)=>{const a=Math.atan2(y2-y1,x2-x1),p=(r,d)=>`${(x2+Math.cos(a+d)*r).toFixed(1)},${(y2+Math.sin(a+d)*r).toFixed(1)}`;return `<path d="M${x1} ${y1}L${(x2-Math.cos(a)*7).toFixed(1)} ${(y2-Math.sin(a)*7).toFixed(1)}" stroke="${c}" stroke-width="5"/><path d="M${x2} ${y2}L${p(14,2.7)}L${p(14,-2.7)}Z" fill="${c}"/>`;};
export const tx=(x,y,t,a='middle',w=600)=>`<text x="${x}" y="${y}" text-anchor="${a}" font-weight="${w}">${t}</text>`;
export const svg=(label,h,s)=>`<svg class="diagram" viewBox="0 0 400 ${h}" role="img" aria-label="${label}">${s}</svg>`;
export const dots=(n,x,y,w,h,r,c)=>Array.from({length:n},(_,i)=>`<circle cx="${(x+(i*.7549%1)*w).toFixed(1)}" cy="${(y+(i*.381+.13)%1*h).toFixed(1)}" r="${r}" fill="${c}"/>`).join('');
export const G='#0a7f52',R='#b3392b',B='#1f6fb2',I='#12303a';
