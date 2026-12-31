(() => {
  "use strict";

  const canvas = document.getElementById("rose");
  const ctx = canvas.getContext("2d", { alpha: false });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0, height = 0, dpr = 1, points = [];
  let startTime = performance.now(), lastFrame = 0;
  let pointerX = 0, pointerY = 0, targetPointerX = 0, targetPointerY = 0;

  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = t => t * t * (3 - 2 * t);

  function buildRose() {
    const out = [];
    // A tightly curled centre surrounded by broad, overlapping petal layers.
    const layers = [
      { count: 5, radius: 3,  length: 25, width: 11, lift: 27, curl: 13 },
      { count: 7, radius: 12, length: 35, width: 17, lift: 23, curl: 15 },
      { count: 9, radius: 25, length: 48, width: 23, lift: 16, curl: 18 },
      { count: 11, radius: 42, length: 58, width: 29, lift: 8,  curl: 20 },
      { count: 13, radius: 60, length: 65, width: 34, lift: 1,  curl: 22 }
    ];

    layers.forEach((layer, ring) => {
      for (let petal = 0; petal < layer.count; petal++) {
        const angle = petal / layer.count * TAU + ring * 0.61;
        const rows = 15, cols = 13;
        for (let iy = 0; iy <= rows; iy++) {
          const v = iy / rows;
          for (let ix = 0; ix <= cols; ix++) {
            const u = ix / cols * 2 - 1;
            // The petal starts narrow, widens, then softly ripples at its rim.
            const widthShape = Math.pow(Math.sin(Math.PI * (0.08 + v * 0.88)), 0.72);
            const side = u * layer.width * widthShape;
            const rimWave = Math.sin(u * 5.4 + petal * 1.8) * 3.1 * Math.pow(v, 3);
            const along = layer.radius + v * layer.length + rimWave;
            const a = angle + u * 0.055 + Math.sin(v * Math.PI) * 0.045;

            // Local petal plane, then rotate it around the flower centre.
            const lx = along;
            const ly = side;
            const x = Math.cos(a) * lx - Math.sin(a) * ly;
            const y = Math.sin(a) * lx + Math.cos(a) * ly;

            // Curved cup: centre is raised, edges curl toward the viewer.
            const bowl = Math.sin(v * Math.PI) * layer.lift;
            const edge = Math.pow(Math.abs(u), 1.65) * layer.curl * v;
            const z = bowl + edge + (1 - v) * 5 + Math.sin(u * Math.PI) * 3
                    - ring * 1.5;
            const shade = clamp(
              0.48 + 0.30 * (1 - Math.abs(u)) + 0.22 * Math.sin(v * Math.PI)
              + 0.08 * Math.cos(petal * 2.1 + ring), 0.12, 1
            );
            out.push({
              x, y, z, shade, ring, u, v,
              seed: (petal * 17.17 + ring * 31.7 + ix * 0.71 + iy * 1.13)
            });
          }
        }
      }
    });
    return out;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    points = buildRose();
  }

  function transform(p, yaw, pitch, scale, cx, cy, assembled, now) {
    let x = p.x, y = p.y, z = p.z;

    // Gentle 3D turn: enough parallax to reveal the curved petals, never edge-on.
    const cY = Math.cos(yaw), sY = Math.sin(yaw);
    const xx = x * cY + z * sY;
    const zz = -x * sY + z * cY;
    const cX = Math.cos(pitch), sX = Math.sin(pitch);
    const yy = y * cX - zz * sX;
    const depth = y * sX + zz * cX;

    const spread = (1 - assembled);
    const drift = 155 * spread;
    const sx = Math.sin(p.seed * 0.7 + now * 0.00055) * drift;
    const sy = Math.cos(p.seed * 0.9 + now * 0.00048) * drift;
    const px = xx + sx, py = yy + sy;
    const pz = depth + Math.sin(p.seed + now * 0.0007) * drift * 0.25;
    const perspective = 620 / (620 + pz * 0.42);

    return {
      x: cx + px * scale * perspective,
      y: cy + py * scale * perspective,
      z: pz,
      perspective
    };
  }

  function frame(now) {
    if (now - lastFrame < 32) {
      requestAnimationFrame(frame);
      return;
    }
    lastFrame = now;
    ctx.fillStyle = "#030204";
    ctx.fillRect(0, 0, width, height);

    const elapsed = now - startTime;
    const progress = reducedMotion ? 1 : smooth(clamp(elapsed / 4200, 0, 1));
    const yaw = (reducedMotion ? 0 : Math.sin(elapsed * 0.00022) * 0.34) + pointerX * 0.13;
    const pitch = -0.20 + pointerY * 0.08;
    const scale = Math.min(width, height) / 430;
    const cx = width * 0.5;
    const cy = height * 0.47;

    pointerX += (targetPointerX - pointerX) * 0.035;
    pointerY += (targetPointerY - pointerY) * 0.035;

    const projected = points.map(p => ({ ...transform(p, yaw, pitch, scale, cx, cy, progress, now), p }))
                            .sort((a, b) => a.z - b.z);

    const halo = ctx.createRadialGradient(cx, cy, 3, cx, cy, Math.min(width, height) * 0.42);
    halo.addColorStop(0, "rgba(194, 48, 99, .19)");
    halo.addColorStop(.48, "rgba(102, 19, 54, .075)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    const glyphs = "·.:;+=*x%#@";
    const font = clamp(Math.min(width, height) / 76, 6, 11);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold ${font}px ui-monospace, SFMono-Regular, Menlo, monospace`;

    for (const item of projected) {
      const p = item.p;
      const frontLight = clamp(0.78 + item.z / 600, 0.48, 1.08);
      const value = clamp(p.shade * frontLight, 0.12, 1);
      const glyph = glyphs[Math.min(glyphs.length - 1, Math.floor(value * (glyphs.length - 1)))];
      const outer = p.ring >= 3;
      const hue = outer ? 347 : 351;
      const light = 43 + value * 43;
      const alpha = clamp(0.56 + value * 0.42, 0.4, 0.98);

      ctx.shadowBlur = value > 0.72 ? 6 : 2;
      ctx.shadowColor = `hsla(${hue}, 95%, 72%, ${alpha * .72})`;
      ctx.fillStyle = `hsla(${hue}, ${outer ? 62 : 78}%, ${light}%, ${alpha})`;
      ctx.fillText(glyph, item.x, item.y);
    }
    ctx.shadowBlur = 0;

    // Floating characters converge toward the flower during its first seconds.
    if (progress < 1) {
      for (let i = 0; i < 34; i++) {
        const a = i * 2.399 + now * 0.00013;
        const r = (65 + (i * 19) % 145) * (1 - progress * .55);
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a * 1.2) * r * .72;
        ctx.fillStyle = `rgba(255,190,216,${(1 - progress) * .5})`;
        ctx.font = `${font}px monospace`;
        ctx.fillText(i % 3 === 0 ? "*" : ".", x, y);
      }
    }
    requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    targetPointerX = ((e.clientX - r.left) / r.width - .5) * 2;
    targetPointerY = ((e.clientY - r.top) / r.height - .5) * 2;
  }, { passive: true });
  canvas.addEventListener("pointerleave", () => {
    targetPointerX = targetPointerY = 0;
  }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });

  resize();
  requestAnimationFrame(frame);
})();
