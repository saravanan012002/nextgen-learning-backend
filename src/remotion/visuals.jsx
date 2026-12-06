import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { safeIcon } from "../lib/scenes.js";

const Y = "#ffb703", W = "#fff";
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const useT = () => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps; };
const loop = (t, p, d = 0) => (((t - d) % p) + p) % p / p;
const esc = (s, n) => String(s ?? "").slice(0, n);

const Svg = ({ children }) => (
  <svg viewBox="0 0 240 190" style={{ width: "100%", height: "auto", overflow: "visible" }} role="img" aria-label="Animated explanation">{children}</svg>
);
const Tx = ({ x, y, size = 11, op = 1, w = 600, children, fill = W }) => (
  <text x={x} y={y} fill={fill} fillOpacity={op} textAnchor="middle" style={{ font: `${w} ${size}px Inter, sans-serif` }}>{children}</text>
);
const Ico = ({ n, x, y, s, fill = W, opacity = 1 }) => (
  <svg x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 16 16" fill={fill} opacity={opacity}><use href={`#bi-${safeIcon(n)}`} /></svg>
);
const two = (t) => { const w = t.split(" "); if (w.length < 2 || t.length < 9) return [t]; const m = Math.ceil(w.length / 2); return [w.slice(0, m).join(" "), w.slice(m).join(" ")]; };
const pointAlong = (pts, p) => {
  const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = p * segs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i]) { const k = segs[i] ? d / segs[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; }
    d -= segs[i];
  }
  return pts[pts.length - 1];
};
// 0→1→0 pulse used for glowing neurons
const pulse = (p) => (p < 0.15 ? p / 0.15 : p < 0.5 ? 1 - (p - 0.15) / 0.35 : 0);
const pop = (t, a) => clamp01((t - a * 6) / 0.48);

export function Icon({ icon }) {
  const t = useT();
  const k = loop(t, 2.4);
  return (
    <Svg>
      <circle cx="120" cy="90" r={30 + 32 * k} fill="none" stroke={W} strokeOpacity={0.7 * (1 - k)} strokeWidth="2" />
      <Ico n={icon} x={120} y={90} s={64} />
    </Svg>
  );
}

export function Network({ back }) {
  const t = useT();
  const L = [3, 4, 2], xs = [45, 120, 195];
  const ys = (n) => Array.from({ length: n }, (_, i) => 92 + (i - (n - 1) / 2) * 34);
  const lines = [];
  for (let a = 0; a < 2; a++) ys(L[a]).forEach((y1, i) => ys(L[a + 1]).forEach((y2, j) => lines.push(<line key={`${a}-${i}-${j}`} x1={xs[a]} y1={y1} x2={xs[a + 1]} y2={y2} stroke="rgba(255,255,255,.28)" />)));
  return (
    <Svg>
      {lines}
      {L.map((n, li) => ys(n).map((y, i) => {
        const d = (back ? 2 - li : li) * 0.7, p = pulse(loop(t, 2.4, d));
        return <circle key={`${li}-${i}`} cx={xs[li]} cy={y} r={10 + 3 * p} fill={back ? Y : W} fillOpacity={0.25 + 0.75 * p} />;
      }))}
      <Tx x={120} y={176}>{back ? "Error flows backward" : "Signal flows forward"}</Tx>
    </Svg>
  );
}

export function Flow3({ items }) {
  const t = useT();
  const xs = [4, 87, 170];
  const T = [0, 1, 2].map((i) => esc(items?.[i]?.label, 22));
  const [px] = pointAlong([[37, 92], [120, 92], [203, 92]], loop(t, 3));
  return (
    <Svg>
      {xs.map((x, i) => {
        const ls = two(T[i]);
        return (
          <g key={i}>
            <rect x={x} y={64} width={66} height={56} rx={10} fill="rgba(255,255,255,.14)" stroke={W} />
            {ls.map((l, k) => <Tx key={k} x={x + 33} y={ls.length > 1 ? 88 + k * 14 : 96} size={10.5}>{l}</Tx>)}
          </g>
        );
      })}
      <line x1="70" y1="92" x2="87" y2="92" stroke={W} strokeWidth="2" />
      <line x1="153" y1="92" x2="170" y2="92" stroke={W} strokeWidth="2" />
      <circle cx={px} cy="92" r="6" fill={Y} />
      <Tx x={120} y={160} op={0.85}>Step by step</Tx>
    </Svg>
  );
}

