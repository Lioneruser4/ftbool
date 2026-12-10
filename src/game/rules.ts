import {
  BallSim,
  Difficulty,
  FormationStyle,
  MatchStats,
  PlayerMode,
  PlayerRole,
  PlayerSim,
  SetPieceType,
  TeamFormat,
  TeamId,
} from './types';

export const PITCH_LENGTH = 56; // X: -28 .. +28
export const PITCH_WIDTH = 36; // Z: -18 .. +18
export const PITCH_HALF_X = PITCH_LENGTH / 2; // 28
export const PITCH_HALF_Z = PITCH_WIDTH / 2; // 18
export const GOAL_WIDTH = 8.4; // Z: -4.2 .. +4.2
export const GOAL_HALF_Z = GOAL_WIDTH / 2; // 4.2
export const GOAL_HEIGHT = 2.9;
export const GOAL_DEPTH = 2.4;

export const BALL_RADIUS = 0.24;
export const PLAYER_RADIUS = 0.42;
export const GRAVITY = 18.5;
export const PENALTY_BOX_DEPTH = 9.5;
export const PENALTY_BOX_HALF_Z = GOAL_WIDTH * 1.15; // 9.66
export const PENALTY_SPOT_DIST = 6.6;

export interface DifficultyProfile {
  botSpeedMultiplier: number;
  reactionRate: number;
  passAccuracy: number;
  shotPower: number;
  shotAccuracy: number;
  tackleRange: number;
  gkSaveSpeed: number;
}

export const DIFFICULTY_PROFILES: Record<Difficulty, DifficultyProfile> = {
  easy: {
    botSpeedMultiplier: 0.76,
    reactionRate: 0.65,
    passAccuracy: 0.22,
    shotPower: 14.5,
    shotAccuracy: 1.5,
    tackleRange: 1.1,
    gkSaveSpeed: 4.2,
  },
  medium: {
    botSpeedMultiplier: 0.9,
    reactionRate: 0.85,
    passAccuracy: 0.1,
    shotPower: 17.5,
    shotAccuracy: 0.75,
    tackleRange: 1.3,
    gkSaveSpeed: 5.8,
  },
  hard: {
    botSpeedMultiplier: 1.03,
    reactionRate: 1.0,
    passAccuracy: 0.04,
    shotPower: 20.5,
    shotAccuracy: 0.28,
    tackleRange: 1.48,
    gkSaveSpeed: 7.4,
  },
};

