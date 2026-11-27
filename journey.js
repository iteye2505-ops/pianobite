// MusicBite journey: level map, world carousel, world banner and screen transitions.
// Works on top of the existing screens: it restyles the same buttons, so every
// click handler, unlock rule and test keeps working.
(() => {
  const OFFS = [0, 14, 22, 14, 0, -14, -22, -14];           // the road's S-curve, in % of the row
  const motionOK = () => !(typeof fxLite === 'function' && fxLite());
  let lastWorld = null, lastScreen = null;

  const css = document.createElement('style');
  css.textContent = `
  /* ---------- world carousel ---------- */
  main.app .worlds{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px 4px 12px;margin:14px -14px 0;padding-left:14px;padding-right:14px;
    scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,transparent,#000 14px,#000 calc(100% - 14px),transparent);mask-image:linear-gradient(90deg,transparent,#000 14px,#000 calc(100% - 14px),transparent)}
  main.app .worlds::-webkit-scrollbar{display:none}
  main.app .worlds .world{flex:1 0 84px;scroll-snap-align:center;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:10px 6px 9px;border-radius:22px;transition:transform .25s cubic-bezier(.3,1.4,.5,1),background .25s,box-shadow .25s}
  main.app .worlds .world .wi{width:56px;height:56px;border-radius:50%;font-size:24px;
    background:radial-gradient(closest-side,#fff 79%,transparent 80% 100%),conic-gradient(var(--wc) calc(var(--p,0)*1%),rgba(34,34,59,.1) 0)}
  main.app .worlds .world b{font-size:12.5px;line-height:1.15}
  main.app .worlds .world small{font-size:11px}
  main.app .worlds .world.on{transform:translateY(-3px) scale(1.04)}
  main.app .worlds .world.on .wi{background:radial-gradient(closest-side,rgba(255,255,255,.95) 79%,transparent 80% 100%),conic-gradient(var(--ink) calc(var(--p,0)*1%),rgba(255,255,255,.55) 0)}
  @media(max-width:520px){main.app .worlds .world{flex-direction:column;align-items:center;padding:10px 6px 9px}main.app .worlds .world .wi{font-size:24px}main.app .worlds .world b{font-size:12.5px}main.app .worlds .world small{font-size:11px}}
  /* ---------- world banner ---------- */
  .wbanner{display:flex;gap:14px;align-items:center;margin:4px 0 6px;padding:14px;border-radius:24px;position:relative;overflow:hidden}
  .wbanner .wbi{flex:none;width:62px;height:62px;border-radius:20px;display:grid;place-items:center;font-size:32px;background:var(--wc);box-shadow:0 6px 0 color-mix(in srgb,var(--wc) 65%,black),0 12px 24px color-mix(in srgb,var(--wc) 45%,transparent);animation:wbpop .5s cubic-bezier(.3,1.6,.5,1)}
  .wbanner h2{margin:0;font-family:Fredoka,sans-serif;font-weight:600;font-size:22px;color:var(--ink)}
  .wbanner p{margin:2px 0 8px;font-size:13px;color:var(--muted)}
  .wbanner .wbbar{height:10px;border-radius:99px;background:rgba(34,34,59,.08);overflow:hidden}
  .wbanner .wbbar i{display:block;height:100%;border-radius:99px;background:var(--wc);width:0;transition:width .9s cubic-bezier(.3,1,.4,1) .2s}
  .wbanner .wbstars{position:absolute;top:12px;right:14px;font-weight:900;font-size:13px;color:#7A4E00;background:rgba(255,243,196,.9);border-radius:99px;padding:3px 9px}
  .wbanner::after{content:"♫";position:absolute;right:-8px;bottom:-26px;font-size:96px;color:var(--wc);opacity:.18;transform:rotate(-12deg);pointer-events:none}
  @keyframes wbpop{from{transform:scale(.4) rotate(-20deg)}}
  /* ---------- the road ---------- */
  .levels.path{display:flex!important;flex-direction:column;gap:14px;position:relative;padding:18px 0 22px;grid-template-columns:none}
  .levels.path > svg.trail{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;overflow:visible}
  .levels.path > .lv{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:12px;flex-direction:row;
    min-height:0;padding:0;background:none!important;border:none!important;box-shadow:none!important;text-align:left;transform:translateX(var(--x,0%));border-radius:0}
  .levels.path > .lv:not(:disabled):hover{transform:translateX(var(--x,0%))}
  .levels.path .nd{position:relative;flex:none;width:68px;height:68px;border-radius:50%;display:grid;place-items:center;
    background:#fff;border:4px solid #fff;box-shadow:0 6px 0 rgba(34,34,59,.14),0 10px 22px rgba(86,62,170,.16);transition:transform .15s}
  .levels.path .nd .num{width:auto;height:auto;background:none!important;box-shadow:none!important;font-family:Fredoka,sans-serif;font-size:24px;font-weight:600;color:var(--ink)}
  .levels.path .nd .lock{position:static;font-size:22px}
  .levels.path > .lv:active .nd{transform:translateY(4px);box-shadow:0 2px 0 rgba(34,34,59,.14)}
  .levels.path > .lv.done .nd{background:var(--wc);box-shadow:0 6px 0 color-mix(in srgb,var(--wc) 65%,black),0 10px 22px color-mix(in srgb,var(--wc) 40%,transparent)}
  .levels.path > .lv.done .nd.gold{border-color:#FFD23F;box-shadow:0 0 0 3px #fff,0 6px 0 #E0A800,0 0 22px rgba(255,200,0,.55)}
  .levels.path > .lv.done .nd.gold::after{content:"👑";position:absolute;top:-17px;font-size:18px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.2))}
  .levels.path > .lv:disabled{opacity:1}
  .levels.path > .lv:disabled .nd{background:#ECEAF3;border-color:#F6F5FA;box-shadow:0 5px 0 rgba(34,34,59,.1)}
  .levels.path > .lv:disabled .lb{opacity:.6}
  .levels.path > .lv.cur .nd{width:82px;height:82px;background:var(--wc);border-color:#fff;box-shadow:0 7px 0 color-mix(in srgb,var(--wc) 65%,black),0 12px 26px color-mix(in srgb,var(--wc) 50%,transparent)}
  .levels.path > .lv.cur .nd::before{content:"";position:absolute;inset:-10px;border-radius:50%;border:3px solid var(--wc);opacity:.6;animation:ring 1.8s ease-out infinite}
  @keyframes ring{from{transform:scale(.85);opacity:.7}to{transform:scale(1.35);opacity:0}}
  .levels.path .flag{position:absolute;top:-34px;left:50%;transform:translateX(-50%);background:var(--ink);color:#fff;font-family:Fredoka,sans-serif;font-weight:600;font-size:13px;letter-spacing:.06em;padding:4px 10px;border-radius:10px;white-space:nowrap;animation:flagbob 1.6s ease-in-out infinite}
  .levels.path .flag::after{content:"";position:absolute;bottom:-5px;left:50%;margin-left:-5px;border:5px solid transparent;border-bottom:0;border-top-color:var(--ink)}
  @keyframes flagbob{50%{transform:translate(-50%,-5px)}}
  .levels.path .buddy{position:absolute;width:40px;height:40px;bottom:-6px;animation:idle 2.6s ease-in-out infinite}
  .levels.path .buddy.r{right:-46px}.levels.path .buddy.l{left:-46px}
  .levels.path .lb{display:block;max-width:min(46%,210px);padding:9px 12px;border-radius:16px;line-height:1.25}
  .levels.path .lb b{display:block;font-size:14px;color:var(--ink)}
  .levels.path .lb small{display:block;font-size:11.5px;color:var(--muted);margin-top:2px}
  .levels.path .lb .stars{margin-top:3px;font-size:13px;letter-spacing:1px}
  .levels.path .lb .tag{position:static;display:inline-block;margin-bottom:3px}
  .levels.path.anim .nd{animation:ndpop .5s cubic-bezier(.3,1.6,.5,1) backwards;animation-delay:calc(var(--i) * 70ms + 150ms)}
  .levels.path.anim .lb{animation:lbin .45s ease-out backwards;animation-delay:calc(var(--i) * 70ms + 250ms)}
  @keyframes ndpop{from{transform:scale(0)}}
  @keyframes lbin{from{opacity:0;transform:translateY(8px)}}
  .levels.path .deco{position:absolute;z-index:0;font-size:22px;color:var(--wc);opacity:.35;pointer-events:none;animation:idle 4s ease-in-out infinite}
  /* ---------- screen transitions ---------- */
  main.app.in-fwd{animation:scrfwd .34s cubic-bezier(.2,.8,.3,1)}
  main.app.in-back{animation:scrback .34s cubic-bezier(.2,.8,.3,1)}
  main.app.in-pop{animation:scrpop .4s cubic-bezier(.3,1.4,.5,1)}
  main.app.in-fade{animation:scrfade .3s ease-out}
  @keyframes scrfwd{from{opacity:0;transform:translateX(36px)}}
  @keyframes scrback{from{opacity:0;transform:translateX(-36px)}}
  @keyframes scrpop{from{opacity:0;transform:scale(.94)}}
  @keyframes scrfade{from{opacity:0;transform:translateY(10px)}}
  `;
  document.head.appendChild(css);

  // ---------- world carousel ----------
  function carousel(){
    const row = $app.querySelector('.worlds'); if (!row) return;
    row.setAttribute('role', 'tablist'); row.setAttribute('aria-label', 'Worlds');
    row.querySelectorAll('.world').forEach(w => {
      const sm = w.querySelector('small'), m = sm && sm.textContent.match(/(\d+)\s*\/\s*(\d+)/);
      if (m) { w.style.setProperty('--p', Math.round(100 * +m[1] / Math.max(1, +m[2]))); sm.textContent = `${m[1]}/${m[2]} levels`; }
      w.setAttribute('role', 'tab'); w.setAttribute('aria-selected', w.classList.contains('on') ? 'true' : 'false');
    });
    const sel = row.querySelector('.world.on');
    if (sel) row.scrollLeft = sel.offsetLeft - (row.clientWidth - sel.offsetWidth) / 2;
  }

  // ---------- world banner ----------
  function banner(){
    const sel = $app.querySelector('.world.on'); if (!sel || $app.querySelector('.wbanner')) return;
    const tiles = [...$app.querySelectorAll('.levels .lv')];
    const done = tiles.filter(t => t.classList.contains('done')).length;
    const stars = $app.querySelectorAll('.levels .lv .stars .on').length;
    const icon = (sel.querySelector('.wi') || {}).textContent || '🎹';
    const name = (sel.querySelector('b') || {}).textContent || '';
    const mod = (sel.dataset.world && {notes:1, rhythm:2, chords:3, harmony:4, worship:5, jazz:6, create:7, perform:8, gfret:1, gchords:3, gkeys:4, gworship:5, gjazz:6, gcreate:7, gperform:8, vfret:1, vgroove:2, vtones:3, vkeys:4, vchurch:5, vjazz:6, vstyle:7, vperform:8, dkit:1, dpulse:2, dcoord:3, dfills:4, dchurch:5, djazz:6, dstyle:7, dperf:8}[sel.dataset.world]) || '';
    const pct = tiles.length ? Math.round(100 * done / tiles.length) : 0;
    const msg = pct === 100 ? 'World complete. Go for three stars everywhere!' : done === 0 ? 'Start at level 1 and follow the road.' : `${tiles.length - done} level${tiles.length - done === 1 ? '' : 's'} to go. Keep following the road!`;
    const html = `<div class="wbanner glass"><div class="wbi" aria-hidden="true">${icon}</div><div style="flex:1;min-width:0"><h2>${esc(name)}</h2><p>Module ${mod} · ${msg}</p>
      <div class="wbbar" role="progressbar" aria-label="${esc(name)} progress" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i></i></div></div><span class="wbstars" aria-label="${stars} stars">★ ${stars}</span></div>`;
    const worlds = $app.querySelector('.worlds');
    if (worlds) worlds.insertAdjacentHTML('afterend', html);
    requestAnimationFrame(() => requestAnimationFrame(() => { const i = $app.querySelector('.wbanner .wbbar i'); if (i) i.style.width = pct + '%'; }));
  }

  // ---------- level road ----------
  function road(grid, animate){
    if (grid.classList.contains('path')) return;
    grid.classList.add('path');
    const tiles = [...grid.querySelectorAll(':scope > .lv')];
    const cur = tiles.find(t => !t.classList.contains('done') && !t.disabled);
    tiles.forEach((btn, i) => {
      const off = OFFS[i % OFFS.length];
      const num = btn.querySelector('.num'), b = btn.querySelector('b'), sm = btn.querySelector('small'), st = btn.querySelector('.stars'), tag = btn.querySelector('.tag'), lock = btn.querySelector('.lock');
      const nd = document.createElement('span'); nd.className = 'nd'; nd.setAttribute('aria-hidden', 'true'); nd.style.setProperty('--i', i);
      if (lock) { nd.appendChild(lock); if (num) { num.style.display = 'none'; nd.appendChild(num); } } else if (num) nd.appendChild(num);
      const lb = document.createElement('span'); lb.className = 'lb glass'; lb.style.setProperty('--i', i);
      if (tag) lb.appendChild(tag);
      [b, sm, st].forEach(x => x && lb.appendChild(x));
      btn.textContent = '';
      const labelLeft = off > 0 || (off === 0 && i % 8 === 4);
      if (labelLeft) btn.append(lb, nd); else btn.append(nd, lb);
      btn.style.setProperty('--x', off + '%');
      if (btn.classList.contains('done') && st && st.querySelectorAll('.on').length === 3) nd.classList.add('gold');
      if (btn === cur) {
        btn.classList.add('cur'); btn.setAttribute('aria-current', 'step');
        nd.insertAdjacentHTML('beforeend', `<span class="flag">${tiles.some(t => t.classList.contains('done')) ? 'NEXT' : 'START'}</span>`);
        if (typeof BITEY_SVG !== 'undefined') nd.insertAdjacentHTML('beforeend', `<span class="buddy ${labelLeft ? 'r' : 'l'}">${BITEY_SVG}</span>`);
      }
      const state = btn.disabled ? 'locked' : btn.classList.contains('done') ? `${st ? st.querySelectorAll('.on').length : 0} of 3 stars` : 'not played yet';
      if (st) st.setAttribute('aria-hidden', 'true');
      lb.insertAdjacentHTML('afterbegin', `<span class="sr-only">Level ${num ? num.textContent : i + 1}, ${state}${btn === cur ? ', up next' : ''}: </span>`);
    });
    if (animate && motionOK()) grid.classList.add('anim');
    // decorations
    ['♪', '♫', '♩', '♬'].forEach((g, k) => { if (tiles.length > k * 2 + 1) { const d = document.createElement('span'); d.className = 'deco'; d.setAttribute('aria-hidden', 'true'); d.textContent = g; d.style.cssText = `top:${8 + k * 24}%;${k % 2 ? 'left' : 'right'}:${2 + (k * 7) % 9}%;animation-delay:${k * .7}s`; grid.appendChild(d); } });
    requestAnimationFrame(() => trail(grid, animate));
  }
  function trail(grid, animate){
    const old = grid.querySelector(':scope > svg.trail'); if (old) old.remove();
    const nodes = [...grid.querySelectorAll(':scope > .lv .nd')]; if (nodes.length < 2) return;
    const box = grid.getBoundingClientRect(); if (!box.width) return;
    const pts = nodes.map(n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    const seg = (a, b) => { const dy = (b[1] - a[1]) * 0.55; return ` C ${a[0]} ${a[1] + dy} ${b[0]} ${b[1] - dy} ${b[0]} ${b[1]}`; };
    let d = `M ${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) d += seg(pts[i - 1], pts[i]);
    const tiles = [...grid.querySelectorAll(':scope > .lv')];
    const reach = Math.max(0, tiles.findIndex(t => t.classList.contains('cur')) >= 0 ? tiles.findIndex(t => t.classList.contains('cur')) : tiles.filter(t => t.classList.contains('done')).length - 1);
    let dp = `M ${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i <= reach && i < pts.length; i++) dp += seg(pts[i - 1], pts[i]);
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'trail'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = `<path d="${d}" fill="none" stroke="rgba(34,34,59,.09)" stroke-width="16" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 13"/>
      ${reach > 0 ? `<path class="prog" d="${dp}" fill="none" stroke="var(--wc)" stroke-width="16" stroke-linecap="round" opacity=".85"/>` : ''}`;
    grid.prepend(svg);
    const p = svg.querySelector('.prog');
    if (p && animate && motionOK()) {
      const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      requestAnimationFrame(() => { p.style.transition = 'stroke-dashoffset 1s cubic-bezier(.4,0,.2,1) .25s'; p.style.strokeDashoffset = 0; });
    }
  }
  function redrawAll(){ $app.querySelectorAll('.levels.path').forEach(g => trail(g, false)); }
  let rz = null; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(redrawAll, 150); });

  function journey(){
    if (!$app.querySelector('.hero')) return;
    const worldChanged = lastWorld !== S.world; lastWorld = S.world;
    carousel(); banner();
    $app.querySelectorAll('.levels').forEach(g => road(g, worldChanged));
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(redrawAll);
  }
  const _dh = decorateHome;
  decorateHome = function(){ _dh(); journey(); };

  // ---------- screen transitions ----------
  const kind = () => $app.querySelector('.lp') ? 'landing' : $app.querySelector('.authwrap') ? 'auth' : $app.querySelector('.res') ? 'results'
    : $app.querySelector('.playtop') ? 'play' : $app.querySelector('.hero') ? 'home' : $app.querySelector('.ttab, .tstats') ? 'dash' : 'other';
  function animateIn(cls){
    if (!motionOK()) return;
    $app.classList.remove('in-fwd', 'in-back', 'in-pop', 'in-fade'); void $app.offsetWidth; $app.classList.add(cls);
  }
  $app.addEventListener('animationend', e => { if (e.target === $app) $app.classList.remove('in-fwd', 'in-back', 'in-pop', 'in-fade'); });
  new MutationObserver(() => {
    const k = kind(); const prev = lastScreen; lastScreen = k;
    if (k === prev && k !== 'home') return;                       // re-draws inside a round: no transition
    if (k === 'home' && prev === 'home') return;                  // world switch: the road animates instead
    const cls = k === 'play' ? 'in-fwd' : k === 'results' ? 'in-pop' : (k === 'home' && (prev === 'play' || prev === 'results' || prev === 'dash')) ? 'in-back' : k === 'dash' ? 'in-fwd' : 'in-fade';
    animateIn(cls);
    if (k === 'results') countUp();
    if (k !== 'home') window.scrollTo({top: 0, behavior: 'instant' in window ? 'instant' : 'auto'});
  }).observe($app, {childList: true});

  // results: numbers count up
  function countUp(){
    if (!motionOK()) return;
    $app.querySelectorAll('.res .stat b').forEach(el => {
      const m = el.textContent.match(/^(\+?)(\d+)(%?)$/); if (!m) return;
      const target = +m[2], t0 = performance.now(), dur = 700;
      const step = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - k, 3))); el.textContent = m[1] + v + m[3]; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  if ($app.querySelector('.hero')) journey();
})();
