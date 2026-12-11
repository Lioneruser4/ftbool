import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUp,
  Camera,
  Maximize2,
  Minimize2,
  MoveUpRight,
  Pause,
  Volume2,
  VolumeX,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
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
  freekick: 'SERBEST VURUŞ',
  penalty: 'PENALTI',
  offside: 'OFSAYT',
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

  // Multi-touch isolated PointerEvent dynamic joystick with edge-safe clamped origin
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const stickOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [stickOrigin, setStickOrigin] = useState<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickSprinting, setStickSprinting] = useState(false);

  const getPadRadius = (rect: DOMRect) => Math.max(46, Math.min(54, rect.width * 0.285));

  const initStickOrigin = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const edgeMargin = 66;
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    const clampedX = Math.max(edgeMargin, Math.min(rect.width - 52, relX));
    const clampedY = Math.max(52, Math.min(rect.height - edgeMargin, relY));
    const origin = { x: clampedX, y: clampedY };
    stickOriginRef.current = origin;
    setStickOrigin(origin);
    updateStickFromPoint(clientX, clientY, origin);
  };

  const updateStickFromPoint = (
    clientX: number,
    clientY: number,
    explicitOrigin?: { x: number; y: number },
  ) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const origin = explicitOrigin ??
      stickOriginRef.current ?? {
        x: rect.width * 0.52,
        y: rect.height * 0.5,
      };
    const maxR = getPadRadius(rect);
    let dx = clientX - (rect.left + origin.x);
    let dy = clientY - (rect.top + origin.y);
    const rawDist = Math.hypot(dx, dy);
    if (rawDist > maxR) {
      dx = (dx / rawDist) * maxR;
      dy = (dy / rawDist) * maxR;
    }
    const sprintActive = rawDist >= maxR * 0.54;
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
    stickOriginRef.current = null;
    setStickOrigin(null);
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
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={hud.soundEnabled ? 'Sesi Kapat' : 'Sesi Aç'}
            title={`Ses (${hud.soundEnabled ? 'Açık' : 'Kapalı'}) [M]`}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            {hud.soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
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
            className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <ZoomIn size={14} />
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
            className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <ZoomOut size={14} />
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
            className="h-7 sm:h-9 px-2 sm:px-2.5 flex items-center gap-1 rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 text-xs font-semibold transition-all cursor-pointer"
          >
            <Camera size={14} />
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
            className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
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
            className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center rounded-md sm:rounded-lg bg-[#0c131f]/90 border border-white/15 text-slate-200 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          >
            <Pause size={14} />
          </button>
        </div>
      </div>

      {/* Set Piece Callout Banner (Taç / Korner / Kale Vuruşu / Serbest Vuruş / Penaltı / Ofsayt) */}
      {hud.setPieceBanner && !hud.goalBanner && (
        <div className="fixed inset-x-0 top-14 sm:top-16 flex justify-center pointer-events-none px-4">
          <div className="bg-[#0c131f]/95 border border-sky-400/70 rounded-lg px-4 sm:px-5 py-2 text-center shadow-xl">
            <div className="flex items-center justify-center flex-wrap gap-x-2">
              <span className="font-display text-base sm:text-xl font-extrabold tracking-wide text-sky-300">
                {SET_PIECE_LABELS[hud.setPieceBanner.type] || 'DURAN TOP'}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-white">
                · {hud.setPieceBanner.teamName}
              </span>
            </div>
            {hud.setPieceBanner.hint && (
              <div className="text-[11px] sm:text-xs font-medium text-emerald-300 mt-0.5">
                {hud.setPieceBanner.hint}
              </div>
            )}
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
              ? 'E Pas · R Havadan Pas · F/Tık Şut · Space Zıpla · C Kamera · +/- Zoom'
              : '1P: WASD+E/R/F/Space · 2P: Oklar+Enter/L/K · C/+/-'}
          </div>
        </div>
      )}

      {/* Multi-Touch Mobile & Landscape Controls (Supports simultaneous 2-3+ fingers!) */}
      {showTouchControls && (
        <div className="fixed inset-x-0 bottom-0 px-2 sm:px-5 pb-3 sm:pb-4 flex items-end justify-between pointer-events-none tg-safe-bottom">
          {/* Left Column: Stamina pill cleanly above Large Edge-Safe Dynamic Joystick */}
          <div className="flex flex-col items-start gap-1.5 pointer-events-none">
            <div className="ml-3 w-32 bg-[#0b121e]/85 border border-white/15 rounded-lg px-2.5 py-1.5 shadow-md">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-100 mb-1">
                <span>Oyuncu #{hud.activePlayerNumber}</span>
                <span className="font-mono-num text-emerald-400">{hud.stamina}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${hud.stamina}%` }}
                />
              </div>
            </div>

            {/* Generous Bottom-Left Touch Zone (176x176 on phone, 196x196 on wider viewports) */}
            <div
              ref={padRef}
              data-testid="touch-joystick-zone"
              aria-label="Yön ve Koşu Joystick"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (activePointerIdRef.current !== null) return;
                activePointerIdRef.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                initStickOrigin(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (activePointerIdRef.current !== e.pointerId) return;
                e.preventDefault();
                updateStickFromPoint(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => resetStick(e.pointerId)}
              onPointerCancel={(e) => resetStick(e.pointerId)}
              className="pointer-events-auto relative w-[176px] h-[176px] sm:w-[196px] sm:h-[196px] touch-none select-none"
            >
              {/* Visible 132-140px Joystick Ring anchored cleanly away from left & bottom edges */}
              <div
                data-testid="touch-joystick-ring"
                className={`absolute w-[132px] h-[132px] sm:w-[140px] sm:h-[140px] -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center pointer-events-none transition-colors shadow-[0_8px_28px_rgba(0,0,0,0.55)] ${
                  stickSprinting
                    ? 'bg-emerald-950/75 border-2 border-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.35)]'
                    : 'bg-[#0b1320]/75 border-2 border-white/30'
                }`}
                style={{
                  left: stickOrigin ? `${stickOrigin.x}px` : '52%',
                  top: stickOrigin ? `${stickOrigin.y}px` : '50%',
                }}
              >
                {/* Sprint threshold dashed inner ring */}
                <div
                  className={`absolute inset-5 rounded-full border border-dashed pointer-events-none ${
                    stickSprinting ? 'border-emerald-300/60' : 'border-white/20'
                  }`}
                />
                {/* Directional cardinal ticks */}
                <span className="absolute top-1.5 w-1.5 h-1.5 rounded-full bg-white/35" />
                <span className="absolute bottom-1.5 w-1.5 h-1.5 rounded-full bg-white/35" />
                <span className="absolute left-1.5 w-1.5 h-1.5 rounded-full bg-white/35" />
                <span className="absolute right-1.5 w-1.5 h-1.5 rounded-full bg-white/35" />

                {/* Large Ergonomic Thumb Cap */}
                <div
                  className={`w-14 h-14 rounded-full bg-gradient-to-b from-white via-slate-100 to-slate-300 border-[3px] shadow-[0_4px_14px_rgba(0,0,0,0.6)] pointer-events-none flex items-center justify-center ${
                    stickSprinting ? 'border-emerald-400 scale-105' : 'border-slate-400'
                  }`}
                  style={{
                    transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                  }}
                >
                  <span
                    className={`w-5 h-5 rounded-full ${
                      stickSprinting ? 'bg-emerald-500/80' : 'bg-slate-400/45'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Ergonomic Arc Cluster: Large True-Circular Pro Action Buttons */}
          <div className="pointer-events-auto relative w-[176px] h-[176px] sm:w-[186px] sm:h-[186px] mr-2 sm:mr-2 mb-1 touch-none shrink-0">
            {/* DEĞİŞ (Switch Player - Top-Left of Arc) */}
            <button
              type="button"
              aria-label="Oyuncu Değiştir"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTouchAction('switch');
              }}
              className="touch-none absolute left-4 top-4 w-[58px] h-[58px] sm:w-[62px] sm:h-[62px] rounded-full bg-gradient-to-b from-slate-600 to-slate-800 border-2 border-slate-300/65 shadow-[0_6px_16px_rgba(0,0,0,0.55),inset_0_2px_4px_rgba(255,255,255,0.22)] text-white flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeftRight size={17} strokeWidth={2.5} />
              <span className="text-[10px] font-extrabold tracking-wide leading-none">
                DEĞİŞ
              </span>
            </button>

            {/* ZIPLA (Jump / Header - Top-Right above Şut) */}
            <button
              type="button"
              aria-label="Zıpla ve Kafa Vuruşu"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTouchAction('jump');
              }}
              className="touch-none absolute right-1 top-1.5 w-[62px] h-[62px] sm:w-[66px] sm:h-[66px] rounded-full bg-gradient-to-b from-sky-400 to-blue-600 border-2 border-sky-200/85 shadow-[0_6px_18px_rgba(2,132,199,0.45),inset_0_2px_4px_rgba(255,255,255,0.35)] text-white flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowUp size={18} strokeWidth={2.8} />
              <span className="text-[10px] font-extrabold tracking-wide leading-none">
                ZIPLA
              </span>
            </button>

            {/* PAS (Pass - Bottom-Left next to Şut) */}
            <button
              type="button"
              aria-label="Pas At"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTouchAction('pass');
              }}
              className="touch-none absolute left-1 bottom-1.5 w-[68px] h-[68px] sm:w-[72px] sm:h-[72px] rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 border-2 border-emerald-200/90 shadow-[0_8px_20px_rgba(16,185,129,0.45),inset_0_2px_4px_rgba(255,255,255,0.4)] text-slate-950 flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform cursor-pointer"
            >
              <MoveUpRight size={20} strokeWidth={2.8} />
              <span className="text-xs font-black tracking-wide leading-none">
                PAS
              </span>
            </button>

            {/* ŞUT (Primary Big Shoot Button with Radial Power Gauge - Bottom-Right Anchor) */}
            <button
              type="button"
              aria-label="Şut Çek"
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
              className="touch-none absolute right-0 bottom-0 w-[76px] h-[76px] sm:w-[82px] sm:h-[82px] rounded-full bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 border-2 border-yellow-100 shadow-[0_10px_24px_rgba(245,158,11,0.5),inset_0_2px_6px_rgba(255,255,255,0.5)] text-slate-950 flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-transform overflow-hidden cursor-pointer"
            >
              {/* Live Charge Fill Overlay + Radial Progress Ring */}
              <svg
                viewBox="0 0 80 80"
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              >
                <circle
                  cx="40"
                  cy="40"
                  r="36"
                  fill="none"
                  stroke="rgba(185,28,28,0.85)"
                  strokeWidth="6"
                  strokeDasharray={226.2}
                  strokeDashoffset={226.2 * (1 - hud.shotCharge)}
                />
              </svg>
              <Zap size={22} strokeWidth={2.7} className="relative z-10 fill-slate-950/15" />
              <span className="relative z-10 text-xs sm:text-[13px] font-black tracking-wider leading-none">
                {hud.isChargingShot ? `${shotChargePct}%` : 'ŞUT'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
