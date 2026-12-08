// Match state, players, ball physics, goals and kickoffs.
// The pitch is a fixed 960x600 logical space; render.js scales it to the
// canvas. Home attacks to the right, away attacks to the left.

import { FORMATION, MATCH_SECONDS, PHYSICS, PITCH, PLAYER_NUMBERS, TEAMS } from './config.js';
import { playBounce, playGoalCheer, playKick, playSave, playWhistle } from './audio.js';

export function makePlayer(team, slot, index, attackRight) {
  const x = attackRight
    ? PITCH.margin + slot.x * (PITCH.width - 2 * PITCH.margin)
    : PITCH.width - PITCH.margin - slot.x * (PITCH.width - 2 * PITCH.margin);
  const y = PITCH.margin + slot.y * (PITCH.height - 2 * PITCH.margin);
  return {
    team,
    role: slot.role,
    num: PLAYER_NUMBERS[index],
    x,
    y,
    vx: 0,
    vy: 0,
    homeX: x,
    homeY: y,
    fx: attackRight ? 1 : -1,
    fy: 0,
    speed: slot.role === 'keeper' ? 0.85 : slot.role === 'forward' ? 1.06 : 1,
    tackleTimer: 0,
    stealCooldown: 0,
  };
}

export function createMatch() {
  const players = [];
  FORMATION.forEach((slot, i) => players.push(makePlayer('home', slot, i, true)));
  FORMATION.forEach((slot, i) => players.push(makePlayer('away', slot, i, false)));
  return {
    players,
    ball: { x: PITCH.width / 2, y: PITCH.height / 2, vx: 0, vy: 0, owner: null, spin: 0, noTrap: null, noTrapTime: 0 },
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    phase: 'title', // title | countdown | play | goal | fulltime
    phaseTimer: 0,
    goalScorer: null,
    lastGoalTeam: null,
    activeIndex: 4, // home forward starts as the controlled player
    charge: 0,
    charging: false,
    kickoffTeam: 'home',
    events: [],
    shotCount: { home: 0, away: 0 },
  };
}

export function resetPositions(match, kickoffTeam) {
  match.kickoffTeam = kickoffTeam;
  match.players.forEach((p) => {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.fx = p.team === 'home' ? 1 : -1;
    p.fy = 0;
  });
  match.ball.x = PITCH.width / 2;
  match.ball.y = PITCH.height / 2;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.owner = null;
  match.ball.noTrap = null;
  match.ball.noTrapTime = 0;
  match.charge = 0;
  match.charging = false;
  // The kickoff team's forward takes the ball at the centre spot.
  const taker = match.players.find((p) => p.team === kickoffTeam && p.role === 'forward');
  taker.x = PITCH.width / 2 - (kickoffTeam === 'home' ? 24 : -24);
  taker.y = PITCH.height / 2;
  match.ball.owner = taker;
  if (kickoffTeam === 'home') match.activeIndex = match.players.indexOf(taker);
}

export function startMatch(match) {
  match.score.home = 0;
  match.score.away = 0;
  match.clock = MATCH_SECONDS;
  match.shotCount.home = 0;
  match.shotCount.away = 0;
  match.events = [];
  match.goalScorer = null;
  match.lastGoalTeam = null;
  resetPositions(match, 'home');
  match.phase = 'countdown';
  match.phaseTimer = 1.6;
  playWhistle(1);
}

export function goalMouth() {
  const cy = PITCH.height / 2;
  return { top: cy - PITCH.goalWidth / 2, bottom: cy + PITCH.goalWidth / 2 };
}

function teamGoalX(team) {
  // The goal a team defends: home defends the left goal.
  return team === 'home' ? PITCH.margin : PITCH.width - PITCH.margin;
}

function attackDir(team) {
  return team === 'home' ? 1 : -1;
}

