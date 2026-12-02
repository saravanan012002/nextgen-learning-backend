# V13 final prototype

1. Extract into a new folder. Copy your local `.env` from V12 (not included in this archive). Rotate any API keys exposed in shared archives.
2. Run `npm install` and `python -m pip install -r server/requirements.txt`.
3. Run `npm run api` in one terminal and `npm run dev` in another.
4. Upload a PDF, click Play on a topic. The modal prepares the lesson and automatically invokes Remotion playback; no Start Learning button. If the browser blocks autoplay or sound, use the ordinary player Play control. Retry is available for generation failures.

The lesson script is required; optional narration and illustration requests have a 45-second preparation budget, after which available assets and browser speech/animated diagrams are used. No background next-topic generation competes with the current lesson. The topic thumbnail is a local book graphic, not an AI-generated image. Existing chat, voice, camera and export remain; MP4 export is still video-only. Live API and browser autoplay were not verified here. Existing structure/timeline tests, Python compilation and JSX parsing passed; production build blocked by Windows-only native dependencies in the original archive. Install fresh dependencies locally.