export function createFormationSlots(
  teamSize: TeamFormat,
  team: TeamId,
  formation: FormationStyle = 'balanced',
): Array<{ role: PlayerRole; number: number; x: number; z: number }> {
  const dir = team === 'home' ? 1 : -1;
  const shiftX = formation === 'attack' ? 2.6 : formation === 'defense' ? -2.6 : 0;

  const slots: Array<{ role: PlayerRole; number: number; x: number; z: number }> = [
    { role: 'gk', number: 1, x: -26.2 * dir, z: 0 },
  ];

  if (teamSize === 2) {
    slots.push({
      role: 'forward',
      number: 9,
      x: (-6.0 + shiftX) * dir,
      z: 0,
    });
  } else if (teamSize === 3) {
    if (formation === 'attack') {
      slots.push({ role: 'midfielder', number: 8, x: -10.5 * dir, z: 4.8 * dir });
      slots.push({ role: 'forward', number: 10, x: -3.5 * dir, z: -3.4 * dir });
    } else if (formation === 'defense') {
      slots.push({ role: 'defender', number: 4, x: -16.8 * dir, z: 4.2 * dir });
      slots.push({ role: 'forward', number: 9, x: -7.5 * dir, z: -2.4 * dir });
    } else {
      slots.push({ role: 'defender', number: 4, x: -13.5 * dir, z: 4.5 * dir });
      slots.push({ role: 'forward', number: 10, x: -4.8 * dir, z: -3.2 * dir });
    }
  } else if (teamSize === 4) {
    if (formation === 'attack') {
      slots.push({ role: 'defender', number: 4, x: -14.0 * dir, z: 0 });
      slots.push({ role: 'forward', number: 7, x: -5.8 * dir, z: -7.5 * dir });
      slots.push({ role: 'forward', number: 9, x: -3.8 * dir, z: 6.2 * dir });
    } else if (formation === 'defense') {
      slots.push({ role: 'defender', number: 4, x: -17.5 * dir, z: -5.0 * dir });
      slots.push({ role: 'defender', number: 5, x: -17.5 * dir, z: 5.0 * dir });
      slots.push({ role: 'forward', number: 9, x: -6.5 * dir, z: 0 });
    } else {
      slots.push({ role: 'defender', number: 4, x: -15.5 * dir, z: 0 });
      slots.push({ role: 'midfielder', number: 8, x: -9.5 * dir, z: -7.5 * dir });
      slots.push({ role: 'forward', number: 9, x: -4.2 * dir, z: 5.5 * dir });
    }
  } else if (teamSize === 5) {
    slots.push({ role: 'defender', number: 4, x: (-17.2 + shiftX) * dir, z: -5.5 * dir });
    slots.push({ role: 'defender', number: 5, x: (-17.2 + shiftX) * dir, z: 5.5 * dir });
    slots.push({ role: 'midfielder', number: 8, x: (-10.0 + shiftX) * dir, z: -2.6 * dir });
    slots.push({ role: 'forward', number: 10, x: (-4.2 + shiftX) * dir, z: 2.8 * dir });
  } else if (teamSize === 7) {
    slots.push({ role: 'defender', number: 3, x: (-18.5 + shiftX) * dir, z: -6.8 * dir });
    slots.push({ role: 'defender', number: 4, x: (-18.5 + shiftX) * dir, z: 6.8 * dir });
    slots.push({ role: 'midfielder', number: 6, x: (-12.5 + shiftX) * dir, z: 0 });
    slots.push({ role: 'midfielder', number: 7, x: (-9.8 + shiftX) * dir, z: -10.5 * dir });
    slots.push({ role: 'midfielder', number: 8, x: (-9.8 + shiftX) * dir, z: 10.5 * dir });
    slots.push({ role: 'forward', number: 10, x: (-3.8 + shiftX) * dir, z: 0 });
  } else {
    // 11v11 authentic 4-3-3 tactical grid
    slots.push({ role: 'defender', number: 3, x: (-18.2 + shiftX) * dir, z: -11.8 * dir });
    slots.push({ role: 'defender', number: 4, x: (-20.0 + shiftX) * dir, z: -4.2 * dir });
    slots.push({ role: 'defender', number: 5, x: (-20.0 + shiftX) * dir, z: 4.2 * dir });
    slots.push({ role: 'defender', number: 2, x: (-18.2 + shiftX) * dir, z: 11.8 * dir });
    slots.push({ role: 'midfielder', number: 6, x: (-13.6 + shiftX) * dir, z: 0 });
    slots.push({ role: 'midfielder', number: 8, x: (-11.6 + shiftX) * dir, z: -6.6 * dir });
    slots.push({ role: 'midfielder', number: 10, x: (-11.6 + shiftX) * dir, z: 6.6 * dir });
    slots.push({ role: 'forward', number: 11, x: (-5.6 + shiftX) * dir, z: -10.5 * dir });
    slots.push({ role: 'forward', number: 7, x: (-5.6 + shiftX) * dir, z: 10.5 * dir });
    slots.push({ role: 'forward', number: 9, x: (-3.4 + shiftX) * dir, z: 0 });
  }

  return slots;
}

export function createInitialPlayers(
  teamSize: TeamFormat,
  homeFormation: FormationStyle = 'balanced',
  awayFormation: FormationStyle = 'balanced',
  playerMode: PlayerMode = 'solo',
): PlayerSim[] {
  const players: PlayerSim[] = [];
  (['home', 'away'] as TeamId[]).forEach((team) => {
    const formation = team === 'home' ? homeFormation : awayFormation;
    const slots = createFormationSlots(teamSize, team, formation);
    const defaultFacing = team === 'home' ? 0 : Math.PI;
    slots.forEach((slot, idx) => {
      let humanSlot: 1 | 2 | null = null;
      if (team === 'home' && idx === slots.length - 1) {
        humanSlot = 1;
      } else if (
        playerMode === 'coop' &&
        team === 'home' &&
        slots.length >= 3 &&
        idx === slots.length - 2
      ) {
        humanSlot = 2;
      } else if (
        playerMode === 'versus' &&
        team === 'away' &&
        idx === slots.length - 1
      ) {
        humanSlot = 2;
      }

      players.push({
        id: `${team}-${slot.role}-${idx}`,
        team,
        role: slot.role,
        number: slot.number,
        isHumanControlled: humanSlot !== null,
        humanSlot,
        x: slot.x,
        y: 0,
        z: slot.z,
        vx: 0,
        vy: 0,
        vz: 0,
        facing: defaultFacing,
        homeX: slot.x,
        homeZ: slot.z,
        stamina: 100,
        animState: 'idle',
        animTimer: 0,
        gaitPhase: 0,
        kickCooldown: 0,
        tackleCooldown: 0,
        dribbleTimer: 0,
        diveDirZ: 0,
        landingSquash: 0,
      });
    });
  });
  return players;
}

export function createInitialBall(): BallSim {
  return {
    x: 0,
    y: BALL_RADIUS,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spinX: 0,
    spinZ: 0,
    lastTouchTeam: null,
    lastTouchPlayerId: null,
    ownerId: null,
  };
}

