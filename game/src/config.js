// Kampung Kickoff — configuration: pitch, teams, match rules.
// All sizes in logical canvas pixels (960 x 600).
export const W = 960;
export const H = 600;

// Pitch: green area inside the stands.
export const PITCH = { x: 48, y: 64, w: 864, h: 472 };
export const GOAL = { depth: 26, mouth: 150 }; // mouth height, centred vertically
export const GOAL_Y0 = H / 2 - GOAL.mouth / 2;
export const GOAL_Y1 = H / 2 + GOAL.mouth / 2;

export const MATCH_SECONDS = 120;
export const GOAL_PAUSE_SECONDS = 2.4;

export const PLAYER_R = 13;
export const BALL_R = 7;

export const TEAMS = {
  home: { name: 'Kampung FC', short: 'KPG', kit: '#e23b3b', trim: '#ffffff', attack: +1 },
  away: { name: 'Pasar United', short: 'PSR', kit: '#2b6fe3', trim: '#ffd23b', attack: -1 },
};

// Formation spots (fractions of pitch, x from the team's own goal).
// 5v5: 1 goalkeeper, 2 defenders, 2 forwards.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.50 },
  { role: 'DF', x: 0.28, y: 0.28 },
  { role: 'DF', x: 0.28, y: 0.72 },
  { role: 'FW', x: 0.55, y: 0.32 },
  { role: 'FW', x: 0.55, y: 0.68 },
];

export const TUNING = {
  walkSpeed: 165,
  sprintSpeed: 235,
  aiSpeed: 175,
  gkSpeed: 185,
  staminaDrain: 26, // per second while sprinting
  staminaRegen: 13, // per second while not sprinting
  ballFriction: 0.55, // velocity retained per second (exponential damp)
  ballMaxSpeed: 900,
  dribblePush: 1.15,
  passSpeed: 430,
  shootSpeed: 640,
  shootRise: 300, // ball z velocity on a shot
  gravity: 520, // ball z gravity
  crossbarZ: 55, // ball must be below this to count as a goal
  kickCooldown: 0.22,
};
