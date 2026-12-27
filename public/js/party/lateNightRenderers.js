import { PALETTE } from '../art/palette.js';
import { SCENES } from '../art/sceneBackdrops.js';
import { drawCastPuppet } from '../art/castIllustrator.js';
import { renderCastSVG } from '../art/castIllustrator.js';
import { soundEngine } from '../audio/soundEngine.js';

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * Renders the animated Channel 88 Late Night backdrop (plus bespoke Caption Chaos illustrated comic panel!)
 * onto the background stage canvas while the rich Late Night DOM broadcast theater sits crisply above it.
 */
export function renderLateNightBackdrop(g, w, h, t, snap, meta) {
  if (snap?.kind === 'caption-chaos' && snap.panel) {
    const p = snap.panel;
    switch (p.scene) {
      case 'newsroom': SCENES.drawNewsroom(g, w, h, t); break;
      case 'sushi': SCENES.drawSushiKitchen(g, w, h, t); break;
      case 'kitchen': SCENES.drawCozyKitchen(g, w, h, t); break;
      case 'redcarpet': SCENES.drawRedCarpet(g, w, h, t); break;
      case 'popstage': SCENES.drawPopStage(g, w, h, t); break;
      case 'onsen': SCENES.drawOnsen(g, w, h, t); break;
      case 'rooftop': SCENES.drawNeonRooftop(g, w, h, t); break;
      case 'parlor': SCENES.drawIceCreamParlor(g, w, h, t); break;
      case 'laundromat': SCENES.drawLaundromat(g, w, h, t); break;
      case 'museum': SCENES.drawMuseumVault(g, w, h, t); break;
      case 'crosswalk': SCENES.drawCrosswalk(g, w, h, t); break;
      case 'arcade': SCENES.drawArcadeClaw(g, w, h, t); break;
      default: SCENES.drawVarietyStudio(g, w, h, t, { fever: false }); break;
    }
    const sz = Math.min(w * 0.28, h * 0.42, 180);
    drawCastPuppet(g, p.castA, p.exprA || 'panic', w * 0.28, h * 0.36, sz, { sticker: true, armWave: t * 8, rot: -0.06 });
    drawCastPuppet(g, p.castB, p.exprB || 'shocked', w * 0.72, h * 0.36, sz, { sticker: true, flipX: true, armWave: t * 6, rot: 0.06 });
    return;
  }

  if (snap?.kind === 'bonk-attack') {
    SCENES.drawVarietyStudio(g, w, h, t, { fever: true });
    return;
  }

  if (meta?.backdrop === 'newsroom') SCENES.drawNewsroom(g, w, h, t);
  else if (meta?.backdrop === 'popstage') SCENES.drawPopStage(g, w, h, t);
  else SCENES.drawVarietyStudio(g, w, h, t, { fever: false });
}

/**
 * Renders a mini SVG preview of a Pitch Tank doodle strokes array!
 */
