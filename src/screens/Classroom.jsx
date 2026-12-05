import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveLesson } from "../lib/saved.js";
import { Player } from "@remotion/player";
import { renderMediaOnWeb } from "@remotion/web-renderer";
import { Lesson, COMP } from "../remotion/Lesson.jsx";
import { I } from "../lib/ui.jsx";
import { LANGS, timeline, fetchAiScenes, fmt, shortLabel } from "../lib/scenes.js";
import { answer } from "../lib/qa.js";
import { getHealth, withAudio, loadImages, askAi, ttsUrl, imageUrl } from "../lib/assets.js";

function TutorMessage({ m }) {
  if (!m.result) return <>{m.t}</>;
  const r = m.result;
  return <div className="tutor-answer">
    {r.relevant && <small className="scope-note">{r.scope === "related" ? "Related knowledge · beyond the PDF" : "Based on your learning material"}</small>}
    <p><strong>{r.answer}</strong></p>
    {!!r.steps?.length && <><strong>Step-by-step explanation</strong><ol>{r.steps.map((x,i)=><li key={i}>{x}</li>)}</ol></>}
    {!!r.examples?.length && <><strong>Real-life examples</strong><ul>{r.examples.map((x,i)=><li key={i}>{x}</li>)}</ul></>}
    {r.takeaway && <p><strong>Remember:</strong> {r.takeaway}</p>}
  </div>;
}

