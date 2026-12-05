# NextGen Learning V15 — professional training prototype

Windows / VS Code: copy `.env.example` to `.env`, enter your existing Gemini API key, retain `GEMINI_MODEL=gemini-3.5-flash-lite`. Keep Edge TTS enabled. No paid video provider required for this version.

```
npm install
python -m pip install -r server/requirements.txt
npm run api
```
In a second terminal: `npm run dev`. Open the Vite URL, upload a PDF and select a chapter. Use Chrome or Edge for browser rendering. Export requires recorded audio for every non-silent scene; retry if narration falls back to browser speech.

Changes: professional instructional-design prompt, explicit scene layout metadata, 16:9 course renderer, process/compare animations prioritized over static images, example and recap layouts, progress indicator, longer asset preparation, language-aware cache, unmuted browser MP4 export. Captions are estimated from narration length, not word-level timestamps. No realistic talking instructor or cinematic generated footage is included. Existing chat and voice paths retained. Stock images and generated illustrations remain subject to provider access and quotas.

Validation: PDF structure and contiguous timeline tests passed; Python syntax compilation passed. npm offline install failed due to missing cached dependencies, so browser build, playback, live Gemini/TTS, and MP4 audio export were not verified. Export audio is enabled in configuration, not guaranteed on every browser. Test before client demonstration.
