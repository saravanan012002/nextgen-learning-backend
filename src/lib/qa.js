// Tiny TF-IDF style retriever so answers come only from the uploaded PDF.
const STOP = new Set("the a an is are was were of to in and or what why how does do did it its this that for with on as by be can could would should about tell me explain please give who which when where today now from at into than then there their they you your i my we our".split(" "));
const stem = (w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w);
const toks = (s) => (s.toLowerCase().match(/[a-z0-9஀-௿]+/g) || []).filter((w) => !STOP.has(w)).map(stem);

let IDX = [], DF = {}, NS = 1;
export function buildIndex(chapters) {
  IDX = []; DF = {};
  chapters.forEach((c, ci) => (c.x || c.p.join(" ")).split(/(?<=[.!?])\s+/).forEach((s, k, a) => {
    const t = new Set(toks(s));
    if (t.size) { IDX.push({ ci, s, t, nx: a[k + 1] || "" }); t.forEach((w) => (DF[w] = (DF[w] || 0) + 1)); }
  }));
  NS = IDX.length || 1;
}
const idf = (w) => Math.log(1 + NS / ((DF[w] || 0) + 0.5));
export function answer(q, cur) {
  const qt = [...new Set(toks(q))];
  if (!qt.length || !IDX.length) return null;
  const T = qt.reduce((a, w) => a + idf(w), 0);
  let best = null, bs = 0;
  IDX.forEach((e) => {
    let m = 0, hit = 0;
    qt.forEach((w) => { if (e.t.has(w)) { m += idf(w); hit++; } });
    if (e.ci === cur) m *= 1.15;
    const r = m / T;
    if (hit / qt.length > 0.5 && r > bs) { bs = r; best = e; }
  });
  return best && bs >= 0.4 ? { ci: best.ci, text: (best.s + (best.nx && best.s.length < 150 ? " " + best.nx : "")).slice(0, 330) } : null;
}