export function detectGoal(ball: Pick<BallSim, 'x' | 'y' | 'z'>): TeamId | null {
  const insideGoalMouthZ = Math.abs(ball.z) < GOAL_HALF_Z - BALL_RADIUS * 0.35;
  const underCrossbar = ball.y < GOAL_HEIGHT - BALL_RADIUS * 0.25;
  if (!insideGoalMouthZ || !underCrossbar) return null;

  if (ball.x > PITCH_HALF_X + BALL_RADIUS * 0.6) {
    return 'home';
  }
  if (ball.x < -PITCH_HALF_X - BALL_RADIUS * 0.6) {
    return 'away';
  }
  return null;
}

export interface OutOfBoundsResult {
  type: SetPieceType;
  awardedTeam: TeamId;
  restartX: number;
  restartZ: number;
}

/**
 * Detects when the ball goes completely out over the touchline (Taç)
 * or over the goal line outside the goal mouth (Korner / Kale Vuruşu).
 */
export function detectOutOfBounds(
  ball: Pick<BallSim, 'x' | 'y' | 'z' | 'lastTouchTeam'>,
): OutOfBoundsResult | null {
  // Never classify as out-of-bounds if it is a goal
  if (detectGoal(ball) !== null) return null;

  const lastTeam: TeamId = ball.lastTouchTeam ?? 'home';
  const awardedTeam: TeamId = lastTeam === 'home' ? 'away' : 'home';

  // Sideline (Taç Atışı — ball sits cleanly on touchline, thrower throws in from outside)
  if (Math.abs(ball.z) > PITCH_HALF_Z + BALL_RADIUS * 1.1) {
    const clampedX = Math.max(-PITCH_HALF_X + 1.5, Math.min(PITCH_HALF_X - 1.5, ball.x));
    const edgeZ = Math.sign(ball.z) * PITCH_HALF_Z;
    return {
      type: 'throwin',
      awardedTeam,
      restartX: clampedX,
      restartZ: edgeZ,
    };
  }

  // Endline outside goal mouth (Korner veya Kale Vuruşu)
  if (Math.abs(ball.x) > PITCH_HALF_X + BALL_RADIUS * 1.1) {
    const crossedAwayEnd = ball.x > 0;
    const defendingTeam: TeamId = crossedAwayEnd ? 'away' : 'home';
    const attackingTeam: TeamId = crossedAwayEnd ? 'home' : 'away';

    if (lastTeam === defendingTeam) {
      // Korner
      const cornerX = (crossedAwayEnd ? 1 : -1) * (PITCH_HALF_X - 0.9);
      const cornerZ = (ball.z >= 0 ? 1 : -1) * (PITCH_HALF_Z - 0.9);
      return {
        type: 'corner',
        awardedTeam: attackingTeam,
        restartX: cornerX,
        restartZ: cornerZ,
      };
    } else {
      // Kale Vuruşu (Aut)
      const boxX = (crossedAwayEnd ? 1 : -1) * (PITCH_HALF_X - 3.6);
      return {
        type: 'goalkick',
        awardedTeam: defendingTeam,
        restartX: boxX,
        restartZ: 0,
      };
    }
  }

  return null;
}

export function isInsidePenaltyBox(
  x: number,
  z: number,
  defendingTeam: TeamId,
): boolean {
  if (Math.abs(z) > PENALTY_BOX_HALF_Z) return false;
  if (defendingTeam === 'home') {
    return x <= -PITCH_HALF_X + PENALTY_BOX_DEPTH;
  }
  return x >= PITCH_HALF_X - PENALTY_BOX_DEPTH;
}

/**
 * Evaluates whether a tackle challenge is a reckless rear foul (free kick or penalty).
 */
export function evaluateTackleFoul(
  tackler: Pick<PlayerSim, 'x' | 'z' | 'vx' | 'vz' | 'team'>,
  carrier: Pick<PlayerSim, 'x' | 'z' | 'facing' | 'team'>,
  closingSpeed: number,
  randomRoll = 0.5,
): 'penalty' | 'freekick' | null {
  if (tackler.team === carrier.team) return null;
  const toCarrierX = carrier.x - tackler.x;
  const toCarrierZ = carrier.z - tackler.z;
  const dist = Math.hypot(toCarrierX, toCarrierZ) || 1;
  const carrierFwdX = Math.cos(carrier.facing);
  const carrierFwdZ = Math.sin(carrier.facing);
  // Tackler coming directly from behind the carrier's back
  const behindAlignment = (toCarrierX / dist) * carrierFwdX + (toCarrierZ / dist) * carrierFwdZ;
  if (behindAlignment > 0.68 && closingSpeed > 5.8 && randomRoll < 0.34) {
    return isInsidePenaltyBox(carrier.x, carrier.z, tackler.team)
      ? 'penalty'
      : 'freekick';
  }
  return null;
}

/**
 * Returns IDs of teammates standing in an offside position at the moment a forward pass is kicked.
 */
