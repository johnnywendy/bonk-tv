'use strict';

/**
 * LATE NIGHT BONK!! — 5 Jackbox-Inspired Comedy, Bluffing, Drawing & Social Chaos Games
 * 1. fake-news         (Fibbage)
 * 2. caption-chaos     (Quiplash with illustrated comic panels)
 * 3. impostor-star     (Spot the Chameleon — Fakin' It / Push the Button)
 * 4. pitch-tank        (Studio Pitch Tank — Patently Stupid doodle + invest)
 * 5. majority-meltdown (Split the Studio — Act 1 Herd Bonk + Act 2 Split 50/50)
 */

const BANK = require('../partyContentBank');

const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
const cleanText = (s, max = 64) => String(s || '').replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// 1. FAKE NEWS AT 11!! (Fibbage)
function createFakeNews(ctx) {
  const prompt = pickOne(BANK.FAKE_NEWS_PROMPTS);
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    lie: '', voteIdx: -1, fooled: 0, pickedTruth: false, botAt: 1.5 + Math.random() * 2.6,
  }));
  let subPhase = 'submit'; // submit -> vote -> reveal
  let timer = 22;
  let options = []; // [{ idx, text, isTruth, authorIds, voterIds }]
  let truthIdx = 0;

  function buildOptions() {
    const map = new Map();
    map.set(norm(prompt.a), { text: prompt.a, isTruth: true, authorIds: [], voterIds: [] });
    let decoyIdx = 0;
    for (const p of players) {
      let lie = cleanText(p.lie, 44);
      if (!lie || norm(lie) === norm(prompt.a)) {
        lie = prompt.lies[decoyIdx++ % prompt.lies.length];
        p.lie = lie;
      }
      const key = norm(lie);
      if (map.has(key)) {
        map.get(key).authorIds.push(p.id);
      } else {
        map.set(key, { text: lie, isTruth: false, authorIds: [p.id], voterIds: [] });
      }
    }
    // Ensure at least 4 distinct choices even in 2-player rooms!
    while (map.size < 4 && decoyIdx < prompt.lies.length) {
      const d = prompt.lies[decoyIdx++];
      if (!map.has(norm(d))) map.set(norm(d), { text: d, isTruth: false, authorIds: [], voterIds: [] });
    }
    options = [...map.values()].sort(() => Math.random() - 0.5).map((o, i) => ({ ...o, idx: i }));
    truthIdx = options.findIndex((o) => o.isTruth);
    for (const p of players) {
      p.voteIdx = -1;
      p.botAt = 1.4 + Math.random() * 2.5;
    }
  }

  function scoreVotes() {
    for (const p of players) {
      if (p.voteIdx < 0 || p.voteIdx >= options.length) continue;
      const chosen = options[p.voteIdx];
      chosen.voterIds.push(p.id);
      if (chosen.isTruth) {
        p.pickedTruth = true;
        ctx.addPoints(p.id, 300, '+300 TRUTH!');
      } else {
        for (const aid of chosen.authorIds) {
          if (aid === p.id) continue;
          const author = players.find((x) => x.id === aid);
          if (author) {
            author.fooled++;
            ctx.addPoints(author.id, 250, `+250 FOOLED ${p.name.slice(0, 6)}!`);
            ctx.recordStat(author.id, 'fooledCount', 1);
          }
        }
      }
    }
    const topLiar = [...players].sort((a, b) => b.fooled - a.fooled)[0];
    if (topLiar && topLiar.fooled > 0) {
      ctx.addPoints(topLiar.id, 120, '+120 MASTER LIAR');
    }
    ctx.emitEvent({ kind: 'reveal', word: `TRUTH: ${prompt.a.toUpperCase()}!!` });
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (subPhase === 'submit') {
        if (act.kind === 'help') {
          const unused = prompt.lies.filter((l) => !players.some((o) => norm(o.lie) === norm(l)));
          pl.lie = pickOne(unused.length ? unused : prompt.lies);
          ctx.emitEvent({ kind: 'pop', playerId: pl.id });
        } else if (act.kind === 'text') {
          const val = cleanText(act.value, 44);
          if (!val) return;
          if (norm(val) === norm(prompt.a)) {
            ctx.emitEvent({ kind: 'bonk', playerId: pl.id, word: 'THAT’S THE TRUTH! WRITE A LIE!' });
            return;
          }
          pl.lie = val;
          ctx.emitEvent({ kind: 'pop', playerId: pl.id });
        }
      } else if (subPhase === 'vote' && act.kind === 'vote') {
        const idx = Number(act.value);
        const opt = options[idx];
        if (!opt || opt.authorIds.includes(pl.id)) return;
        pl.voteIdx = idx;
        ctx.emitEvent({ kind: 'pop', playerId: pl.id });
      }
    },
    tick(dt) {
      timer -= dt;
      if (subPhase === 'submit') {
        for (const p of players) {
          if (p.isBot && !p.lie) {
            p.botAt -= dt;
            if (p.botAt <= 0) {
              const unused = prompt.lies.filter((l) => !players.some((o) => norm(o.lie) === norm(l)));
              p.lie = pickOne(unused.length ? unused : prompt.lies);
            }
          }
        }
        if (timer <= 0 || players.every((p) => p.lie)) {
          buildOptions();
          subPhase = 'vote';
          timer = 16;
          ctx.emitEvent({ kind: 'drumroll', word: 'SPOT THE TRUTH!!' });
        }
      } else if (subPhase === 'vote') {
        for (const p of players) {
          if (p.isBot && p.voteIdx < 0) {
            p.botAt -= dt;
            if (p.botAt <= 0) {
              const valid = options.filter((o) => !o.authorIds.includes(p.id));
              const pickTruth = Math.random() < 0.42;
              const chosen = pickTruth ? options[truthIdx] : pickOne(valid);
              p.voteIdx = chosen ? chosen.idx : 0;
            }
          }
        }
        if (timer <= 0 || players.every((p) => p.voteIdx >= 0)) {
          scoreVotes();
          subPhase = 'reveal';
          timer = 6.5;
        }
      } else if (subPhase === 'reveal') {
        if (timer <= 0) ctx.finishNow(`THE TRUTH WAS "${prompt.a.toUpperCase()}"!!`);
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId);
      return {
        kind: 'fake-news',
        subPhase,
        timer: +Math.max(0, timer).toFixed(1),
        headline: prompt.q,
        truth: subPhase === 'reveal' ? prompt.a : null,
        myLie: me ? me.lie : '',
        myVote: me ? me.voteIdx : -1,
        options: subPhase === 'submit' ? [] : options.map((o) => ({
          idx: o.idx,
          text: o.text,
          isMine: forPlayerId ? o.authorIds.includes(forPlayerId) : false,
          isTruth: subPhase === 'reveal' ? o.isTruth : undefined,
          authors: subPhase === 'reveal' ? o.authorIds.map((id) => players.find((p) => p.id === id)?.name).filter(Boolean) : [],
          voters: subPhase === 'reveal' ? o.voterIds.map((id) => players.find((p) => p.id === id)?.name).filter(Boolean) : [],
        })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          submitted: Boolean(p.lie), voted: p.voteIdx >= 0, fooled: p.fooled,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => (b.fooled * 250 + (b.pickedTruth ? 300 : 0)) - (a.fooled * 250 + (a.pickedTruth ? 300 : 0)));
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `TRUTH: ${prompt.a.toUpperCase()}!!` };
    },
  };
}

