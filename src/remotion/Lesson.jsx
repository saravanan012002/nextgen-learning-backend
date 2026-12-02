import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, useCurrentFrame, interpolate } from "remotion";
import { Visual } from "./visuals.jsx";

export const COMP = { id: "Lesson", width: 1280, height: 640, fps: 30 };
const FONT = '"Plus Jakarta Sans", Inter, system-ui, sans-serif';
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };

// AI illustration with a slow "camera" move so the scene feels alive.
function Picture({ src, frames, f }) {
  const z = interpolate(f, [0, frames], [1.03, 1.16], clamp);
  const x = interpolate(f, [0, frames], [0, -2.5], clamp);
  return (
    <div style={{ borderRadius: 22, overflow: "hidden", boxShadow: "0 16px 44px rgba(0,0,0,.4)", aspectRatio: "16 / 10", background: "#12308f" }}>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z}) translateX(${x}%)` }} />
    </div>
  );
}

function Scene({ s, caps, volume, showImageCredits }) {
  const f = useCurrentFrame();
  const p = f / s.frames;
  const enter = interpolate(f, [0, 12], [0, 1], clamp);
  const show = (t) => interpolate(p, [t, t + 0.05], [0, 1], clamp);
  const sn = s.say.split(/(?<=[.!?])\s+/);
  let ac = 0, cap = sn[sn.length - 1];
  for (const z of sn) { ac += z.length; if (p * s.say.length <= ac) { cap = z; break; } }
  const small = { fontSize: 20, letterSpacing: ".1em", textTransform: "uppercase", opacity: 0.8 };
  const card = (t, o, children, color = "#ffb703") => (
    <div style={{ marginTop: 12, background: "rgba(255,255,255,.14)", borderLeft: `5px solid ${color}`, borderRadius: 12, padding: "12px 16px", fontSize: 19, lineHeight: 1.4, opacity: o, transform: `translateY(${(1 - o) * 12}px)` }}>
      <b style={{ display: "block", color, fontSize: 16, letterSpacing: ".08em", textTransform: "uppercase", marginBottom: 7 }}>{t}</b>{children}
    </div>
  );
  let right;
  if (s.k === "i") right = (
    <div>
      <div style={small}>Lesson</div>
      <h2 style={{ fontFamily: FONT, fontSize: 54, lineHeight: 1.1, margin: "10px 0 0", color: "#fff" }}>{s.title}</h2>
      {s.overview ? <p style={{ fontSize: 28, lineHeight: 1.4, marginTop: 20, opacity: show(0.15) }}>{s.overview}</p> : null}
    </div>
  );
  else if (s.k === "p" && s.bul && s.bul.length) right = (
    <div>
      <div style={small}>Key points</div>
      <h2 style={{ fontFamily: FONT, fontSize: 36, lineHeight: 1.2, fontWeight: 800, margin: "8px 0 18px", color: "#fff" }}>{s.lb}</h2>
      {s.bul.map((b, n) => {
        const o = show(0.08 + n * 0.17);
        return (
          <div key={n} style={{ display: "flex", gap: 14, fontSize: 21, lineHeight: 1.3, marginBottom: 9, opacity: o, transform: `translateX(${(1 - o) * -18}px)` }}>
            <span style={{ flex: "none", width: 12, height: 12, borderRadius: 6, background: "#ffb703", marginTop: 12 }} />{b}
          </div>
        );
      })}
      {(s.examples?.length ? s.examples : s.ex ? [s.ex] : []).slice(0,1).map((x,i)=><React.Fragment key={i}>{card(`Example ${i+1}`, show(0.48+i*0.2), x)}</React.Fragment>)}
      {s.think ? card("Think about it", show(0.8), s.think, "#7dd3fc") : null}
    </div>
  );
  else if (s.k === "p") right = (
    <div>
      <div style={small}>{s.lb || "Key idea"}</div>
      <h2 style={{ fontFamily: FONT, fontSize: 38, lineHeight: 1.3, fontWeight: 700, margin: "12px 0", color: "#fff" }}>{s.txt}</h2>
      {s.ex ? card("Example", show(0.33), s.ex) : null}
    </div>
  );
  else right = (
    <div>
      <div style={small}>{s.sim ? "Try it yourself" : "You asked"}</div>
      <p style={{ fontSize: 30, fontWeight: 600, margin: "8px 0 18px" }}>{s.q}</p>
      <div style={small}>{s.sim ? "Prompt" : s.off ? "Not in this PDF" : "Answer"}</div>
      <p style={{ fontSize: s.ex ? 28 : 32, lineHeight: 1.35, margin: "8px 0" }}>{s.txt ? s.txt.slice(0,240) + (s.txt.length>240 ? "…" : "") : s.say}</p>
      {(s.examples?.length ? s.examples : s.ex ? [s.ex] : []).slice(0,2).map((x,i)=><React.Fragment key={i}>{card(`Example ${i+1}`,show(0.35+i*0.25),x)}</React.Fragment>)}
    </div>
  );
  return (
    <AbsoluteFill style={{ color: "#fff", fontFamily: "Inter, system-ui, sans-serif", opacity: 1, background: "linear-gradient(135deg,#071b36,#174b75)" }}>
      {s.audio ? <Audio src={s.audio} volume={volume} /> : null}
      <div style={{ position: "absolute", inset: caps ? "24px 42px 100px 42px" : "24px 42px 24px 42px", display: "grid", gridTemplateColumns: s.k === "i" && !s.img ? "1fr" : s.img ? "1.15fr 1fr" : "1fr 1.3fr", gap: 36, alignItems: "center" }}>
        {(s.k !== "i" || s.img) && <div>{s.img ? <><Picture src={s.img} frames={s.frames} f={f} />{showImageCredits && s.imageCredit && <div style={{fontSize: 14, marginTop: 5}}>{s.imageCredit}{s.imageSource && <div style={{fontSize: 10, overflowWrap: "anywhere"}}>{s.imageSource}</div>}{s.imageLicenseUrl && <div style={{fontSize: 10, overflowWrap: "anywhere"}}>{s.imageLicenseUrl}</div>}</div>}</> : <Visual v={s.vis} />}</div>}
        {right}
      </div>
      {caps ? (
        <div style={{ position: "absolute", left: 80, right: 80, bottom: 12, textAlign: "center", background: "rgba(9,24,43,.58)", backdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,.20)", boxShadow: "0 4px 20px rgba(0,0,0,.18)", textShadow: "0 1px 4px #000", padding: "10px 18px", borderRadius: 12, fontSize: 21, lineHeight: 1.35, zIndex: 5 }}>{cap}</div>
      ) : null}
    </AbsoluteFill>
  );
}

// Remotion composition: one <Sequence> per scene (picture + narration audio + captions).
// The same component feeds the in-page <Player> and the browser MP4 export.
export function Lesson({ scenes, caps = true, volume = 1, showImageCredits = false }) {
  return (
    <AbsoluteFill>
      {scenes.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={s.frames} premountFor={Math.min(30,s.frames)}>
          <Scene s={s} caps={caps} volume={volume} showImageCredits={showImageCredits} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
