import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BALL_RADIUS,
  DIFFICULTY_PROFILES,
  GOAL_HEIGHT,
  PITCH_HALF_X,
  PITCH_HALF_Z,
  computeBotDecision,
  computePassVelocity,
  computeShotVelocity,
  createFormationSlots,
  createInitialBall,
  createInitialPlayers,
  detectGoal,
  detectOutOfBounds,
  evaluateMatchOutcome,
  evaluateTackleFoul,
  findBestPassTarget,
  findOffsidePlayerIds,
  isInsidePenaltyBox,
} from './rules';
import { deriveShortName } from './types';

test('detectGoal identifies home and away goals and ignores over-bar or wide shots', () => {
  assert.equal(detectGoal({ x: PITCH_HALF_X + BALL_RADIUS, y: 1.0, z: 0 }), 'home');
  assert.equal(detectGoal({ x: -PITCH_HALF_X - BALL_RADIUS, y: 1.0, z: 2.0 }), 'away');
  assert.equal(detectGoal({ x: PITCH_HALF_X + 0.5, y: GOAL_HEIGHT + 0.2, z: 0 }), null);
  assert.equal(detectGoal({ x: PITCH_HALF_X + 0.5, y: 1.0, z: 5.5 }), null);
  assert.equal(detectGoal({ x: 10, y: 0.24, z: 0 }), null);
});

test('detectOutOfBounds distinguishes throw-in, corner, and goal kick cleanly', () => {
  // Sideline out touched by home -> throwin for away
  const throwIn = detectOutOfBounds({
    x: 5,
    y: 0.24,
    z: PITCH_HALF_Z + 0.5,
    lastTouchTeam: 'home',
  });
  assert.equal(throwIn?.type, 'throwin');
  assert.equal(throwIn?.awardedTeam, 'away');

  // Endline out over away line touched by away defender -> corner for home
  const corner = detectOutOfBounds({
    x: PITCH_HALF_X + 0.5,
    y: 0.5,
    z: 8,
    lastTouchTeam: 'away',
  });
  assert.equal(corner?.type, 'corner');
  assert.equal(corner?.awardedTeam, 'home');

  // Endline out over away line touched by home attacker -> goal kick for away
  const goalKick = detectOutOfBounds({
    x: PITCH_HALF_X + 0.5,
    y: 0.5,
    z: -8,
    lastTouchTeam: 'home',
  });
  assert.equal(goalKick?.type, 'goalkick');
  assert.equal(goalKick?.awardedTeam, 'away');

  // Goal itself is NOT out of bounds
  const isGoal = detectOutOfBounds({
    x: PITCH_HALF_X + 0.5,
    y: 1.0,
    z: 0,
    lastTouchTeam: 'home',
  });
  assert.equal(isGoal, null);
});

test('evaluateMatchOutcome resolves victory, defeat, and draw accurately', () => {
  assert.equal(evaluateMatchOutcome({ homeScore: 3, awayScore: 1 }), 'victory');
  assert.equal(evaluateMatchOutcome({ homeScore: 0, awayScore: 2 }), 'defeat');
  assert.equal(evaluateMatchOutcome({ homeScore: 2, awayScore: 2 }), 'draw');
});

test('computeShotVelocity scales speed and loft within realistic calibrated range', () => {
  const lowShot = computeShotVelocity(15, 0, 1, 0, 0.2, PITCH_HALF_X);
  const highShot = computeShotVelocity(15, 0, 1, 0, 1.0, PITCH_HALF_X);

  assert.ok(highShot.vx > lowShot.vx);
  assert.ok(highShot.vy > lowShot.vy);
  assert.ok(highShot.vx <= 23.5);
});

test('computePassVelocity leads moving receiver at calibrated speed', () => {
  const vel = computePassVelocity(0, 0, 10, 0, 0, 5);
  assert.ok(vel.vx > 0);
  assert.ok(vel.vz > 0);
  assert.ok(Math.hypot(vel.vx, vel.vz) <= 16);
});

test('findBestPassTarget picks open forward teammate over behind goalkeeper', () => {
  const players = createInitialPlayers(3);
  const homeMid = players.find((p) => p.team === 'home' && p.role === 'defender')!;
  const homeTeammates = players.filter((p) => p.team === 'home');
  const best = findBestPassTarget(homeMid, homeTeammates, 1, 0);
  assert.ok(best !== null);
  assert.equal(best.role, 'forward');
});

test('custom team formation & shortName derivation work cleanly', () => {
  assert.equal(deriveShortName('Galatasaray SK'), 'GAS');
  assert.equal(deriveShortName('Anadolu Yıldızları'), 'ANY');
  assert.equal(deriveShortName('Kartal'), 'KAR');
  const slots = createFormationSlots(4, 'home', 'attack');
  assert.equal(slots.length, 4);
});