export function findOffsidePlayerIds(
  passer: Pick<PlayerSim, 'id' | 'team'>,
  teammates: Array<Pick<PlayerSim, 'id' | 'role' | 'x'>>,
  opponents: Array<Pick<PlayerSim, 'x'>>,
  ballX: number,
): string[] {
  const attackDir = passer.team === 'home' ? 1 : -1;
  const oppProgress = opponents
    .map((o) => o.x * attackDir)
    .sort((a, b) => b - a);
  const secondLastOpp = oppProgress.length >= 2 ? oppProgress[1] : PITCH_HALF_X - 1;
  const ballProg = ballX * attackDir;

  const offsideIds: string[] = [];
  for (const mate of teammates) {
    if (mate.id === passer.id || mate.role === 'gk') continue;
    const prog = mate.x * attackDir;
    if (prog > 0.5 && prog > ballProg + 0.7 && prog > secondLastOpp + 0.95) {
      offsideIds.push(mate.id);
    }
  }
  return offsideIds;
}

export type MatchOutcome = 'victory' | 'defeat' | 'draw';

export function evaluateMatchOutcome(
  stats: Pick<MatchStats, 'homeScore' | 'awayScore'>,
): MatchOutcome {
  if (stats.homeScore > stats.awayScore) return 'victory';
  if (stats.homeScore < stats.awayScore) return 'defeat';
  return 'draw';
}

export function computeShotVelocity(
  shooterX: number,
  shooterZ: number,
  aimDirX: number,
  aimDirZ: number,
  chargeRatio: number,
  targetGoalX: number,
  assistWeight = 0.35,
): { vx: number; vy: number; vz: number } {
  const clampedCharge = Math.max(0.15, Math.min(1, chargeRatio));
  const len = Math.hypot(aimDirX, aimDirZ) || 1;
  let dirX = aimDirX / len;
  let dirZ = aimDirZ / len;

  const toGoalX = targetGoalX - shooterX;
  const toGoalZ = 0 - shooterZ;
  const goalDist = Math.hypot(toGoalX, toGoalZ) || 1;
  const gx = toGoalX / goalDist;
  const gz = toGoalZ / goalDist;

  if (dirX * gx + dirZ * gz > 0.25) {
    dirX = dirX * (1 - assistWeight) + gx * assistWeight;
    dirZ = dirZ * (1 - assistWeight) + gz * assistWeight;
    const norm = Math.hypot(dirX, dirZ) || 1;
    dirX /= norm;
    dirZ /= norm;
  }

  // Calibrated realistic shot pace (12.5 .. 22.8 m/s)
  const speed = 11.5 + clampedCharge * 11.3;
  const loft = 1.9 + clampedCharge * 4.7;

  return {
    vx: dirX * speed,
    vy: loft,
    vz: dirZ * speed,
  };
}

export function computePassVelocity(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  leadVx = 0,
  leadVz = 0,
): { vx: number; vy: number; vz: number } {
  const leadTime = 0.24;
  const targetX = toX + leadVx * leadTime;
  const targetZ = toZ + leadVz * leadTime;
  const dx = targetX - fromX;
  const dz = targetZ - fromZ;
  const dist = Math.hypot(dx, dz) || 1;
  // Calibrated realistic pass pace (9.0 .. 15.5 m/s)
  const speed = Math.min(15.5, Math.max(9.0, dist * 0.92 + 5.2));
  return {
    vx: (dx / dist) * speed,
    vy: Math.min(1.8, dist * 0.045),
    vz: (dz / dist) * speed,
  };
}

function isPassingLaneBlocked(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  opponents: PlayerSim[],
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 0.01) return false;
  for (const opp of opponents) {
    const t = Math.max(0, Math.min(1, ((opp.x - ax) * dx + (opp.z - az) * dz) / lenSq));
    if (t < 0.1 || t > 0.92) continue;
    const projX = ax + t * dx;
    const projZ = az + t * dz;
    if (Math.hypot(opp.x - projX, opp.z - projZ) < 1.35) {
      return true;
    }
  }
  return false;
}

