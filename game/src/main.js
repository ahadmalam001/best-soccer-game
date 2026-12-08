// Harbor City Strikers — bootstrap, game loop and HUD.
// The human controls one Harbor player at a time (yellow marker). The
// controlled player switches automatically to whoever wins the ball, and a
// mouse click on a teammate switches to them directly.

import { MATCH_SECONDS, PITCH, TEAMS } from './config.js';
import {
  attachInput,
  consumeClick,
  consumePass,
  moveVector,
  mouse,
  shootHeld,
  sprintHeld,
} from './input.js';
import { initAudio, playClick, playPass, resumeAudio, toggleMute } from './audio.js';
import { decideAll } from './ai.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';
import {
  bestPassTarget,
  createMatch,
  passBall,
  resetPositions,
  shootBall,
  startMatch,
  stepWorld,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hudHome = document.getElementById('hud-home');
const hudAway = document.getElementById('hud-away');
const hudScore = document.getElementById('hud-score');
const hudClock = document.getElementById('hud-clock');
const hudStatus = document.getElementById('hud-status');
const statusLine = document.getElementById('status');

const match = createMatch();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
let shotMode = false;
if (shotName) {
  shotMode = applyShot(match, shotName);
  if (shotMode) {
    // Freeze the clock in shot states so screenshots are stable.
    match.clock = match.phase === 'play' ? 83 : match.clock;
  }
}

let last = performance.now();
let prevShootHeld = false;

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function updateHud() {
  hudHome.textContent = TEAMS.home.short;
  hudAway.textContent = TEAMS.away.short;
  hudScore.textContent = `${match.score.home} - ${match.score.away}`;
  hudClock.textContent = fmtClock(match.clock);
  const active = match.players[match.activeIndex];
  let status = '';
  if (match.phase === 'title') status = 'Press ENTER to kick off';
  else if (match.phase === 'countdown') status = 'Get ready…';
  else if (match.phase === 'goal') status = `GOAL — ${match.goalScorer}`;
  else if (match.phase === 'fulltime') status = 'Full time — press R to play again';
  else if (match.ball.owner === active) status = `You have the ball — #${active.num} (SPACE shoot, X pass)`;
  else if (match.ball.owner) status = `${match.ball.owner.team === 'home' ? 'Harbor' : 'Riverside'} has the ball`;
  else status = 'Chase the loose ball!';
  hudStatus.textContent = status;
  statusLine.textContent = `${TEAMS.home.name} ${match.score.home}, ${TEAMS.away.name} ${match.score.away}. ${fmtClock(match.clock)} left. ${status}`;
}

function pitchFromClient(cx, cy) {
  const r = canvas.getBoundingClientRect();
  const scaleX = PITCH.width / r.width;
  const scaleY = PITCH.height / r.height;
  return { x: (cx - r.left) * scaleX, y: (cy - r.top) * scaleY };
}

function handleClick() {
  const click = consumeClick();
  if (!click) return;
  const pt = pitchFromClient(click.x, click.y);
  if (match.phase === 'title') {
    beginMatch();
    return;
  }
  if (match.phase === 'fulltime') {
    beginMatch();
    return;
  }
  if (match.phase !== 'play') return;
  // Click a teammate to take control of them.
  let best = null;
  let bestD = 30;
  for (const p of match.players) {
    if (p.team !== 'home') continue;
    const d = Math.hypot(p.x - pt.x, p.y - pt.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    match.activeIndex = match.players.indexOf(best);
    playClick();
    return;
  }
  // Otherwise pass toward the clicked spot.
  const active = match.players[match.activeIndex];
  if (match.ball.owner === active) {
    const target = bestPassTarget(match, active, pt.x - active.x, pt.y - active.y);
    if (target) {
      passBall(match, active, target);
      playPass();
    }
  }
}

function beginMatch() {
  initAudio();
  resumeAudio();
  playClick();
  startMatch(match);
}

function onKey(key) {
  initAudio();
  resumeAudio();
  if (key === 'enter') {
    if (match.phase === 'title' || match.phase === 'fulltime') beginMatch();
  } else if (key === 'r') {
    if (match.phase === 'fulltime' || match.phase === 'play' || match.phase === 'goal') {
      beginMatch();
    }
  } else if (key === 'm') {
    toggleMute();
  }
}

attachInput(canvas, onKey);

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!shotMode) {
    handleClick();
    const active = match.players[match.activeIndex];
    const drivers = new Map();

    if (match.phase === 'play') {
      // Human movement.
      const mv = moveVector();
      const sprint = match.charging ? 0.6 : 1;
      const speed = 235 * (sprintHeld ? 1.45 : 1) * sprint;
      drivers.set(active, { vx: mv.x * speed, vy: mv.y * speed });

      // Charge a shot while SPACE is held and we own the ball.
      if (shootHeld && match.ball.owner === active) {
        match.charging = true;
        match.charge = Math.min(1, match.charge + dt / 0.7);
      } else if (prevShootHeld && !shootHeld && match.charging) {
        // Released: strike at the goal, aiming toward the mouse when it is
        // over the pitch, otherwise at the far post.
        const aimY = mouse.inside
          ? (mouse.y / canvas.getBoundingClientRect().height) * PITCH.height
          : PITCH.height / 2;
        shootBall(match, active, 0.25 + match.charge * 0.75, aimY);
      }
      if (!shootHeld) {
        match.charging = false;
        match.charge = 0;
      }
      prevShootHeld = shootHeld;

      // Pass with X.
      if (consumePass() && match.ball.owner === active) {
        const mv2 = moveVector();
        const dx = mv2.x !== 0 || mv2.y !== 0 ? mv2.x : active.fx;
        const dy = mv2.x !== 0 || mv2.y !== 0 ? mv2.y : active.fy;
        const target = bestPassTarget(match, active, dx, dy);
        if (target) {
          passBall(match, active, target);
          playPass();
        }
      }
    }

    decideAll(match, match.phase === 'play' ? active : null, drivers);
    stepWorld(match, dt, drivers);
  }

  drawGame(ctx, match, { charge: match.charge });
  updateHud();
  requestAnimationFrame(frame);
}

// Expose a small read-only handle for play-testing: the page's own scripts
// and the test harness read state through it; it changes nothing about the
// game.
window.__game = { match, begin: beginMatch };

if (!shotMode) resetPositions(match, 'home');
requestAnimationFrame(frame);
