# NextGen Learning (Gemini edition)

Upload any subject PDF -> chapters -> press Play -> Gemini **teaches** the chapter:
it writes a lesson script in its own words (analogies, examples, a closing question), draws an
**illustration for every scene**, and speaks it with a **natural teacher voice**.
Ask a question by chat or voice and the tutor answers **from your PDF with an example**, as a short video scene.
Questions that are not about the PDF get a polite "not related to the uploaded PDF".

No presenter or avatar is used. The only key you need is `GEMINI_API_KEY`.

## Run
```bash
npm install
pip install -r server/requirements.txt
cp .env.example .env        # then paste your key from https://aistudio.google.com/apikey

# terminal 1
npm run api                 # FastAPI on :8000
# terminal 2
npm run dev                 # open the URL Vite prints (Chrome or Edge)
```
Restart `npm run api` after changing `.env`.

## What happens when you press Play on a chapter
1. `/api/lesson` - Gemini writes 6 scenes: hook, two key ideas, an example, a common mistake, a recap with a question.
2. `/api/tts` - Gemini voice records every scene (progress is shown). The scene length follows the audio, so voice and screen stay in sync.
3. The lesson starts. `/api/image` draws the illustrations in the background and they fade in with a slow zoom.
4. `/api/ask` answers student questions using only the PDF excerpts (explanation + example, spoken, with a picture).

## Settings (.env)
| Name | Meaning |
|---|---|
| `GEMINI_API_KEY` | Your key (server only, never sent to the browser) |
| `GEMINI_MODEL` | Script writer. If the Interactions API is not available, `GEMINI_FALLBACK_MODEL` is used |
| `ENABLE_IMAGES`, `ENABLE_TTS` | `0` switches off illustrations / Gemini voice (useful on a free key) |
| `GEMINI_VOICE` | Kore, Puck, Charon, Aoede, Leda, Zephyr, Fenrir, Orus |
| `GEMINI_IMAGE_MODELS`, `GEMINI_TTS_MODELS` | Comma lists, tried in order |

## Free key
A free AI Studio key normally works for the script. Image generation and voice may be limited or unavailable on the
free tier. If a call fails the app keeps going: animated diagrams replace pictures and the browser voice replaces Gemini voice.
For a client demo use a billing-enabled key. Each lesson costs roughly 1 script + 7 voice + 7 image requests; results are
cached in memory so replays are free.

## Notes
- Export MP4 records the video only (no narration) because the browser renderer exports silent video.
- Voice questions need Chrome or Edge and microphone permission.
- Keep `.env` out of git and out of zip files you share. If a key was shared, rotate it.

## Troubleshooting
- **Open http://localhost:8000/api/models** - shows the models your key can call and the ones chosen for voice and pictures.
  The app detects the TTS/image model names itself, so you do not need to edit them.
- **502 on /api/tts or /api/image** - the server console now prints Gemini's real error. Typical reasons: free-tier quota
  (voice is only a few requests per day, images are usually not included) or the key has no access to that model.
  After a quota error the app pauses that feature for a few minutes and falls back to the browser voice and animated diagrams.
- **Text-only mode (free key):** set `ENABLE_TTS=0` and `ENABLE_IMAGES=0` in `.env` and restart `npm run api`.
- **Lesson takes long:** the console prints `lesson ready in N s`. If Gemini is overloaded the server retries automatically.
- **`WinError 10053` / "connection aborted"** - your PC's network, VPN, proxy or antivirus closed the connection to Google.
  The server now retries automatically (2s, 5s, 10s, 20s). If it keeps failing, pause the VPN/antivirus web shield or try another network.
- **"model is no longer available"** - Google retires model names. The server falls back to other current models of your key
  (see `text_models` at http://localhost:8000/api/models). Set `GEMINI_MODEL` in `.env` to change the main one.
