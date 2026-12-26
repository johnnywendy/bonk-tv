import { CAST_ROSTER, getCastMember } from './art/castData.js';
import { renderCastSVG, prewarmCastBitmaps } from './art/castIllustrator.js';
import { prewarmPropBitmaps } from './art/propSprites.js';
import { SCENES } from './art/sceneBackdrops.js';
import { soundEngine } from './audio/soundEngine.js';
import { SocketClient } from './net/socketClient.js';
import { StageHost } from './engine/stageHost.js';
import { drawQRCode } from './ui/qrCode.js';
import { GAME_REGISTRY, getGameModule } from './games/registry.js';

prewarmCastBitmaps();
prewarmPropBitmaps();

const $ = (id) => document.getElementById(id);

const state = {
  screen: 'title',
  catalog: [],
  modes: {},
  myCastId: localStorage.getItem('bonk_cast') || 'alpaca',
  myName: localStorage.getItem('bonk_name') || '',
  room: null,
  playerId: null,
  tvId: null,
  isTvHost: false,
  practiceMode: false,
  practiceGameId: null,
  arcadeFilter: 'all',
  feverBg: false,
};

const socket = new SocketClient();
const stageHost = new StageHost($('game-canvas'), {
  timerFill: $('timer-fill'),
  timerText: $('timer-text'),
  promptBanner: $('prompt-banner'),
});

// Animated Variety Studio Background Loop
const bgCanvas = $('studio-bg');
const bgCtx = bgCanvas.getContext('2d');
let bgT = 0;
function tickBg(ts) {
  bgT = ts * 0.001;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (bgCanvas.width !== w || bgCanvas.height !== h) {
    bgCanvas.width = w;
    bgCanvas.height = h;
  }
  SCENES.drawVarietyStudio(bgCtx, w, h, bgT, { fever: state.feverBg });
  requestAnimationFrame(tickBg);
}
requestAnimationFrame(tickBg);

function showScreen(name) {
  state.screen = name;
  ['title', 'lobby', 'stage', 'gameover', 'arcade'].forEach((s) => {
    $(`screen-${s}`).classList.toggle('active', s === name);
  });
  document.body.classList.toggle('in-stage', name === 'stage');
  $('room-pill').classList.toggle('hidden', !state.room);
  if (state.room) $('room-pill').textContent = `CH: ${state.room.code}`;
}

function showError(targetId, msg) {
  const el = $(targetId);
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3600);
}

// Title Screen Interactive Cast Parade
function buildTitleParade() {
  const parade = $('title-cast-parade');
  const featured = ['alpaca', 'capybara', 'shiba', 'cockatoo', 'octopus', 'bear'];
  parade.innerHTML = featured
    .map(
      (id) => `
      <div class="parade-star" data-cast="${id}" title="${getCastMember(id).name}">
        ${renderCastSVG(id, 'happy')}
      </div>`
    )
    .join('');

  parade.querySelectorAll('.parade-star').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.cast;
      const c = getCastMember(id);
      soundEngine.bark(id, true);
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      const line = c.banter[Math.floor(Math.random() * c.banter.length)];
      $('title-banter').textContent = `${c.name} (${c.role}): "${line}"`;
      el.innerHTML = renderCastSVG(id, Math.random() > 0.4 ? 'hyped' : 'shocked');
      setTimeout(() => {
        el.innerHTML = renderCastSVG(id, 'happy');
      }, 950);
    });
  });
}

