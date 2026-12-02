import React from "react";
import { I } from "../lib/ui.jsx";

export default function Chapters({ chapters, fname, onPlay }) {
  return (
    <section className="scr on" id="s2"><div className="w2">
      <span className="badge">{fname} • {chapters.length} Sections Extracted</span>
      <div className="hd"><h1>AI Learning Breakdown</h1><span>Select a topic to generate and play your lesson</span></div>
      <div>
        {chapters.map((c, i) => (
          <div className="cc" key={i}>
            <span className="topic-thumb" aria-hidden="true">{String(i+1).padStart(2,"0")}</span>
            <div>
              <small>{c.kind === "topic" ? "Topic" : "Chapter"} {String(i + 1).padStart(2, "0")} • {c.m} mins</small>
              <h3>{c.t}</h3><p>{c.d}</p>
            </div>
            <button className="btn" onClick={() => onPlay(i)}><I n="play-fill" /> Play</button>
          </div>
        ))}
      </div>
    </div></section>
  );
}
