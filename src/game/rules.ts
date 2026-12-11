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

export const PITCH_LENGTH = 92; // X: -46 .. +46
export const PITCH_WIDTH = 58; // Z: -29 .. +29
export const PITCH_HALF_X = PITCH_LENGTH / 2; // 46
export const PITCH_HALF_Z = PITCH_WIDTH / 2; // 29
export const GOAL_WIDTH = 9.2; // Z: -4.6 .. +4.6
export const GOAL_HALF_Z = GOAL_WIDTH / 2; // 4.6
export const GOAL_HEIGHT = 3.0;
export const GOAL_DEPTH = 2.6;

export const BALL_RADIUS = 0.24;
export const PLAYER_RADIUS = 0.42;
export const GRAVITY = 18.5;
export const PENALTY_BOX_DEPTH = 15.0;
export const PENALTY_BOX_HALF_Z = 14.5;
export const PENALTY_SPOT_DIST = 10.5;
export const SIX_YARD_DEPTH = 5.4;
export const SIX_YARD_HALF_Z = 8.2;
export const CENTER_CIRCLE_RADIUS = 8.8;
export const PENALTY_ARC_RADIUS = 8.4;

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
    botSpeedMultiplier: 0.78,
    reactionRate: 0.68,
    passAccuracy: 0.18,
    shotPower: 15.5,
    shotAccuracy: 1.4,
    tackleRange: 1.15,
    gkSaveSpeed: 4.5,
  },
  medium: {
    botSpeedMultiplier: 0.92,
    reactionRate: 0.88,
    passAccuracy: 0.08,
    shotPower: 18.5,
    shotAccuracy: 0.72,
    tackleRange: 1.32,
    gkSaveSpeed: 6.0,
  },
  hard: {
    botSpeedMultiplier: 1.03,
    reactionRate: 1.0,
    passAccuracy: 0.03,
    shotPower: 21.5,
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
  const shiftX = formation === 'attack' ? 3.8 : formation === 'defense' ? -3.8 : 0;

  const slots: Array<{ role: PlayerRole; number: number; x: number; z: number }> = [
    { role: 'gk', number: 1, x: -(PITCH_HALF_X - 2.0) * dir, z: 0 },
  ];

  if (teamSize === 2) {
    slots.push({
      role: 'forward',
      number: 9,
      x: (-9.5 + shiftX) * dir,
      z: 0,
    });
  } else if (teamSize === 3) {
    if (formation === 'attack') {
      slots.push({ role: 'midfielder', number: 8, x: -16.5 * dir, z: 7.5 * dir });
      slots.push({ role: 'forward', number: 10, x: -5.5 * dir, z: -5.2 * dir });
    } else if (formation === 'defense') {
      slots.push({ role: 'defender', number: 4, x: -25.5 * dir, z: 6.5 * dir });
      slots.push({ role: 'forward', number: 9, x: -11.5 * dir, z: -4.2 * dir });
    } else {
      slots.push({ role: 'defender', number: 4, x: -21.0 * dir, z: 6.8 * dir });
      slots.push({ role: 'forward', number: 10, x: -7.5 * dir, z: -4.8 * dir });
    }
  } else if (teamSize === 4) {
    if (formation === 'attack') {
      slots.push({ role: 'defender', number: 4, x: -22.0 * dir, z: 0 });
      slots.push({ role: 'forward', number: 7, x: -9.0 * dir, z: -11.0 * dir });
      slots.push({ role: 'forward', number: 9, x: -6.0 * dir, z: 9.5 * dir });
    } else if (formation === 'defense') {
      slots.push({ role: 'defender', number: 4, x: -27.5 * dir, z: -7.8 * dir });
      slots.push({ role: 'defender', number: 5, x: -27.5 * dir, z: 7.8 * dir });
      slots.push({ role: 'forward', number: 9, x: -10.5 * dir, z: 0 });
    } else {
      slots.push({ role: 'defender', number: 4, x: -24.5 * dir, z: 0 });
      slots.push({ role: 'midfielder', number: 8, x: -14.5 * dir, z: -10.5 * dir });
      slots.push({ role: 'forward', number: 9, x: -6.5 * dir, z: 8.5 * dir });
    }
  } else if (teamSize === 5) {
    slots.push({ role: 'defender', number: 4, x: (-27.0 + shiftX) * dir, z: -8.8 * dir });
    slots.push({ role: 'defender', number: 5, x: (-27.0 + shiftX) * dir, z: 8.8 * dir });
    slots.push({ role: 'midfielder', number: 8, x: (-15.5 + shiftX) * dir, z: -4.4 * dir });
    slots.push({ role: 'forward', number: 10, x: (-6.5 + shiftX) * dir, z: 4.4 * dir });
  } else if (teamSize === 7) {
    slots.push({ role: 'defender', number: 3, x: (-29.5 + shiftX) * dir, z: -11.5 * dir });
    slots.push({ role: 'defender', number: 4, x: (-29.5 + shiftX) * dir, z: 11.5 * dir });
    slots.push({ role: 'midfielder', number: 6, x: (-19.5 + shiftX) * dir, z: 0 });
    slots.push({ role: 'midfielder', number: 7, x: (-14.5 + shiftX) * dir, z: -16.5 * dir });
    slots.push({ role: 'midfielder', number: 8, x: (-14.5 + shiftX) * dir, z: 16.5 * dir });
    slots.push({ role: 'forward', number: 10, x: (-5.8 + shiftX) * dir, z: 0 });
  } else {
    // 11v11 authentic full-pitch tactical formations
    if (formation === 'attack') {
      // 3-4-3
      slots.push({ role: 'defender', number: 3, x: -30.5 * dir, z: -15.5 * dir });
      slots.push({ role: 'defender', number: 4, x: -33.0 * dir, z: 0 });
      slots.push({ role: 'defender', number: 5, x: -30.5 * dir, z: 15.5 * dir });
      slots.push({ role: 'midfielder', number: 6, x: -18.5 * dir, z: -7.5 * dir });
      slots.push({ role: 'midfielder', number: 8, x: -18.5 * dir, z: 7.5 * dir });
      slots.push({ role: 'midfielder', number: 2, x: -14.5 * dir, z: -21.0 * dir });
      slots.push({ role: 'midfielder', number: 10, x: -14.5 * dir, z: 21.0 * dir });
      slots.push({ role: 'forward', number: 11, x: -6.8 * dir, z: -17.5 * dir });
      slots.push({ role: 'forward', number: 7, x: -6.8 * dir, z: 17.5 * dir });
      slots.push({ role: 'forward', number: 9, x: -3.8 * dir, z: 0 });
    } else if (formation === 'defense') {
      // 5-3-2
      slots.push({ role: 'defender', number: 3, x: -31.0 * dir, z: -20.5 * dir });
      slots.push({ role: 'defender', number: 4, x: -34.5 * dir, z: -10.0 * dir });
      slots.push({ role: 'defender', number: 6, x: -35.5 * dir, z: 0 });
      slots.push({ role: 'defender', number: 5, x: -34.5 * dir, z: 10.0 * dir });
      slots.push({ role: 'defender', number: 2, x: -31.0 * dir, z: 20.5 * dir });
      slots.push({ role: 'midfielder', number: 8, x: -21.5 * dir, z: -11.5 * dir });
      slots.push({ role: 'midfielder', number: 10, x: -23.0 * dir, z: 0 });
      slots.push({ role: 'midfielder', number: 7, x: -21.5 * dir, z: 11.5 * dir });
      slots.push({ role: 'forward', number: 11, x: -9.5 * dir, z: -6.5 * dir });
      slots.push({ role: 'forward', number: 9, x: -8.0 * dir, z: 6.5 * dir });
    } else {
      // 4-3-3 Balanced
      slots.push({ role: 'defender', number: 3, x: -29.5 * dir, z: -19.5 * dir });
      slots.push({ role: 'defender', number: 4, x: -32.5 * dir, z: -7.0 * dir });
      slots.push({ role: 'defender', number: 5, x: -32.5 * dir, z: 7.0 * dir });
      slots.push({ role: 'defender', number: 2, x: -29.5 * dir, z: 19.5 * dir });
      slots.push({ role: 'midfielder', number: 6, x: -21.5 * dir, z: 0 });
      slots.push({ role: 'midfielder', number: 8, x: -16.5 * dir, z: -11.5 * dir });
      slots.push({ role: 'midfielder', number: 10, x: -16.5 * dir, z: 11.5 * dir });
      slots.push({ role: 'forward', number: 11, x: -7.8 * dir, z: -18.5 * dir });
      slots.push({ role: 'forward', number: 7, x: -7.8 * dir, z: 18.5 * dir });
      slots.push({ role: 'forward', number: 9, x: -4.5 * dir, z: 0 });
    }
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

  // Calibrated realistic PES/FIFA shot pace (13.0 .. 25.0 m/s)
  const speed = 12.2 + clampedCharge * 12.8;
  const loft = 1.8 + clampedCharge * 4.5;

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
  const leadTime = 0.28;
  const targetX = Math.max(-PITCH_HALF_X + 1.5, Math.min(PITCH_HALF_X - 1.5, toX + leadVx * leadTime));
  const targetZ = Math.max(-PITCH_HALF_Z + 1.5, Math.min(PITCH_HALF_Z - 1.5, toZ + leadVz * leadTime));
  const dx = targetX - fromX;
  const dz = targetZ - fromZ;
  const dist = Math.hypot(dx, dz) || 1;
  // Crisp grass pass calibrated for 92x58m pitch (9.5 .. 18.2 m/s)
  const speed = Math.min(18.2, Math.max(9.5, dist * 0.62 + 6.5));
  return {
    vx: (dx / dist) * speed,
    vy: Math.min(1.5, dist * 0.032),
    vz: (dz / dist) * speed,
  };
}

/**
 * Computes a realistic parabolic aerial pass (long ball / GK punt / wing cross)
 * that arcs smoothly over defenders and drops near the receiver's run.
 */
export function computeLoftedPassVelocity(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  leadVx = 0,
  leadVz = 0,
  arcScale = 1.0,
): { vx: number; vy: number; vz: number } {
  const baseDx = toX - fromX;
  const baseDz = toZ - fromZ;
  const baseDist = Math.hypot(baseDx, baseDz) || 1;
  const flightTime = Math.min(2.3, Math.max(0.9, (baseDist / 16.5) * arcScale));

  const leadTime = flightTime * 0.62;
  const targetX = Math.max(
    -PITCH_HALF_X + 2.2,
    Math.min(PITCH_HALF_X - 2.2, toX + leadVx * leadTime),
  );
  const targetZ = Math.max(
    -PITCH_HALF_Z + 2.2,
    Math.min(PITCH_HALF_Z - 2.2, toZ + leadVz * leadTime),
  );

  const dx = targetX - fromX;
  const dz = targetZ - fromZ;
  // Compensate gently for air drag (exp(-0.32 * dt))
  const dragBoost = 1 + 0.17 * flightTime;
  const vx = (dx / flightTime) * dragBoost;
  const vz = (dz / flightTime) * dragBoost;
  const vy = Math.max(6.4, Math.min(15.2, 0.5 * GRAVITY * flightTime));

  return { vx, vy, vz };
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
    if (t < 0.08 || t > 0.92) continue;
    const projX = ax + t * dx;
    const projZ = az + t * dz;
    if (Math.hypot(opp.x - projX, opp.z - projZ) < 1.5) {
      return true;
    }
  }
  return false;
}