// 2. CAPTION CHAOS!! (Quiplash with illustrated comic freeze-frames)
function createCaptionChaos(ctx) {
  const panel = pickOne(BANK.CAPTION_CHAOS_PANELS);
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    caption: '', voteFor: null, votes: 0, botAt: 1.4 + Math.random() * 2.5,
  }));
  let subPhase = 'submit'; // submit -> vote -> reveal
  let timer = 22;

  function scoreMatchup() {
    for (const p of players) p.votes = 0;
    for (const p of players) {
      if (p.voteFor) {
        const target = players.find((t) => t.id === p.voteFor);
        if (target) target.votes++;
      }
    }
    const totalVotes = players.reduce((s, p) => s + p.votes, 0);
    for (const p of players) {
      if (p.votes > 0) {
        const pts = p.votes * 140;
        const bonklash = totalVotes >= 2 && p.votes >= 2 && p.votes >= totalVotes - 1;
        ctx.addPoints(p.id, pts + (bonklash ? 200 : 0), bonklash ? `+${pts + 200} BONK-LASH!!` : `+${pts} VOTES`);
        ctx.recordStat(p.id, 'comedyVotes', p.votes);
      }
    }
    ctx.emitEvent({ kind: 'rimshot', word: 'COMEDY GOLD!! 🎤' });
  }

  return {
    onPlayerLeave(pid) {
      const idx = players.findIndex((p) => p.id === pid);
      if (idx !== -1) players.splice(idx, 1);
    },
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (subPhase === 'submit' && (act.kind === 'text' || act.kind === 'help')) {
        pl.caption = act.kind === 'help' ? pickOne(panel.botLines) : cleanText(act.value, 64);
        if (pl.caption) ctx.emitEvent({ kind: 'pop', playerId: pl.id });
      } else if (subPhase === 'vote' && act.kind === 'vote') {
        if (act.value && act.value !== pl.id && players.some((x) => x.id === act.value)) {
          pl.voteFor = act.value;
          ctx.emitEvent({ kind: 'pop', playerId: pl.id });
        }
      }
    },
    tick(dt) {
      timer -= dt;
      if (subPhase === 'submit') {
        for (const p of players) {
          if (p.isBot && !p.caption) {
            p.botAt -= dt;
            if (p.botAt <= 0) {
              const unused = panel.botLines.filter((l) => !players.some((o) => o.caption === l));
              p.caption = pickOne(unused.length ? unused : panel.botLines);
            }
          }
        }
        if (timer <= 0 || players.every((p) => p.caption)) {
          for (const p of players) {
            if (!p.caption) p.caption = pickOne(panel.botLines);
            p.botAt = 1.2 + Math.random() * 2.4;
          }
          subPhase = 'vote';
          timer = 16;
          ctx.emitEvent({ kind: 'drumroll', word: 'VOTE FUNNIEST CAPTION!!' });
        }
      } else if (subPhase === 'vote') {
        for (const p of players) {
          if (p.isBot && !p.voteFor) {
            p.botAt -= dt;
            if (p.botAt <= 0) {
              const others = players.filter((o) => o.id !== p.id);
              p.voteFor = others.length ? pickOne(others).id : null;
            }
          }
        }
        if (timer <= 0 || players.every((p) => p.voteFor || players.length < 2)) {
          scoreMatchup();
          subPhase = 'reveal';
          timer = 6.2;
        }
      } else if (subPhase === 'reveal') {
        if (timer <= 0) ctx.finishNow('CAPTION CHAOS COMPLETE!!');
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId);
      return {
        kind: 'caption-chaos',
        subPhase,
        timer: +Math.max(0, timer).toFixed(1),
        panel: {
          scene: panel.scene, castA: panel.castA, castB: panel.castB,
          exprA: panel.exprA, exprB: panel.exprB, setup: panel.setup,
        },
        myCaption: me ? me.caption : '',
        myVote: me ? me.voteFor : null,
        entries: subPhase === 'submit' ? [] : players.map((p) => ({
          id: p.id,
          caption: p.caption,
          author: subPhase === 'reveal' ? p.name : '???',
          castId: subPhase === 'reveal' ? p.castId : null,
          votes: subPhase === 'reveal' ? p.votes : 0,
          isMine: p.id === forPlayerId,
        })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          submitted: Boolean(p.caption), voted: Boolean(p.voteFor), votes: p.votes,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.votes - a.votes);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `${ranked[0]?.name || 'STAR'} WON CAPTION CHAOS!!` };
    },
  };
}

