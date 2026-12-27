'use strict';

/**
 * LATE NIGHT BONK!! — 5 You Don't Know Jack-Inspired Twisted Trivia & Sabotage Games
 * 6. ydk-bonk      (Classic YDKJ + BONK SCREW 🔩 sabotage!)
 * 7. dis-or-dat    (DisOrDat lightning 7-item sorter)
 * 8. gibberish-tv  (Gibberish Broadcast phonetic decoder + fuzzy matching + 4-choice panic + Screw)
 * 9. auction-doom  (Auction of Doom live bidding + Spotlight Dare + rival side bets)
 * 10. bonk-attack  (BONK ATTACK!! High-voltage episode grand finale)
 */

const BANK = require('../partyContentBank');

const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

function fuzzyMatchPhrase(guess, answer) {
  const norm = (s) => String(s || '').slice(0, 120).toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const g = norm(guess);
  const a = norm(answer);
  if (!g || g.length > 80) return false;
  if (g === a) return true;
  if (Math.abs(g.length - a.length) <= Math.max(4, Math.floor(a.length * 0.45))) {
    if (levenshtein(g, a) <= Math.max(2, Math.floor(a.length * 0.2))) return true;
  }
  const aWords = a.split(' ');
  const gWords = g.split(' ');
  if (gWords.length > Math.max(8, aWords.length * 2 + 2)) return false;
  let matched = 0;
  for (const aw of aWords) {
    if (gWords.some((gw) => gw === aw || (Math.abs(gw.length - aw.length) <= 1 && levenshtein(gw, aw) <= 1))) matched++;
  }
  return aWords.length >= 2 && matched / aWords.length >= 0.78;
}

