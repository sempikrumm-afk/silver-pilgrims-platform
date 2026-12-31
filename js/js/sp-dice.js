(function () {
  "use strict";

  const SOUND_PREF_KEY = "silverPilgrimsDiceSoundV1";
  let threePromise = null;
  let soundEnabled = localStorage.getItem(SOUND_PREF_KEY) !== "off";
  let audioCtx = null;
  let overlayCanvas = null;
  let renderer = null;
  let animId = null;
  let clearTimer = null;

  function isSoundEnabled() { return soundEnabled; }
  function setSoundEnabled(val) {
    soundEnabled = Boolean(val);
    localStorage.setItem(SOUND_PREF_KEY, soundEnabled ? "on" : "off");
    return soundEnabled;
  }

  function playTraySound() {
    if (!soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const hits = [0, 0.08, 0.17, 0.28, 0.42, 0.58];
      hits.forEach(function (delay, i) {
        const t = audioCtx.currentTime + delay;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(175 - i * 16 + Math.random() * 35, t);
        osc.frequency.exponentialRampToValueAtTime(55, t + 0.055);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(680 - i * 65, t);
        gain.gain.setValueAtTime(Math.max(0.03, 0.16 - i * 0.022), t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.07);
      });
    } catch (_) {}
  }

  function ensureThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (!threePromise) {
      threePromise = new Promise(function (resolve, reject) {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js";
        s.async = true;
        s.onload = function () { resolve(window.THREE); };
        s.onerror = function () { reject(new Error("3D dice script unavailable")); };
        document.head.appendChild(s);
      });
    }
    return threePromise;
  }

  function makeDieGeometry(THREE, sides) {
    if (sides === 4) return new THREE.TetrahedronGeometry(1.05);
    if (sides === 6) return new THREE.BoxGeometry(1.35, 1.35, 1.35);
    if (sides === 8) return new THREE.OctahedronGeometry(1.05);
    if (sides === 12) return new THREE.DodecahedronGeometry(1.02);
    return new THREE.IcosahedronGeometry(1.05, 0);
  }

  function makeFaceLabelSprite(THREE, text, isHighlight) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.beginPath();
    ctx.arc(64, 64, 48, 0, Math.PI * 2);
    ctx.fillStyle = isHighlight ? "rgba(28, 36, 29, 0.92)" : "rgba(22, 26, 23, 0.84)";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = isHighlight ? "#e3bf73" : "#8b7a54";
    ctx.stroke();
    ctx.fillStyle = isHighlight ? "#fff0c7" : "#cfc4ac";
    ctx.font = "bold 46px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(text), 64, 66);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.35, 1.35, 1);
    return sp;
  }

  function cleanupOverlay() {
    if (animId) cancelAnimationFrame(animId);
    animId = null;
    if (clearTimer) clearTimeout(clearTimer);
    clearTimer = null;
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    if (overlayCanvas && overlayCanvas.parentNode) {
      overlayCanvas.parentNode.removeChild(overlayCanvas);
      overlayCanvas = null;
    }
  }

  async function rollVisual(diceRequests) {
    // diceRequests: [{ sides: 20, value: 14, kept: true }, ...]
    playTraySound();
    let THREE;
    try {
      THREE = await ensureThree();
    } catch (_) {
      return;
    }

    cleanupOverlay();
    overlayCanvas = document.createElement("canvas");
    overlayCanvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:3500;";
    document.body.appendChild(overlayCanvas);

    const w = window.innerWidth, h = window.innerHeight;
    renderer = new THREE.WebGLRenderer({ canvas: overlayCanvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 0, 14);

    scene.add(new THREE.AmbientLight(0xfff1d6, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffdfb0, 1.0);
    keyLight.position.set(5, 8, 10);
    scene.add(keyLight);

    const actors = diceRequests.slice(0, 6).map(function (req, idx) {
      const geo = makeDieGeometry(THREE, req.sides || 20);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: req.kept === false ? 0x3b3f3c : 0x202b23,
        roughness: 0.38,
        metalness: 0.35
      });
      const mesh = new THREE.Mesh(geo, bodyMat);
      const edges = new THREE.EdgesGeometry(geo);
      const wire = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: req.kept === false ? 0x8f8877 : 0xd5b169 })
      );
      mesh.add(wire);

      const spread = (idx - (diceRequests.length - 1) / 2) * 2.35;
      const startX = 4.5 + spread * 0.6;
      const startY = -4.8;
      const endX = spread;
      const endY = -0.3 + (idx % 2) * 0.35;

      mesh.position.set(startX, startY, 0);
      scene.add(mesh);

      const badge = makeFaceLabelSprite(THREE, req.value, req.kept !== false);
      badge.material.opacity = 0;
      badge.position.set(endX, endY, 1.35);
      scene.add(badge);

      return {
        mesh: mesh,
        badge: badge,
        startX: startX, startY: startY,
        endX: endX, endY: endY,
        spinX: (Math.random() > 0.5 ? 1 : -1) * (9 + Math.random() * 5),
        spinY: (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 6),
        spinZ: (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 5)
      };
    });

    const start = performance.now();
    const duration = 880;

    function tick(now) {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const bounce = Math.sin(t * Math.PI) * (1 - t) * 2.6 + Math.abs(Math.sin(t * Math.PI * 2.4)) * (1 - t) * 0.9;

      actors.forEach(function (a) {
        a.mesh.position.x = a.startX + (a.endX - a.startX) * ease;
        a.mesh.position.y = a.startY + (a.endY - a.startY) * ease + bounce;
        a.mesh.position.z = Math.sin(t * Math.PI) * 1.4;
        const spinDecay = (1 - t) * (1 - t);
        a.mesh.rotation.x += a.spinX * 0.018 * spinDecay + 0.002;
        a.mesh.rotation.y += a.spinY * 0.018 * spinDecay + 0.002;
        a.mesh.rotation.z += a.spinZ * 0.018 * spinDecay;
        if (t > 0.72) {
          a.badge.material.opacity = Math.min(1, (t - 0.72) / 0.25);
        }
      });

      renderer.render(scene, camera);
      if (t < 1) {
        animId = requestAnimationFrame(tick);
      } else {
        clearTimer = setTimeout(cleanupOverlay, 1600);
      }
    }

    animId = requestAnimationFrame(tick);
  }

  window.SPDice = {
    rollVisual: rollVisual,
    isSoundEnabled: isSoundEnabled,
    setSoundEnabled: setSoundEnabled
  };
})();
