// MusicBite front door: play first, sign up second.
// A first-time visitor lands inside a 5-note game (no account needed). The XP they earn
// is kept on the device and added to their new account when they sign up.
(() => {
  const TRIAL = 'pb-trial', HAS_ACCT = 'pb-has-account', XP_PER = 15;
  const NOTES = [
    {note:'C4', coach:'This is <b>Middle C</b>. It sits on its own little line under the staff. Tap <b>C</b>!'},
    {note:'G4', coach:'The treble clef curls around line 2. That line is always <b>G</b>.'},
    {note:'E4', coach:'The bottom line. Count down from G: G, F, <b>E</b>!'},
    {note:'C5', coach:'Space 3 — Middle C’s big brother, one octave up. Same letter!'},
    {note:'F5', coach:'Your turn. No hints this time!'}
  ];
  const ls = {get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} }};
  const readTrial = () => { try { const t = JSON.parse(ls.get(TRIAL) || 'null'); return t && Date.now() - t.at < 3 * 86400000 ? t : null; } catch (e) { return null; } };
  let P = null, skip = false;

  // ---------- styles ----------
  const css = document.createElement('style');
  css.textContent = `
  .lp{max-width:560px;margin:0 auto;padding-bottom:30px}
  .lpnav{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
  .lpnav .brand b{font-family:Fredoka,sans-serif;font-weight:600;font-size:22px}
  .lpnav .btn{padding:9px 16px;font-size:14px}
  .lphero{display:grid;grid-template-columns:88px 1fr;gap:14px;align-items:center;margin:14px 0 16px}
  .lpbitey{width:88px;height:88px;animation:idle 3.2s ease-in-out infinite;filter:drop-shadow(0 10px 14px rgba(11,22,40,.28))}
  .lpbitey.jump{animation:jump .5s cubic-bezier(.3,1.5,.5,1)} .lpbitey.wobble{animation:wob .5s}
  .lph{font-family:Fredoka,sans-serif;font-weight:600;font-size:clamp(30px,8.5vw,44px);line-height:1.02;margin:0;color:var(--ink);letter-spacing:-.01em}
  .lph span{color:#A8862A}
  .lpsub{grid-column:1 / -1;margin:0;font-size:15.5px;line-height:1.5;color:var(--ink)}
  .lpgame{padding:14px;border-radius:26px;position:relative;overflow:hidden}
  .lpdots{display:flex;gap:6px;justify-content:center;margin-bottom:8px}
  .lpdots i{width:28px;height:8px;border-radius:99px;background:rgba(34,34,59,.12);transition:background .3s}
  .lpdots i.ok{background:#7BD389} .lpdots i.now{background:#FFD23F;animation:pulse 1s ease-in-out infinite}
  .lpstaff{background:rgba(255,255,255,.88);border-radius:20px;padding:4px 8px;max-width:380px;margin:0 auto}
  .lpstaff svg{width:100%;height:auto;display:block}
  .lpstaff.slide{animation:lpslide .35s cubic-bezier(.3,1.3,.5,1)}
  @keyframes lpslide{from{transform:translateX(40px);opacity:0}}
  .lpcoach{display:flex;gap:8px;align-items:flex-start;margin:10px 4px 2px;min-height:44px;font-size:14.5px;line-height:1.45;color:var(--ink)}
  .lpcoach .cb{flex:none;width:30px;height:30px}
  .lpcoach p{margin:0;background:rgba(255,255,255,.9);border-radius:14px 14px 14px 4px;padding:8px 12px;box-shadow:0 3px 10px rgba(11,22,40,.1)}
  .lpcoach p.no{background:#FFE1E3}
  .lpkeys{display:flex;gap:4px;margin-top:12px;height:clamp(118px,30vw,150px);touch-action:manipulation}
  .lpkeys button{flex:1;min-width:0;border:1px solid rgba(34,34,59,.18);border-radius:0 0 16px 16px;background:#fff;
    box-shadow:inset 0 -12px 0 var(--c),0 4px 0 rgba(34,34,59,.12);display:flex;align-items:flex-end;justify-content:center;padding-bottom:18px;
    font-family:Fredoka,sans-serif;font-size:clamp(18px,5vw,24px);font-weight:600;color:var(--ink);transition:transform .06s}
  .lpkeys button:active{transform:translateY(3px)}
  .lpkeys button.glow{animation:lpglow 1.1s ease-in-out infinite}
  @keyframes lpglow{50%{background:color-mix(in srgb,var(--c) 40%,white);transform:translateY(2px)}}
  .lpkeys button.good{background:var(--c)} .lpkeys button.bad{background:#FFE1E3;animation:shake .35s}
  .lpres{text-align:center;padding:8px 4px 4px}
  .lpres h2{font-family:Fredoka,sans-serif;font-weight:600;font-size:30px;margin:6px 0 4px;color:var(--ink)}
  .lpres .big{font-size:52px;line-height:1}
  .lpstats{display:flex;gap:8px;justify-content:center;margin:12px 0}
  .lpstats div{background:rgba(255,255,255,.75);border-radius:14px;padding:8px 14px;min-width:86px}
  .lpstats b{display:block;font-family:Fredoka,sans-serif;font-size:22px;font-weight:600} .lpstats small{color:var(--muted);font-size:12px}
  .lpxp{display:inline-flex;align-items:center;gap:6px;background:linear-gradient(135deg,#FFF3C4,#FFE1EC);border:1px solid #FFD23F;border-radius:99px;padding:7px 14px;font-weight:800;color:#7A4E00;margin:2px 0 14px}
  .lpcta{width:100%;font-size:17px;padding:16px}
  .lpalt{display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap}
  .lpalt .btn{padding:10px 14px;font-size:14px}
  .lpfeat{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:16px}
  .lpfeat div{border-radius:18px;padding:12px 10px;text-align:center;font-size:12.5px;line-height:1.35;color:var(--ink)}
  .lpfeat .fi{display:block;font-size:24px;margin-bottom:4px}
  .lpfeat b{display:block;font-size:14px}
  .lpfoot{text-align:center;margin-top:18px;font-size:14px;color:var(--ink)}
  .lpfoot button{background:none;border:none;color:#1B2E52;font-weight:800;text-decoration:underline;font-size:14px;padding:4px}
  .lpclaim{display:flex;gap:8px;align-items:center;background:linear-gradient(135deg,#FFF3C4,#FFE1EC);border:1px solid #FFD23F;border-radius:14px;padding:10px 12px;margin-bottom:12px;font-size:14px;color:#5C3A00}
  .lptry{text-align:center;margin-top:14px;font-size:14px;color:var(--ink)}
  .lptry button{background:none;border:none;color:#1B2E52;font-weight:800;text-decoration:underline;font-size:14px;padding:4px}
  @media (max-width:380px){.lpfeat{grid-template-columns:1fr}.lphero{grid-template-columns:70px 1fr}.lpbitey{width:70px;height:70px}}
  `;
  document.head.appendChild(css);

  // ---------- helpers ----------
  const chrome = () => {   // hide the in-app dock/mascot on the front door
    try { rushStop(); } catch (e) {}
    const d = document.getElementById('dock'); if (d) d.classList.add('hidden');
    document.body.classList.remove('dockopen');
    const b = document.getElementById('bitey'); if (b) b.remove();
    try { applyLite(); } catch (e) {}
  };
  const bitey = cls => { const b = document.querySelector('.lpbitey'); if (!b) return; b.classList.remove('jump', 'wobble'); void b.offsetWidth; b.classList.add(cls); };

  // ---------- the front door ----------
  function landing(){
    chrome();
    P = {i: 0, misses: 0, t0: 0, stats: {}, done: false};
    const t = readTrial();
    $app.innerHTML = `
    <section class="lp" aria-labelledby="lph">
      <div class="lpnav"><div class="brand"><div class="logo" aria-hidden="true"><img src="/brand/omerlin-mark.svg" alt=""></div><b>MusicBite</b></div><button class="btn ghost" id="lplogin">Log in</button></div>
      <div class="lphero">
        <div class="lpbitey" aria-hidden="true">${BITEY_SVG}</div>
        <h2 class="lph" id="lph">Read music<br><span>like a game.</span></h2>
        <p class="lpsub">Bite-sized piano, guitar, bass and drum practice from O’Merlin Academy. Read your first 5 notes right now — it takes 30 seconds and no account.</p>
      </div>
      <div class="card glass lpgame" id="lpgame" aria-live="polite"></div>
      <div class="lpfeat">
        <div class="glass"><span class="fi" aria-hidden="true">🌍</span><b>Piano, guitar, bass + drums</b>8 worlds each: notes, chords, jazz and more</div>
        <div class="glass"><span class="fi" aria-hidden="true">🔥</span><b>Daily streaks</b>A few minutes a day adds up</div>
        <div class="glass"><span class="fi" aria-hidden="true">🏆</span><b>Class league</b>Weekly leaderboard and challenges</div>
      </div>
      <p class="lpfoot">Already a student? <button id="lplogin2">Log in to your account</button></p>
      <p class="omsign"><img src="/brand/omerlin-logo-horizontal-light.svg" alt="O’Merlin Academy"><span>An O’Merlin Academy app</span></p>
      <p class="lpfoot" style="font-size:13px;opacity:.8"><a href="/privacy.html" style="color:#1B2E52;font-weight:800">Privacy</a> · <a href="/safeguarding.html" style="color:#1B2E52;font-weight:800">Safeguarding</a></p>
    </section>`;
    $app.querySelector('#lplogin').onclick = $app.querySelector('#lplogin2').onclick = () => toAuth('login');
    if (t && t.done) result(t, true); else drawQ(false);
  }
  function drawQ(slide){
    const g = document.getElementById('lpgame'); if (!g) return;
    const n = NOTES[P.i];
    g.innerHTML = `
      <div class="lpdots" role="img" aria-label="Note ${P.i + 1} of ${NOTES.length}">${NOTES.map((_, j) => `<i class="${j < P.i ? 'ok' : j === P.i ? 'now' : ''}"></i>`).join('')}</div>
      <div class="lpstaff ${slide ? 'slide' : ''}">${staffSVG({note: n.note, clef: 'treble', view: 'treble'}, null).replace('aria-label="A note on the staff"', `aria-label="Note ${P.i + 1} on the treble staff. Which letter is it?"`)}</div>
      <div class="lpcoach"><span class="cb" aria-hidden="true">${BITEY_SVG}</span><p id="lpc">${n.coach}</p></div>
      <div class="lpkeys" role="group" aria-label="Answer keys">${LETTERS.map(L => `<button data-k="${L}" style="--c:${NOTE_COL[L]}" aria-label="${L}">${L}</button>`).join('')}</div>`;
    if (P.i < NOTES.length - 1) { const k = g.querySelector(`[data-k="${n.note[0]}"]`); if (P.i === 0 && k) k.classList.add('glow'); }
    g.querySelectorAll('[data-k]').forEach(b => b.onclick = () => pickKey(b.dataset.k, b));
    P.locked = false; P.tq = performance.now();
  }
  function pickKey(L, btn){
    if (!P || P.locked || P.done) return;
    ac();
    if (!P.t0) P.t0 = performance.now();
    const n = NOTES[P.i], k = n.note + '@treble', st = P.stats[k] || (P.stats[k] = {seen: 0, right: 0, ms: 2500});
    playNote(n.note);
    if (L === n.note[0]) {
      P.locked = true; st.seen++; st.right++; st.ms = Math.min(performance.now() - P.tq, 8000);
      btn.classList.add('good'); sfxGood(); bitey('jump');
      const c = document.getElementById('lpc'); if (c) c.innerHTML = ['Yes! That’s Middle C.', 'You got it — G!', 'Brilliant — E!', 'Octave spotted!', 'All by yourself!'][P.i];
      P.i++;
      setTimeout(() => P.i >= NOTES.length ? finish() : drawQ(true), 650);
    } else {
      P.misses++; st.seen++;
      btn.classList.add('bad'); sfxBad(); bitey('wobble');
      const c = document.getElementById('lpc');
      if (c) { c.className = 'no'; c.innerHTML = `That’s <b>${L}</b>. ${P.i === NOTES.length - 1 ? 'Count up from the top line, F… it’s on it!' : 'Look again — try the glowing key.'}`; }
      const right = document.querySelector(`.lpkeys [data-k="${n.note[0]}"]`); if (right) right.classList.add('glow');
      setTimeout(() => btn.classList.remove('bad'), 400);
    }
  }
  function finish(){
    P.done = true;
    const secs = (performance.now() - P.t0) / 1000;
    const acc = Math.round(100 * NOTES.length / (NOTES.length + P.misses));
    const t = {done: true, xp: NOTES.length * XP_PER, correct: NOTES.length, misses: P.misses, secs: Math.round(secs * 10) / 10, acc, stats: P.stats, at: Date.now()};
    ls.set(TRIAL, JSON.stringify(t));
    // the same chord that celebrates every passed level
    [0, 0.12, 0.24].forEach((w, i) => tone([523.25, 659.25, 783.99][i], 0.5, 'triangle', 0.12, w));
    confetti();
    result(t, false);
  }
  function result(t, returning){
    const g = document.getElementById('lpgame'); if (!g) return;
    g.innerHTML = `
      <div class="lpres">
        <div class="big" aria-hidden="true">🎉</div>
        <h2>${returning ? 'Welcome back!' : 'You just read music!'}</h2>
        <p style="margin:0">${returning ? 'Your warm-up score is waiting for you.' : 'Five notes on a real staff. That’s how every pianist starts.'}</p>
        <div class="lpstats"><div><b>${t.correct}/5</b><small>notes</small></div><div><b>${t.acc}%</b><small>accuracy</small></div><div><b>${t.secs}s</b><small>time</small></div></div>
        <div class="lpxp">⭐ +${t.xp} XP earned</div>
        <button class="btn primary lpcta" id="lpsave">Save my ${t.xp} XP — create a free account</button>
        <div class="lpalt"><button class="btn ghost" id="lpagain">Play again</button><button class="btn ghost" id="lplog3">I have an account</button></div>
      </div>`;
    document.getElementById('lpsave').onclick = () => toAuth('signup');
    document.getElementById('lplog3').onclick = () => toAuth('login');
    document.getElementById('lpagain').onclick = () => { ls.del(TRIAL); P = {i: 0, misses: 0, t0: 0, stats: {}, done: false}; drawQ(true); };
    const s = document.getElementById('lpsave'); if (s && !returning) setTimeout(() => s.focus({preventScroll: true}), 400);
  }

  // ---------- auth screens: route new visitors to the game, carry the XP over ----------
  function toAuth(mode){ skip = true; authScreen(mode); }
  const _auth = authScreen;
  authScreen = function(mode = 'login', msg = '', err = false){
    const firstVisit = !ls.get(HAS_ACCT);
    if (mode === 'login' && !msg && !skip && firstVisit && !OFFLINE) return landing();
    skip = false;
    _auth(mode, msg, err);
    $app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => toAuth(b.dataset.mode));
    const card = $app.querySelector('.authcard');
    const t = readTrial();
    if (card && mode === 'signup' && t && t.done) card.insertAdjacentHTML('afterbegin', `<div class="lpclaim"><span aria-hidden="true">🎁</span><span>Your <b>${t.xp} XP</b> from the warm-up will be saved to your new account.</span></div>`);
    if (card && !OFFLINE) {
      card.insertAdjacentHTML('afterend', `<p class="lptry">${mode === 'login' ? 'New here?' : 'Not sure yet?'} <button id="lptry">Try the 30-second note game</button></p>`);
      document.getElementById('lptry').onclick = () => { skip = false; landing(); };
    }
  };

  // after sign-in: remember this device, and give brand-new accounts their warm-up XP
  const _load = loadProgress;
  loadProgress = async function(){
    await _load();
    if (!ME) return;
    ls.set(HAS_ACCT, '1');
    const t = readTrial();
    if (!t || !t.done || !LOADED || IS_TEACHER || S.trialClaimed) return;
    try {
      const {data} = await SB.from('profiles').select('created_at').eq('id', ME.id).maybeSingle();
      if (!data || Date.now() - new Date(data.created_at).getTime() > 60 * 60 * 1000) return;   // only accounts made in the last hour
    } catch (e) { return; }
    S.xp += t.xp; S.totalCorrect = (S.totalCorrect || 0) + t.correct; S.trialClaimed = true;
    Object.entries(t.stats || {}).forEach(([k, v]) => { const st = S.stats[k] || (S.stats[k] = {seen: 0, right: 0, ms: 2500}); st.seen += v.seen; st.right += v.right; st.ms = v.ms || st.ms; });
    touchDay(); S.todayCount += t.correct;
    ls.del(TRIAL); save();
    setTimeout(() => { try { toast(`🎁 Your ${t.xp} XP from the warm-up is saved. Welcome to MusicBite!`, 6000); } catch (e) {} }, 1400);
  };

  // if the login form is already showing when this file arrives, swap it for the front door
  if (!ME && $app.querySelector('#af') && !$app.querySelector('.amsg.err') && !$app.querySelector('[name="name"]') && !ls.get(HAS_ACCT) && !OFFLINE) landing();
  window.PB_LANDING = {landing};
})();
