export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type TeamFormat = 2 | 3 | 4 | 5 | 7 | 11; // players per side (including goalkeeper)
export type PlayerMode = 'solo' | 'coop' | 'versus';
export type FormationStyle = 'balanced' | 'attack' | 'defense';
export type CameraMode = 'dynamic' | 'broadcast' | 'close' | 'pro' | 'overhead';
export type GameSpeed = 'slow' | 'normal' | 'fast';
export type PlayerModelStyle = 'xbot' | 'robot' | 'procedural';
export type TeamId = 'home' | 'away';

export interface TeamKit {
  id: string;
  name: string;
  shortName: string;
  primary: string;
  secondary: string;
  shorts: string;
  gkColor: string;
}

export interface CustomTeamConfig {
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  shortsColor: string;
  gkColor: string;
  formation: FormationStyle;
}

export interface MatchSettings {
  durationSeconds: number; // 120, 180, 300
  difficulty: Difficulty;
  teamSize: TeamFormat;
  playerMode: PlayerMode;
  gameSpeed: GameSpeed;
  homeTeam: CustomTeamConfig;
  awayTeam: CustomTeamConfig;
}

export interface GameSettings {
  cameraMode: CameraMode;
  cameraZoom: number; // 0.6 (yakın) .. 1.55 (uzak)
  soundEnabled: boolean;
  highQuality: boolean;
  playerModel: PlayerModelStyle;
}

export type PlayerRole = 'gk' | 'defender' | 'midfielder' | 'forward';

export type PlayerAnimState =
  | 'idle'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'pass'
  | 'shoot'
  | 'throwin'
  | 'dive'
  | 'celebrate';

export interface PlayerSim {
  id: string;
  team: TeamId;
  role: PlayerRole;
  number: number;
  isHumanControlled: boolean;
  humanSlot?: 1 | 2 | null;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: number;
  homeX: number;
  homeZ: number;
  stamina: number;
  animState: PlayerAnimState;
  animTimer: number;
  gaitPhase: number;
  kickCooldown: number;
  tackleCooldown: number;
  dribbleTimer: number;
  diveDirZ: number;
  landingSquash: number;
}

export interface BallSim {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinZ: number;
  lastTouchTeam: TeamId | null;
  lastTouchPlayerId: string | null;
  ownerId: string | null;
}

export interface MatchStats {
  homeScore: number;
  awayScore: number;
  homeShots: number;
  awayShots: number;
  homePasses: number;
  awayPasses: number;
  homePossessionTime: number;
  awayPossessionTime: number;
}

export interface GoalEvent {
  scoringTeam: TeamId;
  scorerNumber: number;
  teamName: string;
  isOwnGoal: boolean;
}

export type SetPieceType =
  | 'throwin'
  | 'corner'
  | 'goalkick'
  | 'freekick'
  | 'penalty'
  | 'offside';

export interface SetPieceEvent {
  type: SetPieceType;
  awardedTeam: TeamId;
  teamName: string;
  restartX: number;
  restartZ: number;
  isHumanTurn?: boolean;
  hint?: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  timeRemaining: number;
  stats: MatchStats;
  stamina: number;
  shotCharge: number;
  isChargingShot: boolean;
  activePlayerNumber: number;
  secondPlayerNumber: number | null;
  playerMode: PlayerMode;
  goalBanner: GoalEvent | null;
  setPieceBanner: SetPieceEvent | null;
  cameraMode: CameraMode;
  cameraZoom: number;
  soundEnabled: boolean;
}

export const TEAM_KITS: TeamKit[] = [
  {
    id: 'kirmizi',
    name: 'Anadolu Yıldızları',
    shortName: 'AND',
    primary: '#c81e1e',
    secondary: '#facc15',
    shorts: '#ffffff',
    gkColor: '#0284c7',
  },
  {
    id: 'lacivert',
    name: 'Marmara Gücü',
    shortName: 'MRM',
    primary: '#1e40af',
    secondary: '#fde047',
    shorts: '#0f172a',
    gkColor: '#059669',
  },
  {
    id: 'siyah_beyaz',
    name: 'Boğaz Kartalları',
    shortName: 'BGZ',
    primary: '#18181b',
    secondary: '#f8fafc',
    shorts: '#18181b',
    gkColor: '#d97706',
  },
  {
    id: 'turuncu',
    name: 'Akdeniz Aslanları',
    shortName: 'AKD',
    primary: '#ea580c',
    secondary: '#f8fafc',
    shorts: '#1e1b4b',
    gkColor: '#0d9488',
  },
  {
    id: 'yesil',
    name: 'Karadeniz Fırtınası',
    shortName: 'KRD',
    primary: '#047857',
    secondary: '#fde047',
    shorts: '#064e3b',
    gkColor: '#be123c',
  },
  {
    id: 'bordo',
    name: 'Başkent FK',
    shortName: 'BSK',
    primary: '#7f1d1d',
    secondary: '#38bdf8',
    shorts: '#0f172a',
    gkColor: '#ca8a04',
  },
];

export function kitToTeamConfig(
  kit: TeamKit,
  formation: FormationStyle = 'balanced',
): CustomTeamConfig {
  return {
    name: kit.name,
    shortName: kit.shortName,
    primaryColor: kit.primary,
    secondaryColor: kit.secondary,
    shortsColor: kit.shorts,
    gkColor: kit.gkColor,
    formation,
  };
}

export function deriveShortName(name: string): string {
  const cleaned = name.trim().toUpperCase().replace(/[^A-ZÇĞİÖŞÜ0-9 ]/g, '');
  if (!cleaned) return 'TKM';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 3) {
    return (words[0][0] + words[1][0] + words[2][0]).slice(0, 3);
  }
  if (words.length === 2) {
    return (words[0].slice(0, 2) + words[1][0]).slice(0, 3);
  }
  return cleaned.slice(0, 3);
}

export const DEFAULT_MATCH_SETTINGS: MatchSettings = {
  durationSeconds: 180,
  difficulty: 'medium',
  teamSize: 5,
  playerMode: 'solo',
  gameSpeed: 'normal',
  homeTeam: kitToTeamConfig(TEAM_KITS[0], 'balanced'),
  awayTeam: kitToTeamConfig(TEAM_KITS[1], 'balanced'),
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  cameraMode: 'dynamic',
  cameraZoom: 1.0,
  soundEnabled: true,
  highQuality: true,
  playerModel: 'xbot',
};