test('smart AI bots shoot when in range, dive as goalkeeper, and scale with difficulty', () => {
  const players = createInitialPlayers(3);
  const ball = createInitialBall();

  const awayForward = players.find((p) => p.team === 'away' && p.role === 'forward')!;
  awayForward.x = -16;
  awayForward.z = 1;
  ball.x = -16;
  ball.z = 1;
  ball.ownerId = awayForward.id;

  const shootDecision = computeBotDecision(awayForward, players, ball, 'medium', true);
  assert.equal(shootDecision.action, 'shoot');
  assert.ok(shootDecision.shotPower > 0.5);

  const homeGk = players.find((p) => p.team === 'home' && p.role === 'gk')!;
  homeGk.z = -1.5;
  ball.ownerId = null;
  ball.x = -18;
  ball.z = 2.4;
  ball.vx = -22;
  ball.vz = 1.0;

  const gkDecision = computeBotDecision(homeGk, players, ball, 'hard', false);
  assert.equal(gkDecision.action, 'dive');

  assert.ok(DIFFICULTY_PROFILES.hard.botSpeedMultiplier > DIFFICULTY_PROFILES.easy.botSpeedMultiplier);
});

test('squad formations support 5v5, 7v7, 11v11 and coop/versus 2-player slots', () => {
  const f11 = createFormationSlots(11, 'home', 'balanced');
  assert.equal(f11.length, 11);

  const coopPlayers = createInitialPlayers(7, 'balanced', 'balanced', 'coop');
  assert.equal(coopPlayers.length, 14);
  const homeHumans = coopPlayers.filter((p) => p.team === 'home' && p.isHumanControlled);
  assert.equal(homeHumans.length, 2);
  assert.ok(homeHumans.some((p) => p.humanSlot === 1));
  assert.ok(homeHumans.some((p) => p.humanSlot === 2));

  const versusPlayers = createInitialPlayers(5, 'attack', 'defense', 'versus');
  assert.equal(versusPlayers.length, 10);
  const p1 = versusPlayers.find((p) => p.humanSlot === 1);
  const p2 = versusPlayers.find((p) => p.humanSlot === 2);
  assert.equal(p1?.team, 'home');
  assert.equal(p2?.team, 'away');
});

test('FIFA goalkeeper holds calm angle-bisector zone and off-ball bots do not clump', () => {
  const players = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const ball = createInitialBall();
  ball.x = 12;
  ball.z = 8;

  const homeGk = players.find((p) => p.team === 'home' && p.role === 'gk')!;
  const gkDecision = computeBotDecision(homeGk, players, ball, 'medium', false);
  // GK stays near own goal box on angle bisector instead of sprinting into midfield
  assert.ok(gkDecision.targetX < -PITCH_HALF_X + 3.5);

  const homeDef = players.find((p) => p.team === 'home' && p.role === 'defender')!;
  const defDecision = computeBotDecision(homeDef, players, ball, 'medium', false);
  assert.ok(defDecision.targetX < ball.x - 4);
});

test('bots actively pass forward or laterally when open or after holding ball', () => {
  const players = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const ball = createInitialBall();

  // Away defender holds the ball in own half for 0.6s -> should pass to open midfielder/forward
  const awayDef = players.find((p) => p.team === 'away' && p.role === 'defender')!;
  awayDef.x = 17;
  awayDef.z = 5;
  awayDef.dribbleTimer = 0.65;
  ball.x = awayDef.x;
  ball.z = awayDef.z;
  ball.ownerId = awayDef.id;

  const passDecision = computeBotDecision(awayDef, players, ball, 'easy', true);
  assert.equal(passDecision.action, 'pass');

  // Pressured midfielder should pass cleanly to open forward
  const awayMid = players.find((p) => p.team === 'away' && p.role === 'midfielder')!;
  const homePresser = players.find((p) => p.team === 'home' && p.role === 'forward')!;
  awayMid.x = 8;
  awayMid.z = 0;
  awayMid.dribbleTimer = 0.1;
  homePresser.x = 5.5;
  homePresser.z = 1.0;
  ball.x = awayMid.x;
  ball.z = awayMid.z;
  ball.ownerId = awayMid.id;

  const pressuredPass = computeBotDecision(awayMid, players, ball, 'medium', true);
  assert.equal(pressuredPass.action, 'pass');
});

test('forward-aimed pass never turns backward and attacking striker drives toward goal', () => {
  const players = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const ball = createInitialBall();

  // Home striker is furthest forward, facing +X toward away goal; teammates are all behind
  const homeForward = players.find((p) => p.team === 'home' && p.role === 'forward')!;
  homeForward.x = 12;
  homeForward.z = 0;
  const homeTeammates = players.filter((p) => p.team === 'home');

  // With forward cone minAlignment = 0.12, should return null rather than picking a defender behind
  const forwardTarget = findBestPassTarget(homeForward, homeTeammates, 1, 0, [], 0.12);
  assert.equal(forwardTarget, null);

  // When away striker is dribbling cleanly toward home goal at x = -8, they should not turn back to pass
  const awayForward = players.find((p) => p.team === 'away' && p.role === 'forward')!;
  awayForward.x = 4;
  awayForward.z = 0;
  awayForward.dribbleTimer = 1.2;
  ball.x = awayForward.x;
  ball.z = awayForward.z;
  ball.ownerId = awayForward.id;

  const decision = computeBotDecision(awayForward, players, ball, 'medium', true);
  assert.notEqual(decision.action, 'pass');
});