function spawnFlyingSticker({ name, castId, sticker }) {
  const layer = $('sticker-layer');
  const el = document.createElement('div');
  el.className = 'flying-sticker';
  el.style.left = `${10 + Math.random() * 64}%`;
  el.style.bottom = `${14 + Math.random() * 24}%`;
  el.innerHTML = `
    <div class="st-ava">${renderCastSVG(castId, 'hyped', { transparent: true, badge: false })}</div>
    <div>
      <div style="font-size:10px;opacity:0.7;font-family:'Space Grotesk',sans-serif">${escapeHtml(name)}</div>
      <div>${escapeHtml(sticker)}</div>
    </div>
  `;
  layer.appendChild(el);
  soundEngine.bark(castId, true);
  setTimeout(() => el.remove(), 2250);
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function updateMyStickerButton() {
  const me = getCastMember(state.myCastId);
  const btn = $('btn-my-sticker');
  if (btn) {
    btn.dataset.sticker = me.sticker;
    btn.textContent = me.sticker;
  }
}

// Render Lobby
function renderLobby() {
  const room = state.room;
  if (!room) return;
  const myActor = state.playerId || state.tvId;
  const isHost = room.hostId === myActor;

  $('lobby-code').textContent = room.code;
  $('lobby-tv-tag').classList.toggle('hidden', !state.isTvHost);
  $('cast-picker-panel').classList.toggle('hidden', state.isTvHost);
  $('lobby-count').textContent = String(room.players.length);

  // Render QR code pointing to ?join=CODE
  const qrBox = $('lobby-qr');
  qrBox.innerHTML = '';
  const qrCanvas = document.createElement('canvas');
  qrCanvas.style.width = '100%';
  qrCanvas.style.height = '100%';
  qrBox.appendChild(qrCanvas);
  const joinUrl = `${location.origin}/?join=${room.code}`;
  try { drawQRCode(qrCanvas, joinUrl, '#12101A', '#FFFFFF'); } catch { /* ignore */ }

  // Modes
  const modeBox = $('mode-selector');
  modeBox.innerHTML = Object.values(state.modes)
    .map(
      (m) => `
      <button class="mode-card ${room.mode === m.id ? 'active' : ''}" data-mode="${m.id}" ${isHost ? '' : 'disabled'}>
        <strong>${escapeHtml(m.name)}</strong>
        <span>${escapeHtml(m.desc)}</span>
      </button>`
    )
    .join('');

  if (isHost) {
    modeBox.querySelectorAll('.mode-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEngine.pop(1.1);
        socket.send({ type: 'set_mode', mode: btn.dataset.mode });
      });
    });
  }

  // Players roster
  $('lobby-players').innerHTML = room.players.length
    ? room.players
        .map((p) => {
          const c = getCastMember(p.castId);
          return `
            <div class="roster-chip ${p.id === state.playerId ? 'is-me' : ''}">
              <div class="rc-ava">${renderCastSVG(p.castId, 'happy')}</div>
              <div style="min-width:0;flex:1">
                <div class="rc-name">${escapeHtml(p.name)} ${p.id === room.hostId ? '👑' : ''}</div>
                <div class="rc-role">${c.name} • ${p.isBot ? 'AI BOT' : 'LIVE'}</div>
              </div>
              ${isHost && p.isBot ? `<button class="btn btn-small btn-dark rm-bot" data-bot="${p.id}" style="padding:3px 7px">✕</button>` : ''}
            </div>`;
        })
        .join('')
    : `<div style="grid-column:1/-1;opacity:0.8;font-weight:700;padding:8px">Scan the QR code on phones or tap FILL TO 8 to add AI stars!</div>`;

  $('lobby-players').querySelectorAll('.rm-bot').forEach((btn) => {
    btn.addEventListener('click', () => socket.send({ type: 'remove_bot', botId: btn.dataset.bot }));
  });

  $('host-controls').classList.toggle('hidden', !isHost);
  $('guest-wait').classList.toggle('hidden', isHost);

  // 12-Character Cast Picker
  if (!state.isTvHost) {
    const cg = $('cast-grid');
    cg.innerHTML = CAST_ROSTER.map(
      (c) => `
      <button class="cast-card ${state.myCastId === c.id ? 'selected' : ''}" data-cast="${c.id}">
        <div class="cc-ava">${renderCastSVG(c.id, state.myCastId === c.id ? 'hyped' : 'idle')}</div>
        <strong>${c.name}</strong>
        <span>${c.role}</span>
      </button>`
    ).join('');

    cg.querySelectorAll('.cast-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.myCastId = btn.dataset.cast;
        localStorage.setItem('bonk_cast', state.myCastId);
        soundEngine.bark(state.myCastId, true);
        updateMyStickerButton();
        socket.send({ type: 'update_profile', castId: state.myCastId });
        renderLobby();
      });
    });
  }
}

function renderLiveStrip() {
  const strip = $('live-strip');
  if (state.practiceMode || !state.room) {
    strip.innerHTML = '';
    return;
  }
  const room = state.room;
  strip.innerHTML = room.players
    .map((p) => {
      const expr = p.roundStatus === 'passed' ? 'hyped' : p.roundStatus === 'failed' ? 'shocked' : 'idle';
      const hasBomb = room.bombHolderId === p.id;
      return `
        <div class="strip-chip ${p.roundStatus} ${hasBomb ? 'bomb' : ''}">
          <div class="sc-ava">${renderCastSVG(p.castId, expr)}</div>
          <div class="sc-info">
            <div>${escapeHtml(p.name)} ${hasBomb ? '💣' : ''}</div>
            <div style="color:var(--yellow)">★ ${p.score} ${p.streak >= 2 ? `🔥${p.streak}` : ''}</div>
          </div>
        </div>`;
    })
    .join('');

  if (state.isTvHost) renderTvMonitor();
}

