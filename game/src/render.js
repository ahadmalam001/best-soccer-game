// Canvas rendering: striped pitch, lines, goals with nets, players with
// numbers and shadows, the ball, and the phase banners (title, countdown,
// goal, full time). The scoreboard and clock live in the DOM; everything
// else is drawn here so a screenshot shows the whole match.

import { PITCH, TEAMS } from './config.js';
import { goalMouth } from './world.js';

let confetti = [];
let lastPhase = '';

function spawnConfetti(team) {
  confetti = [];
  const colour = team === 'home' ? TEAMS.home.colour : TEAMS.away.colour;
  for (let i = 0; i < 90; i++) {
    confetti.push({
      x: PITCH.width / 2 + (Math.random() - 0.5) * 500,
      y: -20 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 60,
      vy: 90 + Math.random() * 140,
      size: 4 + Math.random() * 5,
      colour: i % 3 === 0 ? '#ffd94a' : i % 3 === 1 ? colour : '#ffffff',
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 6,
    });
  }
}

function drawPitch(ctx) {
  const m = PITCH.margin;
  // Surround.
  ctx.fillStyle = '#0d5c2e';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  // Mowing stripes.
  const stripes = 10;
  const w = (PITCH.width - 2 * m) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1d8a44' : '#177539';
    ctx.fillRect(m + i * w, m, w + 1, PITCH.height - 2 * m);
  }
  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(m, m, PITCH.width - 2 * m, PITCH.height - 2 * m);
  ctx.beginPath();
  ctx.moveTo(PITCH.width / 2, m);
  ctx.lineTo(PITCH.width / 2, PITCH.height - m);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, PITCH.height / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.width / 2, PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  const boxW = 118;
  const boxH = 300;
  ctx.strokeRect(m, PITCH.height / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(PITCH.width - m - boxW, PITCH.height / 2 - boxH / 2, boxW, boxH);
  ctx.strokeRect(m, PITCH.height / 2 - 170 / 2, 52, 170);
  ctx.strokeRect(PITCH.width - m - 52, PITCH.height / 2 - 170 / 2, 52, 170);
  // Penalty spots and arcs.
  ctx.beginPath();
  ctx.arc(m + 82, PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.width - m - 82, PITCH.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(m + 82, PITCH.height / 2, 62, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.width - m - 82, PITCH.height / 2, 62, Math.PI - 0.9, Math.PI + 0.9);
  ctx.stroke();
  // Corner arcs.
  const corners = [
    [m, m, 0],
    [PITCH.width - m, m, Math.PI / 2],
    [PITCH.width - m, PITCH.height - m, Math.PI],
    [m, PITCH.height - m, -Math.PI / 2],
  ];
  for (const [x, y, a] of corners) {
    ctx.beginPath();
    ctx.arc(x, y, 16, a, a + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  const m = PITCH.margin;
  const mouth = goalMouth();
  for (const side of [0, 1]) {
    const x0 = side === 0 ? m - PITCH.goalDepth : PITCH.width - m;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x0, mouth.top, PITCH.goalDepth, mouth.bottom - mouth.top);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0, mouth.top, PITCH.goalDepth, mouth.bottom - mouth.top);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let gx = x0 + 8; gx < x0 + PITCH.goalDepth; gx += 8) {
      ctx.beginPath();
      ctx.moveTo(gx, mouth.top);
      ctx.lineTo(gx, mouth.bottom);
      ctx.stroke();
    }
    for (let gy = mouth.top + 10; gy < mouth.bottom; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(x0, gy);
      ctx.lineTo(x0 + PITCH.goalDepth, gy);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(side === 0 ? m : PITCH.width - m, mouth.top, 5, 0, Math.PI * 2);
    ctx.arc(side === 0 ? m : PITCH.width - m, mouth.bottom, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, isActive, hasBall) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 5, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const team = TEAMS[p.team];
  // Active-player ring and marker.
  if (isActive) {
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30);
    ctx.lineTo(p.x - 7, p.y - 42);
    ctx.lineTo(p.x + 7, p.y - 42);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = team.colour;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.fx * 12, p.y + p.fy * 12);
  ctx.stroke();
  // Number.
  ctx.fillStyle = team.text;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  if (hasBall) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 5, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (speed > 200) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 22, ball.y - (ball.vy / speed) * 22);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function banner(ctx, lines, sub) {
  ctx.fillStyle = 'rgba(6, 32, 18, 0.72)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);
  ctx.textAlign = 'center';
  let y = PITCH.height / 2 - 40;
  for (const [text, size, colour] of lines) {
    ctx.fillStyle = colour;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    ctx.fillText(text, PITCH.width / 2, y);
    y += size + 18;
  }
  if (sub) {
    ctx.fillStyle = '#d9ffe6';
    ctx.font = '16px system-ui, sans-serif';
    const words = sub.split('\n');
    for (const w of words) {
      ctx.fillText(w, PITCH.width / 2, y + 6);
      y += 24;
    }
  }
}

export function drawGame(ctx, match, view) {
  if (match.phase === 'goal' && lastPhase !== 'goal') {
    spawnConfetti(match.lastGoalTeam);
  }
  lastPhase = match.phase;
  drawPitch(ctx);
  drawGoals(ctx);

  // Charge meter above the controlled player.
  const active = match.players[match.activeIndex];
  for (const p of match.players) {
    drawPlayer(ctx, p, p === active && match.phase === 'play', match.ball.owner === p);
  }
  drawBall(ctx, match.ball);

  if (match.phase === 'goal') {
    const dt = 1 / 60;
    for (const c of confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.colour;
      ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.6);
      ctx.restore();
    }
    const team = match.lastGoalTeam === 'home' ? TEAMS.home : TEAMS.away;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('GOAL!', PITCH.width / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(team.name, PITCH.width / 2, 235);
    ctx.fillStyle = '#d9ffe6';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`${match.score.home} — ${match.score.away}`, PITCH.width / 2, 270);
  }

  if (match.phase === 'countdown') {
    const n = Math.ceil(match.phaseTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6, 32, 18, 0.45)';
    ctx.fillRect(0, 0, PITCH.width, PITCH.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText(match.phaseTimer > 0.6 ? String(n) : 'KICK OFF!', PITCH.width / 2, PITCH.height / 2 + 30);
  }

  if (match.phase === 'title') {
    banner(
      ctx,
      [
        ['HARBOR CITY STRIKERS', 44, '#ffd94a'],
        ['vs  Riverside Rovers', 24, '#ffffff'],
      ],
      'A two-minute street-football match. Outscore the Rovers before the whistle.\n\nMove: WASD or Arrow keys    Shoot: hold SPACE, release to strike\nPass: X or click the pitch    Sprint: Shift    Switch player: click a teammate\n\nPress ENTER or click to kick off    M: mute',
    );
  }

  if (match.phase === 'fulltime') {
    const home = match.score.home;
    const away = match.score.away;
    const result =
      home > away ? 'HARBOR CITY WINS!' : home < away ? 'RIVERSIDE WINS' : 'A HARD-FOUGHT DRAW';
    banner(
      ctx,
      [
        ['FULL TIME', 52, '#ffd94a'],
        [result, 28, '#ffffff'],
        [`${TEAMS.home.short} ${home} — ${away} ${TEAMS.away.short}`, 30, '#d9ffe6'],
      ],
      `Shots: Harbor ${match.shotCount.home}   Riverside ${match.shotCount.away}\n\nPress R or click to play again`,
    );
  }

  // Shot-charge meter.
  if (view.charge > 0.02 && match.phase === 'play' && active) {
    const w = 54;
    const x = active.x - w / 2;
    const y = active.y - 46;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, 10);
    ctx.fillStyle = view.charge > 0.66 ? '#ff5a3c' : view.charge > 0.33 ? '#ffd94a' : '#7ee787';
    ctx.fillRect(x, y, w * view.charge, 6);
  }
}