// 3. SPOT THE CHAMELEON!! (Fakin' It / Impostor 2 clue waves + spotlight vote)
function createImpostorStar(ctx) {
  const pool = [...BANK.CHAMELEON_PROMPTS].sort(() => Math.random() - 0.5);
  const waves = [pool[0], pool[1]];
  const impostor = pickOne(ctx.players);
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    isImpostor: p.id === impostor.id,
    clues: ['', ''],
    accuseId: null,
    botAt: 1.2 + Math.random() * 2.2,
  }));
  let waveIdx = 0;
  let subPhase = 'clue'; // clue -> waveReveal -> vote -> reveal
  let timer = 14;
  let caught = false;

  function botAnswer(p, w) {
    if (w.type === 'dial') {
      const base = p.isImpostor ? Math.floor(Math.random() * 10) + 1 : 4 + Math.floor(Math.random() * 5);
      return String(base);
    }
    if (w.type === 'point') {
      return pickOne(players).name;
    }
    const words = w.botWords || ['BONK', 'RAMEN', 'NEON', 'SUSHI'];
    return p.isImpostor ? pickOne(['BANANA', 'SOCK', 'CLOUD', 'TOASTER', ...words]) : pickOne(words);
  }

  function tallyAccusations() {
    const counts = new Map();
    for (const p of players) {
      if (p.accuseId) counts.set(p.accuseId, (counts.get(p.accuseId) || 0) + 1);
    }
    let topId = null;
    let topV = 0;
    let tied = false;
    for (const [id, c] of counts.entries()) {
      if (c > topV) { topV = c; topId = id; tied = false; }
      else if (c === topV && c > 0) { tied = true; }
    }
    caught = !tied && topV > 0 && topId === impostor.id;
    if (caught) {
      for (const p of players) {
        if (!p.isImpostor && p.accuseId === impostor.id) {
          ctx.addPoints(p.id, 350, '+350 CAUGHT FAKER!');
          ctx.recordStat(p.id, 'survivals', 1);
        } else if (!p.isImpostor) {
          ctx.addPoints(p.id, 150, '+150 TEAM WIN');
        }
      }
      ctx.emitEvent({ kind: 'reveal', word: `EXPOSED: ${impostor.name.toUpperCase()}!! 🦎` });
    } else {
      ctx.addPoints(impostor.id, 500, '+500 MASTER CHAMELEON!!');
      ctx.recordStat(impostor.id, 'fooledCount', 2);
      ctx.emitEvent({ kind: 'reveal', word: `${impostor.name.toUpperCase()} FOOLED EVERYONE!! 🦎` });
    }
  }

  return {
    onPlayerLeave(pid) {
      const idx = players.findIndex((p) => p.id === pid);
      if (idx !== -1 && players[idx].id !== impostor.id) players.splice(idx, 1);
    },
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (subPhase === 'clue' && act.kind === 'clue') {
        const val = cleanText(act.value, 20);
        if (val) { pl.clues[waveIdx] = val; ctx.emitEvent({ kind: 'pop', playerId: pl.id }); }
      } else if (subPhase === 'vote' && act.kind === 'vote') {
        if (act.value && act.value !== pl.id && players.some((x) => x.id === act.value)) {
          pl.accuseId = act.value;
          ctx.emitEvent({ kind: 'pop', playerId: pl.id });
        }
      }
    },
    tick(dt) {
      timer -= dt;
      if (subPhase === 'clue') {
        const w = waves[waveIdx];
        for (const p of players) {
          if (p.isBot && !p.clues[waveIdx]) {
            p.botAt -= dt;
            if (p.botAt <= 0) p.clues[waveIdx] = botAnswer(p, w);
          }
        }
        if (timer <= 0 || players.every((p) => p.clues[waveIdx])) {
          for (const p of players) if (!p.clues[waveIdx]) p.clues[waveIdx] = botAnswer(p, w);
          subPhase = 'waveReveal';
          timer = 4.2;
          ctx.emitEvent({ kind: 'reveal', word: `CLUE WAVE ${waveIdx + 1} REVEAL!!` });
        }
      } else if (subPhase === 'waveReveal') {
        if (timer <= 0) {
          if (waveIdx === 0) {
            waveIdx = 1;
            subPhase = 'clue';
            timer = 14;
            for (const p of players) p.botAt = 1.1 + Math.random() * 2.2;
          } else {
            subPhase = 'vote';
            timer = 16;
            for (const p of players) p.botAt = 1.6 + Math.random() * 2.6;
            ctx.emitEvent({ kind: 'drumroll', word: 'WHO IS THE CHAMELEON?! 🔍' });
          }
        }
      } else if (subPhase === 'vote') {
        for (const p of players) {
          if (p.isBot && !p.accuseId) {
            p.botAt -= dt;
            if (p.botAt <= 0) {
              const others = players.filter((o) => o.id !== p.id);
              const guessRight = !p.isImpostor && Math.random() < 0.52;
              p.accuseId = guessRight ? impostor.id : (others.length ? pickOne(others).id : null);
            }
          }
        }
        if (timer <= 0 || players.every((p) => p.accuseId || players.length < 2)) {
          tallyAccusations();
          subPhase = 'reveal';
          timer = 5.5;
        }
      } else if (subPhase === 'reveal') {
        if (timer <= 0) ctx.finishNow(caught ? `CAUGHT ${impostor.name.toUpperCase()}!!` : `${impostor.name.toUpperCase()} ESCAPED!!`);
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId);
      const w = waves[waveIdx];
      const amImp = Boolean(me && me.isImpostor);
      return {
        kind: 'impostor-star',
        subPhase,
        waveIdx,
        timer: +Math.max(0, timer).toFixed(1),
        clueType: w.type,
        publicPrompt: subPhase === 'clue' ? '🤫 CHECK YOUR DEVICE FOR YOUR SECRET PROMPT!' : w.real,
        allPrompts: subPhase === 'clue' ? [] : waves.slice(0, waveIdx + 1).map((x) => x.real),
        myPrompt: forPlayerId ? (amImp ? `🦎 YOU ARE THE CHAMELEON!! ${w.fake}` : w.real) : null,
        amImpostor: amImp,
        myClue: me ? me.clues[waveIdx] : '',
        myAccuse: me ? me.accuseId : null,
        impostorId: subPhase === 'reveal' ? impostor.id : null,
        caught: subPhase === 'reveal' ? caught : null,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          submitted: Boolean(p.clues[waveIdx]),
          clues: subPhase === 'clue' ? [] : p.clues.slice(0, waveIdx + 1),
          voted: Boolean(p.accuseId),
          accusedName: subPhase === 'reveal' ? players.find((x) => x.id === p.accuseId)?.name : null,
        })),
      };
    },
    finalize() {
      let winners;
      if (caught) {
        const catchers = players.filter((p) => !p.isImpostor && p.accuseId === impostor.id).map((p) => p.id);
        winners = catchers.length ? catchers : players.filter((p) => !p.isImpostor).map((p) => p.id);
      } else {
        winners = [impostor.id];
      }
      return { winners, headline: caught ? `${impostor.name} WAS EXPOSED!!` : `${impostor.name} WAS THE CHAMELEON!!` };
    },
  };
}

