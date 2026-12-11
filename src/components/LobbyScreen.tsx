import React, { useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Play,
  Shield,
  Sliders,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CameraMode,
  CustomTeamConfig,
  Difficulty,
  FormationStyle,
  GameSettings,
  GameSpeed,
  MatchSettings,
  PlayerMode,
  PlayerModelStyle,
  TEAM_KITS,
  TeamFormat,
  deriveShortName,
  kitToTeamConfig,
} from '../game/types';

interface LobbyScreenProps {
  matchSettings: MatchSettings;
  gameSettings: GameSettings;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onChangeMatch: (next: MatchSettings) => void;
  onChangeGame: (next: GameSettings) => void;
  onStartMatch: () => void;
}

const COLOR_SWATCHES = [
  '#c81e1e',
  '#1e40af',
  '#18181b',
  '#047857',
  '#ea580c',
  '#7f1d1d',
  '#7c3aed',
  '#0284c7',
  '#ca8a04',
  '#f8fafc',
];

const SHORTS_SWATCHES = ['#ffffff', '#0f172a', '#18181b', '#1e3a8a', '#064e3b'];

const FORMATION_LABELS: Record<FormationStyle, string> = {
  balanced: 'Dengeli · 4-3-3',
  attack: 'Hücum · 3-4-3',
  defense: 'Savunma · 5-3-2',
};

const FORMATION_NODES: Record<FormationStyle, Array<[number, number]>> = {
  balanced: [
    [10, 50],
    [30, 18],
    [28, 39],
    [28, 61],
    [30, 82],
    [54, 24],
    [52, 50],
    [54, 76],
    [79, 20],
    [83, 50],
    [79, 80],
  ],
  attack: [
    [10, 50],
    [28, 22],
    [26, 50],
    [28, 78],
    [54, 16],
    [52, 39],
    [52, 61],
    [54, 84],
    [82, 22],
    [86, 50],
    [82, 78],
  ],
  defense: [
    [10, 50],
    [29, 13],
    [26, 32],
    [25, 50],
    [26, 68],
    [29, 87],
    [53, 25],
    [50, 50],
    [53, 75],
    [78, 34],
    [78, 66],
  ],
};

const JerseyBadge: React.FC<{
  primary: string;
  secondary: string;
  shorts: string;
  number: string;
}> = ({ primary, secondary, shorts, number }) => (
  <svg viewBox="0 0 64 68" className="w-11 h-12 sm:w-12 sm:h-13 shrink-0" aria-hidden="true">
    {/* Jersey torso + sleeves */}
    <path
      d="M20 8L8 16L13 27L20 24V44H44V24L51 27L56 16L44 8L38 11C34 13 30 13 26 11L20 8Z"
      fill={primary}
      stroke="rgba(255,255,255,0.45)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {/* Accent chest stripe */}
    <path d="M20 20H44V25H20Z" fill={secondary} opacity="0.88" />
    {/* Collar */}
    <path
      d="M26 10C29 14 35 14 38 10"
      fill="none"
      stroke={secondary}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Shorts */}
    <path
      d="M20 45H44L47 61H34L32 53L30 61H17L20 45Z"
      fill={shorts}
      stroke="rgba(255,255,255,0.35)"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <text
      x="32"
      y="38"
      textAnchor="middle"
      fill="#ffffff"
      fontSize="12"
      fontWeight="800"
      fontFamily="monospace"
      stroke="#0f172a"
      strokeWidth="0.7"
    >
      {number}
    </text>
  </svg>
);