export function findBestPassTarget(
  passer: PlayerSim,
  teammates: PlayerSim[],
  aimDirX: number,
  aimDirZ: number,
  opponents: PlayerSim[] = [],
  minAlignment = -1,
): PlayerSim | null {
  let best: PlayerSim | null = null;
  let bestScore = -Infinity;
  const aimLen = Math.hypot(aimDirX, aimDirZ) || 1;
  const nx = aimDirX / aimLen;
  const nz = aimDirZ / aimLen;

  for (const mate of teammates) {
    if (mate.id === passer.id) continue;
    const dx = mate.x - passer.x;
    const dz = mate.z - passer.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.8 || dist > 38) continue;

    const dot = (dx / dist) * nx + (dz / dist) * nz;
    if (dot < minAlignment) continue;
    const distScore = 1 - Math.abs(dist - 12) / 36;
    const roleBonus = mate.role === 'gk' ? -1.4 : 0.35;
    const lanePenalty = isPassingLaneBlocked(passer.x, passer.z, mate.x, mate.z, opponents)
      ? -1.45
      : 0.45;
    const score = dot * 1.45 + distScore * 0.75 + roleBonus + lanePenalty;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export interface BotAction {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  jump: boolean;
  action: 'none' | 'pass' | 'shoot' | 'dive';
  targetX: number;
  targetZ: number;
  shotPower: number;
}

export function computeBotDecision(
  bot: PlayerSim,
  allPlayers: PlayerSim[],
  ball: BallSim,
  difficulty: Difficulty,
  isTeamChaser: boolean,
): BotAction {
  const profile = DIFFICULTY_PROFILES[difficulty];
  const attackDir = bot.team === 'home' ? 1 : -1;
  const oppGoalX = attackDir * PITCH_HALF_X;
  const ownGoalX = -attackDir * PITCH_HALF_X;

  const teammates = allPlayers.filter((p) => p.team === bot.team && p.id !== bot.id);
  const opponents = allPlayers.filter((p) => p.team !== bot.team);

  const distToBall = Math.hypot(ball.x - bot.x, ball.z - bot.z);
  const hasBall =
    bot.role === 'gk'
      ? ball.ownerId === bot.id ||
        (ball.ownerId === null && distToBall < 0.85 && ball.y < 1.1 && bot.kickCooldown <= 0)
      : ball.ownerId === bot.id;

  if (bot.role === 'gk') {
    const baseLineX = ownGoalX + attackDir * 1.45;
    const ballMovingTowardGoal =
      (bot.team === 'home' && ball.vx < -5.2 && ball.x < -3) ||
      (bot.team === 'away' && ball.vx > 5.2 && ball.x > 3);

    if (hasBall) {
      const openMate = findBestPassTarget(bot, teammates, attackDir, 0, opponents);
      if (openMate && !isPassingLaneBlocked(bot.x, bot.z, openMate.x, openMate.z, opponents)) {
        return {
          moveX: 0,
          moveZ: 0,
          sprint: false,
          jump: false,
          action: 'pass',
          targetX: openMate.x,
          targetZ: openMate.z,
          shotPower: 0.6,
        };
      }
      return {
        moveX: 0,
        moveZ: 0,
        sprint: false,
        jump: false,
        action: 'shoot',
        targetX: oppGoalX,
        targetZ: (bot.z >= 0 ? -1 : 1) * 6,
        shotPower: 0.82,
      };
    }

    // Dive ONLY on a genuine shot heading into the goal frame
    const timeToGoalLine =
      Math.abs(ball.vx) > 2.5 ? (baseLineX - ball.x) / ball.vx : 99;
    if (
      ballMovingTowardGoal &&
      timeToGoalLine > 0 &&
      timeToGoalLine < 0.85 &&
      Math.abs(ball.z) < GOAL_HALF_Z + 2.2
    ) {
      const predictedZ = Math.max(
        -GOAL_HALF_Z + 0.2,
        Math.min(GOAL_HALF_Z - 0.2, ball.z + ball.vz * timeToGoalLine),
      );
      const dz = predictedZ - bot.z;
      return {
        moveX: (baseLineX - bot.x) * 0.4,
        moveZ: dz,
        sprint: true,
        jump: ball.y > 1.25,
        action: Math.abs(dz) > 0.75 ? 'dive' : 'none',
        targetX: baseLineX,
        targetZ: predictedZ,
        shotPower: 0,
      };
    }

    // FIFA-like angle-bisector positioning: stand between the ball and goal center,
    // only sweeping out for an uncontested loose ball inside the 6-yard danger zone
    const nearestMateDist = teammates.reduce(
      (min, m) => Math.min(min, Math.hypot(ball.x - m.x, ball.z - m.z)),
      Infinity,
    );
    const sweepLooseBall =
      !ball.ownerId &&
      Math.abs(ball.x - ownGoalX) < 5.6 &&
      Math.abs(ball.z) < 5.2 &&
      distToBall < nearestMateDist - 0.8;

    let targetX = baseLineX;
    let targetZ = 0;
    if (sweepLooseBall) {
      targetX = Math.max(-PITCH_HALF_X + 0.7, Math.min(PITCH_HALF_X - 0.7, ball.x));
      targetZ = ball.z;
    } else {
      const toBallX = ball.x - ownGoalX;
      const toBallZ = ball.z;
      const bLen = Math.hypot(toBallX, toBallZ) || 1;
      const arcDepth = Math.min(2.6, Math.max(1.25, Math.abs(toBallX) * 0.1));
      targetX = ownGoalX + attackDir * arcDepth;
      const rawZ = (toBallZ / bLen) * (GOAL_HALF_Z * 0.82);
      targetZ = Math.max(-GOAL_HALF_Z + 0.6, Math.min(GOAL_HALF_Z - 0.6, rawZ));
    }

    const dx = targetX - bot.x;
    const dz = targetZ - bot.z;
    const dist = Math.hypot(dx, dz);

    // Calm deadzone so GK does not twitch robotically
    return {
      moveX: dist > 0.42 ? dx / dist : 0,
      moveZ: dist > 0.42 ? dz / dist : 0,
      sprint: sweepLooseBall || dist > 2.2,
      jump: false,
      action: 'none',
      targetX,
      targetZ,
      shotPower: 0,
    };
  }

  // With the ball: scan shoot lane, passing triangles, or dribble into open space
  if (hasBall) {
    const distToOppGoal = Math.hypot(oppGoalX - bot.x, 0 - bot.z);
    let nearestOppDist = Infinity;
    let nearestOpp: PlayerSim | null = null;
    for (const opp of opponents) {
      const d = Math.hypot(opp.x - bot.x, opp.z - bot.z);
      if (d < nearestOppDist) {
        nearestOppDist = d;
        nearestOpp = opp;
      }
    }

    const oppGk = opponents.find((o) => o.role === 'gk');
    const bestCornerZ = oppGk && oppGk.z > 0 ? -3.0 : 3.0;

    const shotBlockedClose = isPassingLaneBlocked(
      bot.x,
      bot.z,
      bot.x + attackDir * 3.5,
      bot.z + (bestCornerZ - bot.z) * 0.25,
      opponents,
    );
    const inShootRange = distToOppGoal < (difficulty === 'hard' ? 19.5 : 16.5);
    const clearAngle = Math.abs(bot.z) < 11.5 || distToOppGoal < 12.5;
    if (inShootRange && clearAngle && !shotBlockedClose && bot.kickCooldown <= 0) {
      return {
        moveX: attackDir,
        moveZ: 0,
        sprint: false,
        jump: false,
        action: 'shoot',
        targetX: oppGoalX,
        targetZ: bestCornerZ,
        shotPower: difficulty === 'hard' ? 0.88 : difficulty === 'medium' ? 0.72 : 0.56,
      };
    }

    // Pass forward to an open attacker/winger; never turn around and pass backward when attacking the goal
    const oppDirectlyInFront = opponents.some((opp) => {
      const forwardDelta = (opp.x - bot.x) * attackDir;
      return forwardDelta > 0.2 && forwardDelta < 2.9 && Math.abs(opp.z - bot.z) < 1.45;
    });
    const pressured = nearestOppDist < 4.5 && oppDirectlyInFront;
    const forwardMate = findBestPassTarget(bot, teammates, attackDir, 0, opponents, 0.08);
    const forwardMateClear =
      forwardMate !== null &&
      forwardMate.role !== 'gk' &&
      !isPassingLaneBlocked(bot.x, bot.z, forwardMate.x, forwardMate.z, opponents);
    const forwardProgress = forwardMate ? (forwardMate.x - bot.x) * attackDir : -99;

    const maxHoldForwardPass =
      difficulty === 'easy'
        ? bot.role === 'forward'
          ? 1.55
          : 0.58
        : bot.role === 'forward'
          ? 1.05
          : 0.45;

    if (
      forwardMate &&
      forwardMate.role !== 'gk' &&
      bot.kickCooldown <= 0 &&
      ((pressured && forwardProgress > 0.5) ||
        (forwardMateClear && forwardProgress > 1.8 && bot.dribbleTimer > maxHoldForwardPass))
    ) {
      return {
        moveX: attackDir,
        moveZ: 0,
        sprint: false,
        jump: false,
        action: 'pass',
        targetX: forwardMate.x,
        targetZ: forwardMate.z,
        shotPower: 0.54,
      };
    }

    // Only defenders/midfielders in their own half lay off laterally if tightly boxed in front
    if (
      bot.role !== 'forward' &&
      bot.x * attackDir < 6 &&
      oppDirectlyInFront &&
      nearestOppDist < 2.6 &&
      bot.kickCooldown <= 0
    ) {
      const supportMate = findBestPassTarget(bot, teammates, attackDir, 0, opponents, -0.35);
      if (
        supportMate &&
        supportMate.role !== 'gk' &&
        (supportMate.x - bot.x) * attackDir > -3.0 &&
        !isPassingLaneBlocked(bot.x, bot.z, supportMate.x, supportMate.z, opponents)
      ) {
        return {
          moveX: attackDir,
          moveZ: 0,
          sprint: false,
          jump: false,
          action: 'pass',
          targetX: supportMate.x,
          targetZ: supportMate.z,
          shotPower: 0.52,
        };
      }
    }

    // Dribble smoothly into open lane away from nearest defender
    let gx = oppGoalX - bot.x;
    let gz = bestCornerZ * 0.35 - bot.z;
    const gLen = Math.hypot(gx, gz) || 1;
    gx /= gLen;
    gz /= gLen;

    if (nearestOpp && nearestOppDist < 5.5) {
      const awayZ = bot.z >= nearestOpp.z ? 0.75 : -0.75;
      gz += awayZ * (1 - nearestOppDist / 5.5);
      const n = Math.hypot(gx, gz) || 1;
      gx /= n;
      gz /= n;
    }

    return {
      moveX: gx,
      moveZ: gz,
      sprint: bot.stamina > 38 && distToOppGoal > 14 && nearestOppDist > 4.0,
      jump: false,
      action: 'none',
      targetX: oppGoalX,
      targetZ: 0,
      shotPower: 0,
    };
  }

  // Contest aerial balls with natural header jump
  if (distToBall < 2.1 && ball.y > 1.25 && ball.y < 2.6 && bot.y <= 0.02) {
    return {
      moveX: (ball.x - bot.x) / (distToBall || 1),
      moveZ: (ball.z - bot.z) / (distToBall || 1),
      sprint: true,
      jump: true,
      action: 'none',
      targetX: ball.x,
      targetZ: ball.z,
      shotPower: 0,
    };
  }

  // Team presser: goal-side FIFA jockey angle instead of blind magnetic chasing
  const ballOwner = ball.ownerId
    ? allPlayers.find((p) => p.id === ball.ownerId)
    : undefined;

  // Never let an off-ball teammate chase the ball when their own team already has possession
  const teamOwnsBall = ballOwner !== undefined && ballOwner.team === bot.team;

  if (isTeamChaser && !teamOwnsBall) {
    let targetX = ball.x + ball.vx * 0.22;
    let targetZ = ball.z + ball.vz * 0.22;

    if (ballOwner && ballOwner.team !== bot.team && distToBall > 1.65) {
      // Position goal-side between ball carrier and own goal
      targetX = ball.x - attackDir * 1.1;
      targetZ = ball.z * 0.92;
    }

    targetX = Math.max(-PITCH_HALF_X + 0.8, Math.min(PITCH_HALF_X - 0.8, targetX));
    targetZ = Math.max(-PITCH_HALF_Z + 0.8, Math.min(PITCH_HALF_Z - 0.8, targetZ));

    const dx = targetX - bot.x;
    const dz = targetZ - bot.z;
    const d = Math.hypot(dx, dz);
    return {
      moveX: d > 0.35 ? dx / d : 0,
      moveZ: d > 0.35 ? dz / d : 0,
      sprint: d > 3.8 && bot.stamina > 24,
      jump: false,
      action: 'none',
      targetX,
      targetZ,
      shotPower: 0,
    };
  }

  // Off-ball FIFA tactical positioning using symmetric attacking-frame coordinates
  // (progress: -28 = own goal, +28 = opponent goal)
  const teamHasBall =
    teamOwnsBall ||
    (ballOwner === undefined && !isTeamChaser && ball.lastTouchTeam === bot.team);

  const carrier = ballOwner && ballOwner.team === bot.team ? ballOwner : null;
  const refX = carrier ? carrier.x : ball.x;
  const refZ = carrier ? carrier.z : ball.z;
  const ballProgress = refX * attackDir;
  const homeProgress = bot.homeX * attackDir;

  let targetProgress = homeProgress;
  let anchorZ = bot.homeZ;

  if (teamHasBall) {
    const offBallOutfielders = allPlayers
      .filter(
        (p) =>
          p.team === bot.team &&
          p.role !== 'gk' &&
          p.id !== (carrier?.id ?? ''),
      )
      .sort((a, b) => {
        const diff = b.homeX * attackDir - a.homeX * attackDir;
        if (Math.abs(diff) > 0.25) return diff;
        return a.id.localeCompare(b.id);
      });
    const runnerRank = Math.max(
      0,
      offBallOutfielders.findIndex((p) => p.id === bot.id),
    );
    const oppositeSide = refZ >= 0 ? -1 : 1;

    if (runnerRank === 0) {
      // Primary attacking runner ALWAYS sprints ahead of the ball toward goal in an open lane
      targetProgress = Math.min(
        PITCH_HALF_X - 3.2,
        Math.max(homeProgress + 10.5, ballProgress + 8.5),
      );
      const wideLane = Math.max(5.8, Math.abs(bot.homeZ) * 0.9);
      if (ballProgress > 16) {
        // Back-post / penalty spot cutback target when carrier nears goal
        targetProgress = PITCH_HALF_X - 4.2;
        anchorZ = oppositeSide * 5.2;
      } else {
        anchorZ = oppositeSide * Math.min(PITCH_HALF_Z - 2.6, wideLane);
      }
    } else if (runnerRank === 1 && bot.role !== 'defender') {
      // Second attacking midfielder/winger pushes ahead/level on opposite flank for triangles
      targetProgress = Math.min(
        PITCH_HALF_X - 5.2,
        Math.max(homeProgress + 8.0, ballProgress + 5.2),
      );
      const wingSide = -oppositeSide;
      anchorZ =
        Math.abs(refZ - wingSide * 7.2) < 4.5
          ? oppositeSide * 10.5
          : wingSide * Math.max(5.5, Math.abs(bot.homeZ) * 0.95);
    } else if (bot.role === 'forward') {
      targetProgress = Math.min(
        PITCH_HALF_X - 3.5,
        Math.max(homeProgress + 8.5, ballProgress + 7.2),
      );
      const naturalSide = bot.homeZ !== 0 ? Math.sign(bot.homeZ) : oppositeSide;
      anchorZ =
        Math.abs(refZ - naturalSide * 6.5) < 4.2
          ? oppositeSide * 7.8
          : naturalSide * Math.max(5.5, Math.abs(bot.homeZ) * 0.9);
    } else if (bot.role === 'midfielder') {
      targetProgress = Math.min(
        PITCH_HALF_X - 6.8,
        Math.max(homeProgress + 6.5, ballProgress + 2.2),
      );
      anchorZ =
        Math.abs(refZ - bot.homeZ) < 3.8
          ? bot.homeZ + oppositeSide * 4.8
          : bot.homeZ * 0.9;
    } else {
      // Defenders push up to support midfield & offer outlet while guarding counter-attacks
      targetProgress = Math.min(
        PITCH_HALF_X - 11.5,
        Math.max(homeProgress + 4.5, ballProgress - 6.5),
      );
      anchorZ = bot.homeZ * 0.78 + refZ * 0.22;
    }

    // Smart FIFA offside awareness: stay level with 2nd-last defender (or ball) so runs stay onside
    const oppSorted = opponents
      .map((o) => o.x * attackDir)
      .sort((a, b) => b - a);
    const offsideLine = Math.max(
      ballProgress,
      oppSorted.length >= 2 ? oppSorted[1] - 0.35 : PITCH_HALF_X - 2,
    );
    if (targetProgress > 0.5) {
      targetProgress = Math.min(targetProgress, Math.max(ballProgress + 2.5, offsideLine));
    }

    // Never sit directly behind or within 4.5m on top of the ball carrier
    const candX = targetProgress * attackDir;
    const dToCarrier = Math.hypot(candX - refX, anchorZ - refZ);
    if (dToCarrier < 4.8) {
      targetProgress = Math.min(PITCH_HALF_X - 3.4, targetProgress + 4.0);
      anchorZ += (anchorZ >= refZ ? 1 : -1) * 4.5;
    }
  } else {
    // Compact defensive shape + smart marking of nearby opponent attackers
    if (bot.role === 'defender') {
      targetProgress = homeProgress + Math.min(2.5, ballProgress * 0.28) - 2.2;
      anchorZ = bot.homeZ * 0.65 + ball.z * 0.38;
      // Track dangerous runner in defender's zone goal-side
      const danger = opponents.find(
        (o) =>
          o.role !== 'gk' &&
          o.x * attackDir < 2 &&
          Math.abs(o.z - bot.homeZ) < 6.5,
      );
      if (danger) {
        targetProgress = Math.min(targetProgress, danger.x * attackDir - 1.2);
        anchorZ = anchorZ * 0.55 + danger.z * 0.45;
      }
    } else if (bot.role === 'midfielder') {
      targetProgress = homeProgress + ballProgress * 0.34 - 2.4;
      anchorZ = bot.homeZ * 0.72 + ball.z * 0.32;
    } else {
      // Forward stays ahead as counter-attack outlet
      targetProgress = Math.max(homeProgress + ballProgress * 0.28, ballProgress + 1.8);
      anchorZ = bot.homeZ * 0.8 + (ball.z >= 0 ? -3.2 : 3.2);
    }
  }

  let anchorX = targetProgress * attackDir;

  // Repel slightly from other teammates' target zones so bots spread out cleanly
  for (const mate of teammates) {
    if (mate.role === 'gk') continue;
    const mdx = anchorX - mate.x;
    const mdz = anchorZ - mate.z;
    const md = Math.hypot(mdx, mdz);
    if (md > 0.01 && md < 3.4) {
      const push = (3.4 - md) * 0.65;
      anchorX += (mdx / md) * push;
      anchorZ += (mdz / md) * push;
    }
  }

  anchorX = Math.max(-PITCH_HALF_X + 3.0, Math.min(PITCH_HALF_X - 3.0, anchorX));
  anchorZ = Math.max(-PITCH_HALF_Z + 1.8, Math.min(PITCH_HALF_Z - 1.8, anchorZ));

  const dx = anchorX - bot.x;
  const dz = anchorZ - bot.z;
  const d = Math.hypot(dx, dz);

  return {
    moveX: d > 0.75 ? dx / d : 0,
    moveZ: d > 0.75 ? dz / d : 0,
    sprint: d > 5.0 && bot.stamina > 28 && profile.reactionRate >= 0.65,
    jump: false,
    action: 'none',
    targetX: anchorX,
    targetZ: anchorZ,
    shotPower: 0,
  };
}
