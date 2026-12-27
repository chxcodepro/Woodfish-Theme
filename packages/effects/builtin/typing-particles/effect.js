/*
 * 打字粒子：插入文字时，从光标处迸出一簇光点，颜色取主题的渐变色。
 * 订阅统一的“插入文字”事件（ctx.onInsert），所以 VS Code 里你打字、Codex 输入框里你打字、
 * Codex 流式吐字都会触发。AI 吐字很快时按每秒上限限流，长回复不会堆满粒子。
 */
module.exports = function typingParticles(ctx) {
  /** Particles drawn per second at most, however fast text arrives. */
  const MAX_PER_SECOND = 240;
  const dots = [];
  let budget = MAX_PER_SECOND;
  let budgetAt = 0;

  function palette() {
    if (ctx.params.colors === 'single') return [ctx.params.color];
    if (ctx.params.colors === 'rainbow') return ctx.rainbow;
    return ctx.theme().stops;
  }

  // A burst usually occupies a few dozen pixels. Keep a padded region until
  // particles cross its edges, so normal motion doesn't resize the backing store.
  const local = ctx.host === 'codex' ? document.createElement('canvas') : undefined;
  let region;
  function fit(g) {
    const scale = window.devicePixelRatio || 1;
    let left = innerWidth,
      top = innerHeight,
      right = 0,
      bottom = 0;
    for (const dot of dots) {
      const pad = dot.size + 2;
      left = Math.min(left, dot.x - pad);
      right = Math.max(right, dot.x + pad);
      top = Math.min(top, dot.y - pad);
      bottom = Math.max(bottom, dot.y + pad);
    }
    left = Math.max(0, left);
    top = Math.max(0, top);
    right = Math.min(innerWidth, right);
    bottom = Math.min(innerHeight, bottom);
    if (right <= left || bottom <= top) return false;
    if (
      !region ||
      region.scale !== scale ||
      left < region.left ||
      right > region.right ||
      top < region.top ||
      bottom > region.bottom ||
      region.right - region.left > right - left + 512 ||
      region.bottom - region.top > bottom - top + 512
    ) {
      const x = Math.max(0, Math.floor((left - 64) * scale));
      const y = Math.max(0, Math.floor((top - 64) * scale));
      const width = Math.ceil(Math.min(innerWidth, right + 96) * scale) - x;
      const height = Math.ceil(Math.min(innerHeight, bottom + 64) * scale) - y;
      region = {
        left: x / scale,
        top: y / scale,
        right: (x + width) / scale,
        bottom: (y + height) / scale,
        scale,
      };
      local.width = width;
      local.height = height;
      local.style.cssText = `position:absolute;pointer-events:none;left:${x / scale}px;top:${y / scale}px;width:${width / scale}px;height:${height / scale}px`;
      if (!local.isConnected) ctx.layer.append(local);
    }
    g.setTransform(scale, 0, 0, scale, -region.left * scale, -region.top * scale);
    return true;
  }

  const painter = ctx.painter((g, now, dt) => {
    const seconds = dt / 1000;
    const drag = Math.pow(0.9, dt / 16.7);
    for (let i = dots.length - 1; i >= 0; i -= 1) {
      const dot = dots[i];
      const age = now - dot.born;
      if (age >= dot.life) {
        dots.splice(i, 1);
        continue;
      }
      dot.vy += ctx.params.gravity * seconds;
      dot.vx *= drag;
      dot.x += dot.vx * seconds;
      dot.y += dot.vy * seconds;
    }
    if (!dots.length) {
      if (local && region) {
        local.remove();
        local.width = local.height = 1;
        region = undefined;
      }
      return false;
    }
    if (local && !fit(g)) return true;
    g.globalCompositeOperation = ctx.theme().mode === 'dark' ? 'lighter' : 'source-over';
    for (let i = dots.length - 1; i >= 0; i -= 1) {
      const dot = dots[i];
      const left = 1 - Math.max(0, now - dot.born) / dot.life;
      g.globalAlpha = Math.min(1, left * 1.4);
      g.fillStyle = dot.color;
      g.beginPath();
      g.arc(dot.x, dot.y, dot.size * (0.55 + 0.45 * left), 0, Math.PI * 2);
      g.fill();
    }
    return true;
  }, local);

  function shake(event) {
    const target = event.block && event.block.closest(ctx.selectors.editorRoot || '*');
    if (!target || typeof target.animate !== 'function') return;
    const x = (Math.random() - 0.5) * 6;
    const y = (Math.random() - 0.5) * 4;
    target.animate(
      [
        { transform: 'translate(0, 0)' },
        { transform: `translate(${x}px, ${y}px)` },
        { transform: 'translate(0, 0)' },
      ],
      { duration: 120, easing: 'ease-out' }
    );
  }

  ctx.onInsert((event) => {
    const wanted = ctx.params.sources;
    if ((wanted !== 'all' && wanted !== event.source) || !event.text || ctx.simplified()) return;
    const now = performance.now();
    budget = Math.min(MAX_PER_SECOND, budget + ((now - budgetAt) / 1000) * MAX_PER_SECOND);
    budgetAt = now;
    const count = Math.min(Math.round(ctx.params.count), Math.floor(budget));
    if (count <= 0) return;
    budget -= count;
    const colors = palette();
    const spread = (ctx.params.spread * Math.PI) / 180;
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
      const speed = ctx.params.speed * (0.4 + Math.random() * 0.6);
      dots.push({
        x: event.x,
        y: event.y + event.height * 0.6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: ctx.params.size * (0.6 + Math.random() * 0.4),
        life: ctx.params.life * (0.6 + Math.random() * 0.4),
        born: now,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    if (ctx.params.shake && event.source === 'user') shake(event);
    painter.wake();
  });

  return {
    dispose() {
      local?.remove();
    },
    update() {
      painter.wake();
    },
  };
};