function renderTvMonitor() {
  const room = state.room;
  if (!room) return;
  $('tv-player-cards').innerHTML = room.players
    .map((p) => {
      const expr = p.roundStatus === 'passed' ? 'hyped' : p.roundStatus === 'failed' ? 'shocked' : 'panic';
      const statusText = p.roundStatus === 'passed' ? 'CLEAR!! ★' : p.roundStatus === 'failed' ? 'BONKED!!' : `${p.roundProgress}%`;
      return `
        <div class="tv-pcard ${p.roundStatus}">
          <div class="tv-ava">${renderCastSVG(p.castId, expr)}</div>
          <div style="font-family:'Bungee',sans-serif;font-size:14px;margin-top:4px">${escapeHtml(p.name)}</div>
          <div style="font-size:12px;font-weight:800;color:var(--yellow)">${statusText} • ★ ${p.score}</div>
          <div class="tv-prog"><div class="tv-prog-fill" style="width:${p.roundProgress}%"></div></div>
        </div>`;
    })
    .join('');
}

// Solo Practice Arcade
function renderArcade() {
  const grid = $('arcade-grid');
  const list = state.catalog.filter((g) => {
    if (state.arcadeFilter === 'boss') return g.isBoss;
    if (state.arcadeFilter === 'standard') return !g.isBoss;
    return true;
  });

  grid.innerHTML = list
    .map((g) => {
      const implemented = Boolean(GAME_REGISTRY[g.id]);
      return `
        <button class="arcade-item ${g.isBoss ? 'boss' : ''}" data-gid="${g.id}" style="opacity:${implemented ? 1 : 0.55}">
          <div class="ai-ava">${renderCastSVG(g.star, g.isBoss ? 'shocked' : 'hyped')}</div>
          <div>
            <strong>${escapeHtml(g.title)}</strong>
            <span class="ai-prompt">${escapeHtml(g.prompt)}</span>
            <span class="ai-sub">${escapeHtml(g.subtitle)}</span>
          </div>
        </button>`;
    })
    .join('');

  grid.querySelectorAll('.arcade-item').forEach((btn) => {
    btn.addEventListener('click', () => launchPractice(btn.dataset.gid));
  });
}

function launchPractice(gameId) {
  const meta = state.catalog.find((g) => g.id === gameId);
  if (!meta) return;
  const mod = getGameModule(gameId);
  state.practiceMode = true;
  state.practiceGameId = gameId;
  state.feverBg = Boolean(meta.isBoss);
  showScreen('stage');
  $('tv-monitor').classList.add('hidden');
  $('stage-overlay').classList.add('hidden');
  $('btn-practice-exit').classList.remove('hidden');
  $('hud-round').textContent = meta.isBoss ? 'BOSS LAB' : 'ARCADE';
  $('hud-speed').textContent = meta.title.toUpperCase();
  $('hud-lives').classList.add('hidden');
  $('hud-score').textContent = meta.control.toUpperCase();
  renderLiveStrip();

  stageHost.setCastContext(state.myCastId, ['alpaca', 'capybara', 'shiba', 'cockatoo']);
  stageHost.start(mod, {
    meta,
    durationMs: meta.baseDurationMs,
    difficulty: 1,
    seed: Math.floor(Math.random() * 99999),
    mode: 'vs',
    onProgress: () => {},
    onComplete: (won) => {
      setTimeout(() => {
        if (!state.practiceMode || state.screen !== 'stage') return;
        $('overlay-kicker').textContent = won ? 'STUDIO CLEAR!!' : 'BONKED!! TRY AGAIN!';
        $('overlay-kicker').classList.toggle('boss', !won);
        $('overlay-title').textContent = meta.title;
        $('overlay-sub').textContent = won ? 'Nail it again or pick another wacky segment!' : 'Give it another whack!';
        $('overlay-cast-row').innerHTML = `
          <div class="ov-mini ${won ? 'passed' : 'failed'}">
            <div class="ov-ava">${renderCastSVG(meta.star, won ? 'hyped' : 'shocked')}</div>
            <span>${getCastMember(meta.star).name}</span>
          </div>`;
        $('overlay-callouts').innerHTML = `
          <button id="btn-retry-prac" class="btn btn-small btn-yellow">🔁 PLAY AGAIN</button>
          <button id="btn-all-prac" class="btn btn-small btn-cyan">🕹️ ALL GAMES</button>
        `;
        $('stage-overlay').classList.remove('hidden');
        $('btn-retry-prac')?.addEventListener('click', () => launchPractice(gameId));
        $('btn-all-prac')?.addEventListener('click', () => {
          stageHost.stop();
          state.practiceMode = false;
          showScreen('arcade');
        });
      }, 900);
    },
  });
}

