// Scene model shared by the React UI and the Remotion composition.
export const FPS = 30;
export const LANGS = [
  { code: "en-IN", label: "English", name: "English" },
  { code: "ta-IN", label: "தமிழ்", name: "Tamil" },
  { code: "ta-IN", label: "Tanglish", name: "Tanglish" },
];
export const ICON_LIST = ["sun","tree","droplet","cloud","cloud-rain","lightning-charge","cpu","database","people","person","heart-pulse","activity","shield-lock","lock","graph-up","bar-chart","book","mortarboard","lightbulb","gear","rocket-takeoff","bank","cart","currency-dollar","hospital","camera","mic","chat-dots","globe","wifi","phone","laptop","building","truck","car-front","thermometer-half","magnet","bullseye","flag","trophy","star","check-circle","x-circle","calculator","pencil","eye","translate","music-note","image","film","robot","diagram-3","puzzle","search","bricks","water","wind","clipboard-data","envelope","clock","house","tools","palette","map","compass","battery-charging","plug","fire","moon","bug","flower1","emoji-smile","exclamation-triangle","question-circle","arrow-repeat","file-earmark-text","journal-text","speedometer2","wallet2","box-seam","shop","hand-thumbs-up"];
export const safeIcon = (n) => (ICON_LIST.includes(n) ? n : "lightbulb");
const ICONS = ["lightbulb", "search", "puzzle", "gear", "pin-angle", "bullseye"];

export const SAMPLE = [
  { t: "Photosynthesis", m: 12, d: "How plants turn sunlight, water and carbon dioxide into food and oxygen.",
    p: ["Plants make their own food using sunlight, water and carbon dioxide.","Chlorophyll in the leaves absorbs sunlight, mostly red and blue light.","Oxygen is released as a by-product and glucose is stored as energy."],
    ta: ["தாவரங்கள் சூரிய ஒளி, நீர், கார்பன் டை ஆக்சைடு மூலம் உணவு தயாரிக்கின்றன.","இலைகளில் உள்ள பச்சையம் சூரிய ஒளியை உறிஞ்சுகிறது.","ஆக்சிஜன் வெளியேறுகிறது, குளுக்கோஸ் ஆற்றலாக சேமிக்கப்படுகிறது."], i: ["sun","tree","wind"] },
  { t: "Newton’s Laws of Motion", m: 15, d: "Three simple laws that explain why objects move, stop or change direction.",
    p: ["An object stays at rest or in motion unless a force acts on it.","Force equals mass times acceleration, so heavier things need more force.","Every action has an equal and opposite reaction."],
    ta: ["விசை செயல்படாத வரை பொருள் ஓய்விலோ இயக்கத்திலோ இருக்கும்.","விசை = நிறை × முடுக்கம்.","ஒவ்வொரு செயலுக்கும் சமமான எதிர்ச்செயல் உண்டு."], i: ["bricks","rocket-takeoff","bullseye"] },
  { t: "The Water Cycle", m: 10, d: "How water travels between oceans, clouds and land again and again.",
    p: ["The sun heats oceans and lakes, and water evaporates into vapour.","Vapour cools in the sky and condenses into clouds.","Rain and snow bring the water back to the ground."],
    ta: ["சூரியன் நீரை ஆவியாக்குகிறது.","ஆவி குளிர்ந்து மேகங்களாக மாறுகிறது.","மழையாக நீர் மீண்டும் நிலத்துக்கு வருகிறது."], i: ["water","cloud","cloud-rain"] },
].map((c) => ({ ...c, x: c.p.join(" ") }));

// Standard (offline) lesson built straight from the chapter text.
export function buildScenes(c, li) {
  const own = !(LANGS[li].code === "ta-IN" && c.ta);
  const L = own ? c.p : c.ta;
  return [
    { k: "i", say: c.t + (c.d ? ". " + c.d : ""), title: c.t },
    ...L.map((x, n) => ({
      k: "p", n, txt: x,
      say: x + (own && c.e && c.e[n] ? " " + c.e[n] : "") + (own && c.ex && c.ex[n] ? " For example, " + c.ex[n].replace(/^./, (m) => m.toLowerCase()) : ""),
      ex: own && c.ex ? c.ex[n] : "",
      lb: own && c.lb ? c.lb[n] : null,
      icon: (c.i && c.i[n]) || ICONS[n % 6],
    })),
  ];
}

