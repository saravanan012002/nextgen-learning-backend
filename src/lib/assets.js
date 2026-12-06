import { pickVisual } from "./scenes.js";
// Talks to the FastAPI backend for narration (Gemini voice), illustrations and tutor answers.
let healthP = null;
export function getHealth(force = false, signal) {
  if (!healthP || force) {
    healthP = fetch("/api/health", {signal}).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  }
  return healthP;
}

async function post(path, body, signal) {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (!r.ok) {
    let d = `HTTP ${r.status}`;
    try { const j = await r.json(); d = j.detail || d; } catch {}
    throw new Error(d);
  }
  return r;
}

const audioCache = new Map(), imageCache = new Map();

// Returns { url, dur } - dur is the narration length in seconds.
export async function ttsUrl(text, signal, language = "English", rate = 0.9) {
  const key = JSON.stringify([text, language, rate]);
  if (audioCache.has(key)) return audioCache.get(key);
  const blob = await (await post("/api/tts", { text, language, rate }, signal)).blob();
  const url = URL.createObjectURL(blob);
  const dur = await new Promise((res) => {
    const a = new Audio();
    a.preload = "metadata";
    a.onloadedmetadata = () => res(isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => res(0);
    a.src = url;
    setTimeout(() => res(0), 8000);
  });
  const out = { url, dur };
  if (dur > 0) audioCache.set(key, out);
  return out;
}

export async function imageUrl(prompt, signal, keywords = "", withCredit = false) {
  const key = JSON.stringify([prompt, keywords]);
  if (imageCache.has(key)) { const v = imageCache.get(key); return withCredit ? v : v.url; }
  const j = await (await post("/api/image", { prompt, keywords }, signal)).json();
  const url = `data:${j.mime};base64,${j.data}`;
  const out = {url, credit: [j.title, j.author, j.provider, j.license].filter(Boolean).join(" · "), source: j.source, licenseUrl: j.license_url};
  imageCache.set(key, out);
  return withCredit ? out : url;
}

export async function askAi(question, context, language, signal, history = []) {
  return (await post("/api/ask", { question, context, language, history }, signal)).json();
}

// Small worker pool: runs `fn(item, index)` with at most `n` running at once.
async function pool(items, n, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; await fn(items[i], i); }
  }));
}

// Records the narration of every scene. Returns the scenes with { audio, dur } filled in.
// A scene whose voice fails keeps no audio (the browser voice is used for it).
const STOP_RE = /quota|rate limit|paused|switched off|not available|permission|rejected|403|401/i;
export async function withAudio(scenes, onProgress, signal, language = "English", rate = 0.9, onAsset) {
  const out = scenes.map((s) => ({ ...s }));
  let done = 0, firstError = "", stop = false;
  await pool(out, 2, async (s,i) => {
    if (signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    if (!stop) {
      try { const a = await ttsUrl(s.say, signal, language, rate); if (a.dur > 0) { s.audio = a.url; s.dur = a.dur; onAsset?.(i,{audio:a.url,dur:a.dur}); } }
      catch (e) {
        if (e && e.name === "AbortError") throw e;
        firstError = firstError || String(e.message || e);
        if (STOP_RE.test(String(e.message || e))) stop = true;          // do not hammer Gemini once it said no
      }
    }
    onProgress && onProgress(++done, out.length);
  });
  return { scenes: out, error: firstError };
}

// Draws the illustrations in the background; calls onImage(index, dataUrl) as each one arrives.
export async function loadImages(scenes, onImage, signal, onProgress) {
  let firstError = "";
  const jobs = scenes.flatMap((s,i) => {
    const v = pickVisual(s);
    const items = ["demonstration", "flow", "cycle", "compare"].includes(v.type) ? (v.items || []).slice(0,4) : [];
    const style = "Single meaningful educational image, accurate concrete subject, clean composition, no text, no labels, no typography, no watermark, no borders or infographic panels.";
    if (items.length) return items.map((item,step) => ({s,i,step,prompt: `${item.imagePrompt || `Illustrate only ${item.label}: ${(item.points||[]).join('; ')}. Topic: ${s.lb||s.title||''}.`} ${style}`}));
    return s.ip ? [{s,i,prompt:`${s.ip} ${style}`}] : [];
  });
  let done = 0;
  await pool(jobs, 1, async ({ s, i, step, prompt }) => {
    if(signal?.aborted) throw new DOMException("Cancelled", "AbortError");
    try { const a = await imageUrl(prompt, signal, s.search || "", true); onImage(i, a.url, a.credit, a.source, a.licenseUrl, step); }
    catch (e) {
      if (e && e.name === "AbortError") throw e;
      firstError = firstError || String(e.message || e);
    } finally { onProgress?.(++done, jobs.length); }
  });
  return firstError;
}
