(function () {
  "use strict";

  const SOUND_KEY = "silverPilgrimsDiceSoundV1";
  let soundEnabled = localStorage.getItem(SOUND_KEY) !== "off";
  let audioCtx = null;
  let canvas = null;
  let rafId = null;
  let fadeTimer = null;

  function isSoundEnabled() { return soundEnabled; }
  function setSoundEnabled(v) {
    soundEnabled = Boolean(v);
    localStorage.setItem(SOUND_KEY, soundEnabled ? "on" : "off");
    return soundEnabled;
  }

  function readThemePalette() {
    try {
      const cs = getComputedStyle(document.body);
      const card = cs.getPropertyValue("--card").trim() || "#19231c";
      const accent = cs.getPropertyValue("--accent").trim() || "#c9a86a";
      const ink = cs.getPropertyValue("--ink").trim() || "#f0e6d2";
      return { card: card, accent: accent, ink: ink };
    } catch (_) {
      return { card: "#19231c", accent: "#c9a86a", ink: "#f0e6d2" };
    }
  }

  function parseHexRgb(color) {
    const m = String(color || "").trim().match(/^#([0-9a-f]{6})$/i);
    if (m) {
      const n = parseInt(m[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const r = String(color || "").match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    return r ? [Number(r[1]), Number(r[2]), Number(r[3])] : [25, 35, 28];
  }

  function playTraySound() {
    if (!soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const now = audioCtx.currentTime;
      [0, 0.075, 0.16, 0.27, 0.40, 0.56].forEach(function (delay, i) {
        const t = now + delay;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(195 - i * 18 + Math.random() * 40, t);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.06);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(750 - i * 70, t);
        gain.gain.setValueAtTime(Math.max(0.04, 0.20 - i * 0.025), t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        osc.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t); osc.stop(t + 0.075);
      });
    } catch (_) {}
  }

  function polyhedron(sides) {
    if (sides === 4) {
      return { v:[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]], f:[[0,1,2],[0,3,1],[0,2,3],[1,3,2]] };
    }
    if (sides === 6) {
      return {
        v:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
        f:[[4,5,6,7],[1,0,3,2],[5,1,2,6],[0,4,7,3],[7,6,2,3],[0,1,5,4]]
      };
    }
    if (sides === 8) {
      const s = 1.25;
      return {
        v:[[s,0,0],[-s,0,0],[0,s,0],[0,-s,0],[0,0,s],[0,0,-s]],
        f:[[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]]
      };
    }
    const t = (1 + Math.sqrt(5)) / 2;
    const raw = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]];
    const v = raw.map(function (p) { const len = Math.hypot(p[0], p[1], p[2]); return [p[0]/len*1.28, p[1]/len*1.28, p[2]/len*1.28]; });
    const f = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    return { v: v, f: f };
  }

  function rotPoint(p, ax, ay, az) {
    let x = p[0], y = p[1], z = p[2];
    const cx = Math.cos(ax), sx = Math.sin(ax);
    let ny = y * cx - z * sx, nz = y * sx + z * cx; y = ny; z = nz;
    const cy = Math.cos(ay), sy = Math.sin(ay);
    let nx = x * cy + z * sy; nz = -x * sy + z * cy; x = nx; z = nz;
    const cz = Math.cos(az), sz = Math.sin(az);
    nx = x * cz - y * sz; ny = x * sz + y * cz;
    return [nx, ny, nz];
  }

  function cleanup() {
    if (rafId) cancelAnimationFrame(rafId); rafId = null;
    if (fadeTimer) clearTimeout(fadeTimer); fadeTimer = null;
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas); canvas = null;
  }

  function rollVisual(diceRequests) {
    playTraySound();
    cleanup();

    const palette = readThemePalette();
    const baseRgb = parseHexRgb(palette.card);
    const accRgb = parseHexRgb(palette.accent);

    canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:3500;";
    document.body.appendChild(canvas);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const list = (diceRequests || [{ sides: 20, value: 20, kept: true }]).slice(0, 6);
    const actors = list.map(function (req, idx) {
      const spread = (idx - (list.length - 1) / 2) * 105;
      return {
        req: req, mesh: polyhedron(req.sides || 20),
        startX: w - 90 + spread * 0.2, startY: h - 70,
        endX: w * 0.5 + spread, endY: h * 0.58 + (idx % 2) * 18,
        ax: Math.random() * 6, ay: Math.random() * 6, az: Math.random() * 6,
        vx: (Math.random() > 0.5 ? 1 : -1) * (0.24 + Math.random() * 0.12),
        vy: (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.12),
        vz: (Math.random() > 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.10)
      };
    });

    const start = performance.now();
    const duration = 850;

    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const arc = Math.sin(t * Math.PI) * (1 - t) * 160 + Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t) * 52;
      const scale = 28 + ease * 10;

      ctx.clearRect(0, 0, w, h);

      actors.forEach(function (a) {
        const cx = a.startX + (a.endX - a.startX) * ease;
        const cy = a.startY + (a.endY - a.startY) * ease - arc;
        const damp = (1 - t) * (1 - t);
        a.ax += a.vx * damp + 0.008; a.ay += a.vy * damp + 0.01; a.az += a.vz * damp;

        const pts = a.mesh.v.map(function (p) { return rotPoint(p, a.ax, a.ay, a.az); });
        const faces = a.mesh.f.map(function (idxList) {
          const verts = idxList.map(function (i) { return pts[i]; });
          const avgZ = verts.reduce(function (s, p) { return s + p[2]; }, 0) / verts.length;
          const u = [verts[1][0]-verts[0][0], verts[1][1]-verts[0][1], verts[1][2]-verts[0][2]];
          const v = [verts[2][0]-verts[0][0], verts[2][1]-verts[0][1], verts[2][2]-verts[0][2]];
          const nz = u[0]*v[1]-u[1]*v[0], nx = u[1]*v[2]-u[2]*v[1], ny = u[2]*v[0]-u[0]*v[2];
          const nlen = Math.hypot(nx, ny, nz) || 1;
          return { verts: verts, avgZ: avgZ, nz: nz/nlen, light: (-nx*0.35 - ny*0.55 + nz*0.75)/nlen };
        }).filter(function (f) { return f.nz > -0.05; }).sort(function (x, y) { return x.avgZ - y.avgZ; });

        ctx.beginPath();
        ctx.ellipse(cx, cy + 44, 34, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.34)";
        ctx.fill();

        const isKept = a.req.kept !== false;
        faces.forEach(function (face) {
          ctx.beginPath();
          face.verts.forEach(function (p, k) {
            const sx = cx + p[0] * scale, sy = cy + p[1] * scale;
            if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          });
          ctx.closePath();
          const lum = Math.max(0.18, Math.min(0.95, 0.45 + face.light * 0.45));
          if (isKept) {
            const r = Math.min(255, Math.round(baseRgb[0] * 0.85 + accRgb[0] * 0.22 * lum + lum * 28));
            const g = Math.min(255, Math.round(baseRgb[1] * 0.85 + accRgb[1] * 0.22 * lum + lum * 28));
            const b = Math.min(255, Math.round(baseRgb[2] * 0.85 + accRgb[2] * 0.22 * lum + lum * 28));
            ctx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
          } else {
            const gVal = Math.round(45 + lum * 22);
            ctx.fillStyle = "rgb(" + gVal + "," + gVal + "," + gVal + ")";
          }
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = isKept ? palette.accent : "#877c64";
          ctx.stroke();
        });

        if (t > 0.65) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, (t - 0.65) / 0.3);
          ctx.beginPath();
          ctx.arc(cx, cy, 20, 0, Math.PI * 2);
          ctx.fillStyle = palette.card;
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = a.req.crit ? "#f3c75a" : isKept ? palette.accent : "#7e7562";
          ctx.stroke();
          ctx.fillStyle = a.req.crit ? "#ffe28a" : isKept ? palette.ink : "#9f9686";
          ctx.font = "bold 20px Georgia, serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(a.req.value), cx, cy + 1);
          ctx.restore();
        }
      });

      if (t < 1) rafId = requestAnimationFrame(frame);
      else fadeTimer = setTimeout(cleanup, 1500);
    }

    rafId = requestAnimationFrame(frame);
  }

  window.SPDice = { rollVisual: rollVisual, isSoundEnabled: isSoundEnabled, setSoundEnabled: setSoundEnabled };
})();
