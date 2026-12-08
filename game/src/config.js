// Harbor City Strikers — pitch and match constants.
// Everything here is original: team names, colours and numbers are invented
// for this game and are not taken from any real club or commercial game.

export const MATCH_SECONDS = 120;

export const PITCH = {
  width: 960,
  height: 600,
  margin: 46,
  goalWidth: 170,
  goalDepth: 30,
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Harbor City Strikers',
    short: 'HARBOR',
    colour: '#19b8c9',
    dark: '#0d7d8c',
    text: '#eafcff',
  },
  away: {
    key: 'away',
    name: 'Riverside Rovers',
    short: 'RIVERSIDE',
    colour: '#ff7a3c',
    dark: '#c24e12',
    text: '#fff3e8',
  },
};

// Formation slots as fractions of the pitch (x from own goal to enemy goal,
// y across the pitch). Each side fields a keeper plus four outfield players.
export const FORMATION = [
  { role: 'keeper', x: 0.05, y: 0.5 },
  { role: 'defender', x: 0.28, y: 0.24 },
  { role: 'defender', x: 0.28, y: 0.76 },
  { role: 'midfield', x: 0.52, y: 0.38 },
  { role: 'forward', x: 0.68, y: 0.62 },
];

export const PLAYER_NUMBERS = [1, 4, 5, 8, 9];

export const PHYSICS = {
  playerRadius: 15,
  ballRadius: 8,
  playerSpeed: 235,
  sprintMultiplier: 1.45,
  ballFriction: 0.985,
  ballStop: 6,
  kickPower: 460,
  shootPower: 720,
  passPower: 520,
  stealRadius: 30,
  aiReaction: 0.12,
};
