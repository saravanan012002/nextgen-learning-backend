import React from 'react';
import {Img} from 'remotion';
const clamp=x=>Math.max(0,Math.min(1,x));
export const animatedTypes=['flow','flow3','cycle','compare','demonstration','network','backprop','cluster','agent'];
export function TeachingVisual({v={},progress=0,image,stepImages={}}){
 const items=(v.items||[]).slice(0,4), n=items.length, p=clamp(progress), active=Math.min(n-1,Math.floor(p*n));
 const cycle=v.type==='cycle', compare=v.type==='compare';
 const nodes=items.map((item,i)=>({...item,x:cycle?210+120*Math.sin(i*2*Math.PI/n):compare?105+i*210:55+i*310/Math.max(1,n-1),y:cycle?150-90*Math.cos(i*2*Math.PI/n):130}));
 const edges=nodes.slice(0,cycle?n:n-1).map((a,i)=>[a,nodes[(i+1)%n]]);
 const pic=stepImages[active]||image;
 if(!n)return null;
 return <div style={{height:410,display:'flex',flexDirection:'column',justifyContent:'center',gap:8,minWidth:0}}>
 {pic&&<Img src={pic} style={{width:'100%',height:cycle?145:185,objectFit:'contain'}}/>}
 <svg viewBox={cycle?'0 0 420 300':'0 55 420 150'} style={{width:'100%',maxHeight:pic?210:340}} role="img" aria-label={v.caption||'Concept animation'}>
 {!compare&&edges.map(([a,b],i)=>{const t=clamp(p*n-i);return <g key={i}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#b8cbd8" strokeWidth="3"/><line x1={a.x} y1={a.y} x2={a.x+(b.x-a.x)*t} y2={a.y+(b.y-a.y)*t} stroke="#087e89" strokeWidth="4"/>{t>0&&t<1&&<circle cx={a.x+(b.x-a.x)*t} cy={a.y+(b.y-a.y)*t} r="7" fill="#e7a52c"/>}</g>})}
 {nodes.map((a,i)=><g key={i} opacity={i<=active?1:.48}><circle cx={a.x} cy={a.y} r={i===active?32:27} fill={i===active?'#d5f0ef':'#e6edf4'} stroke={i===active?'#087e89':'#a7b9c9'} strokeWidth="2"/><svg x={a.x-13} y={a.y-13} width="26" height="26" viewBox="0 0 16 16" fill="#16435a"><use href={'#bi-'+(a.icon||'lightbulb')}/></svg>{String(a.label||'').split(/\s+/).reduce((lines,w)=>{if(lines.length&&lines[lines.length-1].length+w.length<16)lines[lines.length-1]+=' '+w;else lines.push(w);return lines},[]).slice(0,3).map((line,j)=><text key={j} x={a.x} y={a.y+48+j*13} textAnchor="middle" fontSize="11" fontWeight="600" fill="#142b43">{line}</text>)}</g>)}
 </svg><div style={{textAlign:'center',fontSize:19,color:'#16435a',fontWeight:600}}>{(items[active]?.points||[]).join(' · ')||v.caption}</div></div>;
}
