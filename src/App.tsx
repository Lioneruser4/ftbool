import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { LobbyScreen } from './components/LobbyScreen';
import { MatchModals } from './components/MatchModals';
import { FootballEngine, TouchInputState } from './game/engine';
import { getTelegramWebApp, initTelegramFullscreen } from './game/telegram';
import {
  DEFAULT_GAME_SETTINGS,
  DEFAULT_MATCH_SETTINGS,
  GamePhase,
  GameSettings,
  HudSnapshot,
  MatchSettings,
  MatchStats,
} from './game/types';

const STORAGE_KEY_MATCH = 'saha3d_match_settings_v2';
const STORAGE_KEY_GAME = 'saha3d_game_settings_v1';

function loadMatchSettings(): MatchSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MATCH);
    if (!raw) return DEFAULT_MATCH_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MatchSettings>;
    return {
      ...DEFAULT_MATCH_SETTINGS,
      ...parsed,
      homeTeam: {
        ...DEFAULT_MATCH_SETTINGS.homeTeam,
        ...(parsed.homeTeam || {}),
      },
      awayTeam: {
        ...DEFAULT_MATCH_SETTINGS.awayTeam,
        ...(parsed.awayTeam || {}),
      },
    };
  } catch {
    return DEFAULT_MATCH_SETTINGS;
  }
}