// 4. STUDIO PITCH TANK!! (Patently Stupid — 4-color mini-canvas doodle + stamps/undo + slogan + invest 300 BONK BUCKS)
function createPitchTank(ctx) {
  const crisis = pickOne(BANK.PITCH_TANK_CRISES);
  const colors = ['#FF5A26', '#FFE033', '#1DE9E9', '#FF2E88'];
  const allowedStrokeColors = new Set([...colors, '#FFF6E5']);

  function sanitizeStrokes(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const s of raw.slice(0, 24)) {
      if (!s || typeof s !== 'object' || !Array.isArray(s.pts)) continue;
      const color = allowedStrokeColors.has(s.color) ? s.color : '#FFE033';
      const pts = [];
      for (const pt of s.pts.slice(0, 40)) {
        if (!Array.isArray(pt) || pt.length < 2) continue;
        const x = Number(pt[0]);
        const y = Number(pt[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        pts.push([
          Math.round(Math.max(0, Math.min(1, x)) * 1000) / 1000,
          Math.round(Math.max(0, Math.min(1, y)) * 1000) / 1000,
        ]);
      }
      if (pts.length >= 2) out.push({ color, pts });
    }
    return out;
  }

  let botDoodleSeq = 0;
  function makeBotDoodle() {
    const variant = botDoodleSeq++ % 4;
    const c1 = colors[variant % colors.length];
    const c2 = colors[(variant + 2) % colors.length];
    if (variant === 0) {
      // Rocket Ship
      return [
        { color: c1, pts: [[0.5, 0.14], [0.64, 0.42], [0.64, 0.74], [0.36, 0.74], [0.36, 0.42], [0.5, 0.14]] },
        { color: c2, pts: [[0.36, 0.62], [0.22, 0.82], [0.36, 0.74]] },
        { color: c2, pts: [[0.64, 0.62], [0.78, 0.82], [0.64, 0.74]] },
        { color: '#FFE033', pts: [[0.42, 0.76], [0.5, 0.92], [0.58, 0.76]] },
        { color: '#FFF6E5', pts: [[0.45, 0.45], [0.55, 0.45], [0.55, 0.55], [0.45, 0.55], [0.45, 0.45]] },
      ];
    }
    if (variant === 1) {
      // Laser Shark-Bot
      return [
        { color: c1, pts: [[0.18, 0.58], [0.45, 0.34], [0.78, 0.46], [0.66, 0.68], [0.28, 0.66], [0.18, 0.58]] },
        { color: c2, pts: [[0.46, 0.34], [0.54, 0.16], [0.62, 0.38]] },
        { color: '#FF2E88', pts: [[0.78, 0.46], [0.94, 0.34], [0.84, 0.52], [0.95, 0.60]] },
        { color: '#FFF6E5', pts: [[0.64, 0.48], [0.70, 0.48]] },
      ];
    }
    if (variant === 2) {
      // Turbo Toaster-Car
      return [
        { color: c1, pts: [[0.24, 0.38], [0.76, 0.38], [0.76, 0.70], [0.24, 0.70], [0.24, 0.38]] },
        { color: '#FFE033', pts: [[0.38, 0.38], [0.38, 0.20], [0.62, 0.20], [0.62, 0.38]] },
        { color: c2, pts: [[0.32, 0.72], [0.38, 0.84], [0.26, 0.84], [0.32, 0.72]] },
        { color: c2, pts: [[0.68, 0.72], [0.74, 0.84], [0.62, 0.84], [0.68, 0.72]] },
        { color: '#FFF6E5', pts: [[0.12, 0.50], [0.22, 0.50]] },
      ];
    }
    // Crowned Duck-Bot
    return [
      { color: c1, pts: [[0.3, 0.34], [0.7, 0.34], [0.7, 0.74], [0.3, 0.74], [0.3, 0.34]] },
      { color: '#FFE033', pts: [[0.34, 0.32], [0.38, 0.16], [0.5, 0.26], [0.62, 0.16], [0.66, 0.32]] },
      { color: '#FFF6E5', pts: [[0.39, 0.48], [0.46, 0.48]] },
      { color: '#FFF6E5', pts: [[0.54, 0.48], [0.61, 0.48]] },
      { color: c2, pts: [[0.42, 0.62], [0.5, 0.68], [0.58, 0.62]] },
    ];
  }

  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    inventionName: '', slogan: '', strokes: [],
    submitted: false, bucksLeft: 300, funding: 0,
    botAt: 1.8 + Math.random() * 2.8,
  }));
  let subPhase = 'create'; // create -> invest -> reveal
  let timer = 26;

  function finalizeFunding() {
    for (const p of players) {
      if (p.funding > 0) {
        ctx.addPoints(p.id, p.funding, `+$${p.funding} FUNDED!!`);
        ctx.recordStat(p.id, 'comedyVotes', Math.round(p.funding / 100));
      }
    }
    const top = [...players].sort((a, b) => b.funding - a.funding)[0];
    if (top && top.funding > 0) ctx.addPoints(top.id, 150, '+150 INFOMERCIAL DEAL!');
    ctx.emitEvent({ kind: 'reveal', word: 'FUNDING LOCKED!! 💰' });
  }

  return {
    onPlayerLeave(pid) {
      const idx = players.findIndex((p) => p.id === pid);
      if (idx !== -1) players.splice(idx, 1);
    },
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (subPhase === 'create' && act.kind === 'pitch') {
        pl.inventionName = cleanText(act.name, 28) || pickOne(crisis.botPitches).name;
        pl.slogan = cleanText(act.slogan, 56) || pickOne(crisis.botPitches).slogan;
        pl.strokes = sanitizeStrokes(act.strokes);
        pl.submitted = true;
        ctx.emitEvent({ kind: 'pop', playerId: pl.id });
      } else if (subPhase === 'invest' && act.kind === 'invest') {
        const target = players.find((x) => x.id === act.targetId && x.id !== pl.id);
        if (target && pl.bucksLeft >= 100) {
          pl.bucksLeft -= 100;
          target.funding += 100;
          ctx.emitEvent({ kind: 'pop', playerId: pl.id, word: '+100 BONK BUCKS! 💰' });
        }
      }
    },
    tick(dt) {
      timer -= dt;
      if (subPhase === 'create') {
        for (const p of players) {
          if (p.isBot && !p.submitted) {
            p.botAt -= dt;
            if (p.botAt <= 0) {
              const bp = pickOne(crisis.botPitches);
              p.inventionName = bp.name;
              p.slogan = bp.slogan;
              p.strokes = makeBotDoodle();
              p.submitted = true;
            }
          }
        }
        if (timer <= 0 || players.every((p) => p.submitted)) {
          for (const p of players) {
            if (!p.submitted) {
              const bp = pickOne(crisis.botPitches);
              p.inventionName = p.inventionName || bp.name;
              p.slogan = p.slogan || bp.slogan;
              if (!p.strokes.length) p.strokes = makeBotDoodle();
              p.submitted = true;
            }
            p.botAt = 1.2 + Math.random() * 2.2;
          }
          subPhase = 'invest';
          timer = 18;
          ctx.emitEvent({ kind: 'drumroll', word: 'INVEST 300 BONK BUCKS!! 💰' });
        }
      } else if (subPhase === 'invest') {
        for (const p of players) {
          if (p.isBot && p.bucksLeft >= 100) {
            p.botAt -= dt;
            if (p.botAt <= 0) {
              p.botAt = 1.0 + Math.random() * 1.4;
              const others = players.filter((o) => o.id !== p.id);
              if (others.length) {
                pickOne(others).funding += 100;
                p.bucksLeft -= 100;
              } else {
                p.bucksLeft = 0;
              }
            }
          }
        }
        if (timer <= 0 || players.every((p) => p.bucksLeft < 100)) {
          finalizeFunding();
          subPhase = 'reveal';
          timer = 6.2;
        }
      } else if (subPhase === 'reveal') {
        if (timer <= 0) ctx.finishNow('PITCH TANK FUNDED!!');
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId);
      return {
        kind: 'pitch-tank',
        subPhase,
        timer: +Math.max(0, timer).toFixed(1),
        crisis,
        mySubmitted: Boolean(me && me.submitted),
        myBucksLeft: me ? me.bucksLeft : 0,
        pitches: subPhase === 'create' ? [] : players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          inventionName: p.inventionName, slogan: p.slogan, strokes: p.strokes,
          funding: p.funding, isMine: p.id === forPlayerId,
        })),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, submitted: p.submitted, bucksLeft: p.bucksLeft, funding: p.funding,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.funding - a.funding);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `${ranked[0]?.inventionName || 'INVENTION'} GOT FUNDED!!` };
    },
  };
}