// 6. YOU DON'T KNOW BONK!! (3 twisted trivia questions + BONK SCREW 🔩!)
function createYdkBonk(ctx) {
  const qs = [...BANK.YDK_BONK_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 3);
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    ref: p,
    pick: -1, roundPts: 0, correctCount: 0,
    screwedBy: null, screwTimer: 0,
    botAt: 1.8 + Math.random() * 4.5,
  }));
  let qIdx = 0;
  let subPhase = 'question'; // question | reveal
  let timer = 13;

  function fireScrew(attacker, target) {
    if (!attacker || !target || attacker.id === target.id) return;
    if (attacker.ref.screwsLeft <= 0 || target.pick >= 0 || target.screwedBy) return;
    attacker.ref.screwsLeft -= 1;
    target.screwedBy = attacker.id;
    target.screwTimer = 4.2;
    ctx.emitEvent({
      kind: 'screw',
      attackerId: attacker.id,
      attackerName: attacker.name,
      targetId: target.id,
      targetName: target.name,
      word: `🔩 ${target.name.toUpperCase()} GOT SCREWED!!`,
    });
  }

  function resolveAnswer(p, optIdx) {
    if (p.pick >= 0) return;
    p.pick = optIdx;
    const q = qs[qIdx];
    const correct = optIdx === q.ans;
    const mult = qIdx === qs.length - 1 ? 2 : 1;
    const pot = Math.max(100, Math.round(100 + (timer / 13) * 300)) * mult;
    if (correct) {
      p.correctCount++;
      p.roundPts += pot;
      ctx.addPoints(p.id, pot, mult === 2 ? `+${pot} 2× JACKPOT!!` : `+${pot} RIGHT!`);
      ctx.emitEvent({ kind: 'buzzer', playerId: p.id });
      if (p.screwedBy) {
        const atk = players.find((x) => x.id === p.screwedBy);
        if (atk) {
          atk.roundPts -= 200;
          p.roundPts += 150;
          ctx.addPoints(atk.id, -200, '-200 COUNTER-BONKED!');
          ctx.addPoints(p.id, 150, '+150 SURVIVED SCREW!');
          ctx.emitEvent({ kind: 'bonk', word: 'COUNTER-BONKED!! 🔩' });
        }
      }
    } else {
      p.roundPts -= 100 * mult;
      ctx.addPoints(p.id, -100 * mult, `-${100 * mult} WRONG`);
      ctx.recordStat(p.id, 'disasters', 1);
      ctx.emitEvent({ kind: 'wrong', playerId: p.id });
      if (p.screwedBy) {
        const atk = players.find((x) => x.id === p.screwedBy);
        if (atk) {
          atk.roundPts += 250;
          ctx.addPoints(atk.id, 250, '+250 SCREW BONUS!');
          ctx.recordStat(atk.id, 'screwsLanded', 1);
        }
      }
    }
  }

  function resetQuestion() {
    subPhase = 'question';
    timer = 13;
    for (const p of players) {
      p.pick = -1;
      p.screwedBy = null;
      p.screwTimer = 0;
      p.botAt = 2.0 + Math.random() * 4.8;
    }
    if (qIdx === qs.length - 1) {
      ctx.emitEvent({ kind: 'drumroll', word: '🔥 FINAL QUESTION — 2× DOUBLE JACKPOT!!' });
    }
  }

  return {
    onAction(pid, act) {
      if (subPhase !== 'question') return;
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'answer') {
        const idx = Number(act.value);
        if (idx >= 0 && idx < 4) resolveAnswer(pl, idx);
      } else if (act.kind === 'screw') {
        const target = players.find((x) => x.id === act.targetId && x.id !== pl.id && x.pick < 0 && !x.screwedBy);
        if (target) fireScrew(pl, target);
      }
    },
    tick(dt) {
      timer -= dt;
      if (subPhase === 'question') {
        const q = qs[qIdx];
        for (const p of players) {
          if (p.screwedBy && p.pick < 0) {
            p.screwTimer -= dt;
            if (p.screwTimer <= 0) {
              resolveAnswer(p, (q.ans + 1) % 4);
            }
          }
          if (p.isBot && p.pick < 0) {
            p.botAt -= dt;
            if (p.botAt <= 0 || (p.screwedBy && p.screwTimer < 2.2)) {
              const hit = Math.random() < (p.screwedBy ? 0.42 : 0.62);
              resolveAnswer(p, hit ? q.ans : (q.ans + 1 + Math.floor(Math.random() * 3)) % 4);
              if (p.ref.screwsLeft > 0 && Math.random() < 0.22) {
                const open = players.filter((o) => o.id !== p.id && o.pick < 0 && !o.screwedBy);
                if (open.length) fireScrew(p, pickOne(open));
              }
            }
          }
        }
        if (timer <= 0 || players.every((p) => p.pick >= 0)) {
          for (const p of players) if (p.pick < 0) resolveAnswer(p, (q.ans + 1) % 4);
          subPhase = 'reveal';
          timer = 4.2;
          ctx.emitEvent({ kind: 'reveal', word: q.opts[q.ans] });
        }
      } else {
        if (timer <= 0) {
          if (qIdx < qs.length - 1) {
            qIdx++;
            resetQuestion();
          } else {
            ctx.finishNow('YOU DON’T KNOW BONK COMPLETE!!');
          }
        }
      }
    },
    getSnapshot(forPlayerId) {
      const q = qs[qIdx];
      const me = players.find((p) => p.id === forPlayerId);
      const isDouble = qIdx === qs.length - 1;
      const pot = Math.max(100, Math.round(100 + (Math.max(0, timer) / 13) * 300)) * (isDouble ? 2 : 1);
      return {
        kind: 'ydk-bonk',
        qIdx,
        totalQ: qs.length,
        isDouble,
        subPhase,
        timer: +Math.max(0, timer).toFixed(1),
        pot,
        category: q.cat,
        question: q.q,
        opts: q.opts,
        correctIdx: subPhase === 'reveal' ? q.ans : -1,
        quip: subPhase === 'reveal' ? q.quip : '',
        myPick: me ? me.pick : -1,
        myScrewsLeft: me ? me.ref.screwsLeft : 0,
        myScrewed: Boolean(me && me.screwedBy && me.pick < 0),
        myScrewTimer: me ? +Math.max(0, me.screwTimer).toFixed(1) : 0,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          answered: p.pick >= 0,
          correct: subPhase === 'reveal' ? p.pick === q.ans : null,
          screwed: Boolean(p.screwedBy && p.pick < 0),
          screwsLeft: p.ref.screwsLeft,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.roundPts - a.roundPts);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `${ranked[0]?.name || 'STAR'} KNOWS BONK!!` };
    },
  };
}