function nearestOpponentDistToPoint(
  x: number,
  z: number,
  opponents: PlayerSim[],
): number {
  let minD = Infinity;
  for (const opp of opponents) {
    const d = Math.hypot(opp.x - x, opp.z - z);
    if (d < minD) minD = d;
  }
  return minD;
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
    if (dist < 2.2 || dist > 58) continue;

    const dot = (dx / dist) * nx + (dz / dist) * nz;
    if (dot < minAlignment) continue;
    const distScore = 1 - Math.abs(dist - 18) / 52;
    const roleBonus = mate.role === 'gk' ? -1.6 : 0.35;
    const lanePenalty = isPassingLaneBlocked(passer.x, passer.z, mate.x, mate.z, opponents)
      ? -1.4
      : 0.48;
    const spaceBonus =
      Math.min(1.0, nearestOpponentDistToPoint(mate.x, mate.z, opponents) / 6.5) * 0.45;
    const score = dot * 1.45 + distScore * 0.72 + roleBonus + lanePenalty + spaceBonus;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/**
 * Picks a realistic randomized near/far open teammate for Goalkeeper distribution,
 * strongly favoring lofted aerial passes over defenders' heads.
 */
export function pickGkDistributionTarget(
  gk: PlayerSim,
  teammates: PlayerSim[],
  opponents: PlayerSim[],
  attackDir: number,
  randomRoll = Math.random(),
): { target: PlayerSim; action: 'lofted_pass' | 'pass' } | null {
  const outfielders = teammates.filter((m) => m.id !== gk.id && m.role !== 'gk');
  if (outfielders.length === 0) return null;

  const nearestPresserDist = nearestOpponentDistToPoint(gk.x, gk.z, opponents);

  type ScoredOption = { mate: PlayerSim; dist: number; forward: number; openness: number; score: number };
  const nearOptions: ScoredOption[] = [];
  const longOptions: ScoredOption[] = [];

  for (const mate of outfielders) {
    const dist = Math.hypot(mate.x - gk.x, mate.z - gk.z);
    const forward = (mate.x - gk.x) * attackDir;
    if (dist < 8.0 || forward < 2.0) continue;

    const openness = Math.min(14, nearestOpponentDistToPoint(mate.x, mate.z, opponents));
    const laneClear = !isPassingLaneBlocked(gk.x, gk.z, mate.x, mate.z, opponents);

    if (dist < 26 && laneClear && openness > 3.6) {
      nearOptions.push({
        mate,
        dist,
        forward,
        openness,
        score: openness * 1.6 + forward * 0.35,
      });
    }
    if (dist >= 22) {
      longOptions.push({
        mate,
        dist,
        forward,
        openness,
        score: openness * 1.4 + forward * 0.45 + (mate.role === 'forward' ? 3.0 : 1.5),
      });
    }
  }

  nearOptions.sort((a, b) => b.score - a.score);
  longOptions.sort((a, b) => b.score - a.score);

  const preferLong =
    longOptions.length > 0 &&
    (nearOptions.length === 0 || nearestPresserDist < 13.5 || randomRoll < 0.72);

  if (preferLong) {
    const pool = longOptions.slice(0, Math.min(3, longOptions.length));
    const pickIdx = Math.min(pool.length - 1, Math.floor(((randomRoll * 17.3) % 1) * pool.length));
    return { target: pool[pickIdx].mate, action: 'lofted_pass' };
  }

  if (nearOptions.length > 0) {
    const pool = nearOptions.slice(0, Math.min(2, nearOptions.length));
    const pickIdx = Math.min(pool.length - 1, Math.floor(((randomRoll * 11.7) % 1) * pool.length));
    const chosen = pool[pickIdx];
    return {
      target: chosen.mate,
      action: chosen.dist > 14.5 ? 'lofted_pass' : 'pass',
    };
  }

  // Fallback: lofted ball to the furthest upfield teammate (never kick blindly at opponent!)
  const furthest = [...outfielders].sort(
    (a, b) => (b.x - gk.x) * attackDir - (a.x - gk.x) * attackDir,
  )[0];
  return { target: furthest, action: 'lofted_pass' };
}

export interface BotAction {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  jump: boolean;
  action: 'none' | 'pass' | 'lofted_pass' | 'shoot' | 'dive';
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
  randomRoll = Math.random(),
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
        (ball.ownerId === null &&
          distToBall < 0.9 &&
          ball.y < 1.15 &&
          bot.kickCooldown <= 0 &&
          bot.tackleCooldown <= 0)
      : ball.ownerId === bot.id;

  if (bot.role === 'gk') {
    const baseLineX = ownGoalX + attackDir * 1.85;
    const ballMovingTowardGoal =
      (bot.team === 'home' && ball.vx < -5.2 && ball.x < -5) ||
      (bot.team === 'away' && ball.vx > 5.2 && ball.x > 5);

    if (hasBall) {
      const distChoice = pickGkDistributionTarget(
        bot,
        teammates,
        opponents,
        attackDir,
        randomRoll,
      );
      if (distChoice) {
        return {
          moveX: 0,
          moveZ: 0,
          sprint: false,
          jump: false,
          action: distChoice.action,
          targetX: distChoice.target.x,
          targetZ: distChoice.target.z,
          shotPower: 0.78,
        };
      }
      // Emergency long lofted clearance down the open flank (never into center congestion)
      const clearZ = (bot.z >= 0 ? 1 : -1) * (PITCH_HALF_Z * 0.55);
      return {
        moveX: 0,
        moveZ: 0,
        sprint: false,
        jump: false,
        action: 'lofted_pass',
        targetX: bot.x + attackDir * 34,
        targetZ: clearZ,
        shotPower: 0.85,
      };
    }

    // Dive ONLY on a genuine shot heading into the goal frame
    const timeToGoalLine =
      Math.abs(ball.vx) > 2.5 ? (baseLineX - ball.x) / ball.vx : 99;
    if (
      ballMovingTowardGoal &&
      timeToGoalLine > 0 &&
      timeToGoalLine < 0.95 &&
      Math.abs(ball.z) < GOAL_HALF_Z + 2.4
    ) {
      const predictedZ = Math.max(
        -GOAL_HALF_Z + 0.25,
        Math.min(GOAL_HALF_Z - 0.25, ball.z + ball.vz * timeToGoalLine),
      );
      const dz = predictedZ - bot.z;
      return {
        moveX: (baseLineX - bot.x) * 0.4,
        moveZ: dz,
        sprint: true,
        jump: ball.y > 1.25,
        action: Math.abs(dz) > 0.78 ? 'dive' : 'none',
        targetX: baseLineX,
        targetZ: predictedZ,
        shotPower: 0,
      };
    }

    // FIFA-like angle-bisector positioning inside enlarged box; sweep uncontested loose balls
    const nearestMateDist = teammates.reduce(
      (min, m) => Math.min(min, Math.hypot(ball.x - m.x, ball.z - m.z)),
      Infinity,
    );
    const sweepLooseBall =
      !ball.ownerId &&
      Math.abs(ball.x - ownGoalX) < 10.5 &&
      Math.abs(ball.z) < 9.5 &&
      distToBall < nearestMateDist - 1.0;

    let targetX = baseLineX;
    let targetZ = 0;
    if (sweepLooseBall) {
      targetX = Math.max(-PITCH_HALF_X + 0.8, Math.min(PITCH_HALF_X - 0.8, ball.x));
      targetZ = ball.z;
    } else {
      const toBallX = ball.x - ownGoalX;
      const toBallZ = ball.z;
      const bLen = Math.hypot(toBallX, toBallZ) || 1;
      const arcDepth = Math.min(4.2, Math.max(1.5, Math.abs(toBallX) * 0.1));
      targetX = ownGoalX + attackDir * arcDepth;
      const rawZ = (toBallZ / bLen) * (GOAL_HALF_Z * 0.82);
      targetZ = Math.max(-GOAL_HALF_Z + 0.6, Math.min(GOAL_HALF_Z - 0.6, rawZ));
    }

    const dx = targetX - bot.x;
    const dz = targetZ - bot.z;
    const dist = Math.hypot(dx, dz);

    return {
      moveX: dist > 0.45 ? dx / dist : 0,
      moveZ: dist > 0.45 ? dz / dist : 0,
      sprint: sweepLooseBall || dist > 2.5,
      jump: false,
      action: 'none',
      targetX,
      targetZ,
      shotPower: 0,
    };
  }

  // With the ball: authentic PES/FIFA shooting, wing crosses, through-balls & composure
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
    const bestCornerZ = oppGk && oppGk.z > 0 ? -3.4 : 3.4;

    const shotBlockedClose = isPassingLaneBlocked(
      bot.x,
      bot.z,
      bot.x + attackDir * 4.2,
      bot.z + (bestCornerZ - bot.z) * 0.25,
      opponents,
    );
    const inShootRange = distToOppGoal < (difficulty === 'hard' ? 25.5 : 22.0);
    const clearAngle = Math.abs(bot.z) < 15.0 || distToOppGoal < 16.5;
    if (inShootRange && clearAngle && !shotBlockedClose && bot.kickCooldown <= 0) {
      return {
        moveX: attackDir,
        moveZ: 0,
        sprint: false,
        jump: false,
        action: 'shoot',
        targetX: oppGoalX,
        targetZ: bestCornerZ,
        shotPower: difficulty === 'hard' ? 0.88 : difficulty === 'medium' ? 0.74 : 0.58,
      };
    }

    // Wing cross into the box when near the attacking touchline/byline
    const onAttackingWing =
      bot.x * attackDir > PITCH_HALF_X - 22 && Math.abs(bot.z) > 13.0;
    if (onAttackingWing && bot.kickCooldown <= 0 && bot.dribbleTimer > 0.35) {
      const boxTarget = teammates.find(
        (m) =>
          m.role !== 'gk' &&
          m.x * attackDir > PITCH_HALF_X - 22 &&
          Math.abs(m.z) < 12.0 &&
          (m.x - bot.x) * attackDir > -3.5,
      );
      if (boxTarget) {
        return {
          moveX: attackDir,
          moveZ: 0,
          sprint: false,
          jump: false,
          action: 'lofted_pass',
          targetX: boxTarget.x + attackDir * 1.8,
          targetZ: boxTarget.z,
          shotPower: 0.72,
        };
      }
    }

    // Smart PES/FIFA passing: through-balls, wing switches & quick triangles
    const oppDirectlyInFront = opponents.some((opp) => {
      const forwardDelta = (opp.x - bot.x) * attackDir;
      return forwardDelta > 0.3 && forwardDelta < 4.2 && Math.abs(opp.z - bot.z) < 1.85;
    });
    const pressured = nearestOppDist < 5.2 && oppDirectlyInFront;
    const forwardMate = findBestPassTarget(bot, teammates, attackDir, 0, opponents, 0.05);
    const forwardMateDist = forwardMate
      ? Math.hypot(forwardMate.x - bot.x, forwardMate.z - bot.z)
      : 0;
    const forwardMateClear =
      forwardMate !== null &&
      forwardMate.role !== 'gk' &&
      !isPassingLaneBlocked(bot.x, bot.z, forwardMate.x, forwardMate.z, opponents);
    const forwardMateOpen =
      forwardMate !== null &&
      nearestOpponentDistToPoint(forwardMate.x, forwardMate.z, opponents) > 3.2;
    const forwardProgress = forwardMate ? (forwardMate.x - bot.x) * attackDir : -99;

    const maxHoldForwardPass =
      difficulty === 'easy'
        ? bot.role === 'forward'
          ? 1.85
          : 0.85
        : bot.role === 'forward'
          ? 1.3
          : 0.62;

    if (
      forwardMate &&
      forwardMate.role !== 'gk' &&
      bot.kickCooldown <= 0 &&
      ((pressured && forwardProgress > 0.8) ||
        (forwardMateClear && forwardProgress > 2.4 && bot.dribbleTimer > maxHoldForwardPass) ||
        (forwardMateOpen &&
          forwardProgress > 9.0 &&
          forwardMateDist > 22 &&
          bot.dribbleTimer > maxHoldForwardPass * 0.85))
    ) {
      const useLofted =
        forwardMateDist > 22.5 || (!forwardMateClear && forwardMateOpen && forwardProgress > 6);
      return {
        moveX: attackDir,
        moveZ: 0,
        sprint: false,
        jump: false,
        action: useLofted ? 'lofted_pass' : 'pass',
        targetX: forwardMate.x,
        targetZ: forwardMate.z,
        shotPower: 0.6,
      };
    }

    // Defenders & midfielders recycle possession cleanly when tightly pressed
    if (
      bot.role !== 'forward' &&
      bot.x * attackDir < 12 &&
      oppDirectlyInFront &&
      nearestOppDist < 3.6 &&
      bot.kickCooldown <= 0
    ) {
      const supportMate = findBestPassTarget(bot, teammates, attackDir, 0, opponents, -0.35);
      if (
        supportMate &&
        supportMate.role !== 'gk' &&
        (supportMate.x - bot.x) * attackDir > -5.5 &&
        !isPassingLaneBlocked(bot.x, bot.z, supportMate.x, supportMate.z, opponents)
      ) {
        const supDist = Math.hypot(supportMate.x - bot.x, supportMate.z - bot.z);
        return {
          moveX: attackDir,
          moveZ: 0,
          sprint: false,
          jump: false,
          action: supDist > 23 ? 'lofted_pass' : 'pass',
          targetX: supportMate.x,
          targetZ: supportMate.z,
          shotPower: 0.56,
        };
      }
    }

    // Composed dribble into open channel away from nearest defender
    let gx = oppGoalX - bot.x;
    let gz = bestCornerZ * 0.35 - bot.z;
    const gLen = Math.hypot(gx, gz) || 1;
    gx /= gLen;
    gz /= gLen;

    if (nearestOpp && nearestOppDist < 7.2) {
      const awayZ = bot.z >= nearestOpp.z ? 0.78 : -0.78;
      gz += awayZ * (1 - nearestOppDist / 7.2);
      const n = Math.hypot(gx, gz) || 1;
      gx /= n;
      gz /= n;
    }

    return {
      moveX: gx,
      moveZ: gz,
      sprint: bot.stamina > 36 && distToOppGoal > 18 && nearestOppDist > 4.8,
      jump: false,
      action: 'none',
      targetX: oppGoalX,
      targetZ: 0,
      shotPower: 0,
    };
  }

  // Contest aerial balls with natural header jump
  if (distToBall < 2.3 && ball.y > 1.25 && ball.y < 2.7 && bot.y <= 0.02) {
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

  const teamOwnsBall = ballOwner !== undefined && ballOwner.team === bot.team;

  if (isTeamChaser && !teamOwnsBall) {
    let targetX = ball.x + ball.vx * 0.26;
    let targetZ = ball.z + ball.vz * 0.26;

    if (ballOwner && ballOwner.team !== bot.team && distToBall > 1.9) {
      targetX = ball.x - attackDir * 1.35;
      targetZ = ball.z * 0.94;
    }

    targetX = Math.max(-PITCH_HALF_X + 1.0, Math.min(PITCH_HALF_X - 1.0, targetX));
    targetZ = Math.max(-PITCH_HALF_Z + 1.0, Math.min(PITCH_HALF_Z - 1.0, targetZ));

    const dx = targetX - bot.x;
    const dz = targetZ - bot.z;
    const d = Math.hypot(dx, dz);
    return {
      moveX: d > 0.4 ? dx / d : 0,
      moveZ: d > 0.4 ? dz / d : 0,
      sprint: d > 4.5 && bot.stamina > 24,
      jump: false,
      action: 'none',
      targetX,
      targetZ,
      shotPower: 0,
    };
  }

  // Off-ball PES/FIFA tactical positioning across 92x58m pitch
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

  if (carrier && carrier.role === 'gk') {
    // GK is holding the ball: outfielders push out of the box & spread wide for near/far aerial targets!
    if (bot.role === 'defender') {
      targetProgress = Math.max(homeProgress + 12.0, -20.0);
      anchorZ = Math.sign(bot.homeZ || (bot.number % 2 === 0 ? 1 : -1)) * Math.max(13.5, Math.abs(bot.homeZ));
    } else if (bot.role === 'midfielder') {
      targetProgress = Math.max(homeProgress + 14.0, -4.0);
      anchorZ = bot.homeZ * 1.05;
    } else {
      targetProgress = Math.max(homeProgress + 16.0, 12.0);
      anchorZ = bot.homeZ;
    }
  } else if (teamHasBall) {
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
      // Primary striker / runner attacks space in behind on opposite channel
      targetProgress = Math.min(
        PITCH_HALF_X - 4.5,
        Math.max(homeProgress + 14.5, ballProgress + 11.5),
      );
      const wideLane = Math.max(8.5, Math.abs(bot.homeZ) * 0.9);
      if (ballProgress > 24) {
        targetProgress = PITCH_HALF_X - 6.0;
        anchorZ = oppositeSide * 7.2;
      } else {
        anchorZ = oppositeSide * Math.min(PITCH_HALF_Z - 4.0, wideLane);
      }
    } else if (runnerRank === 1 && bot.role !== 'defender') {
      // Second attacker stretches opposite wing / half-space for crosses & triangles
      targetProgress = Math.min(
        PITCH_HALF_X - 7.5,
        Math.max(homeProgress + 12.0, ballProgress + 7.5),
      );
      const wingSide = -oppositeSide;
      anchorZ =
        Math.abs(refZ - wingSide * 11.5) < 6.5
          ? oppositeSide * 15.5
          : wingSide * Math.max(8.8, Math.abs(bot.homeZ) * 0.95);
    } else if (bot.role === 'forward') {
      targetProgress = Math.min(
        PITCH_HALF_X - 5.2,
        Math.max(homeProgress + 13.0, ballProgress + 10.0),
      );
      const naturalSide = bot.homeZ !== 0 ? Math.sign(bot.homeZ) : oppositeSide;
      anchorZ =
        Math.abs(refZ - naturalSide * 9.5) < 6.0
          ? oppositeSide * 12.0
          : naturalSide * Math.max(8.5, Math.abs(bot.homeZ) * 0.92);
    } else if (bot.role === 'midfielder') {
      targetProgress = Math.min(
        PITCH_HALF_X - 10.5,
        Math.max(homeProgress + 10.0, ballProgress + 3.5),
      );
      anchorZ =
        Math.abs(refZ - bot.homeZ) < 5.5
          ? bot.homeZ + oppositeSide * 7.5
          : bot.homeZ * 0.95;
    } else {
      // Defenders push up to support midfield & offer wide switch while guarding counters
      targetProgress = Math.min(
        PITCH_HALF_X - 18.0,
        Math.max(homeProgress + 7.5, ballProgress - 11.0),
      );
      anchorZ = bot.homeZ * 0.82 + refZ * 0.18;
    }

    // Offside awareness: time runs with 2nd-last opponent (or ball)
    const oppSorted = opponents
      .map((o) => o.x * attackDir)
      .sort((a, b) => b - a);
    const offsideLine = Math.max(
      ballProgress,
      oppSorted.length >= 2 ? oppSorted[1] - 0.5 : PITCH_HALF_X - 3,
    );
    if (targetProgress > 0.5) {
      targetProgress = Math.min(targetProgress, Math.max(ballProgress + 3.5, offsideLine));
    }

    // Maintain passing-triangle spacing around ball carrier
    const candX = targetProgress * attackDir;
    const dToCarrier = Math.hypot(candX - refX, anchorZ - refZ);
    if (dToCarrier < 6.8) {
      targetProgress = Math.min(PITCH_HALF_X - 5.0, targetProgress + 5.5);
      anchorZ += (anchorZ >= refZ ? 1 : -1) * 6.5;
    }
  } else {
    // Compact PES/FIFA defensive block + zonal runner tracking
    if (bot.role === 'defender') {
      targetProgress = homeProgress + Math.min(4.8, ballProgress * 0.34) - 3.2;
      anchorZ = bot.homeZ * 0.7 + ball.z * 0.32;
      const danger = opponents.find(
        (o) =>
          o.role !== 'gk' &&
          o.x * attackDir < 4 &&
          Math.abs(o.z - bot.homeZ) < 10.5,
      );
      if (danger) {
        targetProgress = Math.min(targetProgress, danger.x * attackDir - 1.8);
        anchorZ = anchorZ * 0.55 + danger.z * 0.45;
      }
    } else if (bot.role === 'midfielder') {
      targetProgress = homeProgress + ballProgress * 0.4 - 3.5;
      anchorZ = bot.homeZ * 0.76 + ball.z * 0.28;
    } else {
      targetProgress = Math.max(homeProgress + ballProgress * 0.32, ballProgress + 2.8);
      anchorZ = bot.homeZ * 0.85 + (ball.z >= 0 ? -4.8 : 4.8);
    }
  }

  let anchorX = targetProgress * attackDir;

  // Keep clean tactical spacing so teammates never clump on top of each other in 11v11
  for (const mate of teammates) {
    if (mate.role === 'gk') continue;
    const mdx = anchorX - mate.x;
    const mdz = anchorZ - mate.z;
    const md = Math.hypot(mdx, mdz);
    if (md > 0.01 && md < 5.2) {
      const push = (5.2 - md) * 0.65;
      anchorX += (mdx / md) * push;
      anchorZ += (mdz / md) * push;
    }
  }

  anchorX = Math.max(-PITCH_HALF_X + 4.0, Math.min(PITCH_HALF_X - 4.0, anchorX));
  anchorZ = Math.max(-PITCH_HALF_Z + 2.2, Math.min(PITCH_HALF_Z - 2.2, anchorZ));

  const dx = anchorX - bot.x;
  const dz = anchorZ - bot.z;
  const d = Math.hypot(dx, dz);

  return {
    moveX: d > 0.85 ? dx / d : 0,
    moveZ: d > 0.85 ? dz / d : 0,
    sprint: d > 7.0 && bot.stamina > 28 && profile.reactionRate >= 0.65,
    jump: false,
    action: 'none',
    targetX: anchorX,
    targetZ: anchorZ,
    shotPower: 0,
  };
}
