import React, { useRef, useState } from "react";
import { I } from "../lib/ui.jsx";
import { extractLines, splitChapters } from "../lib/pdf.js";
import { SAMPLE } from "../lib/scenes.js";

export default function Upload({ onChapters }) {
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = (f) => {
    if (!f || f.type !== "application/pdf") { setMsg("Please choose a PDF file."); return; }
    setFile(f); setMsg("");
  };
  const analyze = async () => {
    setBusy(true); setMsg("AI is reading your PDF and finding the index...");
    try {
      const ch = splitChapters(await extractLines(file));
      if (!ch.length) throw new Error("no chapters");
      onChapters(ch, file.name);
    } catch (e) {
      console.error(e);
      setMsg("Could not read this PDF. Try another file or use the sample subject.");
    }
    setBusy(false);
  };
  const drag = (v) => (e) => { e.preventDefault(); setOver(v); };

  return (
    <section className="scr on" id="s1"><div className="w1">
      <div className="eye">Step 01 · Document ingestion</div>
      <h1>Upload Your Subject PDF</h1>
      <p className="sub">Upload your textbook or lecture notes. AI will read the content, extract the index, and organize it into easy-to-understand chapters.</p>
      <div id="drop" className={over ? "over" : ""} onDragOver={drag(true)} onDragEnter={drag(true)} onDragLeave={drag(false)}
        onDrop={(e) => { drag(false)(e); pick(e.dataTransfer.files[0]); }}>
        <div className="up"><I n="file-earmark-arrow-up" /></div>
        <h3>{file ? file.name : "Drag and drop your PDF here"}</h3>
        <p>Supports textbooks, lecture slides, and study guides</p>
        <button className="btn" onClick={() => input.current.click()}>Browse PDF</button>
        <input ref={input} type="file" accept="application/pdf" hidden onChange={(e) => pick(e.target.files[0])} />
      </div>
      <div className="bot">
        <span><I n="lock" /> Processed privately in your distraction-free workspace</span>
        <button className="btn" disabled={!file || busy} onClick={analyze}>Analyze &amp; Continue to Chapters <I n="arrow-right" /></button>
      </div>
      <div id="msg">{msg}</div>
      <button className="lnk" onClick={() => onChapters(SAMPLE, "Sample_Subject.pdf")}>No PDF handy? Use a sample subject</button>
    </div></section>
  );
}
