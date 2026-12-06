import os
import time
import requests
from pathlib import Path
from dotenv import load_dotenv
from urllib.parse import quote

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

API_KEY = os.getenv("POLLINATIONS_API_KEY")
MODEL = os.getenv(
    "POLLINATIONS_IMAGE_MODEL",
    "black-forest-labs/flux.1-schnell"
)

if not API_KEY:
    raise SystemExit("Pollinations API key missing in .env")

prompt = (
    "Professional educational illustration of artificial "
    "intelligence, human brain connected to computer circuits, "
    "clean white background, realistic, no text, no watermark"
)

url = f"https://gen.pollinations.ai/image/{quote(prompt, safe='')}"

start = time.time()

print("Generating image...")
print("Model:", MODEL)

response = requests.get(
    url,
    headers={"Authorization": f"Bearer {API_KEY}"},
    params={
        "model": MODEL,
        "width": 1024,
        "height": 576,
        "seed": 42
    },
    timeout=120
)

print("HTTP Status:", response.status_code)

if response.ok and response.headers.get(
    "Content-Type", ""
).startswith("image/"):

    output = Path("pollinations_test")
    output.mkdir(exist_ok=True)

    mime = response.headers["Content-Type"]
    ext = {
        "image/png": "png",
        "image/webp": "webp",
        "image/jpeg": "jpg"
    }.get(mime.split(";")[0], "img")

    file = output / f"test_image.{ext}"
    file.write_bytes(response.content)

    print("SUCCESS!")
    print("Image saved:", file)
    print("Total time:", round(time.time() - start, 2), "seconds")

else:
    print("FAILED")
    print(response.text)
    