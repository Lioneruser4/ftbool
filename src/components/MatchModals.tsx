import React from 'react';
import { evaluateMatchOutcome } from '../game/rules';
import { GamePhase, MatchSettings, MatchStats } from '../game/types';

interface MatchModalsProps {
  phase: GamePhase;
  stats: MatchStats;
  matchSettings: MatchSettings;
  onResume: () => void;
  onRestart: () => void;
  onBackToLobby: () => void;
}

export const MatchModals: React.FC<MatchModalsProps> = ({
  phase,
  stats,
  matchSettings,
  onResume,
  onRestart,
  onBackToLobby,
}) => {
  if (phase !== 'paused' && phase !== 'gameover') return null;

  const { homeTeam, awayTeam } = matchSettings;

  if (phase === 'paused') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Maç Duraklatıldı"
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a10]/80 p-4"
      >
        <div className="w-full max-w-sm max-h-[calc(100vh-2rem)] overflow-y-auto bg-[#0f1724] border border-white/15 rounded-xl p-5 sm:p-6 shadow-2xl text-center">
          <h2 className="font-display text-3xl font-extrabold tracking-wide text-white">
            MAÇ DURAKLATILDI
          </h2>
          <p className="text-sm text-slate-300 mt-1 mb-5">
            {homeTeam.name} {stats.homeScore} - {stats.awayScore} {awayTeam.name}
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 px-4 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold rounded-lg border-b-4 border-emerald-700 transition-all cursor-pointer"
            >
              Devam Et
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 px-4 bg-[#172235] hover:bg-[#1e2d45] border border-white/12 text-white font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Maçı Yeniden Başlat
            </button>
            <button
              type="button"
              onClick={onBackToLobby}
              className="w-full py-2.5 px-4 bg-transparent hover:bg-white/5 border border-white/10 text-slate-300 font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Lobiye Dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Game Over / Victory / Defeat Modal
  const outcome = evaluateMatchOutcome(stats);
  const title =
    outcome === 'victory'
      ? 'KAZANDIN!'
      : outcome === 'defeat'
        ? 'KAYBETTİN!'
        : 'BERABERE!';
  const accentColor =
    outcome === 'victory'
      ? 'text-emerald-400'
      : outcome === 'defeat'
        ? 'text-rose-400'
        : 'text-amber-400';

  const totalPoss = stats.homePossessionTime + stats.awayPossessionTime;
  const homePossPct =
    totalPoss > 0 ? Math.round((stats.homePossessionTime / totalPoss) * 100) : 50;
  const awayPossPct = 100 - homePossPct;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Maç Sonucu"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060a10]/85 p-4"
    >
      <div className="w-full max-w-md max-h-[calc(100vh-2rem)] overflow-y-auto bg-[#0f1724] border border-white/15 rounded-xl p-5 sm:p-6 shadow-2xl text-center">
        <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          Maç Bitti
        </div>
        <h2
          data-testid="match-outcome"
          className={`font-display text-4xl sm:text-5xl font-extrabold tracking-wide mt-1 ${accentColor}`}
        >
          {title}
        </h2>

        {/* Final Score Display */}
        <div className="my-4 py-3.5 px-4 bg-[#090e17] border border-white/10 rounded-lg flex items-center justify-between">
          <div className="flex-1 text-left min-w-0">
            <div className="text-xs text-slate-400">Senin Takımın</div>
            <div className="font-display text-base sm:text-lg font-bold text-white truncate">
              {homeTeam.name}
            </div>
          </div>
          <div className="px-3 font-mono-num text-2xl sm:text-3xl font-extrabold text-white shrink-0">
            {stats.homeScore} - {stats.awayScore}
          </div>
          <div className="flex-1 text-right min-w-0">
            <div className="text-xs text-slate-400">Rakip Botlar</div>
            <div className="font-display text-base sm:text-lg font-bold text-white truncate">
              {awayTeam.name}
            </div>
          </div>
        </div>

        {/* 3 Match Stat Rows */}
        <div className="space-y-2 text-sm mb-5">
          <div className="flex items-center justify-between px-3 py-2 bg-[#131d2d] rounded-md">
            <span className="font-mono-num font-bold text-white">
              {stats.homeShots}
            </span>
            <span className="text-xs text-slate-300">Toplam Şut</span>
            <span className="font-mono-num font-bold text-white">
              {stats.awayShots}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-2 bg-[#131d2d] rounded-md">
            <span className="font-mono-num font-bold text-white">
              {stats.homePasses}
            </span>
            <span className="text-xs text-slate-300">İsabetli Pas</span>
            <span className="font-mono-num font-bold text-white">
              {stats.awayPasses}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-2 bg-[#131d2d] rounded-md">
            <span className="font-mono-num font-bold text-white">
              %{homePossPct}
            </span>
            <span className="text-xs text-slate-300">Topa Sahip Olma</span>
            <span className="font-mono-num font-bold text-white">
              %{awayPossPct}
            </span>
          </div>
        </div>

        {/* Primary Actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg border-b-4 border-emerald-700 transition-all cursor-pointer"
          >
            Tekrar Oyna
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            className="py-3 px-4 bg-[#172235] hover:bg-[#1e2d45] border border-white/12 text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Lobiye Dön
          </button>
        </div>
      </div>
    </div>
  );
};
