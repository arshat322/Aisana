from pathlib import Path

root = Path(__file__).resolve().parent
for name in ("index.html", "style.css", "app.js"):
    if not (root / name).is_file():
        raise SystemExit(f"Missing {name}")
print("3D ASCII rose project files are ready for GitHub Pages.")