export function Cluster() {
  const t = useT();
  const C = [[55, 70, W], [120, 128, Y], [185, 70, "#9ec1ff"]];
  const k = loop(t, 4.5);
  const m = interpolate(k, [0, 0.4, 0.85, 1], [0, 1, 1, 0]);
  return (
    <Svg>
      {Array.from({ length: 15 }, (_, i) => {
        const c = C[i % 3], sx = ((i * 53) % 200) + 20, sy = ((i * 37) % 110) + 30;
        const ex = c[0] + ((i * 17) % 30) - 15, ey = c[1] + ((i * 29) % 30) - 15;
        return <circle key={i} cx={sx + (ex - sx) * m} cy={sy + (ey - sy) * m} r="6" fill={c[2]} />;
      })}
      <Tx x={120} y={180}>Similar items group together</Tx>
    </Svg>
  );
}

export function Agent() {
  const t = useT();
  const pts = [[30, 140], [90, 140], [90, 90], [150, 90], [150, 60], [200, 60]];
  const k = loop(t, 4), [x, y] = pointAlong(pts, k);
  const rw = interpolate(k, [0, 0.7, 0.8, 0.95, 1], [0, 0, 1, 1, 0]);
  return (
    <Svg>
      <path d="M30 140 L90 140 L90 90 L150 90 L150 60 L200 60" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="3" strokeDasharray="4 5" />
      <Tx x={205} y={68} size={26} fill={Y}>★</Tx>
      <circle cx={x} cy={y} r="9" fill={W} />
      <Tx x={195} y={34} op={rw}>+1 reward</Tx>
      <Tx x={120} y={176}>Agent learns from rewards</Tx>
    </Svg>
  );
}

export function Timeline() {
  const t = useT();
  const P = [[30, "1956", "Dartmouth"], [90, "1997", "Deep Blue"], [150, "2012", "Deep learning"], [210, "2016", "AlphaGo"]];
  const k = loop(t, 5), cx = interpolate(k, [0, 0.8, 0.9, 1], [30, 210, 210, 30]);
  return (
    <Svg>
      <line x1="20" y1="100" x2="222" y2="100" stroke={W} strokeWidth="2" />
      {P.map((q) => (
        <g key={q[1]}>
          <circle cx={q[0]} cy="100" r="6" fill={W} />
          <Tx x={q[0]} y={124}>{q[1]}</Tx>
          <Tx x={q[0]} y={76} size={9.5} op={0.85}>{q[2]}</Tx>
        </g>
      ))}
      <circle cx={cx} cy="100" r="9" fill={Y} />
      <Tx x={120} y={170}>AI timeline</Tx>
    </Svg>
  );
}

export function Scan() {
  const t = useT();
  const k = loop(t, 3), y = interpolate(k, [0, 0.5, 1], [34, 144, 34]);
  const r = 9 + 3 * Math.sin(loop(t, 1.6) * 2 * Math.PI);
  return (
    <Svg>
      <rect x="60" y="30" width="120" height="120" rx="12" fill="rgba(255,255,255,.12)" stroke={W} />
      <ellipse cx="120" cy="90" rx="34" ry="42" fill="rgba(255,255,255,.18)" />
      <circle cx="132" cy="84" r={r} fill={Y} />
      <rect x="62" y={y} width="116" height="3" fill="#bcd0ff" />
      <Tx x={120} y={174}>AI highlights the problem area</Tx>
    </Svg>
  );
}

export function Recap() {
  const t = useT();
  return (
    <Svg>
      {[0, 1, 2].map((i) => {
        const x = 50 + i * 70, k = loop(t, 5, i * 0.6);
        const r = interpolate(k, [0, 0.1, 0.9, 1], [0, 20, 20, 0]);
        const o = interpolate(k, [0, 0.12, 0.9, 1], [0, 1, 1, 0]);
        return (
          <g key={i}>
            <circle cx={x} cy="88" r={r} fill={W} />
            <Ico n="check-lg" x={x} y={88} s={24} fill="#1d4ed8" opacity={o} />
          </g>
        );
      })}
      <Tx x={120} y={150}>Quick recap</Tx>
    </Svg>
  );
}

const Cap = ({ v }) => (v.caption ? <Tx x={120} y={182} op={0.85}>{esc(v.caption, 40)}</Tx> : null);

export function Cycle({ v }) {
  const t = useT();
  const it = v.items.slice(0, 5), n = it.length;
  const ang = loop(t, 5) * 2 * Math.PI - Math.PI / 2;
  return (
    <Svg>
      <circle cx="120" cy="88" r="52" fill="none" stroke="rgba(255,255,255,.35)" strokeDasharray="4 5" strokeWidth="2" />
      {it.map((q, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n, x = 120 + 52 * Math.cos(a), y = 88 + 52 * Math.sin(a);
        return (
          <g key={i} opacity={pop(t, i * 0.14)}>
            <circle cx={x} cy={y} r="21" fill="#2447b8" stroke={W} />
            <Ico n={q.icon} x={x} y={y} s={24} />
            <Tx x={x} y={y + (Math.sin(a) > 0.3 ? 35 : -27)} size={10.5}>{esc(q.label, 16)}</Tx>
          </g>
        );
      })}
      <circle cx={120 + 52 * Math.cos(ang)} cy={88 + 52 * Math.sin(ang)} r="6" fill={Y} />
      <Cap v={v} />
    </Svg>
  );
}

