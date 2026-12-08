// Simple team AI: teammates hold a shifted formation and support the ball,
// opponents chase, press and shoot, and keepers guard their line.
// Every decision returns a velocity plus optional shoot / pass intents that
// world.js acts on. No randomness is used except tiny dribble variation, so
// the same seed plays the same way.

import { PHYSICS, PITCH } from './config.js';
import { bestPassTarget, nearestPlayer, passBall, shootBall } from './world.js';

function clampSpeed(vx, vy, max) {
  const s = Math.hypot(vx, vy);
  if (s <= max) return { vx, vy };
  return { vx: (vx / s) * max, vy: (vy / s) * max };
}

function seek(p, tx, ty, speed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) return { vx: 0, vy: 0 };
  const s = Math.min(speed, d * 6);
  return { vx: (dx / d) * s, vy: (dy / d) * s };
}

function attackGoalX(team) {
  return team === 'home' ? PITCH.width - PITCH.margin : PITCH.margin;
}

function ownGoalX(team) {
  return team === 'home' ? PITCH.margin : PITCH.width - PITCH.margin;
}

// Where a player stands when the team does not have the ball: their home
// slot, shifted toward the ball so the team stays compact.
function formationSpot(match, p) {
  const b = match.ball;
  const shiftX = (b.x - PITCH.width / 2) * 0.22;
  const shiftY = (b.y - PITCH.height / 2) * 0.18;
  return { x: p.homeX + shiftX, y: p.homeY + shiftY };
}

function decideKeeper(match, p, speed) {
  const b = match.ball;
  const gx = ownGoalX(p.team);
  const dir = p.team === 'home' ? 1 : -1;
  // Stay a step off the line, tracking the ball's height.
  const tx = gx + dir * 26;
  const ty = PITCH.height / 2 + (b.y - PITCH.height / 2) * 0.42;
  // Rush out when a slow ball comes close.
  const ballSpeed = Math.hypot(b.vx, b.vy);
  if (!b.owner && ballSpeed < 200 && Math.hypot(b.x - gx, b.y - PITCH.height / 2) < 150) {
    return seek(p, b.x, b.y, speed * 1.15);
  }
  return seek(p, tx, ty, speed);
}

function decideCarrier(match, p, speed) {
  const b = match.ball;
  const goalX = attackGoalX(p.team);
  const distGoal = Math.hypot(goalX - b.x, PITCH.height / 2 - b.y);
  // Shoot when in range.
  if (distGoal < 260) {
    const aimY = PITCH.height / 2 + (Math.random() - 0.5) * 90;
    shootBall(match, p, 0.55 + Math.random() * 0.45, aimY);
    return { vx: 0, vy: 0 };
  }
  // Pass when an opponent is closing in and a teammate is ahead.
  const presser = nearestPlayer(match, p.team === 'home' ? 'away' : 'home', p.x, p.y);
  if (presser && Math.hypot(presser.x - p.x, presser.y - p.y) < 55) {
    const dirX = goalX > p.x ? 1 : -1;
    const target = bestPassTarget(match, p, dirX, 0);
    if (target) {
      passBall(match, p, target);
      return { vx: 0, vy: 0 };
    }
  }
  // Dribble toward goal, steering around the nearest defender.
  let tx = goalX;
  let ty = PITCH.height / 2 + Math.sin((p.x + p.y) * 0.02) * 60;
  const foe = nearestPlayer(match, p.team === 'home' ? 'away' : 'home', p.x, p.y);
  if (foe && Math.hypot(foe.x - p.x, foe.y - p.y) < 70) {
    ty = p.y + (foe.y > p.y ? -90 : 90);
    ty = Math.max(PITCH.margin + 30, Math.min(PITCH.height - PITCH.margin - 30, ty));
  }
  return seek(p, tx, ty, speed);
}

function decideOutfield(match, p, speed) {
  const b = match.ball;
  const myTeamHasBall = b.owner && b.owner.team === p.team;
  const iAmCarrier = b.owner === p;
  if (iAmCarrier) return decideCarrier(match, p, speed);
  const dir = p.team === 'home' ? 1 : -1;

  if (myTeamHasBall) {
    // Support: push up the pitch, spread wide of the carrier.
    const spot = formationSpot(match, p);
    const tx = spot.x + dir * 70;
    const ty = spot.y + (p.num % 2 === 0 ? -46 : 46);
    return seek(p, tx, ty, speed * 0.9);
  }

  // Defending: the closest outfield player presses the ball.
  const chaser = nearestPlayer(match, p.team, b.x, b.y, true);
  if (chaser === p) {
    const target = b.owner ? b.owner : b;
    return seek(p, target.x, target.y, speed * 1.08);
  }
  // Everyone else drops between the ball and their own goal.
  const spot = formationSpot(match, p);
  const gx = ownGoalX(p.team);
  const tx = spot.x * 0.55 + gx * 0.22 + b.x * 0.23;
  const ty = spot.y * 0.7 + b.y * 0.3;
  return seek(p, tx, ty, speed * 0.92);
}

// Fill `drivers` (a Map from player to velocity) for every player the human
// is not controlling. `controlled` is the home player driven by input.
export function decideAll(match, controlled, drivers) {
  for (const p of match.players) {
    if (p === controlled) continue;
    const speed = PHYSICS.playerSpeed * p.speed;
    let v;
    if (p.role === 'keeper') v = decideKeeper(match, p, speed);
    else v = decideOutfield(match, p, speed);
    drivers.set(p, clampSpeed(v.vx, v.vy, speed * 1.15));
  }
}