// Socket Handlers
socket.on('room_joined', (msg) => {
  state.room = msg.room;
  state.playerId = msg.playerId;
  state.tvId = msg.tvId;
  state.isTvHost = Boolean(msg.isTvHost);
  state.practiceMode = false;
  showScreen('lobby');
  renderLobby();
  soundEngine.airhorn();
});

socket.on('room_state', (msg) => {
  state.room = msg.room;
  if (state.room.phase === 'lobby') {
    stageHost.stop();
    showScreen('lobby');
    renderLobby();
  } else {
    renderLiveStrip();
  }
});

socket.on('error_msg', (msg) => {
  if (state.screen === 'lobby') showError('lobby-error', msg.error);
  else showError('title-error', msg.error);
  soundEngine.bonk();
});

socket.on('sticker_bomb', (msg) => {
  spawnFlyingSticker(msg);
});

socket.on('round_transition', (msg) => {
  state.room = msg.room;
  state.feverBg = Boolean(msg.isBoss || msg.speedTier.level >= 3);
  stageHost.stop();
  showScreen('stage');
  $('btn-practice-exit').classList.add('hidden');
  $('tv-monitor').classList.toggle('hidden', !state.isTvHost);

  $('hud-round').textContent = state.room.mode === 'endless' ? `SEG ${msg.roundIndex}` : `SEG ${msg.roundIndex}/${msg.roundLimit}`;
  $('hud-speed').textContent = msg.speedTier.badge;
  if (state.room.mode === 'coop' || state.room.mode === 'endless') {
    $('hud-lives').classList.remove('hidden');
    $('hud-lives').textContent = '❤️'.repeat(Math.max(0, state.room.teamLives)) || '💔';
  } else {
    $('hud-lives').classList.add('hidden');
  }
  const me = state.room.players.find((p) => p.id === state.playerId);
  $('hud-score').textContent = `★ ${me ? me.score : state.room.teamScore}`;

  $('overlay-kicker').textContent = msg.isBoss
    ? '🚨 BOSS SHOWDOWN!! 🚨'
    : msg.speedChanged
    ? `⚡ ${msg.speedTier.label} — SPEED UP!! ⚡`
    : `UP NEXT • SEGMENT ${msg.roundIndex}`;
  $('overlay-kicker').classList.toggle('boss', Boolean(msg.isBoss));
  $('overlay-title').textContent = msg.game.title;
  $('overlay-sub').textContent = msg.game.subtitle;
  $('overlay-cast-row').innerHTML = `
    <div class="ov-mini">
      <div class="ov-ava">${renderCastSVG(msg.game.star, msg.isBoss ? 'shocked' : 'hyped')}</div>
      <span>STAR: ${getCastMember(msg.game.star).name}</span>
    </div>`;
  $('overlay-callouts').innerHTML = '';
  $('stage-overlay').classList.remove('hidden');

  if (msg.isBoss) soundEngine.bossAlarm();
  else soundEngine.bark(msg.game.star, true);
  soundEngine.startGroove(msg.speedTier.multiplier);
  renderLiveStrip();
});

