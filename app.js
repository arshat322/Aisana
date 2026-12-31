(() => {
  "use strict";

  const canvas = document.getElementById("rose");
  const ctx = canvas.getContext("2d", { alpha: false });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0, height = 0, dpr = 1;
  let points = [];
  let startTime = performance.now();
  let lastFrame = 0;
  let rotationOffset = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = t => t * t * (3 - 2 * t);

  function makeRose() {
    const result = [];
    // Nested rings create the tightly curled centre and broad outer petals.
    const rings = 7;
    for (let ring = 0; ring < rings; ring++) {
      const count = 5 + ring * 2;
      const baseRadius = 5 + ring * 8.2;
      const petalLength = 18 + ring * 7.0;
      const petalWidth = 13 + ring * 4.0;
      const phase = ring * 0.47;

      for (let p = 0; p < count; p++) {
        const angle = (p / count) * TAU + phase;
        const radialJitter = Math.sin(p * 12.31 + ring) * 1.5;
        const length = petalLength + radialJitter;
        const widthScale = petalWidth * (0.88 + 0.12 * Math.cos(p * 5.7));
        const rows = ring < 2 ? 11 : 13;
        const cols = ring < 2 ? 8 : 10;

        for (let iy = 0; iy <= rows; iy++) {
          const v = iy / rows;
          for (let ix = 0; ix <= cols; ix++) {
            const u = (ix / cols) * 2 - 1;
            // Petal narrows at its base and opens into a softly rippled rim.
            const envelope = Math.pow(Math.sin(Math.PI * (0.08 + v * 0.92)), 0.72);
            const lateral = u * widthScale * envelope;
            const ripple = Math.sin(u * 5.2 + p * 1.7) * 2.0 * Math.pow(v, 3);
            const radial = baseRadius + v * length + ripple;
            const a = angle + (u * widthScale * 0.0045) + Math.sin(v * Math.PI) * 0.025;
            const x = Math.cos(a) * radial - Math.sin(a) * lateral;
            const y = Math.sin(a) * radial + Math.cos(a) * lateral;

            // Raised curled edges and a cupped petal surface.
            const edgeCurl = Math.pow(Math.abs(u), 1.7) * (7 + ring * 0.65) * v;
            const cup = Math.sin(v * Math.PI) * (5 + ring * 0.8);
            const centreLift = (rings - ring) * 1.6;
            const z = cup + edgeCurl + centreLift - v * (ring * 1.35)
                    + Math.sin(u * Math.PI) * 1.8;

            const light = clamp(
              0.58 + 0.25 * Math.cos(u * 1.8) + 0.17 * Math.sin(v * 4.5 + ring),
              0.12, 1
            );
            result.push({ x, y, z, light, ring, u, v, seed: Math.random() * TAU });
          }
        }
      }
    }
    return result;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 1.65);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    points = makeRose();
  }

  function project(point, angleY, angleX, scale, cx, cy, assembling, time) {
    let x = point.x, y = point.y, z = point.z;

    // Rotate the rose as a shallow 3D object.
    const cyaw = Math.cos(angleY), syaw = Math.sin(angleY);
    const rx = x * cyaw + z * syaw;
    const rz = -x * syaw + z * cyaw;
    const cp = Math.cos(angleX), sp = Math.sin(angleX);
    const ry = y * cp - rz * sp;
    const depth = y * sp + rz * cp;

    let ax = rx, ay = ry, az = depth;
    if (assembling < 1) {
      const scatter = 190 * (1 - assembling);
      const driftX = Math.sin(point.seed + time * 0.0007) * scatter;
      const driftY = Math.cos(point.seed * 1.3 + time * 0.0006) * scatter;
      ax += driftX;
      ay += driftY;
      az += Math.sin(point.seed + time * 0.001) * scatter * 0.35;
    }

    const perspective = 520 / (520 + az * 0.55);
    return {
      x: cx + ax * scale * perspective,
      y: cy + ay * scale * perspective,
      z: az,
      perspective
    };
  }

  function draw(now) {
    if (now - lastFrame < 30) {
      requestAnimationFrame(draw);
      return;
    }
    lastFrame = now;

    ctx.fillStyle = "#030204";
    ctx.fillRect(0, 0, width, height);

    const elapsed = now - startTime;
    const assembleRaw = reducedMotion ? 1 : clamp(elapsed / 3600, 0, 1);
    const assembling = smooth(assembleRaw);
    const spin = reducedMotion ? 0.18 : elapsed * 0.00016;
    const angleY = spin + pointerX * 0.24;
    const angleX = -0.18 + pointerY * 0.12;
    const scale = Math.min(width, height) / 420;
    const cx = width * 0.5;
    const cy = height * 0.49;

    pointerX += (targetPointerX - pointerX) * 0.035;
    pointerY += (targetPointerY - pointerY) * 0.035;

    const rendered = points.map(point => {
      const pos = project(point, angleY, angleX, scale, cx, cy, assembling, now);
      return { ...pos, point };
    }).sort((a, b) => a.z - b.z);

    // Soft halo behind the rose.
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.min(width, height) * 0.43);
    glow.addColorStop(0, "rgba(175, 43, 91, 0.13)");
    glow.addColorStop(0.48, "rgba(92, 20, 51, 0.07)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    const chars = " .·:;*+x%#@";
    const fontSize = clamp(Math.min(width, height) / 83, 5.2, 10.5);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;

    for (const item of rendered) {
      const p = item.point;
      const depthShade = clamp(0.76 + item.z / 430, 0.38, 1.12);
      const brightness = clamp(p.light * depthShade, 0.12, 1);
      const charIndex = Math.floor(brightness * (chars.length - 1));
      const char = chars[charIndex];
      const outer = p.ring >= 4;
      const hue = outer ? 345 + p.light * 5 : 350 + p.light * 8;
      const lightness = 48 + brightness * 34;
      const alpha = clamp(0.55 + brightness * 0.43, 0.35, 0.98);

      ctx.shadowBlur = brightness > 0.73 ? 5.5 : 1.8;
      ctx.shadowColor = `hsla(${hue}, 92%, 72%, ${alpha * 0.75})`;
      ctx.fillStyle = `hsla(${hue}, ${outer ? 64 : 78}%, ${lightness}%, ${alpha})`;
      ctx.fillText(char, item.x, item.y);
    }
    ctx.shadowBlur = 0;

    // A few tiny drifting sparks accent the assembly without obscuring the rose.
    if (assembling < 1) {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.399;
        const r = (45 + (i * 17) % 125) * (1 - assembling * 0.65);
        const x = cx + Math.cos(a + now * 0.00025) * r;
        const y = cy + Math.sin(a * 1.3 + now * 0.0002) * r * 0.72;
        ctx.fillStyle = `rgba(255,190,216,${(1 - assembling) * 0.42})`;
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    requestAnimationFrame(draw);
  }

  canvas.addEventListener("pointermove", event => {
    const rect = canvas.getBoundingClientRect();
    targetPointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    targetPointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  }, { passive: true });
  canvas.addEventListener("pointerleave", () => {
    targetPointerX = 0;
    targetPointerY = 0;
  }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });

  resize();
  requestAnimationFrame(draw);
})();
