# I love you — 3D Rose

A mobile-friendly Three.js animation for GitHub Pages. The rose is built from 3D petal meshes with a repeating `I love you` texture; the petals open and close in a loop while the whole flower slowly rotates.

## Publish with GitHub Pages

1. Create or open a GitHub repository.
2. Upload `index.html`, `style.css`, and `script.js` to the repository root (the same level as this README).
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch **main** and folder **/(root)**, then press **Save**.
6. Wait for GitHub Pages to publish. The site URL will appear on the Pages settings screen.

## Notes

- This is a first working prototype, not a pixel-perfect reconstruction of a real rose.
- Three.js is loaded from jsDelivr, so the browser needs an internet connection.
- It is designed for portrait mobile screens and caps pixel ratio to keep rendering lighter.
- If a device is slow, reduce the renderer pixel ratio cap in `script.js` from `1.7` to `1.2`.