// 7. DIS OR DAT: CH 88!! (Synchronized Shared-Stage Speed Race + BONK SCREW Button-Flip + Item #7 2× Finale!)
function createDisOrDat(ctx) {
  const pair = pickOne(BANK.DIS_OR_DAT_PAIRS);
  const totalItems = pair.items.length;
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot, ref: p,
    correct: 0, streak: 0, pts: 0,
    answeredItem: -1, lastRight: null,
    flippedTurns: 0,
    botAt: 0.9 + Math.random() * 1.4,
  }));

  let sharedIdx = 0;
  let itemTimer = 3.8;
  let correctThisItem = 0;

  function itemDurationFor(idx) {
    if (idx >= totalItems - 1) return 3.6; // Final 2x item gets dramatic beat
    return idx >= 4 ? 2.6 : 3.5;
  }

  function advanceSharedItem() {
    sharedIdx += 1;
    if (sharedIdx >= totalItems) {
      ctx.finishNow('DIS OR DAT COMPLETE!!');
      return;
    }
    itemTimer = itemDurationFor(sharedIdx);
    correctThisItem = 0;
    for (const p of players) {
      p.answeredItem = -1;
      p.lastRight = null;
      p.botAt = 0.75 + Math.random() * 1.45;
    }
    if (sharedIdx === totalItems - 1) {
      ctx.emitEvent({ kind: 'drumroll', word: '🔥 FINAL ITEM — 2× DOUBLE POINTS!!' });
    } else if (sharedIdx === 4) {
      ctx.emitEvent({ kind: 'pop', word: '⚡ SPEED UP!!' });
    }
  }

  function sortShared(pl, side) {
    if (pl.answeredItem === sharedIdx || sharedIdx >= totalItems) return;
    pl.answeredItem = sharedIdx;
    const item = pair.items[sharedIdx];
    const mult = sharedIdx === totalItems - 1 ? 2 : 1;
    if (side === item.side) {
      pl.correct++;
      pl.streak++;
      pl.lastRight = true;
      correctThisItem += 1;
      const speedBonus = correctThisItem === 1 ? 60 : correctThisItem === 2 ? 30 : 0;
      const gain = (65 + speedBonus + Math.min(60, (pl.streak - 1) * 15)) * mult;
      pl.pts += gain;
      ctx.addPoints(pl.id, gain, speedBonus === 60 ? `+${gain} 1ST!! ⚡` : `+${gain}`);
      ctx.recordStat(pl.id, 'fastHits', speedBonus === 60 ? 1 : 0);
      ctx.emitEvent({ kind: 'pop', playerId: pl.id, word: speedBonus === 60 ? `⚡ 1ST: ${pl.name.slice(0, 7)}!` : '' });
    } else {
      pl.streak = 0;
      pl.lastRight = false;
      pl.pts = Math.max(0, pl.pts - 35);
      ctx.addPoints(pl.id, -35, '-35 OOPS');
      ctx.emitEvent({ kind: 'wrong', playerId: pl.id });
    }
    if (pl.flippedTurns > 0) pl.flippedTurns -= 1;
  }

  return {
    onPlayerLeave(pid) {
      const idx = players.findIndex((p) => p.id === pid);
      if (idx !== -1) players.splice(idx, 1);
    },
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (act.kind === 'sort') {
        const s = Number(act.side);
        if (s === 0 || s === 1) sortShared(pl, s);
      } else if (act.kind === 'screw' && pl.ref && pl.ref.screwsLeft > 0) {
        const target = players.find((x) => x.id === act.targetId && x.id !== pl.id && x.flippedTurns <= 0);
        if (target) {
          pl.ref.screwsLeft -= 1;
          target.flippedTurns = 2;
          ctx.recordStat(pl.id, 'screwsLanded', 1);
          ctx.emitEvent({ kind: 'screw', targetId: target.id, word: `🔩 ${target.name.toUpperCase()} BUTTONS FLIPPED!!` });
        }
      }
    },
    tick(dt) {
      if (sharedIdx >= totalItems) return;
      itemTimer -= dt;
      for (const p of players) {
        if (!p.isBot || p.answeredItem === sharedIdx) continue;
        p.botAt -= dt;
        if (p.botAt <= 0) {
          const item = pair.items[sharedIdx];
          const acc = p.flippedTurns > 0 ? 0.45 : 0.72;
          sortShared(p, Math.random() < acc ? item.side : 1 - item.side);
        }
      }
      if (itemTimer <= 0 || (players.length > 0 && players.every((p) => p.answeredItem === sharedIdx))) {
        advanceSharedItem();
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId);
      const curItem = pair.items[Math.min(totalItems - 1, sharedIdx)];
      return {
        kind: 'dis-or-dat',
        leftLabel: pair.left,
        rightLabel: pair.right,
        total: totalItems,
        sharedIdx,
        isDouble: sharedIdx === totalItems - 1,
        timer: +Math.max(0, itemTimer).toFixed(1),
        currentItem: sharedIdx < totalItems ? curItem.text : 'ALL 7 SORTED!! 🎉',
        myIdx: sharedIdx,
        myAnswered: Boolean(me && me.answeredItem === sharedIdx),
        myDone: Boolean(sharedIdx >= totalItems),
        myStreak: me ? me.streak : 0,
        myFlipped: Boolean(me && me.flippedTurns > 0),
        myScrewsLeft: me && me.ref ? me.ref.screwsLeft : 0,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          idx: p.answeredItem === sharedIdx ? sharedIdx + 1 : sharedIdx,
          answered: p.answeredItem === sharedIdx,
          correct: p.correct, pts: p.pts, done: sharedIdx >= totalItems,
          flipped: p.flippedTurns > 0,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.pts - a.pts);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `${ranked[0]?.name || 'STAR'} SORTED ${ranked[0]?.correct}/${totalItems}!!` };
    },
  };
}