export function Compare({ v }) {
  const t = useT();
  return (
    <Svg>
      <Tx x={120} y={70} size={16} fill={Y}>VS</Tx>
      {[0, 1].map((i) => {
        const q = v.items[i], x = i ? 180 : 60;
        return (
          <g key={i} opacity={pop(t, i * 0.3)}>
            <Ico n={q.icon} x={x} y={42} s={38} />
            <Tx x={x} y={82} size={10.5}>{esc(q.label, 16)}</Tx>
            {(q.points || []).slice(0, 3).map((s, k) => <Tx key={k} x={x} y={104 + k * 16} size={9.5} w={400}>{esc(s, 24)}</Tx>)}
          </g>
        );
      })}
      <Cap v={v} />
    </Svg>
  );
}

export function IconFlow({ v }) {
  const t = useT();
  const raw = (v.items || []).slice(0, 4);
  const L = raw.length >= 2 ? raw : [{ icon: "lightbulb", label: "Idea" }, { icon: "check-circle", label: "Result" }];
  const n = L.length, w = 240 / n;
  const cx = interpolate(loop(t, 4), [0, 1], [w / 2, 240 - w / 2]);
  return (
    <Svg>
      {L.map((q, i) => {
        const x = w * i + w / 2;
        return (
          <g key={i} opacity={pop(t, i * 0.15)}>
            <rect x={x-26} y="47" width="52" height="78" rx="9" fill="#214b70" stroke="#75b9df" strokeWidth="0.8" /><rect x={x-18} y="53" width="36" height="3" rx="1.5" fill={Y}/><Tx x={x} y={117} size={8} fill="#b9d9ef">{i+1}</Tx>
            <Ico n={q.icon} x={x} y={84} s={30} />
            <Tx x={x} y={143} size={10.5}>{esc(q.label, 16)}</Tx>
            {i < n - 1 && <Tx x={x + w / 2} y={89} size={16}>›</Tx>}
          </g>
        );
      })}
      <circle cx={cx} cy="84" r="6" fill={Y} />
      <Cap v={v} />
    </Svg>
  );
}

// Progressive, scene-length demonstration driven by safe structured data.
export function Demonstration({ v, images }) {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const items = (v.items || []).slice(0, 4);
  const progress = Math.min(0.999, f / Math.max(1, durationInFrames - 1));
  const active = Math.floor(progress * items.length);
  if (!items.length) return <Icon icon="lightbulb" />;
  const item = items[active];
  return <Svg>
    <rect x="5" y="5" width="230" height="180" rx="14" fill="#10264e" stroke="#789ad1" />
    {items.map((q,i) => <g key={i}>
      <rect x={12+i*216/items.length} y="14" width={216/items.length-5} height="5" rx="2" fill={i<=active?Y:'#415675'}/>
    </g>)}
    <circle cx="120" cy="66" r="34" fill="#254a79" stroke={Y} strokeWidth="1.5" />
    {images?.[active] ? <image href={images[active]} x="65" y="28" width="110" height="76" preserveAspectRatio="xMidYMid meet"/> : <Ico n={item.icon} x={120} y={66} s={38}/>}
    {two(esc(item.label,34)).map((line,i)=><Tx key={i} x={120} y={113+i*13} size={13}>{line}</Tx>)}
    {(item.points || []).slice(0,2).map((line,i)=><Tx key={i} x={120} y={146+i*13} size={10} fill="#c5dcff">{esc(line,38)}</Tx>)}
    <Tx x={120} y={177} size={9} fill={Y}>{active+1} / {items.length} · {esc(v.caption,30)}</Tx>
  </Svg>;
}

export function Visual({ v, images }) {
  const it = v.items || [];
  if (images && ["flow","cycle","compare"].includes(v.type)) return <Demonstration v={v} images={images} />;
  switch (v.type) {
    case "demonstration": return <Demonstration v={v} images={images} />;
    case "icon": return <Icon icon={v.icon || "lightbulb"} />;
    case "recap": return <Recap />;
    case "timeline": return <Timeline />;
    case "scan": return <Scan />;
    case "network": return <Network />;
    case "backprop": return <Network back />;
    case "cluster": return <Cluster />;
    case "agent": return <Agent />;
    case "flow3": return <Flow3 items={it} />;
    case "cycle": return it.length >= 3 ? <Cycle v={v} /> : <IconFlow v={v} />;
    case "compare": return it.length >= 2 ? <Compare v={v} /> : <IconFlow v={v} />;
    default: return <IconFlow v={v} />;
  }
}
