/* Independent decorative layer, mounted under the host overlay. All textures are drawn locally. */
module.exports = function nature(ctx) {
  'use strict';
  const tau = Math.PI * 2;
  const palettes = {
    sakura: ['#ff8db2', '#ffbad1', '#ffe0e7'],
    snow: ['#c8e5ff', '#e1f4ff', '#ffffff'],
    leaves: ['#ec7140', '#ffac42', '#ffd36a'],
    fireflies: ['#ffb343', '#ffdf60', '#fff193'],
    stars: ['#a4baff', '#d4ceff', '#ffeece'],
  };
  const random = Math.random;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const particles = [];
  const pointer = { x: -1000, y: -1000 };
  let atlas = [],
    styleKey = '',
    elapsed = 0,
    nextMeasure = 0;
  let reading = null,
    quietBoxes = [];
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Small, pre-rendered textures keep gradients, glows and veins out of the frame loop.
  function texture(scene, color, variant) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const g = canvas.getContext('2d');
    g.translate(48, 48);
    g.lineCap = 'round';
    function path(d, fill, stroke, width) {
      const shape = new Path2D(d);
      if (fill) {
        g.fillStyle = fill;
        g.fill(shape);
      }
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = width;
        g.stroke(shape);
      }
    }
    function halo(radius, power) {
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, radius);
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'transparent');
      g.globalAlpha = power;
      g.fillStyle = glow;
      g.fillRect(-radius, -radius, radius * 2, radius * 2);
      g.globalAlpha = 1;
    }
    if (scene === 'sakura' || scene === 'leaves') {
      const petal = scene === 'sakura';
      const wash = g.createLinearGradient(-23, -33, 14, 34);
      wash.addColorStop(0, petal ? '#fff3f7' : '#ffe7a6');
      wash.addColorStop(0.54, color);
      wash.addColorStop(1, petal ? '#e66996' : '#ab4329');
      if (petal) {
        path(
          'M-8 38 C-35 13 -34 -22 -10 -35 Q-3 -38 2 -25 Q12 -40 20 -31 C42 -10 18 28 -8 38Z',
          wash,
          '#fff3f58a',
          1.4
        );
        path('M-8 36 Q-6 1 17 -29 Q8 0 -8 36', '#ffffff50');
        path('M-8 34 Q-8 2 -20 -12 M-8 34 Q-1 6 14 -1', null, '#c84a762e', 1.6);
      } else {
        const outline =
          variant === 0
            ? 'M0 32 L-32 25 L-22 13 L-42 -5 L-24 -5 L-26 -24 L-10 -15 L0 -43 L10 -15 L26 -24 L24 -5 L42 -5 L22 13 L32 25Z'
            : 'M0 32 C-36 8 -23 -17 10 -42 Q8 -32 19 -12 C29 8 16 25 0 32Z';
        path(outline, wash, '#a84d2945', 1);
        path(
          variant === 0
            ? 'M-3 43 L0 31 L0 -33 M0 17 L-29 -1 M0 17 L29 -1 M0 9 L-17 -13 M0 9 L17 -13'
            : 'M-5 44 Q1 28 7 -32 M1 19 L-14 1 M3 10 L17 -5 M4 -1 L-8 -16',
          null,
          '#944522a8',
          2
        );
      }
    } else if (scene === 'snow') {
      halo(44, 0.4);
      if (variant === 0) {
        for (let arm = 0; arm < 6; arm++) {
          path('M0 0 V-37 M-10 -24 L0 -15 L10 -24 M-7 -32 L0 -25 L7 -32', null, color, 4);
          g.rotate(tau / 6);
        }
      } else {
        g.fillStyle = color;
        g.beginPath();
        g.arc(0, 0, variant === 1 ? 14 : 20, 0, tau);
        g.fill();
      }
    } else {
      halo(48, scene === 'stars' ? 0.38 : 0.54);
      halo(19, 0.95);
      if (scene === 'stars' && variant !== 1) {
        path('M0 -43 Q3 -4 32 0 Q3 3 0 43 Q-3 3 -32 0 Q-3 -4 0 -43Z', color);
      }
      g.fillStyle = '#fffef4';
      g.beginPath();
      g.arc(0, 0, scene === 'stars' ? 4 : 6, 0, tau);
      g.fill();
    }
    return canvas;
  }

  function spawn() {
    const depth = random();
    return {
      x: random(),
      y: random(),
      dx: 0,
      dy: 0,
      depth,
      phase: random() * tau,
      rate: 0.58 + random() * 0.8,
      spin: (random() - 0.5) * 2.3,
      variant: Math.floor(random() * 3),
      angle: random() * tau,
    };
  }
  function configure() {
    const p = ctx.params;
    const key = [p.scene, p.palette, p.color].join('/');
    if (styleKey !== key) {
      styleKey = key;
      atlas = palettes[p.scene].map((color, i) =>
        texture(p.scene, p.palette === 'custom' ? p.color : color, i)
      );
    }
    while (particles.length < p.count) particles.push(spawn());
    particles.length = Math.round(p.count);
    nextMeasure = 0;
  }
  function visibleBox(selector) {
    for (const node of document.querySelectorAll(selector)) {
      const box = node.getBoundingClientRect();
      if (box.width && box.height) return box;
    }
    return null;
  }
  function edge(box, x, y) {
    return Math.max(box.left - x, x - box.right, box.top - y, y - box.bottom);
  }

  function draw(g, now, dt) {
    const p = ctx.params,
      w = innerWidth,
      h = innerHeight;
    if (!w || !h) return;
    if (p.quiet && now >= nextMeasure) {
      reading = visibleBox(
        '.thread-scroll-container [class*="transcriptContent-"], .group\\/settings'
      );
      quietBoxes = Array.from(
        document.querySelectorAll(
          '[data-codex-composer-root], [data-composer-request-card], .messaging-embedded .composer-wrap, [data-new-tab-scroll-root], [data-summary-panel-variant]'
        ),
        (node) => node.getBoundingClientRect()
      ).filter((box) => box.width && box.height);
      nextMeasure = now + 420;
    }
    const delta = Math.min(dt, 64) / 1000;
    const t = (delta * p.speed) / 100;
    elapsed += t;
    const breeze = p.sway / 100;
    const star = p.scene === 'stars',
      fire = p.scene === 'fireflies';
    const snow = p.scene === 'snow',
      leaf = p.scene === 'leaves';
    const falling = !star && !fire;
    const gust = Math.sin(elapsed * 0.42) * 7 * breeze;
    const decay = Math.exp(-delta * 4.6);
    const pad = 42,
      width = w + pad * 2,
      height = h + pad * 2;
    const base = star ? 22 : fire ? 31 : snow ? 13 : leaf ? 23 : 19;
    g.save();
    g.globalCompositeOperation = 'source-over';
    for (const a of particles) {
      const z = 0.42 + a.depth * 0.78;
      const u = elapsed * a.rate + a.phase;
      const drift = star ? 0.045 : fire ? 0.32 : 1;
      const side =
        (p.wind + gust) * drift +
        breeze * (star ? 1 : fire ? 19 : snow ? 12 : 32) * Math.cos(u * 1.23 + a.phase);
      const down = star
        ? Math.sin(u) * 0.55 * breeze
        : fire
          ? -6 + Math.sin(u * 1.36) * 17 * breeze
          : (snow ? 32 : leaf ? 49 : 41) * (0.76 + 0.24 * a.rate) + Math.sin(u * 2) * 5 * breeze;
      a.x = (a.x + (side * t * z) / width + 1) % 1;
      a.y = (a.y + (down * t * z) / height + 1) % 1;
      const x = a.x * width - pad,
        y = a.y * height - pad;
      const rx = x - pointer.x,
        ry = y - pointer.y;
      const r = Math.sqrt(rx * rx + ry * ry);
      const push = p.repel && r < 105 ? ((1 - r / 105) ** 2 * 62) / Math.max(r, 1) : 0;
      a.dx = a.dx * decay + rx * push * (1 - decay);
      a.dy = a.dy * decay + ry * push * (1 - decay);
      const px = x + a.dx,
        py = y + a.dy;
      let alpha = (p.opacity / 100) * (0.52 + 0.48 * a.depth);
      if (p.quiet) {
        for (const box of quietBoxes) alpha *= clamp((edge(box, px, py) - 10) / 26);
        if (reading) alpha *= 0.24 + 0.76 * clamp((edge(reading, px, py) + 32) / 80);
      }
      const pulse = (1 + Math.sin(u * (star ? 1.62 : 2.35))) / 2;
      if (!falling) alpha *= 0.22 + 0.78 * pulse * pulse;
      if (alpha < 0.012) continue;
      const size = ((base * z * p.size) / 100) * (falling ? 1 : 0.74 + pulse * 0.38);
      const tilt = falling && !snow ? 0.21 + 0.79 * Math.abs(Math.cos(u * 1.35)) : 1;
      a.angle += a.spin * t * (snow ? 0.42 : 0.65);
      g.save();
      g.globalAlpha = alpha;
      g.translate(px, py);
      g.rotate(star ? Math.sin(u) * 0.13 : a.angle + 0.63 * Math.sin(u) * breeze);
      g.scale(tilt, 1);
      g.drawImage(atlas[a.variant], -size / 2, -size / 2, size, size);
      g.restore();
    }
    g.restore();
  }

  // A CSS probe follows hosted dialogs even when they are portalled. ResizeObserver
  // stops only this painter, without polling the conversation or hiding other effects.
  const probe = document.createElement('span');
  probe.setAttribute('data-woodfish-nature-probe', '');
  ctx.style(`
    [data-woodfish-nature-probe] { position: absolute; width: 1px; height: 1px; visibility: hidden; }
    body:has([role="dialog"]:not([hidden], [aria-hidden="true"], [data-state="closed"])
      :is([data-image-preview-composer], [data-image-preview-toolbar], [data-image-viewer-canvas], [class*="--image-preview-live-gallery-fit-bottom"]))
      [data-woodfish-nature-probe] { width: 0; }
  `);
  ctx.layer.append(probe);
  let previewOpen = probe.offsetWidth === 0;
  configure();
  // The shared canvas is cleared every host frame, even when a painter skips
  // drawing. Keep the last nature frame intact while typing/scrolling runs at vsync.
  const canvas = document.createElement('canvas');
  canvas.setAttribute('data-woodfish-nature', '');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const graphics = canvas.getContext('2d');
  ctx.layer.append(canvas);
  let frame = 0;
  let lastPaint = null;
  let disposed = false;

  function clear() {
    graphics.resetTransform();
    graphics.clearRect(0, 0, canvas.width, canvas.height);
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (lastPaint !== null) clear();
    lastPaint = null;
  }
  function tick(now) {
    frame = 0;
    if (disposed || previewOpen || media.matches || ctx.simplified()) return stop();
    // Whole refresh intervals: 60 Hz -> 60, 120 -> 60, 144 -> 72, 165 -> 55.
    // Integrate real elapsed time, never advance by the number of callbacks.
    if (lastPaint === null || now - lastPaint >= 13) {
      const ratio = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(innerWidth * ratio));
      const height = Math.max(1, Math.round(innerHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        nextMeasure = 0;
      } else {
        clear();
      }
      graphics.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(graphics, now, lastPaint === null ? 0 : now - lastPaint);
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (disposed || !graphics || previewOpen || media.matches || ctx.simplified()) return stop();
    if (!frame) frame = requestAnimationFrame(tick);
  }
  const previewObserver = new ResizeObserver(([entry]) => {
    previewOpen = entry.contentRect.width === 0;
    nextMeasure = 0;
    if (previewOpen) leave();
    wake();
  });
  previewObserver.observe(probe);
  function leave() {
    pointer.x = pointer.y = -1000;
  }
  ctx.on(window, 'pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });
  ctx.on(window, 'pointerout', (e) => {
    if (!e.relatedTarget) leave();
  });
  ctx.on(window, 'blur', () => {
    leave();
    stop();
  });
  ctx.on(window, 'focus', wake);
  ctx.on(window, 'resize', () => {
    nextMeasure = 0;
    wake();
  });
  ctx.on(document, 'visibilitychange', wake);
  ctx.on(media, 'change', wake);
  const motionObserver = new MutationObserver(wake);
  motionObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-reduced-motion'],
  });
  wake();
  return {
    update() {
      configure();
      wake();
    },
    dispose() {
      disposed = true;
      stop();
      motionObserver.disconnect();
      previewObserver.disconnect();
      canvas.remove();
      probe.remove();
      atlas = [];
      particles.length = 0;
    },
  };
};