export default function Classroom({ fname, chapters, cur, nonce, onSelect, onReady, onCancel }) {
  const li = 0;
  const [questionLang, setQuestionLang] = useState("ta-IN");
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(0.9);
  const [raw, setRaw] = useState([]);
  const [busy, setBusy] = useState("Preparing your lesson...");
  const [failure, setFailure] = useState("");
  const [retry, setRetry] = useState(0);
  const [waiting, setWaiting] = useState(0);
  const [caps, setCaps] = useState(true);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [log, setLog] = useState([]);
  const historyRef = useRef([]), askingRef = useRef(false), askCtl = useRef(null);
  const [asking, setAsking] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [listening, setListening] = useState(false);
  const [stream, setStream] = useState(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const savedId = useRef(null);
  useEffect(()=>{setSaved(false);},[raw,caps,volume]);
  const [exporting, setExporting] = useState(null);

  const playerRef = useRef(null), stageRef = useRef(null), pipRef = useRef(null), logRef = useRef(null);
  const recRef = useRef(null), spkRef = useRef(false), tokRef = useRef(0), pendingSeek = useRef(null);
  const cacheRef = useRef(new Map());
  const frameRef = useRef(0), textRef = useRef("");

  const tl = useMemo(() => timeline(raw), [raw]);
  const tlRef = useRef(tl); tlRef.current = tl;
  const inputProps = useMemo(() => ({ scenes: tl.scenes, caps, volume }), [tl, caps, volume]);
  const sceneAt = (f, t = tl) => { let i = 0; t.scenes.forEach((s, n) => { if (f >= s.from) i = n; }); return i; };
  const si = sceneAt(frame);
  const chapter = chapters[cur];

  // ---- narration (Web Speech API) ----
  const cancelSpeech = useCallback(() => {
    tokRef.current++; spkRef.current = false;
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch {}
  }, []);
  const say = useCallback((txt) => {
    const my = ++tokRef.current; spkRef.current = false;
    try {
      const sy = window.speechSynthesis; if (!sy) return;
      sy.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = LANGS[li].code; u.rate = rate; u.volume = volume;
      // pick the most natural installed voice for the language (Natural / Neural / Google voices sound best)
      const base = LANGS[li].code.split("-")[0];
      const score = (v) => (/pallavi|neerja|female|zira|heera/i.test(v.name) ? 10 : 0) + (/natural|neural|online/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.lang === LANGS[li].code ? 1 : 0);
      const best = sy.getVoices().filter((v) => v.lang.startsWith(base)).sort((a, b) => score(b) - score(a))[0];
      if (best) u.voice = best;
      u.onstart = () => { if (my === tokRef.current) spkRef.current = true; };
      u.onend = u.onerror = () => { if (my === tokRef.current) spkRef.current = false; };
      sy.speak(u);
    } catch {}
  }, [li, rate, volume]);

  // ---- Remotion Player events ----
  useEffect(() => {
    const p = playerRef.current; if (!p) return;
    const onF = (e) => {
      const f = e.detail.frame; frameRef.current = f; setFrame(f);

    };
    const on = () => setPlaying(true), off = () => setPlaying(false);
    p.addEventListener("frameupdate", onF); p.addEventListener("play", on);
    p.addEventListener("pause", off); const ended = () => { p.pause(); off(); cancelSpeech(); setStatus("Chapter complete. Select the next chapter when ready."); };
    p.addEventListener("ended", ended);
    return () => { p.removeEventListener("frameupdate", onF); p.removeEventListener("play", on); p.removeEventListener("pause", off); p.removeEventListener("ended", ended); };
  }, []);

  useEffect(() => {
    if (!playing) { cancelSpeech(); return; }
    const s = tl.scenes[si];
    if (s && !s.audio && !s.silent) say(s.say); else cancelSpeech();   // scenes with Gemini voice play through Remotion <Audio>
  }, [playing, si, tl.scenes[si] && tl.scenes[si].say, tl.scenes[si] && tl.scenes[si].audio, say]);

  // Prepare complete assets before playback; reuse the next chapter's pending job.
  const prepare = (index, signal, progress = () => {}) => {
    const key = JSON.stringify([index, li, rate, chapters[index].x, chapters[index].t]);
    if (cacheRef.current.has(key)) return cacheRef.current.get(key);
    const job = (async () => {
      const ai = await fetchAiScenes(chapters[index], LANGS[li].name, signal);
      const h = await getHealth(true, signal);
      progress("Preparing narration and illustrations...");
      const assets = new AbortController();
      const stop = () => assets.abort();
      signal.addEventListener("abort", stop, {once:true});
      if(signal.aborted) stop();
      const deadline = setTimeout(stop, 180000);
      const audioMap = new Map(), imageMap = new Map();
      const [audio, images] = await Promise.all([
        h?.tts ? withAudio(ai, (n,t)=>progress(`Recording narration ${n}/${t}...`), assets.signal, LANGS[li].name, rate, (i,a)=>audioMap.set(i,a)).catch(()=>({scenes:ai.map((s,i)=>({...s,...audioMap.get(i)})),error:"Some narration uses browser voice"})) : Promise.resolve({scenes:ai}),
        (async()=>{const map = imageMap; const error = h?.images ? await loadImages(ai,(i,url,credit,source,licenseUrl,step)=>{const prev=map.get(i)||{}; if(step===undefined) map.set(i,{...prev,img:url,imageCredit:credit,imageSource:source,imageLicenseUrl:licenseUrl}); else map.set(i,{...prev,stepImages:{...prev.stepImages,[step]:url},imageCredit:credit});},assets.signal).catch(()=>"Some illustrations use animated diagrams") : "Images disabled"; return {map,error};})()
      ]);
      clearTimeout(deadline); signal.removeEventListener("abort", stop);
      if(signal.aborted) throw new Error("Lesson generation cancelled or timed out");
      return {scenes:audio.scenes.map((s,i)=>({...s,...images.map.get(i)})), note:[audio.error,images.error].filter(Boolean).join(" · ")};
    })();
    job.then(result=>{if(!signal.aborted)cacheRef.current.set(key,result);}).catch(()=>{});
    return job;
  };
  useEffect(() => {
    let dead=false;
    const ctl=new AbortController();
    const timer=setTimeout(()=>ctl.abort(),300000);
    playerRef.current?.pause(); cancelSpeech();
    setRaw([{k:"i",title:chapter.t,say:"Preparing your lesson",silent:true}]); setFrame(0); frameRef.current=0;
    askCtl.current?.abort(); askingRef.current=false; setAsking(false); historyRef.current=[];
    setLog([{u:0,t:`Welcome to ${chapter.t}. Ask anything about this topic.`}]);
    setBusy("Preparing your lesson..."); setFailure(""); setWaiting(0); setStatus(""); pendingSeek.current=null;
    prepare(cur,ctl.signal,msg=>{if(!dead)setBusy(msg);}).then(result=>{
      if(dead)return;
      setRaw(result.scenes); pendingSeek.current=0; setBusy(null); setStatus(result.note || "Lesson ready."); onReady();
    }).catch(err=>{if(!dead){setBusy(null);setFailure(err.message || "Lesson generation failed");setStatus("Please retry the lesson.");}}).finally(()=>clearTimeout(timer));
    return ()=>{dead=true;clearTimeout(timer);ctl.abort();askCtl.current?.abort();};
  },[cur,nonce,li,rate,chapters,retry]);


  useEffect(() => {
    if (pendingSeek.current == null || busy) return;
    const s = tl.scenes[pendingSeek.current]; if (!s) return;
    pendingSeek.current = null;
    const p = playerRef.current; if (!p) return;
    p.seekTo(s.from);
    try { p.play(); } catch { setStatus("Browser blocked automatic playback. Use the player Play control."); }
  }, [tl, busy]);

  useEffect(() => { if (!busy) return; const t=setInterval(()=>setWaiting(n=>n+1),5000); return ()=>clearInterval(t); },[busy]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = 1e5; }, [log]);
  useEffect(() => { if (pipRef.current) pipRef.current.srcObject = stream; }, [stream]);
  useEffect(() => () => {
    cancelSpeech();
    try { recRef.current && recRef.current.stop(); } catch {}
  }, []);
  useEffect(() => () => { stream && stream.getTracks().forEach((t) => t.stop()); }, [stream]);

  // ---- controls ----
  const seek = (f) => !busy && !failure && playerRef.current && playerRef.current.seekTo(f);
  const toggle = () => { if (busy || failure || !raw.some(s => !s.silent)) return; const p = playerRef.current; if (!p) return; if (frameRef.current >= tl.total - 1) p.seekTo(0); p.toggle(); };
  const fullscreen = () => { const s = stageRef.current; document.fullscreenElement ? document.exitFullscreen() : s.requestFullscreen && s.requestFullscreen(); };
  const insertScene = (sc) => {
    const at = sceneAt(frameRef.current);
    playerRef.current && playerRef.current.pause();
    setRaw((prev) => { const a = prev.slice(); a.splice(at + 1, 0, sc); return a; });
    pendingSeek.current = at + 1;
  };
  const offMsg = () => "This question is not related to the uploaded PDF, so I cannot answer it. Please ask about topics from this document, such as " + chapters.slice(0, 3).map((c) => c.t).join(", ") + ".";
  const buildContext = (loc) => {
    const c = chapters[cur];
    let ctx = `Current chapter (${c.t}):\n${(c.x || c.p.join(" ")).slice(0, 6000)}`;
    if (loc && loc.ci !== cur) { const o = chapters[loc.ci]; ctx += `\n\nRelated chapter (${o.t}):\n${(o.x || o.p.join(" ")).slice(0, 4000)}`; }
    return ctx + "\n\nAll chapter titles: " + chapters.map((x) => x.t).join("; ") + "\n\nOther chapter summaries: " + chapters.filter((_,i)=>i!==cur).map(x=>`${x.t}: ${x.d || (x.x || x.p.join(" ")).slice(0,350)}`).join("\n").slice(0,4500);
  };
  const ask = async (q) => {
    q = q.trim(); if (!q || busy || failure || cur < 0 || askingRef.current) return;
    askingRef.current = true; setAsking(true);
    const ctl = new AbortController(); askCtl.current = ctl;
    const timeout = setTimeout(() => ctl.abort(), 150000);
    setLog(l => [...l, {u:1,t:q}]);
    playerRef.current?.pause(); setStatus("Preparing an explanation with examples...");
    try {
      const loc = answer(q, cur) || answer(q + " " + (historyRef.current.filter(h=>h.role === "user").at(-1)?.content || ""), cur);
      const h = await getHealth();
      if (!h?.gemini_configured) throw new Error("AI tutor is not configured.");
      const r = await askAi(q, buildContext(loc), LANGS[li].name, ctl.signal, historyRef.current);
      if (ctl.signal.aborted) return;
      const say = r.spoken || [r.answer, ...(r.steps || []), ...(r.examples || []), r.takeaway].filter(Boolean).join(". ");
      historyRef.current = [...historyRef.current, {role:"user",content:q}, {role:"assistant",content:[r.answer,...(r.steps||[]),...(r.examples||[])].join(" ")}].slice(-12);
      setLog(l=>[...l,{u:0,t:r.answer,result:r}]);
      setStatus("Answer ready. Preparing video explanation...");
      const sc = {k:"a",off:!r.relevant,q,say,txt:r.answer,bul:(r.steps||[]).slice(0,3),examples:r.examples||[],ex:r.example||""};
      if (h.tts) { try { const a = await ttsUrl(say,ctl.signal,LANGS[li].name,rate); if(a.dur>0){sc.audio=a.url;sc.dur=a.dur;} } catch {} }
      if (ctl.signal.aborted) return;
      insertScene(sc); setStatus("");
      if(r.relevant && h.images && r.imagePrompt) imageUrl(r.imagePrompt,ctl.signal,"",true).then(a=>{if(!ctl.signal.aborted)setRaw(prev=>prev.map(s=>s===sc?{...s,img:a.url,imageCredit:a.credit,imageSource:a.source,imageLicenseUrl:a.licenseUrl}:s));}).catch(()=>{});
    } catch(e) { if(!ctl.signal.aborted){setStatus("AI answer failed: " + e.message);setLog(l=>[...l,{u:0,t:"The AI tutor could not answer. Please retry."}]);} }
    finally {clearTimeout(timeout);if(askCtl.current===ctl){askingRef.current=false;setAsking(false);if(ctl.signal.aborted)setStatus("Question timed out. Please retry.");}}
  };
  const sim = () => {
    const s = tl.scenes[si]; if (!s || busy || failure) return;
    const b = s.k === "p" ? (s.think || s.lb || s.say) : chapter.t;
    insertScene({ k: "a", sim: 1, q: "Explain it back in your own words", say: "Quick check. Explain this idea in one sentence: " + b.split(" ").slice(0, 8).join(" ") + " ..." });
  };
  const camera = async () => {
    if (stream) { setStream(null); return; }
    try { setStream(await navigator.mediaDevices.getUserMedia({ video: true })); }
    catch { setStatus("Camera is blocked. Allow camera access, or open this page in its own tab."); }
  };
  const listen = () => {
    if (askingRef.current) return;
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { setStatus("Voice input is not supported in this browser. Please use Chrome or Edge."); return; }
    if (listening && recRef.current) { recRef.current.stop(); return; }
    playerRef.current && playerRef.current.pause();
    const rec = new R(); recRef.current = rec;
    rec.lang = questionLang; rec.interimResults = true;
    rec.onstart = () => { setListening(true); setStatus("Listening... speak your question"); };
    rec.onresult = (e) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; textRef.current = t; setText(t); setStatus("Heard: " + t); };
    rec.onerror = (e) => {
      const blocked = "Microphone is blocked. Allow mic access in the browser, or open this page in its own tab.";
      setStatus(({ "not-allowed": blocked, "service-not-allowed": blocked, "no-speech": "I did not hear anything. Tap the mic and try again.", "audio-capture": "No microphone was found.", network: "Voice recognition needs an internet connection." })[e.error] || "Voice input failed (" + e.error + ").");
    };
    rec.onend = () => { setListening(false); const t = textRef.current.trim(); textRef.current = ""; setText(""); if (t) ask(t); };
    try { textRef.current = ""; rec.start(); } catch { setStatus("Could not start the microphone. Please try again."); }
  };
  const saveCurrent = async () => {
    if (saving || busy || failure || saved) return;
    if (tl.scenes.some(s => !s.audio && !s.silent)) { setStatus("Saving requires recorded narration. Retry lesson generation before saving."); return; }
    setSaving(true);
    try { const item = await saveLesson({id:savedId.current,title:chapter.t,source:fname,scenes:tl.scenes,total:tl.total,caps,volume}); savedId.current=item.id; setSaved(true); setStatus("Saved to Saved Videos."); }
    catch(e){setStatus("Could not save video: "+e.message);}
    finally{setSaving(false);}
  };
  const exportMp4 = async () => {
    if (busy || failure || exporting != null || !tl.scenes.length) return;
    if (tl.scenes.some(s => !s.audio && !s.silent)) { setStatus("Export needs recorded narration for every scene. Retry lesson generation before exporting."); return; }
    playerRef.current && playerRef.current.pause();
    setExporting(0); setStatus("Rendering MP4 in your browser...");
    try {
      const props = { scenes: tl.scenes, caps, showImageCredits: true };
      const { getBlob } = await renderMediaOnWeb({
        composition: { id: COMP.id, component: Lesson, durationInFrames: tl.total, fps: COMP.fps, width: COMP.width, height: COMP.height, defaultProps: props },
        inputProps: props, container: "mp4", videoCodec: "h264", muted: false,
        onProgress: ({ progress }) => setExporting(progress),
      });
      const blob = await getBlob(), a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = (chapter.t || "lesson").replace(/\W+/g, "_") + ".mp4"; a.click();
      setStatus("MP4 saved. Check the downloaded video and narration.");
    } catch (e) { console.error(e); setStatus("MP4 export failed: " + (e && e.message ? e.message : e)); }
    setExporting(null);
  };

  const ids = tl.scenes.map((s, i) => i).filter((i) => tl.scenes[i].k !== "a");
  let c = 0; ids.forEach((id, n) => { if (id <= si) c = n; });
  const cs = tl.scenes[si];

  return (
    <>
    {(busy || failure) && <GenerationDialog busy={busy} failure={failure} waiting={waiting} onRetry={()=>setRetry(n=>n+1)} onCancel={onCancel} />}
    <div style={{display: busy || failure ? "none" : undefined}}>
    <section className="scr on" id="s3"><div className="w3">
      <div className={"top" + (busy || failure ? " preparing" : "")}><div>
        <div className="stage" ref={stageRef}>
          <div className="sh">
            <span className="pill">{chapter.kind === "topic" ? "TOPIC" : "CHAPTER"} {String(cur + 1).padStart(2, "0")}</span><b>{chapter.t}</b><i>AI Generated Lesson</i>
            <button className={"sv" + (saved ? " on" : "")} disabled={saving || saved || !!busy || !!failure} onClick={saveCurrent}>{saving ? "Saving…" : saved ? <><I n="bookmark-fill" /> Saved</> : <><I n="bookmark" /> Save Video</>}</button>
          </div>
          <div className="playerwrap">
            <Player ref={playerRef} component={Lesson} inputProps={inputProps} durationInFrames={tl.total}
              compositionWidth={COMP.width} compositionHeight={COMP.height} fps={COMP.fps}
              controls={false} clickToPlay={false} acknowledgeRemotionLicense style={{ width: "100%" }} />

          </div>
          <video id="pip" ref={pipRef} autoPlay muted playsInline style={{ display: stream ? "block" : "none" }} />
          <div className="cb">
            <button className="pp" disabled={!!busy || !!failure} onClick={toggle} aria-label="Play or pause"><I n={playing ? "pause-fill" : "play-fill"} /></button>
            <span className="tm">{fmt(frame / COMP.fps)}</span>
            <div id="bar" onClick={(e) => { const n = e.target.dataset.n; if (n !== undefined) seek(tl.scenes[+n].from); }}>
              {tl.scenes.map((s, n) => {
                const pct = Math.min(100, Math.max(0, ((frame - s.from) / s.frames) * 100));
                return <i key={n} data-n={n} className={n < si ? "d" : ""} style={n === si ? { background: `linear-gradient(90deg,#fff ${pct}%,rgba(255,255,255,.3) 0)` } : undefined} />;
              })}
            </div>
            <span className="tm">{fmt(tl.total / COMP.fps)}</span>
            <button className="fs" onClick={fullscreen} aria-label="Fullscreen"><I n="arrows-fullscreen" /></button>
          </div>
        </div>
        <div className="stp">
          <span className="lab">Topics:</span>
          {ids.map((id, n) => (
            <button key={id} className={"st " + (n < c ? "d" : n === c ? "n" : "")} onClick={() => seek(tl.scenes[id].from)}>
              <span className="c">{n < c ? <I n="check-lg" /> : n + 1}</span>
              {tl.scenes[id].k === "i" ? "Overview" : tl.scenes[id].lb || shortLabel(tl.scenes[id].say)}
            </button>
          ))}
        </div>
        <div className="opts">
          <button className={"chip pri" + (listening ? " live" : "")} onClick={listen}><I n="soundwave" /> Voice Ask &amp; Learn</button>
          <button className={"chip" + (stream ? " on" : "")} onClick={camera}><I n="camera-video" /> Camera</button>
          <button className={"chip" + (caps ? " on" : "")} onClick={() => setCaps(!caps)}><I n="badge-cc" /> Captions</button>
<label className="teacher-control">

  <svg
    className="control-icon"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m5 8 6 6" />
    <path d="m4 14 6-6 2-3" />
    <path d="M2 5h12" />
    <path d="M7 2v3" />
    <path d="m14 22 5-10 5 10" />
    <path d="M16 18h6" />
  </svg>

  <span className="control-label">Ask in</span>

  <span className="control-divider" />

  <div className="control-select">
    <select
      value={questionLang}
      onChange={e => setQuestionLang(e.target.value)}
      aria-label="Question language"
    >
      <option value="en-IN">English</option>
      <option value="ta-IN">Tamil</option>
    </select>
  </div>

</label>
          <label className="chip">Volume <input aria-label="Teacher volume" type="range" min="0" max="1" step="0.05" value={volume} onChange={e => setVolume(Number(e.target.value))} /> {Math.round(volume * 100)}%</label>
<label className="teacher-control">

  <svg
    className="control-icon"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
  >
    <path d="M2 10v4" />
    <path d="M6 6v12" />
    <path d="M10 3v18" />
    <path d="M14 7v10" />
    <path d="M18 5v14" />
    <path d="M22 10v4" />
  </svg>

  <span className="control-label">AI Teacher</span>

  <span className="control-divider" />

  <div className="control-select">
    <select
      value={rate}
      onChange={e => setRate(Number(e.target.value))}
      aria-label="Teacher speed"
    >
      {[0.7, 0.8, 0.9, 1, 1.1, 1.2].map(r => (
        <option key={r} value={r}>
          {r.toFixed(1)}×
        </option>
      ))}
    </select>
  </div>

</label>         <button className="chip" onClick={() => { setVoiceMode(false); document.getElementById("q").focus(); }}><I n="question-circle" /> Ask Questions</button>
          <button className="chip" onClick={sim}><I n="sliders" /> Interactive Example</button>
          <button className="chip" onClick={exportMp4} disabled={exporting != null}><I n="film" /> {exporting == null ? "Export MP4" : `Rendering ${Math.round(exporting * 100)}%`}</button>
        </div>
      </div>

      <div id="chat" className={voiceMode ? "voice" : ""}>
        <div className="ch"><h3>Interactive Questions</h3>
          <div className="tg"><button className={voiceMode ? "on" : ""} onClick={() => setVoiceMode(true)}>Voice</button><button className={voiceMode ? "" : "on"} onClick={() => setVoiceMode(false)}>Chat</button></div>
        </div>
        <div id="log" ref={logRef}>
          {log.map((m, i) => <React.Fragment key={i}><div className={"who" + (m.u ? " u" : "")}>{m.u ? "You" : "AI Tutor"}</div><div className={"m" + (m.u ? " u" : "")}><TutorMessage m={m}/></div></React.Fragment>)}
        </div>
        <div className="ir">
          <input id="q" value={text} disabled={asking} placeholder="Ask a question or follow-up..." aria-label="Question"
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { ask(text); setText(""); } }} />
          <button className={"ib" + (listening ? " live" : "")} onClick={listen} aria-label="Speak"><I n="mic-fill" /></button>
          <button className="ib go" disabled={asking} onClick={() => { ask(text); setText(""); }} aria-label="Send"><I n="arrow-up" /></button>
        </div>
        <div id="vstat" className="vstat" aria-live="polite">{status}</div>
        <div className="vm"><button className={"ib" + (listening ? " live" : "")} onClick={listen} aria-label="Speak"><I n="mic-fill" /></button><span>{status || "Tap to speak your question"}</span></div>
      </div></div>

      <div className="ac"><h2>All Chapters</h2><span>{chapters.length} Chapters · {chapters.reduce((a, c) => a + c.m, 0)} mins total</span></div>
      <div className="grid">
        {chapters.map((ch, i) => (
          <button key={i} className={"g" + (i === cur ? " cur" : "")} onClick={() => onSelect(i)}>
            <div><small>{ch.kind === "topic" ? "Topic" : "Chapter"} {String(i + 1).padStart(2, "0")} · {ch.m} min</small><h3>{ch.t}</h3><p>{ch.d}</p></div>
            <span className="pl">{i === cur ? <><I n="soundwave" /> Current</> : <><I n="play-fill" /> Play</>}</span>
          </button>
        ))}
      </div>
    </div></section>
    </div></>
  );
}

function GenerationDialog({busy,failure,waiting,onRetry,onCancel}) {
  const ref = useRef(null);
  useEffect(()=>{const d=ref.current; d.showModal(); return ()=>d.close();},[]);
  return <dialog ref={ref} className="generation-dialog" aria-label="Preparing video lesson" onCancel={e=>{e.preventDefault();onCancel();}}>
    <button className="generation-close" onClick={onCancel} aria-label="Cancel generation">×</button>
    <div className="generation-body" role="status" aria-live="polite">
      {failure ? <><span className="generation-error"><I n={navigator.onLine ? "exclamation-triangle" : "wifi"}/></span><h2>{navigator.onLine ? "Unable to create video" : "No internet connection"}</h2><p>{failure}</p><button className="btn" onClick={onRetry}>↻ Retry</button></> : <><span className="lesson-spinner"/><h2>Creating your video...</h2><p>{busy}</p><div className="generation-progress"><span/></div><p>{waiting > 2 ? "Still preparing your lesson. Please wait." : "Your video will play automatically when ready."}</p></>}
    </div>
  </dialog>;
}