function renderDoodleSVG(strokes = []) {
  const paths = (strokes || []).map((st) => {
    if (!st || !Array.isArray(st.pts) || st.pts.length < 2) return '';
    const validPts = st.pts.filter((pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(Number(pt[0])) && Number.isFinite(Number(pt[1])));
    if (validPts.length < 2) return '';
    const d = validPts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(Number(pt[0]) * 160).toFixed(1)} ${(Number(pt[1]) * 110).toFixed(1)}`).join(' ');
    return `<path d="${d}" fill="none" stroke="${esc(st.color || '#FFE033')}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
  return `<svg viewBox="0 0 160 110" class="pitch-doodle-svg"><rect width="160" height="110" rx="10" fill="#161026" stroke="#12101A" stroke-width="4"/>${paths}</svg>`;
}

/**
 * Renders & wires the interactive Late Night BONK!! Broadcast UI inside `container`
 * for BOTH Big-Screen TV Host Mode (`isTvHost = true`) and Player Devices (`isTvHost = false`).
 * Uses a smart render-key so inputs/drawing canvases never lose focus during 20Hz ticks!
 */
export function updateLateNightUI(container, snap, { myPlayerId, isTvHost, sendAction, uiState }) {
  if (!snap || !container) return;

  // Dynamic timer/status/hints/dots update without wiping active text inputs or doodle canvas!
  const timerEl = container.querySelector('[data-ln-timer]');
  if (timerEl && snap.timer !== undefined) timerEl.textContent = `${snap.timer}s`;
  const potEl = container.querySelector('[data-ln-pot]');
  if (potEl && snap.pot !== undefined) potEl.textContent = `★ ${snap.pot}`;
  const hintsEl = container.querySelector('[data-ln-hints]');
  if (hintsEl && Array.isArray(snap.hints)) {
    hintsEl.textContent = snap.hints.length ? `💡 HINT: ${snap.hints.join(' • ')}` : '';
    hintsEl.style.display = snap.hints.length ? '' : 'none';
  }
  const gibEl = container.querySelector('[data-ln-gib]');
  if (gibEl && snap.gibberish !== undefined) {
    gibEl.textContent = `“${snap.gibberish}”`;
  }
  const dotsEl = container.querySelector('[data-ln-dots]');
  if (dotsEl && Array.isArray(snap.players)) {
    const flagKey = dotsEl.dataset.lnDots;
    if (flagKey) dotsEl.innerHTML = renderPlayerDots(snap.players, flagKey, myPlayerId);
  }
  const baBannerEl = container.querySelector('[data-ba-banner]');
  if (baBannerEl && snap.lastBanner !== undefined) {
    baBannerEl.textContent = snap.lastBanner;
  }
  const baBarEl = container.querySelector('[data-ba-bar]');
  if (baBarEl && typeof snap.pairFrac === 'number') {
    baBarEl.style.width = `${Math.max(0, Math.min(100, Math.round(snap.pairFrac * 100)))}%`;
  }

  // Handle BONK SCREW hazard overlay dynamically (mobile-safe compact copy)!
  const screwEl = container.querySelector('.screw-hazard-overlay');
  if (snap.myScrewed && !isTvHost) {
    if (!screwEl) {
      const ov = document.createElement('div');
      ov.className = 'screw-hazard-overlay';
      ov.innerHTML = `<div class="screw-tape">🔩 BONK-SCREWED!! ANSWER IN <span data-screw-t>${snap.myScrewTimer || ''}s</span>!</div>`;
      container.appendChild(ov);
    } else {
      const st = screwEl.querySelector('[data-screw-t]');
      if (st && snap.myScrewTimer) st.textContent = `${snap.myScrewTimer}s`;
    }
  } else if (screwEl) {
    screwEl.remove();
  }

  // Build structural state key so we only re-render DOM when phase/options/question/pair changes!
  const key = buildRenderKey(snap, myPlayerId, isTvHost);
  if (uiState.lastKey === key) return;
  uiState.lastKey = key;

  const kind = snap.kind;

  // 1. FAKE NEWS AT 11!!
  if (kind === 'fake-news') {
    const doneCount = (snap.players || []).filter((p) => (snap.subPhase === 'submit' ? p.submitted : p.voted)).length;
    if (snap.subPhase === 'submit') {
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">📰 BREAKING NEWS • <span data-ln-timer>${snap.timer}s</span> • ${doneCount}/${snap.players.length} READY</div>
          <div class="ln-headline">${esc(snap.headline)}</div>
          ${isTvHost ? `<div class="ln-tv-hint">📱 Stars are secretly typing convincing lies on their devices…</div>` : snap.myLie ? `
            <div class="ln-locked-box">✅ YOUR LIE IS LOCKED: <strong>“${esc(snap.myLie)}”</strong></div>
          ` : `
            <div class="ln-input-row">
              <input id="ln-lie-input" type="text" maxlength="44" placeholder="Type a believable lie…" autocomplete="off" />
              <button id="ln-lie-send" class="btn btn-primary btn-small">SUBMIT LIE</button>
              <button id="ln-lie-help" class="btn btn-yellow btn-small">🎲 ALFONSO HELP!</button>
            </div>
          `}
          <div class="ln-status-row" data-ln-dots="submitted">${renderPlayerDots(snap.players, 'submitted', myPlayerId)}</div>
        </div>`;
      const inp = container.querySelector('#ln-lie-input');
      const submit = () => {
        const v = inp?.value.trim();
        if (v) sendAction({ kind: 'text', value: v });
      };
      container.querySelector('#ln-lie-send')?.addEventListener('click', submit);
      inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      container.querySelector('#ln-lie-help')?.addEventListener('click', () => sendAction({ kind: 'help' }));
    } else {
      const reveal = snap.subPhase === 'reveal';
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">${reveal ? '📣 TRUTH REVEALED!!' : `🗳️ PICK THE REAL TRUTH • <span data-ln-timer>${snap.timer}s</span>`}</div>
          <div class="ln-headline">${esc(snap.headline)}</div>
          ${!isTvHost && !reveal && snap.myVote >= 0 ? `<div class="ln-locked-box">✅ VOTE LOCKED! Waiting for rivals…</div>` : ''}
          <div class="ln-choice-grid">
            ${(snap.options || []).map((o) => `
              <button class="ln-choice-btn ${reveal && o.isTruth ? 'truth' : reveal && o.voters?.length ? 'fooled' : ''} ${snap.myVote === o.idx ? 'picked' : ''}" data-idx="${o.idx}" ${isTvHost || reveal || o.isMine || snap.myVote >= 0 ? 'disabled' : ''}>
                <div class="ln-choice-txt">${esc(o.text)} ${o.isMine && !reveal ? '(YOUR LIE)' : ''}</div>
                ${reveal ? `<div class="ln-choice-meta">${o.isTruth ? '✅ THE TRUTH (+300)' : `🎭 LIE BY ${esc((o.authors || ['ALFONSO']).join(', '))} (+250/fool)`}${o.voters?.length ? ` • FOOLED: ${esc(o.voters.join(', '))}` : ''}</div>` : ''}
              </button>
            `).join('')}
          </div>
          ${!reveal ? `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>` : ''}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'vote', value: Number(b.dataset.idx) }));
      });
    }
    return;
  }

  // 2. CAPTION CHAOS!!
  if (kind === 'caption-chaos') {
    const reveal = snap.subPhase === 'reveal';
    if (snap.subPhase === 'submit') {
      container.innerHTML = `
        <div class="ln-stage-card ln-bottom-dock">
          <div class="ln-kicker">💬 CAPTION THIS PANEL! • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-sub-headline">${esc(snap.panel?.setup || '')}</div>
          ${isTvHost ? `<div class="ln-tv-hint">✍️ Stars are crafting punchlines for this freeze-frame…</div>` : snap.myCaption ? `
            <div class="ln-locked-box">✅ LOCKED: “${esc(snap.myCaption)}”</div>
          ` : `
            <div class="ln-input-row">
              <input id="ln-cap-input" type="text" maxlength="64" placeholder="Write the funniest speech bubble…" autocomplete="off" />
              <button id="ln-cap-send" class="btn btn-primary btn-small">SEND!</button>
              <button id="ln-cap-help" class="btn btn-yellow btn-small">🎲 QUIP ME!</button>
            </div>
          `}
          <div class="ln-status-row" data-ln-dots="submitted">${renderPlayerDots(snap.players, 'submitted', myPlayerId)}</div>
        </div>`;
      const inp = container.querySelector('#ln-cap-input');
      const submit = () => { if (inp?.value.trim()) sendAction({ kind: 'text', value: inp.value.trim() }); };
      container.querySelector('#ln-cap-send')?.addEventListener('click', submit);
      inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      container.querySelector('#ln-cap-help')?.addEventListener('click', () => sendAction({ kind: 'help' }));
    } else {
      const maxVotes = reveal ? Math.max(1, ...(snap.entries || []).map((e) => e.votes || 0)) : 0;
      container.innerHTML = `
        <div class="ln-stage-card ln-bottom-dock">
          <div class="ln-kicker">${reveal ? '🎤 APPLAUSE METER RESULTS!!' : `👏 VOTE THE FUNNIEST CAPTION! • <span data-ln-timer>${snap.timer}s</span>`}</div>
          <div class="ln-choice-grid">
            ${(snap.entries || []).map((e) => `
              <button class="ln-choice-btn ${snap.myVote === e.id ? 'picked' : ''} ${reveal && e.votes === maxVotes ? 'truth' : ''}" data-pid="${e.id}" ${isTvHost || reveal || e.isMine || snap.myVote ? 'disabled' : ''}>
                <div class="ln-choice-txt">“${esc(e.caption)}”</div>
                ${reveal ? `<div class="ln-choice-meta">${e.votes === maxVotes ? '🏆 WINNER! ' : ''}— ${esc(e.author)} • 👏 ${e.votes} vote${e.votes === 1 ? '' : 's'}</div>` : e.isMine ? `<div class="ln-choice-meta">⭐ YOUR CAPTION</div>` : ''}
              </button>
            `).join('')}
          </div>
          ${!reveal ? `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>` : ''}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'vote', value: b.dataset.pid }));
      });
    }
    return;
  }

  // 3. SPOT THE CHAMELEON!! (2-Wave Clues + Persistent Role Badge + Vote Tally Reveal)
  if (kind === 'impostor-star') {
    const roleBanner = !isTvHost
      ? (snap.amImpostor
          ? `<div class="ln-quip" style="background:var(--magenta);color:var(--cream)">🦎 YOU ARE THE CHAMELEON — BLEND IN!</div>`
          : `<div class="ln-quip" style="background:#145E4A;color:var(--cream)">🕵️ INNOCENT STAR — SPOT THE FAKER!</div>`)
      : '';
    if (snap.subPhase === 'clue') {
      const promptText = isTvHost ? snap.publicPrompt : (snap.myPrompt || snap.publicPrompt);
      let inputHtml = '';
      if (isTvHost) {
        inputHtml = `<div class="ln-tv-hint">🤫 Everyone is secretly submitting Clue #${snap.waveIdx + 1}…</div>`;
      } else if (snap.myClue) {
        inputHtml = `<div class="ln-locked-box">✅ CLUE LOCKED: <strong>${esc(snap.myClue)}</strong></div>`;
      } else if (snap.clueType === 'dial') {
        inputHtml = `<div class="ln-dial-grid">${Array.from({ length: 10 }, (_, i) => `<button class="btn btn-small btn-cyan ln-clue-btn" data-val="${i + 1}">${i + 1}</button>`).join('')}</div>`;
      } else if (snap.clueType === 'point') {
        inputHtml = `<div class="ln-choice-grid">${snap.players.map((p) => `<button class="btn btn-small btn-yellow ln-clue-btn" data-val="${esc(p.name)}">👉 ${esc(p.name)}</button>`).join('')}</div>`;
      } else {
        inputHtml = `<div class="ln-input-row"><input id="ln-word-in" type="text" maxlength="18" placeholder="Type ONE word…" /><button id="ln-word-send" class="btn btn-small btn-primary">SEND</button></div>`;
      }
      container.innerHTML = `
        <div class="ln-stage-card ${snap.amImpostor ? 'impostor-alert' : ''}">
          <div class="ln-kicker">🦎 CLUE WAVE ${snap.waveIdx + 1}/2 • <span data-ln-timer>${snap.timer}s</span></div>
          ${roleBanner}
          <div class="ln-headline">${esc(promptText)}</div>
          ${inputHtml}
          <div class="ln-status-row" data-ln-dots="submitted">${renderPlayerDots(snap.players, 'submitted', myPlayerId)}</div>
        </div>`;
      container.querySelectorAll('.ln-clue-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'clue', value: b.dataset.val }));
      });
      const wi = container.querySelector('#ln-word-in');
      const sendW = () => { if (wi?.value.trim()) sendAction({ kind: 'clue', value: wi.value.trim().split(' ')[0] }); };
      container.querySelector('#ln-word-send')?.addEventListener('click', sendW);
      wi?.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendW(); });
    } else {
      const voting = snap.subPhase === 'vote';
      const reveal = snap.subPhase === 'reveal';
      const voteCounts = {};
      if (reveal) {
        for (const p of snap.players || []) {
          if (p.accusedName) voteCounts[p.accusedName] = (voteCounts[p.accusedName] || 0) + 1;
        }
      }
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">${reveal ? (snap.caught ? '🚨 CHAMELEON CAUGHT! (+300)' : '🦎 CHAMELEON ESCAPED! (+400)') : voting ? `🔍 VOTE OUT THE CHAMELEON! • <span data-ln-timer>${snap.timer}s</span>` : `👀 COMPARE CLUES! • <span data-ln-timer>${snap.timer}s</span>`}</div>
          ${!reveal ? roleBanner : ''}
          <div class="ln-sub-headline">${(snap.allPrompts || []).length > 1 ? snap.allPrompts.map((pr, i) => `<div><strong>W${i + 1}:</strong> “${esc(pr)}”</div>`).join('') : `REAL PROMPT: “${esc(snap.publicPrompt)}”`}</div>
          <div class="ln-choice-grid">
            ${snap.players.map((p) => {
              const votesOn = voteCounts[p.name] || 0;
              return `
              <button class="ln-choice-btn ${reveal && p.id === snap.impostorId ? 'fooled' : ''} ${snap.myAccuse === p.id ? 'picked' : ''}" data-pid="${p.id}" ${!voting || isTvHost || p.id === myPlayerId || snap.myAccuse ? 'disabled' : ''}>
                <div class="ln-choice-txt">${esc(p.name)}${p.id === myPlayerId ? ' (YOU)' : ''} ${reveal && p.id === snap.impostorId ? '🦎 IMPOSTOR!!' : ''}</div>
                <div class="ln-choice-meta">${(p.clues || []).map((c, ci) => `W${ci + 1}: ${esc(c)}`).join(' • ')}${reveal && votesOn ? ` • 👉 ${votesOn} vote${votesOn === 1 ? '' : 's'}` : ''}${reveal && p.accusedName ? ` • Voted: ${esc(p.accusedName)}` : ''}</div>
              </button>`;
            }).join('')}
          </div>
          ${voting ? `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>` : ''}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'vote', value: b.dataset.pid }));
      });
    }
    return;
  }

  // 4. STUDIO PITCH TANK!!
  if (kind === 'pitch-tank') {
    if (snap.subPhase === 'create') {
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">💡 STUDIO PITCH TANK • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-sub-headline">CRISIS: ${esc(snap.crisis?.crisis || '')}</div>
          ${isTvHost ? `<div class="ln-tv-hint">🎨 Stars are doodling questionable inventions on their devices…</div>` : snap.mySubmitted ? `
            <div class="ln-locked-box">✅ INVENTION PITCH SUBMITTED! Waiting for investors…</div>
          ` : `
            <div class="pitch-editor">
              <div class="pitch-pad-wrap">
                <canvas id="pitch-draw-canvas" width="240" height="145"></canvas>
                <div class="pitch-tools">
                  <button class="pcol active" data-col="#FF5A26" style="background:#FF5A26"></button>
                  <button class="pcol" data-col="#FFE033" style="background:#FFE033"></button>
                  <button class="pcol" data-col="#1DE9E9" style="background:#1DE9E9"></button>
                  <button class="pcol" data-col="#FF2E88" style="background:#FF2E88"></button>
                  <button class="btn btn-small btn-cyan pitch-stamp" data-st="zap">⚡</button>
                  <button class="btn btn-small btn-yellow pitch-stamp" data-st="crown">👑</button>
                  <button id="pitch-undo" class="btn btn-small btn-dark">↩️</button>
                  <button id="pitch-clear" class="btn btn-small btn-dark">🗑️</button>
                </div>
              </div>
              <div class="pitch-fields">
                <input id="pitch-name" type="text" maxlength="28" placeholder="Invention Name (e.g. BONK-O-MATIC)" />
                <input id="pitch-slogan" type="text" maxlength="56" placeholder="1-Line Infomercial Slogan!" />
                <button id="pitch-submit" class="btn btn-primary">🚀 LAUNCH PITCH!</button>
              </div>
            </div>
          `}
          <div class="ln-status-row" data-ln-dots="submitted">${renderPlayerDots(snap.players, 'submitted', myPlayerId)}</div>
        </div>`;

      const cv = container.querySelector('#pitch-draw-canvas');
      if (cv) {
        const ctx2 = cv.getContext('2d');
        const strokes = [];
        let color = '#FF5A26';
        let drawing = false;
        let cur = null;
        const redraw = () => {
          ctx2.fillStyle = '#161026';
          ctx2.fillRect(0, 0, cv.width, cv.height);
          for (const st of strokes) {
            ctx2.strokeStyle = st.color;
            ctx2.lineWidth = 5;
            ctx2.lineCap = 'round';
            ctx2.lineJoin = 'round';
            ctx2.beginPath();
            st.pts.forEach((pt, i) => (i === 0 ? ctx2.moveTo(pt[0] * cv.width, pt[1] * cv.height) : ctx2.lineTo(pt[0] * cv.width, pt[1] * cv.height)));
            ctx2.stroke();
          }
        };
        redraw();
        const ptFrom = (e) => {
          const r = cv.getBoundingClientRect();
          return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))];
        };
        cv.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          cv.setPointerCapture?.(e.pointerId);
          drawing = true;
          cur = { color, pts: [ptFrom(e)] };
          strokes.push(cur);
          redraw();
        });
        cv.addEventListener('pointermove', (e) => { if (!drawing || !cur) return; e.preventDefault(); cur.pts.push(ptFrom(e)); redraw(); });
        const stop = () => { drawing = false; cur = null; };
        cv.addEventListener('pointerup', stop);
        cv.addEventListener('pointercancel', stop);
        container.querySelectorAll('.pcol').forEach((b) => b.addEventListener('click', () => {
          container.querySelectorAll('.pcol').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          color = b.dataset.col;
        }));
        container.querySelectorAll('.pitch-stamp').forEach((b) => b.addEventListener('click', () => {
          const ox = 0.25 + Math.random() * 0.5;
          const oy = 0.25 + Math.random() * 0.45;
          if (b.dataset.st === 'zap') {
            strokes.push({ color: '#FFE033', pts: [[ox, oy - 0.14], [ox - 0.08, oy], [ox + 0.04, oy], [ox - 0.04, oy + 0.14]] });
          } else {
            strokes.push({ color: '#FFE033', pts: [[ox - 0.12, oy + 0.06], [ox - 0.12, oy - 0.08], [ox - 0.04, oy], [ox, oy - 0.10], [ox + 0.04, oy], [ox + 0.12, oy - 0.08], [ox + 0.12, oy + 0.06], [ox - 0.12, oy + 0.06]] });
          }
          redraw();
        }));
        container.querySelector('#pitch-undo')?.addEventListener('click', () => { strokes.pop(); redraw(); });
        container.querySelector('#pitch-clear')?.addEventListener('click', () => { strokes.length = 0; redraw(); });
        container.querySelector('#pitch-submit')?.addEventListener('click', () => {
          sendAction({
            kind: 'pitch',
            name: container.querySelector('#pitch-name')?.value.trim(),
            slogan: container.querySelector('#pitch-slogan')?.value.trim(),
            strokes,
          });
        });
      }
    } else {
      const reveal = snap.subPhase === 'reveal';
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">${reveal ? '💰 STARTUP FUNDING RESULTS!!' : `💰 INVEST YOUR BONK BUCKS ($${snap.myBucksLeft} LEFT) • <span data-ln-timer>${snap.timer}s</span>`}</div>
          <div class="pitch-showcase-grid">
            ${(snap.pitches || []).map((pt) => `
              <div class="pitch-card ${reveal && pt.funding > 0 ? 'funded' : ''}">
                ${renderDoodleSVG(pt.strokes)}
                <div class="pitch-title">${esc(pt.inventionName)}</div>
                <div class="pitch-slogan">“${esc(pt.slogan)}”</div>
                <div class="pitch-meta">${pt.isMine ? '⭐ YOUR PITCH' : `by ${esc(pt.name)}`} • 💰 $${pt.funding}</div>
                ${!isTvHost && !reveal && !pt.isMine && snap.myBucksLeft >= 100 ? `<button class="btn btn-small btn-yellow pitch-invest-btn" data-tid="${pt.id}">💰 INVEST $100</button>` : ''}
              </div>
            `).join('')}
          </div>
        </div>`;
      container.querySelectorAll('.pitch-invest-btn').forEach((b) => {
        b.addEventListener('click', () => sendAction({ kind: 'invest', targetId: b.dataset.tid }));
      });
    }
    return;
  }

  // 5. SPLIT THE STUDIO!!
  if (kind === 'majority-meltdown') {
    if (snap.act === 1) {
      const reveal = snap.subPhase === 'reveal';
      const counts = reveal ? (snap.herdQ?.opts || []).map((_, i) => snap.players.filter((p) => p.herdPick === i).length) : [];
      const maxC = counts.length ? Math.max(...counts) : 0;
      const isUniqueMaj = maxC >= 2 && counts.filter((c) => c === maxC).length === 1;
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">🧠 ACT 1: MATCH THE MAJORITY! • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-headline">${esc(snap.herdQ?.q || '')}</div>
          ${reveal && !isUniqueMaj ? `<div class="ln-quip">🤝 SPLIT TIE — NO MAJORITY BONUS!</div>` : ''}
          <div class="ln-choice-grid">
            ${(snap.herdQ?.opts || []).map((opt, i) => {
              const voters = reveal ? snap.players.filter((p) => p.herdPick === i).map((p) => p.name) : [];
              const isWin = reveal && isUniqueMaj && voters.length === maxC;
              return `
                <button class="ln-choice-btn ${snap.myPick === i ? 'picked' : ''} ${isWin ? 'truth' : ''}" data-idx="${i}" ${isTvHost || reveal || snap.myPick >= 0 ? 'disabled' : ''}>
                  <div class="ln-choice-txt">${esc(opt)}</div>
                  ${reveal ? `<div class="ln-choice-meta">${isWin ? '🏆 MAJORITY! ' : ''}${voters.length}: ${esc(voters.join(', ') || 'Nobody!')}</div>` : ''}
                </button>`;
            }).join('')}
          </div>
          ${!reveal ? `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>` : ''}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'vote', value: Number(b.dataset.idx) })));
    } else if (snap.subPhase === 'pickDilemma') {
      const amSplitter = snap.splitterId === myPlayerId;
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">⚡ ACT 2: SPLIT THE STUDIO 50/50! • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-headline">${amSplitter ? 'PICK A DILEMMA TO SPLIT THE ROOM 50/50!!' : `${esc(snap.splitterName)} IS PICKING A DILEMMA…`}</div>
          ${amSplitter
            ? `<div class="ln-choice-grid">${(snap.dilemmaChoices || []).map((d, i) => `<button class="ln-choice-btn" data-idx="${i}"><div class="ln-choice-txt">${esc(d.q)}</div></button>`).join('')}</div>`
            : `<div class="ln-quip">⚡ 50/50 SPLIT = JACKPOT! • 🔥 MINORITY REBELS +250 • 🤝 UNANIMOUS = SABOTAGE!</div>`}
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'vote', value: Number(b.dataset.idx) })));
    } else {
      const reveal = snap.subPhase === 'reveal';
      const d = snap.chosenDilemma || {};
      const lVoters = reveal ? snap.players.filter((p) => p.splitPick === 0).map((p) => p.name) : [];
      const rVoters = reveal ? snap.players.filter((p) => p.splitPick === 1).map((p) => p.name) : [];
      const lCount = lVoters.length;
      const rCount = rVoters.length;
      const outcomeMsg = !reveal ? '' : (lCount === 0 || rCount === 0)
        ? '🤝 UNANIMOUS SABOTAGE (+220)!!'
        : Math.abs(lCount - rCount) <= 1
          ? '⚡ PERFECT 50/50 SPLIT JACKPOT!!'
          : '🔥 MINORITY REBEL BONUS (+250)!!';
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker">⚡ ACT 2: SPLIT 50/50! • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-quip" style="font-size:11.5px">${reveal ? outcomeMsg : '⚡ 50/50 JACKPOT • 🔥 MINORITY REBEL +250 • 🤝 UNANIMOUS SABOTAGE'}</div>
          <div class="ln-headline">${esc(d.q || '')}</div>
          <div class="ln-split-grid">
            <button class="btn btn-big btn-cyan ln-split-btn ${snap.myPick === 0 ? 'picked' : ''}" data-idx="0" ${isTvHost || reveal || snap.myPick >= 0 ? 'disabled' : ''}>
              <span>${esc(d.left || 'LEFT')}</span>
              ${reveal ? `<small>${lCount} (${esc(lVoters.join(', ') || 'None')})</small>` : ''}
            </button>
            <button class="btn btn-big btn-magenta ln-split-btn ${snap.myPick === 1 ? 'picked' : ''}" data-idx="1" ${isTvHost || reveal || snap.myPick >= 0 ? 'disabled' : ''}>
              <span>${esc(d.right || 'RIGHT')}</span>
              ${reveal ? `<small>${rCount} (${esc(rVoters.join(', ') || 'None')})</small>` : ''}
            </button>
          </div>
          ${reveal && lCount + rCount > 0 ? `
            <div class="ln-race-bars" style="margin-top:6px">
              <div class="ln-rbar">
                <span>${Math.round((lCount / (lCount + rCount)) * 100)}%</span>
                <div class="ln-rtrack" style="background:var(--magenta)"><div class="ln-rfill" style="width:${(lCount / (lCount + rCount)) * 100}%;background:var(--cyan)"></div></div>
                <span>${Math.round((rCount / (lCount + rCount)) * 100)}%</span>
              </div>
            </div>
          ` : `<div class="ln-status-row" data-ln-dots="voted">${renderPlayerDots(snap.players, 'voted', myPlayerId)}</div>`}
        </div>`;
      container.querySelectorAll('.ln-split-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'vote', value: Number(b.dataset.idx) })));
    }
    return;
  }

  // 6. YOU DON'T KNOW BONK!! (+ BONK SCREW 🔩 + 2× FINAL QUESTION!)
  if (kind === 'ydk-bonk') {
    const reveal = snap.subPhase === 'reveal';
    const letters = ['A', 'B', 'C', 'D'];
    const screwTargets = (snap.players || []).filter((p) => p.id !== myPlayerId && !p.answered && !p.screwed);
    container.innerHTML = `
      <div class="ln-stage-card">
        <div class="ln-kicker" style="${snap.isDouble ? 'background:var(--magenta);color:var(--cream)' : ''}">🎙️ Q${snap.qIdx + 1}/${snap.totalQ}${snap.isDouble ? ' • 🔥 2× FINAL JACKPOT!!' : ''} • <span data-ln-pot>★ ${snap.pot}</span> • <span data-ln-timer>${snap.timer}s</span></div>
        <div class="ln-sub-headline" style="font-size:12px">${esc(snap.category)}</div>
        <div class="ln-headline">${esc(snap.question)}</div>
        <div class="ln-choice-grid">
          ${(snap.opts || []).map((opt, i) => `
            <button class="ln-choice-btn ${reveal && i === snap.correctIdx ? 'truth' : reveal && snap.myPick === i && i !== snap.correctIdx ? 'fooled' : ''} ${snap.myPick === i ? 'picked' : ''}" data-idx="${i}" ${isTvHost || reveal || snap.myPick >= 0 ? 'disabled' : ''}>
              <div class="ln-choice-txt"><span class="ln-letter">${letters[i]}</span> ${esc(opt)}</div>
            </button>
          `).join('')}
        </div>
        ${reveal && snap.quip ? `<div class="ln-quip">🦙 ALFONSO: “${esc(snap.quip)}”</div>` : ''}
        ${!isTvHost && !reveal && snap.myScrewsLeft > 0 && screwTargets.length > 0 ? `
          <div class="ln-screw-bar">
            <span>🔩 BONK SCREW (${snap.myScrewsLeft} LEFT):</span>
            ${screwTargets.map((t) => `<button class="btn btn-small btn-magenta ln-screw-btn" data-tid="${t.id}">🔩 SCREW ${esc(t.name)}</button>`).join('')}
          </div>
        ` : ''}
        <div class="ln-status-row">${reveal
          ? (snap.players || []).map((p) => `<span class="ln-pdot ${p.correct ? 'done' : 'bad'}${p.id === myPlayerId ? ' me' : ''}"><span class="ln-pdot-ava">${renderCastSVG(p.castId, p.correct ? 'hyped' : 'shocked', { badge: false })}</span>${esc(p.name)} ${p.correct ? '✅' : '❌'}</span>`).join('')
          : renderPlayerDots(snap.players, 'answered', myPlayerId)
        }</div>
      </div>`;
    container.querySelectorAll('.ln-choice-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'answer', value: Number(b.dataset.idx) })));
    container.querySelectorAll('.ln-screw-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'screw', targetId: b.dataset.tid })));
    return;
  }

  // 7. DIS OR DAT: CH 88!! (Synchronized Shared-Stage Speed Race + 2× Finale + BONK SCREW!)
  if (kind === 'dis-or-dat') {
    const flipped = Boolean(snap.myFlipped && !isTvHost);
    const screwTargets = (snap.players || []).filter((p) => p.id !== myPlayerId && !p.flipped);
    const leftSide = flipped ? 1 : 0;
    const rightSide = flipped ? 0 : 1;
    const leftText = flipped ? snap.rightLabel : snap.leftLabel;
    const rightText = flipped ? snap.leftLabel : snap.rightLabel;
    const leftCol = flipped ? 'btn-yellow' : 'btn-cyan';
    const rightCol = flipped ? 'btn-cyan' : 'btn-yellow';
    container.innerHTML = `
      <div class="ln-stage-card ${flipped ? 'impostor-alert' : ''}">
        <div class="ln-kicker" style="${snap.isDouble ? 'background:var(--magenta);color:var(--cream)' : ''}">
          ⚡ DIS OR DAT • ITEM ${Math.min(snap.total, (snap.sharedIdx ?? snap.myIdx ?? 0) + 1)}/${snap.total}${snap.isDouble ? ' • 🔥 2× DOUBLE FINALE!!' : ''} • <span data-ln-timer>${snap.timer ?? ''}s</span>${snap.myStreak >= 2 ? ` • 🔥 ${snap.myStreak}x` : ''}
        </div>
        ${flipped ? `<div class="ln-quip" style="background:var(--magenta);color:var(--cream)">🔩 ⇄ SIDES SWAPPED!! READ CAREFULLY!!</div>` : ''}
        <div class="ln-gibberish-big">${esc(snap.currentItem)}</div>
        ${!isTvHost && !snap.myAnswered && !snap.myDone ? `
          <div class="ln-split-grid">
            <button class="btn btn-big ${leftCol} ln-sort-btn" data-side="${leftSide}">⬅️ ${esc(leftText)}</button>
            <button class="btn btn-big ${rightCol} ln-sort-btn" data-side="${rightSide}">${esc(rightText)} ➡️</button>
          </div>
        ` : `<div class="ln-tv-hint">${isTvHost ? `⬅️ ${esc(snap.leftLabel)}  vs  ${esc(snap.rightLabel)} ➡️` : snap.myDone ? '🎉 ALL SORTED!!' : '✅ LOCKED IN! Next item incoming…'}</div>`}
        ${!isTvHost && !snap.myDone && snap.myScrewsLeft > 0 && screwTargets.length > 0 ? `
          <div class="ln-screw-bar">
            <span>🔩 FLIP A RIVAL’S SIDES (${snap.myScrewsLeft} LEFT):</span>
            ${screwTargets.map((t) => `<button class="btn btn-small btn-magenta ln-screw-btn" data-tid="${t.id}">🔩 SCREW ${esc(t.name)}</button>`).join('')}
          </div>
        ` : ''}
        <div class="ln-race-bars">
          ${snap.players.map((p) => `<div class="ln-rbar"><span>${esc(p.name)} ${p.answered ? '✅' : '⏳'}${p.flipped ? ' 🔩' : ''}</span><div class="ln-rtrack"><div class="ln-rfill" style="width:${Math.min(100, (p.pts / Math.max(400, snap.total * 120)) * 100)}%"></div></div><strong>★${p.pts}</strong></div>`).join('')}
        </div>
      </div>`;
    container.querySelectorAll('.ln-sort-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'sort', side: Number(b.dataset.side) })));
    container.querySelectorAll('.ln-screw-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'screw', targetId: b.dataset.tid })));
    return;
  }

  // 8. GIBBERISH BROADCAST!! (2 Brisk Broadcasts + Live Text-Scrambling BONK SCREW!)
  if (kind === 'gibberish-tv') {
    const screwTargets = (snap.players || []).filter((p) => p.id !== myPlayerId && !p.solved && !p.lockedOut && !p.screwed);
    container.innerHTML = `
      <div class="ln-stage-card ${snap.myScrewed && !isTvHost ? 'impostor-alert' : ''}">
        <div class="ln-kicker" style="${snap.isDouble ? 'background:var(--magenta);color:var(--cream)' : ''}">
          🗣️ BROADCAST ${(snap.roundIdx || 0) + 1}/${snap.totalRounds || 2}${snap.isDouble ? ' • 🔥 2× POT!!' : ''} • CLUE: ${esc(snap.clue)} • <span data-ln-pot>★ ${snap.pot}</span> • <span data-ln-timer>${snap.timer}s</span>
        </div>
        ${snap.myScrewed && !isTvHost ? `<div class="ln-quip" style="background:var(--magenta);color:var(--cream)">🔩 SIGNAL SCRAMBLED! Clears in ${snap.myScrewTimer || ''}s!</div>` : ''}
        <div class="ln-gibberish-big" data-ln-gib>“${esc(snap.gibberish)}”</div>
        <div class="ln-quip" data-ln-hints style="${(snap.hints || []).length ? '' : 'display:none'}">${(snap.hints || []).length ? `💡 HINT: ${esc(snap.hints.join(' • '))}` : ''}</div>
        ${isTvHost ? `<div class="ln-tv-hint">📱 Stars are racing to decode Broadcast ${(snap.roundIdx || 0) + 1}!</div>` : snap.mySolved ? `
          <div class="ln-locked-box">✅ DECODED!! Waiting for next broadcast…</div>
        ` : snap.myLockedOut ? `
          <div class="ln-locked-box err">❌ WRONG PANIC PICK — LOCKED OUT!</div>
        ` : snap.inPanic ? `
          <div class="ln-kicker" style="background:var(--magenta);color:var(--cream)">🚨 FINAL PANIC MODE — PICK ONE!</div>
          <div class="ln-choice-grid">${(snap.panicChoices || []).map((c, i) => `<button class="ln-choice-btn ln-panic-btn" data-idx="${i}"><div class="ln-choice-txt">${esc(c)}</div></button>`).join('')}</div>
        ` : `
          <div class="ln-input-row">
            <input id="ln-gib-in" type="text" maxlength="44" placeholder="Say it out loud & type it…" autocomplete="off" />
            <button id="ln-gib-send" class="btn btn-primary btn-small">DECODE!</button>
          </div>
          <div id="ln-gib-msg" class="ln-choice-meta" style="color:var(--magenta);min-height:14px"></div>
        `}
        ${!isTvHost && !snap.mySolved && !snap.myLockedOut && snap.myScrewsLeft > 0 && screwTargets.length > 0 ? `
          <div class="ln-screw-bar">
            <span>🔩 SCRAMBLE A RIVAL (${snap.myScrewsLeft} LEFT):</span>
            ${screwTargets.map((t) => `<button class="btn btn-small btn-magenta ln-screw-btn" data-tid="${t.id}">🔩 SCREW ${esc(t.name)}</button>`).join('')}
          </div>
        ` : ''}
        <div class="ln-status-row" data-ln-dots="solved">${renderPlayerDots(snap.players, 'solved', myPlayerId)}</div>
      </div>`;
    const gi = container.querySelector('#ln-gib-in');
    const gmsg = container.querySelector('#ln-gib-msg');
    const go = () => {
      if (gi?.value.trim()) {
        sendAction({ kind: 'guess', value: gi.value.trim() });
        gi.value = '';
        if (gmsg) gmsg.textContent = 'Sent! Keep guessing if it didn’t lock!';
      }
    };
    container.querySelector('#ln-gib-send')?.addEventListener('click', go);
    gi?.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    container.querySelectorAll('.ln-panic-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'panicPick', value: Number(b.dataset.idx) })));
    container.querySelectorAll('.ln-screw-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'screw', targetId: b.dataset.tid })));
    return;
  }

  // 9. AUCTION OF DOOM!! (+ 1.5× Final Crate & Playable Side-Bets ABOVE Preview Choices!)
  if (kind === 'auction-doom') {
    if (snap.subPhase === 'bid') {
      const amHigh = snap.highBidderId === myPlayerId;
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker" style="${snap.isFinal ? 'background:var(--magenta);color:var(--cream)' : ''}">🔨 CRATE ${snap.crateIdx + 1}/${snap.totalCrates}${snap.isFinal ? ' • 🔥 1.5× FINAL CRATE!!' : ''} • <span data-ln-timer>${snap.timer}s</span></div>
          <div class="ln-headline">${esc(snap.title)}</div>
          <div class="ln-quip">📦 HINT: “${esc(snap.hint)}” • PASS = +BID / FAIL = -BID</div>
          <div class="ln-bid-banner">CURRENT BID: <strong>★ ${snap.highBid}</strong> (${esc(snap.highBidderName)})</div>
          ${!isTvHost ? `
            <div class="ln-split-grid" style="grid-template-columns:repeat(3,1fr)">
              <button class="btn btn-yellow ln-bid-btn" data-amt="50" ${amHigh ? 'disabled' : ''}>+50</button>
              <button class="btn btn-cyan ln-bid-btn" data-amt="100" ${amHigh ? 'disabled' : ''}>+100</button>
              <button class="btn btn-magenta ln-bid-btn" data-amt="allin" ${amHigh ? 'disabled' : ''}>🔥 +200!</button>
            </div>
          ` : ''}
          <div class="ln-status-row">${(snap.players || []).map((p) => `<span class="ln-pdot ${p.id === snap.highBidderId ? 'done' : ''}${p.id === myPlayerId ? ' me' : ''}">${p.id === snap.highBidderId ? '🔨 ' : ''}${esc(p.name)}: ★${p.roundPts}</span>`).join('')}</div>
        </div>`;
      container.querySelectorAll('.ln-bid-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'bid', amount: b.dataset.amt })));
    } else {
      const amWinner = snap.highBidderId === myPlayerId;
      const reveal = snap.subPhase === 'reveal';
      container.innerHTML = `
        <div class="ln-stage-card">
          <div class="ln-kicker" style="${snap.isFinal ? 'background:var(--magenta);color:var(--cream)' : ''}">🎯 SPOTLIGHT DARE: ${esc(snap.highBidderName)} (BID ★${snap.highBid}${snap.isFinal ? ' • 1.5×' : ''}) • <span data-ln-timer>${snap.timer}s</span></div>
          ${reveal ? `<div class="ln-quip" style="background:${snap.darePassed ? '#145E4A' : 'var(--magenta)'};color:var(--cream)">${snap.darePassed ? `✅ ${esc(snap.highBidderName)} PASSED THE DARE!!` : `💥 ${esc(snap.highBidderName)} GOT DOOMED (-★${snap.highBid})!!`}</div>` : ''}
          ${!amWinner && !isTvHost && !reveal ? `
            <div class="ln-sub-headline">🎲 SIDE BET (+120): Will ${esc(snap.highBidderName)} PASS or FAIL?</div>
            <div class="ln-split-grid">
              <button class="btn btn-big btn-cyan ln-side-btn ${snap.mySideBet === 'pass' ? 'picked' : ''}" data-v="pass" ${snap.mySideBet ? 'disabled' : ''}>✅ THEY PASS!</button>
              <button class="btn btn-big btn-magenta ln-side-btn ${snap.mySideBet === 'fail' ? 'picked' : ''}" data-v="fail" ${snap.mySideBet ? 'disabled' : ''}>💥 THEY FAIL!</button>
            </div>
          ` : ''}
          <div class="ln-headline">${esc(snap.question)}</div>
          <div class="ln-choice-grid">
            ${(snap.opts || []).map((opt, i) => `
              <button class="ln-choice-btn ${reveal && i === snap.correctIdx ? 'truth' : ''}" data-idx="${i}" ${!amWinner || reveal ? 'disabled' : ''}>
                <div class="ln-choice-txt">${esc(opt)}</div>
              </button>
            `).join('')}
          </div>
        </div>`;
      container.querySelectorAll('.ln-choice-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'answer', value: Number(b.dataset.idx) })));
      container.querySelectorAll('.ln-side-btn').forEach((b) => b.addEventListener('click', () => sendAction({ kind: 'sideBet', value: b.dataset.v })));
    }
    return;
  }

  // 10. BONK ATTACK!! (GRAND FINALE + Live Pair Countdown Bar + Live Banner + YOU Highlight!)
  if (kind === 'bonk-attack') {
    const podium = [...(snap.players || [])].sort((a, b) => b.pts - a.pts);
    const barPct = typeof snap.pairFrac === 'number' ? Math.max(0, Math.min(100, Math.round(snap.pairFrac * 100))) : 100;
    container.innerHTML = `
      <div class="ln-stage-card finale-card">
        <div class="ln-kicker" style="background:var(--magenta);color:var(--cream)">${snap.isLightning ? '🔥 2× LIGHTNING FINALE' : '⚡ BONK ATTACK FINALE'} • PAIR ${snap.pairIdx + 1}/${snap.totalPairs} ⚡</div>
        <div class="ln-sub-headline" style="color:var(--yellow)">${esc(snap.theme)}</div>
        <div class="ba-pair-box ${snap.claimedBy ? 'claimed' : ''}" style="${snap.myLocked ? 'border-color:var(--magenta);box-shadow:0 0 18px rgba(255,46,136,0.55)' : ''}">
          <div class="ba-word">${esc(snap.left)}</div>
          <div class="ba-plus">⚡</div>
          <div class="ba-word">${esc(snap.right)}</div>
        </div>
        <div class="ba-timer-track"><div class="ba-timer-fill" data-ba-bar style="width:${barPct}%"></div></div>
        <div class="ln-quip" data-ba-banner>${esc(snap.lastBanner)}</div>
        ${!isTvHost ? `
          <button id="ba-buzz-btn" class="btn btn-big btn-magenta ba-buzzer" ${snap.myLocked || snap.claimedBy ? 'disabled' : ''}>
            ${snap.myLocked ? '🔨 DECOY! -150 MALLET!' : '🔴 SLAM BUZZER!!'}
          </button>
        ` : ''}
        <div class="ln-status-row">${podium.map((p, i) => `<span class="ln-pdot ${i === 0 ? 'done' : ''}${p.id === myPlayerId ? ' me' : ''}">${i === 0 ? '👑 ' : ''}${esc(p.name)}: ★${p.pts}</span>`).join('')}</div>
      </div>`;
    container.querySelector('#ba-buzz-btn')?.addEventListener('click', () => {
      soundEngine.ydkjBuzzer();
      sendAction({ kind: 'buzz' });
    });
  }
}

