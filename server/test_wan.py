import os
from pathlib import Path
from dotenv import load_dotenv
from gradio_client import Client

SERVER_DIR = Path(__file__).resolve().parent
ROOT_DIR = SERVER_DIR.parent

# Check both .env locations
env_paths = [
    SERVER_DIR / ".env",
    ROOT_DIR / ".env"
]

for env_path in env_paths:
    if env_path.exists():
        load_dotenv(env_path, override=True)
        print(f"ENV file found: {env_path}")
    else:
        print(f"ENV file not found: {env_path}")

HF_TOKEN = os.getenv("HF_TOKEN", "").strip()

if not HF_TOKEN:
    raise ValueError("HF_TOKEN is missing in .env")

print("HF_TOKEN loaded successfully")

client = Client(
    "zerogpu-aoti/wan2-2-fp8da-aoti-faster",
    token=HF_TOKEN
)

print("Wan 2.2 connected successfully")

client.view_api()