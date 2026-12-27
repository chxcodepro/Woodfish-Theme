/*
 * 浮层毛玻璃：菜单、弹窗、下拉和浮层用磨砂玻璃，弹出时淡入，列表项跟着指针微微发亮。
 * 只动浮层，主界面不动（Codex 自己的 Windows 11 Mica 照常）。亚克力滤镜和指针柔光用
 * 宿主提供的 ctx.lib 小工具（同一套代码也在 VS Code 里用）。
 * dsh 的菜单和弹出框本来就是从三个变量画出来的毛玻璃（自带弹出动画），所以在 dsh 里只改
 * 这三个变量，再加指针柔光。
 */
module.exports = function glass(ctx) {
  const lib = ctx.lib;
  const dsh = ctx.host === 'dsh';
  let reveal = null;
  let acrylic = null;

  function rule(selector, lines) {
    return `${selector} {\n${lines.map((line) => `  ${line}`).join('\n')}\n}`;
  }

  /* dsh: tint, noise, blur, optional radius and animations across floating surfaces. */
  function dshGlass(filter) {
    const p = ctx.params;
    const targets = ctx.selectors.floatingLayer;
    // :root:root lifts the rule above dsh's own blocks on <body> (up to 0,2,2).
    const scope = ':root:root body';
    const tint = `color-mix(in oklab, var(--dsw-alias-bg-layer-2) ${Math.round(p.opacity * 100)}%, transparent)`;
    const surface =
      p.noise > 0 ? `${lib.noiseDataUri(p.noise)}, linear-gradient(${tint}, ${tint})` : tint;
    const opaque = [
      '--dsw-menu-surface-fill: var(--dsw-alias-bg-layer-2);',
      '--dsw-menu-backdrop-filter: none;',
      '--dsw-specific-menu: var(--dsw-alias-bg-layer-2);',
    ];
    const parts = [
      rule(scope, [
        `--dsw-menu-surface-fill: ${tint};`,
        `--dsw-specific-menu: ${surface};`,
        `--dsw-menu-backdrop-filter: ${filter};`,
      ]),
      rule(':root:root[data-woodfish-perf="performance"] body', opaque),
      `@media (prefers-reduced-transparency: reduce) {\n${rule(scope, opaque)}\n}`,
    ];
    if (p.borderRadius > 0) {
      parts.push(
        rule(':is([data-menu-material], [role="menu"], [role="listbox"], [role="dialog"])', [
          `border-radius: calc(${p.borderRadius}px * var(--squircle-k, 1)) !important;`,
          'corner-shape: var(--squircle-shape, round) !important;',
        ])
      );
    }
    if (p.animations) {
      const curve = 'cubic-bezier(0.22, 1, 0.36, 1)';
      parts.push(
        '@keyframes woodfish-dsh-glass-pop { from { opacity: 0; transform: translateY(-4px) scale(0.985); } }',
        rule(
          `:where(${targets}):is([data-menu-material], [role="menu"], [role="listbox"], [role="dialog"])`,
          [`animation: woodfish-dsh-glass-pop 180ms ${curve} backwards;`]
        ),
        `:root[data-woodfish-perf="performance"] :where(${targets}),\n:root[data-reduced-motion="true"] :where(${targets}) { animation: none !important; }`,
        `@media (prefers-reduced-motion: reduce) { :where(${targets}) { animation: none !important; } }`
      );
    } else {
      parts.push(rule(`:where(${targets})`, ['animation: none !important;']));
    }
    return parts;
  }

  function revealCss() {
    const revealed = '[data-woodfish-reveal="true"]';
    const light = dsh ? 'body:not([data-ds-dark-theme])' : '[data-theme="light"]';
    return [
      rule(':root', [
        '--woodfish-reveal-color: rgb(255 255 255 / 9%);',
        '--woodfish-reveal-size: 120px;',
      ]),
      rule(light, ['--woodfish-reveal-color: rgb(0 0 0 / 6%);']),
      rule(revealed, [
        'background-image: radial-gradient(circle var(--woodfish-reveal-size) at var(--woodfish-reveal-x, 50%) var(--woodfish-reveal-y, 50%), var(--woodfish-reveal-color), transparent 100%) !important;',
      ]),
      `:root[data-woodfish-perf="performance"] ${revealed},\n:root[data-reduced-motion="true"] ${revealed} { background-image: none !important; }`,
      `@media (prefers-reduced-motion: reduce) { ${revealed} { background-image: none !important; } }`,
    ];
  }

  // The same request card can move from the thread to the image viewer. Match the
  // question controls, never the approval cards which share its outer component.
  function questionCss(p) {
    const card =
      '[data-composer-request-card]:has([data-request-input-other-row], [data-request-input-submit], [data-question-actions])';
    const row = card + ' [data-request-input-other-row]';
    const option = card + ' button:is([role="radio"], [role="checkbox"])';
    const surface = 'var(--color-surface-elevated, var(--color-surface, Canvas))';
    const ink = 'var(--color-text, CanvasText)';
    const tint = Math.round(58 + 42 * p.opacity);
    const filter = `blur(${p.blur}px) saturate(${p.saturate}%)`;
    const toolbar =
      '[data-image-preview-toolbar] [role="toolbar"]:not([role="toolbar"] [role="toolbar"])';
    const panels = `:is(${card}, ${toolbar})`;
    return [
      rule(panels, [
        `background: ${surface} !important;`,
        `border-color: color-mix(in srgb, ${ink} 16%, transparent) !important;`,
        'box-shadow: inset 0 1px 0 rgb(255 255 255 / 7%), 0 8px 26px -12px rgb(0 0 0 / 36%) !important;',
        'corner-shape: round !important;',
      ]),
      `@media not (prefers-reduced-transparency: reduce) {
        @supports (backdrop-filter: blur(1px)) {
          ${rule(`:root:not([data-woodfish-perf="performance"]) ${panels}`, [
            `background: color-mix(in srgb, ${surface} ${tint}%, transparent) !important;`,
            `backdrop-filter: ${filter} !important;`,
          ])}
        }
      }`,
      rule(`${option}:enabled:hover`, [
        `background-color: color-mix(in srgb, ${ink} 8%, transparent) !important;`,
      ]),
      rule(`${option}[aria-checked="true"]`, [
        `background-color: color-mix(in srgb, ${ink} 13%, transparent) !important;`,
      ]),
      rule(row, [
        'min-width: 0;',
        'border-radius: 14px !important;',
        `background-color: color-mix(in srgb, ${ink} 6%, transparent) !important;`,
        `box-shadow: inset 0 0 0 1px color-mix(in srgb, ${ink} 14%, transparent) !important;`,
      ]),
      rule(`${row}:focus-within`, [
        `box-shadow: inset 0 0 0 1.5px color-mix(in srgb, ${ink} 50%, transparent) !important;`,
      ]),
      rule(`${row} [data-rich-text-layout]`, [
        'scrollbar-width: thin;',
        `scrollbar-color: color-mix(in srgb, ${ink} 28%, transparent) transparent;`,
      ]),
      rule(`${row} [data-rich-text-layout]:not([data-overflowing])`, [
        'scrollbar-width: none !important;',
      ]),
      rule(`${row} [contenteditable="true"]`, [
        `color: ${ink} !important;`,
        '-webkit-text-fill-color: currentColor !important;',
        'caret-color: currentColor !important;',
      ]),
      rule(`${row} [data-placeholder]::before`, [
        `color: color-mix(in srgb, ${ink} 66%, transparent) !important;`,
      ]),
      // Keep the photo on the native neutral backdrop. Do not repeat the chat wallpaper.
      rule(
        '[data-image-preview-composer] [data-codex-composer-root] [data-composer-surface-variant]:is([data-composer-surface-variant="default"], [data-composer-surface-variant="opaque"])',
        [
          'background-image: none !important;',
          `background-color: color-mix(in srgb, ${surface} 90%, transparent) !important;`,
        ]
      ),
    ];
  }

  function css() {
    const p = ctx.params;
    // A full-screen image viewer is also a dialog. Leave its image, backdrop,
    // opening transition and zoom transforms entirely to the host.
    const viewer =
      '[role="dialog"]:has([data-image-preview-composer], [data-image-preview-toolbar], [data-image-viewer-canvas], [class*="--image-preview-live-gallery-fit-bottom"])';
    const targets = dsh
      ? ctx.selectors.floatingLayer
      : `:is(${ctx.selectors.floatingLayer}):not(${viewer})`;
    const surface = 'var(--color-surface-elevated, var(--app-color-background-elevated-primary))';
    const filter =
      p.mode === 'acrylic'
        ? `url(#${lib.acrylicFilterId}) saturate(${p.saturate}%)`
        : `blur(${p.blur}px) saturate(${p.saturate}%)`;
    if (dsh) return [...dshGlass(filter), ...(p.reveal ? revealCss() : [])].join('\n\n');
    const glassLines = [
      `background-color: color-mix(in oklab, ${surface} ${Math.round(p.opacity * 100)}%, transparent) !important;`,
      // A hairline and a soft shadow keep thin glass readable over busy backgrounds.
      'border-color: color-mix(in oklab, var(--app-color-text-foreground, currentColor) 14%, transparent) !important;',
      'box-shadow: 0 0 0 1px color-mix(in oklab, var(--app-color-text-foreground, currentColor) 8%, transparent), 0 10px 24px -12px rgb(0 0 0 / 45%) !important;',
      `-webkit-backdrop-filter: ${filter} !important;`,
      `backdrop-filter: ${filter} !important;`,
    ];
    if (p.noise > 0) glassLines.push(`background-image: ${lib.noiseDataUri(p.noise)} !important;`);
    if (p.borderRadius > 0) glassLines.push(`border-radius: ${p.borderRadius}px !important;`);
    const parts = [
      `@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {\n${rule(targets, glassLines)}\n}`,
      rule(`:root[data-woodfish-perf="performance"] :is(${targets})`, [
        `background-color: ${surface} !important;`,
        'background-image: none !important;',
        'backdrop-filter: none !important;',
        '-webkit-backdrop-filter: none !important;',
        'box-shadow: 0 0 0 1px color-mix(in oklab, var(--app-color-text-foreground, currentColor) 10%, transparent), 0 6px 16px -8px rgb(0 0 0 / 28%) !important;',
        'animation: none !important;',
      ]),
      `@media (prefers-reduced-transparency: reduce) {\n${rule(targets, ['backdrop-filter: none !important;', '-webkit-backdrop-filter: none !important;', 'background-image: none !important;'])}\n}`,
      // Section headers in the composer menu are opaque strips; let the glass through.
      rule(ctx.selectors.composerMenuHeader, ['background-color: transparent !important;']),
      ...questionCss(p),
    ];
    if (p.animations) {
      const curve = 'cubic-bezier(0.22, 1, 0.36, 1)';
      const face = `:where(${targets})`;
      const drop = `${face}:is([role="menu"], [role="listbox"], [data-slot="popover-content"])[data-state="open"]`;
      const zoom = `${face}[role="dialog"][data-state="open"], [popover] > ${face}[data-anchor-positioning="native"]`;
      parts.push(
        '@keyframes woodfish-glass-drop { from { opacity: 0; transform: translateY(-6px) scale(0.985); } }',
        '@keyframes woodfish-glass-zoom { from { opacity: 0; transform: scale(0.97); } }',
        rule(drop, [`animation: woodfish-glass-drop 200ms ${curve} backwards;`]),
        rule(zoom, [`animation: woodfish-glass-zoom 250ms ${curve} backwards;`]),
        `:root[data-reduced-motion="true"] :is(${drop}, ${zoom}) { animation: none !important; }`,
        `@media (prefers-reduced-motion: reduce) { :is(${drop}, ${zoom}) { animation: none !important; } }`
      );
    }
    if (p.reveal) parts.push(...revealCss());
    return parts.join('\n\n');
  }

  function apply() {
    const p = ctx.params;
    ctx.style(css());
    if (p.reveal && !reveal) reveal = lib.startReveal({ targets: [ctx.selectors.revealTarget] });
    if (!p.reveal && reveal) {
      reveal();
      reveal = null;
    }
    const acrylicBlur = p.mode === 'acrylic' ? p.blur : null;
    if (acrylic && acrylic.blur !== acrylicBlur) {
      acrylic.dispose();
      acrylic = null;
    }
    if (acrylicBlur !== null && !acrylic) {
      acrylic = { blur: acrylicBlur, dispose: lib.mountAcrylicFilter({ blur: acrylicBlur }) };
    }
  }

  apply();
  return {
    update: apply,
    dispose() {
      if (reveal) reveal();
      if (acrylic) acrylic.dispose();
    },
  };
};