test('off-ball teammates sprint ahead toward goal for passes instead of trailing behind carrier', () => {
  // 3v3: human forward carries ball at x = 8, z = 3 -> teammate (#4) must sprint ahead toward +X goal in open lane
  const players3 = createInitialPlayers(3, 'balanced', 'balanced', 'solo');
  const ball3 = createInitialBall();
  const humanFwd = players3.find((p) => p.team === 'home' && p.role === 'forward')!;
  const mate3 = players3.find((p) => p.team === 'home' && p.role === 'defender')!;
  humanFwd.x = 8;
  humanFwd.z = 3;
  ball3.x = 8;
  ball3.z = 3;
  ball3.ownerId = humanFwd.id;
  ball3.lastTouchTeam = 'home';

  // Even if isTeamChaser flag were true, teammate of ball owner must NOT chase the carrier
  const mate3Decision = computeBotDecision(mate3, players3, ball3, 'medium', true);
  assert.ok(mate3Decision.targetX > humanFwd.x + 4, `expected targetX ahead of carrier, got ${mate3Decision.targetX}`);
  assert.ok(mate3Decision.targetZ < 0, `expected opposite flank lane (< 0), got ${mate3Decision.targetZ}`);

  // 5v5: human forward at x = 6, z = 0 -> primary runner (midfielder #8) pushes ahead of ball
  const players5 = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const ball5 = createInitialBall();
  const fwd5 = players5.find((p) => p.team === 'home' && p.role === 'forward')!;
  const mid5 = players5.find((p) => p.team === 'home' && p.role === 'midfielder')!;
  fwd5.x = 6;
  fwd5.z = 0;
  ball5.x = 6;
  ball5.z = 0;
  ball5.ownerId = fwd5.id;
  ball5.lastTouchTeam = 'home';

  const mid5Decision = computeBotDecision(mid5, players5, ball5, 'medium', false);
  assert.ok(mid5Decision.targetX > fwd5.x + 4, `expected mid targetX ahead of ball, got ${mid5Decision.targetX}`);

  // Symmetric check for away team attacking toward -X
  const awayFwd = players3.find((p) => p.team === 'away' && p.role === 'forward')!;
  const awayMate = players3.find((p) => p.team === 'away' && p.role === 'defender')!;
  awayFwd.x = -8;
  awayFwd.z = -3;
  ball3.x = -8;
  ball3.z = -3;
  ball3.ownerId = awayFwd.id;
  ball3.lastTouchTeam = 'away';

  const awayMateDecision = computeBotDecision(awayMate, players3, ball3, 'medium', false);
  assert.ok(awayMateDecision.targetX < awayFwd.x - 4, `expected away runner ahead toward -X goal, got ${awayMateDecision.targetX}`);
});

test('realistic football rules detect offside, penalty box, and reckless rear fouls', () => {
  assert.equal(isInsidePenaltyBox(PITCH_HALF_X - 4, 2, 'away'), true);
  assert.equal(isInsidePenaltyBox(0, 0, 'away'), false);
  assert.equal(isInsidePenaltyBox(-PITCH_HALF_X + 4, -3, 'home'), true);

  const players = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const homeMid = players.find((p) => p.team === 'home' && p.role === 'midfielder')!;
  const homeFwd = players.find((p) => p.team === 'home' && p.role === 'forward')!;
  homeMid.x = 6;
  // Away defenders sit around x = 17, GK at x = 26 -> second-last opponent is 17
  homeFwd.x = 22;
  const offsides = findOffsidePlayerIds(
    homeMid,
    players.filter((p) => p.team === 'home'),
    players.filter((p) => p.team === 'away'),
    homeMid.x,
  );
  assert.ok(offsides.includes(homeFwd.id));

  // Reckless rear challenge inside away penalty box -> penalty!
  const carrier = { x: PITCH_HALF_X - 4, z: 1, facing: 0, team: 'home' as const };
  const tackler = { x: PITCH_HALF_X - 5, z: 1, vx: 6.5, vz: 0, team: 'away' as const };
  assert.equal(evaluateTackleFoul(tackler, carrier, 6.5, 0.1), 'penalty');
  // Clean frontal tackle -> no foul
  const frontTackler = { x: PITCH_HALF_X - 3, z: 1, vx: -6.5, vz: 0, team: 'away' as const };
  assert.equal(evaluateTackleFoul(frontTackler, carrier, 6.5, 0.1), null);
});