function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GAME);
    if (!raw) return DEFAULT_GAME_SETTINGS;
    return { ...DEFAULT_GAME_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_GAME_SETTINGS;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);

  const [matchSettings, setMatchSettings] = useState<MatchSettings>(loadMatchSettings);
  const [gameSettings, setGameSettings] = useState<GameSettings>(loadGameSettings);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [finalStats, setFinalStats] = useState<MatchStats>({
    homeScore: 0,
    awayScore: 0,
    homeShots: 0,
    awayShots: 0,
    homePasses: 0,
    awayPasses: 0,
    homePossessionTime: 0,
    awayPossessionTime: 0,
  });

  const [hud, setHud] = useState<HudSnapshot>({
    phase: 'title',
    timeRemaining: matchSettings.durationSeconds,
    stats: finalStats,
    stamina: 100,
    shotCharge: 0,
    isChargingShot: false,
    activePlayerNumber: 10,
    secondPlayerNumber: null,
    playerMode: matchSettings.playerMode,
    goalBanner: null,
    setPieceBanner: null,
    cameraMode: gameSettings.cameraMode,
    cameraZoom: gameSettings.cameraZoom ?? 1.0,
    soundEnabled: gameSettings.soundEnabled,
  });

  const matchSettingsRef = useRef(matchSettings);
  matchSettingsRef.current = matchSettings;
  const gameSettingsRef = useRef(gameSettings);
  gameSettingsRef.current = gameSettings;

  // Mirror state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Track Fullscreen & Telegram WebApp Fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      const tg = getTelegramWebApp();
      setIsFullscreen(
        Boolean(document.fullscreenElement || tg?.isFullscreen),
      );
    };
    document.addEventListener('fullscreenchange', onFsChange);
    const cleanupTg = initTelegramFullscreen((tgFs) => {
      setIsFullscreen(Boolean(document.fullscreenElement || tgFs));
    });
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      cleanupTg();
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const tg = getTelegramWebApp();
    if (tg) {
      try {
        if (tg.isFullscreen && tg.exitFullscreen) {
          tg.exitFullscreen();
        } else {
          tg.expand();
          tg.requestFullscreen?.();
        }
      } catch {
        // Ignore if unsupported by client
      }
      return;
    }

    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        const orientationApi = screen.orientation as unknown as {
          lock?: (orientation: string) => Promise<void>;
        };
        orientationApi?.lock?.('landscape')?.catch(() => {});
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside restricted embeds/iframes
    }
  }, []);

  const handleStartMatch = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setPhase('playing');
    document.body.dataset.state = 'playing';
    engineRef.current?.startNewMatch(
      matchSettingsRef.current,
      gameSettingsRef.current,
    );
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new FootballEngine(
      el,
      matchSettingsRef.current,
      gameSettingsRef.current,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onMatchEnd: (stats) => {
          setFinalStats(stats);
          setPhase('gameover');
          document.body.dataset.state = 'gameover';
        },
        onPhaseRequest: (nextPhase) => {
          setPhase(nextPhase);
          document.body.dataset.state = nextPhase;
          engine.setPhase(nextPhase);
        },
      },
    );
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setPhase('playing');
      document.body.dataset.state = 'playing';
      engine.startNewMatch(matchSettingsRef.current, gameSettingsRef.current);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Enter or Space starts match from Lobby ('title') unless typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        const active = document.activeElement;
        if (
          active instanceof HTMLInputElement ||
          active instanceof HTMLTextAreaElement ||
          active instanceof HTMLSelectElement ||
          (active instanceof HTMLButtonElement &&
            active.getAttribute('role') === 'tab')
        ) {
          return;
        }
        e.preventDefault();
        handleStartMatch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleStartMatch]);

  const updateMatchSettings = (next: MatchSettings) => {
    setMatchSettings(next);
    engineRef.current?.updateMatchSettingsPreview(next);
    try {
      localStorage.setItem(STORAGE_KEY_MATCH, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  const updateGameSettings = (next: GameSettings) => {
    setGameSettings(next);
    engineRef.current?.updateGameSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY_GAME, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  const handleToggleSound = () => {
    updateGameSettings({
      ...gameSettings,
      soundEnabled: !gameSettings.soundEnabled,
    });
  };

  const handleCycleCamera = () => {
    const nextCam = engineRef.current?.cycleCameraMode();
    if (nextCam) {
      updateGameSettings({ ...gameSettings, cameraMode: nextCam });
    }
  };

  const handleZoomChange = (delta: number) => {
    const nextZoom = engineRef.current?.adjustCameraZoom(delta);
    if (nextZoom !== undefined) {
      updateGameSettings({ ...gameSettings, cameraZoom: nextZoom });
    }
  };

  const handlePause = () => {
    setPhase('paused');
    engineRef.current?.setPhase('paused');
  };

  const handleResume = () => {
    setPhase('playing');
    engineRef.current?.setPhase('playing');
  };

  const handleBackToLobby = () => {
    setPhase('title');
    engineRef.current?.setPhase('title');
  };

  const handleTouchInput = (next: Partial<TouchInputState>) => {
    engineRef.current?.setTouchInput(next);
  };

  const handleTouchAction = (action: 'pass' | 'shoot' | 'jump' | 'switch') => {
    engineRef.current?.triggerTouchAction(action);
  };

  const handleStartShotCharge = () => {
    engineRef.current?.startShotCharge();
  };

  const handleReleaseShotCharge = () => {
    engineRef.current?.releaseShotCharge();
  };

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#090d12] touch-none">
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={mountRef}
        data-testid="stadium-canvas"
        className="absolute inset-0 w-full h-full touch-none"
      />

      {phase === 'title' && (
        <LobbyScreen
          matchSettings={matchSettings}
          gameSettings={gameSettings}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onChangeMatch={updateMatchSettings}
          onChangeGame={updateGameSettings}
          onStartMatch={handleStartMatch}
        />
      )}

      {(phase === 'playing' || phase === 'paused') && (
        <GameHud
          hud={hud}
          matchSettings={matchSettings}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleSound={handleToggleSound}
          onCycleCamera={handleCycleCamera}
          onZoomChange={handleZoomChange}
          onPause={handlePause}
          onTouchInput={handleTouchInput}
          onTouchAction={handleTouchAction}
          onStartShotCharge={handleStartShotCharge}
          onReleaseShotCharge={handleReleaseShotCharge}
        />
      )}

      <MatchModals
        phase={phase}
        stats={phase === 'gameover' ? finalStats : hud.stats}
        matchSettings={matchSettings}
        onResume={handleResume}
        onRestart={handleStartMatch}
        onBackToLobby={handleBackToLobby}
      />
    </div>
  );
}
