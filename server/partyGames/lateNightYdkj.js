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
    const pot = Math.max(100, Math.round(100 + (timer / 13) * 300));
    if (correct) {
      p.correctCount++;
      p.roundPts += pot;
      ctx.addPoints(p.id, pot, `+${pot} RIGHT!`);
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
      p.roundPts -= 100;
      ctx.addPoints(p.id, -100, '-100 WRONG');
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
              resolveAnswer(p, (q.ans + 1) % 4); // Screw timeout = miss!
            }
          }
          if (p.isBot && p.pick < 0) {
            p.botAt -= dt;
            if (p.botAt <= 0 || (p.screwedBy && p.screwTimer < 2.2)) {
              const hit = Math.random() < (p.screwedBy ? 0.42 : 0.62);
              resolveAnswer(p, hit ? q.ans : (q.ans + 1 + Math.floor(Math.random() * 3)) % 4);
              // Bot occasionally fires a Screw!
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
      const pot = Math.max(100, Math.round(100 + (Math.max(0, timer) / 13) * 300));
      return {
        kind: 'ydk-bonk',
        qIdx,
        totalQ: qs.length,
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

// 7. DIS OR DAT: CH 88!! (7 rapid-fire items sorted LEFT or RIGHT)
function createDisOrDat(ctx) {
  const pair = pickOne(BANK.DIS_OR_DAT_PAIRS);
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot,
    idx: 0, correct: 0, streak: 0, pts: 0, done: false, botCd: 1.1 + Math.random() * 1.1,
  }));

  function sortItem(pl, side) {
    if (pl.done || pl.idx >= pair.items.length) return;
    const item = pair.items[pl.idx];
    if (side === item.side) {
      pl.correct++;
      pl.streak++;
      const gain = 60 + Math.min(80, (pl.streak - 1) * 20);
      pl.pts += gain;
      ctx.addPoints(pl.id, gain, `+${gain}`);
      ctx.emitEvent({ kind: 'pop', playerId: pl.id });
    } else {
      pl.streak = 0;
      pl.pts = Math.max(0, pl.pts - 30);
      ctx.addPoints(pl.id, -30, '-30 OOPS');
      ctx.emitEvent({ kind: 'wrong', playerId: pl.id });
    }
    pl.idx++;
    if (pl.idx >= pair.items.length) {
      pl.done = true;
      ctx.recordStat(pl.id, 'fastHits', 1);
    }
  }

  return {
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (pl && act.kind === 'sort') sortItem(pl, Number(act.side));
    },
    tick(dt) {
      for (const p of players) {
        if (!p.isBot || p.done) continue;
        p.botCd -= dt;
        if (p.botCd <= 0) {
          p.botCd = 1.3 + Math.random() * 1.3;
          const item = pair.items[p.idx];
          const right = Math.random() < 0.72;
          sortItem(p, right ? item.side : 1 - item.side);
        }
      }
      if (players.every((p) => p.done)) ctx.finishNow('DIS OR DAT SORTED!!');
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId) || players[0];
      const curIdx = me ? Math.min(pair.items.length - 1, me.idx) : 0;
      return {
        kind: 'dis-or-dat',
        leftLabel: pair.left,
        rightLabel: pair.right,
        total: pair.items.length,
        currentItem: me && !me.done ? pair.items[curIdx].text : 'ALL 7 SORTED!! 🎉',
        myIdx: me ? me.idx : 0,
        myDone: Boolean(me && me.done),
        myStreak: me ? me.streak : 0,
        players: players.map((p) => ({
          id: p.id, name: p.name, castId: p.castId,
          idx: p.idx, correct: p.correct, pts: p.pts, done: p.done,
        })),
      };
    },
    finalize() {
      const ranked = [...players].sort((a, b) => b.pts - a.pts);
      return { winners: ranked.slice(0, 1).map((p) => p.id), headline: `${ranked[0]?.name || 'STAR'} SORTED ${ranked[0]?.correct}/7!!` };
    },
  };
}

