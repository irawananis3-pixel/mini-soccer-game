// Kampung Kickoff — screenshot scenes.
// ?shot=start|play|goal|end&seed=N composes a frozen frame of the real game
// for screenshots/: the same code path as play, just a fixed setup.
import { PITCH } from './config.js';
import { mulberry32 } from './rng.js';
import { makeBall, makePlayer } from './physics.js';

function formationPlayers(rng, spread) {
  // Returns 10 players in kickoff formation with a little jitter.
  const spots = [
    { team: 'home', role: 'GK', x: 0.05, y: 0.5 },
    { team: 'home', role: 'DF', x: 0.3, y: 0.28 },
    { team: 'home', role: 'DF', x: 0.3, y: 0.72 },
    { team: 'home', role: 'FW', x: 0.55, y: 0.32 },
    { team: 'home', role: 'FW', x: 0.55, y: 0.68 },
    { team: 'away', role: 'GK', x: 0.95, y: 0.5 },
    { team: 'away', role: 'DF', x: 0.7, y: 0.28 },
    { team: 'away', role: 'DF', x: 0.7, y: 0.72 },
    { team: 'away', role: 'FW', x: 0.45, y: 0.32 },
    { team: 'away', role: 'FW', x: 0.45, y: 0.68 },
  ];
  return spots.map((s) => {
    const x = PITCH.x + s.x * PITCH.w + (rng() - 0.5) * spread;
    const y = PITCH.y + s.y * PITCH.h + (rng() - 0.5) * spread;
    const p = makePlayer(s.team, s.role, x, y);
    p.homeX = x;
    p.homeY = y;
    return p;
  });
}

// Compose a frozen scene into the game object. Returns the state to show.
export function applyShot(game, shot, seed) {
  const rng = mulberry32(seed || 1);
  const ball = makeBall();
  if (shot === 'start') {
    game.players = formationPlayers(rng, 10);
    ball.x = PITCH.x + PITCH.w / 2;
    ball.y = PITCH.y + PITCH.h / 2;
    game.ball = ball;
    game.score = { home: 0, away: 0 };
    game.clock = 120;
    game.state = 'title';
    game.controlled = game.players[3];
    return 'title';
  }
  if (shot === 'play') {
    game.players = formationPlayers(rng, 90);
    // A lively mid-play moment: the home forward has the ball near the box.
    const fw = game.players[3];
    fw.x = PITCH.x + PITCH.w * 0.72;
    fw.y = PITCH.y + PITCH.h * 0.42;
    ball.x = fw.x + 22;
    ball.y = fw.y + 8;
    ball.vx = 190;
    ball.vy = 40;
    ball.lastTouch = 'home';
    game.ball = ball;
    game.score = { home: 1, away: 0 };
    game.clock = 67;
    game.state = 'play';
    game.controlled = fw;
    return 'play';
  }
  if (shot === 'goal') {
    game.players = formationPlayers(rng, 70);
    // The ball is inside the right net; the scorer runs toward the corner.
    const fw = game.players[4];
    fw.x = PITCH.x + PITCH.w * 0.8;
    fw.y = PITCH.y + PITCH.h * 0.75;
    ball.x = PITCH.x + PITCH.w + 12;
    ball.y = PITCH.y + PITCH.h / 2 - 12;
    ball.lastTouch = 'home';
    game.ball = ball;
    game.score = { home: 2, away: 1 };
    game.clock = 34;
    game.state = 'goal';
    game.goalTimer = 1.2;
    game.goalScorer = 'home';
    game.excitement = 1;
    game.controlled = fw;
    return 'goal';
  }
  // end
  game.players = formationPlayers(rng, 40);
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  game.ball = ball;
  game.score = { home: 2, away: 1 };
  game.clock = 0;
  game.state = 'fulltime';
  game.controlled = game.players[3];
  return 'fulltime';
}
