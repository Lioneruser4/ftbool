import React, { useState } from 'react';
import { Maximize2, Minimize2, Shield, Sliders, Users } from 'lucide-react';
import {
  CameraMode,
  CustomTeamConfig,
  Difficulty,
  FormationStyle,
  GameSettings,
  GameSpeed,
  MatchSettings,
  PlayerMode,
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
      {/* Subtle directional gradient scrim so 3D stadium remains vibrant on right */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(9,13,18,0.88) 0%, rgba(9,13,18,0.58) 46%, rgba(9,13,18,0.12) 100%)',
        }}
      />

      <main className="relative z-10 flex-1 min-h-0 flex items-center px-3 sm:px-8 lg:px-14 py-2 sm:py-4 overflow-hidden">
        <section
          aria-label="Oyun Lobisi"
          className="pointer-events-auto w-full max-w-[490px] max-h-full overflow-y-auto overscroll-contain touch-pan-y bg-[#0f1724]/95 border border-white/14 rounded-xl p-4 sm:p-6 shadow-2xl"
        >
          {/* Brand Crest & Title Lockup + Fullscreen Button */}
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3 min-w-0">
              <svg
                viewBox="0 0 56 56"
                className="w-10 h-10 sm:w-12 sm:h-12 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M28 4L48 12V28C48 40 39 48.5 28 52C17 48.5 8 40 8 28V12L28 4Z"
                  fill="#14532d"
                  stroke="#facc15"
                  strokeWidth="2.5"
                />
                <circle
                  cx="28"
                  cy="27"
                  r="11"
                  fill="#f8fafc"
                  stroke="#0f172a"
                  strokeWidth="1.5"
                />
                <path
                  d="M28 20L33 24L31 30H25L23 24L28 20Z"
                  fill="#0f172a"
                />
                <path
                  d="M28 20V16M33 24L37.5 22.5M31 30L34 34M25 30L22 34M23 24L18.5 22.5"
                  stroke="#0f172a"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              <div className="min-w-0">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-none truncate">
                  SAHA 3D FUTBOL
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-300 mt-1 truncate">
                  Akıllı Botlar · Gerçekçi Oyuncular · Özel Takım Kur
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran / Yan Ekran'}
              aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran Aç'}
              className="shrink-0 h-9 px-2.5 flex items-center gap-1.5 rounded-lg bg-[#162133] hover:bg-[#1e2d45] active:scale-95 border border-white/15 text-xs font-semibold text-slate-200 transition-all cursor-pointer"
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              <span className="hidden sm:inline">
                {isFullscreen ? 'Küçült' : 'Tam Ekran'}
              </span>
            </button>
          </div>

          {/* 3-Tab Segmented Navigation: Takım Kur · Maç Ayarı · Oyun Ayarı */}
          <div
            role="tablist"
            aria-label="Lobi Ayarları"
            className="grid grid-cols-3 gap-1 p-1 bg-[#090e17] border border-white/10 rounded-lg mb-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'team'}
              onClick={() => setActiveTab('team')}
              className={`py-2 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'team'
                  ? 'bg-emerald-600 text-white'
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
              className={`py-2 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'match'
                  ? 'bg-emerald-600 text-white'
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
              className={`py-2 px-2 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'game'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sliders size={14} />
              <span>Oyun Ayarı</span>
            </button>
          </div>

          {activeTab === 'team' && (
            <div className="space-y-3.5">
              {/* Toggle between Editing Home Team vs Away Bot Team */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSide('home')}
                  className={`py-2 px-3 rounded-lg border text-left transition-all cursor-pointer ${
                    editingSide === 'home'
                      ? 'bg-emerald-600/20 border-emerald-500 text-white'
                      : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Senin Takımın
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className="w-3 h-3 rounded-xs shrink-0 border border-white/30"
                      style={{ backgroundColor: matchSettings.homeTeam.primaryColor }}
                    />
                    <span className="font-display font-bold text-sm truncate">
                      {matchSettings.homeTeam.name || 'Takımım'}
                    </span>
                    <span className="ml-auto font-mono-num text-[11px] text-emerald-400">
                      {matchSettings.homeTeam.shortName}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setEditingSide('away')}
                  className={`py-2 px-3 rounded-lg border text-left transition-all cursor-pointer ${
                    editingSide === 'away'
                      ? 'bg-emerald-600/20 border-emerald-500 text-white'
                      : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Rakip Botlar
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className="w-3 h-3 rounded-xs shrink-0 border border-white/30"
                      style={{ backgroundColor: matchSettings.awayTeam.primaryColor }}
                    />
                    <span className="font-display font-bold text-sm truncate">
                      {matchSettings.awayTeam.name || 'Rakip'}
                    </span>
                    <span className="ml-auto font-mono-num text-[11px] text-amber-400">
                      {matchSettings.awayTeam.shortName}
                    </span>
                  </div>
                </button>
              </div>

              {/* Custom Team Name + 3-letter Tag */}
              <div className="grid grid-cols-[1fr_92px] gap-2.5">
                <div>
                  <label
                    htmlFor="team-name-input"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    {editingSide === 'home' ? 'Takım Adını Yaz' : 'Rakip Takım Adı'}
                  </label>
                  <input
                    id="team-name-input"
                    type="text"
                    maxLength={22}
                    value={activeTeam.name}
                    onChange={(e) => updateSideTeam({ name: e.target.value })}
                    placeholder="Örn: Yıldız Spor"
                    className="w-full px-3 py-2 rounded-lg bg-[#090e17] border border-white/15 focus:border-emerald-500 focus:outline-none text-sm font-semibold text-white placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="team-short-input"
                    className="block text-xs font-semibold text-slate-300 mb-1"
                  >
                    Kısaltma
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
                    className="w-full px-2.5 py-2 rounded-lg bg-[#090e17] border border-white/15 focus:border-emerald-500 focus:outline-none text-sm font-mono-num font-bold text-center text-white uppercase"
                  />
                </div>
              </div>

              {/* Preset Club Templates */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Hazır Kulüp Şablonları
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TEAM_KITS.map((kit) => (
                    <button
                      key={kit.id}
                      type="button"
                      onClick={() =>
                        updateSideTeam(kitToTeamConfig(kit, activeTeam.formation))
                      }
                      className="px-2.5 py-1 rounded-md bg-[#131d2d] hover:bg-[#1a273d] border border-white/12 text-[11px] font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-xs border border-white/30"
                        style={{ backgroundColor: kit.primary }}
                      />
                      <span>{kit.shortName}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Jersey Primary Color + Custom Color Picker + Shorts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-white/10">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
                    <span>Forma Ana Rengi</span>
                    <label className="text-[11px] text-emerald-400 cursor-pointer hover:underline flex items-center gap-1">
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
                  <div className="text-xs font-semibold text-slate-300 mb-1.5">
                    Şort & Detay Rengi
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

              {/* Formation Style */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Takım Dizilişi & Taktik
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'balanced', label: 'Dengeli' },
                      { id: 'attack', label: 'Hücum' },
                      { id: 'defense', label: 'Savunma' },
                    ] as Array<{ id: FormationStyle; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateSideTeam({ formation: f.id })}
                      className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        activeTeam.formation === f.id
                          ? 'bg-emerald-600/25 border-emerald-500 text-white'
                          : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'match' && (
            <div className="space-y-3.5">
              {/* Oyuncu Modu (Çok Kişili / Tek Kişili) */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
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
                      className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                        matchSettings.playerMode === mode.id
                          ? 'bg-emerald-600/25 border-emerald-500 text-white'
                          : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Takım Formatı (2v2 .. 11v11) */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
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
                      className={`py-2 px-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                        matchSettings.teamSize === size
                          ? 'bg-emerald-600/25 border-emerald-500 text-white'
                          : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {size}v{size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bot Zorluğu */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Akıllı Bot Zorluğu
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'easy', label: 'Kolay' },
                      { id: 'medium', label: 'Orta' },
                      { id: 'hard', label: 'Zor' },
                    ] as Array<{ id: Difficulty; label: string }>
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        onChangeMatch({ ...matchSettings, difficulty: d.id })
                      }
                      className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                        matchSettings.difficulty === d.id
                          ? 'bg-emerald-600/25 border-emerald-500 text-white'
                          : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Maç Süresi & Oyun Hızı */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-1.5">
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
                        className={`py-2 px-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                          matchSettings.durationSeconds === sec
                            ? 'bg-emerald-600/25 border-emerald-500 text-white'
                            : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {sec / 60} Dk
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-1.5">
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
                        className={`py-2 px-1 text-[11px] font-semibold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                          matchSettings.gameSpeed === s.id
                            ? 'bg-emerald-600/25 border-emerald-500 text-white'
                            : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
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
            <div className="space-y-4">
              {/* Kamera Açısı */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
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
                      className={`py-2 px-1.5 text-[11px] font-semibold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                        gameSettings.cameraMode === cam.id
                          ? 'bg-emerald-600/25 border-emerald-500 text-white'
                          : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Kamera Yakınlaştırma / Uzaklaştırma */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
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
                        className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                          active
                            ? 'bg-emerald-600/25 border-emerald-500 text-white'
                            : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {z.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ses Efektleri */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Stadyum & Top Sesleri
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeGame({ ...gameSettings, soundEnabled: true })
                    }
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                      gameSettings.soundEnabled
                        ? 'bg-emerald-600/25 border-emerald-500 text-white'
                        : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    Ses Açık
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeGame({ ...gameSettings, soundEnabled: false })
                    }
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                      !gameSettings.soundEnabled
                        ? 'bg-emerald-600/25 border-emerald-500 text-white'
                        : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    Sessiz
                  </button>
                </div>
              </div>

              {/* Grafik Kalitesi */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Grafik ve Gölge Kalitesi
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeGame({ ...gameSettings, highQuality: true })
                    }
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                      gameSettings.highQuality
                        ? 'bg-emerald-600/25 border-emerald-500 text-white'
                        : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    Yüksek (Gölgeli)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeGame({ ...gameSettings, highQuality: false })
                    }
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                      !gameSettings.highQuality
                        ? 'bg-emerald-600/25 border-emerald-500 text-white'
                        : 'bg-[#131d2d] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    Dengeli (Hızlı)
                  </button>
                </div>
              </div>

              {/* Tam Ekran / Yan Ekran */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  Ekran & Yan Modu
                </div>
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="w-full py-2.5 px-3 flex items-center justify-center gap-2 rounded-lg bg-[#131d2d] hover:bg-[#1a273d] border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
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

          {/* Primary Start CTA */}
          <button
            type="button"
            data-start="true"
            onClick={onStartMatch}
            className="mt-5 w-full py-3 sm:py-3.5 px-6 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] active:bg-emerald-600 text-slate-950 font-display text-lg sm:text-xl font-extrabold tracking-wide rounded-lg border-b-4 border-emerald-700 transition-all cursor-pointer"
          >
            MAÇA BAŞLA · {matchSettings.homeTeam.shortName} vs{' '}
            {matchSettings.awayTeam.shortName}
          </button>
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