function buildRenderKey(snap, myPlayerId, isTvHost) {
  const k = snap.kind;
  const tv = isTvHost ? 'tv' : 'pl';
  if (k === 'fake-news') return `${k}:${tv}:${snap.subPhase}:${Boolean(snap.myLie)}:${snap.myVote}`;
  if (k === 'caption-chaos') return `${k}:${tv}:${snap.subPhase}:${Boolean(snap.myCaption)}:${snap.myVote}`;
  if (k === 'impostor-star') return `${k}:${tv}:${snap.subPhase}:${snap.waveIdx}:${Boolean(snap.myClue)}:${snap.myAccuse}`;
  if (k === 'pitch-tank') return `${k}:${tv}:${snap.subPhase}:${snap.mySubmitted}:${snap.myBucksLeft}:${(snap.pitches || []).map((p) => p.funding).join(',')}`;
  if (k === 'majority-meltdown') return `${k}:${tv}:${snap.act}:${snap.subPhase}:${snap.myPick}`;
  if (k === 'ydk-bonk') return `${k}:${tv}:${snap.qIdx}:${snap.subPhase}:${snap.myPick}:${snap.myScrewsLeft}:${(snap.players || []).filter((p) => p.answered).length}`;
  if (k === 'dis-or-dat') return `${k}:${tv}:${snap.sharedIdx ?? snap.myIdx}:${snap.myAnswered}:${snap.myFlipped}:${snap.myScrewsLeft}:${snap.myDone}:${(snap.players || []).map((p) => `${p.answered ? 1 : 0}${p.pts}`).join(',')}`;
  if (k === 'gibberish-tv') return `${k}:${tv}:${snap.roundIdx || 0}:${snap.inPanic}:${snap.mySolved}:${snap.myLockedOut}:${snap.myScrewsLeft}`;
  if (k === 'auction-doom') return `${k}:${tv}:${snap.crateIdx}:${snap.subPhase}:${snap.highBid}:${snap.highBidderId}:${snap.mySideBet}`;
  if (k === 'bonk-attack') return `${k}:${tv}:${snap.pairIdx}:${snap.claimedBy}:${snap.myLocked}`;
  return `${k}:${tv}`;
}

function renderPlayerDots(players = [], flagKey, myPlayerId = null) {
  return players
    .map((p) => {
      const done = Boolean(p[flagKey]);
      const bad = flagKey === 'solved' && p.lockedOut && !done;
      const meCls = p.id === myPlayerId ? ' me' : '';
      return `<span class="ln-pdot ${done ? 'done' : bad ? 'bad' : ''}${meCls}"><span class="ln-pdot-ava">${renderCastSVG(p.castId, done ? 'hyped' : bad ? 'shocked' : 'idle', { badge: false })}</span>${esc(p.name)} ${done ? '✅' : bad ? '❌' : '…'}</span>`;
    })
    .join('');
}
