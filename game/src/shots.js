// Screenshot states: ?shot=start | play | goal | end (with optional &seed=).
// Each one arranges a fixed, readable moment of the match so the screenshots
// are reproducible renders of the game's own code, never staged images.
// The simulation is paused in these states; the game still draws normally.

import { MATCH_SECONDS, PITCH } from './config.js';
import { resetPositions, startMatch } from './world.js';

function placePlayers(match, spots) {
  // spots: array of [playerIndex, x, y]
  for (const [i, x, y] of spots) {
    const p = match.players[i];
    p.x = x;
    p.y = y;
    p.fx = p.team === 'home' ? 1 : -1;
    p.fy = 0;
  }
}

export function applyShot(match, name) {
  if (name === 'start') {
    match.phase = 'title';
    resetPositions(match, 'home');
    return true;
  }
  if (name === 'play') {
    startMatch(match);
    match.phase = 'play';
    match.clock = 83; // 01:23 left, score 1-0 to Harbor
    match.score.home = 1;
    match.score.away = 0;
    match.shotCount.home = 4;
    match.shotCount.away = 2;
    resetPositions(match, 'home');
    // A midfield tussle: the Harbor forward has just received the ball.
    placePlayers(match, [
      [4, 620, 300],
      [3, 540, 210],
      [2, 470, 430],
      [1, 330, 160],
      [0, 80, 300],
      [9, 660, 330],
      [8, 590, 420],
      [7, 700, 190],
      [6, 420, 320],
      [5, 880, 300],
    ]);
    const carrier = match.players[4];
    match.ball.owner = carrier;
    match.ball.x = carrier.x + 22;
    match.ball.y = carrier.y;
    match.activeIndex = 4;
    return true;
  }
  if (name === 'goal') {
    startMatch(match);
    match.phase = 'goal';
    match.phaseTimer = 2.0;
    match.clock = 61;
    match.score.home = 2;
    match.score.away = 1;
    match.lastGoalTeam = 'home';
    match.goalScorer = 'Harbor City Strikers';
    match.shotCount.home = 6;
    match.shotCount.away = 3;
    resetPositions(match, 'home');
    match.ball.owner = null;
    match.ball.x = PITCH.width - PITCH.margin - 12;
    match.ball.y = PITCH.height / 2 - 20;
    match.ball.vx = 0;
    match.ball.vy = 0;
    return true;
  }
  if (name === 'end') {
    startMatch(match);
    match.phase = 'fulltime';
    match.clock = 0;
    match.score.home = 3;
    match.score.away = 2;
    match.shotCount.home = 9;
    match.shotCount.away = 7;
    resetPositions(match, 'home');
    match.ball.owner = null;
    match.ball.x = PITCH.width / 2;
    match.ball.y = PITCH.height / 2;
    return true;
  }
  return false;
}

export { MATCH_SECONDS };