socket.on('round_start', (msg) => {
  state.room = msg.room;
  $('stage-overlay').classList.add('hidden');
  renderLiveStrip();

  if (state.isTvHost) {
    $('tv-monitor').classList.remove('hidden');
    $('tv-game-title').textContent = `${msg.game.title} — ${msg.game.prompt}`;
    $('tv-game-sub').textContent = msg.game.subtitle;
    renderTvMonitor();
    // Run visual timer on TV monitor
    const started = performance.now();
    const dur = msg.durationMs;
    const tickTvTimer = () => {
      if (!state.room || state.room.phase !== 'playing') return;
      const rem = Math.max(0, dur - (performance.now() - started));
      $('timer-fill').style.width = `${((rem / dur) * 100).toFixed(1)}%`;
      $('timer-text').textContent = `${(rem / 1000).toFixed(1)}s`;
      if (rem > 0) requestAnimationFrame(tickTvTimer);
    };
    requestAnimationFrame(tickTvTimer);
    return;
  }

  $('tv-monitor').classList.add('hidden');
  const others = state.room.players.filter((p) => p.id !== state.playerId).map((p) => p.castId);
  stageHost.setCastContext(state.myCastId, others);
  const mod = getGameModule(msg.game.id);
  stageHost.start(mod, {
    meta: msg.game,
    durationMs: msg.durationMs,
    difficulty: msg.difficulty,
    seed: msg.seed,
    mode: state.room.mode,
    onProgress: (progress) => socket.send({ type: 'round_progress', progress }),
    onComplete: (passed, bonus) => socket.send({ type: 'round_submit', passed, bonus }),
  });
});

socket.on('player_progress', (msg) => {
  if (!state.room) return;
  const p = state.room.players.find((pl) => pl.id === msg.playerId);
  if (p) {
    p.roundProgress = msg.progress;
    if (state.isTvHost) renderTvMonitor();
  }
});

socket.on('player_locked', (msg) => {
  if (!state.room) return;
  state.room.bombHolderId = msg.bombHolderId;
  const p = state.room.players.find((pl) => pl.id === msg.playerId);
  if (p) {
    p.roundStatus = msg.passed ? 'passed' : 'failed';
    p.roundProgress = msg.passed ? 100 : p.roundProgress;
  }
  renderLiveStrip();
});

socket.on('round_result', (msg) => {
  state.room = msg.room;
  stageHost.stop();
  const me = state.room.players.find((p) => p.id === state.playerId);
  $('hud-score').textContent = `★ ${me ? me.score : state.room.teamScore}`;

  $('overlay-kicker').textContent = `RESULTS • ${msg.passCount}/${msg.totalActive} CLEARED`;
  $('overlay-kicker').classList.toggle('boss', msg.passCount === 0);
  $('overlay-title').textContent = msg.allPassed ? 'STUDIO SWEEP!!' : msg.passCount > 0 ? 'NICE CHAOS!!' : 'WIPEOUT!!';
  $('overlay-sub').textContent = 'Spam stickers below before the next channel!';
  $('overlay-cast-row').innerHTML = state.room.players
    .map(
      (p) => `
      <div class="ov-mini ${p.roundStatus}">
        <div class="ov-ava">${renderCastSVG(p.castId, p.roundStatus === 'passed' ? 'hyped' : 'shocked')}</div>
        <span>${escapeHtml(p.name)}</span>
        <span style="color:var(--yellow)">★ ${p.score}</span>
      </div>`
    )
    .join('');

  $('overlay-callouts').innerHTML = (msg.callouts || [])
    .map((c) => `<span class="callout-badge ${c.tone || ''}">${escapeHtml(c.text)}</span>`)
    .join('');

  $('stage-overlay').classList.remove('hidden');
  renderLiveStrip();
});

socket.on('match_gameover', (msg) => {
  state.room = msg.room;
  stageHost.stop();
  soundEngine.stopGroove();
  soundEngine.airhorn();
  state.feverBg = false;
  showScreen('gameover');

  const top = msg.standings[0];
  $('gameover-headline').textContent = top ? `👑 ${top.name.toUpperCase()} WINS!!` : 'SHOW COMPLETE!';

  const order = [1, 0, 2]; // 2nd, 1st, 3rd podium layout
  $('podium-row').innerHTML = order
    .map((idx) => msg.standings[idx])
    .filter(Boolean)
    .map(
      (s) => `
      <div class="podium-slot rank-${s.rank}">
        <div class="pod-rank">#${s.rank} ${s.rank === 1 ? '👑' : ''}</div>
        <div class="pod-ava">${renderCastSVG(s.castId, s.rank === 1 ? 'hyped' : 'happy')}</div>
        <div class="pod-name">${escapeHtml(s.name)}</div>
        <div class="pod-score">★ ${s.score.toLocaleString()}</div>
      </div>`
    )
    .join('');

  $('awards-grid').innerHTML = (msg.awards || [])
    .map(
      (a) => `
      <div class="award-card">
        <div class="aw-title">${a.icon} ${escapeHtml(a.title)}</div>
        <div class="aw-winner">${escapeHtml(a.winner)}</div>
        <div class="aw-note">${escapeHtml(a.note)}</div>
      </div>`
    )
    .join('');

  const myActor = state.playerId || state.tvId;
  const isHost = state.room.hostId === myActor;
  $('btn-play-again').classList.toggle('hidden', !isHost);
  $('btn-back-lobby').classList.toggle('hidden', !isHost);
});

