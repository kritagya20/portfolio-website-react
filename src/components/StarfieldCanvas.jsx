import { useEffect, useRef } from 'react';

// Lightweight Canvas-2D cosmic starfield.
// Replaces the former Three.js/WebGL implementation (~507 KB) with a hand-rolled
// perspective projection that renders the same drifting star cube, warp-arrival
// glide, mouse parallax and colored meteor waves at a fraction of the bytes.
export default function StarfieldCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Detect low-power hardware, mobile, slow connections (save-data / 2g / 3g), or reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 640;
    const isSlowConnection = navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType));
    const isLowPowerDevice = isMobile || isSlowConnection || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || prefersReducedMotion;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // ---- Viewport & backing-store sizing (DPR-aware) ----
    const maxDpr = isLowPowerDevice ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let cx = vw / 2;
    let cy = vh / 2;
    const FOV = 75 * (Math.PI / 180);
    let focal = (vh / 2) / Math.tan(FOV / 2); // perspective focal length (matches a 75° frustum)

    const resizeCanvas = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      cx = vw / 2;
      cy = vh / 2;
      focal = (vh / 2) / Math.tan(FOV / 2);
      canvas.width = Math.floor(vw * maxDpr);
      canvas.height = Math.floor(vh * maxDpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(maxDpr, 0, 0, maxDpr, 0, 0);
    };
    resizeCanvas();

    // ---- Star cube: positions spread across a ±55 unit cube (same as before) ----
    const starsCount = isLowPowerDevice ? 1300 : 5000;
    const starX = new Float32Array(starsCount);
    const starY = new Float32Array(starsCount);
    const starZ = new Float32Array(starsCount);
    for (let i = 0; i < starsCount; i++) {
      starX[i] = (Math.random() - 0.5) * 110;
      starY[i] = (Math.random() - 0.5) * 110;
      starZ[i] = (Math.random() - 0.5) * 110;
    }

    // ---- Cached glowing star sprite (white core → soft purple halo), drawn with additive blending ----
    const createStarSprite = () => {
      const texCanvas = document.createElement('canvas');
      const texSize = isLowPowerDevice ? 32 : 64;
      texCanvas.width = texSize;
      texCanvas.height = texSize;
      const tctx = texCanvas.getContext('2d');
      const center = texSize / 2;
      const radius = texSize * 0.45;
      const gradient = tctx.createRadialGradient(center, center, 0, center, center, radius);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      gradient.addColorStop(0.25, 'rgba(235, 240, 255, 0.75)');
      gradient.addColorStop(0.6, 'rgba(168, 85, 247, 0.3)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      tctx.beginPath();
      tctx.arc(center, center, radius, 0, Math.PI * 2);
      tctx.fillStyle = gradient;
      tctx.fill();
      return texCanvas;
    };
    const starSprite = createStarSprite();
    const STAR_SPRITE_K = vh * 0.085; // pixel size factor; divided by depth for size attenuation

    // ---- Camera warp-arrival glide (eases forward then settles into calm drift) ----
    const mountTime = performance.now();
    const WARP_DURATION = prefersReducedMotion ? 0 : (isMobile ? 850 : 1300);
    const startCameraZ = prefersReducedMotion ? 20 : (isMobile ? 22.8 : 24.5);
    const targetCameraZ = 20;
    let cameraZ = startCameraZ;

    // Accumulated starfield rotation (slow ambient drift)
    let angleX = 0;
    let angleY = 0;

    // ---- Meteor waves (screen-space shooting stars with fading tails) ----
    const METEOR_COLORS = [
      '56, 189, 248',  // sky blue
      '192, 132, 252', // cosmic purple
      '245, 158, 11',  // amber
    ];
    const meteors = [];

    const spawnMeteorWave = () => {
      if (prefersReducedMotion) return;
      const count = isLowPowerDevice ? 1 : (Math.random() > 0.7 ? 2 : 1);
      const sameDir = Math.random() > 0.4;
      const baseGoRight = Math.random() > 0.5;

      for (let c = 0; c < count; c++) {
        const goRight = sameDir ? baseGoRight : Math.random() > 0.5;
        const speed = (Math.random() * 2.4 + 2.6) * (vw / 1280); // px/frame, scaled to viewport
        const vx = (goRight ? 1 : -1) * speed * (0.72 + Math.random() * 0.4);
        const vy = speed * (0.5 + Math.random() * 0.4); // downward
        const colorChoice = Math.random();
        const color = colorChoice < 0.45 ? METEOR_COLORS[0] : colorChoice < 0.85 ? METEOR_COLORS[1] : METEOR_COLORS[2];

        meteors.push({
          x: goRight ? -120 : vw + 120,
          y: Math.random() * vh * 0.3,
          vx,
          vy,
          color,
          life: 1.0,
          fade: Math.random() * 0.012 + 0.018,
          len: isLowPowerDevice ? 70 : 130,
        });
      }
    };

    if (!prefersReducedMotion) spawnMeteorWave();
    let lastMeteorSpawn = Date.now();
    let nextMeteorInterval = isLowPowerDevice ? 25000 : Math.random() * 8000 + 18000;

    // ---- Mouse parallax (desktop only) ----
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentInfluenceX = 0;
    let currentInfluenceY = 0;
    let isMouseActive = false;
    let inactivityTimer = null;
    let windowHalfX = vw / 2;
    let windowHalfY = vh / 2;

    const handleMouseMove = (event) => {
      if (isLowPowerDevice) return;
      targetMouseX = (event.clientX - windowHalfX) * 0.00004;
      targetMouseY = (event.clientY - windowHalfY) * 0.00004;
      isMouseActive = true;
      if (inactivityTimer) clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        isMouseActive = false;
      }, 1200);
    };

    const handleResize = () => {
      windowHalfX = window.innerWidth / 2;
      windowHalfY = window.innerHeight / 2;
      resizeCanvas();
      // Resizing clears the canvas, so draw the still image again
      if (prefersReducedMotion) renderFrame(performance.now());
    };

    let isTabVisible = !document.hidden;
    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) lastMeteorSpawn = Date.now();
    };

    // =========================================================================
    // 🎨 OPACITY CONTROL: Hero level vs Constant Subtle Content level
    // =========================================================================
    const HERO_OPACITY = 0.90;     // Full space background opacity in Hero section
    const CONTENT_OPACITY = 0.32;  // Constant, subtle opacity from About to Footer
    // =========================================================================

    const handleScroll = () => {
      if (!canvas) return;
      const scrollY = window.scrollY;
      const heroHeight = window.innerHeight || 800;

      if (scrollY < heroHeight * 0.7) {
        canvas.style.opacity = HERO_OPACITY;
      } else if (scrollY < heroHeight * 1.1) {
        const progress = (scrollY - heroHeight * 0.7) / (heroHeight * 0.4);
        const opacity = HERO_OPACITY - progress * (HERO_OPACITY - CONTENT_OPACITY);
        canvas.style.opacity = opacity.toFixed(3);
      } else {
        canvas.style.opacity = CONTENT_OPACITY;
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (!isLowPowerDevice) window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('resize', handleResize);

    let animationFrameId;
    let lastFrameTime = 0;
    const targetFps = isLowPowerDevice ? 30 : 60;
    const frameInterval = 1000 / targetFps;

    const NEAR = 1; // near clip; stars behind the camera are skipped

    const renderFrame = (timestamp) => {
      const now = Date.now();

      // Spawn the next meteor wave (gated to the hero region, like before)
      if (!prefersReducedMotion && now - lastMeteorSpawn > nextMeteorInterval) {
        if (window.scrollY < (window.innerHeight || 800) * 1.2) {
          spawnMeteorWave();
          lastMeteorSpawn = now;
          nextMeteorInterval = isLowPowerDevice ? 25000 : Math.random() * 8000 + 18000;
        }
      }

      // Smooth mouse-influence easing
      const activeFactor = isMouseActive ? 1.0 : 0.0;
      currentInfluenceX += (targetMouseX * activeFactor - currentInfluenceX) * 0.018;
      currentInfluenceY += (targetMouseY * activeFactor - currentInfluenceY) * 0.018;

      // Warp-arrival camera glide (startCameraZ -> 20) with quintic ease-out
      const elapsedSinceMount = timestamp - mountTime;
      let easeWarp = 0;
      if (WARP_DURATION > 0 && elapsedSinceMount < WARP_DURATION) {
        const warpProgress = elapsedSinceMount / WARP_DURATION;
        const decay = 1 - warpProgress;
        easeWarp = Math.pow(decay, 2.8);
        cameraZ = targetCameraZ + (startCameraZ - targetCameraZ) * easeWarp;
      } else if (cameraZ !== targetCameraZ) {
        cameraZ = targetCameraZ;
      }

      // Rotation increments: base ambient drift + warp boost + mouse parallax
      const warpBoostY = 0.0024 * easeWarp;
      const warpBoostX = 0.0012 * easeWarp;
      angleY += 0.00012 + warpBoostY + currentInfluenceX;
      angleX += 0.00006 + warpBoostX + currentInfluenceY;

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      ctx.clearRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = 'lighter';

      // ---- Stars ----
      for (let i = 0; i < starsCount; i++) {
        const x0 = starX[i];
        const y0 = starY[i];
        const z0 = starZ[i];

        // Rotate around Y, then X
        const x1 = x0 * cosY + z0 * sinY;
        const z1 = -x0 * sinY + z0 * cosY;
        const y1 = y0 * cosX - z1 * sinX;
        const z2 = y0 * sinX + z1 * cosX;

        const zCam = cameraZ - z2;
        if (zCam < NEAR) continue; // behind camera

        const scale = focal / zCam;
        const px = cx + x1 * scale;
        const py = cy - y1 * scale;
        if (px < -60 || px > vw + 60 || py < -60 || py > vh + 60) continue;

        let size = STAR_SPRITE_K / zCam;
        if (size < 0.5) size = 0.5;
        else if (size > 60) size = 60;

        // Depth-based brightness (nearer = brighter), capped for a calm field
        let alpha = 1 - (zCam - NEAR) / 72;
        if (alpha < 0.35) alpha = 0.35;
        else if (alpha > 1) alpha = 1;
        ctx.globalAlpha = alpha * 0.8;

        const half = size / 2;
        ctx.drawImage(starSprite, px - half, py - half, size, size);
      }

      // ---- Meteors ----
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round';
      ctx.lineWidth = isLowPowerDevice ? 1.5 : 2;
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life -= m.fade;

        if (m.life <= 0 || m.x < -200 || m.x > vw + 200 || m.y > vh + 200) {
          meteors.splice(i, 1);
          continue;
        }

        const mag = Math.hypot(m.vx, m.vy) || 1;
        const ux = m.vx / mag;
        const uy = m.vy / mag;
        const tx = m.x - ux * m.len;
        const ty = m.y - uy * m.len;

        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, `rgba(${m.color}, ${(0.65 * m.life).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${m.color}, 0)`);
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    const animate = (timestamp) => {
      if (isTabVisible) {
        const elapsed = timestamp - lastFrameTime;
        if (!isLowPowerDevice || elapsed >= frameInterval) {
          lastFrameTime = timestamp - (elapsed % frameInterval);
          renderFrame(timestamp);
        }
      }
      animationFrameId = requestAnimationFrame(animate);
    };

    // Reduced motion gets one still image instead of the drifting stars
    if (prefersReducedMotion) {
      renderFrame(performance.now());
    } else {
      animationFrameId = requestAnimationFrame(animate);
    }

    return () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      meteors.length = 0;
    };
  }, []);

  return <canvas id="bg-canvas" ref={canvasRef} />;
}
