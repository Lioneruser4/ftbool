import React, { useEffect, useRef, useState } from 'react';
import { Camera, Maximize2, Minimize2, Pause, Volume2, VolumeX, ZoomIn, ZoomOut } from 'lucide-react';
import { TouchInputState } from '../game/engine';
import { HudSnapshot, MatchSettings } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  matchSettings: MatchSettings;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleSound: () => void;
  onCycleCamera: () => void;
  onZoomChange: (delta: number) => void;
  onPause: () => void;
  onTouchInput: (next: Partial<TouchInputState>) => void;
  onTouchAction: (action: 'pass' | 'shoot' | 'jump' | 'switch') => void;
  onStartShotCharge: () => void;
  onReleaseShotCharge: () => void;
}

function formatMatchClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const CAMERA_LABELS: Record<string, string> = {
  dynamic: 'Dinamik',
  broadcast: 'Yayın',
  close: 'Yakın',
  pro: 'Kale Arkası',
  overhead: 'Kuş Bakışı',
};

const SET_PIECE_LABELS: Record<string, string> = {
  throwin: 'TAÇ ATIŞI',
  corner: 'KORNER',
  goalkick: 'KALE VURUŞU',
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  matchSettings,
  isFullscreen,
  onToggleFullscreen,
  onToggleSound,
  onCycleCamera,
  onZoomChange,
  onPause,
  onTouchInput,
  onTouchAction,
  onStartShotCharge,
  onReleaseShotCharge,
}) => {
  const { homeTeam, awayTeam } = matchSettings;

  // Detect touch / mobile viewport (both portrait & landscape mobile <= 1024px or coarse pointer)
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      window.innerWidth < 1024
    );
  });

  useEffect(() => {
    const updateMode = () => {
      setShowTouchControls(
        window.matchMedia('(pointer: coarse)').matches ||
          'ontouchstart' in window ||
          window.innerWidth < 1024,
      );
    };
    window.addEventListener('resize', updateMode);
    return () => window.removeEventListener('resize', updateMode);
  }, []);

  // Multi-touch isolated PointerEvent joystick tracking
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickSprinting, setStickSprinting] = useState(false);

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.42;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const rawDist = Math.hypot(dx, dy);
    if (rawDist > maxR) {
      dx = (dx / rawDist) * maxR;
      dy = (dy / rawDist) * maxR;
    }
    const sprintActive = rawDist >= maxR * 0.58;
    setKnobOffset({ x: dx, y: dy });
    setStickSprinting(sprintActive);
    onTouchInput({
      moveX: dx / maxR,
      moveZ: dy / maxR,
      sprint: sprintActive,
    });
  };

  const resetStick = (pointerId?: number) => {
    if (pointerId !== undefined && activePointerIdRef.current !== pointerId) return;
    activePointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setStickSprinting(false);
    onTouchInput({ moveX: 0, moveZ: 0, sprint: false });
  };

  const shotChargePct = Math.round(hud.shotCharge * 100);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none tg-safe-top tg-safe-bottom">
      {/* Top Broadcast Scoreboard */}
      <div className="flex items-center justify-between gap-1 sm:gap-2 px-1.5 sm:px-5 pt-2 sm:pt-3">
        <div className="hidden md:block w-36" />

        {/* Center Score Bug */}
        <div
          aria-label="Maç Skoru"
          className="pointer-events-auto flex items-center bg-[#0c131f]/95 border border-white/15 rounded-lg overflow-hidden shadow-lg shrink-0"
        >
          {/* Home */}
          <div className="flex items-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-1 sm:py-1.5">
            <span
              className="w-1.5 sm:w-2.5 h-3.5 sm:h-5 rounded-xs"
              style={{ backgroundColor: homeTeam.primaryColor }}
            />
            <span className="font-display font-bold text-xs sm:text-base tracking-wide text-white">
              {homeTeam.shortName}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-1 sm:py-1.5 bg-[#060a10] border-x border-white/10">
            <span
              data-testid="home-score"
              className="font-mono-num text-sm sm:text-2xl font-bold text-white"
            >
              {hud.stats.homeScore}
            </span>
            <span className="text-slate-400 font-bold text-xs sm:text-base">-</span>
            <span
              data-testid="away-score"
              className="font-mono-num text-sm sm:text-2xl font-bold text-white"
            >
              {hud.stats.awayScore}
            </span>
          </div>

          {/* Away */}
          <div className="flex items-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-1 sm:py-1.5">
            <span className="font-display font-bold text-xs sm:text-base tracking-wide text-white">
              {awayTeam.shortName}
            </span>
            <span
              className="w-1.5 sm:w-2.5 h-3.5 sm:h-5 rounded-xs"
              style={{ backgroundColor: awayTeam.primaryColor }}
            />
          </div>

          {/* Clock */}
          <div
            data-testid="match-clock"
            className="px-1.5 sm:px-3 py-1 sm:py-1.5 bg-emerald-600 text-slate-950 font-mono-num font-bold text-[11px] sm:text-base"
          >
            {formatMatchClock(hud.timeRemaining)}
          </div>
        </div>

        {/* Top-Right Compact Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.soundEnabled ? 'Sesi Kapat' : 'Sesi Aç'}
            title={`Ses (${hud.soundEnabled ? 'Açık' : 'Kapalı'}) [M]`}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            className="w-6 h-6 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            {hud.soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Yakınlaştır"
            title="Yakınlaştır [+ / Tekerlek]"
            onClick={(e) => {
              e.currentTarget.blur();
              onZoomChange(-0.14);
            }}
            className="w-6 h-6 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <ZoomIn size={13} />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Uzaklaştır"
            title="Uzaklaştır [- / Tekerlek]"
            onClick={(e) => {
              e.currentTarget.blur();
              onZoomChange(0.14);
            }}
            className="w-6 h-6 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <ZoomOut size={13} />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Kamera Açısını Değiştir"
            title={`Kamera: ${CAMERA_LABELS[hud.cameraMode] || hud.cameraMode} [C]`}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            className="h-6 sm:h-9 px-1.5 sm:px-2.5 flex items-center gap-1 rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 text-xs font-semibold transition-all cursor-pointer"
          >
            <Camera size={13} />
            <span className="hidden sm:inline">
              {CAMERA_LABELS[hud.cameraMode] || hud.cameraMode}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran / Yan Ekran'}
            title={isFullscreen ? 'Küçült' : 'Tam Ekran / Yan Ekran'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleFullscreen();
            }}
            className="w-6 h-6 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Maçı Duraklat"
            title="Duraklat [P / Esc]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-6 h-6 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <Pause size={13} />
          </button>
        </div>
      </div>

      {/* Out-of-bounds Set Piece Callout Banner (Taç / Korner / Kale Vuruşu) */}
      {hud.setPieceBanner && !hud.goalBanner && (
        <div className="fixed inset-x-0 top-14 sm:top-16 flex justify-center pointer-events-none px-4">
          <div className="bg-[#0c131f]/95 border border-sky-400/70 rounded-lg px-5 py-2 text-center shadow-xl">
            <span className="font-display text-lg sm:text-xl font-extrabold tracking-wide text-sky-300">
              {SET_PIECE_LABELS[hud.setPieceBanner.type] || 'DURAN TOP'}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-white ml-2">
              · {hud.setPieceBanner.teamName}
            </span>
          </div>
        </div>
      )}

      {/* Dramatic Goal Banner */}
      {hud.goalBanner && (
        <div className="fixed inset-x-0 top-16 sm:top-20 flex justify-center pointer-events-none px-4">
          <div
            key={`${hud.stats.homeScore}-${hud.stats.awayScore}`}
            className="animate-goal-banner bg-[#0c131f]/95 border-2 border-yellow-400 rounded-xl px-7 py-3.5 text-center shadow-2xl"
          >
            <div className="font-display text-3xl sm:text-5xl font-extrabold tracking-wider text-yellow-400 leading-none">
              GOOOOL!
            </div>
            <div className="text-xs sm:text-base font-semibold text-white mt-1.5">
              {hud.goalBanner.teamName} · Forma #{hud.goalBanner.scorerNumber}
            </div>
          </div>
        </div>
      )}

      {/* Desktop Stamina & Shot Power Panel */}
      {!showTouchControls && (
        <div className="fixed bottom-4 left-4 flex flex-col gap-2 w-72 bg-[#0c131f]/90 border border-white/12 rounded-lg p-3">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-200 whitespace-nowrap">
            <span>
              {hud.secondPlayerNumber
                ? `1P #${hud.activePlayerNumber} · 2P #${hud.secondPlayerNumber}`
                : `Oyuncu #${hud.activePlayerNumber}`}
            </span>
            <span className="font-mono-num text-emerald-400">
              {hud.stamina}% Enerji
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-sm overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-100"
              style={{ width: `${hud.stamina}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300 mt-0.5">
            <span>Şut Gücü</span>
            <span className="font-mono-num text-amber-400">{shotChargePct}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-sm overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-all duration-75"
              style={{ width: `${shotChargePct}%` }}
            />
          </div>

          <div className="text-[11px] text-slate-400 pt-1 border-t border-white/10">
            {hud.playerMode === 'solo'
              ? 'E Pas · F/Tık Şut · Space Zıpla · C Kamera · +/- Zoom'
              : '1P: WASD+E/F/Space · 2P: Oklar+Enter/L/K · C/+/-'}
          </div>
        </div>
      )}

      {/* Multi-Touch Mobile & Landscape Controls (Supports simultaneous 2-3+ fingers!) */}
      {showTouchControls && (
        <>
          {/* Compact Stamina & Shot Bar above bottom-left joystick */}
          <div className="fixed bottom-32 left-3 w-28 bg-[#0c131f]/85 border border-white/15 rounded-lg px-2 py-1.5 pointer-events-none">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-200 mb-1">
              <span>#{hud.activePlayerNumber}</span>
              <span className="font-mono-num text-emerald-400">{hud.stamina}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-sm overflow-hidden">
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${hud.stamina}%` }}
              />
            </div>
          </div>

          <div className="fixed inset-x-0 bottom-2.5 sm:bottom-3 px-3 sm:px-5 flex items-end justify-between pointer-events-none tg-safe-bottom">
            {/* Left Multi-Touch Virtual Joystick (auto-sprints past 58% drag radius!) */}
            <div
              ref={padRef}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (activePointerIdRef.current !== null) return;
                activePointerIdRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateStickFromPoint(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (activePointerIdRef.current !== e.pointerId) return;
                e.preventDefault();
                updateStickFromPoint(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => resetStick(e.pointerId)}
              onPointerCancel={(e) => resetStick(e.pointerId)}
              className={`pointer-events-auto relative w-28 h-28 rounded-full shadow-xl flex items-center justify-center touch-none transition-colors ${
                stickSprinting
                  ? 'bg-emerald-950/85 border-2 border-emerald-400'
                  : 'bg-[#0c131f]/80 border-2 border-white/25'
              }`}
            >
              <div className="absolute inset-4 rounded-full border border-dashed border-white/15 pointer-events-none" />
              <div
                className={`w-11 h-11 rounded-full bg-gradient-to-b from-white to-slate-300 border-2 shadow-lg pointer-events-none ${
                  stickSprinting ? 'border-emerald-300' : 'border-emerald-500'
                }`}
                style={{
                  transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                }}
              />
            </div>

            {/* Right Multi-Touch Action Cluster (4 crisp FIFA-style buttons, no separate sprint button) */}
            <div className="pointer-events-auto grid grid-cols-2 gap-2.5 items-end touch-none">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTouchAction('switch');
                }}
                className="touch-none w-13 h-12 rounded-full bg-[#131d2d]/95 border-2 border-slate-400/55 border-b-4 text-xs font-extrabold text-slate-100 active:translate-y-0.5 shadow-lg cursor-pointer"
              >
                Değiş
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTouchAction('jump');
                }}
                className="touch-none w-13 h-12 rounded-full bg-sky-600/95 border-2 border-sky-300 border-b-4 border-b-sky-800 text-xs font-extrabold text-white active:translate-y-0.5 shadow-lg cursor-pointer"
              >
                Zıpla
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTouchAction('pass');
                }}
                className="touch-none w-15 h-14 rounded-full bg-emerald-500 border-2 border-emerald-200 border-b-4 border-b-emerald-800 text-sm font-extrabold text-slate-950 active:translate-y-0.5 shadow-lg cursor-pointer"
              >
                Pas
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onStartShotCharge();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onReleaseShotCharge();
                }}
                onPointerCancel={() => onReleaseShotCharge()}
                className="touch-none relative w-16 h-15 rounded-full bg-amber-500 border-2 border-yellow-200 border-b-4 border-b-amber-800 text-sm font-black text-slate-950 active:translate-y-0.5 shadow-xl overflow-hidden cursor-pointer flex flex-col items-center justify-center"
              >
                <span
                  className="absolute inset-x-0 bottom-0 bg-red-600/45 pointer-events-none transition-all duration-75"
                  style={{ height: `${shotChargePct}%` }}
                />
                <span className="relative z-10 leading-none">Şut</span>
                {hud.isChargingShot && (
                  <span className="relative z-10 text-[10px] font-mono-num mt-0.5">
                    {shotChargePct}%
                  </span>
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
