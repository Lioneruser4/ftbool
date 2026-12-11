import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BALL_RADIUS,
  DIFFICULTY_PROFILES,
  GOAL_HEIGHT,
  PITCH_HALF_X,
  PITCH_HALF_Z,
  computeBotDecision,
  computeLoftedPassVelocity,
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
  assert.equal(detectGoal({ x: PITCH_HALF_X + 0.5, y: 1.0, z: 6.2 }), null);
  assert.equal(detectGoal({ x: 10, y: 0.24, z: 0 }), null);
});

test('detectOutOfBounds distinguishes throw-in, corner, and goal kick cleanly', () => {
  const throwIn = detectOutOfBounds({
    x: 5,
    y: 0.24,
    z: PITCH_HALF_Z + 0.5,
    lastTouchTeam: 'home',
  });
  assert.equal(throwIn?.type, 'throwin');
  assert.equal(throwIn?.awardedTeam, 'away');

  const corner = detectOutOfBounds({
    x: PITCH_HALF_X + 0.5,
    y: 0.5,
    z: 10,
    lastTouchTeam: 'away',
  });
  assert.equal(corner?.type, 'corner');
  assert.equal(corner?.awardedTeam, 'home');

  const goalKick = detectOutOfBounds({
    x: PITCH_HALF_X + 0.5,
    y: 0.5,
    z: -10,
    lastTouchTeam: 'home',
  });
  assert.equal(goalKick?.type, 'goalkick');
  assert.equal(goalKick?.awardedTeam, 'away');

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

test('computeShotVelocity scales speed and loft within realistic PES/FIFA range', () => {
  const lowShot = computeShotVelocity(28, 0, 1, 0, 0.2, PITCH_HALF_X);
  const highShot = computeShotVelocity(28, 0, 1, 0, 1.0, PITCH_HALF_X);

  assert.ok(highShot.vx > lowShot.vx);
  assert.ok(highShot.vy > lowShot.vy);
  assert.ok(highShot.vx <= 26);
});

test('computePassVelocity and computeLoftedPassVelocity produce calibrated ground and aerial passes', () => {
  const vel = computePassVelocity(0, 0, 14, 0, 0, 5);
  assert.ok(vel.vx > 0);
  assert.ok(vel.vz > 0);
  assert.ok(Math.hypot(vel.vx, vel.vz) <= 19);

  const lofted = computeLoftedPassVelocity(-40, 0, 12, 10, 4, 0);
  assert.ok(lofted.vx > 0);
  assert.ok(lofted.vz > 0);
  assert.ok(lofted.vy >= 6.4, `expected aerial vy >= 6.4, got ${lofted.vy}`);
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
  awayForward.x = -PITCH_HALF_X + 14;
  awayForward.z = 1;
  ball.x = awayForward.x;
  ball.z = 1;
  ball.ownerId = awayForward.id;

  const shootDecision = computeBotDecision(awayForward, players, ball, 'medium', true);
  assert.equal(shootDecision.action, 'shoot');
  assert.ok(shootDecision.shotPower > 0.5);

  const homeGk = players.find((p) => p.team === 'home' && p.role === 'gk')!;
  homeGk.z = -1.5;
  ball.ownerId = null;
  ball.x = -PITCH_HALF_X + 10;
  ball.z = 2.4;
  ball.vx = -22;
  ball.vz = 1.0;

  const gkDecision = computeBotDecision(homeGk, players, ball, 'hard', false);
  assert.equal(gkDecision.action, 'dive');

  assert.ok(DIFFICULTY_PROFILES.hard.botSpeedMultiplier > DIFFICULTY_PROFILES.easy.botSpeedMultiplier);
});

test('goalkeeper distributes via lofted aerial pass to near or far teammate and never kicks to opponent', () => {
  const players = createInitialPlayers(11, 'balanced', 'balanced', 'solo');
  const ball = createInitialBall();
  const homeGk = players.find((p) => p.team === 'home' && p.role === 'gk')!;
  ball.x = homeGk.x;
  ball.z = homeGk.z;
  ball.ownerId = homeGk.id;

  // Opponent forward pressing just outside box
  const awayStriker = players.find((p) => p.team === 'away' && p.role === 'forward' && p.number === 9)!;
  awayStriker.x = homeGk.x + 9.0;
  awayStriker.z = 0.5;

  const longDecision = computeBotDecision(homeGk, players, ball, 'medium', false, 0.25);
  assert.equal(longDecision.action, 'lofted_pass');
  assert.ok(longDecision.targetX > homeGk.x + 18, `expected long target upfield, got ${longDecision.targetX}`);

  // When no presser is near and roll favors near/medium option, picks an open teammate (not own feet, not opponent)
  awayStriker.x = 12;
  const nearOrMedDecision = computeBotDecision(homeGk, players, ball, 'medium', false, 0.85);
  assert.ok(nearOrMedDecision.action === 'pass' || nearOrMedDecision.action === 'lofted_pass');
  assert.ok(
    Math.hypot(nearOrMedDecision.targetX - homeGk.x, nearOrMedDecision.targetZ - homeGk.z) >= 8.0,
    'GK must never kick ball right in front of own feet',
  );
});

test('squad formations support 5v5, 7v7, spacious 11v11 and coop/versus 2-player slots', () => {
  assert.ok(PITCH_HALF_X >= 44 && PITCH_HALF_Z >= 28, 'pitch must be full-scale for 11v11');
  const f11 = createFormationSlots(11, 'home', 'balanced');
  assert.equal(f11.length, 11);
  const maxWidthZ = Math.max(...f11.map((s) => Math.abs(s.z)));
  assert.ok(maxWidthZ >= 18, '11v11 should utilize wide flanks');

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
  ball.x = 18;
  ball.z = 10;

  const homeGk = players.find((p) => p.team === 'home' && p.role === 'gk')!;
  const gkDecision = computeBotDecision(homeGk, players, ball, 'medium', false);
  assert.ok(gkDecision.targetX < -PITCH_HALF_X + 5.0);

  const homeDef = players.find((p) => p.team === 'home' && p.role === 'defender')!;
  const defDecision = computeBotDecision(homeDef, players, ball, 'medium', false);
  assert.ok(defDecision.targetX < ball.x - 4);
});

test('bots actively pass forward or laterally when open or after holding ball', () => {
  const players = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const ball = createInitialBall();

  const awayDef = players.find((p) => p.team === 'away' && p.role === 'defender')!;
  awayDef.x = 27;
  awayDef.z = 8;
  awayDef.dribbleTimer = 0.95;
  ball.x = awayDef.x;
  ball.z = awayDef.z;
  ball.ownerId = awayDef.id;

  const passDecision = computeBotDecision(awayDef, players, ball, 'easy', true);
  assert.ok(passDecision.action === 'pass' || passDecision.action === 'lofted_pass');

  const awayMid = players.find((p) => p.team === 'away' && p.role === 'midfielder')!;
  const homePresser = players.find((p) => p.team === 'home' && p.role === 'forward')!;
  awayMid.x = 14;
  awayMid.z = 0;
  awayMid.dribbleTimer = 0.1;
  homePresser.x = 11.2;
  homePresser.z = 1.0;
  ball.x = awayMid.x;
  ball.z = awayMid.z;
  ball.ownerId = awayMid.id;

  const pressuredPass = computeBotDecision(awayMid, players, ball, 'medium', true);
  assert.ok(pressuredPass.action === 'pass' || pressuredPass.action === 'lofted_pass');
});

test('forward-aimed pass never turns backward and attacking striker drives toward goal', () => {
  const players = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const ball = createInitialBall();

  const homeForward = players.find((p) => p.team === 'home' && p.role === 'forward')!;
  homeForward.x = 18;
  homeForward.z = 0;
  const homeTeammates = players.filter((p) => p.team === 'home');

  const forwardTarget = findBestPassTarget(homeForward, homeTeammates, 1, 0, [], 0.12);
  assert.equal(forwardTarget, null);

  const awayForward = players.find((p) => p.team === 'away' && p.role === 'forward')!;
  awayForward.x = 4;
  awayForward.z = 0;
  awayForward.dribbleTimer = 1.5;
  ball.x = awayForward.x;
  ball.z = awayForward.z;
  ball.ownerId = awayForward.id;

  const decision = computeBotDecision(awayForward, players, ball, 'medium', true);
  assert.notEqual(decision.action, 'pass');
});

test('off-ball teammates sprint ahead toward goal for passes instead of trailing behind carrier', () => {
  const players3 = createInitialPlayers(3, 'balanced', 'balanced', 'solo');
  const ball3 = createInitialBall();
  const humanFwd = players3.find((p) => p.team === 'home' && p.role === 'forward')!;
  const mate3 = players3.find((p) => p.team === 'home' && p.role === 'defender')!;
  humanFwd.x = 12;
  humanFwd.z = 5;
  ball3.x = 12;
  ball3.z = 5;
  ball3.ownerId = humanFwd.id;
  ball3.lastTouchTeam = 'home';

  const mate3Decision = computeBotDecision(mate3, players3, ball3, 'medium', true);
  assert.ok(mate3Decision.targetX > humanFwd.x + 5, `expected targetX ahead of carrier, got ${mate3Decision.targetX}`);
  assert.ok(mate3Decision.targetZ < 0, `expected opposite flank lane (< 0), got ${mate3Decision.targetZ}`);

  const players5 = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const ball5 = createInitialBall();
  const fwd5 = players5.find((p) => p.team === 'home' && p.role === 'forward')!;
  const mid5 = players5.find((p) => p.team === 'home' && p.role === 'midfielder')!;
  fwd5.x = 10;
  fwd5.z = 0;
  ball5.x = 10;
  ball5.z = 0;
  ball5.ownerId = fwd5.id;
  ball5.lastTouchTeam = 'home';

  const mid5Decision = computeBotDecision(mid5, players5, ball5, 'medium', false);
  assert.ok(mid5Decision.targetX > fwd5.x + 5, `expected mid targetX ahead of ball, got ${mid5Decision.targetX}`);

  const awayFwd = players3.find((p) => p.team === 'away' && p.role === 'forward')!;
  const awayMate = players3.find((p) => p.team === 'away' && p.role === 'defender')!;
  awayFwd.x = -12;
  awayFwd.z = -5;
  ball3.x = -12;
  ball3.z = -5;
  ball3.ownerId = awayFwd.id;
  ball3.lastTouchTeam = 'away';

  const awayMateDecision = computeBotDecision(awayMate, players3, ball3, 'medium', false);
  assert.ok(awayMateDecision.targetX < awayFwd.x - 5, `expected away runner ahead toward -X goal, got ${awayMateDecision.targetX}`);
});

test('realistic football rules detect offside, penalty box, and reckless rear fouls', () => {
  assert.equal(isInsidePenaltyBox(PITCH_HALF_X - 5, 3, 'away'), true);
  assert.equal(isInsidePenaltyBox(0, 0, 'away'), false);
  assert.equal(isInsidePenaltyBox(-PITCH_HALF_X + 5, -4, 'home'), true);

  const players = createInitialPlayers(5, 'balanced', 'balanced', 'solo');
  const homeMid = players.find((p) => p.team === 'home' && p.role === 'midfielder')!;
  const homeFwd = players.find((p) => p.team === 'home' && p.role === 'forward')!;
  homeMid.x = 10;
  // Away defenders sit around x = 27, GK at x = 44 -> second-last opponent is 27
  homeFwd.x = 34;
  const offsides = findOffsidePlayerIds(
    homeMid,
    players.filter((p) => p.team === 'home'),
    players.filter((p) => p.team === 'away'),
    homeMid.x,
  );
  assert.ok(offsides.includes(homeFwd.id));

  const carrier = { x: PITCH_HALF_X - 5, z: 1, facing: 0, team: 'home' as const };
  const tackler = { x: PITCH_HALF_X - 6, z: 1, vx: 6.5, vz: 0, team: 'away' as const };
  assert.equal(evaluateTackleFoul(tackler, carrier, 6.5, 0.1), 'penalty');
  const frontTackler = { x: PITCH_HALF_X - 4, z: 1, vx: -6.5, vz: 0, team: 'away' as const };
  assert.equal(evaluateTackleFoul(frontTackler, carrier, 6.5, 0.1), null);
});