// 8. GIBBERISH BROADCAST!! (2 Brisk Broadcasts + REAL Text-Scrambling BONK SCREW + Counter-Bonk!)
function scrambleGibberish(text) {
  return String(text || '')
    .split(' ')
    .map((w) => (w.length > 2 ? w.split('').reverse().join('') : w))
    .reverse()
    .join(' ✦ ');
}

function createGibberishTv(ctx) {
  const pool = [...BANK.GIBBERISH_PUZZLES].sort(() => Math.random() - 0.5);
  const rounds = pool.slice(0, 2);
  let rIdx = 0;
  let puzzle = rounds[0];
  let panicChoices = [puzzle.ans, ...puzzle.decoys].sort(() => Math.random() - 0.5);
  const ROUND_DUR = 18;
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot, ref: p,
    solved: false, lockedOut: false, pts: 0,
    screwedBy: null, screwTimer: 0,
    botAt: 5.5 + Math.random() * 7.5,
  }));
  let elapsed = 0;

  function startBroadcast(nextIdx) {
    rIdx = nextIdx;
    puzzle = rounds[rIdx];
    panicChoices = [puzzle.ans, ...puzzle.decoys].sort(() => Math.random() - 0.5);
    elapsed = 0;
    for (const p of players) {
      p.solved = false;
      p.lockedOut = false;
      p.screwedBy = null;
      p.screwTimer = 0;
      p.botAt = 5.5 + Math.random() * 7.5;
    }
    ctx.emitEvent({ kind: 'drumroll', word: '🔥 BROADCAST #2 — 2× DOUBLE POT!!' });
  }

  return {
    onPlayerLeave(pid) {
      const idx = players.findIndex((p) => p.id === pid);
      if (idx !== -1) players.splice(idx, 1);
    },
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || pl.solved || pl.lockedOut) return;
      const mult = rIdx === 1 ? 2 : 1;
      const inPanic = elapsed >= 12.5;
      const pot = (inPanic ? 150 : Math.max(150, Math.round(420 - elapsed * 18))) * mult;
      if (act.kind === 'guess') {
        if (fuzzyMatchPhrase(act.value, puzzle.ans)) {
          pl.solved = true;
          pl.pts += pot;
          ctx.addPoints(pl.id, pot, `+${pot} DECODED!!`);
          if (pl.screwTimer > 0 && pl.screwedBy) {
            const atk = players.find((x) => x.id === pl.screwedBy);
            pl.pts += 150;
            ctx.addPoints(pl.id, 150, '+150 COUNTER-BONK!!');
            if (atk) {
              atk.pts = Math.max(0, atk.pts - 150);
              ctx.addPoints(atk.id, -150, '-150 SCREW BACKFIRED!');
            }
            ctx.emitEvent({ kind: 'bonk', playerId: pl.id, word: `🔩 ${pl.name.toUpperCase()} DECODED THROUGH GLITCH!!` });
          } else {
            ctx.emitEvent({ kind: 'buzzer', playerId: pl.id, word: `${pl.name.toUpperCase()} GOT IT!!` });
          }
          pl.screwTimer = 0;
          pl.screwedBy = null;
        } else {
          ctx.emitEvent({ kind: 'wrong', playerId: pl.id, word: 'NOT QUITE!' });
        }
      } else if (act.kind === 'panicPick' && inPanic) {
        if (panicChoices[Number(act.value)] === puzzle.ans) {
          pl.solved = true;
          pl.pts += 140 * mult;
          ctx.addPoints(pl.id, 140 * mult, `+${140 * mult} PANIC SAVE!`);
          ctx.emitEvent({ kind: 'buzzer', playerId: pl.id });
        } else {
          pl.lockedOut = true;
          pl.pts -= 80;
          ctx.addPoints(pl.id, -80, '-80 WRONG');
          ctx.emitEvent({ kind: 'wrong', playerId: pl.id });
        }
      } else if (act.kind === 'screw' && pl.ref && pl.ref.screwsLeft > 0) {
        const target = players.find((x) => x.id === act.targetId && x.id !== pl.id && !x.solved && !x.lockedOut && x.screwTimer <= 0);
        if (target) {
          pl.ref.screwsLeft -= 1;
          target.screwedBy = pl.id;
          target.screwTimer = 5.0;
          ctx.recordStat(pl.id, 'screwsLanded', 1);
          ctx.emitEvent({ kind: 'screw', targetId: target.id, word: `🔩 ${target.name.toUpperCase()} SCRAMBLED (5s)!!` });
        }
      }
    },
    tick(dt) {
      elapsed += dt;
      for (const p of players) {
        if (p.screwTimer > 0) {
          p.screwTimer = Math.max(0, p.screwTimer - dt);
          if (p.screwTimer === 0 && p.screwedBy && !p.solved) {
            const atk = players.find((x) => x.id === p.screwedBy);
            if (atk) {
              atk.pts += 180;
              ctx.addPoints(atk.id, 180, '+180 GLITCH STALLED!');
            }
            p.screwedBy = null;
          }
        }
        if (p.isBot && !p.solved && !p.lockedOut && elapsed >= p.botAt) {
          const solveChance = p.screwTimer > 0 ? 0.35 : 0.72;
          if (Math.random() < solveChance) {
            p.solved = true;
            const mult = rIdx === 1 ? 2 : 1;
            const pot = Math.max(150, Math.round(420 - elapsed * 18)) * mult;
            p.pts += pot;
            ctx.addPoints(p.id, pot, `+${pot} DECODED`);
          } else {
            p.lockedOut = true;
          }
        }
      }
      if (elapsed >= ROUND_DUR || (players.length > 0 && players.every((p) => p.solved || p.lockedOut))) {
        if (rIdx + 1 < rounds.length) {
          startBroadcast(rIdx + 1);
        } else {
          ctx.finishNow(`IT WAS "${puzzle.ans.toUpperCase()}"!!`);
        }
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId);
      const mult = rIdx === 1 ? 2 : 1;
      const inPanic = elapsed >= 12.5;
      const hintLevel = elapsed >= 9.0 ? 2 : elapsed >= 4.5 ? 1 : 0;
      const pot = (inPanic ? 150 : Math.max(150, Math.round(420 - elapsed * 18))) * mult;
      const amScrewed = Boolean(me && me.screwTimer > 0);
      return {
        kind: 'gibberish-tv',
        roundIdx: rIdx,
        totalRounds: rounds.length,
        isDouble: rIdx === 1,
        gibberish: amScrewed ? scrambleGibberish(puzzle.gib) : puzzle.gib,
        clue: puzzle.clue,
        hints: puzzle.hints.slice(0, hintLevel),
        inPanic,
        panicChoices: inPanic ? panicChoices : [],
        pot,
        timer: +Math.max(0, ROUND_DUR - elapsed).toFixed(1),
        mySolved: Boolean(me && me.solved),
        myLockedOut: Boolean(me && me.lockedOut && !me.solved),
        myScrewed: amScrewed,
        myScrewTimer: amScrewed ? +me.screwTimer.toFixed(1) : 0,
        myScrewsLeft: me && me.ref ? me.ref.screwsLeft : 0,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, solved: p.solved, lockedOut: Boolean(p.lockedOut), pts: p.pts,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.pts - a.pts);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `DECODED: "${puzzle.ans.toUpperCase()}"!!` };
    },
  };
}

