import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
export {splitChapters} from './structure.js';
pdfjsLib.GlobalWorkerOptions.workerSrc=workerUrl;
export async function extractLines(file){
 const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
 const lines=[];
 try{for(let page=1;page<=pdf.numPages;page++){
 const tc=await (await pdf.getPage(page)).getTextContent();const rows=new Map();
 for(const it of tc.items){if(!it.str?.trim())continue;const y=Math.round(it.transform[5]/3);const row=rows.get(y)||[];row.push(it);rows.set(y,row);}
 for(const [,row] of [...rows].sort((a,b)=>b[0]-a[0])){row.sort((a,b)=>a.transform[4]-b.transform[4]);lines.push({text:row.map(i=>i.str).join(' ').trim(),size:Math.max(...row.map(i=>Math.abs(i.height)||Math.abs(i.transform[3]))),page});}
 }return lines;}finally{await pdf.destroy();}
}