// 5. SPLIT THE STUDIO!! (Act 1 Herd Bonk + Act 2 Split 50/50 Dilemma)
function createMajorityMeltdown(ctx) {
  const herdQ = pickOne(BANK.HERD_QUESTIONS);
  const dilemmaChoices = [...BANK.SPLIT_DILEMMAS].sort(() => Math.random() - 0.5).slice(0, 3);
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    herdPick: -1, splitPick: -1, roundPts: 0, botAt: 1.0 + Math.random() * 2.2,
  }));
  const splitter = pickOne(players);
  let act = 1; // 1 = Herd Bonk, 2 = Split the Studio
  let subPhase = 'vote'; // vote | reveal | pickDilemma
  let chosenDilemma = dilemmaChoices[0];
  let timer = 13;

  function scoreHerd() {
    const counts = [0, 0, 0, 0];
    for (const p of players) if (p.herdPick >= 0) counts[p.herdPick]++;
    const maxC = Math.max(...counts);
    for (const p of players) {
      if (p.herdPick >= 0 && counts[p.herdPick] === maxC && maxC >= 2) {
        p.roundPts += 220;
        ctx.addPoints(p.id, 220, '+220 HERD MATCH!');
      } else {
        ctx.recordStat(p.id, 'disasters', 1);
      }
    }
    ctx.emitEvent({ kind: 'reveal', word: 'HERD REVEAL!!' });
  }

  function scoreSplit() {
    let left = 0;
    let right = 0;
    for (const p of players) {
      if (p.splitPick === 0) left++;
      else if (p.splitPick === 1) right++;
    }
    const totalVoters = left + right;
    const isUnanimous = totalVoters >= 2 && (left === 0 || right === 0);
    const diff = Math.abs(left - right);

    if (isUnanimous) {
      // Couch united to SABOTAGE the Splitter!
      for (const p of players) {
        if (p.id !== splitter.id && p.splitPick >= 0) {
          p.roundPts += 220;
          ctx.addPoints(p.id, 220, '+220 UNANIMOUS SABOTAGE!!');
        }
      }
      ctx.recordStat(splitter.id, 'disasters', 1);
      ctx.emitEvent({ kind: 'bonk', word: `💥 UNANIMOUS SABOTAGE!! (${left}-${right})` });
      return;
    }

    const splitBonus = diff === 0 ? 450 : diff === 1 ? 300 : 120;
    splitter.roundPts += splitBonus;
    ctx.addPoints(splitter.id, splitBonus, diff <= 1 ? `+${splitBonus} 50/50 CHAOS!!` : `+${splitBonus} SPLIT`);
    const minoritySide = left < right ? 0 : right < left ? 1 : -1;
    for (const p of players) {
      if (p.id !== splitter.id && p.splitPick >= 0) {
        const isRebel = minoritySide !== -1 && p.splitPick === minoritySide;
        const pts = isRebel ? 250 : 110;
        p.roundPts += pts;
        ctx.addPoints(p.id, pts, isRebel ? '+250 REBEL BONUS!! 🔥' : '+110 VOTED');
      }
    }
    ctx.emitEvent({ kind: 'reveal', word: diff === 0 ? `⚡ PERFECT 50/50 SPLIT (${left}-${right})!!` : `SPLIT: ${left} vs ${right}!!` });
  }

  return {
    onAction(pid, a) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act === 1 && subPhase === 'vote' && a.kind === 'vote') {
        const idx = Number(a.value);
        if (idx >= 0 && idx < 4) { pl.herdPick = idx; ctx.emitEvent({ kind: 'pop', playerId: pl.id }); }
      } else if (act === 2 && subPhase === 'pickDilemma' && pid === splitter.id && a.kind === 'vote') {
        const idx = Number(a.value);
        if (dilemmaChoices[idx]) {
          chosenDilemma = dilemmaChoices[idx];
          subPhase = 'vote';
          timer = 13;
          for (const p of players) p.botAt = 1.0 + Math.random() * 2.2;
          ctx.emitEvent({ kind: 'drumroll', word: 'DIVIDE THE STUDIO!! ⚡' });
        }
      } else if (act === 2 && subPhase === 'vote' && a.kind === 'vote') {
        const idx = Number(a.value);
        if (idx === 0 || idx === 1) { pl.splitPick = idx; ctx.emitEvent({ kind: 'pop', playerId: pl.id }); }
      }
    },
    tick(dt) {
      timer -= dt;
      if (act === 1 && subPhase === 'vote') {
        for (const p of players) {
          if (p.isBot && p.herdPick < 0) {
            p.botAt -= dt;
            if (p.botAt <= 0) p.herdPick = Math.random() < 0.55 ? 0 : Math.floor(Math.random() * 4);
          }
        }
        if (timer <= 0 || players.every((p) => p.herdPick >= 0)) {
          for (const p of players) if (p.herdPick < 0) p.herdPick = 0;
          scoreHerd();
          subPhase = 'reveal';
          timer = 4.2;
        }
      } else if (act === 1 && subPhase === 'reveal') {
        if (timer <= 0) {
          act = 2;
          subPhase = 'pickDilemma';
          timer = 8;
        }
      } else if (act === 2 && subPhase === 'pickDilemma') {
        if ((splitter.isBot && timer < 6.4) || timer <= 0) {
          chosenDilemma = pickOne(dilemmaChoices);
          subPhase = 'vote';
          timer = 13;
          for (const p of players) p.botAt = 1.0 + Math.random() * 2.2;
          ctx.emitEvent({ kind: 'drumroll', word: 'DIVIDE THE STUDIO!! ⚡' });
        }
      } else if (act === 2 && subPhase === 'vote') {
        for (const p of players) {
          if (p.isBot && p.splitPick < 0) {
            p.botAt -= dt;
            if (p.botAt <= 0) p.splitPick = Math.random() < 0.5 ? 0 : 1;
          }
        }
        if (timer <= 0 || players.every((p) => p.splitPick >= 0)) {
          for (const p of players) if (p.splitPick < 0) p.splitPick = Math.random() < 0.5 ? 0 : 1;
          scoreSplit();
          subPhase = 'reveal';
          timer = 5.0;
        }
      } else if (act === 2 && subPhase === 'reveal') {
        if (timer <= 0) ctx.finishNow('STUDIO OFFICIALLY DIVIDED!!');
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId);
      return {
        kind: 'majority-meltdown',
        act,
        subPhase,
        timer: +Math.max(0, timer).toFixed(1),
        herdQ,
        splitterId: splitter.id,
        splitterName: splitter.name,
        dilemmaChoices: act === 2 && subPhase === 'pickDilemma' ? dilemmaChoices : [],
        chosenDilemma,
        myPick: act === 1 ? (me ? me.herdPick : -1) : (me ? me.splitPick : -1),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          herdPick: subPhase === 'reveal' && act === 1 ? p.herdPick : -1,
          splitPick: subPhase === 'reveal' && act === 2 ? p.splitPick : -1,
          voted: act === 1 ? p.herdPick >= 0 : p.splitPick >= 0,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.roundPts - a.roundPts);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `${ranked[0]?.name || 'STAR'} READ THE ROOM!!` };
    },
  };
}

module.exports = {
  'fake-news': createFakeNews,
  'caption-chaos': createCaptionChaos,
  'impostor-star': createImpostorStar,
  'pitch-tank': createPitchTank,
  'majority-meltdown': createMajorityMeltdown,
};
