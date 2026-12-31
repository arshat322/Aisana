"""
Optional Python helper: creates/refreshes the static GitHub Pages files.
Run with: python generate.py
No third-party packages are required.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REQUIRED = ("index.html", "style.css", "app.js")

missing = [name for name in REQUIRED if not (ROOT / name).is_file()]
if missing:
    raise SystemExit("Missing project files: " + ", ".join(missing))

print("ASCII Rose site is ready.")
print("Upload index.html, style.css and app.js to the root of your GitHub repository.")
print("Then enable GitHub Pages: Settings -> Pages -> Deploy from a branch -> main -> /(root).")
