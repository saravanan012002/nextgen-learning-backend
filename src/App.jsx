import React, { useEffect, useState } from "react";
import sprite from "./lib/sprite.js";
import { I } from "./lib/ui.jsx";
import Upload from "./screens/Upload.jsx";
import Chapters from "./screens/Chapters.jsx";
import SavedVideos from "./screens/SavedVideos.jsx";
import Classroom from "./screens/Classroom.jsx";
import { buildIndex } from "./lib/qa.js";

export default function App() {
  const [screen, setScreen] = useState(1);
  const [chapters, setChapters] = useState([]);
  const [fname, setFname] = useState("");
  const [cur, setCur] = useState(-1);
  const [nonce, setNonce] = useState(0);

  useEffect(() => { window.scrollTo(0, 0); }, [screen]);
  const loaded = (ch, name) => { buildIndex(ch); setChapters(ch); setFname(name); setCur(-1); setScreen(2); };
  const ready = React.useCallback(() => setScreen(3), []);
  const play = (i) => { setCur(i); setNonce((n) => n + 1); setScreen(2); };

  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: sprite }} />
      <header>
        <div className="logo">NextGen Learning</div>
        <nav>
          <button className={screen === 1 ? "on" : ""} onClick={() => { setCur(-1); setScreen(1); }}>1. Upload PDF</button>
          <button className={screen === 2 ? "on" : ""} disabled={!chapters.length} onClick={() => { setCur(-1); setScreen(2); }}>2. Chapters</button>
          <button className={cur >= 0 ? "on" : ""} disabled={cur < 0} onClick={() => play(cur)}>3. Video Classroom</button>
          <button className={screen === 4 ? "on" : ""} onClick={() => { setCur(-1); setScreen(4); }}><I n="bookmark" /> Saved Videos</button>
        </nav>
        <div className="av" aria-hidden="true"><I n="person-fill" /></div>
      </header>
      {screen === 1 && <Upload onChapters={loaded} />}
      {screen === 2 && <Chapters chapters={chapters} fname={fname} onPlay={play} />}
      {screen === 4 && <SavedVideos />}
      {(screen === 2 || screen === 3) && cur >= 0 && <Classroom key={nonce} fname={fname} chapters={chapters} cur={cur} nonce={nonce} onSelect={play} onReady={ready} onCancel={() => { setCur(-1); setScreen(2); }} />}
      <footer><span>© 2025 NextGen Learning. All rights reserved.</span><span>Distraction-free study environment</span></footer>
    </>
  );
}