// 9. AUCTION OF DOOM!! (3 mystery crates — live English bidding + 10s Spotlight Dare + side bets!)
function createAuctionDoom(ctx) {
  const crates = [...BANK.AUCTION_CRATES].sort(() => Math.random() - 0.5).slice(0, 3);
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot, ref: p,
    roundPts: 0, sideBet: null, botAt: 1.0 + Math.random() * 2.0,
  }));
  let cIdx = 0;
  let subPhase = 'bid'; // bid -> dare -> reveal
  let timer = 10;
  let highBid = 50;
  let highBidder = null;
  let bidExtensions = 0;
  let darePick = -1;
  let darePassed = false;

  function startCrate() {
    subPhase = 'bid';
    timer = 10;
    highBid = 50;
    highBidder = null;
    bidExtensions = 0;
    darePick = -1;
    darePassed = false;
    for (const p of players) { p.sideBet = null; p.botAt = 1.2 + Math.random() * 2.6; }
  }

  function resolveDare(optIdx) {
    const cr = crates[cIdx];
    const isFinal = cIdx === crates.length - 1;
    darePick = optIdx;
    darePassed = optIdx === cr.ans;
    if (highBidder) {
      if (darePassed) {
        const gain = Math.round((cr.reward + highBid) * (isFinal ? 1.5 : 1));
        highBidder.roundPts += gain;
        ctx.addPoints(highBidder.id, gain, isFinal ? `+${gain} 1.5× FINAL CRATE!!` : `+${gain} DARE WON!!`);
        ctx.emitEvent({ kind: 'cheer', word: `${highBidder.name.toUpperCase()} NAILED IT!!` });
      } else {
        highBidder.roundPts -= highBid;
        ctx.addPoints(highBidder.id, -highBid, `-${highBid} DOOMED!`);
        ctx.recordStat(highBidder.id, 'disasters', 1);
        ctx.emitEvent({ kind: 'wrong', word: 'AUCTION DOOM!! 💥' });
      }
      for (const p of players) {
        if (p.id === highBidder.id || !p.sideBet) continue;
        const wonBet = (p.sideBet === 'pass' && darePassed) || (p.sideBet === 'fail' && !darePassed);
        if (wonBet) {
          p.roundPts += 120;
          ctx.addPoints(p.id, 120, '+120 SIDE BET!');
        }
      }
    }
    subPhase = 'reveal';
    timer = 3.8;
  }

  return {
    onPlayerLeave(pid) {
      const idx = players.findIndex((p) => p.id === pid);
      if (idx !== -1) players.splice(idx, 1);
      if (highBidder && highBidder.id === pid) {
        highBidder = players[0] || null;
      }
    },
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl) return;
      if (subPhase === 'bid' && act.kind === 'bid') {
        const inc = act.amount === 'allin' ? 200 : Math.max(50, Math.min(200, Number(act.amount) || 50));
        if (highBidder?.id === pl.id) return;
        const maxAllowed = Math.max(250, Math.min(800, (pl.ref.score || 0) + 250));
        if (highBid + inc > maxAllowed) return;
        highBid += inc;
        highBidder = pl;
        if (bidExtensions < 4) {
          timer = Math.max(timer, 3.0);
          bidExtensions += 1;
        }
        ctx.emitEvent({ kind: 'cash', word: `${pl.name.toUpperCase()} BIDS ${highBid}!! 🔨` });
      } else if (subPhase === 'dare') {
        if (highBidder && pid === highBidder.id && act.kind === 'answer') {
          resolveDare(Number(act.value));
        } else if (highBidder && pid !== highBidder.id && act.kind === 'sideBet') {
          if (act.value === 'pass' || act.value === 'fail') pl.sideBet = act.value;
        }
      }
    },
    tick(dt) {
      timer -= dt;
      if (subPhase === 'bid') {
        for (const p of players) {
          if (p.isBot && highBidder?.id !== p.id && highBid < 300) {
            p.botAt -= dt;
            if (p.botAt <= 0) {
              p.botAt = 2.6 + Math.random() * 2.6;
              if (Math.random() < 0.55) {
                highBid += 50;
                highBidder = p;
              }
            }
          }
        }
        if (timer <= 0) {
          if (!highBidder && players.length) highBidder = pickOne(players);
          subPhase = 'dare';
          timer = 10;
          for (const p of players) p.botAt = 1.8 + Math.random() * 3.0;
          ctx.emitEvent({ kind: 'drumroll', word: highBidder ? `SOLD TO ${highBidder.name.toUpperCase()}!!` : 'SOLD!!' });
        }
      } else if (subPhase === 'dare') {
        const cr = crates[cIdx];
        for (const p of players) {
          if (!p.isBot) continue;
          p.botAt -= dt;
          if (p.botAt <= 0) {
            p.botAt = 99;
            if (p.id === highBidder?.id) {
              resolveDare(Math.random() < 0.65 ? cr.ans : (cr.ans + 1) % 4);
            } else if (!p.sideBet) {
              p.sideBet = Math.random() < 0.55 ? 'pass' : 'fail';
            }
          }
        }
        if (timer <= 0 && subPhase === 'dare') {
          resolveDare((cr.ans + 1) % 4);
        }
      } else if (subPhase === 'reveal') {
        if (timer <= 0) {
          if (cIdx < crates.length - 1) { cIdx++; startCrate(); }
          else ctx.finishNow('AUCTION CLOSED!! 🔨');
        }
      }
    },
    getSnapshot(forPlayerId) {
      const cr = crates[cIdx];
      const me = players.find((p) => p.id === forPlayerId);
      return {
        kind: 'auction-doom',
        crateIdx: cIdx,
        totalCrates: crates.length,
        isFinal: cIdx === crates.length - 1,
        subPhase,
        timer: +Math.max(0, timer).toFixed(1),
        hint: cr.hint,
        title: subPhase === 'bid' ? `MYSTERY CRATE #${cIdx + 1}` : cr.title,
        highBid,
        highBidderId: highBidder?.id || null,
        highBidderName: highBidder?.name || 'No bids yet!',
        question: subPhase !== 'bid' ? cr.q : '',
        opts: subPhase !== 'bid' ? cr.opts : [],
        correctIdx: subPhase === 'reveal' ? cr.ans : -1,
        darePassed,
        mySideBet: me ? me.sideBet : null,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, roundPts: p.roundPts, sideBet: p.sideBet,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.roundPts - a.roundPts);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `${ranked[0]?.name || 'STAR'} WON THE AUCTION!!` };
    },
  };
}