// Map a scene to a visual descriptor (type + items) the Remotion visuals understand.
function normalizeVisual(v) {
  if (!v || typeof v !== "object" || !["flow","cycle","compare","network","backprop","cluster","agent","demonstration"].includes(v.type)) return {};
  const items = Array.isArray(v.items) ? v.items.filter(x=>x && typeof x.label==="string").slice(0,5).map(x=>({label:x.label,imagePrompt:typeof x.imagePrompt==="string"?x.imagePrompt:"",icon:safeIcon(x.icon),points:Array.isArray(x.points)?x.points.filter(p=>typeof p==="string").slice(0,3):[]})) : [];
  if (["flow","cycle","compare","demonstration"].includes(v.type) && items.length<2) return {};
  return {type:v.type,caption:typeof v.caption==="string"?v.caption:"",items};
}
export function pickVisual(s) {
  if (s.vis && s.vis.type) return s.vis;
  const t = ((s.lb || "") + " " + (s.txt || "")).toLowerCase();
  const flow = (a, b, c) => ({ type: "flow3", items: [{ label: a }, { label: b }, { label: c }] });
  if (s.k === "i") return { type: "icon", icon: "book" };
  if (s.k === "a") return { type: "icon", icon: s.off ? "question-circle" : "mortarboard" };
  if (/summary/.test(t)) return { type: "recap" };
  if (/backpropag/.test(t)) return { type: "backprop" };
  if (/neuron|neural|activation|deep learning|layer/.test(t)) return { type: "network" };
  if (/unsupervised|cluster/.test(t)) return { type: "cluster" };
  if (/reinforcement/.test(t)) return { type: "agent" };
  if (/supervised/.test(t)) return flow("Labelled data", "Model", "Prediction");
  if (/history|1956/.test(t)) return { type: "timeline" };
  if (/health|medical/.test(t)) return { type: "scan" };
  if (/fraud|bank|financ/.test(t)) return flow("Transaction", "AI check", "Alert or approve");
  if (/educat|tutor|student/.test(t)) return flow("Student", "AI tutor", "Personal lesson");
  if (/bias|fair/.test(t)) return flow("Biased data", "AI model", "Unfair result");
  if (/privacy|security/.test(t)) return flow("Personal data", "Protection", "Safe AI");
  if (/transpar|account/.test(t)) return flow("Decision", "Explanation", "Trust");
  if (/future|generative/.test(t)) return flow("Prompt", "Generative AI", "Text, image, video");
  if (s.icon && !s.lb) return { type: "icon", icon: s.icon };
  return flow("Concept", s.lb || "Idea", "Real example");
}

export const sceneSeconds = (s) => (s.dur ? s.dur + 0.12 : Math.max(5, s.say.trim().split(/\s+/).length * 60 / 105 + 0.5, s.say.length * 0.066));
export const sceneFrames = (s) => Math.ceil(sceneSeconds(s) * FPS);

// Adds from/frames to every scene and returns the total length.
export function timeline(scenes) {
  let from = 0;
  const out = scenes.map((s) => {
    const frames = sceneFrames(s);
    const r = { ...s, from, frames, vis: pickVisual(s) };
    from += frames;
    return r;
  });
  return { scenes: out, total: Math.max(from, 1) };
}

export const fmt = (t) => String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(Math.floor(t % 60)).padStart(2, "0");
export const shortLabel = (t) => t.replace(/[.,;:!?]/g, "").split(/\s+/).slice(0, 2).join(" ");

// Calls the FastAPI endpoint: Gemini writes a TEACHING script (own words, analogies, examples), not a reading of the PDF.
async function fetchSection(chapter, langName, signal) {
  try {
    const r = await fetch("/api/lesson", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: chapter.t, text: (chapter.x || chapter.p.join(" ")).slice(0, 9000), language: langName }),
      signal,
    });
    if (!r.ok) {
      let detail = `HTTP ${r.status}`;
      try { const err = await r.json(); detail = err.detail || detail; } catch {}
      throw new Error(detail);
    }
    const j = await r.json();
    const sc = (j.scenes || []).filter((s) => s && typeof s.spoken === "string" && s.spoken.trim()).slice(0, 7).map((s, n) => ({
      k: "p", n, layout: s.layout, lb: String(s.title || "").slice(0, 60), txt: s.spoken, say: s.spoken,
      bul: Array.isArray(s.bullets) ? s.bullets.filter(x=>typeof x==="string").slice(0,3) : [], ex: typeof s.example==="string" ? s.example : "", examples: Array.isArray(s.examples) ? s.examples.filter(x=>typeof x==="string").slice(0,1) : [], think: typeof s.question==="string" ? s.question : "", vis: normalizeVisual(s.visual), ip: s.imagePrompt || "", search: s.imageKeywords || "",
    }));
    if (sc.length < 3) throw new Error("Gemini returned fewer than three lesson scenes.");
    const overview = typeof j.overview === "string" ? j.overview : "";
    const intro = { k: "i", title: chapter.t, overview, say: (overview || chapter.t), ip: j.coverImagePrompt || "" };
    return [intro, ...sc];
  } catch (err) {
    if (err && err.name === "AbortError") throw new Error("Lesson generation timed out. Please try again.");
    throw err;
  }
}

// Keep long sections intact by splitting at word boundaries, not truncating.
export async function fetchAiScenes(chapter, langName, signal) {
  const text = chapter.x || chapter.p.join(" ");
  const chunks = []; let part = "";
  for (const word of text.split(/\s+/)) {
    if (part && part.length + word.length > 7500) { chunks.push(part); part = ""; }
    part += (part ? " " : "") + word;
  }
  if (part) chunks.push(part);
  const out = [];
  for (let i=0;i<chunks.length;i++) {
    const scenes = await fetchSection({...chapter,x:chunks[i],t:chunks.length>1 ? `${chapter.t} — section ${i+1}` : chapter.t},langName,signal);
    out.push(...scenes);
  }
  return out;
}