export function nearestPlayer(match, team, x, y, excludeKeeper = false) {
  let best = null;
  let bestD = Infinity;
  for (const p of match.players) {
    if (p.team !== team) continue;
    if (excludeKeeper && p.role === 'keeper') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function ballOwner(match) {
  return match.ball.owner;
}

export function shootBall(match, player, power, aimY) {
  const dir = attackDir(player.team);
  const goalX = teamGoalX(player.team === 'home' ? 'away' : 'home');
  const dx = goalX - match.ball.x;
  const dy = (aimY ?? PITCH.height / 2) - match.ball.y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = PHYSICS.shootPower * (0.55 + 0.6 * power);
  match.ball.owner = null;
  match.ball.noTrap = player;
  match.ball.noTrapTime = 0.4;
  match.ball.vx = (dx / len) * speed;
  match.ball.vy = (dy / len) * speed;
  match.shotCount[player.team] += 1;
  match.charge = 0;
  match.charging = false;
  playKick(power);
  return dir;
}

export function passBall(match, player, target) {
  if (!target) return false;
  const dx = target.x - match.ball.x;
  const dy = target.y - match.ball.y;
  const len = Math.hypot(dx, dy) || 1;
  const lead = 0.25;
  match.ball.owner = null;
  match.ball.noTrap = player;
  match.ball.noTrapTime = 0.35;
  match.ball.vx = (dx / len) * PHYSICS.passPower + target.vx * lead;
  match.ball.vy = (dy / len) * PHYSICS.passPower + target.vy * lead;
  playKick(0.35);
  return true;
}

// Pick the teammate best placed to receive a pass in direction (dx, dy).
export function bestPassTarget(match, player, dx, dy) {
  let best = null;
  let bestScore = -Infinity;
  for (const p of match.players) {
    if (p.team !== player.team || p === player) continue;
    const px = p.x - player.x;
    const py = p.y - player.y;
    const dist = Math.hypot(px, py) || 1;
    const align = (px * dx + py * dy) / dist;
    // Prefer a teammate in the aimed direction, but a backward pass to an
    // open teammate still beats holding the ball under pressure.
    const score = align * 2 - dist / 500 + (p.role === 'forward' ? 0.3 : 0);
    if (score < -0.4) continue;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

function checkGoal(match) {
  const b = match.ball;
  const mouth = goalMouth();
  if (b.x < PITCH.margin - 4 && b.y > mouth.top && b.y < mouth.bottom) {
    return 'away'; // ball in the left goal: away scores
  }
  if (b.x > PITCH.width - PITCH.margin + 4 && b.y > mouth.top && b.y < mouth.bottom) {
    return 'home';
  }
  return null;
}

function celebrateGoal(match, team) {
  match.score[team] += 1;
  match.lastGoalTeam = team;
  match.goalScorer = team === 'home' ? 'Harbor City Strikers' : 'Riverside Rovers';
  match.phase = 'goal';
  match.phaseTimer = 2.4;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.owner = null;
  playGoalCheer();
  match.events.push({ type: 'goal', team, at: MATCH_SECONDS - match.clock });
}

function bounceBall(match) {
  const b = match.ball;
  const m = PITCH.margin;
  const r = PHYSICS.ballRadius;
  let bounced = false;
  if (b.y < m + r) {
    b.y = m + r;
    b.vy = Math.abs(b.vy) * 0.62;
    bounced = true;
  } else if (b.y > PITCH.height - m - r) {
    b.y = PITCH.height - m - r;
    b.vy = -Math.abs(b.vy) * 0.62;
    bounced = true;
  }
  if (b.x < m + r) {
    const mouth = goalMouth();
    if (b.y <= mouth.top || b.y >= mouth.bottom) {
      b.x = m + r;
      b.vx = Math.abs(b.vx) * 0.62;
      bounced = true;
    }
  } else if (b.x > PITCH.width - m - r) {
    const mouth = goalMouth();
    if (b.y <= mouth.top || b.y >= mouth.bottom) {
      b.x = PITCH.width - m - r;
      b.vx = -Math.abs(b.vx) * 0.62;
      bounced = true;
    }
  }
  // Keep the ball from drifting out through the goal mouth after a goal.
  b.x = Math.max(m - PITCH.goalDepth, Math.min(PITCH.width - m + PITCH.goalDepth, b.x));
  if (bounced && Math.hypot(b.vx, b.vy) > 240) playBounce();
}

function movePlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const m = PITCH.margin;
  p.x = Math.max(m + 8, Math.min(PITCH.width - m - 8, p.x));
  p.y = Math.max(m + 8, Math.min(PITCH.height - m - 8, p.y));
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 20) {
    p.fx = p.vx / speed;
    p.fy = p.vy / speed;
  }
}

function separatePlayers(match) {
  const ps = match.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i];
      const b = ps[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PHYSICS.playerRadius * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// One physics step. `drivers` maps each player to { vx, vy, shoot, pass,
// aimY } decided by input.js (for the controlled player) or ai.js.
export function stepWorld(match, dt, drivers) {
  if (match.phase === 'countdown') {
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) {
      match.phase = 'play';
      playWhistle(1);
    }
    return;
  }
  if (match.phase === 'goal') {
    match.phaseTimer -= dt;
    // Ball rests in the net while the banner shows.
    if (match.phaseTimer <= 0) {
      resetPositions(match, match.lastGoalTeam === 'home' ? 'away' : 'home');
      match.phase = 'countdown';
      match.phaseTimer = 1.2;
    }
    return;
  }
  if (match.phase !== 'play') return;

  match.clock = Math.max(0, match.clock - dt);
  if (match.clock <= 0) {
    match.phase = 'fulltime';
    match.phaseTimer = 0;
    playWhistle(3);
    return;
  }

  const b = match.ball;
  // Move every player by its driver's velocity.
  for (const p of match.players) {
    const d = drivers.get(p);
    if (d) {
      p.vx = d.vx;
      p.vy = d.vy;
    } else {
      p.vx = 0;
      p.vy = 0;
    }
    movePlayer(p, dt);
    if (p.stealCooldown > 0) p.stealCooldown -= dt;
    if (p.tackleTimer > 0) p.tackleTimer -= dt;
  }
  separatePlayers(match);

  // Ball follows its owner; otherwise it rolls free.
  if (b.noTrapTime > 0) b.noTrapTime -= dt;
  if (b.owner) {
    const o = b.owner;
    const m = PITCH.margin;
    const r = PHYSICS.ballRadius;
    const ox = Math.max(m + r, Math.min(PITCH.width - m - r, o.x + o.fx * (PHYSICS.playerRadius + 6)));
    const oy = Math.max(m + r, Math.min(PITCH.height - m - r, o.y + o.fy * (PHYSICS.playerRadius + 6)));
    b.x += (ox - b.x) * Math.min(1, dt * 14);
    b.y += (oy - b.y) * Math.min(1, dt * 14);
    b.vx = o.vx;
    b.vy = o.vy;
  } else {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx *= Math.pow(PHYSICS.ballFriction, dt * 60);
    b.vy *= Math.pow(PHYSICS.ballFriction, dt * 60);
    if (Math.hypot(b.vx, b.vy) < PHYSICS.ballStop) {
      b.vx = 0;
      b.vy = 0;
    }
    bounceBall(match);
  }

  // A free ball close to a player is trapped — except by the player who
  // just kicked it, until the ball has travelled away from their feet.
  // A ball flying fast cannot be trapped on the run (only a keeper parries
  // those); a slow ball is controlled first time.
  if (!b.owner) {
    const ballSpeed = Math.hypot(b.vx, b.vy);
    for (const p of match.players) {
      if (p === b.noTrap && b.noTrapTime > 0) continue;
      if (ballSpeed > 380 && p.role !== 'keeper') continue;
      if (Math.hypot(p.x - b.x, p.y - b.y) < PHYSICS.playerRadius + PHYSICS.ballRadius + 4) {
        b.owner = p;
        b.vx = 0;
        b.vy = 0;
        if (p.team === 'home') {
          match.activeIndex = match.players.indexOf(p);
        }
        break;
      }
    }
  }

  // Tackles: an opponent pressing the carrier for a moment wins the ball.
  if (b.owner) {
    const carrier = b.owner;
    for (const p of match.players) {
      if (p.team === carrier.team || p.stealCooldown > 0) continue;
      if (Math.hypot(p.x - b.x, p.y - b.y) < PHYSICS.stealRadius) {
        p.tackleTimer += dt;
        if (p.tackleTimer > 0.32) {
          b.owner = p;
          p.tackleTimer = 0;
          carrier.stealCooldown = 0.8;
          if (p.team === 'home') match.activeIndex = match.players.indexOf(p);
          playKick(0.3);
          break;
        }
      } else {
        p.tackleTimer = 0;
      }
    }
  }

  // Keeper save: a fast ball at the keeper is parried away from goal.
  const keeperHome = match.players.find((p) => p.team === 'home' && p.role === 'keeper');
  const keeperAway = match.players.find((p) => p.team === 'away' && p.role === 'keeper');
  for (const keeper of [keeperHome, keeperAway]) {
    if (b.owner || Math.hypot(b.vx, b.vy) < 260) continue;
    const headingToGoal =
      (keeper.team === 'home' && b.vx < 0) || (keeper.team === 'away' && b.vx > 0);
    if (!headingToGoal) continue;
    if (Math.hypot(keeper.x - b.x, keeper.y - b.y) < 34) {
      const dir = keeper.team === 'home' ? 1 : -1;
      b.vx = dir * (280 + Math.random() * 160);
      b.vy = (Math.random() - 0.5) * 420;
      playSave();
      break;
    }
  }

  const scorer = checkGoal(match);
  if (scorer) celebrateGoal(match, scorer);
}

export { TEAMS };