// 8. GIBBERISH BROADCAST!! (Phonetic rhyme + progressive hints + 4-choice panic + Screw)
function createGibberishTv(ctx) {
  const puzzle = pickOne(BANK.GIBBERISH_PUZZLES);
  const panicChoices = [puzzle.ans, ...puzzle.decoys].sort(() => Math.random() - 0.5);
  const players = ctx.players.map((p) => ({
    id: p.id, name: p.name, castId: p.castId, isBot: p.isBot, ref: p,
    solved: false, pts: 0, screwed: false, botAt: 5.5 + Math.random() * 12,
  }));
  let elapsed = 0;

  return {
    onPlayerLeave(pid) {
      const idx = players.findIndex((p) => p.id === pid);
      if (idx !== -1) players.splice(idx, 1);
    },
    onAction(pid, act) {
      const pl = players.find((p) => p.id === pid);
      if (!pl || pl.solved || pl.lockedOut) return;
      const inPanic = elapsed >= 20;
      const pot = inPanic ? 160 : Math.max(150, Math.round(450 - elapsed * 12));
      if (act.kind === 'guess') {
        if (fuzzyMatchPhrase(act.value, puzzle.ans)) {
          pl.solved = true;
          pl.pts = pot;
          ctx.addPoints(pl.id, pot, `+${pot} DECODED!!`);
          ctx.emitEvent({ kind: 'buzzer', playerId: pl.id, word: `${pl.name.toUpperCase()} GOT IT!!` });
        } else {
          ctx.emitEvent({ kind: 'wrong', playerId: pl.id, word: 'NOT QUITE!' });
        }
      } else if (act.kind === 'panicPick' && inPanic) {
        if (panicChoices[Number(act.value)] === puzzle.ans) {
          pl.solved = true;
          pl.pts = 150;
          ctx.addPoints(pl.id, 150, '+150 PANIC SAVE!');
          ctx.emitEvent({ kind: 'buzzer', playerId: pl.id });
        } else {
          pl.lockedOut = true;
          pl.pts = -80;
          ctx.addPoints(pl.id, -80, '-80 WRONG');
          ctx.emitEvent({ kind: 'wrong', playerId: pl.id });
        }
      } else if (act.kind === 'screw' && pl.ref.screwsLeft > 0) {
        const target = players.find((x) => x.id === act.targetId && x.id !== pl.id && !x.solved && !x.lockedOut && !x.screwed);
        if (target) {
          pl.ref.screwsLeft -= 1;
          target.screwed = true;
          ctx.recordStat(pl.id, 'screwsLanded', 1);
          ctx.emitEvent({ kind: 'screw', targetId: target.id, word: `🔩 ${target.name.toUpperCase()} SCRAMBLED!!` });
        }
      }
    },
    tick(dt) {
      elapsed += dt;
      for (const p of players) {
        if (p.isBot && !p.solved && !p.lockedOut && elapsed >= p.botAt) {
          if (Math.random() < 0.72) {
            p.solved = true;
            const pot = Math.max(150, Math.round(450 - elapsed * 12));
            p.pts = pot;
            ctx.addPoints(p.id, pot, `+${pot} DECODED`);
          } else {
            p.lockedOut = true;
          }
        }
      }
      if (elapsed >= 28 || (players.length > 0 && players.every((p) => p.solved || p.lockedOut))) {
        ctx.finishNow(`IT WAS "${puzzle.ans.toUpperCase()}"!!`);
      }
    },
    getSnapshot(forPlayerId) {
      const me = players.find((p) => p.id === forPlayerId);
      const inPanic = elapsed >= 20;
      const hintLevel = elapsed >= 13 ? 2 : elapsed >= 6.5 ? 1 : 0;
      const pot = inPanic ? 160 : Math.max(150, Math.round(450 - elapsed * 12));
      return {
        kind: 'gibberish-tv',
        gibberish: puzzle.gib,
        clue: puzzle.clue,
        hints: puzzle.hints.slice(0, hintLevel),
        inPanic,
        panicChoices: inPanic ? panicChoices : [],
        pot,
        timer: +Math.max(0, 28 - elapsed).toFixed(1),
        mySolved: Boolean(me && (me.solved || me.lockedOut)),
        myScrewed: Boolean(me && me.screwed),
        myScrewsLeft: me ? me.ref.screwsLeft : 0,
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
    darePick = optIdx;
    darePassed = optIdx === cr.ans;
    if (highBidder) {
      if (darePassed) {
        const gain = cr.reward + highBid;
        highBidder.roundPts += gain;
        ctx.addPoints(highBidder.id, gain, `+${gain} DARE WON!!`);
        ctx.emitEvent({ kind: 'buzzer', word: `${highBidder.name.toUpperCase()} NAILED IT!!` });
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
        ctx.emitEvent({ kind: 'pop', word: `${pl.name.toUpperCase()} BIDS ${highBid}!! 🔨` });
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

// 10. BONK ATTACK!! (GRAND FINALE — High-voltage Jack Attack slam buzzer!)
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

  let pairIdx = 0;
  let pairTimer = 1.95;
  let pairClaimedBy = null;
  let lastBanner = 'SLAM ON TRUE MATCHES!!';

  function handleBuzz(pl) {
    if (pairIdx >= queue.length) return;
    if (pl.lockedUntilPair >= pairIdx) return;
    const cur = queue[pairIdx];
    if (cur.isMatch) {
      if (pairClaimedBy) return;
      pairClaimedBy = pl.id;
      const pts = 350 + Math.min(150, Math.round(pairTimer * 80));
      pl.pts += pts;
      pl.hits++;
      ctx.addPoints(pl.id, pts, `+${pts} BONK ATTACK!!`);
      ctx.recordStat(pl.id, 'comebackPts', pts);
      lastBanner = `⚡ ${pl.name.toUpperCase()} +${pts}!!`;
      ctx.emitEvent({ kind: 'buzzer', playerId: pl.id, word: `+${pts} MATCH!!` });
      pairTimer = Math.min(pairTimer, 0.45);
    } else {
      pl.pts -= 150;
      pl.misses++;
      pl.lockedUntilPair = pairIdx + 1;
      ctx.addPoints(pl.id, -150, '-150 MALLET!!');
      ctx.recordStat(pl.id, 'disasters', 1);
      lastBanner = `🔨 ${pl.name.toUpperCase()} GOT MALLETED! -150`;
      ctx.emitEvent({ kind: 'mallet', playerId: pl.id, word: 'DECOY BONK!! -150' });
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
        pairTimer = 1.95;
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