const TacticalMiniPitch: React.FC<{
  formation: FormationStyle;
  teamColor: string;
  teamSize: TeamFormat;
}> = ({ formation, teamColor, teamSize }) => {
  const allNodes = FORMATION_NODES[formation];
  // Pick GK + evenly distributed outfield lines (DEF/MID/FWD) regardless of teamSize (2..11)
  const visibleNodes =
    teamSize >= allNodes.length
      ? allNodes
      : [
          allNodes[0],
          ...Array.from({ length: Math.max(1, teamSize - 1) }, (_, idx) => {
            const outfieldCount = allNodes.length - 1;
            const pick =
              1 + Math.round(((idx + 0.5) / Math.max(1, teamSize - 1)) * (outfieldCount - 1));
            return allNodes[Math.min(allNodes.length - 1, pick)];
          }),
        ];
  return (
    <svg
      viewBox="0 0 180 100"
      className="w-full h-24 rounded-lg border border-emerald-400/25 bg-[#0e3f23]"
      aria-label="Diziliş önizlemesi"
    >
      {/* Pitch mow stripes */}
      <rect x="0" y="0" width="30" height="100" fill="#134e2c" />
      <rect x="60" y="0" width="30" height="100" fill="#134e2c" />
      <rect x="120" y="0" width="30" height="100" fill="#134e2c" />
      {/* Field lines */}
      <rect
        x="6"
        y="6"
        width="168"
        height="88"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.2"
      />
      <line x1="90" y1="6" x2="90" y2="94" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      <circle cx="90" cy="50" r="13" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      <rect x="6" y="25" width="22" height="50" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.1" />
      <rect x="152" y="25" width="22" height="50" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.1" />
      {visibleNodes.map(([px, py], i) => (
        <g key={i}>
          <circle
            cx={(px / 100) * 164 + 8}
            cy={(py / 100) * 84 + 8}
            r="4.3"
            fill={i === 0 ? '#facc15' : teamColor}
            stroke="#ffffff"
            strokeWidth="1.3"
          />
        </g>
      ))}
    </svg>
  );
};

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  matchSettings,
  gameSettings,
  isFullscreen,
  onToggleFullscreen,
  onChangeMatch,
  onChangeGame,
  onStartMatch,
}) => {
  const [activeTab, setActiveTab] = useState<'team' | 'match' | 'game'>('team');
  const [editingSide, setEditingSide] = useState<'home' | 'away'>('home');

  const activeTeam: CustomTeamConfig =
    editingSide === 'home' ? matchSettings.homeTeam : matchSettings.awayTeam;

  const updateSideTeam = (patch: Partial<CustomTeamConfig>) => {
    const updated: CustomTeamConfig = { ...activeTeam, ...patch };
    if (patch.name !== undefined && patch.shortName === undefined) {
      updated.shortName = deriveShortName(patch.name);
    }
    if (editingSide === 'home') {
      onChangeMatch({ ...matchSettings, homeTeam: updated });
    } else {
      onChangeMatch({ ...matchSettings, awayTeam: updated });
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none tg-safe-top tg-safe-bottom">
      {/* Pro broadcast side scrim preserving stadium atmosphere */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(100deg, rgba(6,10,18,0.92) 0%, rgba(8,14,26,0.72) 48%, rgba(6,10,18,0.18) 100%)',
        }}
      />

      <main className="relative z-10 flex-1 min-h-0 flex items-center px-3 sm:px-8 lg:px-14 py-2 sm:py-4 overflow-hidden">
        <section
          aria-label="Oyun Lobisi"
          className="pointer-events-auto w-full max-w-[540px] max-h-full overflow-y-auto overscroll-contain touch-pan-y bg-[#090f1b]/96 border border-white/14 rounded-2xl shadow-2xl overflow-x-hidden"
        >
          {/* Pro Emerald-Gold Broadcast Top Accent */}
          <div className="h-1 w-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400" />

          <div className="p-4 sm:p-5">
            {/* Brand Header + Quick Controls */}
            <div className="flex items-center justify-between gap-2.5 mb-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <svg
                  viewBox="0 0 56 56"
                  className="w-10 h-10 sm:w-11 sm:h-11 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M28 4L48 12V28C48 40 39 48.5 28 52C17 48.5 8 40 8 28V12L28 4Z"
                    fill="#0f3f26"
                    stroke="#facc15"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="28"
                    cy="27"
                    r="10.5"
                    fill="#f8fafc"
                    stroke="#0f172a"
                    strokeWidth="1.5"
                  />
                  <path d="M28 20L33 24L31 30H25L23 24L28 20Z" fill="#0f172a" />
                </svg>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-xl sm:text-2xl font-black tracking-tight text-white leading-none truncate">
                      SAHA 3D FUTBOL
                    </h1>
                    <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                      MATCHDAY
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-300 mt-1 truncate">
                    Gerçekçi Futbol Kuralları · Akıllı Takım Yapay Zekası
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onChangeGame({
                      ...gameSettings,
                      soundEnabled: !gameSettings.soundEnabled,
                    })
                  }
                  title={gameSettings.soundEnabled ? 'Sesi Kapat' : 'Sesi Aç'}
                  aria-label={gameSettings.soundEnabled ? 'Sesi Kapat' : 'Sesi Aç'}
                  className="h-9 w-9 flex items-center justify-center rounded-lg bg-[#121c2e] hover:bg-[#1a2842] active:scale-95 border border-white/14 text-slate-200 transition-all cursor-pointer"
                >
                  {gameSettings.soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                </button>
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran / Yan Ekran'}
                  aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran Aç'}
                  className="h-9 px-2.5 flex items-center gap-1.5 rounded-lg bg-[#121c2e] hover:bg-[#1a2842] active:scale-95 border border-white/14 text-xs font-semibold text-slate-200 transition-all cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                  <span className="hidden sm:inline">
                    {isFullscreen ? 'Küçült' : 'Tam Ekran'}
                  </span>
                </button>
              </div>
            </div>

            {/* FIFA / EA FC Style Matchday Matchup Hero Card */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 p-2.5 sm:p-3 mb-3.5 rounded-xl bg-gradient-to-r from-[#101c2f] via-[#0c1524] to-[#101c2f] border border-white/12">
              <button
                type="button"
                onClick={() => {
                  setEditingSide('home');
                  setActiveTab('team');
                }}
                className={`flex items-center gap-2.5 p-1.5 rounded-lg border text-left transition-all cursor-pointer min-w-0 ${
                  editingSide === 'home'
                    ? 'bg-emerald-500/12 border-emerald-400/70'
                    : 'bg-transparent border-transparent hover:bg-white/5'
                }`}
              >
                <JerseyBadge
                  primary={matchSettings.homeTeam.primaryColor}
                  secondary={matchSettings.homeTeam.secondaryColor}
                  shorts={matchSettings.homeTeam.shortsColor}
                  number="10"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Ev Sahibi
                  </div>
                  <div className="font-display font-extrabold text-sm sm:text-base text-white truncate leading-tight">
                    {matchSettings.homeTeam.name || 'Takımım'}
                  </div>
                  <div className="text-[10px] font-mono-num text-slate-300 truncate mt-0.5">
                    {matchSettings.homeTeam.shortName}
                    <span className="hidden sm:inline">
                      {' '}
                      · {FORMATION_LABELS[matchSettings.homeTeam.formation].split('·')[1]?.trim()}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex flex-col items-center px-1.5">
                <div className="w-9 h-9 rounded-lg bg-[#070b13] border border-amber-400/50 flex items-center justify-center font-display font-black text-sm text-amber-300 shadow-inner">
                  VS
                </div>
                <span className="mt-1 font-mono-num text-[10px] font-bold text-slate-300">
                  {matchSettings.teamSize}v{matchSettings.teamSize}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingSide('away');
                  setActiveTab('team');
                }}
                className={`flex items-center justify-end gap-2.5 p-1.5 rounded-lg border text-right transition-all cursor-pointer min-w-0 ${
                  editingSide === 'away'
                    ? 'bg-sky-500/12 border-sky-400/70'
                    : 'bg-transparent border-transparent hover:bg-white/5'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                    Deplasman
                  </div>
                  <div className="font-display font-extrabold text-sm sm:text-base text-white truncate leading-tight">
                    {matchSettings.awayTeam.name || 'Rakip'}
                  </div>
                  <div className="text-[10px] font-mono-num text-slate-300 truncate mt-0.5">
                    <span className="hidden sm:inline">
                      {FORMATION_LABELS[matchSettings.awayTeam.formation].split('·')[1]?.trim()} ·{' '}
                    </span>
                    {matchSettings.awayTeam.shortName}
                  </div>
                </div>
                <JerseyBadge
                  primary={matchSettings.awayTeam.primaryColor}
                  secondary={matchSettings.awayTeam.secondaryColor}
                  shorts={matchSettings.awayTeam.shortsColor}
                  number="9"
                />
              </button>
            </div>

            {/* 3-Tab Pro Segmented Navigation */}
            <div
              role="tablist"
              aria-label="Lobi Ayarları"
              className="grid grid-cols-3 gap-1 p-1 bg-[#060a12] border border-white/10 rounded-lg mb-3.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'team'}
                onClick={() => setActiveTab('team')}
                className={`py-2 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'team'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Shield size={14} />
                <span>Takım Kur</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'match'}
                onClick={() => setActiveTab('match')}
                className={`py-2 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'match'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users size={14} />
                <span>Maç Ayarı</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'game'}
                onClick={() => setActiveTab('game')}
                className={`py-2 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'game'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sliders size={14} />
                <span>Oyun Ayarı</span>
              </button>
            </div>

            {activeTab === 'team' && (
              <div className="space-y-3">
                {/* Team Name + Short Tag */}
                <div className="grid grid-cols-[1fr_88px] gap-2.5">
                  <div>
                    <label
                      htmlFor="team-name-input"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1"
                    >
                      {editingSide === 'home' ? 'Ev Sahibi Takım Adı' : 'Deplasman Takım Adı'}
                    </label>
                    <input
                      id="team-name-input"
                      type="text"
                      maxLength={22}
                      value={activeTeam.name}
                      onChange={(e) => updateSideTeam({ name: e.target.value })}
                      placeholder="Örn: Yıldız Spor"
                      className="w-full px-3 py-2 rounded-lg bg-[#060a12] border border-white/15 focus:border-emerald-400 focus:outline-none text-sm font-semibold text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="team-short-input"
                      className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1"
                    >
                      Etiket
                    </label>
                    <input
                      id="team-short-input"
                      type="text"
                      maxLength={3}
                      value={activeTeam.shortName}
                      onChange={(e) =>
                        updateSideTeam({
                          shortName: e.target.value
                            .toUpperCase()
                            .replace(/[^A-ZÇĞİÖŞÜ0-9]/g, '')
                            .slice(0, 3),
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg bg-[#060a12] border border-white/15 focus:border-emerald-400 focus:outline-none text-sm font-mono-num font-bold text-center text-white uppercase"
                    />
                  </div>
                </div>

                {/* Club Templates */}
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Hazır Kulüp Kadroları
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TEAM_KITS.map((kit) => (
                      <button
                        key={kit.id}
                        type="button"
                        onClick={() =>
                          updateSideTeam(kitToTeamConfig(kit, activeTeam.formation))
                        }
                        className="px-2.5 py-1 rounded-md bg-[#121c2e] hover:bg-[#1a2842] border border-white/12 text-[11px] font-bold text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-xs border border-white/35"
                          style={{ backgroundColor: kit.primary }}
                        />
                        <span>{kit.shortName}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Jersey & Shorts Colors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      <span>Forma Rengi</span>
                      <label className="text-[11px] text-emerald-400 cursor-pointer hover:underline flex items-center gap-1 normal-case">
                        <span>Özel</span>
                        <input
                          type="color"
                          aria-label="Özel forma rengi seç"
                          value={activeTeam.primaryColor}
                          onChange={(e) =>
                            updateSideTeam({ primaryColor: e.target.value })
                          }
                          className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Forma rengi ${hex}`}
                          onClick={() => updateSideTeam({ primaryColor: hex })}
                          style={{ backgroundColor: hex }}
                          className={`w-6 h-6 rounded-md border-2 transition-transform cursor-pointer ${
                            activeTeam.primaryColor.toLowerCase() === hex
                              ? 'border-yellow-400 scale-110'
                              : 'border-white/25 hover:scale-105'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Şort Rengi
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SHORTS_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Şort rengi ${hex}`}
                          onClick={() => updateSideTeam({ shortsColor: hex })}
                          style={{ backgroundColor: hex }}
                          className={`w-6 h-6 rounded-md border-2 transition-transform cursor-pointer ${
                            activeTeam.shortsColor.toLowerCase() === hex
                              ? 'border-yellow-400 scale-110'
                              : 'border-white/25 hover:scale-105'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tactical Formation + Live Mini-Pitch Diagram */}
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_170px] gap-2.5 items-center pt-2 border-t border-white/10">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Taktik Diziliş
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-1 gap-1.5">
                      {(
                        [
                          { id: 'balanced', label: 'Dengeli (4-3-3)' },
                          { id: 'attack', label: 'Hücum (3-4-3)' },
                          { id: 'defense', label: 'Savunma (5-3-2)' },
                        ] as Array<{ id: FormationStyle; label: string }>
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => updateSideTeam({ formation: f.id })}
                          className={`py-1.5 px-2.5 text-[11px] font-bold rounded-lg border text-left transition-all cursor-pointer ${
                            activeTeam.formation === f.id
                              ? 'bg-emerald-500/20 border-emerald-400 text-white'
                              : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <TacticalMiniPitch
                    formation={activeTeam.formation}
                    teamColor={activeTeam.primaryColor}
                    teamSize={matchSettings.teamSize}
                  />
                </div>
              </div>
            )}

            {activeTab === 'match' && (
              <div className="space-y-3.5">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Oyuncu Modu
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'solo', label: 'Tek Oyuncu' },
                        { id: 'coop', label: '2 Kişi Ortak' },
                        { id: 'versus', label: '2 Kişi Karşı' },
                      ] as Array<{ id: PlayerMode; label: string }>
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() =>
                          onChangeMatch({ ...matchSettings, playerMode: mode.id })
                        }
                        className={`py-2 px-2 text-xs font-bold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                          matchSettings.playerMode === mode.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    <span>Kadro Boyutu</span>
                    <span className="text-emerald-400 font-mono-num">
                      {matchSettings.teamSize}v{matchSettings.teamSize}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {([2, 3, 4, 5, 7, 11] as TeamFormat[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() =>
                          onChangeMatch({ ...matchSettings, teamSize: size })
                        }
                        className={`py-2 px-1.5 text-xs font-bold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                          matchSettings.teamSize === size
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {size}v{size}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Akıllı Yapay Zeka Zorluğu
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'easy', label: 'Kolay' },
                        { id: 'medium', label: 'Orta' },
                        { id: 'hard', label: 'Zor (Pro)' },
                      ] as Array<{ id: Difficulty; label: string }>
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          onChangeMatch({ ...matchSettings, difficulty: d.id })
                        }
                        className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                          matchSettings.difficulty === d.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Maç Süresi
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[120, 180, 300].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() =>
                            onChangeMatch({
                              ...matchSettings,
                              durationSeconds: sec,
                            })
                          }
                          className={`py-2 px-1.5 text-xs font-bold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                            matchSettings.durationSeconds === sec
                              ? 'bg-emerald-500/20 border-emerald-400 text-white'
                              : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {sec / 60} Dk
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Oyun Hızı
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'slow', label: 'Rahat' },
                          { id: 'normal', label: 'Dengeli' },
                          { id: 'fast', label: 'Tempolu' },
                        ] as Array<{ id: GameSpeed; label: string }>
                      ).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            onChangeMatch({ ...matchSettings, gameSpeed: s.id })
                          }
                          className={`py-2 px-1 text-[11px] font-bold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                            matchSettings.gameSpeed === s.id
                              ? 'bg-emerald-500/20 border-emerald-400 text-white'
                              : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'game' && (
              <div className="space-y-3.5">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    3D Oyuncu Modeli
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'xbot', label: 'Atletik 3D' },
                        { id: 'robot', label: 'Robot 3D' },
                        { id: 'procedural', label: 'Klasik Rig' },
                      ] as Array<{ id: PlayerModelStyle; label: string }>
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onChangeGame({ ...gameSettings, playerModel: m.id })
                        }
                        className={`py-2 px-2 text-xs font-bold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                          (gameSettings.playerModel ?? 'xbot') === m.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Kamera Açısı
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                    {(
                      [
                        { id: 'dynamic', label: 'Dinamik' },
                        { id: 'broadcast', label: 'Yayın' },
                        { id: 'close', label: 'Yakın' },
                        { id: 'pro', label: 'Kale Arkası' },
                        { id: 'overhead', label: 'Kuş Bakışı' },
                      ] as Array<{ id: CameraMode; label: string }>
                    ).map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() =>
                          onChangeGame({ ...gameSettings, cameraMode: cam.id })
                        }
                        className={`py-2 px-1.5 text-[11px] font-bold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                          gameSettings.cameraMode === cam.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {cam.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    <span>Yakınlaştırma / Uzaklaştırma</span>
                    <span className="font-mono-num text-emerald-400">
                      {Math.round((2.15 - (gameSettings.cameraZoom ?? 1.0)) * 85)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { val: 0.72, label: 'Yakın' },
                      { val: 1.0, label: 'Normal' },
                      { val: 1.38, label: 'Uzak' },
                    ].map((z) => {
                      const active =
                        Math.abs((gameSettings.cameraZoom ?? 1.0) - z.val) < 0.12;
                      return (
                        <button
                          key={z.label}
                          type="button"
                          onClick={() =>
                            onChangeGame({ ...gameSettings, cameraZoom: z.val })
                          }
                          className={`py-2 px-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                            active
                              ? 'bg-emerald-500/20 border-emerald-400 text-white'
                              : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {z.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Grafik ve FPS Performansı
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeGame({ ...gameSettings, highQuality: true })
                      }
                      className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                        gameSettings.highQuality
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      Yüksek (Gölgeli)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeGame({ ...gameSettings, highQuality: false })
                      }
                      className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                        !gameSettings.highQuality
                          ? 'bg-emerald-500/20 border-emerald-400 text-white'
                          : 'bg-[#121c2e] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      Maksimum FPS (Hızlı)
                    </button>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={onToggleFullscreen}
                    className="w-full py-2.5 px-3 flex items-center justify-center gap-2 rounded-lg bg-[#121c2e] hover:bg-[#1a2842] border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                    <span>
                      {isFullscreen
                        ? 'Tam Ekrandan Çık'
                        : 'Tam Ekran / Yan Ekran Modunu Aç'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Primary Match Kickoff CTA */}
            <button
              type="button"
              data-start="true"
              onClick={onStartMatch}
              className="mt-4 w-full py-3 sm:py-3.5 px-6 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 active:scale-[0.99] text-slate-950 font-display text-lg sm:text-xl font-black tracking-wide rounded-xl border-b-4 border-emerald-700 flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer"
            >
              <Play size={20} className="fill-slate-950" />
              <span>
                MAÇA ÇIK · {matchSettings.homeTeam.shortName} vs{' '}
                {matchSettings.awayTeam.shortName}
              </span>
            </button>
          </div>
        </section>
      </main>

      {/* Clean flat bottom control hint bar */}
      <footer className="relative z-10 px-6 pb-3 text-center sm:text-left">
        <p className="hidden lg:block text-xs text-slate-300/90 font-medium tracking-wide">
          {matchSettings.playerMode === 'solo'
            ? 'WASD / Oklar Hareket · Shift Koş · Space Zıpla / Kafa · E Pas · F / Tık Şut · Q Oyuncu Değiştir · Esc Duraklat'
            : '1. Oyuncu: WASD + E Pas + F Şut + Space Zıpla + Q Değiş · 2. Oyuncu: Oklar + Enter Pas + L Şut + K Zıpla + O Değiş'}
        </p>
        <p className="lg:hidden text-[11px] text-slate-300/90 font-medium">
          Joysticki ileri itince otomatik koşar; çoklu dokunmatik ile aynı anda pas ve şut atabilirsin
        </p>
      </footer>
    </div>
  );
};