// 10. BONK ATTACK!! (GRAND FINALE — Accelerating Jack Attack slam buzzer + 2× Lightning Finale!)
function createBonkAttack(ctx) {
  const deck = pickOne(BANK.BONK_ATTACK_DECKS);
  const queue = [
    ...deck.matches.map((m) => ({ left: m[0], right: m[1], isMatch: true })),
    ...deck.decoys.map((d) => ({ left: d[0], right: d[1], isMatch: false })),
  ].sort(() => Math.random() - 0.5).slice(0, 14);

  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    pts: 0, lockedUntilPair: -1, hits: 0, misses: 0,
  }));

  function pairDurFor(idx) {
    return Math.max(1.38, 2.05 - idx * 0.045);
  }

  let pairIdx = 0;
  let pairTimer = pairDurFor(0);
  let pairClaimedBy = null;
  let lastBanner = 'SLAM ON TRUE MATCHES!!';

  function handleBuzz(pl) {
    if (pairIdx >= queue.length) return;
    if (pl.lockedUntilPair >= pairIdx) return;
    const cur = queue[pairIdx];
    const isLightning = pairIdx >= queue.length - 3;
    const mult = isLightning ? 2 : 1;
    if (cur.isMatch) {
      if (pairClaimedBy) return;
      pairClaimedBy = pl.id;
      const pts = (350 + Math.min(150, Math.round(pairTimer * 80))) * mult;
      pl.pts += pts;
      pl.hits++;
      ctx.addPoints(pl.id, pts, isLightning ? `+${pts} ⚡ 2× LIGHTNING!!` : `+${pts} BONK ATTACK!!`);
      ctx.recordStat(pl.id, 'comebackPts', pts);
      lastBanner = `⚡ ${pl.name.toUpperCase()} +${pts}!!`;
      ctx.emitEvent({ kind: 'buzzer', playerId: pl.id, word: `+${pts} MATCH!!` });
      pairTimer = Math.min(pairTimer, 0.45);
    } else {
      const pen = 150 * mult;
      pl.pts -= pen;
      pl.misses++;
      pl.lockedUntilPair = pairIdx + 1;
      ctx.addPoints(pl.id, -pen, `-${pen} MALLET!!`);
      ctx.recordStat(pl.id, 'disasters', 1);
      lastBanner = `🔨 ${pl.name.toUpperCase()} GOT MALLETED! -${pen}`;
      ctx.emitEvent({ kind: 'mallet', playerId: pl.id, word: `DECOY BONK!! -${pen}` });
    }
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (pl && (act.kind === 'buzz' || act.kind === 'btn' || act.kind === 'tap')) handleBuzz(pl);
    },
    tick(dt) {
      pairTimer -= dt;
      const cur = queue[pairIdx];
      if (cur && !pairClaimedBy && pairTimer < 1.35) {
        for (const p of players) {
          if (!p.isBot || p.lockedUntilPair >= pairIdx) continue;
          if (cur.isMatch && Math.random() < 0.045) { handleBuzz(p); break; }
          if (!cur.isMatch && Math.random() < 0.008) { handleBuzz(p); break; }
        }
      }
      if (pairTimer <= 0) {
        pairIdx++;
        if (pairIdx >= queue.length) {
          ctx.finishNow('BONK ATTACK FINALE COMPLETE!! ⚡');
          return;
        }
        pairClaimedBy = null;
        pairTimer = pairDurFor(pairIdx);
        if (pairIdx === queue.length - 3) {
          ctx.emitEvent({ kind: 'drumroll', word: '🔥 FINAL 3 PAIRS — 2× LIGHTNING!!' });
        }
      }
    },
    getSnapshot(forPlayerId) {
      const cur = queue[Math.min(queue.length - 1, pairIdx)] || { left: '', right: '', isMatch: false };
      const me = players.find((p) => p.id === forPlayerId);
      return {
        kind: 'bonk-attack',
        theme: deck.theme,
        pairIdx,
        totalPairs: queue.length,
        pairFrac: +Math.max(0, Math.min(1, pairTimer / Math.max(0.5, pairDurFor(pairIdx)))).toFixed(2),
        isLightning: pairIdx >= queue.length - 3,
        left: cur.left,
        right: cur.right,
        claimedBy: pairClaimedBy,
        lastBanner,
        myLocked: Boolean(me && me.lockedUntilPair >= pairIdx),
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId, pts: p.pts, hits: p.hits, locked: p.lockedUntilPair >= pairIdx,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.pts - a.pts);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `${ranked[0]?.name || 'STAR'} DOMINATED BONK ATTACK!!` };
    },
  };
}

module.exports = {
  'ydk-bonk': createYdkBonk,
  'dis-or-dat': createDisOrDat,
  'gibberish-tv': createGibberishTv,
  'auction-doom': createAuctionDoom,
  'bonk-attack': createBonkAttack,
};