// UI Event Wiring
function wireUI() {
  $('input-name').value = state.myName;
  updateMyStickerButton();

  const saveName = () => {
    state.myName = $('input-name').value.trim().slice(0, 14) || 'Star';
    localStorage.setItem('bonk_name', state.myName);
    return state.myName;
  };

  $('btn-host-play').addEventListener('click', () => {
    soundEngine.unlock();
    socket.send({ type: 'create_room', name: saveName(), castId: state.myCastId, isTvHost: false });
  });

  $('btn-host-tv').addEventListener('click', () => {
    soundEngine.unlock();
    socket.send({ type: 'create_room', name: 'TV STUDIO', castId: 'calico', isTvHost: true });
  });

  $('btn-join').addEventListener('click', () => {
    soundEngine.unlock();
    const code = $('input-code').value.trim().toUpperCase();
    if (code.length < 4) return showError('title-error', 'Enter a 4-letter channel code!');
    socket.send({ type: 'join_room', code, name: saveName(), castId: state.myCastId, isTvHost: false });
  });

  $('btn-arcade').addEventListener('click', () => {
    soundEngine.unlock();
    soundEngine.pop(1.2);
    renderArcade();
    showScreen('arcade');
  });

  $('btn-arcade-back').addEventListener('click', () => showScreen('title'));
  $('btn-practice-exit').addEventListener('click', () => {
    stageHost.stop();
    state.practiceMode = false;
    state.feverBg = false;
    renderArcade();
    showScreen('arcade');
  });

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      state.arcadeFilter = pill.dataset.filter;
      renderArcade();
    });
  });

  $('btn-add-bot').addEventListener('click', () => {
    soundEngine.pop(1.1);
    socket.send({ type: 'add_bot' });
  });

  $('btn-fill-bots').addEventListener('click', () => {
    soundEngine.boing();
    socket.send({ type: 'fill_bots' });
  });

  $('btn-start-show').addEventListener('click', () => {
    soundEngine.airhorn();
    socket.send({ type: 'start_game' });
  });

  $('btn-copy-link').addEventListener('click', async () => {
    if (!state.room) return;
    const url = `${location.origin}/?join=${state.room.code}`;
    try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
    $('btn-copy-link').textContent = '✅ LINK COPIED!';
    setTimeout(() => ($('btn-copy-link').textContent = '📋 COPY JOIN LINK'), 1600);
  });

  $('btn-leave').addEventListener('click', () => location.reload());
  $('btn-home').addEventListener('click', () => {
    if (state.practiceMode) {
      stageHost.stop();
      state.practiceMode = false;
      state.feverBg = false;
      showScreen('title');
    }
  });

  $('btn-play-again').addEventListener('click', () => socket.send({ type: 'start_game' }));
  $('btn-back-lobby').addEventListener('click', () => socket.send({ type: 'return_lobby' }));
  $('btn-go-title').addEventListener('click', () => location.reload());

  $('btn-mute').addEventListener('click', () => {
    const on = soundEngine.toggleMute();
    $('btn-mute').textContent = on ? '🔊' : '🔇';
  });

  // Sticker Bomb Bar!
  document.querySelectorAll('.sticker-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sticker = btn.dataset.sticker;
      if (state.room) {
        socket.send({ type: 'send_sticker', sticker });
      } else {
        spawnFlyingSticker({ name: state.myName || 'YOU', castId: state.myCastId, sticker });
      }
    });
  });
}

// Boot
async function boot() {
  buildTitleParade();
  wireUI();
  socket.connect();

  try {
    const res = await fetch('/api/catalog');
    const data = await res.json();
    state.catalog = data.games || [];
    state.modes = data.modes || {};
  } catch { /* ignore */ }

  const params = new URLSearchParams(location.search);
  const joinCode = params.get('join');
  const practiceId = params.get('practice');

  if (practiceId) {
    setTimeout(() => launchPractice(practiceId), 120);
  } else if (joinCode) {
    $('input-code').value = joinCode.toUpperCase().slice(0, 4);
  }
}

boot();
