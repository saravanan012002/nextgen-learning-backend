// Build a readable source-grounded preview from complete sentences, joining PDF line wraps.
export function chapterDescription(lines) {
 const prose=lines.filter(t=>!/^\d+(?:\.\d+)+\s/.test(t)&&t.trim().length>25).join(' ').replace(/\s+/g,' ').trim();
 const sentences=prose.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)||[];
 const selected=[]; let words=0;
 for(const sentence of sentences){const t=sentence.trim(); if(!t)continue; const n=t.split(/\s+/).length; if(n>75||words+n>100)break; selected.push(t);words+=n;if(selected.length===3)break;}
 return selected.join(' ') || (prose.split(/\s+/).slice(0,65).join(' ')+(prose.split(/\s+/).length>65?'…':''));
}
// Prefer real chapter boundaries; keep subheadings inside their parent chapter.
export function splitChapters(lines) {
 const rows=lines.map(v=>typeof v==='string'?{text:v}:v).map(r=>({...r,text:r.text.trim()})).filter(r=>r.text);
 const explicit=/^(chapter|unit|module|part|lesson)\s+(\d+|[IVXLCDM]+)\b/i;
 const contents=/^(table of contents|contents|index)\s*$/i;
 const leader=/(?:\.\s*){2,}\d+\s*$|…+\s*\d+\s*$/;
 const key=t=>t.toLowerCase().replace(/\s+/g,' ').trim();
 const tocPages=new Set(rows.filter(r=>contents.test(r.text)).map(r=>r.page).filter(p=>p!=null));
 const clean=rows.filter(r=>!contents.test(r.text)&&!leader.test(r.text)&&!tocPages.has(r.page)&&!/^(?:page\s*)?\d+$/i.test(r.text));
 const sizes=clean.filter(r=>r.size&&r.text.length>45).map(r=>r.size).sort((a,b)=>a-b);
 const normal=sizes[Math.floor(sizes.length/2)]||12;
 const hasChapters=clean.some(r=>explicit.test(r.text));
 const heading=r=>r.text.length<120&&(hasChapters?explicit.test(r.text):(/^\d+(?:\.\d+)*[.)]?\s+\S/.test(r.text)&&(!r.size||r.size>=normal)||r.size>=normal*1.25&&!/[.!?]$/.test(r.text)));
 const groups=[]; let current=null; const seen=new Set();
 for(const r of clean){const t=r.text;
  if(heading(r)){
   const k=key(t); if(seen.has(k)){continue;}
   seen.add(k); current={t,lines:[],page:r.page};groups.push(current);continue;
  }
  if(!current){if(hasChapters)continue;current={t:'Introduction',lines:[],page:r.page};groups.push(current);}
  current.lines.push(t);
 }
 return groups.filter(g=>g.lines.length).map(g=>{const x=g.lines.join('\n'),p=x.split(/(?<=[.!?])\s+|\n/).filter(Boolean);return {t:g.t,x,p,d:chapterDescription(g.lines),m:Math.max(1,Math.ceil(x.split(/\s+/).length/130)),page:g.page,kind:hasChapters?'chapter':'topic'};});
}
